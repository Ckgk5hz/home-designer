"use client";

import { TogetherSection } from "./Together";
import { useState } from "react";
import { MAT_LABEL, MAT_SWATCHES, furnitureById, materialChoices } from "@/lib/furniture";
import { useStore } from "@/lib/store";
import { fromDisplay, toDisplay } from "@/lib/units";
import type { Item } from "@/lib/types";
import { useImageUrl } from "@/lib/imageStore";
import FindPicker from "./FindPicker";
import { clearances, fitIssues, frontDir, gapLevel, onFloor, throughDoors } from "@/lib/fit";
import { formatLength } from "@/lib/units";
import { asset } from "@/lib/asset";

function PictureSection({ item }: { item: Item }) {
  const url = useImageUrl(item.imageId);
  const update = useStore((s) => s.updateItem);
  const finds = useStore((s) => s.finds);
  const label = item.defId === "cutout" ? "Furniture cutout" : item.defId === "poster" ? "Framed poster" : item.defId === "decal" ? "Wall decal" : "Rug from photo";
  return (
    <div className="flex flex-col gap-3">
      <div
        className="flex h-40 items-center justify-center overflow-hidden rounded-xl"
        style={{
          background: "repeating-conic-gradient(#ece8e1 0% 25%, #ffffff 0% 50%) 50% / 14px 14px",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img src={url} alt={item.name} className="max-h-full max-w-full object-contain" />}
      </div>
      <p className="text-xs text-stone-500">{label}</p>
      {item.sourceUrl && (
        <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="truncate text-xs text-orange-600 hover:underline">
          {item.sourceUrl.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)}
        </a>
      )}
      <label className="flex flex-col gap-1 text-xs text-stone-500">
        Price
        <input
          type="number"
          value={item.price ?? ""}
          placeholder="Add a price for the shopping list"
          onChange={(e) =>
            update(item.id, {
              price: e.target.value ? parseFloat(e.target.value) : undefined,
            })
          }
          className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-800 outline-none focus:border-orange-400"
        />
      </label>
      {item.defId === "cutout" && (
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" checked={!!item.billboard} onChange={(e) => update(item.id, { billboard: e.target.checked })} className="accent-orange-500" />
          Always face the camera in 3D
        </label>
      )}
      {item.defId === "poster" && item.parts.frame && (
        <div className="flex flex-wrap gap-1.5">
          <span className="w-full text-xs text-stone-500">Frame</span>
          {["#3b2a20", "#c49a6c", "#ffffff", "#111111", "#b8913a"].map((c) => (
            <button
              key={c}
              aria-label={c}
              onClick={() =>
                update(item.id, {
                  parts: {
                    ...item.parts,
                    frame: {
                      kind: c === "#b8913a" ? "brass" : c === "#ffffff" || c === "#111111" ? "lacquer" : "wood",
                      color: c,
                    },
                  },
                })
              }
              className={`h-7 w-7 rounded-full border shadow-sm ${item.parts.frame.color === c ? "ring-2 ring-orange-400 ring-offset-2" : "border-black/10"}`}
              style={{ background: c }}
            />
          ))}
        </div>
      )}
      {finds.length > 0 && item.defId !== "photorug" && <p className="text-[11px] text-stone-400">Tip: the same find can also be placed as a poster, decal or rug from My finds.</p>}
    </div>
  );
}

function Num({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const unit = useStore((s) => s.unit);
  return (
    <label className="flex flex-col gap-1 text-xs text-stone-500">
      {label}
      <div className="flex items-center rounded-lg border border-stone-200 bg-white focus-within:border-orange-400">
        <input
          type="number"
          step={0.05}
          value={toDisplay(value, unit)}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (Number.isFinite(v) && v > 0) onChange(fromDisplay(v, unit));
          }}
          className="w-full bg-transparent px-2 py-1.5 text-sm text-stone-800 outline-none"
        />
        <span className="pr-2 text-xs text-stone-400">{unit}</span>
      </div>
    </label>
  );
}

const inches = (v: number) => {
  const whole = Math.floor(v);
  const frac = v - whole;
  const eighths = Math.round(frac * 8);
  const f = ["", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8", ""][eighths];
  return `${eighths === 8 ? whole + 1 : whole}${f ? ` ${f}` : ""}"`;
};

/** The real product behind this piece: store, price, colour, measurements and a link to buy it. */
function ProductCard({ item }: { item: Item }) {
  const def = furnitureById(item.defId)!;
  const p = def.product!;
  const resized = Math.abs(item.w - def.w) > 0.01 || Math.abs(item.d - def.d) > 0.01 || Math.abs(item.h - def.h) > 0.01;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#0058a3]/20 bg-[#0058a3]/[0.04] p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="rounded bg-[#0058a3] px-1.5 py-px text-[10px] font-bold tracking-wide text-[#ffdb00]">{p.store}</span>
        <span className="text-lg font-semibold tabular-nums text-stone-900">${p.price % 1 ? p.price.toFixed(2) : p.price}</span>
      </div>
      <div className="text-sm text-stone-700">{p.colour}</div>
      <div className="text-xs text-stone-500">
        W {inches(p.size[0])} × D {inches(p.size[1])} × H {inches(p.size[2])}
      </div>
      {p.note && <div className="text-xs text-stone-500">{p.note}</div>}
      {resized && <div className="text-xs text-amber-700">Resized here: the real product is the size above.</div>}
      <a href={p.url} target="_blank" rel="noreferrer noopener" className="mt-1 rounded-lg bg-[#0058a3] px-3 py-2 text-center text-sm font-semibold text-white hover:bg-[#004f93]">
        View at {p.store} ↗
      </a>
      <p className="text-[10px] text-stone-400">Price checked {p.checked}. Stores change prices; edit it in the shopping list.</p>
    </div>
  );
}

