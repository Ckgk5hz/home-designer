"use client";

import {
  CARPET_COLORS,
  CONCRETE_COLORS,
  FLOOR_MATERIALS,
  GROUT_COLORS,
  MARBLE_COLORS,
  PAINT_PALETTES,
  TERRAZZO_COLORS,
  TILE_COLORS,
  TILE_LAYOUTS,
  TILE_SIZES,
  WALL_PATTERNS,
  WOOD_FINISHES,
  defaultFloorFor,
} from "@/lib/finishes";
import { useStore } from "@/lib/store";
import { floorTexture, wallTexture, type FinishTexture } from "@/lib/textures";
import { formatLength } from "@/lib/units";
import type { FloorFinish, Room, WallFinish } from "@/lib/types";
import FindPicker from "./FindPicker";

/** A square preview of a finish, showing about `metres` of it. */
function Thumb({ tex, metres = 1.2, size = 64 }: { tex: FinishTexture; metres?: number; size?: number }) {
  return (
    <div
      className="rounded-lg shadow-inner"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${tex.dataUrl()})`,
        backgroundSize: `${(size * tex.unit) / metres}px`,
      }}
    />
  );
}

function Tile({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 transition hover:-translate-y-0.5 ${
        active ? "border-orange-400 bg-orange-50 shadow-sm" : "border-stone-200 bg-white hover:border-orange-200"
      }`}
    >
      {children}
      <span className="text-[11px] font-medium text-stone-700">{label}</span>
    </button>
  );
}

function SwatchRow({ colors, value, onChange, names }: { colors: string[]; value: string; onChange: (c: string) => void; names?: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {colors.map((c, i) => (
        <button
          key={c + i}
          title={names?.[i] ?? c}
          aria-label={names?.[i] ?? c}
          onClick={() => onChange(c)}
          className={`h-7 w-7 rounded-full border shadow-sm transition hover:scale-110 ${
            value.toLowerCase() === c.toLowerCase() ? "ring-2 ring-orange-400 ring-offset-2" : "border-black/10"
          }`}
          style={{ background: c }}
        />
      ))}
    </div>
  );
}

