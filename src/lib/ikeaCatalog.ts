import { IKEA_DATA } from "./ikeaData";

/**
 * The IKEA catalogue: every product and size from IKEA US category pages, with each colour's own
 * product page. Each is drawn with the closest 3D model, at the size IKEA lists.
 */

export interface IkeaVariant {
  colour: string;
  url: string;
  /** A colour to paint the 3D model, read from the colour's name. */
  hex: string;
}

export interface IkeaProduct {
  id: string;
  dept: string;
  name: string;
  /** The family name in capitals, like KIVIK. */
  family: string;
  kind: string;
  /** The 3D model it's drawn with. */
  base: string;
  /** A picture to show for it. */
  thumb: string;
  price: number;
  /** Width, depth, height in metres. */
  size: [number, number, number];
  /** Which of width, depth and height IKEA's listing gives; the rest are typical for this kind. */
  exact: [boolean, boolean, boolean];
  /** The listing's size text, in inches. */
  sizeText: string;
  variants: IkeaVariant[];
  mount: "floor" | "wall";
  againstWall: boolean;
}

export const IKEA_DEPTS = [
  "Sofas",
  "Armchairs",
  "Coffee & side tables",
  "TV & media",
  "Bookcases & shelves",
  "Beds",
  "Dressers",
  "Wardrobes",
  "Desks",
  "Desk chairs",
  "Dining",
  "Rugs",
  "Lighting",
  "Mirrors",
] as const;

type Kind = {
  base: string;
  thumb: string;
  /** Typical size in metres, used where the listing doesn't say. */
  size: [number, number, number];
  /** How to read a listing with two numbers: width × height, or width × depth. */
  two: "wh" | "wd";
  /** A listing with one number: a round thing's diameter, or a lamp's height. */
  one?: "round" | "height";
  mount?: "wall";
  againstWall?: boolean;
};

const KINDS: Record<string, Kind> = {
  sofa: { base: "sofa3", thumb: "ikea-kivik-beige", size: [2.28, 0.95, 0.83], two: "wd", againstWall: true },
  sleeper: { base: "sofa3", thumb: "ikea-kivik-beige", size: [2.1, 0.92, 0.85], two: "wd", againstWall: true },
  loveseat: { base: "sofa2", thumb: "sofa2", size: [1.7, 0.92, 0.83], two: "wd", againstWall: true },
  chaise: { base: "lsofa", thumb: "lsofa", size: [2.8, 1.63, 0.83], two: "wd", againstWall: true },
  sectional: { base: "lsofa", thumb: "ikea-friheten", size: [2.9, 1.65, 0.83], two: "wd", againstWall: true },
  wing: { base: "wingchair", thumb: "ikea-strandmon", size: [0.82, 0.96, 1.01], two: "wd" },
  poang: { base: "poang", thumb: "ikea-poang", size: [0.68, 0.82, 1.0], two: "wd" },
  armchair: { base: "armchair", thumb: "ikea-ekenaset", size: [0.8, 0.85, 0.8], two: "wd" },
  swivel: { base: "armchair", thumb: "armchair", size: [0.8, 0.8, 0.8], two: "wd" },
  coffee: { base: "lack", thumb: "ikea-lack-coffee", size: [1.1, 0.6, 0.45], two: "wd" },
  coffeeround: { base: "coffeeround", thumb: "coffeeround", size: [0.8, 0.8, 0.45], two: "wd", one: "round" },
  side: { base: "side", thumb: "side", size: [0.55, 0.55, 0.45], two: "wd" },
  tv: { base: "tvunit", thumb: "ikea-hemnes-tv", size: [1.5, 0.4, 0.5], two: "wh", againstWall: true },
  bookcase: { base: "bookshelf", thumb: "ikea-billy", size: [0.8, 0.3, 2.0], two: "wh", againstWall: true },
  kallax: { base: "kallax", thumb: "ikea-kallax", size: [0.77, 0.39, 1.47], two: "wh", againstWall: true },
  cabinet: { base: "crockery", thumb: "crockery", size: [0.8, 0.4, 1.0], two: "wh", againstWall: true },
  bed: { base: "bedqueen", thumb: "bedqueen", size: [1.65, 2.1, 1.0], two: "wd", againstWall: true },
  bedtwin: { base: "bedsingle", thumb: "bedsingle", size: [1.0, 2.0, 0.6], two: "wd", againstWall: true },
  daybed: { base: "bedsingle", thumb: "bedsingle", size: [2.0, 0.9, 0.8], two: "wd", againstWall: true },
  nightstand: { base: "nightstand", thumb: "ikea-hemnes-nightstand", size: [0.46, 0.35, 0.6], two: "wh", againstWall: true },
  dresser: { base: "dresser", thumb: "dresser", size: [0.8, 0.48, 0.8], two: "wh", againstWall: true },
  drawers: { base: "nightstand", thumb: "nightstand", size: [0.36, 0.58, 0.7], two: "wh", againstWall: true },
  wardrobe: { base: "wardrobe", thumb: "ikea-pax", size: [1.0, 0.58, 2.0], two: "wh", againstWall: true },
  desk: { base: "desk", thumb: "desk", size: [1.4, 0.6, 0.74], two: "wd", againstWall: true },
  deskchair: { base: "officechair", thumb: "ikea-markus", size: [0.65, 0.65, 1.1], two: "wd" },
  table: { base: "dining4", thumb: "dining4", size: [1.4, 0.8, 0.74], two: "wd" },
  roundtable: { base: "roundtable4", thumb: "ikea-lisabo-table", size: [1.05, 1.05, 0.74], two: "wd", one: "round" },
  chair: { base: "chair", thumb: "ikea-lisabo-chair", size: [0.46, 0.51, 0.8], two: "wd" },
  rug: { base: "rug", thumb: "ikea-lohals", size: [2.0, 1.4, 0.01], two: "wd" },
  floorlamp: { base: "floorlamp", thumb: "floorlamp", size: [0.4, 0.4, 1.6], two: "wd", one: "height" },
  arclamp: { base: "arclamp", thumb: "arclamp", size: [0.4, 1.4, 1.9], two: "wd" },
  floormirror: { base: "archmirror", thumb: "archmirror", size: [0.7, 0.04, 1.7], two: "wh", againstWall: true },
  wallmirror: { base: "mirror", thumb: "mirror", size: [0.7, 0.04, 0.7], two: "wh", one: "round", mount: "wall" },
};

