"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "./storage";
import { MIN_ROOM, OPENING_DEFAULTS, presetFor } from "./catalog";
import { clampOpening, wallLength } from "./geometry";
import { DEFAULT_FINISHES } from "./finishes";
import type { Comment, Find, Item, Person, Vote, Opening, PlaceAs, OpeningKind, PartMaterial, Room, RoomType, Selection, Unit, WallSide } from "./types";
import { furnitureById } from "./furniture";
import { newItemFromDef, placeItem } from "./placement";

const uid = () => Math.random().toString(36).slice(2, 10);

export type ViewMode = "2d" | "3d" | "walk";
export type LightsMode = "auto" | "on" | "off";
export type Quality = "low" | "medium" | "high";

interface State {
  rooms: Room[];
  items: Item[];
  finds: Find[];
  addFind: (f: Find) => void;
  updateFind: (id: string, patch: Partial<Find>) => void;
  deleteFind: (id: string) => void;
  placeFind: (id: string, as: PlaceAs, x?: number, y?: number) => string | null;
  /** Builds a saved product in 3D as a catalogue piece of its type, at its own size and colour. */
  placeFind3D: (id: string, defId: string, opts: { size?: { w: number; d: number; h?: number } | null; colour?: string | null }) => string | null;
  selection: Selection;
  unit: Unit;
  view: ViewMode;
  cutaway: boolean;
  /** Time of day in hours, 5 to 23.5. */
  hour: number;
  lights: LightsMode;
  setHour: (h: number) => void;
  setLights: (l: LightsMode) => void;
  /** Rendering quality for the 3D views. */
  quality: Quality;
  setQuality: (q: Quality) => void;
  /** Everyone designing together, and which of them is using this screen. */
  people: Person[];
  me: string;
  /** Votes by target id (item, room or find), then by person. */
  votes: Record<string, Record<string, Vote>>;
  comments: Comment[];
  /** Items already bought. */
  bought: Record<string, boolean>;
  setMe: (id: string) => void;
  updatePerson: (id: string, patch: Partial<Person>) => void;
  addPerson: () => void;
  removePerson: (id: string) => void;
  vote: (targetId: string, v: Vote) => void;
  addComment: (targetId: string, text: string) => void;
  deleteComment: (id: string) => void;
  setBought: (itemId: string, b: boolean) => void;
  /** Replace the whole design, for opening a shared link or project file. */
  loadProject: (p: ProjectData, asPerson?: string) => void;
  addRoom: (type: RoomType, x: number, y: number) => string;
  updateRoom: (id: string, patch: Partial<Room>) => void;
  resizeRoom: (id: string, rect: { x: number; y: number; w: number; d: number }) => void;
  deleteRoom: (id: string) => void;
  duplicateRoom: (id: string) => void;
  addOpening: (roomId: string, kind: OpeningKind, wall: WallSide) => void;
  updateOpening: (roomId: string, openingId: string, patch: Partial<Opening>) => void;
  deleteOpening: (roomId: string, openingId: string) => void;
  addItem: (defId: string, x: number, y: number) => string | null;
  /** Adds a piece exactly where and how it's given (already checked for fit), and selects it. */
  addPiece: (defId: string, patch: Partial<Item> & { x: number; y: number }) => string | null;
  moveItem: (id: string, x: number, y: number) => void;
  updateItem: (id: string, patch: Partial<Item>) => void;
  setPart: (id: string, part: string, mat: Partial<PartMaterial>) => void;
  rotateItem: (id: string, delta: number) => void;
  deleteItem: (id: string) => void;
  duplicateItem: (id: string) => void;
  select: (s: Selection) => void;
  setUnit: (u: Unit) => void;
  setView: (v: ViewMode) => void;
  setCutaway: (c: boolean) => void;
  loadSample: () => void;
  clearAll: () => void;
}

export const PERSON_COLORS = ["#e0703a", "#3a7be0", "#2f9e6e", "#a24bd6", "#d6a12b", "#d64b7f"];