function CustomColor({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-500">
      <span className="relative h-7 w-7 overflow-hidden rounded-full border border-dashed border-stone-400" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
      </span>
      Custom colour
    </label>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">{children}</h3>;
}

function WallSection({ room }: { room: Room }) {
  const update = useStore((s) => s.updateRoom);
  const w = room.wall;
  const set = (patch: Partial<WallFinish>) => update(room.id, { wall: { ...w, ...patch } });
  const allColors = PAINT_PALETTES.flatMap((p) => p.colors);

  return (
    <section className="flex flex-col gap-3">
      <Heading>Walls</Heading>
      <div className="grid grid-cols-4 gap-1.5">
        {WALL_PATTERNS.map((p) => (
          <Tile key={p.id} active={w.pattern === p.id} label={p.label} onClick={() => set({ pattern: p.id })}>
            <Thumb tex={wallTexture({ ...w, pattern: p.id })} size={44} />
          </Tile>
        ))}
      </div>
      <div className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3">
        <span className="text-xs font-medium text-stone-600">Paint</span>
        {PAINT_PALETTES.map((p) => (
          <div key={p.name} className="flex items-center gap-2">
            <span className="w-20 shrink-0 text-[11px] text-stone-500">{p.name}</span>
            <SwatchRow colors={p.colors} value={w.color} onChange={(color) => set({ color })} />
          </div>
        ))}
        <CustomColor value={w.color} onChange={(color) => set({ color })} />
      </div>
      <div className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3">
        <FindPicker
          label="Wallpaper from My finds"
          value={w.pattern === "image" ? w.imageId : undefined}
          onPick={(imageId) => set({ pattern: "image", imageId })}
          onClear={() => set({ pattern: "paint", imageId: undefined })}
        />
        {w.pattern === "image" && (
          <label className="flex items-center gap-2 text-xs text-stone-500">
            Repeat size
            <input type="range" min={0.3} max={3} step={0.1} value={w.scale} onChange={(e) => set({ scale: parseFloat(e.target.value) })} className="flex-1 accent-orange-500" />
          </label>
        )}
      </div>
      {w.pattern !== "paint" && w.pattern !== "image" && (
        <div className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3">
          <span className="text-xs font-medium text-stone-600">{w.pattern === "panelling" ? "Wood" : w.pattern === "brick" ? "Brick" : "Pattern colour"}</span>
          {w.pattern === "panelling" ? (
            <SwatchRow colors={WOOD_FINISHES.map((f) => f.color)} names={WOOD_FINISHES.map((f) => f.name)} value={w.accent} onChange={(accent) => set({ accent })} />
          ) : w.pattern === "brick" ? (
            <SwatchRow colors={["#b5583a", "#9c4a32", "#c97b5a", "#8a6a5a", "#d8cfc4", "#5a4a42"]} value={w.accent} onChange={(accent) => set({ accent })} />
          ) : (
            <SwatchRow colors={[...new Set(allColors)].slice(0, 20)} value={w.accent} onChange={(accent) => set({ accent })} />
          )}
          <CustomColor value={w.accent} onChange={(accent) => set({ accent })} />
          <label className="flex items-center gap-2 text-xs text-stone-500">
            Scale
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={w.scale}
              onChange={(e) => set({ scale: parseFloat(e.target.value) })}
              className="flex-1 accent-orange-500"
            />
          </label>
        </div>
      )}
    </section>
  );
}

function FloorSection({ room }: { room: Room }) {
  const update = useStore((s) => s.updateRoom);
  const unit = useStore((s) => s.unit);
  const f = room.floor;
  const set = (patch: Partial<FloorFinish>) => update(room.id, { floor: { ...f, ...patch } });

  return (
    <section className="flex flex-col gap-3">
      <Heading>Floor</Heading>
      <div className="grid grid-cols-3 gap-1.5">
        {FLOOR_MATERIALS.map((m) => (
          <Tile
            key={m.id}
            active={f.material === m.id}
            label={m.label}
            onClick={() => f.material !== m.id && update(room.id, { floor: defaultFloorFor(m.id, f) })}
          >
            <Thumb tex={floorTexture(f.material === m.id ? f : defaultFloorFor(m.id))} size={56} metres={1.5} />
          </Tile>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-xl bg-stone-50 p-3">
        {f.material === "wood" && (
          <>
            <span className="text-xs font-medium text-stone-600">Finish</span>
            <div className="grid grid-cols-4 gap-1.5">
              {WOOD_FINISHES.map((w) => (
                <Tile key={w.name} active={f.color === w.color} label={w.name} onClick={() => set({ color: w.color })}>
                  <Thumb tex={floorTexture({ ...f, color: w.color })} size={40} metres={1} />
                </Tile>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-stone-500">
              Plank width
              <select value={f.size} onChange={(e) => set({ size: parseFloat(e.target.value) })} className="rounded-md border border-stone-200 bg-white px-1.5 py-1 text-xs">
                {[0.1, 0.14, 0.18, 0.22, 0.3].map((v) => (
                  <option key={v} value={v}>
                    {formatLength(v, unit === "ft" ? "ft" : "m")}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        {f.material === "tile" && (
          <>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-stone-200/60 p-1">
              {TILE_LAYOUTS.map((l) => (
                <button
                  key={l.id}
                  onClick={() => set({ layout: l.id })}
                  className={`rounded-md px-2 py-1 text-xs ${f.layout === l.id ? "bg-white font-semibold shadow-sm" : "text-stone-600"}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <span className="text-xs font-medium text-stone-600">Tile size</span>
            <div className="flex flex-wrap gap-1">
              {TILE_SIZES.map((v) => (
                <button
                  key={v}
                  onClick={() => set({ size: v })}
                  className={`rounded-md border px-2 py-1 text-xs ${f.size === v ? "border-orange-400 bg-orange-50 font-semibold" : "border-stone-200 bg-white"}`}
                >
                  {formatLength(v, unit)}
                </button>
              ))}
            </div>
            <span className="text-xs font-medium text-stone-600">Tile colour</span>
            <SwatchRow colors={TILE_COLORS} value={f.color} onChange={(color) => set({ color })} />
            <CustomColor value={f.color} onChange={(color) => set({ color })} />
            {f.layout === "checker" && (
              <>
                <span className="text-xs font-medium text-stone-600">Second colour</span>
                <SwatchRow colors={TILE_COLORS} value={f.color2} onChange={(color2) => set({ color2 })} />
              </>
            )}
            <span className="text-xs font-medium text-stone-600">Grout</span>
            <SwatchRow colors={GROUT_COLORS} value={f.grout} onChange={(grout) => set({ grout })} />
          </>
        )}

        {f.material === "marble" && (
          <>
            <span className="text-xs font-medium text-stone-600">Stone</span>
            <div className="grid grid-cols-3 gap-1.5">
              {MARBLE_COLORS.map((m) => (
                <Tile key={m.name} active={f.color === m.color} label={m.name} onClick={() => set({ color: m.color })}>
                  <Thumb tex={floorTexture({ ...f, color: m.color })} size={48} metres={1.5} />
                </Tile>
              ))}
            </div>
          </>
        )}

        {f.material === "terrazzo" && (
          <>
            <span className="text-xs font-medium text-stone-600">Base colour</span>
            <SwatchRow colors={TERRAZZO_COLORS} value={f.color} onChange={(color) => set({ color })} />
          </>
        )}
        {f.material === "concrete" && (
          <>
            <span className="text-xs font-medium text-stone-600">Shade</span>
            <SwatchRow colors={CONCRETE_COLORS} value={f.color} onChange={(color) => set({ color })} />
          </>
        )}
        {f.material === "carpet" && (
          <>
            <span className="text-xs font-medium text-stone-600">Colour</span>
            <SwatchRow colors={CARPET_COLORS} value={f.color} onChange={(color) => set({ color })} />
            <CustomColor value={f.color} onChange={(color) => set({ color })} />
          </>
        )}
      </div>
    </section>
  );
}

export default function StylePanel({ room }: { room: Room }) {
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  return (
    <div className="flex flex-col gap-6">
      {view === "2d" && (
        <button
          onClick={() => setView("3d")}
          className="flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-3 py-2 text-sm font-medium text-white shadow hover:bg-stone-800"
        >
          Zoom in to this room in 3D
        </button>
      )}
      <WallSection room={room} />
      <FloorSection room={room} />
    </div>
  );
}
