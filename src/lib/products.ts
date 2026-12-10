import type { FurnitureDef } from "./furniture";
import type { MatKind, PartMaterial } from "./types";

/**
 * Real products you can buy, with their published names, colours, measurements, prices and the
 * exact product page. Each is drawn with the closest 3D model, built to its real size and colour.
 * Prices are IKEA US list prices, checked in December 2026; stores change them, so the
 * shopping list lets you correct any price.
 */

const m = (kind: MatKind, color: string): PartMaterial => ({ kind, color });
const IN = 0.0254;
const inch = (v: number) => Math.round(v * IN * 1000) / 1000;
const CHECKED = "Dec 2026";

type P = Omit<FurnitureDef, "w" | "d" | "h" | "mount" | "product"> & {
  /** Width, depth, height in inches, as the store lists them. */
  size: [number, number, number];
  mount?: FurnitureDef["mount"];
  url: string;
  price: number;
  /** What the store calls the colour or cover. */
  colour: string;
  note?: string;
};

const ikea = (p: P): FurnitureDef => {
  const { size, url, price, colour, note, ...rest } = p;
  return {
    mount: "floor",
    ...rest,
    w: inch(size[0]),
    d: inch(size[1]),
    h: inch(size[2]),
    tag: "IKEA",
    product: { store: "IKEA", url, price, colour, checked: CHECKED, note, size },
  };
};

