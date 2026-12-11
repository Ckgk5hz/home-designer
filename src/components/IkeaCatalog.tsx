"use client";

import { useEffect, useMemo, useState } from "react";
import { IKEA_DEPTS, IKEA_PRODUCTS, type IkeaProduct } from "@/lib/ikeaCatalog";
import { placeBest, targetRoom } from "@/lib/placeBest";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { formatLength } from "@/lib/units";
import { asset } from "@/lib/asset";

const TOTAL_COLOURS = IKEA_PRODUCTS.reduce((n, p) => n + p.variants.length, 0);

type Sort = "ikea" | "low" | "high";

/** IKEA's catalogue, laid out like its website: departments down the side, products in a grid. */
export default function IkeaCatalog() {
  const open = useUI((s) => s.catalogue);
  const close = () => useUI.getState().openCatalogue(false);
  const [dept, setDept] = useState<string>("All");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("ikea");
  const [max, setMax] = useState<number>(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    let out = IKEA_PRODUCTS.filter(
      (p) =>
        (dept === "All" || p.dept === dept) &&
        (!max || p.price <= max) &&
        words.every((w) => `${p.name} ${p.dept} ${p.variants.map((v) => v.colour).join(" ")}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(w.normalize("NFD").replace(/[̀-ͯ]/g, ""))),
    );
    if (sort !== "ikea") out = [...out].sort((a, b) => (sort === "low" ? a.price - b.price : b.price - a.price));
    return out;
  }, [dept, q, sort, max]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/40 p-4 backdrop-blur-sm" onClick={close}>
      <div className="flex w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="IKEA catalogue">
        <header className="flex items-center gap-3 border-b border-stone-200 bg-[#0058a3] px-5 py-3 text-white">
          <span className="rounded bg-[#ffdb00] px-2 py-0.5 text-sm font-black tracking-wide text-[#0058a3]">IKEA</span>
          <div className="mr-auto min-w-0">
            <h2 className="text-lg font-semibold leading-tight">IKEA catalogue</h2>
            <p className="text-xs text-white/80">
              {IKEA_PRODUCTS.length} products · {TOTAL_COLOURS} colours · real names, sizes and US prices from ikea.com, December 2026
            </p>
          </div>
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search KIVIK, bookcase, green sofa…"
            className="w-60 min-w-0 rounded-full border-0 bg-white px-4 py-2 text-sm text-stone-800 outline-none ring-2 ring-transparent focus:ring-[#ffdb00]"
          />
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-full bg-white px-3 py-2 text-sm text-stone-800" aria-label="Sort">
            <option value="ikea">Sort: IKEA order</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
          <select value={max} onChange={(e) => setMax(+e.target.value)} className="rounded-full bg-white px-3 py-2 text-sm text-stone-800" aria-label="Price">
            <option value={0}>Any price</option>
            <option value={50}>Under $50</option>
            <option value={100}>Under $100</option>
            <option value={250}>Under $250</option>
            <option value={500}>Under $500</option>
            <option value={1000}>Under $1,000</option>
          </select>
          <button onClick={close} className="shrink-0 rounded-full bg-white/15 px-3 py-2 text-sm hover:bg-white/25" aria-label="Close catalogue">
            ✕
          </button>
        </header>
        <div className="flex min-h-0 flex-1">
          <nav className="w-52 shrink-0 overflow-y-auto border-r border-stone-200 bg-stone-50 p-2 text-sm">
            {["All", ...IKEA_DEPTS].map((d) => {
              const n = d === "All" ? IKEA_PRODUCTS.length : IKEA_PRODUCTS.filter((p) => p.dept === d).length;
              return (
                <button
                  key={d}
                  onClick={() => setDept(d)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left ${dept === d ? "bg-[#0058a3] font-semibold text-white" : "text-stone-700 hover:bg-stone-200/70"}`}
                >
                  <span>{d}</span>
                  <span className={dept === d ? "text-white/80" : "text-stone-400"}>{n}</span>
                </button>
              );
            })}
            <p className="mt-3 px-3 text-xs leading-relaxed text-stone-500">
              Not here? Use <b>Check any furniture</b> with a link to any IKEA, Amazon, Wayfair, Temu or Pinterest page.
            </p>
          </nav>
          <div className="min-w-0 flex-1 overflow-y-auto p-4">
            <p className="mb-3 text-sm text-stone-500">
              {list.length} {list.length === 1 ? "product" : "products"}
              {dept !== "All" ? ` in ${dept}` : ""}. <b>Add to room</b> puts it in the best free spot of {targetRoom()?.name ?? "your home"}.
            </p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
              {list.map((p) => (
                <ProductCard key={p.id} p={p} onAdded={(msg) => setToast(msg)} />
              ))}
            </div>
            {!list.length && <p className="p-8 text-center text-stone-500">Nothing matches. Try another word, or a different department.</p>}
          </div>
        </div>
        {toast && (
          <div className="flex items-center justify-between gap-3 border-t border-stone-200 bg-emerald-50 px-5 py-2 text-sm text-emerald-900">
            <span>{toast}</span>
            <button onClick={close} className="rounded-full bg-emerald-700 px-3 py-1 text-white hover:bg-emerald-800">
              See it in the plan
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ProductCard({ p, onAdded }: { p: IkeaProduct; onAdded: (msg: string) => void }) {
  const [v, setV] = useState(0);
  const unit = useStore((s) => s.unit);
  const variant = p.variants[v];
  const typical = !p.exact.every(Boolean);
  const add = () => {
    const room = targetRoom();
    if (!room) return onAdded("Add a room first.");
    const res = placeBest({ defId: p.id, w: p.size[0], d: p.size[1], h: p.size[2], name: `${p.name}, ${variant.colour}`, price: p.price, sourceUrl: variant.url, colour: variant.hex }, room);
    onAdded(res.id ? `Added ${p.name} (${variant.colour}) to ${room.name}, in the spot with the most room around it.` : `Couldn't add it: ${res.reason}.`);
  };
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:shadow-md">
      <div className="relative flex h-32 items-center justify-center" style={{ background: `color-mix(in srgb, ${variant.hex} 28%, #f7f3ed)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/thumbs/${p.thumb}.webp`)} alt="" loading="lazy" className="h-full w-full object-contain mix-blend-multiply" />
        <span className="absolute left-2 top-2 rounded bg-[#0058a3] px-1.5 py-0.5 text-[10px] font-bold text-[#ffdb00]">IKEA</span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <p className="text-sm font-semibold leading-snug text-stone-800">{p.name}</p>
        <p className="text-base font-bold text-stone-900">${p.price.toFixed(p.price % 1 ? 2 : 0)}</p>
        <p className="text-xs text-stone-500" title={typical ? "Measurements IKEA's listing doesn't give use a typical size for this kind of piece" : "IKEA's listed size"}>
          {formatLength(p.size[0], unit)} × {formatLength(p.size[1], unit)}
          {p.kind !== "rug" ? ` × ${formatLength(p.size[2], unit)}` : ""}
          {typical ? " · some typical" : ""}
        </p>
        <div className="mt-1 flex flex-wrap gap-1">
          {p.variants.map((c, i) => (
            <button
              key={c.url}
              onClick={() => setV(i)}
              title={c.colour}
              aria-label={c.colour}
              className={`h-5 w-5 rounded-full border ${i === v ? "ring-2 ring-[#0058a3] ring-offset-1" : "border-stone-300"}`}
              style={{ background: c.hex }}
            />
          ))}
        </div>
        <p className="truncate text-xs text-stone-600" title={variant.colour}>
          {variant.colour}
        </p>
        <div className="mt-auto grid grid-cols-2 gap-1 pt-1.5">
          <button onClick={add} className="rounded-lg bg-[#0058a3] px-2 py-1.5 text-xs font-semibold text-white hover:bg-[#004f93]">
            Add to room
          </button>
          <button
            onClick={() => useUI.getState().openChecker({ productId: p.id, variant: v })}
            className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Will it fit?
          </button>
          <a href={variant.url} target="_blank" rel="noreferrer" className="col-span-2 text-center text-xs text-[#0058a3] hover:underline">
            View at IKEA ↗
          </a>
        </div>
      </div>
    </div>
  );
}
