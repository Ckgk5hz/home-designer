"use client";

import * as THREE from "three";
import { floorTexture } from "./textures";
import type { PartMaterial } from "./types";

/**
 * Shared PBR materials for furniture. Every part with the same look reuses one material, so
 * the GPU compiles each shader once and switches state far less often.
 */

const SIZE = 128;

function canvas(size = SIZE) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}

/** Turns a greyscale height field into a tangent-space normal map. */
function normalFromHeight(h: Float32Array, size: number, strength: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const n = new THREE.Vector3(-dx, -dy, 1).normalize();
      const i = (y * size + x) * 4;
      img.data[i] = (n.x * 0.5 + 0.5) * 255;
      img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Seeded random, so textures look the same on every visit. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

let weave: THREE.Texture | null = null;
/** Plain-weave fabric: threads passing over and under each other. */
export function weaveNormal() {
  if (weave) return weave;
  const size = SIZE;
  const h = new Float32Array(size * size);
  const cell = 8;
  const r = rng(7);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const cx = Math.floor(x / cell);
      const cy = Math.floor(y / cell);
      const u = (x % cell) / cell;
      const v = (y % cell) / cell;
      const warpUp = (cx + cy) % 2 === 0;
      const thread = warpUp ? Math.sin(u * Math.PI) : Math.sin(v * Math.PI);
      h[y * size + x] = thread * 0.8 + r() * 0.2;
    }
  weave = normalFromHeight(h, size, 2.5);
  weave.repeat.set(5, 5);
  return weave;
}

let grain: THREE.Texture | null = null;
/** Leather: soft pebbled cells. */
export function leatherNormal() {
  if (grain) return grain;
  const size = SIZE;
  const r = rng(11);
  const pts = Array.from({ length: 90 }, () => [r() * size, r() * size]);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let d1 = 1e9;
      let d2 = 1e9;
      for (const [px, py] of pts) {
        const dx = Math.min(Math.abs(x - px), size - Math.abs(x - px));
        const dy = Math.min(Math.abs(y - py), size - Math.abs(y - py));
        const d = dx * dx + dy * dy;
        if (d < d1) [d2, d1] = [d1, d];
        else if (d < d2) d2 = d;
      }
      h[y * size + x] = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / 6);
    }
  grain = normalFromHeight(h, size, 1.6);
  grain.repeat.set(3, 3);
  return grain;
}

let loops: THREE.Texture | null = null;
/** Bouclé: a dense pile of small, random yarn loops. */
export function boucleNormal() {
  if (loops) return loops;
  const size = SIZE;
  const h = new Float32Array(size * size);
  const r = rng(23);
  for (let k = 0; k < 900; k++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = 1.5 + r() * 2.5;
    const amp = 0.5 + r() * 0.5;
    for (let dy = -5; dy <= 5; dy++)
      for (let dx = -5; dx <= 5; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        // A ring: high on the loop, lower in its middle.
        const v = amp * Math.exp(-((d - rad) * (d - rad)) / 1.2);
        const x = (Math.floor(cx) + dx + size) % size;
        const y = (Math.floor(cy) + dy + size) % size;
        h[y * size + x] = Math.max(h[y * size + x], v);
      }
  }
  loops = normalFromHeight(h, size, 2.2);
  loops.repeat.set(9, 9);
  return loops;
}

function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex);
  if (amt < 0) c.lerp(new THREE.Color("#000000"), -amt);
  else if (amt > 0) c.lerp(new THREE.Color("#ffffff"), amt);
  return c;
}

/** Smooth value noise, for wood grain. */
function noise2(seed: number) {
  const r = rng(seed);
  const N = 256;
  const t = Array.from({ length: N * N }, () => r());
  const at = (x: number, y: number) => t[((y % N) + N) % N * N + (((x % N) + N) % N)];
  return (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
    return a + (b - a) * sy;
  };
}

/**
 * Long-grain timber for furniture: growth rings bent by slow noise, fine fibres and a few
 * darker streaks, running along the texture's width.
 */
