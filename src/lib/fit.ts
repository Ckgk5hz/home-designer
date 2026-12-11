import { WALL_HEIGHT, WALL_THICKNESS } from "./catalog";
import { furnitureById } from "./furniture";
import { wallLine, wallStart } from "./geometry";
import { halfExtents, roomAt } from "./placement";
import type { Item, Room, WallSide } from "./types";

/**
 * "Will it fit?" checks, like the ones in RoomSketcher, Planner 5D and the IKEA planner:
 * how far a piece is from the walls and its neighbours, pieces that collide, doors that
 * can't open, pieces poking through a wall, and whether a piece fits through your doors.
 */

/** Space you need to walk past furniture comfortably (about 30 inches). */
export const WALKWAY = 0.75;
/** The absolute minimum to squeeze past (about 18 inches). */
export const SQUEEZE = 0.45;

const HALF_WALL = WALL_THICKNESS / 2;

const kindOf = (it: Item) => furnitureById(it.defId)?.base ?? it.defId;

/** Flat things you can walk over or that sit on top of other furniture. */
export function isFlat(it: Item) {
  const k = kindOf(it);
  return k.startsWith("rug") || k === "photorug" || it.h < 0.04 || /rug|runner|mat\b/i.test(it.name);
}

/** Pieces that stand on the floor and take up floor space. */
export function onFloor(it: Item) {
  const def = furnitureById(it.defId);
  if (def && def.mount !== "floor") return false;
  if (it.elevation > 0.05) return false;
  if (it.defId === "poster" || it.defId === "decal") return false;
  return !isFlat(it);
}

const TABLEISH = /table|desk|micke|lisabo-table|console|island|counter|dining/i;
const SEATISH = /chair|stool|markus|bench|ottoman|pouf/i;
const LOUNGE = /armchair|wing|strandmon|poang|poäng|ekenaset|ekenäset|sofa|lounge|recliner|swivel chair|accent|boucle|bouclé|cane/i;
const LOW_TABLE = /coffee|travertine|lack|side table|nesting|tray|fluted/i;
const SMALL = /lamp|vase|plant|candle|diya|lantern|book|bowl|tray|basket|clock|fado|hektar/i;

/** Chairs tuck under tables and desks, and small decor sits on top of things: neither is a clash. */
function allowedOverlap(a: Item, b: Item) {
  const ka = `${kindOf(a)} ${a.name}`;
  const kb = `${kindOf(b)} ${b.name}`;
  // Dining and desk chairs tuck under their table; armchairs and coffee tables don't.
  const tucks = (seat: string, table: string) => SEATISH.test(seat) && !LOUNGE.test(seat) && TABLEISH.test(table) && !LOW_TABLE.test(table);
  if (tucks(ka, kb) || tucks(kb, ka)) return true;
  // Floor lamps lean over sofas and chairs: an arc lamp is meant to.
  if (/lamp/i.test(ka) || /lamp/i.test(kb)) return true;
  const area = (it: Item) => it.w * it.d;
  if (SMALL.test(ka) && area(a) < 0.25) return true;
  if (SMALL.test(kb) && area(b) < 0.25) return true;
  return false;
}

type V = [number, number];

/** The four corners of an item's footprint on the plan. */
export function corners(it: Pick<Item, "x" | "y" | "w" | "d" | "rot">): V[] {
  const a = (it.rot * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (
    [
      [-it.w / 2, -it.d / 2],
      [it.w / 2, -it.d / 2],
      [it.w / 2, it.d / 2],
      [-it.w / 2, it.d / 2],
    ] as V[]
  ).map(([x, y]) => [it.x + x * c - y * s, it.y + x * s + y * c]);
}

/** How far two convex shapes overlap along their thinnest direction (0 when they don't touch). */
export function penetration(p: V[], q: V[]) {
  let depth = Infinity;
  for (const poly of [p, q]) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const nx = -(y2 - y1) / len;
      const ny = (x2 - x1) / len;
      const proj = (pts: V[]) => pts.map(([x, y]) => x * nx + y * ny);
      const pp = proj(p);
      const qq = proj(q);
      const o = Math.min(Math.max(...pp), Math.max(...qq)) - Math.max(Math.min(...pp), Math.min(...qq));
      if (o <= 0) return 0;
      depth = Math.min(depth, o);
    }
  }
  return depth;
}

