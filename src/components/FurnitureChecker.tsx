"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { furnitureById } from "@/lib/furniture";
import { colourHex, IKEA_PRODUCTS, ikeaById, matchIkea, type IkeaProduct } from "@/lib/ikeaCatalog";
import { checkFit, placeBest, targetRoom, type PieceSpec } from "@/lib/placeBest";
import { dominantColour, guessType, parseSize, PLACEABLE_TYPES, typeBySize } from "@/lib/productMatch";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { formatLength, fromDisplay, toDisplay } from "@/lib/units";
import { corners, doorSwings, wallName } from "@/lib/fit";
import type { Room } from "@/lib/types";
import { asset, fetchImage, normalizeLink, unfurl } from "@/lib/asset";

type Source = { title: string; site?: string; image?: string; url?: string; via?: string; note?: string; ikea?: IkeaProduct };

const DEFAULT_TYPE = "sofa3";

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
};

/** A colour named in the text, like "green velvet sofa", if there is one. */
function wordColour(text: string): string | undefined {
  const hex = colourHex(text);
  return hex === colourHex("") ? undefined : hex;
}

/** The product an ikea.com product link points to, by the link's own product slug. */
function ikeaFromUrl(url: string): { p: IkeaProduct; v: number } | null {
  const slug = url.match(/ikea\.com\/[a-z]{2}\/[a-z]{2}\/p\/([a-z0-9-]+)/i)?.[1]?.toLowerCase();
  if (!slug) return null;
  for (const p of IKEA_PRODUCTS) {
    const v = p.variants.findIndex((x) => x.url.toLowerCase().includes(`/p/${slug}/`));
    if (v >= 0) return { p, v };
  }
  return null;
}

