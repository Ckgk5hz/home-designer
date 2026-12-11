import { PRODUCTS } from "./products";
import { IKEA_PRODUCTS } from "./ikeaCatalog";
import type { MatKind, Mount, PartMaterial } from "./types";

export type Category = "IKEA" | "Trending" | "Living" | "Indian" | "Bedroom" | "Dining" | "Kitchen" | "Bath" | "Lighting" | "Decor";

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
  /** A photo-scanned glTF model in /public/models, drawn instead of a sculpted one. */
  model?: string;
  /** Turns the scan (radians) so its front faces the room. */
  modelRot?: number;
  /** Badge on the catalogue card. */
  tag?: "Real 3D scan" | "Trending" | "IKEA";
  /** A real product: draw it with this catalogue model, at the product's own size and colours. */
  base?: string;
  /** Where to buy it, what it costs and how the store describes it. */
  product?: { store: string; url: string; price: number; colour: string; checked: string; note?: string; size: [number, number, number] };
  /** Card colour for pieces without recolourable parts. */
  swatch?: string;
  /** What to search for in shops, when it differs from the name. */
  search?: string;
  /** Picture to show for a piece that has none of its own, by catalogue id. */
  thumb?: string;
}

/** A photo-scanned model from Poly Haven (CC0): real geometry and real photographed textures. */
const scan = (id: string, name: string, category: Category, icon: string, w: number, d: number, h: number, swatch: string, extra: Partial<FurnitureDef> = {}): FurnitureDef => ({
  id: `scan-${id}`,
  name,
  category,
  icon,
  w,
  d,
  h,
  mount: "floor",
  parts: {},
  model: id,
  tag: "Real 3D scan",
  swatch,
  ...extra,
});

const m = (kind: MatKind, color: string): PartMaterial => ({ kind, color });

