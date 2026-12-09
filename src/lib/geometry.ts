import { GRID, SNAP_DISTANCE, WALL_HEIGHT } from "./catalog";
import type { Opening, Room, WallSide } from "./types";

export const snapGrid = (v: number) => Math.round(v / GRID) * GRID;

/** Length of a room wall in metres. */
export const wallLength = (room: Room, wall: WallSide) => (wall === "n" || wall === "s" ? room.w : room.d);

/** Start coordinate along the wall axis (x for n/s walls, y for e/w walls). */
export const wallStart = (room: Room, wall: WallSide) => (wall === "n" || wall === "s" ? room.x : room.y);

/** Fixed coordinate of the wall line (y for n/s walls, x for e/w walls). */
export function wallLine(room: Room, wall: WallSide) {
  switch (wall) {
    case "n":
      return room.y;
    case "s":
      return room.y + room.d;
    case "w":
      return room.x;
    case "e":
      return room.x + room.w;
  }
}

const OPPOSITE: Record<WallSide, WallSide> = { n: "s", s: "n", e: "w", w: "e" };

export interface Gap {
  /** Start and end along the wall axis, in world metres. */
  a: number;
  b: number;
  sill: number;
  top: number;
  kind: Opening["kind"];
}

/**
 * Openings that cut through a room's wall, in world coordinates along the wall axis.
 * Includes openings from a neighbouring room on a wall that touches this one, so a
 * door drawn on one side of a shared wall cuts through both rooms' walls.
 */
export function wallGaps(room: Room, wall: WallSide, rooms: Room[]): Gap[] {
  const start = wallStart(room, wall);
  const end = start + wallLength(room, wall);
  const line = wallLine(room, wall);
  const gaps: Gap[] = [];
  const push = (r: Room, o: Opening) => {
    const s = wallStart(r, o.wall) + o.offset;
    const a = Math.max(start, s);
    const b = Math.min(end, s + o.width);
    if (b - a > 0.01) gaps.push({ a, b, sill: o.sill, top: Math.min(o.sill + o.height, WALL_HEIGHT), kind: o.kind });
  };
  room.openings.filter((o) => o.wall === wall).forEach((o) => push(room, o));
  for (const other of rooms) {
    if (other.id === room.id) continue;
    const ow = OPPOSITE[wall];
    if (Math.abs(wallLine(other, ow) - line) > 0.02) continue;
    other.openings.filter((o) => o.wall === ow).forEach((o) => push(other, o));
  }
  return mergeGaps(gaps);
}

function mergeGaps(gaps: Gap[]): Gap[] {
  const sorted = [...gaps].sort((p, q) => p.a - q.a);
  const out: Gap[] = [];
  for (const g of sorted) {
    const last = out[out.length - 1];
    if (last && g.a <= last.b) {
      last.b = Math.max(last.b, g.b);
      last.sill = Math.min(last.sill, g.sill);
      last.top = Math.max(last.top, g.top);
      if (g.kind === "door" || g.kind === "opening") last.kind = g.kind;
    } else out.push({ ...g });
  }
  return out;
}

export interface WallPiece {
  /** Along-axis start/end in world metres, and vertical bottom/top. */
  a: number;
  b: number;
  y0: number;
  y1: number;
}

/** Splits a wall into solid boxes around its gaps. */
export function wallPieces(start: number, end: number, gaps: Gap[], height = WALL_HEIGHT): WallPiece[] {
  const pieces: WallPiece[] = [];
  let cursor = start;
  for (const g of gaps) {
    if (g.a > cursor) pieces.push({ a: cursor, b: g.a, y0: 0, y1: height });
    if (g.sill > 0.01) pieces.push({ a: g.a, b: g.b, y0: 0, y1: Math.min(g.sill, height) });
    if (g.top < height - 0.01) pieces.push({ a: g.a, b: g.b, y0: g.top, y1: height });
    cursor = Math.max(cursor, g.b);
  }
  if (end > cursor) pieces.push({ a: cursor, b: end, y0: 0, y1: height });
  return pieces;
}

/**
 * Snaps a moving rectangle's edges to nearby edges of other rooms.
 * Returns the adjusted x/y. Only position snapping, size is unchanged.
 */
export function snapMove(moving: Room, x: number, y: number, rooms: Room[]) {
  let bestDx = Infinity;
  let bestDy = Infinity;
  const xs = [x, x + moving.w];
  const ys = [y, y + moving.d];
  for (const r of rooms) {
    if (r.id === moving.id) continue;
    for (const ex of [r.x, r.x + r.w])
      for (const mx of xs) {
        const dx = ex - mx;
        if (Math.abs(dx) < SNAP_DISTANCE && Math.abs(dx) < Math.abs(bestDx)) bestDx = dx;
      }
    for (const ey of [r.y, r.y + r.d])
      for (const my of ys) {
        const dy = ey - my;
        if (Math.abs(dy) < SNAP_DISTANCE && Math.abs(dy) < Math.abs(bestDy)) bestDy = dy;
      }
  }
  return {
    x: Number.isFinite(bestDx) ? x + bestDx : snapGrid(x),
    y: Number.isFinite(bestDy) ? y + bestDy : snapGrid(y),
  };
}

/** Snaps a single edge coordinate to other rooms' edges on the same axis, else to the grid. */
export function snapEdge(value: number, axis: "x" | "y", selfId: string, rooms: Room[]) {
  let best = Infinity;
  for (const r of rooms) {
    if (r.id === selfId) continue;
    const edges = axis === "x" ? [r.x, r.x + r.w] : [r.y, r.y + r.d];
    for (const e of edges) {
      const d = e - value;
      if (Math.abs(d) < SNAP_DISTANCE && Math.abs(d) < Math.abs(best)) best = d;
    }
  }
  return Number.isFinite(best) ? value + best : snapGrid(value);
}

/** Keeps an opening inside its wall. */
export function clampOpening(room: Room, o: Opening): Opening {
  const len = wallLength(room, o.wall);
  const width = Math.min(o.width, len);
  const offset = Math.min(Math.max(0, o.offset), len - width);
  return { ...o, width, offset };
}
