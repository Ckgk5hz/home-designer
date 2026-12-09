import type { OpeningKind, RoomType } from "./types";

export interface RoomPreset {
  type: RoomType;
  label: string;
  w: number;
  d: number;
  floorColor: string;
  wallColor: string;
  icon: string;
}

export const ROOM_PRESETS: RoomPreset[] = [
  { type: "living", label: "Living room", w: 5, d: 4, floorColor: "#c9a77c", wallColor: "#f2ede4", icon: "🛋️" },
  { type: "bedroom", label: "Bedroom", w: 4, d: 3.6, floorColor: "#b9906a", wallColor: "#ece6f0", icon: "🛏️" },
  { type: "kitchen", label: "Kitchen", w: 3, d: 2.8, floorColor: "#d8d3c8", wallColor: "#f5f1e6", icon: "🍳" },
  { type: "dining", label: "Dining", w: 3.2, d: 3, floorColor: "#c9a77c", wallColor: "#f3ebe0", icon: "🍽️" },
  { type: "bathroom", label: "Bathroom", w: 2.4, d: 2, floorColor: "#cfd8dc", wallColor: "#e8f0f2", icon: "🛁" },
  { type: "balcony", label: "Balcony", w: 3, d: 1.5, floorColor: "#a8a29e", wallColor: "#eeeeee", icon: "🌿" },
  { type: "pooja", label: "Pooja room", w: 1.5, d: 1.5, floorColor: "#e7dcc8", wallColor: "#fbeedb", icon: "🪔" },
  { type: "study", label: "Study", w: 3, d: 2.8, floorColor: "#a9825c", wallColor: "#eef0e8", icon: "📚" },
  { type: "hallway", label: "Hallway", w: 1.2, d: 4, floorColor: "#cbbfae", wallColor: "#f2ede4", icon: "🚪" },
];

export const presetFor = (type: RoomType) => ROOM_PRESETS.find((p) => p.type === type)!;

export const OPENING_DEFAULTS: Record<OpeningKind, { width: number; height: number; sill: number; label: string }> = {
  door: { width: 0.9, height: 2.1, sill: 0, label: "Door" },
  window: { width: 1.2, height: 1.2, sill: 0.9, label: "Window" },
  opening: { width: 1.2, height: 2.2, sill: 0, label: "Open entry" },
};

export const WALL_HEIGHT = 2.8;
export const WALL_THICKNESS = 0.12;
export const GRID = 0.1;
export const SNAP_DISTANCE = 0.3;
export const MIN_ROOM = 1;
