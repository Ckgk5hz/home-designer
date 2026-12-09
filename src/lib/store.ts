"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MIN_ROOM, OPENING_DEFAULTS, presetFor } from "./catalog";
import { clampOpening, wallLength } from "./geometry";
import { DEFAULT_FINISHES } from "./finishes";
import type { Opening, OpeningKind, Room, RoomType, Selection, Unit, WallSide } from "./types";

const uid = () => Math.random().toString(36).slice(2, 10);

export type ViewMode = "2d" | "3d";

interface State {
  rooms: Room[];
  selection: Selection;
  unit: Unit;
  view: ViewMode;
  cutaway: boolean;
  addRoom: (type: RoomType, x: number, y: number) => string;
  updateRoom: (id: string, patch: Partial<Room>) => void;
  resizeRoom: (id: string, rect: { x: number; y: number; w: number; d: number }) => void;
  deleteRoom: (id: string) => void;
  duplicateRoom: (id: string) => void;
  addOpening: (roomId: string, kind: OpeningKind, wall: WallSide) => void;
  updateOpening: (roomId: string, openingId: string, patch: Partial<Opening>) => void;
  deleteOpening: (roomId: string, openingId: string) => void;
  select: (s: Selection) => void;
  setUnit: (u: Unit) => void;
  setView: (v: ViewMode) => void;
  setCutaway: (c: boolean) => void;
  loadSample: () => void;
  clearAll: () => void;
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

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      rooms: sampleFlat(),
      selection: null,
      unit: "ft",
      view: "2d",
      cutaway: true,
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
      select: (selection) => set({ selection }),
      setUnit: (unit) => set({ unit }),
      setView: (view) => set({ view }),
      setCutaway: (cutaway) => set({ cutaway }),
      loadSample: () => set({ rooms: sampleFlat(), selection: null }),
      clearAll: () => set({ rooms: [], selection: null }),
    }),
    {
      name: "home-designer-v1",
      version: 2,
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
        return state as State;
      },
      partialize: (s) => ({ rooms: s.rooms, unit: s.unit, view: s.view, cutaway: s.cutaway }),
    },
  ),
);
