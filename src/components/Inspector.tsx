"use client";

import { OPENING_DEFAULTS, ROOM_PRESETS } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { formatArea, fromDisplay, toDisplay } from "@/lib/units";
import type { Opening, OpeningKind, Room, WallSide } from "@/lib/types";

const WALL_LABEL: Record<WallSide, string> = { n: "Top", s: "Bottom", e: "Right", w: "Left" };
const SWATCHES = ["#f2ede4", "#ece6f0", "#e8f0f2", "#fbeedb", "#eef0e8", "#f6e0d6", "#d9e4d0", "#c9d6e3", "#f4d58d", "#e9b8a5", "#b8c4b0", "#7d8f99"];
const FLOOR_SWATCHES = ["#c9a77c", "#b9906a", "#a9825c", "#8a5a3b", "#d8d3c8", "#cfd8dc", "#e7dcc8", "#a8a29e", "#efe6d8", "#9c7b5b"];

function NumberField({ label, value, onChange, step = 0.1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  const unit = useStore((s) => s.unit);
  return (
    <label className="flex flex-col gap-1 text-xs text-stone-500">
      {label}
      <div className="flex items-center rounded-lg border border-stone-200 bg-white focus-within:border-orange-400">
        <input
          type="number"
          step={step}
          value={toDisplay(value, unit)}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (Number.isFinite(v)) onChange(fromDisplay(v, unit));
          }}
          className="w-full bg-transparent px-2 py-1.5 text-sm text-stone-800 outline-none"
        />
        <span className="pr-2 text-xs text-stone-400">{unit}</span>
      </div>
    </label>
  );
}

function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {colors.map((c) => (
        <button
          key={c}
          aria-label={c}
          onClick={() => onChange(c)}
          className={`h-6 w-6 rounded-full border transition hover:scale-110 ${value === c ? "ring-2 ring-orange-400 ring-offset-1" : "border-stone-300"}`}
          style={{ background: c }}
        />
      ))}
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0" />
    </div>
  );
}

