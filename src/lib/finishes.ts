import type { FloorFinish, FloorMaterial, RoomType, TileLayout, WallFinish, WallPattern } from "./types";

export const WALL_PATTERNS: { id: WallPattern; label: string }[] = [
  { id: "paint", label: "Plain paint" },
  { id: "stripes", label: "Stripes" },
  { id: "damask", label: "Damask" },
  { id: "blockprint", label: "Block print" },
  { id: "trellis", label: "Trellis" },
  { id: "brick", label: "Exposed brick" },
  { id: "panelling", label: "Wood panels" },
];

export const PAINT_PALETTES: { name: string; colors: string[] }[] = [
  { name: "Warm neutrals", colors: ["#f4efe6", "#e9dfcf", "#d8c7ad", "#c4a484", "#8b6f4e"] },
  { name: "Festive", colors: ["#f4b942", "#e2725b", "#b5446e", "#2a7f62", "#1f4e79"] },
  { name: "Scandi", colors: ["#f7f7f2", "#e3e6e8", "#c8d1cf", "#9aa8a1", "#4a5759"] },
  { name: "Earthy", colors: ["#d9c2a3", "#b5835a", "#8c5a3c", "#6b7f4f", "#3e4a3d"] },
  { name: "Pastels", colors: ["#f6e0d6", "#ece6f0", "#dbeefa", "#e3f1e1", "#fbeedb"] },
  { name: "Bold", colors: ["#c0392b", "#16697a", "#2d3047", "#e09f3e", "#540b0e"] },
];

export const FLOOR_MATERIALS: { id: FloorMaterial; label: string }[] = [
  { id: "wood", label: "Wood" },
  { id: "tile", label: "Tiles" },
  { id: "marble", label: "Marble" },
  { id: "terrazzo", label: "Terrazzo" },
  { id: "concrete", label: "Concrete" },
  { id: "carpet", label: "Carpet" },
];

export const WOOD_FINISHES: { name: string; color: string }[] = [
  { name: "Oak", color: "#c49a6c" },
  { name: "Teak", color: "#9c6b3e" },
  { name: "Sheesham", color: "#7a4a2a" },
  { name: "Walnut", color: "#5f412d" },
  { name: "Ebony", color: "#3b2a20" },
  { name: "Maple", color: "#dcbf91" },
  { name: "Whitewash", color: "#e6dccb" },
  { name: "Grey ash", color: "#a39e93" },
];

export const TILE_COLORS = ["#f3f1ec", "#e6e1d6", "#cfc8bb", "#9e9a92", "#5b5a57", "#2f2f2f", "#c8d8d4", "#b7c9de", "#d9a88f", "#b5654a", "#2b5d6b", "#6b8f5e"];
export const GROUT_COLORS = ["#ffffff", "#d6d1c7", "#9b968d", "#4a4846", "#1f1f1f"];
export const MARBLE_COLORS: { name: string; color: string }[] = [
  { name: "Carrara white", color: "#f1efea" },
  { name: "Botticino beige", color: "#e3d6bf" },
  { name: "Udaipur green", color: "#5d7a5a" },
  { name: "Nero black", color: "#2a2a2c" },
  { name: "Rosso pink", color: "#c99a8f" },
  { name: "Makrana", color: "#f6f4ef" },
];
export const TERRAZZO_COLORS = ["#ece7df", "#d9d4cc", "#c9b8a6", "#b8c4bd", "#e7d3cf", "#5a5a5a"];
export const CONCRETE_COLORS = ["#c9c6c0", "#a8a5a0", "#8c8984", "#d8d0c4"];
export const CARPET_COLORS = ["#c8b8a2", "#8e7f6e", "#6d7b8d", "#7b8f73", "#9b5c4a", "#4a4a52"];
export const TILE_SIZES = [0.2, 0.3, 0.45, 0.6, 0.8, 1.2];
export const TILE_LAYOUTS: { id: TileLayout; label: string }[] = [
  { id: "grid", label: "Grid" },
  { id: "checker", label: "Checker" },
  { id: "offset", label: "Offset" },
];

export function defaultFloorFor(material: FloorMaterial, prev?: FloorFinish): FloorFinish {
  const base = { color2: "#2f2f2f", grout: "#d6d1c7", layout: "grid" as TileLayout };
  switch (material) {
    case "wood":
      return { ...base, material, color: WOOD_FINISHES[0].color, size: 0.18 };
    case "tile":
      return { ...base, material, color: "#e6e1d6", size: 0.6, layout: prev?.layout ?? "grid" };
    case "marble":
      return { ...base, material, color: MARBLE_COLORS[0].color, size: 0.8, grout: "#e9e6e0" };
    case "terrazzo":
      return { ...base, material, color: TERRAZZO_COLORS[0], size: 0.6 };
    case "concrete":
      return { ...base, material, color: CONCRETE_COLORS[0], size: 1 };
    case "carpet":
      return { ...base, material, color: CARPET_COLORS[0], size: 1 };
  }
}

export const DEFAULT_FINISHES: Record<RoomType, { wall: WallFinish; floor: FloorFinish }> = {
  living: { wall: paint("#f4efe6"), floor: defaultFloorFor("wood") },
  bedroom: { wall: paint("#ece6f0"), floor: { ...defaultFloorFor("wood"), color: "#9c6b3e" } },
  kitchen: { wall: paint("#f5f1e6"), floor: { ...defaultFloorFor("tile"), size: 0.45 } },
  dining: { wall: paint("#f3ebe0"), floor: defaultFloorFor("wood") },
  bathroom: { wall: paint("#e8f0f2"), floor: { ...defaultFloorFor("tile"), size: 0.3, color: "#c8d8d4", grout: "#ffffff" } },
  balcony: { wall: paint("#eeeeee"), floor: defaultFloorFor("terrazzo") },
  pooja: { wall: paint("#fbeedb"), floor: { ...defaultFloorFor("marble"), color: "#f6f4ef" } },
  study: { wall: paint("#eef0e8"), floor: { ...defaultFloorFor("wood"), color: "#7a4a2a" } },
  hallway: { wall: paint("#f2ede4"), floor: { ...defaultFloorFor("marble"), color: "#e3d6bf" } },
};

function paint(color: string): WallFinish {
  return { pattern: "paint", color, accent: "#b08a5a", scale: 1 };
}

/** A representative flat colour for a floor, used where textures are not drawn. */
export const floorBaseColor = (f: FloorFinish) => f.color;
