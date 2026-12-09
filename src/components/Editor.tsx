"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import Palette from "./Palette";
import Inspector from "./Inspector";
import PlanView from "./PlanView";

const View3D = dynamic(() => import("./View3D"), { ssr: false, loading: () => <Loading /> });

function Loading() {
  return <div className="flex h-full items-center justify-center text-sm text-stone-500">Loading 3D…</div>;
}

function Toggle<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-lg bg-stone-100 p-0.5">
      {options.map(([v, label]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`rounded-md px-3 py-1 text-sm transition ${value === v ? "bg-white font-semibold text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function Editor() {
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const unit = useStore((s) => s.unit);
  const setUnit = useStore((s) => s.setUnit);
  const cutaway = useStore((s) => s.cutaway);
  const setCutaway = useStore((s) => s.setCutaway);
  const loadSample = useStore((s) => s.loadSample);
  const clearAll = useStore((s) => s.clearAll);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => setHydrated(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA") return;
      const { selection, deleteRoom, deleteOpening, deleteItem, rotateItem, moveItem, duplicateItem, items, select } = useStore.getState();
      if (e.key === "Escape") select(null);
      if ((e.key === "Delete" || e.key === "Backspace") && selection) {
        if (selection.kind === "opening") deleteOpening(selection.roomId, selection.openingId);
        else if (selection.kind === "item") deleteItem(selection.itemId);
        else deleteRoom(selection.roomId);
      }
      if (selection?.kind === "item") {
        const it = items.find((q) => q.id === selection.itemId);
        if (!it) return;
        if (e.key === "r" || e.key === "R") rotateItem(it.id, e.shiftKey ? -15 : 15);
        if ((e.metaKey || e.ctrlKey) && e.key === "d") {
          e.preventDefault();
          duplicateItem(it.id);
        }
        const step = e.shiftKey ? 0.25 : 0.05;
        const nudge: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        if (nudge[e.key]) {
          e.preventDefault();
          moveItem(it.id, it.x + nudge[e.key][0], it.y + nudge[e.key][1]);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!hydrated) return <Loading />;

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center gap-4 border-b border-stone-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white">⌂</span>
          <span className="font-semibold text-stone-800">Home Designer</span>
        </div>
        <Toggle value={view} options={[["2d", "2D plan"], ["3d", "3D"]]} onChange={setView} />
        {view === "3d" && (
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input type="checkbox" checked={cutaway} onChange={(e) => setCutaway(e.target.checked)} className="accent-orange-500" />
            Low walls
          </label>
        )}
        <div className="ml-auto flex items-center gap-3">
          <Toggle value={unit} options={[["ft", "ft"], ["m", "m"]]} onChange={setUnit} />
          <button onClick={loadSample} className="rounded-lg px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100">
            Sample 2BHK
          </button>
          <button onClick={clearAll} className="rounded-lg px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100">
            Clear
          </button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <Palette />
        <main className="relative min-w-0 flex-1">{view === "2d" ? <PlanView /> : <View3D />}</main>
        <Inspector />
      </div>
    </div>
  );
}