function RoomPanel({ room }: { room: Room }) {
  const unit = useStore((s) => s.unit);
  const update = useStore((s) => s.updateRoom);
  const del = useStore((s) => s.deleteRoom);
  const dup = useStore((s) => s.duplicateRoom);
  const addOpening = useStore((s) => s.addOpening);
  const select = useStore((s) => s.select);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <input
          value={room.name}
          onChange={(e) => update(room.id, { name: e.target.value })}
          className="rounded-lg border border-transparent bg-transparent px-1 text-lg font-semibold text-stone-800 outline-none hover:border-stone-200 focus:border-orange-400"
        />
        <select
          value={room.type}
          onChange={(e) => update(room.id, { type: e.target.value as Room["type"] })}
          className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm"
        >
          {ROOM_PRESETS.map((p) => (
            <option key={p.type} value={p.type}>
              {p.icon} {p.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-stone-500">{formatArea(room.w * room.d, unit)}</p>
      </div>

      <section className="grid grid-cols-2 gap-2">
        <NumberField label="Width" value={room.w} onChange={(w) => update(room.id, { w })} />
        <NumberField label="Depth" value={room.d} onChange={(d) => update(room.id, { d })} />
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">Wall colour</h3>
        <Swatches colors={SWATCHES} value={room.wallColor} onChange={(wallColor) => update(room.id, { wallColor })} />
        <h3 className="mt-2 text-xs font-semibold uppercase tracking-wider text-stone-500">Floor colour</h3>
        <Swatches colors={FLOOR_SWATCHES} value={room.floorColor} onChange={(floorColor) => update(room.id, { floorColor })} />
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">Doors, windows, entries</h3>
        <AddOpening onAdd={(kind, wall) => addOpening(room.id, kind, wall)} />
        <ul className="flex flex-col gap-1">
          {room.openings.map((o) => (
            <li key={o.id}>
              <button
                onClick={() => select({ kind: "opening", roomId: room.id, openingId: o.id })}
                className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-left text-sm hover:border-orange-300"
              >
                <span>{OPENING_DEFAULTS[o.kind].label}</span>
                <span className="text-xs text-stone-500">
                  {WALL_LABEL[o.wall]} wall · {toDisplay(o.width, unit)} {unit}
                </span>
              </button>
            </li>
          ))}
          {!room.openings.length && <li className="text-xs text-stone-400">None yet.</li>}
        </ul>
      </section>

      <div className="flex gap-2">
        <button onClick={() => dup(room.id)} className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:bg-stone-50">
          Duplicate
        </button>
        <button onClick={() => del(room.id)} className="flex-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">
          Delete
        </button>
      </div>
    </div>
  );
}

function AddOpening({ onAdd }: { onAdd: (kind: OpeningKind, wall: WallSide) => void }) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {(Object.keys(OPENING_DEFAULTS) as OpeningKind[]).map((k) => (
        <details key={k} className="group relative">
          <summary className="cursor-pointer list-none rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-center text-xs font-medium hover:border-orange-300">
            + {OPENING_DEFAULTS[k].label}
          </summary>
          <div className="absolute left-0 top-full z-10 mt-1 grid w-full grid-cols-2 gap-1 rounded-lg border border-stone-200 bg-white p-1 shadow-lg">
            {(["n", "e", "s", "w"] as WallSide[]).map((w) => (
              <button
                key={w}
                onClick={(e) => {
                  onAdd(k, w);
                  (e.currentTarget.closest("details") as HTMLDetailsElement).open = false;
                }}
                className="rounded px-1 py-1 text-[11px] hover:bg-orange-50"
              >
                {WALL_LABEL[w]}
              </button>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function OpeningPanel({ room, o }: { room: Room; o: Opening }) {
  const update = useStore((s) => s.updateOpening);
  const del = useStore((s) => s.deleteOpening);
  const select = useStore((s) => s.select);
  const set = (patch: Partial<Opening>) => update(room.id, o.id, patch);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <button onClick={() => select({ kind: "room", roomId: room.id })} className="text-xs text-orange-600 hover:underline">
          ← {room.name}
        </button>
        <h2 className="mt-1 text-lg font-semibold text-stone-800">{OPENING_DEFAULTS[o.kind].label}</h2>
      </div>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-stone-100 p-1">
        {(Object.keys(OPENING_DEFAULTS) as OpeningKind[]).map((k) => (
          <button
            key={k}
            onClick={() => set({ kind: k, sill: OPENING_DEFAULTS[k].sill, height: OPENING_DEFAULTS[k].height })}
            className={`rounded-md px-2 py-1 text-xs ${o.kind === k ? "bg-white font-semibold shadow-sm" : "text-stone-600"}`}
          >
            {OPENING_DEFAULTS[k].label}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1 text-xs text-stone-500">
        Wall
        <select value={o.wall} onChange={(e) => set({ wall: e.target.value as WallSide })} className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-800">
          {(["n", "e", "s", "w"] as WallSide[]).map((w) => (
            <option key={w} value={w}>
              {WALL_LABEL[w]}
            </option>
          ))}
        </select>
      </label>
      <section className="grid grid-cols-2 gap-2">
        <NumberField label="Width" value={o.width} onChange={(width) => set({ width: Math.max(0.3, width) })} />
        <NumberField label="Height" value={o.height} onChange={(height) => set({ height: Math.max(0.3, height) })} />
        <NumberField label="From wall start" value={o.offset} onChange={(offset) => set({ offset })} />
        {o.kind === "window" && <NumberField label="Sill height" value={o.sill} onChange={(sill) => set({ sill: Math.max(0, sill) })} />}
      </section>
      <button onClick={() => del(room.id, o.id)} className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">
        Delete
      </button>
    </div>
  );
}

export default function Inspector() {
  const selection = useStore((s) => s.selection);
  const rooms = useStore((s) => s.rooms);
  const room = selection ? rooms.find((r) => r.id === selection.roomId) : undefined;
  const opening = selection?.kind === "opening" ? room?.openings.find((o) => o.id === selection.openingId) : undefined;
  const total = rooms.reduce((s, r) => s + r.w * r.d, 0);
  const unit = useStore((s) => s.unit);

  return (
    <aside className="w-72 shrink-0 overflow-y-auto border-l border-stone-200 bg-white/80 p-4">
      {room && opening ? (
        <OpeningPanel room={room} o={opening} />
      ) : room ? (
        <RoomPanel room={room} />
      ) : (
        <div className="flex flex-col gap-3 text-sm text-stone-600">
          <h2 className="text-lg font-semibold text-stone-800">Your home</h2>
          <p>
            {rooms.length} rooms · {formatArea(total, unit)}
          </p>
          <p className="text-xs text-stone-500">Select a room to change its size, colours and doors.</p>
        </div>
      )}
    </aside>
  );
}
