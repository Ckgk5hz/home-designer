"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useStore, type LightsMode } from "@/lib/store";
import { formatHour } from "@/lib/daylight";
import Palette from "./Palette";
import { PeopleSwitcher } from "./Together";
import ShoppingList from "./ShoppingList";
import { ShareDialog, SharedLinkBanner } from "./ShareDialog";
import Inspector from "./Inspector";
import PlanView from "./PlanView";

const View3D = dynamic(() => import("./View3D"), { ssr: false, loading: () => <Loading /> });

function Loading() {
  return <div className="flex h-full items-center justify-center text-sm text-stone-500">Loading 3D…</div>;
}

const TIMES: [number, string][] = [
  [8, "Morning"],
  [12.5, "Noon"],
  [17.6, "Golden hour"],
  [21, "Night"],
];

function TimeOfDay() {
  const hour = useStore((s) => s.hour);
  const setHour = useStore((s) => s.setHour);
  const lights = useStore((s) => s.lights);
  const setLights = useStore((s) => s.setLights);
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 rounded-lg bg-stone-100 px-2.5 py-1">
        <span className="text-sm" aria-hidden>
          {hour < 6.5 || hour > 19.3 ? "☾" : "☀"}
        </span>
        <input
          aria-label="Time of day"
          type="range"
          min={5}
          max={23.5}
          step={0.25}
          value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
          className="w-32 accent-orange-500"
        />
        <span className="w-16 text-xs tabular-nums text-stone-700">{formatHour(hour)}</span>
      </div>
      <div className="hidden gap-1 xl:flex">
        {TIMES.map(([h, label]) => (
          <button
            key={label}
            onClick={() => setHour(h)}
            className={`rounded-md px-2 py-1 text-xs ${Math.abs(hour - h) < 0.01 ? "bg-orange-100 text-orange-700" : "text-stone-500 hover:bg-stone-100"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-1.5 text-sm text-stone-600">
        Lights
        <select value={lights} onChange={(e) => setLights(e.target.value as LightsMode)} className="rounded-md border border-stone-200 bg-white px-1.5 py-0.5 text-sm">
          <option value="auto">Auto</option>
          <option value="on">On</option>
          <option value="off">Off</option>
        </select>
      </label>
    </div>
  );
}

function WalkHint() {
  const setView = useStore((s) => s.setView);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-stone-900/80 px-4 py-2 text-xs text-white shadow-lg backdrop-blur">
        <span>Drag to look · WASD or arrows to move · Shift to hurry · double-click the floor to walk there</span>
        <button onClick={() => setView("3d")} className="rounded-full bg-white/15 px-2.5 py-0.5 hover:bg-white/25">
          Exit (Esc)
        </button>
      </div>
    </div>
  );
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
  const [panel, setPanel] = useState<"shop" | "share" | null>(null);

  useEffect(() => setHydrated(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA") return;
      const { selection, deleteRoom, deleteOpening, deleteItem, rotateItem, moveItem, duplicateItem, items, select } = useStore.getState();
      if (e.key === "Escape") {
        if (useStore.getState().view === "walk") useStore.getState().setView("3d");
        else select(null);
      }
      if (useStore.getState().view === "walk") return;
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
      <SharedLinkBanner />
      <header className="flex items-center gap-4 border-b border-stone-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white">⌂</span>
          <span className="font-semibold text-stone-800">Home Designer</span>
        </div>
        <Toggle value={view} options={[["2d", "2D plan"], ["3d", "3D"], ["walk", "Walk"]]} onChange={setView} />
        {view === "3d" && (
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input type="checkbox" checked={cutaway} onChange={(e) => setCutaway(e.target.checked)} className="accent-orange-500" />
            Low walls
          </label>
        )}
        {view !== "2d" && <TimeOfDay />}
        <div className="ml-auto flex items-center gap-2">
          <PeopleSwitcher />
          <button onClick={() => setPanel("shop")} className="rounded-lg px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-100">
            🛒 Shopping list
          </button>
          <button onClick={() => setPanel("share")} className="rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-stone-700">
            Share
          </button>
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
        <main className="relative min-w-0 flex-1">
          {view === "2d" ? <PlanView /> : <View3D />}
          {view === "walk" && <WalkHint />}
        </main>
        <Inspector />
      </div>
      {panel === "shop" && <ShoppingList onClose={() => setPanel(null)} />}
      {panel === "share" && <ShareDialog onClose={() => setPanel(null)} />}
    </div>
  );
}