const DIR_NAME = { n: "Behind", s: "In front", w: "Left", e: "Right" } as const;
const CHIP = {
  bad: "bg-red-50 text-red-700",
  tight: "bg-amber-50 text-amber-700",
  ok: "bg-emerald-50 text-emerald-700",
  neutral: "bg-stone-100 text-stone-600",
} as const;

/** Will it fit? Delivery through the doors, the space around it, and anything it clashes with. */
function FitSection({ item }: { item: Item }) {
  const rooms = useStore((s) => s.rooms);
  const items = useStore((s) => s.items);
  const unit = useStore((s) => s.unit);
  const doors = throughDoors(item, rooms);
  const mine = fitIssues(items, rooms).filter((i) => i.itemIds.includes(item.id));
  // Name directions relative to the piece's front, so "in front" means where you'd sit or walk.
  const order = ["s", "w", "n", "e"] as const;
  const turns = order.indexOf(frontDir(item.rot));
  const rel = (dir: "n" | "s" | "e" | "w") => DIR_NAME[order[(order.indexOf(dir) - turns + 4) % 4]];
  const gaps = clearances(item, items, rooms);
  const front = gaps.find((g) => g.front);
  const level = front ? gapLevel(front) : "ok";
  const otherName = front?.otherId ? items.find((o) => o.id === front.otherId)?.name : undefined;
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-stone-200 p-3 text-sm">
      <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">Will it fit?</span>
      {doors && (
        <p className={doors.fits ? "text-emerald-700" : "text-red-700"}>
          {doors.fits
            ? `✓ Gets through your narrowest door (${formatLength(doors.doorWidth, unit)} wide)`
            : `✕ Too big for your narrowest door: ${formatLength(doors.thinnest, unit)} at its thinnest, the door is ${formatLength(doors.doorWidth, unit)}`}
        </p>
      )}
      {mine.map((i, k) => (
        <p key={k} className="text-red-700">
          ✕ {i.text}
        </p>
      ))}
      {front && level !== "ok" && (
        <p className={level === "bad" ? "text-red-700" : "text-amber-700"}>
          {level === "bad" ? "✕" : "!"} {formatLength(front.dist, unit)} in front to the {otherName ?? "wall"}:{" "}
          {front.ideal[1] !== Infinity ? "14–18″ is ideal for reaching a coffee table" : "30″ is comfortable to walk past"}
        </p>
      )}
      {front && level === "ok" && (
        <p className="text-emerald-700">
          ✓ {formatLength(front.dist, unit)} clear in front{otherName ? ` to the ${otherName}` : ""}
        </p>
      )}
      {gaps.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {gaps.map((g) => (
            <span key={g.dir} className={`rounded-full px-2 py-0.5 text-xs ${CHIP[gapLevel(g)]}`}>
              {rel(g.dir)} {formatLength(g.dist, unit)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ItemPanel({ item }: { item: Item }) {
  const [tab, setTab] = useState<"style" | "size">("style");
  const update = useStore((s) => s.updateItem);
  const setPart = useStore((s) => s.setPart);
  const rotate = useStore((s) => s.rotateItem);
  const del = useStore((s) => s.deleteItem);
  const dup = useStore((s) => s.duplicateItem);
  const def = furnitureById(item.defId);
  const [openPart, setOpenPart] = useState<string | null>(Object.keys(item.parts)[0] ?? null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f7f3ed] text-2xl">
          {def && (def.thumb || !def.hidden) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={asset(`/thumbs/${def.thumb ?? def.id}.webp`)} alt="" className="h-full w-full object-contain mix-blend-multiply" />
          ) : (
            (def?.icon ?? "🪑")
          )}
        </span>
        <div className="min-w-0 flex-1">
          <input
            value={item.name}
            onChange={(e) => update(item.id, { name: e.target.value })}
            className="w-full rounded-lg border border-transparent bg-transparent px-1 text-lg font-semibold text-stone-800 outline-none hover:border-stone-200 focus:border-orange-400"
          />
          <p className="px-1 text-xs text-stone-500">{def?.category} · drag to move, R to rotate</p>
        </div>
      </div>

      {def?.product && <ProductCard item={item} />}

      {onFloor(item) && <FitSection item={item} />}

      <TogetherSection targetId={item.id} />

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1">
        {(["style", "size"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-md px-2 py-1.5 text-sm ${tab === t ? "bg-white font-semibold shadow-sm" : "text-stone-500"}`}>
            {t === "style" ? "Colours & materials" : "Size & position"}
          </button>
        ))}
      </div>

      {tab === "style" && item.imageId ? (
        <PictureSection item={item} />
      ) : tab === "style" ? (
        <div className="flex flex-col gap-2">
          {Object.entries(item.parts).map(([name, mat]) => {
            const open = openPart === name;
            return (
              <div key={name} className={`rounded-xl border ${open ? "border-orange-300 bg-white shadow-sm" : "border-stone-200 bg-white"}`}>
                <button onClick={() => setOpenPart(open ? null : name)} className="flex w-full items-center gap-3 px-3 py-2 text-left">
                  <span className="h-6 w-6 rounded-full border border-black/10 shadow-inner" style={{ background: mat.color }} />
                  <span className="flex-1 text-sm font-medium capitalize text-stone-800">{name}</span>
                  <span className="text-xs text-stone-500">{MAT_LABEL[mat.kind]}</span>
                </button>
                {open && (
                  <div className="flex flex-col gap-3 border-t border-stone-100 px-3 py-3">
                    {materialChoices(mat.kind).length > 1 && (
                      <div className="flex flex-wrap gap-1">
                        {materialChoices(mat.kind).map((k) => (
                          <button
                            key={k}
                            onClick={() =>
                              setPart(item.id, name, {
                                kind: k,
                                color: MAT_SWATCHES[k].includes(mat.color) ? mat.color : (MAT_SWATCHES[k][2] ?? MAT_SWATCHES[k][0]),
                              })
                            }
                            className={`rounded-full border px-2.5 py-1 text-xs ${mat.kind === k ? "border-orange-400 bg-orange-50 font-semibold" : "border-stone-200 bg-white text-stone-600"}`}
                          >
                            {MAT_LABEL[k]}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {MAT_SWATCHES[mat.kind].map((c) => (
                        <button
                          key={c}
                          aria-label={c}
                          onClick={() => setPart(item.id, name, { color: c })}
                          className={`h-7 w-7 rounded-full border shadow-sm transition hover:scale-110 ${mat.color === c ? "ring-2 ring-orange-400 ring-offset-2" : "border-black/10"}`}
                          style={{ background: c }}
                        />
                      ))}
                      <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full border border-dashed border-stone-400" style={{ background: mat.color }} title="Custom colour">
                        <input type="color" value={mat.color} onChange={(e) => setPart(item.id, name, { color: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" />
                      </label>
                    </div>
                    {["fabric", "velvet", "leather"].includes(mat.kind) && (
                      <>
                        <FindPicker
                          label="Print from My finds"
                          value={mat.imageId}
                          onPick={(imageId) => setPart(item.id, name, { imageId })}
                          onClear={() => setPart(item.id, name, { imageId: undefined })}
                        />
                        {mat.imageId && (
                          <label className="flex items-center gap-2 text-xs text-stone-500">
                            Print size
                            <input
                              type="range"
                              min={0.15}
                              max={2}
                              step={0.05}
                              value={mat.imageScale ?? 0.5}
                              onChange={(e) =>
                                setPart(item.id, name, {
                                  imageScale: parseFloat(e.target.value),
                                })
                              }
                              className="flex-1 accent-orange-500"
                            />
                          </label>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-2">
            <Num
              label="Width"
              value={item.w}
              onChange={(w) => update(item.id, item.imageId ? (item.defId === "photorug" ? { w, d: (item.d * w) / item.w } : { w, h: (item.h * w) / item.w }) : { w })}
            />
            <Num label="Depth" value={item.d} onChange={(d) => update(item.id, item.defId === "photorug" ? { d, w: (item.w * d) / item.d } : { d })} />
            <Num label="Height" value={item.h} onChange={(h) => update(item.id, item.imageId && item.defId !== "photorug" ? { h, w: (item.w * h) / item.h } : { h })} />
          </div>
          {def && def.mount !== "floor" && <Num label="Height above floor" value={item.elevation} onChange={(elevation) => update(item.id, { elevation })} />}
          <div className="flex flex-col gap-2">
            <span className="text-xs text-stone-500">Rotation · {Math.round(item.rot)}°</span>
            <input type="range" min={0} max={359} step={1} value={item.rot} onChange={(e) => update(item.id, { rot: parseFloat(e.target.value) })} className="accent-orange-500" />
            <div className="grid grid-cols-4 gap-1">
              {[-90, -15, 15, 90].map((d) => (
                <button key={d} onClick={() => rotate(item.id, d)} className="rounded-md border border-stone-200 bg-white py-1 text-xs hover:border-orange-300">
                  {d > 0 ? "↻" : "↺"} {Math.abs(d)}°
                </button>
              ))}
            </div>
          </div>
          {def && !item.imageId && (
            <button onClick={() => update(item.id, { w: def.w, d: def.d, h: def.h })} className="self-start text-xs text-orange-600 hover:underline">
              Reset to standard size
            </button>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={() => dup(item.id)} className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:bg-stone-50">
          Duplicate
        </button>
        <button onClick={() => del(item.id)} className="flex-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">
          Delete
        </button>
      </div>
    </div>
  );
}
