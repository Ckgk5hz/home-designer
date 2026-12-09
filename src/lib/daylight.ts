import * as THREE from "three";

/** Sky colour keyframes through the day. */
const SKY: [number, string][] = [
  [5, "#141a33"],
  [6, "#4b4a74"],
  [6.8, "#f0a070"],
  [8.5, "#cfe0ee"],
  [12, "#bcd8f0"],
  [16, "#cfe0ee"],
  [17.4, "#f5c27e"],
  [18.4, "#e07a55"],
  [19.2, "#3a3560"],
  [20.5, "#151a35"],
  [23.5, "#0b0f22"],
];

function lerpKeys(keys: [number, string][], h: number) {
  if (h <= keys[0][0]) return new THREE.Color(keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    if (h <= keys[i][0]) {
      const [h0, c0] = keys[i - 1];
      const [h1, c1] = keys[i];
      return new THREE.Color(c0).lerp(new THREE.Color(c1), (h - h0) / (h1 - h0));
    }
  }
  return new THREE.Color(keys[keys.length - 1][1]);
}

export interface Daylight {
  sky: THREE.Color;
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  sunIntensity: number;
  ambient: number;
  ground: THREE.Color;
  /** 0 at night, 1 in full day. */
  day: number;
  night: boolean;
}

/**
 * Sun path for a simple day: rises in the east at 6:00, highest at noon, sets in the west at 18:30.
 * x points east, z points south (down the plan), so the sun sits a little to the south.
 */
export function daylight(hour: number): Daylight {
  const t = ((hour - 6) / 12.5) * Math.PI;
  const elev = Math.sin(t);
  const up = Math.max(0, elev);
  const sunDir = new THREE.Vector3(Math.cos(t), Math.max(elev, 0.05) * 1.1, 0.45).normalize();
  const low = 1 - Math.min(1, up / 0.45);
  const sunColor = new THREE.Color("#fff4e2").lerp(new THREE.Color("#ff8a3d"), low * 0.9);
  const day = Math.min(1, Math.max(0, (elev + 0.08) / 0.35));
  return {
    sky: lerpKeys(SKY, hour),
    sunDir,
    sunColor,
    sunIntensity: up > 0 ? 0.5 + 1.5 * Math.pow(up, 0.5) : 0,
    ambient: 0.12 + 0.8 * day,
    ground: new THREE.Color("#c9b9a3").multiplyScalar(0.25 + 0.75 * day),
    day,
    night: day < 0.35,
  };
}

export function formatHour(h: number) {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  const ampm = hh >= 12 ? "PM" : "AM";
  const h12 = ((hh + 11) % 12) + 1;
  return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
}

export const LAMP_IDS = ["floorlamp", "tablelamp", "pendant", "lantern"];