export const DEFAULT_PEOPLE: Person[] = [
  { id: "p1", name: "Me", color: PERSON_COLORS[0] },
  { id: "p2", name: "Partner", color: PERSON_COLORS[1] },
];

/** Everything that makes up a design, as shared between people. */
export interface ProjectData {
  rooms: Room[];
  items: Item[];
  finds: Find[];
  people: Person[];
  votes: Record<string, Record<string, Vote>>;
  comments: Comment[];
  bought: Record<string, boolean>;
}

function makeRoom(type: RoomType, x: number, y: number, name?: string, w?: number, d?: number): Room {
  const p = presetFor(type);
  return {
    id: uid(),
    type,
    name: name ?? p.label,
    x,
    y,
    w: w ?? p.w,
    d: d ?? p.d,
    wall: { ...DEFAULT_FINISHES[type].wall },
    floor: { ...DEFAULT_FINISHES[type].floor },
    openings: [],
  };
}

function makeOpening(kind: OpeningKind, wall: WallSide, offset: number, width?: number): Opening {
  const def = OPENING_DEFAULTS[kind];
  return { id: uid(), kind, wall, offset, width: width ?? def.width, height: def.height, sill: def.sill };
}

/** A compact 2BHK so the first visit shows something real. */
export function sampleFlat(): Room[] {
  const balcony = makeRoom("balcony", 0, -1.5, "Balcony", 5, 1.5);
  balcony.openings = [makeOpening("opening", "s", 1.4, 2)];
  const living = makeRoom("living", 0, 0, "Living room", 5, 4.2);
  living.openings = [makeOpening("door", "w", 1.6, 1), makeOpening("opening", "e", 2.6, 1.2)];
  const pooja = makeRoom("pooja", 5, 0.1, "Pooja", 1.5, 1.5);
  pooja.openings = [makeOpening("opening", "s", 0.3, 0.9)];
  const dining = makeRoom("dining", 5, 1.6, "Dining", 3.2, 2.6);
  const kitchen = makeRoom("kitchen", 8.2, 1.6, "Kitchen", 2.6, 2.6);
  kitchen.openings = [makeOpening("opening", "w", 0.6, 1.2), makeOpening("window", "e", 0.7, 1.2)];
  const hall = makeRoom("hallway", 4, 4.2, "Hallway", 6.8, 1.2);
  hall.openings = [makeOpening("opening", "n", 1.6, 1.4)];
  const bed1 = makeRoom("bedroom", 0, 4.2, "Master bedroom", 4, 3.8);
  bed1.openings = [makeOpening("door", "e", 0.2, 0.9), makeOpening("window", "w", 1.2, 1.5)];
  const bath = makeRoom("bathroom", 4, 5.4, "Bathroom", 2.2, 2.6);
  bath.openings = [makeOpening("door", "n", 0.6, 0.75)];
  const bed2 = makeRoom("bedroom", 6.2, 5.4, "Bedroom 2", 3.6, 3.4);
  bed2.openings = [makeOpening("door", "n", 0.4, 0.9), makeOpening("window", "e", 1, 1.4)];
  return [balcony, living, pooja, dining, kitchen, hall, bed1, bath, bed2].map((r) => ({
    ...r,
    openings: r.openings.map((o) => clampOpening(r, o)),
  }));
}

