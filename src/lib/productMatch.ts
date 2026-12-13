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

/**
 * With no type word to go on, the kind of furniture whose usual size is closest to these
 * measurements (in metres), so a 15" × 38.5" × 15" piece isn't shown as a 7-foot sofa.
 */
export function typeBySize(size: { w: number; d: number; h?: number }, defs: (id: string) => { w: number; d: number; h: number } | undefined): string | null {
  let best: string | null = null;
  let bestScore = Infinity;
  const [a, b] = [Math.max(size.w, size.d), Math.min(size.w, size.d)];
  for (const { id } of PLACEABLE_TYPES) {
    const d = defs(id);
    if (!d) continue;
    const [x, y] = [Math.max(d.w, d.d), Math.min(d.w, d.d)];
    const score = Math.abs(Math.log(a / x)) + Math.abs(Math.log(b / y)) + (size.h ? Math.abs(Math.log(size.h / d.h)) : 0);
    if (score < bestScore) [best, bestScore] = [id, score];
  }
  return best;
}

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
  const UNIT = `(cm|mm|in|"|inch|inches)`;
  const scale = (u: string) => (u === "cm" ? 0.01 : u === "mm" ? 0.001 : 0.0254);
  const unitIn = (s: string) => (/\bcm\b/i.test(s) ? "cm" : /\bmm\b/i.test(s) ? "mm" : "in");
  // Number then letter, as Amazon writes it: 38.5"D x 15"W x 15"H. Checked first, because a header
  // like "D x W x H 38.5"D…" would otherwise read the H of the header as "H 38.5".
  const after = (k: string) => t.match(new RegExp(`(${N})\\s*${UNIT}?\\s*${k}\\b`, "i"));
  // Letter then number: W 84 x D 35 x H 33.
  const before = (k: string) => t.match(new RegExp(`\\b${k}\\s*[:=]?\\s*(${N})\\s*${UNIT}?(?!\\s*${UNIT}?\\s*[LWDH]\\b)`, "i"));
  for (const read of [after, before]) {
    const lw = read("W");
    const ld = read("D") ?? read("L");
    const lh = read("H");
    if (lw && ld) {
      const k = scale(((lw[2] || ld[2] || lh?.[2] || unitIn(t)) as string).toLowerCase().replace(/^(inch|inches|")$/, "in"));
      const v = (m: RegExpMatchArray | null | undefined) => (m ? num(m[1]) * k : undefined);
      const [w, d] = [v(lw)!, v(ld)!];
      // "L" is the long side; with W it means length × width, so the longer one runs side to side.
      return read("D") ? { w, d, h: v(lh) } : { w: Math.max(w, d), d: Math.min(w, d), h: v(lh) };
    }
  }
  // A header naming the order, then bare numbers: "D x W x H 38.5 x 15 x 15 inches".
  const hdr = t.match(new RegExp(`\\b([LWDH])\\s*x\\s*([LWDH])(?:\\s*x\\s*([LWDH]))?\\b[^\\d]{0,30}?(${N})\\s*"?\\s*x\\s*(${N})\\s*"?(?:\\s*x\\s*(${N}))?\\s*${UNIT}?`, "i"));
  if (hdr) {
    const k = scale(((hdr[7] ?? unitIn(t)) as string).toLowerCase().replace(/^(inch|inches|")$/, "in"));
    const by: Record<string, number> = {};
    [hdr[1], hdr[2], hdr[3]].forEach((l, i) => l && hdr[4 + i] && (by[l.toUpperCase()] = num(hdr[4 + i]) * k));
    const a = by.W, b = by.D ?? by.L;
    if (a && b) return by.D ? { w: a, d: b, h: by.H } : { w: Math.max(a, b), d: Math.min(a, b), h: by.H };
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
