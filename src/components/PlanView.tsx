"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WALL_HEIGHT, WALL_THICKNESS, MIN_ROOM } from "@/lib/catalog";
import { snapEdge, snapMove, wallGaps, wallLength, wallLine, wallPieces, wallStart, snapGrid } from "@/lib/geometry";
import { formatArea, formatLength } from "@/lib/units";
import { useStore } from "@/lib/store";
import { floorTexture } from "@/lib/textures";
import type { Item, Opening, Room, RoomType, WallSide } from "@/lib/types";
import { furnitureById } from "@/lib/furniture";
import { halfExtents, roomAt } from "@/lib/placement";
import { useImageUrl } from "@/lib/imageStore";
import { clearances, fitIssues, gapLevel, onFloor, type FitIssue, type Gap as FitGap } from "@/lib/fit";

type Box = { x: number; y: number; w: number; h: number };
type Edge = "n" | "s" | "e" | "w" | "se";

type Drag =
  | { mode: "pan"; sx: number; sy: number; box: Box }
  | {
      mode: "move";
      id: string;
      sx: number;
      sy: number;
      ox: number;
      oy: number;
      moved: boolean;
      carry: { id: string; x: number; y: number }[];
    }
  | { mode: "item"; id: string; gx: number; gy: number }
  | { mode: "rotate"; id: string; free: boolean }
  | { mode: "resize"; id: string; edge: Edge; start: Room }
  | { mode: "opening"; roomId: string; openingId: string; grab: number }
  | { mode: "measure" };

const SIDES: WallSide[] = ["n", "s", "e", "w"];
const INWARD: Record<WallSide, number> = { n: 1, s: -1, w: 1, e: -1 };

/** Maps (along, across) wall coordinates to plan x/y. */
function wallPoint(room: Room, wall: WallSide, along: number, across: number): [number, number] {
  const line = wallLine(room, wall);
  const c = line + across * INWARD[wall];
  return wall === "n" || wall === "s" ? [along, c] : [c, along];
}

function fitBox(rooms: Room[]): Box {
  if (!rooms.length) return { x: -2, y: -2, w: 16, h: 12 };
  const minX = Math.min(...rooms.map((r) => r.x));
  const minY = Math.min(...rooms.map((r) => r.y));
  const maxX = Math.max(...rooms.map((r) => r.x + r.w));
  const maxY = Math.max(...rooms.map((r) => r.y + r.d));
  const pad = 2;
  return {
    x: minX - pad,
    y: minY - pad,
    w: maxX - minX + pad * 2,
    h: maxY - minY + pad * 2,
  };
}