/** Models made for one IKEA design, used when the family matches. */
const FAMILY_MODEL: Record<string, { base: string; thumb: string }> = {
  MALM: { base: "malmbed", thumb: "ikea-malm-bed" },
  MICKE: { base: "micke", thumb: "ikea-micke" },
  HEKTAR: { base: "hektar", thumb: "ikea-hektar" },
  "HEMNES 8": { base: "dresser8", thumb: "ikea-hemnes-dresser" },
};

const IN = 0.0254;

/** Reads "55 1/8", "29 1/2", "7'10" or "5'" as inches. */
function toInches(s: string): number | null {
  const t = s.trim();
  const ft = t.match(/^(\d+)'(?:\s*(\d+(?:\.\d+)?))?$/);
  if (ft) return +ft[1] * 12 + (ft[2] ? +ft[2] : 0);
  const m = t.match(/^(\d+(?:\.\d+)?)(?:\s+(\d+)\/(\d+))?$/);
  if (!m) return null;
  return +m[1] + (m[2] ? +m[2] / +m[3] : 0);
}

const round3 = (v: number) => Math.round(v * 1000) / 1000;

function readSize(text: string, k: Kind): { size: [number, number, number]; exact: [boolean, boolean, boolean] } {
  const size: [number, number, number] = [...k.size];
  const exact: [boolean, boolean, boolean] = [false, false, false];
  const nums = text
    .split("x")
    .map(toInches)
    .filter((n): n is number => n != null)
    .map((n) => round3(n * IN));
  if (nums.length >= 3) {
    size[0] = nums[0];
    size[1] = nums[1];
    size[2] = nums[2];
    exact[0] = exact[1] = exact[2] = true;
  } else if (nums.length === 2) {
    if (k.two === "wh") {
      size[0] = nums[0];
      size[2] = nums[1];
      exact[0] = exact[2] = true;
    } else {
      // Tables and rugs list length first; beds list width then length.
      size[0] = nums[0];
      size[1] = nums[1];
      exact[0] = exact[1] = true;
    }
  } else if (nums.length === 1) {
    if (k.one === "height") {
      size[2] = nums[0];
      exact[2] = true;
    } else if (k.one === "round" && k.mount === "wall") {
      size[0] = size[2] = nums[0];
      exact[0] = exact[2] = true;
    } else {
      size[0] = size[1] = nums[0];
      exact[0] = exact[1] = true;
    }
  }
  return { size, exact };
}

/** A paint colour for a colour name like "Tibbleby beige/gray" or "black-brown". */
export function colourHex(name: string): string {
  const n = name.toLowerCase();
  const table: [RegExp, string][] = [
    [/high gloss white|off-white|blekinge white|axvall/, "#efeae0"],
    [/white stain/, "#e8e2d6"],
    [/black-brown/, "#3a2f2a"],
    [/walnut/, "#6b4a33"],
    [/dark-brown|dark brown/, "#4a3426"],
    [/black oak|black ash|anthracite/, "#2f2f2f"],
    [/acacia/, "#8a5a3a"],
    [/bamboo|rattan/, "#c9a46a"],
    [/birch|aspen|beech|natural|pine|ash veneer|oak/, "#c9a679"],
    [/gray-turquoise|turquoise/, "#4f8a8b"],
    [/dark green|tallmyra dark green|dark yellow-green/, "#2f4a3a"],
    [/gray-green|light green|pale green|sage/, "#9fae94"],
    [/bright green-yellow|yellow-green/, "#b5b84a"],
    [/green/, "#4e7a55"],
    [/dark blue|gray-blue|black-blue/, "#2f3f5c"],
    [/light blue/, "#a9c3d6"],
    [/blue/, "#3f6aa0"],
    [/red-brown|brown-red|dark red/, "#7a3a2c"],
    [/brown-orange|orange/, "#c4703a"],
    [/red/, "#b03a2e"],
    [/pink/, "#d9a5a0"],
    [/dark yellow|yellow/, "#d9b54a"],
    [/golden brown|brown-beige|light brown|brown/, "#8a6a4a"],
    [/dark gray|medium gray|gray-beige|gray/, "#7d7b78"],
    [/light gray/, "#b8b6b2"],
    [/black/, "#232323"],
    [/light beige|beige|kilanda|cream/, "#d8ccb6"],
    [/white|clear|opal|chrome|nickel/, "#f1eee8"],
    [/brass|gold/, "#b8913a"],
    [/multicolor|pattern|ornament|check/, "#b98d6a"],
  ];
  // Match whole words, so cover names like "Gunnared" or "Tonerud" don't read as red.
  for (const [re, hex] of table) if (new RegExp(`(?<![a-z])(?:${re.source})(?![a-z])`).test(n)) return hex;
  return "#b9b2a6";
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function parse(): IkeaProduct[] {
  const out: IkeaProduct[] = [];
  const seen = new Set<string>();
  for (const line of IKEA_DATA.split("\n")) {
    const parts = line.split("|");
    if (parts.length < 6) continue;
    const [dept, name, kindKey, price, sizeText, variantText] = parts.map((p) => p.trim());
    const k = KINDS[kindKey];
    if (!k) continue;
    const family = name.split(/ (?=[A-Z][a-z])/)[0];
    const fam = Object.entries(FAMILY_MODEL).find(([f]) => name.startsWith(f))?.[1];
    const { size, exact } = readSize(sizeText, k);
    if (kindKey === "rug") {
      // Rugs lie with their long side across the room, and their thickness doesn't matter.
      if (size[1] > size[0]) [size[0], size[1]] = [size[1], size[0]];
      exact[2] = true;
    }
    let id = `ikeacat-${slugify(name)}`;
    while (seen.has(id)) id += "-2";
    seen.add(id);
    const variants = variantText
      .split(";")
      .map((v) => v.split("="))
      .filter((v) => v.length === 2 && v[1])
      .map(([colour, slug]) => ({ colour: colour.trim(), url: `https://www.ikea.com/us/en/p/${slug.trim()}/`, hex: colourHex(colour) }));
    if (!variants.length) continue;
    out.push({
      id,
      dept,
      name,
      family,
      kind: kindKey,
      base: fam?.base ?? k.base,
      thumb: fam?.thumb ?? k.thumb,
      price: parseFloat(price) || 0,
      size,
      exact,
      sizeText: sizeText ? `${sizeText.replace(/'/g, "′")}${/'/.test(sizeText) ? "" : "″"}` : "",
      variants,
      mount: k.mount ?? "floor",
      againstWall: !!k.againstWall,
    });
  }
  return out;
}

export const IKEA_PRODUCTS: IkeaProduct[] = parse();

export const ikeaById = (id: string) => IKEA_PRODUCTS.find((p) => p.id === id);

/** The IKEA product a piece of text most likely names, such as a pasted link's title. */
export function matchIkea(text: string): IkeaProduct | null {
  const t = text.toUpperCase();
  const families = [...new Set(IKEA_PRODUCTS.map((p) => p.family))].filter((f) => f.length > 2).sort((a, b) => b.length - a.length);
  const fam = families.find((f) => new RegExp(`(^|[^A-ZÅÄÖ])${f.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}([^A-ZÅÄÖ]|$)`).test(t));
  if (!fam) return null;
  const candidates = IKEA_PRODUCTS.filter((p) => p.family === fam);
  const lower = text.toLowerCase();
  // Prefer the product whose kind words appear in the text, then the first one IKEA lists.
  const score = (p: IkeaProduct) =>
    p.name
      .toLowerCase()
      .split(/[ ,/]+/)
      .filter((w) => w.length > 3 && lower.includes(w)).length;
  return [...candidates].sort((a, b) => score(b) - score(a))[0] ?? null;
}