export const PRODUCTS: FurnitureDef[] = [
  ikea({ id: "ikea-kivik-beige", base: "sofa3", name: "KIVIK sofa", category: "IKEA", icon: "🛋️", againstWall: true, size: [89.75, 37.375, 32.625], price: 899, colour: "Tresund light beige", url: "https://www.ikea.com/us/en/p/kivik-sofa-tresund-light-beige-s19482838/", parts: { body: m("fabric", "#d9cfbf"), cushions: m("fabric", "#e2d9ca"), legs: m("lacquer", "#2e2e2e") } }),
  ikea({ id: "ikea-kivik-blue", base: "sofa3", name: "KIVIK sofa", category: "IKEA", icon: "🛋️", againstWall: true, size: [89.75, 37.375, 32.625], price: 899, colour: "Gunnared blue", url: "https://www.ikea.com/us/en/p/kivik-sofa-gunnared-blue-s69499704/", parts: { body: m("fabric", "#4d5e74"), cushions: m("fabric", "#56687f"), legs: m("lacquer", "#2e2e2e") } }),
  ikea({ id: "ikea-friheten", base: "lsofa", name: "FRIHETEN sleeper sectional", category: "IKEA", icon: "🛋️", againstWall: true, size: [90.5, 59.5, 33.875], price: 999, colour: "Skiftebo dark gray", note: "$889 with IKEA Family", url: "https://www.ikea.com/us/en/p/friheten-sleeper-sectional-3-seat-w-storage-skiftebo-dark-gray-s69216757/", parts: { body: m("fabric", "#55575a"), cushions: m("fabric", "#5f6164"), legs: m("lacquer", "#1f1f1f") } }),
  ikea({ id: "ikea-strandmon", base: "wingchair", name: "STRANDMON wing chair", category: "IKEA", icon: "💺", size: [32.25, 37.75, 39.75], price: 299, colour: "Nordvalla dark gray", url: "https://www.ikea.com/us/en/p/strandmon-wing-chair-nordvalla-dark-gray-90359829/", parts: { body: m("fabric", "#5b5d60"), legs: m("wood", "#3b2a20") } }),
  ikea({ id: "ikea-poang", base: "poang", name: "POÄNG armchair", category: "IKEA", icon: "💺", size: [26.75, 32.25, 39.375], price: 149, colour: "Birch veneer / Knisa light beige", url: "https://www.ikea.com/us/en/p/poaeng-armchair-birch-veneer-knisa-light-beige-s59305928/", parts: { frame: m("wood", "#dcbf91"), cushion: m("fabric", "#e4dac8") } }),
  ikea({ id: "ikea-ekenaset", base: "armchair", name: "EKENÄSET armchair", category: "IKEA", icon: "💺", size: [25.25, 30.75, 29.875], price: 199, colour: "Kilanda light beige", note: "Was $299", url: "https://www.ikea.com/us/en/p/ekenaeset-armchair-kilanda-light-beige-30533493/", parts: { body: m("fabric", "#e3d9c7"), cushions: m("fabric", "#ebe2d2"), legs: m("wood", "#c49a6c") } }),
  ikea({ id: "ikea-lack-coffee", base: "lack", name: "LACK coffee table", category: "IKEA", icon: "🟫", size: [46.5, 30.75, 17.75], price: 49.99, colour: "White", url: "https://www.ikea.com/us/en/p/lack-coffee-table-white-80449901/", parts: { top: m("lacquer", "#f3f1ec") } }),
  ikea({ id: "ikea-hemnes-tv", base: "tvunit", name: "HEMNES TV unit", category: "IKEA", icon: "📺", againstWall: true, size: [58.25, 18.5, 22.5], price: 379.99, colour: "White stain", url: "https://www.ikea.com/us/en/p/hemnes-tv-unit-white-stain-40349569/", parts: { cabinet: m("wood", "#ece4d6"), tv: m("lacquer", "#111111") } }),
  ikea({ id: "ikea-billy", base: "bookshelf", name: "BILLY bookcase", category: "IKEA", icon: "📚", againstWall: true, size: [15.75, 11, 79.5], price: 59, colour: "White", url: "https://www.ikea.com/us/en/p/billy-bookcase-white-50522040/", parts: { frame: m("lacquer", "#f3f1ec"), books: m("lacquer", "#a0522d") } }),
  ikea({ id: "ikea-kallax", base: "kallax", name: "KALLAX shelf unit", category: "IKEA", icon: "🔲", againstWall: true, size: [30.125, 15.375, 57.625], price: 79.99, colour: "White", url: "https://www.ikea.com/us/en/p/kallax-shelf-unit-white-20631663/", parts: { frame: m("lacquer", "#f3f1ec") } }),
  ikea({ id: "ikea-malm-bed", base: "malmbed", name: "MALM bed frame, Queen", category: "IKEA", icon: "🛏️", againstWall: true, size: [66.125, 83.125, 39.375], price: 249, colour: "White", url: "https://www.ikea.com/us/en/p/malm-bed-frame-white-s19931605/", parts: { frame: m("lacquer", "#f3f1ec"), headboard: m("lacquer", "#f3f1ec"), sheet: m("fabric", "#ffffff"), pillows: m("fabric", "#f4efe6"), throw: m("fabric", "#9fb0b8") } }),
  ikea({ id: "ikea-hemnes-dresser", base: "dresser8", name: "HEMNES 8-drawer dresser", category: "IKEA", icon: "🗄️", againstWall: true, size: [63, 19.625, 37.75], price: 449.99, colour: "White stain", url: "https://www.ikea.com/us/en/p/hemnes-8-drawer-dresser-white-stain-10576191/", parts: { body: m("wood", "#ece4d6"), handles: m("metal", "#8a8a8a") } }),
  ikea({ id: "ikea-hemnes-nightstand", base: "nightstand", name: "HEMNES nightstand", category: "IKEA", icon: "🗄️", againstWall: true, size: [18.125, 13.75, 27.5], price: 129.99, colour: "White stain", url: "https://www.ikea.com/us/en/p/hemnes-nightstand-white-stain-20200456/", parts: { body: m("wood", "#ece4d6"), handles: m("metal", "#8a8a8a") } }),
  ikea({ id: "ikea-tarva-nightstand", base: "nightstand", name: "TARVA nightstand", category: "IKEA", icon: "🗄️", againstWall: true, size: [18.875, 15.375, 24.375], price: 79.99, colour: "Pine", url: "https://www.ikea.com/us/en/p/tarva-nightstand-pine-50219609/", parts: { body: m("wood", "#e2c897"), handles: m("wood", "#d6b884") } }),
  ikea({ id: "ikea-pax", base: "wardrobe", name: "PAX / GRIMO wardrobe", category: "IKEA", icon: "🚪", againstWall: true, size: [59, 23.625, 79.25], price: 690, colour: "White / white", url: "https://www.ikea.com/us/en/p/pax-grimo-wardrobe-combination-white-white-s29560802/", parts: { body: m("lacquer", "#f3f1ec"), handles: m("metal", "#bfbfbf") } }),
  ikea({ id: "ikea-micke", base: "micke", name: "MICKE desk", category: "IKEA", icon: "🖥️", againstWall: true, size: [41.375, 19.625, 29.5], price: 109.99, colour: "White", url: "https://www.ikea.com/us/en/p/micke-desk-white-80213074/", parts: { top: m("lacquer", "#f3f1ec"), handles: m("metal", "#bfbfbf") } }),
  ikea({ id: "ikea-markus", base: "officechair", name: "MARKUS office chair", category: "IKEA", icon: "🪑", size: [24.375, 23.625, 50.75], price: 299.99, colour: "Vissle dark gray", url: "https://www.ikea.com/us/en/p/markus-office-chair-vissle-dark-gray-90289172/", parts: { seat: m("fabric", "#3d3f42"), base: m("metal", "#2e2e2e") } }),
  ikea({ id: "ikea-lisabo-table", base: "roundtable4", name: "LISABO table", category: "IKEA", icon: "⚪", size: [41.375, 41.375, 29.125], price: 299.99, colour: "Ash veneer", url: "https://www.ikea.com/us/en/p/lisabo-table-ash-veneer-40416498/", parts: { top: m("wood", "#e3cfa8"), legs: m("wood", "#dcc39a") } }),
  ikea({ id: "ikea-lisabo-chair", base: "chair", name: "LISABO chair", category: "IKEA", icon: "🪑", size: [18.125, 20.125, 31.5], price: 80, colour: "Ash", url: "https://www.ikea.com/us/en/p/lisabo-chair-ash-00457235/", parts: { frame: m("wood", "#dcc39a"), seat: m("wood", "#e3cfa8") } }),
  ikea({ id: "ikea-hektar", base: "hektar", name: "HEKTAR floor lamp", category: "IKEA", icon: "💡", size: [13, 13, 71], price: 89.99, colour: "Dark gray", note: "$71.99 with IKEA Family", url: "https://www.ikea.com/us/en/p/hektar-floor-lamp-dark-gray-70216544/", parts: { shade: m("metal", "#4a4b4d"), stand: m("metal", "#4a4b4d") } }),
  ikea({ id: "ikea-fado", base: "fado", name: "FADO table lamp", category: "IKEA", icon: "💡", size: [10, 10, 9], price: 29.99, colour: "White", url: "https://www.ikea.com/us/en/p/fado-table-lamp-white-70096377/", parts: { shade: m("glass", "#fff4de"), base: m("lacquer", "#f3f1ec") } }),
  ikea({ id: "ikea-lohals", base: "rug", name: "LOHALS rug, flatwoven", category: "IKEA", icon: "🟫", size: [91, 63, 0.4], price: 129.99, colour: "Natural", url: "https://www.ikea.com/us/en/p/lohals-rug-flatwoven-natural-50277393/", parts: { field: m("fabric", "#cdb48c"), border: m("fabric", "#bfa47a") } }),
];
