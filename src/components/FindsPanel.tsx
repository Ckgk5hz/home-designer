"use client";

import { VoteBar } from "./Together";
import { useCallback, useEffect, useRef, useState } from "react";
import { aiRemove, imageSize, quickRemove } from "@/lib/bgremove";
import { deleteImage, newImageId, putImage, useImageUrl } from "@/lib/imageStore";
import { useStore } from "@/lib/store";
import { PLACEABLE_TYPES, dominantColour, guessType, parseSize } from "@/lib/productMatch";
import type { Find, PlaceAs } from "@/lib/types";
import { fetchImage, STATIC, unfurl } from "@/lib/asset";

const uid = () => Math.random().toString(36).slice(2, 10);
const CHECKER = "repeating-conic-gradient(#ece8e1 0% 25%, #ffffff 0% 50%) 50% / 14px 14px";

/** Shrinks very large photos so they don't fill up the browser's storage. */
async function normalise(blob: Blob): Promise<Blob> {
  const { w, h } = await imageSize(blob);
  const max = 2048;
  if (Math.max(w, h) <= max && blob.size < 3_000_000) return blob;
  const k = max / Math.max(w, h);
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = Math.round(w * Math.min(1, k));
  c.height = Math.round(h * Math.min(1, k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  const type = blob.type === "image/png" ? "image/png" : "image/jpeg";
  return new Promise((res) => c.toBlob((b) => res(b!), type, 0.9));
}

async function addFromBlob(blob: Blob, meta: Partial<Find> = {}) {
  const b = await normalise(blob);
  const { w, h } = await imageSize(b);
  const originalId = newImageId();
  await putImage(originalId, b);
  const f: Find = {
    id: uid(),
    title: meta.title ?? "Saved find",
    sourceUrl: meta.sourceUrl,
    site: meta.site,
    price: meta.price,
    text: meta.text,
    originalId,
    aspect: w / h,
    createdAt: Date.now(),
  };
  useStore.getState().addFind(f);
  return f;
}

async function addFromLink(link: string) {
  const { ok, info } = await unfurl(link);
  if (!ok) throw new Error(STATIC ? "The online version can't open shop pages. Save the product picture and upload it instead." : (info.error ?? "Couldn't read that link."));
  if (!info.image) throw new Error("No picture found on that page. Save the image and upload it instead.");
  const img = await fetchImage(info.image);
  if (!img?.ok) throw new Error((await img?.text()) || "Couldn't download the picture.");
  return addFromBlob(await img.blob(), { title: info.title ?? info.site, sourceUrl: link, site: info.site, price: info.price ?? undefined, text: info.text ?? undefined });
}

function FindCard({ f }: { f: Find }) {
  const url = useImageUrl(f.cutoutId ?? f.originalId);
  const update = useStore((s) => s.updateFind);
  const remove = useStore((s) => s.deleteFind);
  const place = useStore((s) => s.placeFind);
  const place3D = useStore((s) => s.placeFind3D);
  const text = `${f.title} ${f.text ?? ""}`;
  const guess = guessType(text);
  const size = parseSize(text);
  const [kind, setKind] = useState<string>(guess?.id ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const cut = async (mode: "quick" | "ai") => {
    setErr(null);
    setBusy(mode === "quick" ? "Removing background…" : "Starting…");
    try {
      const { getImage } = await import("@/lib/imageStore");
      const src = await getImage(f.originalId);
      if (!src) throw new Error("Image missing");
      const out = mode === "quick" ? await quickRemove(src) : await aiRemove(src, setBusy);
      const id = newImageId();
      await putImage(id, out);
      const { w, h } = await imageSize(out);
      if (f.cutoutId) void deleteImage(f.cutoutId);
      update(f.id, { cutoutId: id, aspect: w / h });
    } catch (e) {
      setErr(mode === "ai" ? `AI cutout failed: ${(e as Error).message}. Try Quick instead.` : (e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const undoCut = async () => {
    if (!f.cutoutId) return;
    const { getImage } = await import("@/lib/imageStore");
    const src = await getImage(f.originalId);
    const size = src ? await imageSize(src) : null;
    void deleteImage(f.cutoutId);
    update(f.id, { cutoutId: undefined, aspect: size ? size.w / size.h : f.aspect });
  };

  const build3D = async () => {
    if (!kind) return;
    const { getImage } = await import("@/lib/imageStore");
    const img = await getImage(f.cutoutId ?? f.originalId);
    const colour = img ? await dominantColour(img).catch(() => null) : null;
    place3D(f.id, kind, { size, colour });
  };

  const placeBtn = (as: PlaceAs, label: string, icon: string) => (
    <button
      onClick={() => place(f.id, as)}
      className="flex flex-col items-center gap-0.5 rounded-lg border border-stone-200 bg-white px-1 py-1 text-[10px] text-stone-700 hover:border-orange-300 hover:bg-orange-50"
    >
      <span className="text-sm">{icon}</span>
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-white p-2 shadow-sm">
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("application/x-find", f.id);
          e.dataTransfer.effectAllowed = "copy";
        }}
        className="relative flex h-32 cursor-grab items-center justify-center overflow-hidden rounded-lg"
        style={{ background: f.cutoutId ? CHECKER : "#f5f3ef" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img src={url} alt={f.title} className="max-h-full max-w-full object-contain" draggable={false} />}
        {busy && <div className="absolute inset-0 flex items-center justify-center bg-white/80 px-3 text-center text-xs font-medium text-stone-700">{busy}</div>}
        <button
          onClick={() => {
            remove(f.id);
            void deleteImage(f.originalId);
            if (f.cutoutId) void deleteImage(f.cutoutId);
          }}
          className="absolute right-1 top-1 rounded-full bg-white/90 px-1.5 text-xs text-stone-500 shadow hover:text-red-600"
          aria-label="Delete find"
        >
          ✕
        </button>
      </div>
      <input
        value={f.title}
        onChange={(e) => update(f.id, { title: e.target.value })}
        className="rounded px-1 text-xs font-medium text-stone-800 outline-none hover:bg-stone-50 focus:bg-stone-50"
      />
      {(f.site || f.price) && (
        <p className="px-1 text-[10px] text-stone-500">
          {f.site}
          {f.price ? ` · ${f.price.toLocaleString()}` : ""}
        </p>
      )}
      <div className="px-0.5">
        <VoteBar targetId={f.id} compact />
      </div>
      <div className="flex gap-1">
        {f.cutoutId ? (
          <button onClick={undoCut} className="flex-1 rounded-lg bg-stone-100 px-2 py-1 text-[11px] text-stone-600 hover:bg-stone-200">
            Restore background
          </button>
        ) : (
          <>
            <button disabled={!!busy} onClick={() => cut("quick")} className="flex-1 rounded-lg bg-stone-900 px-2 py-1 text-[11px] font-medium text-white hover:bg-stone-700 disabled:opacity-50" title="Instant, best on plain backgrounds">
              ✂️ Quick cutout
            </button>
            <button disabled={!!busy} onClick={() => cut("ai")} className="flex-1 rounded-lg border border-stone-300 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50" title="Works on busy photos; downloads a model once">
              ✨ AI cutout
            </button>
          </>
        )}
      </div>
      {err && <p className="text-[10px] text-red-600">{err}</p>}
      <div className="flex flex-col gap-1 rounded-lg bg-orange-50 p-1.5">
        <div className="flex items-center gap-1">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            aria-label="What is it?"
            className="min-w-0 flex-1 rounded-md border border-orange-200 bg-white px-1 py-1 text-[11px] text-stone-700"
          >
            <option value="">What is it?</option>
            {PLACEABLE_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <button disabled={!kind} onClick={build3D} className="rounded-md bg-orange-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-orange-600 disabled:opacity-40">
            Place in 3D
          </button>
        </div>
        <p className="px-0.5 text-[10px] text-orange-800/80">
          {size ? `Size from the listing: ${size.w.toFixed(2)} × ${size.d.toFixed(2)}${size.h ? ` × ${size.h.toFixed(2)}` : ""} m` : "No size in the listing: uses a typical size"}
          {guess ? ` · looks like a ${guess.label.toLowerCase()}` : ""}
        </p>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {placeBtn("cutout", "Furniture", "🪑")}
        {placeBtn("poster", "Poster", "🖼️")}
        {placeBtn("decal", "Decal", "🌸")}
        {placeBtn("rug", "Rug", "🟫")}
      </div>
    </div>
  );
}

export default function FindsPanel() {
  const finds = useStore((s) => s.finds);
  const [link, setLink] = useState("");
  const [status, setStatus] = useState<{ busy?: boolean; error?: string } | null>(null);
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const importFiles = useCallback(async (files: FileList | File[]) => {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setStatus({ busy: true });
    try {
      for (const file of list) await addFromBlob(file, { title: file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").slice(0, 60) || "Photo" });
      setStatus(null);
    } catch (e) {
      setStatus({ error: (e as Error).message });
    }
  }, []);

  const importLink = useCallback(async (value: string) => {
    if (!value.trim()) return;
    setStatus({ busy: true });
    try {
      await addFromLink(value.trim());
      setLink("");
      setStatus(null);
    } catch (e) {
      setStatus({ error: (e as Error).message });
    }
  }, []);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.length) {
        e.preventDefault();
        void importFiles(files);
        return;
      }
      const text = e.clipboardData?.getData("text") ?? "";
      if (/^https?:\/\//.test(text.trim())) {
        e.preventDefault();
        void importLink(text);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [importFiles, importLink]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (e.dataTransfer.files.length) void importFiles(e.dataTransfer.files);
          else {
            const text = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
            if (text) void importLink(text);
          }
        }}
        onClick={() => fileRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-3 py-4 text-center transition ${
          over ? "border-orange-400 bg-orange-50" : "border-stone-300 bg-stone-50 hover:border-orange-300"
        }`}
      >
        <span className="text-2xl">📌</span>
        <span className="text-xs font-semibold text-stone-700">Drop photos or screenshots</span>
        <span className="text-[11px] text-stone-500">or click to browse · paste with Ctrl/⌘+V</span>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && importFiles(e.target.files)} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void importLink(link);
        }}
        className="flex gap-1"
      >
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Pinterest, Amazon or shop link"
          className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-orange-400"
        />
        <button className="rounded-lg bg-orange-500 px-3 text-xs font-semibold text-white hover:bg-orange-600">Add</button>
      </form>
      {status?.busy && <p className="text-xs text-stone-500">Importing…</p>}
      {status?.error && <p className="text-xs text-red-600">{status.error}</p>}
      {finds.length === 0 ? (
        <p className="rounded-xl bg-stone-100 p-3 text-[11px] leading-relaxed text-stone-600">
          Save sofas, lamps, posters, bedsheet prints or rugs you like. Cut them out, then place them as furniture, a framed poster, a wall decal or a rug. Prints can also go on beds, cushions and walls from the style panels.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {finds.map((f) => (
            <FindCard key={f.id} f={f} />
          ))}
        </div>
      )}
    </div>
  );
}
