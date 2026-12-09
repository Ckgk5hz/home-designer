"use client";

import { ROOM_PRESETS } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { formatLength } from "@/lib/units";

export default function Palette() {
  const unit = useStore((s) => s.unit);
  const addRoom = useStore((s) => s.addRoom);
  const rooms = useStore((s) => s.rooms);

  const addToRight = (type: (typeof ROOM_PRESETS)[number]["type"]) => {
    const maxX = rooms.length ? Math.max(...rooms.map((r) => r.x + r.w)) : 0;
    const minY = rooms.length ? Math.min(...rooms.map((r) => r.y)) : 0;
    addRoom(type, maxX + 1, minY);
  };

  return (
    <aside className="flex w-60 shrink-0 flex-col gap-3 overflow-y-auto border-r border-stone-200 bg-white/80 p-4">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">Rooms</h2>
        <p className="mt-1 text-xs text-stone-500">Drag onto the plan, or click to add.</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ROOM_PRESETS.map((p) => (
          <button
            key={p.type}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("application/x-room", p.type);
              e.dataTransfer.effectAllowed = "copy";
            }}
            onClick={() => addToRight(p.type)}
            className="group flex cursor-grab flex-col items-start gap-1 rounded-xl border border-stone-200 bg-white p-2.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md active:cursor-grabbing"
          >
            <span className="flex h-8 w-full items-center justify-center rounded-lg text-lg" style={{ background: p.floorColor + "55" }}>
              {p.icon}
            </span>
            <span className="text-[13px] font-medium leading-tight text-stone-800">{p.label}</span>
            <span className="text-[11px] text-stone-500">
              {formatLength(p.w, unit)} × {formatLength(p.d, unit)}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-auto rounded-xl bg-stone-100 p-3 text-[11px] leading-relaxed text-stone-600">
        <p className="font-semibold text-stone-700">Tips</p>
        <p>Drag a room to move it. Edges snap to neighbours.</p>
        <p>Drag the orange handles to resize.</p>
        <p>Drag a door or window along its wall.</p>
        <p>Scroll to zoom, drag empty space to pan.</p>
      </div>
    </aside>
  );
}