export type IssueKind = "overlap" | "door" | "wall" | "tight";

export interface FitIssue {
  kind: IssueKind;
  itemIds: string[];
  text: string;
}

/** The swing area of each door, as a square in front of it on the side it opens into. */
export function doorSwings(rooms: Room[]) {
  const INWARD: Record<WallSide, number> = { n: 1, s: -1, w: 1, e: -1 };
  const out: { room: Room; poly: V[]; width: number }[] = [];
  for (const room of rooms)
    for (const o of room.openings) {
      if (o.kind !== "door") continue;
      const a = wallStart(room, o.wall) + o.offset;
      const b = a + o.width;
      const line = wallLine(room, o.wall) + INWARD[o.wall] * HALF_WALL;
      const c = line + INWARD[o.wall] * o.width;
      const poly: V[] =
        o.wall === "n" || o.wall === "s"
          ? [
              [a, line],
              [b, line],
              [b, c],
              [a, c],
            ]
          : [
              [line, a],
              [line, b],
              [c, b],
              [c, a],
            ];
      out.push({ room, poly, width: o.width });
    }
  return out;
}

/** Everything in the home that won't work in real life. */
export function fitIssues(items: Item[], rooms: Room[]): FitIssue[] {
  const issues: FitIssue[] = [];
  const floor = items.filter(onFloor);
  const shapes = new Map(floor.map((it) => [it.id, corners(it)]));

  for (let i = 0; i < floor.length; i++)
    for (let j = i + 1; j < floor.length; j++) {
      const a = floor[i];
      const b = floor[j];
      if (allowedOverlap(a, b)) continue;
      if (penetration(shapes.get(a.id)!, shapes.get(b.id)!) > 0.04)
        issues.push({
          kind: "overlap",
          itemIds: [a.id, b.id],
          text: `${a.name} runs into ${b.name}`,
        });
    }

  for (const sw of doorSwings(rooms)) {
    const hit = floor.filter((it) => penetration(shapes.get(it.id)!, sw.poly) > 0.03);
    for (const it of hit)
      issues.push({
        kind: "door",
        itemIds: [it.id],
        text: `${it.name} blocks the ${sw.room.name} door`,
      });
  }

  for (const it of floor) {
    const room = roomAt(it.x, it.y, rooms);
    if (!room) continue;
    const { hx, hy } = halfExtents(it.w, it.d, it.rot);
    const poke = Math.max(
      room.x + HALF_WALL - (it.x - hx),
      it.x + hx - (room.x + room.w - HALF_WALL),
      room.y + HALF_WALL - (it.y - hy),
      it.y + hy - (room.y + room.d - HALF_WALL),
    );
    if (poke > 0.04)
      issues.push({
        kind: "wall",
        itemIds: [it.id],
        text: `${it.name} goes through the ${room.name} wall`,
      });
  }

  return issues;
}

export type Dir = "n" | "s" | "e" | "w";

export interface Gap {
  dir: Dir;
  /** Start and end of the dimension line on the plan. */
  from: V;
  to: V;
  /** Clear space in metres. */
  dist: number;
  /** What's on the other side. */
  to_what: "wall" | "item";
  /** The piece on the other side, if any. */
  otherId?: string;
  /** This side is the piece's front, where you sit, open drawers or walk up to it. */
  front: boolean;
  /** Clear space that's normal here: a coffee table sits 14 to 18 inches from a sofa. */
  ideal: [number, number];
}

