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
    { label: "IKEA", href: `https://www.ikea.com/us/en/search/?q=${q}` },
    { label: "Amazon", href: `https://www.amazon.com/s?k=${q}` },
    { label: "Wayfair", href: `https://www.wayfair.com/keyword.php?keyword=${q}` },
  ];
}
