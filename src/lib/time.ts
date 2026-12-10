/**
 * Time-of-day helpers with no three.js dependency, so the editor shell can use them without
 * pulling the 3D engine into the first page load.
 */

export function formatHour(h: number) {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  const ampm = hh >= 12 ? "PM" : "AM";
  const h12 = ((hh + 11) % 12) + 1;
  return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
}

export const LAMP_IDS = ["floorlamp", "tablelamp", "pendant", "lantern", "mushroomlamp", "arclamp", "rattanpendant", "scan-modern_ceiling_lamp_01", "scan-brass_diya_lantern", "ikea-hektar", "ikea-fado"];

/** Matches daylight(hour).night: the sun is low enough that lamps come on. */
export function isNight(hour: number) {
  const elev = Math.sin(((hour - 6) / 12.5) * Math.PI);
  const day = Math.min(1, Math.max(0, (elev + 0.08) / 0.35));
  return day < 0.35;
}