/** Which plan direction a piece faces: rot 0 faces south, turning clockwise. */
export function frontDir(rot: number): Dir {
  const turns = Math.round((((rot % 360) + 360) % 360) / 90) % 4;
  return (["s", "w", "n", "e"] as const)[turns];
}

const COFFEE = /coffee|travertine|lack|ottoman|pouf/i;
const SOFA = /sofa|couch|sectional|kivik|friheten|strandmon|poang|ekenaset|armchair|lounge/i;

/**
 * Clear space from a piece to the nearest wall or piece of furniture in each direction,
 * measured from its footprint's bounding box, the way room planners show live dimensions.
 */
export function clearances(it: Item, items: Item[], rooms: Room[]): Gap[] {
  const room = roomAt(it.x, it.y, rooms);
  if (!room) return [];
  const { hx, hy } = halfExtents(it.w, it.d, it.rot);
  const box = { x0: it.x - hx, x1: it.x + hx, y0: it.y - hy, y1: it.y + hy };
  const others = items
    .filter((o) => o.id !== it.id && onFloor(o) && roomAt(o.x, o.y, [room]))
    .map((o) => {
      const e = halfExtents(o.w, o.d, o.rot);
      return { id: o.id, coffee: COFFEE.test(`${kindOf(o)} ${o.name}`), x0: o.x - e.hx, x1: o.x + e.hx, y0: o.y - e.hy, y1: o.y + e.hy };
    });
  const front = frontDir(it.rot);
  const seat = SOFA.test(`${kindOf(it)} ${it.name}`) || SEATISH.test(`${kindOf(it)} ${it.name}`);
  const overlapX = (o: typeof box) => o.x0 < box.x1 - 0.01 && o.x1 > box.x0 + 0.01;
  const overlapY = (o: typeof box) => o.y0 < box.y1 - 0.01 && o.y1 > box.y0 + 0.01;

  const gaps: Gap[] = [];
  const add = (dir: Dir, wallEdge: number, edges: { e: number; id: string; coffee: boolean }[]) => {
    const self = dir === "n" ? box.y0 : dir === "s" ? box.y1 : dir === "w" ? box.x0 : box.x1;
    const sign = dir === "n" || dir === "w" ? -1 : 1;
    let target = wallEdge;
    let what: Gap["to_what"] = "wall";
    let other: (typeof edges)[number] | undefined;
    for (const o of edges)
      if ((o.e - self) * sign >= -0.01 && (o.e - self) * sign < (target - self) * sign) {
        target = o.e;
        what = "item";
        other = o;
      }
    const dist = Math.max(0, (target - self) * sign);
    const mid =
      dir === "n" || dir === "s"
        ? (Math.max(box.x0, room.x) + Math.min(box.x1, room.x + room.w)) / 2
        : (Math.max(box.y0, room.y) + Math.min(box.y1, room.y + room.d)) / 2;
    const from: V = dir === "n" || dir === "s" ? [mid, self] : [self, mid];
    const to: V = dir === "n" || dir === "s" ? [mid, target] : [target, mid];
    const ideal: [number, number] = seat && other?.coffee ? [0.35, 0.46] : [WALKWAY, Infinity];
    if (dist > 0.005) gaps.push({ dir, from, to, dist, to_what: what, otherId: other?.id, front: dir === front, ideal });
  };
  add(
    "n",
    room.y + HALF_WALL,
    others.filter(overlapX).map((o) => ({ e: o.y1, id: o.id, coffee: o.coffee })),
  );
  add(
    "s",
    room.y + room.d - HALF_WALL,
    others.filter(overlapX).map((o) => ({ e: o.y0, id: o.id, coffee: o.coffee })),
  );
  add(
    "w",
    room.x + HALF_WALL,
    others.filter(overlapY).map((o) => ({ e: o.x1, id: o.id, coffee: o.coffee })),
  );
  add(
    "e",
    room.x + room.w - HALF_WALL,
    others.filter(overlapY).map((o) => ({ e: o.x0, id: o.id, coffee: o.coffee })),
  );
  return gaps;
}