export const FURNITURE: FurnitureDef[] = [
  // Trending: the pieces all over Pinterest boards and Amazon and Temu best-seller lists.
  { id: "cloudsofa", name: "Cloud sofa (bouclé)", category: "Trending", icon: "☁️", tag: "Trending", search: "cloud sofa boucle", w: 2.4, d: 1.05, h: 0.72, mount: "floor", againstWall: true, parts: { body: m("boucle", "#f1ebe1"), legs: m("wood", "#c49a6c") } },
  { id: "bouclechair", name: "Curved bouclé chair", category: "Trending", icon: "🪑", tag: "Trending", search: "boucle accent chair curved", w: 0.82, d: 0.78, h: 0.74, mount: "floor", parts: { body: m("boucle", "#efe7da"), legs: m("wood", "#9c6b3e") } },
  { id: "canechair", name: "Cane accent chair", category: "Trending", icon: "🪑", tag: "Trending", search: "rattan cane accent chair", w: 0.62, d: 0.7, h: 0.8, mount: "floor", parts: { frame: m("wood", "#9c6b3e"), cane: m("cane", "#d9b77a"), cushion: m("fabric", "#f4efe6") } },
  { id: "travertine", name: "Travertine coffee table", category: "Trending", icon: "🪨", tag: "Trending", search: "travertine coffee table oval", w: 1.2, d: 0.65, h: 0.36, mount: "floor", parts: { stone: m("marble", "#e3d6bf") } },
  { id: "fluted", name: "Fluted side table", category: "Trending", icon: "🏛️", tag: "Trending", search: "fluted side table", w: 0.45, d: 0.45, h: 0.52, mount: "floor", parts: { body: m("lacquer", "#e9dfcf") } },
  { id: "archmirror", name: "Arched floor mirror", category: "Trending", icon: "🪞", tag: "Trending", search: "arched full length floor mirror", w: 0.65, d: 0.04, h: 1.7, mount: "floor", againstWall: true, parts: { frame: m("brass", "#c99a2e"), glass: m("glass", "#e6f2f7") } },
  { id: "wavymirror", name: "Wavy mirror", category: "Trending", icon: "〰️", tag: "Trending", search: "wavy wall mirror", w: 0.6, d: 0.03, h: 0.85, mount: "wall", elevation: 1.15, parts: { frame: m("lacquer", "#f3f1ec"), glass: m("glass", "#e6f2f7") } },
  { id: "mushroomlamp", name: "Mushroom lamp", category: "Trending", icon: "🍄", tag: "Trending", search: "mushroom table lamp", w: 0.3, d: 0.3, h: 0.38, mount: "floor", parts: { shade: m("glass", "#f6e7c8"), base: m("ceramic", "#e9dfcf") } },
  { id: "arclamp", name: "Arc floor lamp", category: "Trending", icon: "💡", tag: "Trending", search: "arc floor lamp", w: 0.4, d: 1.4, h: 1.95, mount: "floor", parts: { shade: m("brass", "#b8913a"), stand: m("marble", "#f1efea") } },
  { id: "rattanpendant", name: "Rattan pendant", category: "Trending", icon: "🏮", tag: "Trending", search: "rattan pendant light", w: 0.5, d: 0.5, h: 0.32, mount: "ceiling", parts: { shade: m("cane", "#c49a6c") } },
  // Real photo-scanned pieces.
  ...PRODUCTS,
  scan("Sofa_01", "Camelback sofa", "Living", "🛋️", 1.57, 0.66, 0.8, "#c8bfb2", { againstWall: true, search: "camelback sofa" }),
  scan("sofa_02", "Chesterfield sofa", "Living", "🛋️", 1.81, 0.82, 0.71, "#2a2624", { againstWall: true, search: "black leather chesterfield sofa" }),
  scan("sofa_03", "Classic leather sofa", "Living", "🛋️", 2.73, 0.93, 1.12, "#5c3a24", { againstWall: true, search: "brown leather sofa rolled arm" }),
  scan("mid_century_lounge_chair", "Lounge chair with ottoman", "Living", "💺", 1.01, 1.19, 1.17, "#3b2a20", { search: "mid century lounge chair ottoman" }),
  scan("modern_arm_chair_01", "Leather and wood armchair", "Living", "💺", 0.82, 0.99, 1.02, "#2a2624", { search: "leather wood frame armchair" }),
  scan("ArmChair_01", "French armchair", "Living", "💺", 0.85, 0.77, 1.07, "#a8a39b", { search: "french bergere armchair" }),
  scan("GreenChair_01", "Green French chair", "Living", "💺", 0.67, 0.66, 1.06, "#2f4a3a", { search: "green louis accent chair" }),
  scan("Ottoman_01", "Leather ottoman", "Living", "🟫", 0.89, 0.62, 0.62, "#2a2220", { search: "leather ottoman" }),
  scan("coffee_table_round_01", "Round glass coffee table", "Living", "⚪", 1.3, 1.3, 0.49, "#c9d6da", { search: "round glass coffee table metal legs" }),
  scan("modern_coffee_table_01", "Wood and glass coffee table", "Living", "🟫", 1.2, 0.6, 0.39, "#c49a6c", { modelRot: Math.PI / 2, search: "wood glass coffee table" }),
  scan("modern_coffee_table_02", "Carved square coffee table", "Living", "⬛", 1.2, 1.2, 0.37, "#3b2a20", { search: "carved square coffee table" }),
  scan("side_table_01", "Wooden side table", "Living", "◻️", 0.55, 0.45, 0.55, "#9c6b3e", { search: "wooden side table" }),
  scan("side_table_tall_01", "Tall plant stand", "Living", "◻️", 0.38, 0.38, 0.76, "#3b2a20", { search: "tall side table plant stand" }),
  scan("wooden_display_shelves_01", "Cube display shelves", "Living", "📚", 1.08, 0.37, 1.56, "#c49a6c", { modelRot: Math.PI / 2, againstWall: true, search: "wooden display shelf" }),
  scan("chinese_armchair", "Carved wooden armchair", "Indian", "🪑", 0.85, 0.79, 1.59, "#5a2e1e", { search: "carved wooden armchair" }),
  scan("brass_diya_lantern", "Brass diya lantern", "Indian", "🪔", 0.12, 0.12, 0.38, "#c99a2e", { search: "brass diya lantern" }),
  scan("vintage_day_bed", "Vintage daybed", "Bedroom", "🛏️", 1.97, 0.86, 1.13, "#8a7a64", { againstWall: true, search: "daybed" }),
  scan("ClassicNightstand_01", "Carved nightstand", "Bedroom", "🗄️", 0.57, 0.42, 0.7, "#3b2a20", { againstWall: true, search: "carved wood nightstand" }),
  scan("drawer_cabinet", "Industrial shelf with drawers", "Bedroom", "🗄️", 1.14, 0.49, 1.88, "#7a4a2a", { againstWall: true, search: "industrial shelf with drawers" }),
  scan("dining_chair_02", "Leather dining chair", "Dining", "🪑", 0.43, 0.58, 0.97, "#3b2a20", { search: "leather dining chair" }),
  scan("painted_wooden_chair_02", "Blue ladderback chair", "Dining", "🪑", 0.64, 0.66, 1.26, "#7d93a3", { search: "ladderback farmhouse chair" }),
  scan("round_wooden_table_02", "Round pedestal table", "Dining", "⚪", 0.8, 0.8, 0.75, "#3b2a20", { search: "round pedestal table" }),
  scan("bar_chair_round_01", "Bar stool", "Kitchen", "🪑", 0.48, 0.49, 0.75, "#2e2e2e", { search: "bar stool" }),
  scan("modern_ceiling_lamp_01", "Modern ceiling lamp", "Lighting", "💡", 0.43, 0.43, 0.73, "#2e2e2e", { mount: "ceiling", search: "modern pendant light" }),
  scan("potted_plant_01", "Tall potted plant", "Decor", "🪴", 0.59, 0.63, 1.35, "#4f7a3a", { search: "tall indoor plant pot" }),
  scan("potted_plant_02", "Leafy potted plant", "Decor", "🪴", 0.7, 0.66, 0.84, "#4f7a3a", { search: "indoor potted plant" }),
  scan("brass_vase_01", "Tall brass vase", "Decor", "🏺", 0.23, 0.23, 0.69, "#b8913a", { search: "tall brass floor vase" }),
  scan("ornate_mirror_01", "Ornate gold mirror", "Decor", "🪞", 0.49, 0.03, 0.74, "#c99a2e", { mount: "wall", elevation: 1.2, search: "ornate gold mirror" }),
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
  // Generic shapes used when a pasted product is built in 3D.
  { id: "wingchair", name: "Wing chair", category: "Living", icon: "💺", w: 0.82, d: 0.9, h: 1.0, mount: "floor", hidden: true, parts: { body: m("fabric", "#8a8a8a"), legs: m("wood", "#3b2a20") } },
  { id: "kallax", name: "Cube shelf", category: "Living", icon: "🔲", w: 0.77, d: 0.39, h: 1.47, mount: "floor", againstWall: true, hidden: true, parts: { frame: m("lacquer", "#f3f1ec") } },
  { id: "roundtable4", name: "Round table", category: "Dining", icon: "⚪", w: 1.05, d: 1.05, h: 0.74, mount: "floor", hidden: true, parts: { top: m("wood", "#c49a6c"), legs: m("wood", "#9c6b3e") } },
  // Imported pictures
  { id: "cutout", name: "Cutout", category: "Decor", icon: "✂️", w: 0.8, d: 0.06, h: 0.8, mount: "floor", hidden: true, parts: {} },
  { id: "poster", name: "Poster", category: "Decor", icon: "🖼️", w: 0.6, d: 0.03, h: 0.8, mount: "wall", elevation: 1.2, hidden: true, parts: { frame: m("wood", "#3b2a20") } },
  { id: "decal", name: "Wall decal", category: "Decor", icon: "🌸", w: 1.2, d: 0.006, h: 1.0, mount: "wall", elevation: 0.9, hidden: true, parts: {} },
  { id: "photorug", name: "Rug from photo", category: "Decor", icon: "🟫", w: 2.0, d: 1.4, h: 0.01, mount: "floor", hidden: true, parts: {} },
];

