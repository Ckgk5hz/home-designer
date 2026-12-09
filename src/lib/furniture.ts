import type { MatKind, Mount, PartMaterial } from "./types";

export type Category = "Living" | "Indian" | "Bedroom" | "Dining" | "Kitchen" | "Bath" | "Lighting" | "Decor";

export interface FurnitureDef {
  id: string;
  name: string;
  category: Category;
  icon: string;
  w: number;
  d: number;
  h: number;
  mount: Mount;
  /** Snaps its back against the nearest wall when dropped close to one. */
  againstWall?: boolean;
  /** Default elevation for wall items. */
  elevation?: number;
  parts: Record<string, PartMaterial>;
  price?: number;
  /** Not listed in the catalogue: used for imported pictures. */
  hidden?: boolean;
}

const m = (kind: MatKind, color: string): PartMaterial => ({ kind, color });

export const FURNITURE: FurnitureDef[] = [
  // Living
  { id: "sofa3", name: "3-seater sofa", category: "Living", icon: "🛋️", w: 2.1, d: 0.92, h: 0.85, mount: "floor", againstWall: true, parts: { body: m("fabric", "#8a9a8c"), cushions: m("fabric", "#a7b5a8"), legs: m("wood", "#5f412d") } },
  { id: "sofa2", name: "2-seater sofa", category: "Living", icon: "🛋️", w: 1.6, d: 0.9, h: 0.85, mount: "floor", againstWall: true, parts: { body: m("velvet", "#c4826a"), cushions: m("velvet", "#d49a84"), legs: m("brass", "#b8913a") } },
  { id: "lsofa", name: "L-shaped sofa", category: "Living", icon: "🛋️", w: 2.7, d: 1.7, h: 0.85, mount: "floor", againstWall: true, parts: { body: m("fabric", "#b9ad9b"), cushions: m("fabric", "#cfc4b3"), legs: m("metal", "#2e2e2e") } },
  { id: "armchair", name: "Armchair", category: "Living", icon: "💺", w: 0.85, d: 0.85, h: 0.85, mount: "floor", parts: { body: m("velvet", "#2f5d62"), cushions: m("velvet", "#3d7177"), legs: m("wood", "#9c6b3e") } },
  { id: "coffee", name: "Coffee table", category: "Living", icon: "🟫", w: 1.1, d: 0.6, h: 0.42, mount: "floor", parts: { top: m("wood", "#9c6b3e"), legs: m("wood", "#7a4a2a") } },
  { id: "coffeeround", name: "Round coffee table", category: "Living", icon: "⚪", w: 0.8, d: 0.8, h: 0.4, mount: "floor", parts: { top: m("marble", "#f1efea"), legs: m("brass", "#b8913a") } },
  { id: "side", name: "Side table", category: "Living", icon: "◻️", w: 0.5, d: 0.5, h: 0.55, mount: "floor", parts: { top: m("wood", "#c49a6c"), legs: m("metal", "#2e2e2e") } },
  { id: "tvunit", name: "TV unit", category: "Living", icon: "📺", w: 1.8, d: 0.45, h: 0.5, mount: "floor", againstWall: true, parts: { cabinet: m("wood", "#5f412d"), tv: m("lacquer", "#111111") } },
  { id: "bookshelf", name: "Bookshelf", category: "Living", icon: "📚", w: 0.9, d: 0.35, h: 1.9, mount: "floor", againstWall: true, parts: { frame: m("wood", "#c49a6c"), books: m("lacquer", "#a0522d") } },
  { id: "pouf", name: "Pouf", category: "Living", icon: "🟤", w: 0.5, d: 0.5, h: 0.4, mount: "floor", parts: { body: m("fabric", "#d9a441") } },
  // Indian
  { id: "jhoola", name: "Jhoola swing", category: "Indian", icon: "🪢", w: 1.4, d: 0.7, h: 2.8, mount: "floor", parts: { seat: m("wood", "#7a4a2a"), chains: m("brass", "#b8913a"), cushions: m("fabric", "#b5446e") } },
  { id: "diwan", name: "Diwan", category: "Indian", icon: "🛏️", w: 1.9, d: 0.85, h: 0.45, mount: "floor", againstWall: true, parts: { frame: m("wood", "#7a4a2a"), mattress: m("fabric", "#e2725b"), bolsters: m("fabric", "#f4b942") } },
  { id: "gaddi", name: "Floor seating (gaddi)", category: "Indian", icon: "🟧", w: 1.8, d: 0.8, h: 0.5, mount: "floor", againstWall: true, parts: { mattress: m("fabric", "#c0392b"), bolsters: m("fabric", "#f4b942"), cushions: m("fabric", "#1f4e79") } },
  { id: "mandir", name: "Pooja mandir", category: "Indian", icon: "🛕", w: 0.9, d: 0.45, h: 1.6, mount: "floor", againstWall: true, parts: { frame: m("wood", "#9c6b3e"), accents: m("brass", "#d4a62a") } },
  { id: "chowki", name: "Chowki (low stool)", category: "Indian", icon: "🟫", w: 0.6, d: 0.45, h: 0.25, mount: "floor", parts: { top: m("wood", "#7a4a2a"), legs: m("wood", "#5f412d") } },
  { id: "fan", name: "Ceiling fan", category: "Indian", icon: "🌀", w: 1.2, d: 1.2, h: 0.4, mount: "ceiling", parts: { blades: m("lacquer", "#f2f2f2"), body: m("metal", "#bfbfbf") } },
  // Bedroom
  { id: "bedqueen", name: "Queen bed", category: "Bedroom", icon: "🛏️", w: 1.6, d: 2.1, h: 1.0, mount: "floor", againstWall: true, parts: { frame: m("wood", "#5f412d"), headboard: m("velvet", "#2f5d62"), sheet: m("fabric", "#f4efe6"), pillows: m("fabric", "#ffffff"), throw: m("fabric", "#c4826a") } },
  { id: "bedking", name: "King bed", category: "Bedroom", icon: "🛏️", w: 1.9, d: 2.1, h: 1.05, mount: "floor", againstWall: true, parts: { frame: m("wood", "#9c6b3e"), headboard: m("fabric", "#d8c7ad"), sheet: m("fabric", "#ffffff"), pillows: m("fabric", "#f4efe6"), throw: m("fabric", "#2a7f62") } },
  { id: "bedsingle", name: "Single bed", category: "Bedroom", icon: "🛏️", w: 1.0, d: 2.0, h: 0.9, mount: "floor", againstWall: true, parts: { frame: m("wood", "#c49a6c"), headboard: m("wood", "#c49a6c"), sheet: m("fabric", "#dbeefa"), pillows: m("fabric", "#ffffff"), throw: m("fabric", "#1f4e79") } },
  { id: "wardrobe", name: "Wardrobe", category: "Bedroom", icon: "🚪", w: 1.8, d: 0.6, h: 2.1, mount: "floor", againstWall: true, parts: { body: m("lacquer", "#e9dfcf"), handles: m("brass", "#b8913a") } },
  { id: "dresser", name: "Dresser", category: "Bedroom", icon: "🗄️", w: 1.2, d: 0.5, h: 0.8, mount: "floor", againstWall: true, parts: { body: m("wood", "#9c6b3e"), handles: m("brass", "#b8913a") } },
  { id: "nightstand", name: "Nightstand", category: "Bedroom", icon: "🗄️", w: 0.5, d: 0.4, h: 0.55, mount: "floor", againstWall: true, parts: { body: m("wood", "#5f412d"), handles: m("brass", "#b8913a") } },
  { id: "desk", name: "Study desk", category: "Bedroom", icon: "🖥️", w: 1.2, d: 0.6, h: 0.75, mount: "floor", againstWall: true, parts: { top: m("wood", "#c49a6c"), legs: m("metal", "#2e2e2e") } },
  { id: "officechair", name: "Desk chair", category: "Bedroom", icon: "🪑", w: 0.6, d: 0.6, h: 1.0, mount: "floor", parts: { seat: m("fabric", "#2e2e2e"), base: m("metal", "#8a8a8a") } },
  // Dining
  { id: "dining4", name: "Dining table (4)", category: "Dining", icon: "🍽️", w: 1.2, d: 0.8, h: 0.75, mount: "floor", parts: { top: m("wood", "#9c6b3e"), legs: m("wood", "#7a4a2a") } },
  { id: "dining6", name: "Dining table (6)", category: "Dining", icon: "🍽️", w: 1.8, d: 0.9, h: 0.75, mount: "floor", parts: { top: m("marble", "#f1efea"), legs: m("wood", "#5f412d") } },
  { id: "chair", name: "Dining chair", category: "Dining", icon: "🪑", w: 0.45, d: 0.5, h: 0.9, mount: "floor", parts: { frame: m("wood", "#7a4a2a"), seat: m("fabric", "#d9c2a3") } },
  { id: "crockery", name: "Crockery unit", category: "Dining", icon: "🗄️", w: 1.2, d: 0.45, h: 1.8, mount: "floor", againstWall: true, parts: { body: m("wood", "#5f412d"), glass: m("glass", "#cfe6f2") } },
  // Kitchen
  { id: "counter", name: "Kitchen counter", category: "Kitchen", icon: "🍳", w: 2.4, d: 0.6, h: 0.9, mount: "floor", againstWall: true, parts: { cabinets: m("lacquer", "#2b5d6b"), top: m("marble", "#2a2a2c"), handles: m("metal", "#bfbfbf") } },
  { id: "fridge", name: "Fridge", category: "Kitchen", icon: "🧊", w: 0.7, d: 0.7, h: 1.8, mount: "floor", againstWall: true, parts: { body: m("metal", "#d0d0d0") } },
  { id: "wallcab", name: "Wall cabinets", category: "Kitchen", icon: "🗄️", w: 1.8, d: 0.35, h: 0.7, mount: "wall", elevation: 1.5, parts: { cabinets: m("lacquer", "#f3f1ec"), handles: m("metal", "#bfbfbf") } },
  // Bath
  { id: "toilet", name: "Toilet", category: "Bath", icon: "🚽", w: 0.4, d: 0.65, h: 0.8, mount: "floor", againstWall: true, parts: { body: m("ceramic", "#ffffff") } },
  { id: "vanity", name: "Basin and vanity", category: "Bath", icon: "🚰", w: 0.8, d: 0.5, h: 0.85, mount: "floor", againstWall: true, parts: { cabinet: m("wood", "#c49a6c"), basin: m("ceramic", "#ffffff"), tap: m("metal", "#d0d0d0") } },
  { id: "shower", name: "Shower enclosure", category: "Bath", icon: "🚿", w: 0.9, d: 0.9, h: 2.0, mount: "floor", parts: { glass: m("glass", "#d6eef7"), frame: m("metal", "#bfbfbf") } },
  { id: "tub", name: "Bathtub", category: "Bath", icon: "🛁", w: 1.7, d: 0.75, h: 0.55, mount: "floor", againstWall: true, parts: { body: m("ceramic", "#ffffff") } },
  // Lighting
  { id: "floorlamp", name: "Floor lamp", category: "Lighting", icon: "💡", w: 0.4, d: 0.4, h: 1.6, mount: "floor", parts: { shade: m("fabric", "#f4efe6"), stand: m("brass", "#b8913a") } },
  { id: "tablelamp", name: "Table lamp", category: "Lighting", icon: "💡", w: 0.3, d: 0.3, h: 0.5, mount: "floor", parts: { shade: m("fabric", "#f4efe6"), base: m("ceramic", "#2b5d6b") } },
  { id: "pendant", name: "Pendant light", category: "Lighting", icon: "🏮", w: 0.45, d: 0.45, h: 0.35, mount: "ceiling", parts: { shade: m("brass", "#b8913a") } },
  { id: "lantern", name: "Brass lantern", category: "Lighting", icon: "🏮", w: 0.35, d: 0.35, h: 0.5, mount: "ceiling", parts: { shade: m("brass", "#c99a2e"), glass: m("glass", "#f6d98b") } },
  // Decor
  { id: "rug", name: "Rug", category: "Decor", icon: "🟥", w: 2.0, d: 1.4, h: 0.01, mount: "floor", parts: { field: m("fabric", "#9b5c4a"), border: m("fabric", "#e9dfcf") } },
  { id: "ruground", name: "Round rug", category: "Decor", icon: "⭕", w: 1.6, d: 1.6, h: 0.01, mount: "floor", parts: { field: m("fabric", "#2b5d6b"), border: m("fabric", "#d9c2a3") } },
  { id: "plant", name: "Potted plant", category: "Decor", icon: "🪴", w: 0.5, d: 0.5, h: 1.2, mount: "floor", parts: { pot: m("ceramic", "#c97b5a"), leaves: m("plant", "#4f7a3a") } },
  { id: "mirror", name: "Mirror", category: "Decor", icon: "🪞", w: 0.7, d: 0.04, h: 1.0, mount: "wall", elevation: 1.0, parts: { frame: m("brass", "#b8913a"), glass: m("glass", "#e6f2f7") } },
  { id: "art", name: "Wall art", category: "Decor", icon: "🖼️", w: 0.9, d: 0.04, h: 0.6, mount: "wall", elevation: 1.3, parts: { frame: m("wood", "#3b2a20"), canvas: m("lacquer", "#e09f3e") } },
  { id: "shelf", name: "Wall shelf", category: "Decor", icon: "➖", w: 1.0, d: 0.22, h: 0.04, mount: "wall", elevation: 1.5, parts: { board: m("wood", "#c49a6c") } },
  { id: "curtains", name: "Curtains", category: "Decor", icon: "🪟", w: 1.8, d: 0.12, h: 2.4, mount: "wall", elevation: 0.05, parts: { fabric: m("fabric", "#e9dfcf"), rod: m("brass", "#b8913a") } },
  // Imported pictures
  { id: "cutout", name: "Cutout", category: "Decor", icon: "✂️", w: 0.8, d: 0.06, h: 0.8, mount: "floor", hidden: true, parts: {} },
  { id: "poster", name: "Poster", category: "Decor", icon: "🖼️", w: 0.6, d: 0.03, h: 0.8, mount: "wall", elevation: 1.2, hidden: true, parts: { frame: m("wood", "#3b2a20") } },
  { id: "decal", name: "Wall decal", category: "Decor", icon: "🌸", w: 1.2, d: 0.006, h: 1.0, mount: "wall", elevation: 0.9, hidden: true, parts: {} },
  { id: "photorug", name: "Rug from photo", category: "Decor", icon: "🟫", w: 2.0, d: 1.4, h: 0.01, mount: "floor", hidden: true, parts: {} },
];