function woodGrain(hex: string) {
  const W = 512;
  const H = 256;
  const c = canvas(W);
  c.height = H;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(W, H);
  const n = noise2(5);
  const base = new THREE.Color(hex);
  const dark = base.clone().lerp(new THREE.Color("#000000"), 0.32);
  const light = base.clone().lerp(new THREE.Color("#ffffff"), 0.1);
  const out = new THREE.Color();
  const srgb = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const warp = n(x / 160, y / 60) * 9 + n(x / 40, y / 20) * 1.5;
      const ring = 0.5 + 0.5 * Math.sin((y + warp) * 0.22);
      const late = Math.pow(ring, 8);
      const fibre = n(x / 2.5, y * 1.6) * 0.5;
      const streak = Math.max(0, n(x / 260, y / 5) - 0.6) * 0.8;
      const t = Math.min(1, late * 0.4 + fibre * 0.3 + streak);
      out.copy(light).lerp(dark, t).getRGB(srgb, THREE.SRGBColorSpace);
      const i = (y * W + x) * 4;
      img.data[i] = srgb.r * 255;
      img.data[i + 1] = srgb.g * 255;
      img.data[i + 2] = srgb.b * 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

const texCache = new Map<string, THREE.CanvasTexture>();
function patternTexture(p: PartMaterial): THREE.Texture | null {
  let key: string;
  let make: () => HTMLCanvasElement;
  if (p.kind === "wood") {
    key = `wood:${p.color}`;
    make = () => woodGrain(p.color);
  } else if (p.kind === "marble") {
    key = `marble:${p.color}`;
    make = () => floorTexture({ material: "marble", color: p.color, color2: p.color, grout: p.color, size: 0.8, layout: "grid" }).canvas;
  } else if (p.kind === "cane") {
    key = `cane:${p.color}`;
    const c2 = `#${shade(p.color, -0.18).getHexString()}`;
    const g = `#${shade(p.color, -0.35).getHexString()}`;
    make = () => floorTexture({ material: "tile", color: p.color, color2: c2, grout: g, size: 0.05, layout: "checker" }).canvas;
  } else return null;
  let t = texCache.get(key);
  if (!t) {
    t = new THREE.CanvasTexture(make());
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    texCache.set(key, t);
  }
  return t;
}

const matCache = new Map<string, THREE.Material>();

/**
 * The material for one part. `tint` lightens (+) or darkens (-) it, `glow` makes lamp shades and
 * diyas give off light, and `print` is a picture repeated across the fabric.
 */
export function partMaterial(p: PartMaterial, tint = 0, glow = false, print: THREE.Texture | null = null, double = false): THREE.Material {
  const key = `${p.kind}|${p.color}|${tint}|${glow ? 1 : 0}|${print ? `${print.uuid}:${p.imageScale ?? 0.5}` : ""}|${double ? 2 : 1}`;
  const hit = matCache.get(key);
  if (hit) return hit;
  const color = shade(p.color, tint);
  let m: THREE.Material;

  if (print) {
    const t = print.clone();
    const k = 1 / (p.imageScale ?? 0.5);
    t.repeat.set(k, k);
    t.needsUpdate = true;
    m = new THREE.MeshPhysicalMaterial({
      map: t,
      color: shade("#ffffff", tint),
      roughness: p.kind === "leather" ? 0.5 : 0.9,
      sheen: p.kind === "velvet" ? 1 : 0.4,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color("#ffffff"),
      normalMap: weaveNormal(),
      normalScale: new THREE.Vector2(0.25, 0.25),
    });
  } else
    switch (p.kind) {
      case "fabric":
        m = new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.95,
          sheen: 0.5,
          sheenRoughness: 0.8,
          sheenColor: shade(p.color, 0.4),
          normalMap: weaveNormal(),
          normalScale: new THREE.Vector2(0.35, 0.35),
          emissive: glow ? new THREE.Color("#ffc46b") : new THREE.Color(0),
          emissiveIntensity: glow ? 2.2 : 0,
        });
        break;
      case "velvet":
        m = new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.85,
          sheen: 1,
          sheenRoughness: 0.32,
          sheenColor: shade(p.color, 0.45),
          normalMap: weaveNormal(),
          normalScale: new THREE.Vector2(0.12, 0.12),
        });
        break;
      case "boucle":
        m = new THREE.MeshPhysicalMaterial({
          color,
          roughness: 1,
          sheen: 0.8,
          sheenRoughness: 0.9,
          sheenColor: shade(p.color, 0.3),
          normalMap: boucleNormal(),
          normalScale: new THREE.Vector2(1.1, 1.1),
        });
        break;
      case "leather":
        m = new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.48,
          clearcoat: 0.3,
          clearcoatRoughness: 0.45,
          normalMap: leatherNormal(),
          normalScale: new THREE.Vector2(0.4, 0.4),
        });
        break;
      case "wood": {
        const map = patternTexture(p);
        m = new THREE.MeshPhysicalMaterial({
          map,
          color: tint ? shade("#ffffff", tint) : new THREE.Color("#ffffff"),
          roughness: 0.55,
          bumpMap: map,
          bumpScale: 1.2,
          clearcoat: 0.25,
          clearcoatRoughness: 0.35,
        });
        break;
      }
      case "marble":
        m = new THREE.MeshPhysicalMaterial({ map: patternTexture(p), roughness: 0.12, clearcoat: 0.8, clearcoatRoughness: 0.05 });
        break;
      case "cane": {
        const map = patternTexture(p);
        m = new THREE.MeshStandardMaterial({ map, roughness: 0.75, bumpMap: map, bumpScale: 2 });
        break;
      }
      case "metal":
        m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.3 });
        break;
      case "brass":
        m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.22 });
        break;
      case "glass":
        m = new THREE.MeshPhysicalMaterial({
          color,
          transparent: true,
          opacity: glow ? 0.92 : 0.22,
          roughness: 0.04,
          metalness: 0,
          ior: 1.5,
          specularIntensity: 1,
          depthWrite: glow,
          emissive: glow ? color : new THREE.Color(0),
          emissiveIntensity: glow ? 3 : 0,
        });
        break;
      case "lacquer":
        m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
        break;
      case "ceramic":
        m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04 });
        break;
      case "plant":
        m = new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide });
        break;
      default:
        m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
    }
  if (double) m.side = THREE.DoubleSide;
  matCache.set(key, m);
  return m;
}