/**
 * The full IKEA catalogue, one piece per product and size. They're browsed in the IKEA catalogue
 * rather than the side palette, so they're hidden there.
 */
const baseParts = (base: string, thumb: string) => (FURNITURE.find((f) => f.id === base) ?? FURNITURE.find((f) => f.id === thumb))?.parts ?? { body: m("wood", "#c49a6c") };
for (const p of IKEA_PRODUCTS) {
  const parts: Record<string, PartMaterial> = JSON.parse(JSON.stringify(baseParts(p.base, p.thumb)));
  const first = Object.keys(parts)[0];
  if (first) parts[first] = { ...parts[first], color: p.variants[0].hex };
  const v = p.variants[0];
  FURNITURE.push({
    id: p.id,
    name: p.name,
    category: "IKEA",
    icon: "🛋️",
    w: p.size[0],
    d: p.size[1],
    h: p.size[2],
    mount: p.mount,
    againstWall: p.againstWall,
    elevation: p.mount === "wall" ? 1.2 : undefined,
    parts,
    hidden: true,
    tag: "IKEA",
    base: p.base,
    thumb: p.thumb,
    product: {
      store: "IKEA",
      url: v.url,
      price: p.price,
      colour: v.colour,
      checked: "Dec 2026",
      note: p.exact.every(Boolean) ? undefined : "Some measurements are typical for this kind of piece: IKEA's listing doesn't give them",
      size: p.size.map((x) => Math.round((x / 0.0254) * 8) / 8) as [number, number, number],
    },
  });
}

export const CATALOG = FURNITURE.filter((f) => !f.hidden);

export const CATEGORIES: Category[] = ["IKEA", "Trending", "Living", "Indian", "Bedroom", "Dining", "Kitchen", "Bath", "Lighting", "Decor"];

const BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));
export const furnitureById = (id: string) => BY_ID.get(id);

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
  boucle: "Bouclé",
};

/** Materials a part can switch between, by the kind it starts as. */
export function materialChoices(kind: MatKind): MatKind[] {
  if (kind === "plant") return ["plant"];
  if (kind === "glass") return ["glass"];
  if (["fabric", "velvet", "leather", "boucle"].includes(kind)) return ["boucle", "fabric", "velvet", "leather"];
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
  boucle: ["#f4efe6", "#efe7da", "#e3d6bf", "#d9c2a3", "#c8b8a2", "#a39e93", "#6b5d4f"],
};