/** Furniture for the sample flat, placed with the same snapping rules as the editor. */
export function sampleItems(rooms: Room[]): Item[] {
  const byName = (n: string) => rooms.find((r) => r.name === n)!;
  const items: Item[] = [];
  const add = (defId: string, x: number, y: number, rot = 0, patch: Partial<Item> = {}) => {
    const def = furnitureById(defId)!;
    const it = { ...newItemFromDef(def, uid(), x, y), rot, ...patch };
    const p = placeItem(it, rooms);
    items.push({ ...it, x: p.x, y: p.y, rot: p.rot });
  };
  const living = byName("Living room");
  add("rug", living.x + 2.6, living.y + 2.6);
  add("cloudsofa", living.x + 2.6, living.y + living.d - 0.55);
  add("travertine", living.x + 2.6, living.y + 2.3);
  add("bouclechair", living.x + 0.66, living.y + 3.2, 45);
  add("fluted", living.x + 1.15, living.y + living.d - 0.32);
  add("arclamp", living.x + 4.15, living.y + living.d - 0.75, 90);
  add("jhoola", living.x + 1.0, living.y + 0.9);
  add("tvunit", living.x + 4.6, living.y + 1.3);
  add("scan-potted_plant_01", living.x + 4.55, living.y + 2.6);
  add("fan", living.x + 2.6, living.y + 2.4);
  add("art", living.x + 2.6, living.y + living.d - 0.1);
  const pooja = byName("Pooja");
  add("mandir", pooja.x + pooja.w / 2, pooja.y + 0.3);
  const dining = byName("Dining");
  const cx = dining.x + dining.w / 2;
  const cy = dining.y + dining.d / 2 - 0.1;
  add("dining4", cx, cy);
  add("chair", cx - 0.3, cy - 0.62);
  add("chair", cx + 0.3, cy - 0.62);
  add("chair", cx - 0.3, cy + 0.62, 180);
  add("chair", cx + 0.3, cy + 0.62, 180);
  add("rattanpendant", cx, cy);
  const kitchen = byName("Kitchen");
  add("counter", kitchen.x + kitchen.w / 2 + 0.05, kitchen.y + 0.3);
  add("fridge", kitchen.x + kitchen.w - 0.4, kitchen.y + kitchen.d - 0.5);
  add("wallcab", kitchen.x + kitchen.w / 2, kitchen.y + 0.2);
  const bed = byName("Master bedroom");
  add("bedqueen", bed.x + 1.75, bed.y + 0.9);
  add("ikea-hemnes-nightstand", bed.x + 0.68, bed.y + 0.3);
  add("ikea-hemnes-nightstand", bed.x + 2.8, bed.y + 0.3);
  add("ikea-pax", bed.x + 2.0, bed.y + bed.d - 0.3);
  add("rug", bed.x + 1.75, bed.y + 2.6, 0, { w: 1.8, d: 1.2, parts: { field: { kind: "fabric", color: "#d9c2a3" }, border: { kind: "fabric", color: "#8c5a3c" } } });
  add("curtains", bed.x + 0.1, bed.y + 1.95);
  add("archmirror", bed.x + 3.95, bed.y + 2.3);
  const bath = byName("Bathroom");
  add("toilet", bath.x + 0.45, bath.y + bath.d - 0.4);
  add("vanity", bath.x + bath.w - 0.3, bath.y + 0.9);
  add("shower", bath.x + bath.w - 0.55, bath.y + bath.d - 0.55);
  const bed2 = byName("Bedroom 2");
  add("bedsingle", bed2.x + bed2.w - 0.7, bed2.y + 2.3);
  add("ikea-micke", bed2.x + 0.9, bed2.y + bed2.d - 0.3);
  add("ikea-markus", bed2.x + 0.9, bed2.y + bed2.d - 0.95, 180);
  add("ikea-kallax", bed2.x + 0.2, bed2.y + 1.6);
  const balcony = byName("Balcony");
  add("plant", balcony.x + 0.5, balcony.y + 0.5);
  add("scan-potted_plant_02", balcony.x + balcony.w - 0.5, balcony.y + 0.5);
  add("canechair", balcony.x + 2.6, balcony.y + 0.7, 180);
  add("chowki", balcony.x + 3.8, balcony.y + 0.7);
  return items;
}

