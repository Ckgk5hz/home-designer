import { WALL_HEIGHT, WALL_THICKNESS } from "./catalog";
import { furnitureById, type FurnitureDef } from "./furniture";
import { wallGaps, wallLength, wallLine, wallStart } from "./geometry";
import type { Item, Room, WallSide } from "./types";

const SIDES: WallSide[] = ["n", "s", "e", "w"];
const INWARD: Record<WallSide, number> = { n: 1, s: -1, w: 1, e: -1 };
/** Rotation that turns an item's back to this wall. */
export const ROT_FOR_WALL: Record<WallSide, number> = { n: 0, s: 180, w: 270, e: 90 };
const WALL_SNAP = 0.45;

export const snap = (v: number, step: number) => Math.round(v / step) * step;
export const normRot = (r: number) => ((Math.round(r) % 360) + 360) % 360;

export function roomAt(x: number, y: number, rooms: Room[]) {
  return rooms.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.d);
}

/** Footprint half-extents on the plan after rotation (axis-aligned bounding box). */
export function halfExtents(w: number, d: number, rot: number) {
  const a = (rot * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  return { hx: (w * c + d * s) / 2, hy: (w * s + d * c) / 2 };
}

/**
 * Places an item at (x, y). Wall items always hang on the nearest wall; items that
 * belong against a wall snap their back to it when close; everything else snaps to a 5 cm grid.
 */
export function placeItem(item: Pick<Item, "x" | "y" | "rot" | "w" | "d" | "defId">, rooms: Room[]) {
  const def = furnitureById(item.defId);
  const free = { x: snap(item.x, 0.05), y: snap(item.y, 0.05), rot: item.rot, wall: null as WallSide | null };
  if (!def || def.mount === "ceiling") return free;
  if (def.mount === "floor" && !def.againstWall) return free;
  const room = roomAt(item.x, item.y, rooms);
  if (!room) return free;

  const along = (side: WallSide) => (side === "n" || side === "s" ? item.x : item.y);
  const clampAlong = (side: WallSide) => {
    const start = wallStart(room, side);
    const len = wallLength(room, side);
    const half = Math.min(item.w / 2, len / 2);
    return Math.min(Math.max(snap(along(side), 0.05), start + WALL_THICKNESS + half), start + len - WALL_THICKNESS - half);
  };
  // A wall spot is blocked when it would cover a door or open entry (curtains are meant to cover windows).
  const blocked = (side: WallSide) => {
    if (def.mount !== "wall" || def.id === "curtains") return false;
    const a = clampAlong(side);
    return wallGaps(room, side, rooms).some((g) => g.sill < 0.3 && g.a < a + item.w / 2 && g.b > a - item.w / 2);
  };
  const ranked = SIDES.map((side) => {
    const dist = Math.abs((side === "n" || side === "s" ? item.y : item.x) - wallLine(room, side));
    return { side, gap: dist - (WALL_THICKNESS + item.d / 2) };
  }).sort((p, q) => p.gap - q.gap);
  const best = ranked.find((r) => !blocked(r.side)) ?? ranked[0];
  if (def.mount === "floor" && best.gap > WALL_SNAP) return free;

  const side = best.side;
  const normal = wallLine(room, side) + INWARD[side] * (WALL_THICKNESS + item.d / 2 + 0.003);
  const a = clampAlong(side);
  return side === "n" || side === "s"
    ? { x: a, y: normal, rot: ROT_FOR_WALL[side], wall: side }
    : { x: normal, y: a, rot: ROT_FOR_WALL[side], wall: side };
}

export function newItemFromDef(def: FurnitureDef, id: string, x: number, y: number): Item {
  return {
    id,
    defId: def.id,
    name: def.name,
    x,
    y,
    rot: 0,
    elevation: def.mount === "wall" ? (def.elevation ?? 1.2) : def.mount === "ceiling" ? WALL_HEIGHT - def.h - (def.id === "fan" || def.model ? 0 : 0.6) : 0,
    w: def.w,
    d: def.d,
    h: def.h,
    parts: JSON.parse(JSON.stringify(def.parts)),
    ...(def.product ? { price: def.product.price, sourceUrl: def.product.url } : {}),
  };
}