/**
 * Whether a piece can be carried through the narrowest door in the home, on its side if needed.
 * Returns null when the home has no doors.
 */
export function throughDoors(it: Pick<Item, "w" | "d" | "h">, rooms: Room[], into?: Room) {
  // Into one room: its widest way in, counting doors drawn on either side of a shared wall.
  const own = (r: Room) => r.openings.filter((o) => o.kind === "door" || o.kind === "opening");
  let doors = rooms.flatMap(own);
  if (into) {
    // A neighbour's door counts when its middle sits on this room's outline.
    const onOutline = (r: Room, o: Room["openings"][number]) => {
      const mid = wallStart(r, o.wall) + o.offset + o.width / 2;
      const line = wallLine(r, o.wall);
      const [x, y] = o.wall === "n" || o.wall === "s" ? [mid, line] : [line, mid];
      const e = 0.03;
      const insideX = x >= into.x - e && x <= into.x + into.w + e;
      const insideY = y >= into.y - e && y <= into.y + into.d + e;
      return insideX && insideY && (Math.abs(x - into.x) < e || Math.abs(x - into.x - into.w) < e || Math.abs(y - into.y) < e || Math.abs(y - into.y - into.d) < e);
    };
    const ways = [...own(into), ...rooms.filter((r) => r.id !== into.id).flatMap((r) => own(r).filter((o) => onOutline(r, o)))];
    const widest = ways.sort((a, b) => b.width - a.width)[0];
    if (widest) doors = [widest];
  }
  if (!doors.length) return null;
  const narrowest = doors.reduce((m, o) => (o.width < m.width ? o : m));
  const doorH = Math.min(narrowest.height, WALL_HEIGHT);
  const [a, b] = [it.w, it.d, it.h].sort((p, q) => p - q);
  // Some room to spare for hands and tilting it through.
  const fits = a <= narrowest.width - 0.02 && b <= doorH - 0.02;
  return { fits, doorWidth: narrowest.width, doorHeight: doorH, thinnest: a };
}

/** How comfortable a gap is. Only the front of a piece is judged; the other sides are just shown. */
export function gapLevel(g: Gap): "ok" | "tight" | "bad" | "neutral" {
  if (!g.front) return "neutral";
  const [lo, hi] = g.ideal;
  if (hi !== Infinity) return g.dist < lo - 0.1 ? "bad" : g.dist < lo || g.dist > hi + 0.15 ? "tight" : "ok";
  return g.dist < SQUEEZE ? "bad" : g.dist < lo ? "tight" : "ok";
}

export interface Spot {
  x: number;
  y: number;
  rot: number;
  /** Clear space in front of it there. */
  front: number;
  /** Which wall it stands against, if any. */
  wall: WallSide | null;
}

export type SpotResult = { ok: true; spot: Spot } | { ok: false; reason: string };

const SIDE_NAMES: Record<WallSide, string> = { n: "top", s: "bottom", w: "left", e: "right" };
export const wallName = (w: WallSide) => SIDE_NAMES[w];
const INWARD_N: Record<WallSide, number> = { n: 1, s: -1, w: 1, e: -1 };
const ROT_WALL: Record<WallSide, number> = { n: 0, s: 180, w: 270, e: 90 };

/**
 * The best place for a piece in a room: inside the walls, clear of other furniture and door swings,
 * with the most room in front of it. Pieces that belong against a wall are tried along every wall.
 */