export const CATALOG = FURNITURE.filter((f) => !f.hidden);

export const CATEGORIES: Category[] = ["Living", "Indian", "Bedroom", "Dining", "Kitchen", "Bath", "Lighting", "Decor"];

export const furnitureById = (id: string) => FURNITURE.find((f) => f.id === id);

export const MAT_LABEL: Record<MatKind, string> = {
  fabric: "Fabric",
  velvet: "Velvet",
  leather: "Leather",
  wood: "Wood",
  metal: "Metal",
  brass: "Brass",
  glass: "Glass",
  marble: "Marble",
  lacquer: "Lacquer",
  cane: "Cane",
  ceramic: "Ceramic",
  plant: "Leaves",
};

/** Materials a part can switch between, by the kind it starts as. */
export function materialChoices(kind: MatKind): MatKind[] {
  if (kind === "plant") return ["plant"];
  if (kind === "glass") return ["glass"];
  if (["fabric", "velvet", "leather"].includes(kind)) return ["fabric", "velvet", "leather"];
  return ["wood", "lacquer", "metal", "brass", "marble", "cane", "ceramic"];
}

export const MAT_SWATCHES: Record<MatKind, string[]> = {
  fabric: ["#f4efe6", "#d9c2a3", "#a7b5a8", "#8a9a8c", "#c4826a", "#b5446e", "#e2725b", "#f4b942", "#2a7f62", "#1f4e79", "#2f5d62", "#4a4a52", "#2e2e2e", "#ffffff"],
  velvet: ["#2f5d62", "#1f4e79", "#540b0e", "#b5446e", "#c4826a", "#e09f3e", "#6b7f4f", "#2d3047", "#d8c7ad"],
  leather: ["#5f412d", "#8c5a3c", "#b5835a", "#2e2e2e", "#d9c2a3", "#7a2e1f"],
  wood: ["#e6dccb", "#dcbf91", "#c49a6c", "#9c6b3e", "#7a4a2a", "#5f412d", "#3b2a20", "#a39e93"],
  metal: ["#2e2e2e", "#8a8a8a", "#bfbfbf", "#d0d0d0", "#ffffff"],
  brass: ["#b8913a", "#d4a62a", "#c99a2e", "#a0782c", "#c27c4a"],
  glass: ["#e6f2f7", "#cfe6f2", "#d6eef7", "#f6d98b"],
  marble: ["#f1efea", "#e3d6bf", "#5d7a5a", "#2a2a2c", "#c99a8f"],
  lacquer: ["#ffffff", "#f3f1ec", "#e9dfcf", "#2b5d6b", "#1f4e79", "#2e2e2e", "#c0392b", "#e09f3e", "#6b8f5e", "#111111"],
  cane: ["#d9b77a", "#c49a6c", "#a07a4a"],
  ceramic: ["#ffffff", "#f3f1ec", "#c97b5a", "#2b5d6b", "#5b5a57", "#e9dfcf"],
  plant: ["#4f7a3a", "#2f5d3a", "#6b8f5e"],
};
