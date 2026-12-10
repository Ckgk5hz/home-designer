import type { Item } from "./types";

/** Rough mid-range prices in US dollars, so the shopping list has a ballpark before real links are added. */
export const EST_PRICE: Record<string, number> = {
  sofa3: 899, sofa2: 649, lsofa: 1299, armchair: 349, coffee: 179, coffeeround: 149, side: 69, tvunit: 249,
  bookshelf: 129, pouf: 59, jhoola: 420, diwan: 380, gaddi: 160, mandir: 220, chowki: 45, fan: 140,
  bedqueen: 699, bedking: 899, bedsingle: 349, wardrobe: 549, dresser: 329, nightstand: 89, desk: 199,
  officechair: 179, dining4: 449, dining6: 749, chair: 79, crockery: 399, counter: 1800, fridge: 999,
  wallcab: 650, toilet: 280, vanity: 420, shower: 600, tub: 750, floorlamp: 89, tablelamp: 39, pendant: 69,
  lantern: 55, rug: 199, ruground: 149, plant: 45, mirror: 99, art: 59, shelf: 35, curtains: 49,
  poster: 25, decal: 20, photorug: 150, cutout: 0,
  // Typical Amazon and Temu prices for the trending pieces.
  cloudsofa: 1199, bouclechair: 229, canechair: 189, travertine: 399, fluted: 89, archmirror: 129, wavymirror: 69,
  mushroomlamp: 35, arclamp: 119, rattanpendant: 59,
  "scan-Sofa_01": 899, "scan-sofa_02": 749, "scan-sofa_03": 1099, "scan-mid_century_lounge_chair": 599,
  "scan-modern_arm_chair_01": 299, "scan-ArmChair_01": 349, "scan-GreenChair_01": 249, "scan-Ottoman_01": 159,
  "scan-coffee_table_round_01": 249, "scan-modern_coffee_table_01": 189, "scan-modern_coffee_table_02": 229,
  "scan-side_table_01": 79, "scan-side_table_tall_01": 59, "scan-wooden_display_shelves_01": 149,
  "scan-chinese_armchair": 329, "scan-brass_diya_lantern": 25, "scan-vintage_day_bed": 499,
  "scan-ClassicNightstand_01": 129, "scan-drawer_cabinet": 399, "scan-dining_chair_02": 89,
  "scan-painted_wooden_chair_02": 99, "scan-round_wooden_table_02": 199, "scan-bar_chair_round_01": 79,
  "scan-modern_ceiling_lamp_01": 89, "scan-potted_plant_01": 59, "scan-potted_plant_02": 39,
  "scan-brass_vase_01": 49, "scan-ornate_mirror_01": 119,
};

/** The price to show for an item, and whether it is only an estimate. */
export function itemPrice(it: Item): { value: number; estimate: boolean } {
  if (typeof it.price === "number" && it.price > 0) return { value: it.price, estimate: false };
  return { value: EST_PRICE[it.defId] ?? 0, estimate: true };
}

export function formatMoney(v: number) {
  return v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

/** Links to look for a similar piece in a few big stores. */
export function shopLinks(name: string) {
  const q = encodeURIComponent(name);
  return [
    { label: "Amazon", href: `https://www.amazon.com/s?k=${q}` },
    { label: "Temu", href: `https://www.temu.com/search_result.html?search_key=${q}` },
    { label: "Pinterest", href: `https://www.pinterest.com/search/pins/?q=${q}` },
    { label: "IKEA", href: `https://www.ikea.com/us/en/search/?q=${q}` },
    { label: "Wayfair", href: `https://www.wayfair.com/keyword.php?keyword=${q}` },
  ];
}