export function findSpot(piece: Pick<Item, "defId" | "w" | "d" | "h" | "name">, room: Room, items: Item[], rooms: Room[], againstWall: boolean): SpotResult {
  const inner = { x0: room.x + HALF_WALL, x1: room.x + room.w - HALF_WALL, y0: room.y + HALF_WALL, y1: room.y + room.d - HALF_WALL };
  const iw = inner.x1 - inner.x0;
  const id = inner.y1 - inner.y0;
  const small = Math.min(piece.w, piece.d);
  const big = Math.max(piece.w, piece.d);
  if (small > Math.min(iw, id) + 0.001 || big > Math.max(iw, id) + 0.001)
    return { ok: false, reason: `${room.name} is too small: it's ${fmt(iw)} × ${fmt(id)} inside, and this needs ${fmt(piece.w)} × ${fmt(piece.d)}` };

  const others = items.filter((o) => onFloor(o) && roomAt(o.x, o.y, [room]));
  const shapes = others.map((o) => ({ o, c: corners(o) }));
  const swings = doorSwings(rooms).map((s) => s.poly);
  const probe = (x: number, y: number, rot: number): Item => ({ id: "__probe", defId: piece.defId, name: piece.name, x, y, rot, w: piece.w, d: piece.d, h: piece.h, elevation: 0, parts: {} });

  const fits = (it: Item) => {
    const { hx, hy } = halfExtents(it.w, it.d, it.rot);
    if (it.x - hx < inner.x0 - 0.005 || it.x + hx > inner.x1 + 0.005 || it.y - hy < inner.y0 - 0.005 || it.y + hy > inner.y1 + 0.005) return false;
    const c = corners(it);
    for (const s of shapes) if (!allowedOverlap(it, s.o) && penetration(c, s.c) > 0.01) return false;
    for (const sw of swings) if (penetration(c, sw) > 0.01) return false;
    return true;
  };

  const candidates: { it: Item; wall: WallSide | null }[] = [];
  const step = 0.1;
  if (againstWall) {
    for (const side of ["n", "s", "w", "e"] as WallSide[]) {
      const horizontal = side === "n" || side === "s";
      const a0 = (horizontal ? inner.x0 : inner.y0) + piece.w / 2;
      const a1 = (horizontal ? inner.x1 : inner.y1) - piece.w / 2;
      const normal = wallLine(room, side) + INWARD_N[side] * (HALF_WALL + piece.d / 2 + 0.01);
      for (let a = a0; a <= a1 + 0.001; a += step) candidates.push({ it: horizontal ? probe(a, normal, ROT_WALL[side]) : probe(normal, a, ROT_WALL[side]), wall: side });
    }
  } else {
    for (const rot of [0, 90, 180, 270])
      for (let x = inner.x0; x <= inner.x1; x += step) for (let y = inner.y0; y <= inner.y1; y += step) candidates.push({ it: probe(x, y, rot), wall: null });
  }

  const cx = room.x + room.w / 2;
  const cy = room.y + room.d / 2;
  let best: { spot: Spot; score: number } | null = null;
  for (const c of candidates) {
    if (!fits(c.it)) continue;
    const gaps = clearances(c.it, others, rooms);
    const front = gaps.find((g) => g.front)?.dist ?? 0;
    const sides = gaps.filter((g) => !g.front).map((g) => g.dist);
    // Plenty of room in front matters most; then not being jammed in; free-standing pieces prefer the middle.
    const score =
      Math.min(front, 1.5) * 2 + Math.min(...sides.map((d) => Math.min(d, 0.6)), 0.6) * 0.5 - (c.wall ? 0 : Math.hypot(c.it.x - cx, c.it.y - cy) * 0.4) - (front < SQUEEZE ? 2 : 0);
    if (!best || score > best.score) best = { score, spot: { x: c.it.x, y: c.it.y, rot: c.it.rot, front, wall: c.wall } };
  }
  if (!best) return { ok: false, reason: `No free spot in ${room.name}: furniture or a door swing is in the way everywhere it would go` };
  return { ok: true, spot: best.spot };
}

const fmt = (m: number) => {
  const inches = Math.round(m / 0.0254);
  return `${Math.floor(inches / 12)}′${inches % 12 ? `${inches % 12}″` : ""}`;
};
