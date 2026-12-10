/**
 * Turns a product from any shop (a title, a description, a photo) into a 3D piece: which model
 * it is, how big it is and what colour. Works on IKEA, Amazon, Wayfair, Temu, Pinterest and
 * anything else with a readable title.
 */

/** Most specific phrases first, so "coffee table" wins over "table". */
const TYPES: [RegExp, string, string][] = [
  [/\b(sectional|l[- ]?shaped|corner sofa|chaise sofa)\b/i, "lsofa", "Sectional sofa"],
  [/\b(loveseat|2[- ]?seat(er)?|two[- ]seat)/i, "sofa2", "2-seater sofa"],
  [/\b(sofa|couch|settee)\b/i, "sofa3", "Sofa"],
  [/\b(wing ?chair|wingback)\b/i, "wingchair", "Wing chair"],
  [/\b(office chair|desk chair|gaming chair|task chair)\b/i, "officechair", "Desk chair"],
  [/\b(armchair|accent chair|lounge chair|club chair|barrel chair)\b/i, "armchair", "Armchair"],
  [/\b(bar stool|counter stool)\b/i, "chair", "Stool"],
  [/\b(dining chair|side chair|kitchen chair|chair)\b/i, "chair", "Chair"],
  [/\b(ottoman|pouf|pouffe|footstool)\b/i, "pouf", "Pouf"],
  [/\b(swing|jhoola|jhula)\b/i, "jhoola", "Swing"],
  [/\b(round coffee table)\b/i, "coffeeround", "Round coffee table"],
  [/\b(coffee table|cocktail table)\b/i, "coffee", "Coffee table"],
  [/\b(side table|end table|accent table)\b/i, "side", "Side table"],
  [/\b(nightstand|night stand|bedside)\b/i, "nightstand", "Nightstand"],
  [/\b(round (dining|kitchen) table|round table)\b/i, "roundtable4", "Round table"],
  [/\b(dining table|kitchen table|dining set)\b/i, "dining4", "Dining table"],
  [/\b(desk|writing table|workstation)\b/i, "desk", "Desk"],
  [/\b(king)\b.*\b(bed|bed frame|platform)\b|\bbed\b.*\bking\b/i, "bedking", "King bed"],
  [/\b(twin|single)\b.*\b(bed|bed frame)\b|\bbed\b.*\b(twin|single)\b/i, "bedsingle", "Single bed"],
  [/\b(bed frame|platform bed|bed|daybed|headboard)\b/i, "bedqueen", "Bed"],
  [/\b(wardrobe|armoire|closet)\b/i, "wardrobe", "Wardrobe"],
  [/\b(dresser|chest of drawers|drawer chest)\b/i, "dresser", "Dresser"],
  [/\b(tv stand|tv unit|media console|entertainment center|tv bench)\b/i, "tvunit", "TV unit"],
  [/\b(cube (shelf|storage|organizer)|cubby)\b/i, "kallax", "Cube shelf"],
  [/\b(bookcase|bookshelf|book shelf|shelving unit|etagere)\b/i, "bookshelf", "Bookcase"],
  [/\b(sideboard|buffet|credenza|crockery)\b/i, "crockery", "Sideboard"],
  [/\b(arc lamp|arc floor lamp|arched floor lamp)\b/i, "arclamp", "Arc lamp"],
  [/\b(floor lamp|standing lamp)\b/i, "floorlamp", "Floor lamp"],
  [/\b(mushroom lamp)\b/i, "mushroomlamp", "Mushroom lamp"],
  [/\b(table lamp|desk lamp|bedside lamp)\b/i, "tablelamp", "Table lamp"],
  [/\b(pendant|chandelier|ceiling light|hanging light)\b/i, "pendant", "Pendant light"],
  [/\b(round rug|circle rug)\b/i, "ruground", "Round rug"],
  [/\b(rug|carpet|dhurrie)\b/i, "rug", "Rug"],
  [/\b(arched (floor )?mirror|floor mirror|full length mirror)\b/i, "archmirror", "Floor mirror"],
  [/\b(mirror)\b/i, "mirror", "Mirror"],
  [/\b(curtain|drape)\b/i, "curtains", "Curtains"],
  [/\b(plant|planter|ficus|monstera|palm)\b/i, "plant", "Plant"],
  [/\b(wall shelf|floating shelf)\b/i, "shelf", "Wall shelf"],
  [/\b(table)\b/i, "dining4", "Table"],
  [/\b(lamp)\b/i, "tablelamp", "Lamp"],
];

export const PLACEABLE_TYPES = [...new Map(TYPES.map(([, id, label]) => [id, label])).entries()].map(([id, label]) => ({ id, label }));

export function guessType(text: string): { id: string; label: string } | null {
  for (const [re, id, label] of TYPES) if (re.test(text)) return { id, label };
  return null;
}

