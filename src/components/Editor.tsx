"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useStore, type LightsMode, type Quality } from "@/lib/store";
import { formatHour } from "@/lib/time";
import Palette from "./Palette";
import { PeopleSwitcher } from "./Together";
import { SharedLinkBanner } from "./ShareDialog";
import ErrorBoundary from "./ErrorBoundary";
import Inspector from "./Inspector";
import PlanView from "./PlanView";
import IkeaCatalog from "./IkeaCatalog";
import FurnitureChecker from "./FurnitureChecker";
import { useUI } from "@/lib/ui";

const load3D = () => import("./View3D");
const View3D = dynamic(load3D, { ssr: false, loading: () => <Loading /> });
// Panels that open on demand ship in their own chunks.
const ShoppingList = dynamic(() => import("./ShoppingList"), { ssr: false });
const ShareDialog = dynamic(() => import("./ShareDialog").then((m) => m.ShareDialog), { ssr: false });

function ThreeFallback({ error, retry }: { error: Error; retry: () => void }) {
  const setView = useStore((s) => s.setView);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-sm text-stone-600">
      <p className="text-base font-semibold text-stone-800">The 3D view couldn&apos;t start</p>
      <p className="max-w-md">{/webgl/i.test(error.message) ? "This browser or device has WebGL turned off." : error.message}</p>
      <div className="flex gap-2">
        <button onClick={retry} className="rounded-lg bg-stone-900 px-3 py-1.5 text-white">
          Try again
        </button>
        <button onClick={() => setView("2d")} className="rounded-lg border border-stone-200 px-3 py-1.5">
          Back to the plan
        </button>
      </div>
    </div>
  );
}

function Loading() {
  return <div className="flex h-full items-center justify-center text-sm text-stone-500">Loading 3D…</div>;
}

const TIMES: [number, string][] = [
  [8, "Morning"],
  [12.5, "Noon"],
  [17.6, "Golden hour"],
  [21, "Night"],
];

/** Floating controls over the 3D views: time of day, lights, walls and render quality. */
function SceneBar({ walk }: { walk: boolean }) {
  const hour = useStore((s) => s.hour);
  const setHour = useStore((s) => s.setHour);
  const lights = useStore((s) => s.lights);
  const setLights = useStore((s) => s.setLights);
  const cutaway = useStore((s) => s.cutaway);
  const setCutaway = useStore((s) => s.setCutaway);
  const quality = useStore((s) => s.quality);
  const setQuality = useStore((s) => s.setQuality);
  const select = "rounded-md border border-stone-200 bg-white/80 px-1.5 py-0.5 text-xs text-stone-700";
  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-center">
      <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-white/60 bg-white/75 px-3 py-2 text-xs text-stone-600 shadow-lg backdrop-blur-md">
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
          className="w-28 accent-orange-500"
        />
        <span className="w-16 whitespace-nowrap tabular-nums text-stone-800">{formatHour(hour)}</span>
        <div className="flex gap-0.5">
          {TIMES.map(([h, label]) => (
            <button
              key={label}
              onClick={() => setHour(h)}
              className={`whitespace-nowrap rounded-md px-2 py-1 ${Math.abs(hour - h) < 0.01 ? "bg-orange-100 text-orange-700" : "hover:bg-stone-100"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5">
          Lights
          <select value={lights} onChange={(e) => setLights(e.target.value as LightsMode)} className={select}>
            <option value="auto">Auto</option>
            <option value="on">On</option>
            <option value="off">Off</option>
          </select>
        </label>
        {!walk && (
          <label className="flex items-center gap-1.5 whitespace-nowrap">
            <input type="checkbox" checked={cutaway} onChange={(e) => setCutaway(e.target.checked)} className="accent-orange-500" />
            Low walls
          </label>
        )}
        <label className="flex items-center gap-1.5" title="Render quality">
          <span aria-hidden>✨</span>
          <select aria-label="Render quality" value={quality} onChange={(e) => setQuality(e.target.value as Quality)} className={select}>
            <option value="low">Fast</option>
            <option value="medium">Balanced</option>
            <option value="high">Best</option>
          </select>
        </label>
      </div>
    </div>
  );
}

function MoreMenu() {
  const loadSample = useStore((s) => s.loadSample);
  const clearAll = useStore((s) => s.clearAll);
  const ref = useRef<HTMLDetailsElement>(null);
  const run = (f: () => void) => () => {
    f();
    if (ref.current) ref.current.open = false;
  };
  return (
    <details ref={ref} className="relative">
      <summary className="flex cursor-pointer list-none items-center rounded-lg px-2.5 py-1.5 text-sm text-stone-600 hover:bg-stone-100" aria-label="More">
        •••
      </summary>
      <div className="absolute right-0 top-10 z-30 flex w-44 flex-col rounded-xl border border-stone-200 bg-white p-1 shadow-xl">
        <button onClick={run(loadSample)} className="rounded-lg px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-100">
          Sample 2BHK
        </button>
        <button onClick={run(clearAll)} className="rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
          Clear
        </button>
      </div>
    </details>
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
  const [hydrated, setHydrated] = useState(false);
  const [panel, setPanel] = useState<"shop" | "share" | null>(null);

  useEffect(() => setHydrated(true), []);

  // Fetch the 3D engine while the browser is idle, so the first switch to 3D is instant.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1500));
    const id = idle(() => void load3D());
    return () => (window.cancelIdleCallback ?? clearTimeout)(id as number);
  }, []);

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
          <span className="whitespace-nowrap font-semibold text-stone-800">Home Designer</span>
        </div>
        <Toggle value={view} options={[["2d", "2D plan"], ["3d", "3D"], ["walk", "Walk"]]} onChange={setView} />
        <button
          onClick={() => useUI.getState().openCatalogue(true)}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0058a3] px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-[#004f93]"
        >
          <span className="rounded bg-[#ffdb00] px-1 text-[10px] font-black text-[#0058a3]">IKEA</span> Catalogue
        </button>
        <button
          onClick={() => useUI.getState().openChecker({})}
          className="whitespace-nowrap rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
        >
          🔎 Check any furniture
        </button>
        <div className="ml-auto flex items-center gap-2">
          <PeopleSwitcher />
          <button onClick={() => setPanel("shop")} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-100">
            <span aria-hidden>🛒</span> Shopping list
          </button>
          <button onClick={() => setPanel("share")} className="rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-stone-700">
            Share
          </button>
          <Toggle value={unit} options={[["ft", "ft"], ["m", "m"]]} onChange={setUnit} />
          <MoreMenu />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <Palette />
        <main className="relative min-w-0 flex-1">
          {view === "2d" ? (
            <PlanView />
          ) : (
            <ErrorBoundary fallback={(error, retry) => <ThreeFallback error={error} retry={retry} />}>
              <View3D />
            </ErrorBoundary>
          )}
          {view !== "2d" && <SceneBar walk={view === "walk"} />}
          {view === "walk" && <WalkHint />}
        </main>
        <Inspector />
      </div>
      {panel === "shop" && <ShoppingList onClose={() => setPanel(null)} />}
      <IkeaCatalog />
      <FurnitureChecker />
      {panel === "share" && <ShareDialog onClose={() => setPanel(null)} />}
    </div>
  );
}