/** The words in a product link's path, like "velvet-sofa-84-inch-green" → "velvet sofa 84 inch green". */
function linkWords(url: string): string | null {
  try {
    const u = new URL(url);
    const words = decodeURIComponent(u.pathname)
      .split("/")
      .filter((seg) => /[a-z]{3,}.*[-_][a-z]/i.test(seg))
      .join(" ")
      .replace(/[-_+]+/g, " ")
      .replace(/\b(dp|p|ip|pd|product|products|item)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    return words.length > 4 ? words : null;
  } catch {
    return null;
  }
}

/**
 * Check any piece of furniture before buying it: paste a link from any shop or Pinterest, upload a
 * photo, or pick from the IKEA catalogue. It works out what it is and how big, then checks it gets
 * through your doors and finds where it fits in a room, with the clearance around it.
 */
export default function FurnitureChecker() {
  const req = useUI((s) => s.checker);
  const close = () => useUI.getState().openChecker(null);
  const rooms = useStore((s) => s.rooms);
  const items = useStore((s) => s.items);
  const unit = useStore((s) => s.unit);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [src, setSrc] = useState<Source | null>(null);
  const [spec, setSpec] = useState<PieceSpec | null>(null);
  const [sizeFrom, setSizeFrom] = useState<"listing" | "ikea" | "typical">("typical");
  const [roomId, setRoomId] = useState<string>("");
  const [pasted, setPasted] = useState("");
  const [ikeaQ, setIkeaQ] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const pickIkea = (p: IkeaProduct, v = 0, extra?: Partial<Source>) => {
    const variant = p.variants[v];
    setSrc({ title: `${p.name}, ${variant.colour}`, site: "ikea.com", url: variant.url, ikea: p, ...extra });
    setSpec({ defId: p.id, w: p.size[0], d: p.size[1], h: p.size[2], name: `${p.name}, ${variant.colour}`, price: p.price, sourceUrl: variant.url, colour: variant.hex });
    setSizeFrom(p.exact.every(Boolean) ? "ikea" : "typical");
  };

  // Opened from the catalogue on one product.
  useEffect(() => {
    if (!req) return;
    setRoomId(targetRoom()?.id ?? "");
    setErr(null);
    if (req.productId) {
      const p = ikeaById(req.productId);
      if (p) pickIkea(p, req.variant ?? 0);
    }
  }, [req]);

  useEffect(() => {
    if (!req) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [req]);

  const fromText = (title: string, text: string, extra: Omit<Source, "title">, colour: string | null, price?: number) => {
    const all = `${title} ${text}`;
    const ik = matchIkea(all);
    if (ik && (/ikea/i.test(extra.site ?? "") || /ikea/i.test(all))) {
      const v = Math.max(
        0,
        ik.variants.findIndex((x) => all.toLowerCase().includes(x.colour.toLowerCase().split("/")[0])),
      );
      pickIkea(ik, v, { ...extra, title, note: `Matched to IKEA ${ik.name}: using IKEA's measurements` });
      return;
    }
    const type = guessType(all);
    const size = parseSize(all);
    const def = furnitureById(type?.id ?? (size && typeBySize(size, furnitureById)) ?? DEFAULT_TYPE)!;
    // A size far off what the type word says is more likely a box or a part than the piece.
    const plausible = size && (!type || (size.w > def.w * 0.3 && size.w < def.w * 3.5));
    setSrc({ title, ...extra });
    setSpec({
      defId: def.id,
      w: plausible ? size.w : def.w,
      d: plausible ? size.d : def.d,
      h: plausible && size.h ? size.h : def.h,
      name: title.slice(0, 80),
      price,
      sourceUrl: extra.url,
      colour: colour ?? wordColour(all),
    });
    setSizeFrom(plausible ? "listing" : "typical");
  };

  const checkLink = async () => {
    if (!link.trim()) return;
    const url = normalizeLink(link);
    setPasted("");
    setErr(null);
    // An IKEA product link we already know: use the catalogue's exact product and colour.
    const known = ikeaFromUrl(url);
    if (known) {
      pickIkea(known.p, known.v, { note: `IKEA ${known.p.name}: using IKEA's measurements` });
      return;
    }
    setBusy("Reading the page…");
    try {
      const { ok, info } = await unfurl(url);
      if (!ok) {
        // The shop wouldn't let us read the page. Most product links still name the product, so read
        // that; if even that is just a code (amazon.com/dp/B0…), still let them check it by typing the size.
        const words = linkWords(url);
        const site = hostOf(url);
        fromText(words ?? `${site} product`, words ?? "", { site, url, note: words ? "Couldn't open the page, so this is read from the link itself: check the size" : `${site} wouldn't let us read this page. Paste the measurements from the listing below` }, null);
        return;
      }
      let colour: string | null = null;
      if (info.image) {
        setBusy("Looking at the picture…");
        const img = await fetchImage(info.image);
        if (img?.ok) colour = await dominantColour(await img.blob()).catch(() => null);
      }
      fromText(
        info.title ?? info.site ?? "Pasted product",
        info.text ?? "",
        { site: info.site, image: info.image ?? undefined, url: info.productUrl ?? url, via: info.via },
        colour,
        info.price ?? undefined,
      );
    } catch (e) {
      setErr(`${(e as Error).message}. Some shops block reading their pages: upload a screenshot instead, and type the size in.`.replace(/getaddrinfo \S+ \S+/, "Couldn't reach that site"));
    } finally {
      setBusy(null);
    }
  };

  const checkPhoto = async (file: File) => {
    setErr(null);
    setBusy("Looking at the picture…");
    try {
      const colour = await dominantColour(file).catch(() => null);
      const title = file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ");
      fromText(title, "", { image: URL.createObjectURL(file), site: "your photo" }, colour);
    } finally {
      setBusy(null);
    }
  };

  const room = rooms.find((r) => r.id === roomId) ?? rooms[0];
  const verdict = useMemo(() => (spec && room ? checkFit(spec, room) : null), [spec, room, items, rooms]); // eslint-disable-line react-hooks/exhaustive-deps

  const place = () => {
    if (!spec || !room) return;
    const res = placeBest(spec, room);
    if (res.id) {
      useStore.getState().setView("2d");
      close();
    } else setErr(res.reason ?? "Couldn't place it");
  };

  const ikeaHits = useMemo(() => {
    const w = ikeaQ.trim().toLowerCase();
    if (w.length < 2) return [];
    return IKEA_PRODUCTS.filter((p) => p.name.toLowerCase().includes(w) || p.dept.toLowerCase().includes(w)).slice(0, 8);
  }, [ikeaQ]);

  if (!req) return null;
  const num = (v: number) => Math.round(toDisplay(v, unit) * 100) / 100;
  /** Measurements pasted straight from the listing, e.g. Amazon's "38.5"D x 15"W x 15"H". */
  const pasteSize = (text: string) => {
    setPasted(text);
    const size = parseSize(text);
    if (!spec || !size) return;
    const typed = guessType(`${spec.name} ${text}`);
    const defId = sizeFrom === "typical" && !typed ? (typeBySize(size, furnitureById) ?? spec.defId) : spec.defId;
    setSpec({ ...spec, defId, w: size.w, d: size.d, h: size.h ?? spec.h });
    setSizeFrom("listing");
  };
  const pastedSize = pasted ? parseSize(pasted) : null;

  const setDim = (k: "w" | "d" | "h", v: number) => {
    if (!spec || !(v > 0)) return;
    setSpec({ ...spec, [k]: fromDisplay(v, unit) });
    setSizeFrom((s) => (s === "typical" ? "listing" : s));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm" onClick={close}>
      <div className="my-4 w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Check any furniture">
        <header className="flex items-center gap-3 border-b border-stone-200 bg-orange-50 px-5 py-3">
          <span className="text-2xl">🔎</span>
          <div className="mr-auto">
            <h2 className="text-lg font-semibold text-stone-800">Check any furniture</h2>
            <p className="text-xs text-stone-600">
              Paste a link from any shop or Pinterest, upload a photo, or pick from IKEA. We&apos;ll check it fits through your doors and find where it fits in a room.
            </p>
          </div>
          <button onClick={close} className="rounded-full px-3 py-1.5 text-stone-500 hover:bg-orange-100" aria-label="Close checker">
            ✕
          </button>
        </header>

        <div className="grid gap-3 border-b border-stone-200 p-5 md:grid-cols-[1fr_auto]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void checkLink();
            }}
            className="flex gap-2"
          >
            <input
              autoFocus={!req.productId}
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Paste a link: IKEA, Amazon, Wayfair, Temu, Target, West Elm, a Pinterest pin…"
              className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-orange-400"
            />
            <button disabled={!link.trim() || !!busy} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
              Check it
            </button>
          </form>
          <div className="flex gap-2">
            <button onClick={() => fileRef.current?.click()} className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50">
              📷 Upload a photo
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && void checkPhoto(e.target.files[0])} />
          </div>
          <div className="relative md:col-span-2">
            <input
              value={ikeaQ}
              onChange={(e) => setIkeaQ(e.target.value)}
              placeholder="…or search the IKEA catalogue: KIVIK, MALM, BILLY…"
              className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#0058a3]"
            />
            {ikeaHits.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-72 overflow-auto rounded-lg border border-stone-200 bg-white shadow-lg">
                {ikeaHits.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      pickIkea(p);
                      setIkeaQ("");
                    }}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-stone-50"
                  >
                    <span>
                      <b className="text-[#0058a3]">{p.name}</b> <span className="text-stone-500">· {p.dept}</span>
                    </span>
                    <span className="text-stone-700">${p.price}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {busy && <p className="text-sm text-stone-600 md:col-span-2">{busy}</p>}
          {err && <p className="text-sm text-red-700 md:col-span-2">{err}</p>}
        </div>

        {!spec && !busy && (
          <div className="grid gap-3 p-5 text-sm text-stone-600 md:grid-cols-3">
            <Tip icon="🔗" title="Any shop or Pinterest">
              We read the product&apos;s name, size, price and colour from the page. For a pin, we follow it to the shop it links to.
            </Tip>
            <Tip icon="🚪" title="Through your doors">
              Checks it can be carried through your narrowest door, turned on its side if needed.
            </Tip>
            <Tip icon="📐" title="Where it fits">
              Finds the spot in the room with the most space around it, clear of furniture and door swings.
            </Tip>
          </div>
        )}

        {spec && (
          <div className="grid gap-5 p-5 md:grid-cols-[1fr_1.1fr]">
            <div className="flex flex-col gap-3">
              <div className="flex gap-3">
                <div
                  className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone-100"
                  style={{ background: spec.colour ? `color-mix(in srgb, ${spec.colour} 30%, #f7f3ed)` : undefined }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src?.image ?? asset(`/thumbs/${src?.ikea?.thumb ?? furnitureById(spec.defId)?.thumb ?? spec.defId}.webp`)} alt="" className="h-full w-full object-contain mix-blend-multiply" />
                </div>
                <div className="min-w-0">
                  <input
                    value={spec.name}
                    onChange={(e) => setSpec({ ...spec, name: e.target.value })}
                    className="w-full rounded border border-transparent px-1 font-semibold text-stone-800 hover:border-stone-200 focus:border-orange-400"
                  />
                  <p className="px-1 text-xs text-stone-500">
                    {src?.site}
                    {src?.via === "pinterest" ? " · followed from a Pinterest pin" : ""}
                    {spec.price ? ` · $${spec.price}` : ""}
                  </p>
                  {src?.note && <p className="px-1 text-xs text-[#0058a3]">{src.note}</p>}
                  {spec.sourceUrl && (
                    <a href={spec.sourceUrl} target="_blank" rel="noreferrer" className="px-1 text-xs text-orange-700 hover:underline">
                      Open the product page ↗
                    </a>
                  )}
                </div>
              </div>

              {!src?.ikea && (
                <label className="flex items-center gap-2 text-sm text-stone-700">
                  What is it?
                  <select
                    value={spec.defId}
                    onChange={(e) => {
                      const def = furnitureById(e.target.value)!;
                      setSpec(sizeFrom === "typical" ? { ...spec, defId: def.id, w: def.w, d: def.d, h: def.h } : { ...spec, defId: def.id });
                    }}
                    className="rounded-lg border border-stone-300 px-2 py-1"
                  >
                    {PLACEABLE_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div>
                <p className="mb-1 text-sm text-stone-700">
                  Size ({unit === "ft" ? "feet" : "metres"}){" "}
                  <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${sizeFrom === "typical" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
                    {sizeFrom === "ikea" ? "IKEA's measurements" : sizeFrom === "listing" ? "from the listing" : "typical size: type in the real one"}
                  </span>
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(["w", "d", "h"] as const).map((k) => (
                    <label key={k} className="flex flex-col text-xs text-stone-500">
                      {k === "w" ? "Width" : k === "d" ? "Depth" : "Height"}
                      <input
                        type="number"
                        step="0.01"
                        min="0.05"
                        value={num(spec[k])}
                        onChange={(e) => setDim(k, parseFloat(e.target.value))}
                        className="rounded-lg border border-stone-300 px-2 py-1.5 text-sm text-stone-800"
                      />
                      <span className="mt-0.5 text-[11px] text-stone-400">{formatLength(spec[k], unit === "m" ? "ft" : "m")}</span>
                    </label>
                  ))}
                </div>
              </div>

              {!src?.ikea && (
                <label className="flex flex-col gap-1 text-xs text-stone-500">
                  <span>
                    <b className="font-medium text-stone-700">Paste the measurements from the listing</b> (Amazon: Product details or Measurements)
                  </span>
                  <textarea
                    value={pasted}
                    onChange={(e) => pasteSize(e.target.value)}
                    rows={2}
                    placeholder={'e.g. Item Dimensions D x W x H  38.5"D x 15"W x 15"H'}
                    className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-800"
                  />
                  {pasted && (
                    <span className={pastedSize ? "text-emerald-700" : "text-amber-700"}>
                      {pastedSize
                        ? `Read: ${formatLength(pastedSize.w, unit)} wide × ${formatLength(pastedSize.d, unit)} deep${pastedSize.h ? ` × ${formatLength(pastedSize.h, unit)} high` : ""}`
                        : "No size found in that yet: paste the line with the numbers, like 38.5\" x 15\" x 15\""}
                    </span>
                  )}
                </label>
              )}

              <label className="flex items-center gap-2 text-sm text-stone-700">
                Colour
                <input
                  type="color"
                  value={spec.colour ?? "#b9b2a6"}
                  onChange={(e) => setSpec({ ...spec, colour: e.target.value })}
                  className="h-8 w-10 cursor-pointer rounded border border-stone-300"
                />
                {src?.ikea && (
                  <select
                    className="rounded-lg border border-stone-300 px-2 py-1 text-sm"
                    value={src.ikea.variants.findIndex((v) => v.url === spec.sourceUrl)}
                    onChange={(e) => pickIkea(src.ikea!, +e.target.value)}
                  >
                    {src.ikea.variants.map((v, i) => (
                      <option key={v.url} value={i}>
                        {v.colour}
                      </option>
                    ))}
                  </select>
                )}
              </label>
            </div>

            <div className="flex flex-col gap-3">
              <label className="flex items-center gap-2 text-sm text-stone-700">
                Check it in
                <select value={room?.id} onChange={(e) => setRoomId(e.target.value)} className="flex-1 rounded-lg border border-stone-300 px-2 py-1">
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({formatLength(r.w, unit)} × {formatLength(r.d, unit)})
                    </option>
                  ))}
                </select>
              </label>
              {verdict && (
                <div className="flex flex-col gap-1.5 rounded-xl border border-stone-200 p-3 text-sm">
                  {verdict.doors && (
                    <p className={verdict.doors.fits ? "text-emerald-700" : "text-red-700"}>
                      {verdict.doors.fits
                        ? `✓ Gets through the door into ${room.name} (${formatLength(verdict.doors.doorWidth, unit)} wide), on its side if needed`
                        : `✕ Too big for the door into ${room.name}: it's ${formatLength(verdict.doors.thinnest, unit)} at its thinnest, the door is ${formatLength(verdict.doors.doorWidth, unit)}`}
                    </p>
                  )}
                  {verdict.doors && !verdict.doors.fits && src?.ikea && <p className="text-xs text-stone-500">IKEA delivers it flat-packed, so it can be built inside the room. The door only matters if you move it later.</p>}
                  {verdict.spot.ok ? (
                    <>
                      <p className="text-emerald-700">✓ Fits in {room.name}</p>
                      <p className={verdict.spot.spot.front >= 0.75 || verdict.spot.spot.front === 0 ? "text-stone-600" : "text-amber-700"}>
                        {verdict.spot.spot.wall ? `Best spot: against the ${wallName(verdict.spot.spot.wall)} wall` : "Best spot: free-standing, shown in orange below"}
                        {verdict.spot.spot.front > 0
                          ? `, with ${formatLength(verdict.spot.spot.front, unit)} clear in front${verdict.spot.spot.front < 0.75 ? " (a bit tight: 30″ is comfortable)" : ""}`
                          : ""}
                      </p>
                    </>
                  ) : (
                    <p className="text-red-700">✕ {verdict.spot.reason}</p>
                  )}
                </div>
              )}
              {room && <MiniPlan room={room} spec={spec} spot={verdict?.spot.ok ? verdict.spot.spot : null} />}
              <div className="flex gap-2">
                <button disabled={!verdict?.spot.ok} onClick={place} className="flex-1 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-40">
                  Place it there
                </button>
                <button
                  onClick={() => {
                    setSpec(null);
                    setSrc(null);
                    setLink("");
                  }}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
                >
                  Check another
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Tip({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-stone-50 p-3">
      <p className="font-semibold text-stone-800">
        {icon} {title}
      </p>
      <p className="mt-1">{children}</p>
    </div>
  );
}

/** The room from above with its furniture, and the piece being checked in orange at its best spot. */
function MiniPlan({ room, spec, spot }: { room: Room; spec: PieceSpec; spot: { x: number; y: number; rot: number } | null }) {
  const items = useStore((s) => s.items);
  const rooms = useStore((s) => s.rooms);
  const pad = 0.3;
  const inRoom = items.filter((it) => it.x >= room.x && it.x <= room.x + room.w && it.y >= room.y && it.y <= room.y + room.d && furnitureById(it.defId)?.mount !== "ceiling");
  const poly = (c: [number, number][]) => c.map((p) => p.join(",")).join(" ");
  return (
    <svg viewBox={`${room.x - pad} ${room.y - pad} ${room.w + pad * 2} ${room.d + pad * 2}`} className="h-56 w-full rounded-xl bg-[#fbfaf7]" aria-label={`Plan of ${room.name}`}>
      <rect x={room.x} y={room.y} width={room.w} height={room.d} fill="#efe6d8" stroke="#2b2724" strokeWidth={0.12} />
      {inRoom.map((it) => (
        <polygon key={it.id} points={poly(corners(it))} fill={/rug/.test(furnitureById(it.defId)?.base ?? it.defId) ? "#d9c8b0" : "#a8a29e"} fillOpacity={0.8} stroke="#57534e" strokeWidth={0.015} />
      ))}
      {doorSwings(rooms)
        .filter((d) => d.poly.some(([x, y]) => x >= room.x - 0.05 && x <= room.x + room.w + 0.05 && y >= room.y - 0.05 && y <= room.y + room.d + 0.05))
        .map((d, i) => (
          <polygon key={`door-${i}`} points={poly(d.poly)} fill="none" stroke="#0f766e" strokeWidth={0.03} strokeDasharray="0.08 0.06" />
        ))}
      {spot && <polygon points={poly(corners({ x: spot.x, y: spot.y, w: spec.w, d: spec.d, rot: spot.rot }))} fill={spec.colour ?? "#f97316"} fillOpacity={0.9} stroke="#ea580c" strokeWidth={0.05} />}
      <text x={room.x + 0.1} y={room.y + 0.3} fontSize={0.22} fill="#57534e">
        {room.name}
      </text>
    </svg>
  );
}
