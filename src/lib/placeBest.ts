import { furnitureById } from "./furniture";
import { findSpot, isFlat, throughDoors, type Spot } from "./fit";
import { placeItem } from "./placement";
import { useStore } from "./store";
import type { Item, PartMaterial, Room } from "./types";

export interface PieceSpec {
  defId: string;
  w: number;
  d: number;
  h: number;
  name: string;
  price?: number;
  sourceUrl?: string;
  /** Paint the main part (and cushions) this colour. */
  colour?: string;
}

/** The room to put new things in: the one selected, the one holding the selected piece, or the living room. */
export function targetRoom(): Room | undefined {
  const { rooms, selection, items } = useStore.getState();
  if (selection && selection.kind !== "item") return rooms.find((r) => r.id === selection.roomId);
  if (selection?.kind === "item") {
    const it = items.find((i) => i.id === selection.itemId);
    const r = it && rooms.find((q) => it.x >= q.x && it.x <= q.x + q.w && it.y >= q.y && it.y <= q.y + q.d);
    if (r) return r;
  }
  return rooms.find((r) => r.type === "living") ?? [...rooms].sort((a, b) => b.w * b.d - a.w * a.d)[0];
}

export function colourParts(defId: string, colour?: string): Record<string, PartMaterial> | undefined {
  const def = furnitureById(defId);
  if (!def || !colour) return undefined;
  const parts: Record<string, PartMaterial> = JSON.parse(JSON.stringify(def.parts));
  const keys = Object.keys(parts);
  for (const k of keys) if (k === keys[0] || /cushion|seat|body|upholstery|cover/.test(k)) parts[k] = { ...parts[k], color: colour };
  return parts;
}

export type FitVerdict = {
  doors: ReturnType<typeof throughDoors>;
  spot: { ok: true; spot: Spot } | { ok: false; reason: string };
};

/** Whether a piece fits through the doors and where it would go in a room. */
export function checkFit(spec: PieceSpec, room: Room): FitVerdict {
  const { items, rooms } = useStore.getState();
  const def = furnitureById(spec.defId);
  const doors = throughDoors(spec, rooms, room);
  const probe = { defId: spec.defId, w: spec.w, d: spec.d, h: spec.h, name: spec.name };
  if (def?.mount === "wall" || isFlat({ ...probe, id: "", x: 0, y: 0, rot: 0, elevation: 0, parts: {} } as Item)) {
    // Rugs lie under furniture and wall pieces hang above it: centre them.
    return { doors, spot: { ok: true, spot: { x: room.x + room.w / 2, y: room.y + room.d / 2, rot: spec.w < spec.d ? 90 : 0, front: 0, wall: null } } };
  }
  return { doors, spot: findSpot(probe, room, items, rooms, !!def?.againstWall) };
}

/** Adds a piece at its best spot in the room. Returns its id, or why it couldn't. */
export function placeBest(spec: PieceSpec, room: Room): { id: string | null; reason?: string } {
  const verdict = checkFit(spec, room);
  if (!verdict.spot.ok) return { id: null, reason: verdict.spot.reason };
  const { spot } = verdict.spot;
  const def = furnitureById(spec.defId);
  let { x, y, rot } = spot;
  if (def?.mount === "wall") {
    const p = placeItem({ x, y, rot, w: spec.w, d: spec.d, defId: spec.defId }, useStore.getState().rooms);
    ({ x, y, rot } = p);
  }
  const id = useStore.getState().addPiece(spec.defId, {
    x,
    y,
    rot,
    w: spec.w,
    d: spec.d,
    h: spec.h,
    name: spec.name,
    ...(spec.price != null ? { price: spec.price } : {}),
    ...(spec.sourceUrl ? { sourceUrl: spec.sourceUrl } : {}),
    ...(colourParts(spec.defId, spec.colour) ? { parts: colourParts(spec.defId, spec.colour) } : {}),
  });
  return { id };
}