const FRAC: Record<string, number> = { "1/8": 0.125, "1/4": 0.25, "3/8": 0.375, "1/2": 0.5, "5/8": 0.625, "3/4": 0.75, "7/8": 0.875, "1/3": 1 / 3, "2/3": 2 / 3 };
/** "89 3/4", "89¾", "89.75" or "893/4" (how IKEA US titles run them together) → 89.75 */
function num(s: string) {
  s = s.trim().replace(/¼/g, " 1/4").replace(/½/g, " 1/2").replace(/¾/g, " 3/4").replace(/⅛/g, " 1/8").replace(/⅜/g, " 3/8").replace(/⅝/g, " 5/8").replace(/⅞/g, " 7/8");
  const spaced = s.match(/^(\d+(?:\.\d+)?)\s+(\d\/\d)$/);
  if (spaced) return parseFloat(spaced[1]) + (FRAC[spaced[2]] ?? 0);
  const joined = s.match(/^(\d+)(\d\/\d)$/);
  if (joined) return parseFloat(joined[1]) + (FRAC[joined[2]] ?? 0);
  return parseFloat(s);
}

const N = String.raw`(?:\d+\s+\d\/\d|\d+\d\/\d(?!\d)|\d+(?:\.\d+)?[¼½¾⅛⅜⅝⅞]?)`;

/**
 * Finds the product's size in a title or description, in metres. Understands
 * `89 3/4x37 3/8x32 5/8"`, `84"W x 35"D x 33"H`, `W 84 x D 35 x H 33 in`, `200 x 90 x 75 cm`
 * and `7'10" x 5'3"` rugs. Returns null when it can't tell.
 */
export function parseSize(text: string): { w: number; d: number; h?: number } | null {
  const t = text.replace(/[×✕]/g, "x").replace(/”|''/g, '"').replace(/’/g, "'");
  // Feet and inches, mostly rugs: 5'3"x7'7"
  const ft = t.match(/(\d+)'\s*(\d+)?"?\s*x\s*(\d+)'\s*(\d+)?"?/);
  if (ft) {
    const a = (+ft[1] * 12 + +(ft[2] ?? 0)) * 0.0254;
    const b = (+ft[3] * 12 + +(ft[4] ?? 0)) * 0.0254;
    return { w: Math.max(a, b), d: Math.min(a, b) };
  }
  // Labelled: W 84 x D 35 x H 33, or 84"W x 35"D x 33"H
  const lab = (k: string) => t.match(new RegExp(`(?:\\b${k}\\s*[:=]?\\s*(${N})\\s*(cm|mm|in|"|inch|inches)?)|(?:(${N})\\s*(cm|mm|in|"|inch|inches)?\\s*${k}\\b)`, "i"));
  const lw = lab("W");
  const ld = lab("D") ?? lab("L");
  const lh = lab("H");
  const unitOf = (m: RegExpMatchArray | null) => (m?.[2] ?? m?.[4] ?? "").toLowerCase();
  if (lw && ld) {
    const u = unitOf(lw) || unitOf(ld) || unitOf(lh) || (/\bcm\b/i.test(t) ? "cm" : "in");
    const k = u === "cm" ? 0.01 : u === "mm" ? 0.001 : 0.0254;
    const v = (m: RegExpMatchArray | null) => (m ? num(m[1] ?? m[3]) * k : undefined);
    return { w: v(lw)!, d: v(ld)!, h: v(lh) };
  }
  // Plain: 89 3/4x37 3/8x32 5/8" or 200 x 90 x 75 cm
  const plain = t.match(new RegExp(`(${N})\\s*"?\\s*x\\s*(${N})\\s*"?(?:\\s*x\\s*(${N}))?\\s*(cm|mm|in(?:ch(?:es)?)?|"|')?`, "i"));
  if (plain) {
    const u = (plain[4] ?? (/\bcm\b/i.test(t) ? "cm" : '"')).toLowerCase();
    const k = u === "cm" ? 0.01 : u === "mm" ? 0.001 : 0.0254;
    const a = num(plain[1]) * k;
    const b = num(plain[2]) * k;
    const c = plain[3] ? num(plain[3]) * k : undefined;
    if (!(a > 0.05 && b > 0.05)) return null;
    return { w: a, d: b, h: c };
  }
  return null;
}

/** The main colour of a product photo, skipping its white or transparent background. */
export async function dominantColour(blob: Blob): Promise<string | null> {
  const bmp = await createImageBitmap(blob);
  const S = 48;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, S, S);
  const { data } = ctx.getImageData(0, 0, S, S);
  // Bucket colours coarsely and take the biggest bucket that isn't background.
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 128) continue;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (min > 232) continue; // studio white
    // Weight the middle of the photo, where the product usually is.
    const px = (i / 4) % S;
    const py = Math.floor(i / 4 / S);
    const wgt = 1 + (1 - Math.hypot(px - S / 2, py - S / 2) / (S / 2)) * 2;
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n += wgt;
    e.r += r * wgt;
    e.g += g * wgt;
    e.b += b * wgt;
    buckets.set(key, e);
    void max;
  }
  let best: { n: number; r: number; g: number; b: number } | null = null;
  for (const e of buckets.values()) if (!best || e.n > best.n) best = e;
  if (!best) return null;
  const hex = (v: number) => Math.round(v / best!.n).toString(16).padStart(2, "0");
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`;
}