export default function PlanView() {
  const rooms = useStore((s) => s.rooms);
  const selection = useStore((s) => s.selection);
  const unit = useStore((s) => s.unit);
  const select = useStore((s) => s.select);
  const updateRoom = useStore((s) => s.updateRoom);
  const updateOpening = useStore((s) => s.updateOpening);
  const addRoom = useStore((s) => s.addRoom);
  const items = useStore((s) => s.items);
  const moveItem = useStore((s) => s.moveItem);
  const updateItem = useStore((s) => s.updateItem);
  const addItem = useStore((s) => s.addItem);

  const svgRef = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState<Box>(() => fitBox(useStore.getState().rooms));
  const [size, setSize] = useState({ w: 1, h: 1 });
  const drag = useRef<Drag | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [tape, setTape] = useState<{
    a: [number, number];
    b: [number, number];
  } | null>(null);
  const [showIssues, setShowIssues] = useState(false);
  const [dragging, setDragging] = useState(false);
  const issues = useMemo(() => fitIssues(items, rooms), [items, rooms]);
  const flagged = useMemo(() => new Set(issues.flatMap((i) => i.itemIds)), [issues]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea, select")) return;
      if (e.key === "m" || e.key === "M") setMeasuring((v) => !v);
      if (e.key === "Escape") {
        setMeasuring(false);
        setTape(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Keep the viewBox aspect ratio matched to the element so metres stay square.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const view = useMemo(() => {
    const aspect = size.w / Math.max(size.h, 1);
    let { x, y, w, h } = box;
    if (w / h > aspect) {
      const nh = w / aspect;
      y -= (nh - h) / 2;
      h = nh;
    } else {
      const nw = h * aspect;
      x -= (nw - w) / 2;
      w = nw;
    }
    return { x, y, w, h };
  }, [box, size]);

  const px = view.w / Math.max(size.w, 1); // metres per screen pixel

  const toWorld = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  }, []);

  const onWheel = (e: React.WheelEvent) => {
    const p = toWorld(e.clientX, e.clientY);
    const k = Math.exp(e.deltaY * 0.0015);
    const w = Math.min(Math.max(view.w * k, 3), 200);
    const f = w / view.w;
    setBox({
      x: p.x - (p.x - view.x) * f,
      y: p.y - (p.y - view.y) * f,
      w,
      h: view.h * f,
    });
  };

  const startDrag = (e: React.PointerEvent, d: Drag) => {
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    drag.current = d;
    if (d.mode === "item") setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const all = useStore.getState().rooms;
    if (d.mode === "pan") {
      const dx = (e.clientX - d.sx) * px;
      const dy = (e.clientY - d.sy) * px;
      setBox({ ...d.box, x: d.box.x - dx, y: d.box.y - dy });
      return;
    }
    const p = toWorld(e.clientX, e.clientY);
    if (d.mode === "measure") {
      // Hold Shift to keep the tape straight.
      setTape((t) => {
        if (!t) return t;
        let b: [number, number] = [snapGrid(p.x), snapGrid(p.y)];
        if (e.shiftKey) b = Math.abs(b[0] - t.a[0]) > Math.abs(b[1] - t.a[1]) ? [b[0], t.a[1]] : [t.a[0], b[1]];
        return { a: t.a, b };
      });
      return;
    }
    if (d.mode === "move") {
      const room = all.find((r) => r.id === d.id);
      if (!room) return;
      d.moved = true;
      const snapped = snapMove(room, d.ox + p.x - d.sx, d.oy + p.y - d.sy, all);
      updateRoom(d.id, snapped);
      // Furniture inside the room moves with it.
      const dx = snapped.x - d.ox;
      const dy = snapped.y - d.oy;
      for (const c of d.carry) updateItem(c.id, { x: c.x + dx, y: c.y + dy });
    } else if (d.mode === "item") {
      moveItem(d.id, p.x - d.gx, p.y - d.gy);
    } else if (d.mode === "rotate") {
      const it = useStore.getState().items.find((q) => q.id === d.id);
      if (!it) return;
      let deg = (Math.atan2(-(p.x - it.x), p.y - it.y) * 180) / Math.PI;
      deg = e.shiftKey ? Math.round(deg) : Math.round(deg / 15) * 15;
      updateItem(d.id, { rot: ((deg % 360) + 360) % 360 });
    } else if (d.mode === "resize") {
      const r = d.start;
      let { x, y, w, d: dep } = r;
      if (d.edge === "e" || d.edge === "se") w = Math.max(MIN_ROOM, snapEdge(p.x, "x", r.id, all) - r.x);
      if (d.edge === "s" || d.edge === "se") dep = Math.max(MIN_ROOM, snapEdge(p.y, "y", r.id, all) - r.y);
      if (d.edge === "w") {
        const nx = Math.min(snapEdge(p.x, "x", r.id, all), r.x + r.w - MIN_ROOM);
        w = r.x + r.w - nx;
        x = nx;
      }
      if (d.edge === "n") {
        const ny = Math.min(snapEdge(p.y, "y", r.id, all), r.y + r.d - MIN_ROOM);
        dep = r.y + r.d - ny;
        y = ny;
      }
      updateRoom(r.id, { x, y, w, d: dep });
    } else if (d.mode === "opening") {
      const room = all.find((r) => r.id === d.roomId);
      const o = room?.openings.find((q) => q.id === d.openingId);
      if (!room || !o) return;
      const along = o.wall === "n" || o.wall === "s" ? p.x : p.y;
      updateOpening(room.id, o.id, {
        offset: snapGrid(along - wallStart(room, o.wall) - d.grab),
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    svgRef.current?.releasePointerCapture?.(e.pointerId);
    if (d?.mode === "pan" && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 3) select(null);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const p = toWorld(e.clientX, e.clientY);
    const findId = e.dataTransfer.getData("application/x-find");
    if (findId) {
      const f = useStore.getState().finds.find((q) => q.id === findId);
      useStore.getState().placeFind(findId, f?.cutoutId ? "cutout" : "poster", p.x, p.y);
      return;
    }
    const defId = e.dataTransfer.getData("application/x-item");
    if (defId) {
      addItem(defId, p.x, p.y);
      return;
    }
    const type = e.dataTransfer.getData("application/x-room") as RoomType;
    if (!type) return;
    const id = addRoom(type, 0, 0);
    const room = useStore.getState().rooms.find((r) => r.id === id)!;
    updateRoom(id, snapMove(room, p.x - room.w / 2, p.y - room.d / 2, useStore.getState().rooms));
  };

  const selectedRoomId = selection && selection.kind !== "item" ? selection.roomId : null;
  const handle = Math.max(10 * px, 0.12);

  const selItem = selection?.kind === "item" ? items.find((it) => it.id === selection.itemId) : undefined;
  const gaps = selItem && onFloor(selItem) ? clearances(selItem, items, rooms) : [];

  return (
    <div className="relative h-full w-full">
      <svg
        ref={svgRef}
        className="h-full w-full touch-none select-none bg-[#fbfaf7]"
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        onWheel={onWheel}
        onPointerDownCapture={(e) => {
          if (!measuring) return;
        e.preventDefault();
          const p = toWorld(e.clientX, e.clientY);
          const a: [number, number] = [snapGrid(p.x), snapGrid(p.y)];
          setTape({ a, b: a });
          startDrag(e, { mode: "measure" });
        }}
        onPointerDown={(e) => startDrag(e, { mode: "pan", sx: e.clientX, sy: e.clientY, box: view })}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
      >
        <defs>
          <pattern id="grid-minor" width={0.5} height={0.5} patternUnits="userSpaceOnUse">
            <path d="M 0.5 0 L 0 0 0 0.5" fill="none" stroke="#ece8e1" strokeWidth={px} />
          </pattern>
          <pattern id="grid-major" width={5} height={5} patternUnits="userSpaceOnUse">
            <rect width={5} height={5} fill="url(#grid-minor)" />
            <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#ddd6cb" strokeWidth={px * 1.2} />
          </pattern>
        </defs>
        <rect x={view.x} y={view.y} width={view.w} height={view.h} fill="url(#grid-major)" />

        {/* Floors, drawn with the same texture as 3D */}
        <defs>
          {rooms.map((r) => {
            const t = floorTexture(r.floor);
            return (
              <pattern key={r.id} id={`floor-${r.id}`} patternUnits="userSpaceOnUse" x={r.x} y={r.y} width={t.unit} height={t.unit}>
                <image href={t.dataUrl()} width={t.unit} height={t.unit} preserveAspectRatio="none" />
              </pattern>
            );
          })}
        </defs>
        {rooms.map((r) => (
          <rect
            key={`f-${r.id}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.d}
            fill={`url(#floor-${r.id})`}
            fillOpacity={0.85}
            className="cursor-move"
            onPointerDown={(e) => {
              select({ kind: "room", roomId: r.id });
              const p = toWorld(e.clientX, e.clientY);
              const carry = useStore
                .getState()
                .items.filter((it) => roomAt(it.x, it.y, [r]))
                .map((it) => ({ id: it.id, x: it.x, y: it.y }));
              startDrag(e, {
                mode: "move",
                id: r.id,
                sx: p.x,
                sy: p.y,
                ox: r.x,
                oy: r.y,
                moved: false,
                carry,
              });
            }}
          />
        ))}

        {/* Furniture on the floor (rugs first) */}
        {[...items]
          .filter((it) => furnitureById(it.defId)?.mount !== "ceiling")
          .sort((a, b) => rank(a) - rank(b))
          .map((it) => (
            <ItemShape
              key={it.id}
              it={it}
              px={px}
              selected={selection?.kind === "item" && selection.itemId === it.id}
              flagged={flagged.has(it.id)}
              onPointerDown={(e) => {
                select({ kind: "item", itemId: it.id });
                const p = toWorld(e.clientX, e.clientY);
                startDrag(e, {
                  mode: "item",
                  id: it.id,
                  gx: p.x - it.x,
                  gy: p.y - it.y,
                });
              }}
            />
          ))}

        {/* Walls with gaps for doors, windows and openings */}
        {rooms.map((r) =>
          SIDES.map((side) => {
            const start = wallStart(r, side);
            const gaps = wallGaps(r, side, rooms);
            const pieces = wallPieces(start, start + wallLength(r, side), gaps).filter((p) => p.y0 === 0 && p.y1 === WALL_HEIGHT);
            return pieces.map((p, i) => {
              const [x1, y1] = wallPoint(r, side, p.a, 0);
              const [x2, y2] = wallPoint(r, side, p.b, 0);
              return (
                <line
                  key={`w-${r.id}-${side}-${i}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#2b2724"
                  strokeWidth={WALL_THICKNESS}
                  strokeLinecap="square"
                  pointerEvents="none"
                />
              );
            });
          }),
        )}

        {/* Opening symbols */}
        {rooms.map((r) =>
          r.openings.map((o) => (
            <OpeningSymbol
              key={o.id}
              room={r}
              o={o}
              px={px}
              selected={selection?.kind === "opening" && selection.openingId === o.id}
              onPointerDown={(e) => {
                select({ kind: "opening", roomId: r.id, openingId: o.id });
                const p = toWorld(e.clientX, e.clientY);
                const along = o.wall === "n" || o.wall === "s" ? p.x : p.y;
                startDrag(e, {
                  mode: "opening",
                  roomId: r.id,
                  openingId: o.id,
                  grab: along - wallStart(r, o.wall) - o.offset,
                });
              }}
            />
          )),
        )}

        {/* Ceiling fixtures as dashed outlines */}
        {items
          .filter((it) => furnitureById(it.defId)?.mount === "ceiling")
          .map((it) => (
            <ItemShape
              key={it.id}
              it={it}
              px={px}
              ceiling
              selected={selection?.kind === "item" && selection.itemId === it.id}
              onPointerDown={(e) => {
                select({ kind: "item", itemId: it.id });
                const p = toWorld(e.clientX, e.clientY);
                startDrag(e, {
                  mode: "item",
                  id: it.id,
                  gx: p.x - it.x,
                  gy: p.y - it.y,
                });
              }}
            />
          ))}

        {/* Labels */}
        {rooms.map((r) => {
          const fs = Math.min(Math.max(Math.min(r.w, r.d) * 0.11, 0.16), 0.32);
          return (
            <g key={`l-${r.id}`} pointerEvents="none" textAnchor="middle">
              <text
                pointerEvents="auto"
                className="cursor-pointer"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  select({ kind: "room", roomId: r.id });
                }}
                x={r.x + r.w / 2}
                y={r.y + r.d / 2 - fs * 0.2}
                fontSize={fs}
                fontWeight={600}
                fill="#2b2724"
                stroke="#fffaf3"
                strokeWidth={fs * 0.22}
                paintOrder="stroke"
                strokeLinejoin="round"
              >
                {r.name}
              </text>
              <text
                x={r.x + r.w / 2}
                y={r.y + r.d / 2 + fs * 1.05}
                fontSize={fs * 0.75}
                fill="#4a433c"
                stroke="#fffaf3"
                strokeWidth={fs * 0.18}
                paintOrder="stroke"
                strokeLinejoin="round"
              >
                {formatLength(r.w, unit)} × {formatLength(r.d, unit)} · {formatArea(r.w * r.d, unit)}
              </text>
            </g>
          );
        })}

        {/* Selection outline and resize handles */}
        {rooms
          .filter((r) => r.id === selectedRoomId)
          .map((r) => (
            <g key={`sel-${r.id}`}>
              <rect
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.d}
                fill="none"
                stroke="#e0703a"
                strokeWidth={2 * px}
                strokeDasharray={`${6 * px} ${4 * px}`}
                pointerEvents="none"
              />
              {(
                [
                  ["n", r.x + r.w / 2, r.y, "ns-resize"],
                  ["s", r.x + r.w / 2, r.y + r.d, "ns-resize"],
                  ["w", r.x, r.y + r.d / 2, "ew-resize"],
                  ["e", r.x + r.w, r.y + r.d / 2, "ew-resize"],
                  ["se", r.x + r.w, r.y + r.d, "nwse-resize"],
                ] as [Edge, number, number, string][]
              ).map(([edge, hx, hy, cursor]) => (
                <rect
                  key={edge}
                  x={hx - handle / 2}
                  y={hy - handle / 2}
                  width={handle}
                  height={handle}
                  rx={handle * 0.25}
                  fill="#fff"
                  stroke="#e0703a"
                  strokeWidth={2 * px}
                  style={{ cursor }}
                  onPointerDown={(e) =>
                    startDrag(e, {
                      mode: "resize",
                      id: r.id,
                      edge,
                      start: { ...r },
                    })
                  }
                />
              ))}
            </g>
          ))}
        {items
          .filter((it) => selection?.kind === "item" && selection.itemId === it.id)
          .map((it) => {
            const a = (it.rot * Math.PI) / 180;
            const reach = it.d / 2 + Math.max(0.3, 18 * px);
            const hx = it.x - Math.sin(a) * reach;
            const hy = it.y + Math.cos(a) * reach;
            return (
              <g key={`rot-${it.id}`}>
                <line
                  x1={it.x}
                  y1={it.y}
                  x2={hx}
                  y2={hy}
                  stroke="#e0703a"
                  strokeWidth={1.5 * px}
                  strokeDasharray={`${4 * px} ${3 * px}`}
                  pointerEvents="none"
                />
                <circle
                  cx={hx}
                  cy={hy}
                  r={handle * 0.6}
                  fill="#fff"
                  stroke="#e0703a"
                  strokeWidth={2 * px}
                  style={{ cursor: "grab" }}
                  onPointerDown={(e) =>
                    startDrag(e, {
                      mode: "rotate",
                      id: it.id,
                      free: e.shiftKey,
                    })
                  }
                />
              </g>
            );
          })}
        <Badges items={items} px={px} />
        {gaps.map((g) => (
          <Dimension key={g.dir} g={g} px={px} unit={unit} live={dragging} />
        ))}
        {tape && <Tape a={tape.a} b={tape.b} px={px} unit={unit} />}
      </svg>
      <FitBar
        issues={issues}
        open={showIssues}
        setOpen={setShowIssues}
        measuring={measuring}
        setMeasuring={(v) => {
          setMeasuring(v);
          if (!v) setTape(null);
        }}
        onPick={(id) => select({ kind: "item", itemId: id })}
      />
    </div>
  );
}

const LEVEL_COLOUR = { bad: "#dc2626", tight: "#d97706", ok: "#0f766e", neutral: "#57534e" } as const;

/** A live dimension line from the selected piece to the nearest wall or piece. */
function Dimension({
  g,
  px,
  unit,
  live,
}: {
  g: FitGap;
  px: number;
  unit: "m" | "ft";
  live: boolean;
}) {
  const colour = LEVEL_COLOUR[gapLevel(g)];
  const fs = 11 * px;
  const [x1, y1] = g.from;
  const [x2, y2] = g.to;
  const vertical = g.dir === "n" || g.dir === "s";
  const tick = 4 * px;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const label = formatLength(g.dist, unit);
  const wLabel = label.length * fs * 0.58 + 8 * px;
  return (
    <g pointerEvents="none" opacity={live ? 1 : 0.92}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={1.4 * px} strokeDasharray={`${3 * px} ${2 * px}`} />
      {vertical ? (
        <>
          <line x1={x1 - tick} y1={y1} x2={x1 + tick} y2={y1} stroke={colour} strokeWidth={1.4 * px} />
          <line x1={x2 - tick} y1={y2} x2={x2 + tick} y2={y2} stroke={colour} strokeWidth={1.4 * px} />
        </>
      ) : (
        <>
          <line x1={x1} y1={y1 - tick} x2={x1} y2={y1 + tick} stroke={colour} strokeWidth={1.4 * px} />
          <line x1={x2} y1={y2 - tick} x2={x2} y2={y2 + tick} stroke={colour} strokeWidth={1.4 * px} />
        </>
      )}
      {g.dist > 14 * px && (
        <g transform={`translate(${mx} ${my})`}>
          <rect x={-wLabel / 2} y={-fs * 0.85} width={wLabel} height={fs * 1.5} rx={fs * 0.4} fill={colour} />
          <text y={fs * 0.32} fontSize={fs} textAnchor="middle" fill="#fff" fontWeight={600}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

/** The tape measure line. */
function Tape({ a, b, px, unit }: { a: [number, number]; b: [number, number]; px: number; unit: "m" | "ft" }) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const fs = 12 * px;
  const label = formatLength(d, unit);
  const wLabel = label.length * fs * 0.58 + 10 * px;
  return (
    <g pointerEvents="none">
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#1d4ed8" strokeWidth={2 * px} />
      {[a, b].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4 * px} fill="#fff" stroke="#1d4ed8" strokeWidth={2 * px} />
      ))}
      {d > 0.05 && (
        <g transform={`translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - fs * 1.2})`}>
          <rect x={-wLabel / 2} y={-fs * 0.9} width={wLabel} height={fs * 1.6} rx={fs * 0.4} fill="#1d4ed8" />
          <text y={fs * 0.35} fontSize={fs} textAnchor="middle" fill="#fff" fontWeight={700}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

const ISSUE_ICON: Record<FitIssue["kind"], string> = {
  overlap: "⛔",
  door: "🚪",
  wall: "🧱",
  tight: "↔",
};

/** Measure tool and the list of things that won't work in real life. */
function FitBar({
  issues,
  open,
  setOpen,
  measuring,
  setMeasuring,
  onPick,
}: {
  issues: FitIssue[];
  open: boolean;
  setOpen: (v: boolean) => void;
  measuring: boolean;
  setMeasuring: (v: boolean) => void;
  onPick: (id: string) => void;
}) {
  return (
    <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-end gap-2 text-sm">
      <div className="pointer-events-auto flex gap-2">
        <button
          onClick={() => setMeasuring(!measuring)}
          title="Measure anything on the plan (M). Hold Shift for a straight line."
          className={`rounded-full border px-3 py-1.5 shadow-sm ${measuring ? "border-blue-700 bg-blue-700 text-white" : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"}`}
        >
          📏 {measuring ? "Measuring: drag on the plan" : "Measure"}
        </button>
        <button
          onClick={() => setOpen(!open)}
          className={`rounded-full border px-3 py-1.5 shadow-sm ${issues.length ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}
        >
          {issues.length ? `⚠ ${issues.length} fit ${issues.length === 1 ? "issue" : "issues"}` : "✓ Everything fits"}
        </button>
      </div>
      {open && (
        <div className="pointer-events-auto w-72 rounded-xl border border-stone-200 bg-white/95 p-2 shadow-lg backdrop-blur">
          {issues.length === 0 ? (
            <p className="p-2 text-stone-600">Nothing collides, no doors are blocked and nothing goes through a wall.</p>
          ) : (
            <ul className="max-h-72 overflow-auto">
              {issues.map((i, k) => (
                <li key={k}>
                  <button onClick={() => onPick(i.itemIds[0])} className="flex w-full gap-2 rounded-lg px-2 py-1.5 text-left text-stone-700 hover:bg-stone-100">
                    <span>{ISSUE_ICON[i.kind]}</span>
                    <span>{i.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-stone-100 px-2 pt-1.5 text-xs text-stone-500">
            Select a piece to see its clearances: green is a comfortable 30″+ walkway, amber is tight, red is under 18″.
          </p>
        </div>
      )}
    </div>
  );
}

const rank = (it: Item) => (it.defId.startsWith("rug") ? 0 : furnitureById(it.defId)?.mount === "wall" ? 2 : 1);

function ItemShape({
  it,
  px,
  selected,
  flagged = false,
  ceiling = false,
  onPointerDown,
}: {
  it: Item;
  px: number;
  selected: boolean;
  flagged?: boolean;
  ceiling?: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
}) {
  const def = furnitureById(it.defId);
  const img = useImageUrl(it.imageId);
  const parts = Object.values(it.parts);
  const main = parts[0]?.color ?? "#cccccc";
  const accent = parts[1]?.color ?? main;
  const stroke = selected ? "#e0703a" : flagged ? "#dc2626" : "#3d3630";
  const round = ["coffeeround", "ruground", "pouf", "plant", "fan", "pendant", "tablelamp", "floorlamp"].includes(it.defId);
  const fs = Math.min(0.16, Math.max(0.08, Math.min(it.w, it.d) * 0.16));
  if (it.imageId) {
    const stroke2 = selected ? "#e0703a" : "#3d3630";
    const flat = it.defId === "photorug";
    const dd = flat ? it.d : it.defId === "cutout" ? Math.max(it.d, 0.3) : Math.max(it.d, 0.06);
    return (
      <g transform={`translate(${it.x} ${it.y}) rotate(${it.rot})`} onPointerDown={onPointerDown} className="cursor-move">
        <rect
          x={-it.w / 2}
          y={-dd / 2}
          width={it.w}
          height={dd}
          fill="#ffffff"
          fillOpacity={flat ? 0 : 0.85}
          stroke={stroke2}
          strokeWidth={(selected ? 2.2 : flagged ? 2 : 1) * px}
          strokeDasharray={it.defId === "cutout" ? `${4 * px} ${2 * px}` : undefined}
        />
        {img && (flat || it.defId === "cutout") && (
          <image href={img} x={-it.w / 2} y={-dd / 2} width={it.w} height={dd} preserveAspectRatio={flat ? "none" : "xMidYMid meet"} pointerEvents="none" />
        )}
        {img && !flat && it.defId !== "cutout" && <rect x={-it.w / 2} y={-dd / 2} width={it.w} height={dd} fill="#e09f3e" pointerEvents="none" />}
      </g>
    );
  }
  return (
    <g transform={`translate(${it.x} ${it.y}) rotate(${it.rot})`} onPointerDown={onPointerDown} className="cursor-move">
      {round ? (
        <ellipse
          rx={it.w / 2}
          ry={it.d / 2}
          fill={ceiling ? "transparent" : main}
          fillOpacity={0.9}
          stroke={stroke}
          strokeWidth={(selected ? 2.2 : flagged ? 2 : 1) * px}
          strokeDasharray={ceiling ? `${5 * px} ${3 * px}` : undefined}
        />
      ) : (
        <rect
          x={-it.w / 2}
          y={-it.d / 2}
          width={it.w}
          height={Math.max(it.d, 0.03)}
          rx={Math.min(0.05, it.d / 4)}
          fill={main}
          fillOpacity={it.defId.startsWith("rug") ? 0.75 : 0.92}
          stroke={stroke}
          strokeWidth={(selected ? 2.2 : flagged ? 2 : 1) * px}
        />
      )}
      {it.defId.startsWith("rug") && !round && (
        <rect x={-it.w / 2 + 0.12} y={-it.d / 2 + 0.12} width={it.w - 0.24} height={it.d - 0.24} fill="none" stroke={accent} strokeWidth={0.04} />
      )}
      {def?.againstWall && it.d > 0.2 && (
        <rect x={-it.w / 2} y={-it.d / 2} width={it.w} height={Math.min(0.16, it.d * 0.22)} fill={accent} fillOpacity={0.9} pointerEvents="none" />
      )}
      {it.defId.startsWith("bed") && (
        <rect
          x={-it.w / 2 + 0.06}
          y={it.d / 2 - it.d * 0.42}
          width={it.w - 0.12}
          height={it.d * 0.38}
          fill={it.parts.throw?.color ?? accent}
          fillOpacity={0.9}
          pointerEvents="none"
        />
      )}
      {it.w > 0.7 && it.d > 0.35 && !it.defId.startsWith("rug") && (
        <text
          y={fs * 0.35}
          fontSize={fs}
          textAnchor="middle"
          fill="#1f1d1a"
          stroke="#fffaf3"
          strokeWidth={fs * 0.2}
          paintOrder="stroke"
          pointerEvents="none"
          transform={it.rot > 90 && it.rot < 270 ? "rotate(180)" : undefined}
        >
          {it.name}
        </text>
      )}
    </g>
  );
}

function OpeningSymbol({
  room,
  o,
  px,
  selected,
  onPointerDown,
}: {
  room: Room;
  o: Opening;
  px: number;
  selected: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
}) {
  const a = wallStart(room, o.wall) + o.offset;
  const b = a + o.width;
  const P = (along: number, across: number) => wallPoint(room, o.wall, along, across).join(",");
  const color = selected ? "#e0703a" : "#5c544b";
  const t = WALL_THICKNESS / 2;
  return (
    <g className="cursor-grab" onPointerDown={onPointerDown}>
      {/* Generous hit area along the gap */}
      <polygon points={`${P(a, -t * 1.6)} ${P(b, -t * 1.6)} ${P(b, t * 1.6)} ${P(a, t * 1.6)}`} fill="transparent" />
      {o.kind === "door" && (
        <>
          <line
            x1={wallPoint(room, o.wall, a, 0)[0]}
            y1={wallPoint(room, o.wall, a, 0)[1]}
            x2={wallPoint(room, o.wall, a, o.width)[0]}
            y2={wallPoint(room, o.wall, a, o.width)[1]}
            stroke={color}
            strokeWidth={2 * px}
          />
          <path
            d={`M ${P(a, o.width)} A ${o.width} ${o.width} 0 0 ${sweep(o.wall)} ${P(b, 0)}`}
            fill="none"
            stroke={color}
            strokeWidth={1.2 * px}
            strokeDasharray={`${4 * px} ${3 * px}`}
          />
        </>
      )}
      {o.kind === "window" && (
        <>
          <polygon points={`${P(a, -t)} ${P(b, -t)} ${P(b, t)} ${P(a, t)}`} fill="#dbeefa" stroke={color} strokeWidth={1.2 * px} />
          <line
            x1={wallPoint(room, o.wall, a, 0)[0]}
            y1={wallPoint(room, o.wall, a, 0)[1]}
            x2={wallPoint(room, o.wall, b, 0)[0]}
            y2={wallPoint(room, o.wall, b, 0)[1]}
            stroke={color}
            strokeWidth={1.2 * px}
          />
        </>
      )}
      {o.kind === "opening" && (
        <polygon
          points={`${P(a, -t)} ${P(b, -t)} ${P(b, t)} ${P(a, t)}`}
          fill="none"
          stroke={color}
          strokeWidth={1.2 * px}
          strokeDasharray={`${4 * px} ${3 * px}`}
        />
      )}
    </g>
  );
}

/** SVG arc sweep flag so the swing curves the right way for each wall. */
function sweep(wall: WallSide) {
  return wall === "n" || wall === "e" ? 0 : 1;
}

/** Love, veto and note markers at the corner of each piece of furniture. */
function Badges({ items, px }: { items: Item[]; px: number }) {
  const votes = useStore((s) => s.votes);
  const comments = useStore((s) => s.comments);
  const people = useStore((s) => s.people);
  const r = 8 * px;
  return (
    <g pointerEvents="none">
      {items.map((it) => {
        const v = votes[it.id] ?? {};
        const lovers = people.filter((p) => v[p.id] === "love");
        const veto = people.some((p) => v[p.id] === "veto");
        const notes = comments.filter((c) => c.targetId === it.id).length;
        if (!lovers.length && !veto && !notes) return null;
        const { hx, hy } = halfExtents(it.w, it.d, it.rot);
        const x = it.x + hx;
        const y = it.y - hy;
        const marks: { fill: string; text: string }[] = [];
        if (veto) marks.push({ fill: "#dc2626", text: "✕" });
        else if (lovers.length)
          marks.push({
            fill: lovers.length === people.length ? "#db2777" : "#f472b6",
            text: lovers.length === people.length ? "♥♥" : "♥",
          });
        if (notes) marks.push({ fill: "#292524", text: String(notes) });
        return (
          <g key={it.id}>
            {veto && (
              <rect
                x={it.x - hx}
                y={it.y - hy}
                width={hx * 2}
                height={hy * 2}
                fill="#dc2626"
                fillOpacity={0.12}
                stroke="#dc2626"
                strokeWidth={1.5 * px}
                strokeDasharray={`${4 * px} ${3 * px}`}
              />
            )}
            {marks.map((m, i) => (
              <g key={i} transform={`translate(${x - i * r * 2.3} ${y})`}>
                <circle r={r} fill={m.fill} stroke="#fff" strokeWidth={1.5 * px} />
                <text y={r * 0.38} textAnchor="middle" fontSize={m.text.length > 1 ? r * 0.85 : r * 1.1} fill="#fff" fontWeight={700}>
                  {m.text}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}
