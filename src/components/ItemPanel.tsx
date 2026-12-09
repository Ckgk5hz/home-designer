"use client";

import { useState } from "react";
import { MAT_LABEL, MAT_SWATCHES, furnitureById, materialChoices } from "@/lib/furniture";
import { useStore } from "@/lib/store";
import { fromDisplay, toDisplay } from "@/lib/units";
import type { Item } from "@/lib/types";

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
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-2xl">{def?.icon ?? "🪑"}</span>
        <div className="min-w-0 flex-1">
          <input
            value={item.name}
            onChange={(e) => update(item.id, { name: e.target.value })}
            className="w-full rounded-lg border border-transparent bg-transparent px-1 text-lg font-semibold text-stone-800 outline-none hover:border-stone-200 focus:border-orange-400"
          />
          <p className="px-1 text-xs text-stone-500">{def?.category} · drag to move, R to rotate</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1">
        {(["style", "size"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-md px-2 py-1.5 text-sm ${tab === t ? "bg-white font-semibold shadow-sm" : "text-stone-500"}`}
          >
            {t === "style" ? "Colours & materials" : "Size & position"}
          </button>
        ))}
      </div>

      {tab === "style" ? (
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
                            onClick={() => setPart(item.id, name, { kind: k, color: MAT_SWATCHES[k].includes(mat.color) ? mat.color : MAT_SWATCHES[k][2] ?? MAT_SWATCHES[k][0] })}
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
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-2">
            <Num label="Width" value={item.w} onChange={(w) => update(item.id, { w })} />
            <Num label="Depth" value={item.d} onChange={(d) => update(item.id, { d })} />
            <Num label="Height" value={item.h} onChange={(h) => update(item.id, { h })} />
          </div>
          {def && def.mount !== "floor" && <Num label="Height above floor" value={item.elevation} onChange={(elevation) => update(item.id, { elevation })} />}
          <div className="flex flex-col gap-2">
            <span className="text-xs text-stone-500">Rotation · {Math.round(item.rot)}°</span>
            <input
              type="range"
              min={0}
              max={359}
              step={1}
              value={item.rot}
              onChange={(e) => update(item.id, { rot: parseFloat(e.target.value) })}
              className="accent-orange-500"
            />
            <div className="grid grid-cols-4 gap-1">
              {[-90, -15, 15, 90].map((d) => (
                <button key={d} onClick={() => rotate(item.id, d)} className="rounded-md border border-stone-200 bg-white py-1 text-xs hover:border-orange-300">
                  {d > 0 ? "↻" : "↺"} {Math.abs(d)}°
                </button>
              ))}
            </div>
          </div>
          {def && (
            <button
              onClick={() => update(item.id, { w: def.w, d: def.d, h: def.h })}
              className="self-start text-xs text-orange-600 hover:underline"
            >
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