/** Where a new piece goes when it isn't dropped: the selected room, else the largest room. */
function targetPoint(s: { rooms: Room[]; items: Item[]; selection: Selection }) {
  const sel = s.selection;
  let room: Room | undefined;
  if (sel && sel.kind !== "item") room = s.rooms.find((r) => r.id === sel.roomId);
  if (!room && sel?.kind === "item") {
    const it = s.items.find((i) => i.id === sel.itemId);
    if (it) room = s.rooms.find((r) => it.x >= r.x && it.x <= r.x + r.w && it.y >= r.y && it.y <= r.y + r.d);
  }
  room ??= [...s.rooms].sort((a, b) => b.w * b.d - a.w * a.d)[0];
  return room ? { x: room.x + room.w / 2, y: room.y + room.d / 2 } : null;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...(() => {
        const rooms = sampleFlat();
        return { rooms, items: sampleItems(rooms) };
      })(),
      finds: [],
      selection: null,
      unit: "ft",
      view: "2d",
      cutaway: true,
      hour: 11,
      lights: "auto",
      setHour: (hour) => set({ hour }),
      setLights: (lights) => set({ lights }),
      quality: "high",
      setQuality: (quality) => set({ quality }),
      people: DEFAULT_PEOPLE,
      me: DEFAULT_PEOPLE[0].id,
      votes: {},
      comments: [],
      bought: {},
      setMe: (me) => set({ me }),
      updatePerson: (id, patch) => set({ people: get().people.map((p) => (p.id === id ? { ...p, ...patch } : p)) }),
      addPerson: () => {
        const people = get().people;
        const p: Person = { id: uid(), name: `Person ${people.length + 1}`, color: PERSON_COLORS[people.length % PERSON_COLORS.length] };
        set({ people: [...people, p] });
      },
      removePerson: (id) => {
        const people = get().people.filter((p) => p.id !== id);
        if (!people.length) return;
        set({ people, me: get().me === id ? people[0].id : get().me });
      },
      vote: (targetId, v) => {
        const me = get().me;
        const cur = { ...(get().votes[targetId] ?? {}) };
        if (cur[me] === v) delete cur[me];
        else cur[me] = v;
        set({ votes: { ...get().votes, [targetId]: cur } });
      },
      addComment: (targetId, text) => {
        const t = text.trim();
        if (!t) return;
        set({ comments: [...get().comments, { id: uid(), targetId, authorId: get().me, text: t.slice(0, 1000), at: Date.now() }] });
      },
      deleteComment: (id) => set({ comments: get().comments.filter((c) => c.id !== id) }),
      setBought: (itemId, b) => {
        const bought = { ...get().bought };
        if (b) bought[itemId] = true;
        else delete bought[itemId];
        set({ bought });
      },
      loadProject: (p, asPerson) =>
        set({
          rooms: p.rooms,
          items: p.items,
          finds: p.finds,
          people: p.people.length ? p.people : DEFAULT_PEOPLE,
          me: asPerson && p.people.some((q) => q.id === asPerson) ? asPerson : p.people.some((q) => q.id === get().me) ? get().me : (p.people[0]?.id ?? DEFAULT_PEOPLE[0].id),
          votes: p.votes,
          comments: p.comments,
          bought: p.bought,
          selection: null,
        }),
      addRoom: (type, x, y) => {
        const room = makeRoom(type, x, y);
        set({ rooms: [...get().rooms, room], selection: { kind: "room", roomId: room.id } });
        return room.id;
      },
      updateRoom: (id, patch) =>
        set({
          rooms: get().rooms.map((r) => {
            if (r.id !== id) return r;
            const next = { ...r, ...patch };
            next.w = Math.max(MIN_ROOM, next.w);
            next.d = Math.max(MIN_ROOM, next.d);
            next.openings = next.openings.map((o) => clampOpening(next, o));
            return next;
          }),
        }),
      resizeRoom: (id, rect) => get().updateRoom(id, rect),
      deleteRoom: (id) => set({ rooms: get().rooms.filter((r) => r.id !== id), selection: null }),
      duplicateRoom: (id) => {
        const src = get().rooms.find((r) => r.id === id);
        if (!src) return;
        const copy: Room = {
          ...src,
          id: uid(),
          name: `${src.name} copy`,
          x: src.x + src.w,
          openings: src.openings.map((o) => ({ ...o, id: uid() })),
        };
        set({ rooms: [...get().rooms, copy], selection: { kind: "room", roomId: copy.id } });
      },
      addOpening: (roomId, kind, wall) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;
        const def = OPENING_DEFAULTS[kind];
        const len = wallLength(room, wall);
        const o = clampOpening(room, makeOpening(kind, wall, (len - def.width) / 2));
        get().updateRoom(roomId, { openings: [...room.openings, o] });
        set({ selection: { kind: "opening", roomId, openingId: o.id } });
      },
      updateOpening: (roomId, openingId, patch) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;
        get().updateRoom(roomId, {
          openings: room.openings.map((o) => (o.id === openingId ? clampOpening(room, { ...o, ...patch }) : o)),
        });
      },
      deleteOpening: (roomId, openingId) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;
        get().updateRoom(roomId, { openings: room.openings.filter((o) => o.id !== openingId) });
        set({ selection: { kind: "room", roomId } });
      },
      addItem: (defId, x, y) => {
        const def = furnitureById(defId);
        if (!def) return null;
        const it = newItemFromDef(def, uid(), x, y);
        const p = placeItem(it, get().rooms);
        const item = { ...it, x: p.x, y: p.y, rot: p.rot };
        set({ items: [...get().items, item], selection: { kind: "item", itemId: item.id } });
        return item.id;
      },
      addPiece: (defId, patch) => {
        const def = furnitureById(defId);
        if (!def) return null;
        const item = { ...newItemFromDef(def, uid(), patch.x, patch.y), ...patch };
        set({ items: [...get().items, item], selection: { kind: "item", itemId: item.id } });
        return item.id;
      },
      moveItem: (id, x, y) =>
        set({
          items: get().items.map((it) => {
            if (it.id !== id) return it;
            const p = placeItem({ ...it, x, y }, get().rooms);
            return { ...it, x: p.x, y: p.y, rot: p.rot };
          }),
        }),
      updateItem: (id, patch) => set({ items: get().items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }),
      setPart: (id, part, mat) =>
        set({
          items: get().items.map((it) => (it.id === id ? { ...it, parts: { ...it.parts, [part]: { ...it.parts[part], ...mat } } } : it)),
        }),
      rotateItem: (id, delta) =>
        set({ items: get().items.map((it) => (it.id === id ? { ...it, rot: (((it.rot + delta) % 360) + 360) % 360 } : it)) }),
      deleteItem: (id) => set({ items: get().items.filter((it) => it.id !== id), selection: null }),
      duplicateItem: (id) => {
        const src = get().items.find((it) => it.id === id);
        if (!src) return;
        const copy = { ...src, id: uid(), x: src.x + 0.3, y: src.y + 0.3, parts: JSON.parse(JSON.stringify(src.parts)) };
        set({ items: [...get().items, copy], selection: { kind: "item", itemId: copy.id } });
      },
      addFind: (f) => set({ finds: [f, ...get().finds] }),
      updateFind: (id, patch) => set({ finds: get().finds.map((f) => (f.id === id ? { ...f, ...patch } : f)) }),
      deleteFind: (id) => set({ finds: get().finds.filter((f) => f.id !== id) }),
      placeFind3D: (id, defId, { size, colour }) => {
        const f = get().finds.find((q) => q.id === id);
        const def = furnitureById(defId);
        if (!f || !def) return null;
        const c = targetPoint(get());
        if (!c) return null;
        const base = newItemFromDef(def, uid(), c.x, c.y);
        // Use the product's measurements when they look plausible for this kind of piece.
        const ok = (v: number | undefined, ref: number) => v !== undefined && v > ref * 0.3 && v < ref * 3;
        let w = base.w;
        let d = base.d;
        let h = base.h;
        if (size) {
          let [sw, sd] = [size.w, size.d];
          if (def.id.startsWith("bed") && sw > sd) [sw, sd] = [sd, sw];
          if (!def.id.startsWith("bed") && def.id !== "rug" && sd > sw && def.d < def.w) [sw, sd] = [sd, sw];
          if (ok(sw, def.w)) w = sw;
          if (ok(sd, def.d)) d = sd;
          if (ok(size.h, def.h)) h = size.h!;
        }
        // Colour the main upholstery or body part like the photo.
        const parts = { ...base.parts };
        const main = ["body", "fabric", "field", "frame", "top", "seat", "cabinet", "shade"].find((k) => parts[k]);
        if (colour && main) {
          parts[main] = { ...parts[main], color: colour };
          if (main === "body" && parts.cushions) parts.cushions = { ...parts.cushions, color: colour };
        }
        const it: Item = { ...base, name: f.title || def.name, w, d, h, parts, sourceUrl: f.sourceUrl, price: f.price };
        const p = placeItem(it, get().rooms);
        const item = { ...it, x: p.x, y: p.y, rot: p.rot };
        set({ items: [...get().items, item], selection: { kind: "item", itemId: item.id } });
        return item.id;
      },
      placeFind: (id, as, x, y) => {
        const f = get().finds.find((q) => q.id === id);
        if (!f) return null;
        if (x === undefined || y === undefined) {
          const c = targetPoint(get());
          if (!c) return null;
          x = c.x;
          y = c.y;
        }
        const def = furnitureById(as === "rug" ? "photorug" : as)!;
        const base = newItemFromDef(def, uid(), x, y);
        const imageId = as === "poster" ? f.originalId : (f.cutoutId ?? f.originalId);
        let { w, h, d } = base;
        if (as === "rug") {
          w = 2;
          d = Math.min(3, w / f.aspect);
        } else {
          w = as === "decal" ? 1.2 : as === "poster" ? 0.6 : 0.8;
          h = w / f.aspect;
          if (h > 2.2) {
            h = 2.2;
            w = h * f.aspect;
          }
        }
        const it: Item = { ...base, name: f.title || def.name, w, h, d, imageId, sourceUrl: f.sourceUrl, price: f.price, billboard: false };
        const p = placeItem(it, get().rooms);
        const item = { ...it, x: p.x, y: p.y, rot: p.rot };
        set({ items: [...get().items, item], selection: { kind: "item", itemId: item.id } });
        return item.id;
      },
      select: (selection) => set({ selection }),
      setUnit: (unit) => set({ unit }),
      setView: (view) => set({ view }),
      setCutaway: (cutaway) => set({ cutaway }),
      loadSample: () => {
        const rooms = sampleFlat();
        set({ rooms, items: sampleItems(rooms), selection: null });
      },
      clearAll: () => set({ rooms: [], items: [], selection: null }),
    }),
    {
      name: "home-designer-v1",
      storage: persistStorage,
      version: 3,
      migrate: (persisted, version) => {
        const state = persisted as { rooms?: (Room & { floorColor?: string; wallColor?: string })[] };
        if (version < 2 && state.rooms) {
          state.rooms = state.rooms.map((old) => {
            const { wallColor, ...r } = old;
            delete (r as { floorColor?: string }).floorColor;
            return {
              ...r,
              wall: { ...DEFAULT_FINISHES[r.type].wall, ...(wallColor ? { color: wallColor } : {}) },
              floor: { ...DEFAULT_FINISHES[r.type].floor },
            };
          });
        }
        const st = state as { rooms?: Room[]; items?: Item[]; finds?: Find[] };
        st.finds ??= [];
        if (version < 3 && !st.items) {
          try {
            st.items = sampleItems(st.rooms ?? []);
          } catch {
            st.items = [];
          }
        }
        return state as State;
      },
      partialize: (s) => ({ rooms: s.rooms, items: s.items, finds: s.finds, unit: s.unit, view: s.view, cutaway: s.cutaway, hour: s.hour, lights: s.lights, quality: s.quality, people: s.people, me: s.me, votes: s.votes, comments: s.comments, bought: s.bought }),
    },
  ),
);
