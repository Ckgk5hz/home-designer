"use client";

import type { FloorFinish, WallFinish } from "./types";

/**
 * Procedural, seamlessly tiling textures for floors and walls, drawn on a canvas.
 * Each texture covers `unit` metres in both directions, so callers set UVs in
 * metres divided by `unit`. Results are cached by finish.
 */
export interface FinishTexture {
  canvas: HTMLCanvasElement;
  unit: number;
  dataUrl: () => string;
}

const PX = 512;
const cache = new Map<string, FinishTexture>();

function make(key: string, unit: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): FinishTexture {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PX;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, PX);
  let url: string | null = null;
  const tex: FinishTexture = { canvas, unit, dataUrl: () => (url ??= canvas.toDataURL("image/jpeg", 0.85)) };
  cache.set(key, tex);
  return tex;
}

/** Deterministic random numbers so textures look the same every load. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `rgb(${r},${g},${b})`;
}

/** Draws at (x, y) and at the wrapped copies so shapes crossing an edge tile seamlessly. */
function wrapped(s: number, x: number, y: number, r: number, fn: (x: number, y: number) => void) {
  for (const dx of [0, -s, s])
    for (const dy of [0, -s, s]) {
      const px = x + dx;
      const py = y + dy;
      if (px + r < 0 || py + r < 0 || px - r > s || py - r > s) continue;
      fn(px, py);
    }
}

// ---------- Floors ----------

export function floorTexture(f: FloorFinish): FinishTexture {
  const key = `floor:${JSON.stringify(f)}`;
  switch (f.material) {
    case "wood":
      return make(key, f.size * 5, (ctx, s) => drawWood(ctx, s, f.color, 5));
    case "tile": {
      const per = f.layout === "grid" ? 1 : 2;
      return make(key, f.size * per, (ctx, s) => drawTiles(ctx, s, f, per));
    }
    case "marble":
      return make(key, f.size * 2, (ctx, s) => drawMarble(ctx, s, f.color, f.grout));
    case "terrazzo":
      return make(key, 0.6, (ctx, s) => drawTerrazzo(ctx, s, f.color));
    case "concrete":
      return make(key, 1.5, (ctx, s) => drawNoise(ctx, s, f.color, 0.05, 7));
    case "carpet":
      return make(key, 0.5, (ctx, s) => drawNoise(ctx, s, f.color, 0.06, 11, 1));
  }
}

function drawWood(ctx: CanvasRenderingContext2D, s: number, color: string, rows: number) {
  const r = rng(42);
  const h = s / rows;
  for (let i = 0; i < rows; i++) {
    const y = i * h;
    const offset = r() * s;
    // Two planks per row, each a slightly different tone, wrapped horizontally.
    const cuts = [offset, offset + s * (0.45 + r() * 0.2)];
    for (let k = 0; k < 2; k++) {
      const x0 = cuts[k];
      const x1 = k === 0 ? cuts[1] : cuts[0] + s;
      const tone = shade(color, (r() - 0.5) * 0.12);
      for (const dx of [0, -s]) {
        ctx.fillStyle = tone;
        ctx.fillRect(x0 + dx, y, x1 - x0, h);
        // Grain
        ctx.strokeStyle = shade(color, -0.08);
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        for (let g = 0; g < 7; g++) {
          const gy = y + 3 + r() * (h - 6);
          ctx.beginPath();
          ctx.moveTo(x0 + dx, gy);
          ctx.bezierCurveTo(x0 + dx + (x1 - x0) * 0.3, gy + (r() - 0.5) * 6, x0 + dx + (x1 - x0) * 0.7, gy + (r() - 0.5) * 6, x1 + dx, gy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = shade(color, -0.25);
        ctx.fillRect(x0 + dx, y, 2, h);
      }
    }
    ctx.fillStyle = shade(color, -0.28);
    ctx.fillRect(0, y, s, 2);
  }
}

function drawTiles(ctx: CanvasRenderingContext2D, s: number, f: FloorFinish, per: number) {
  const t = s / per;
  const g = Math.max(2, Math.round(s * 0.004 * (per === 1 ? 1.5 : 1)));
  ctx.fillStyle = f.grout;
  ctx.fillRect(0, 0, s, s);
  const r = rng(7);
  for (let i = 0; i < per; i++)
    for (let j = 0; j < per; j++) {
      const base = f.layout === "checker" && (i + j) % 2 === 1 ? f.color2 : f.color;
      const xOff = f.layout === "offset" && j % 2 === 1 ? t / 2 : 0;
      for (const dx of [0, -s]) {
        const x = i * t + xOff + dx;
        const y = j * t;
        const grad = ctx.createLinearGradient(x, y, x + t, y + t);
        grad.addColorStop(0, shade(base, 0.03 + (r() - 0.5) * 0.02));
        grad.addColorStop(1, shade(base, -0.03));
        ctx.fillStyle = grad;
        ctx.fillRect(x + g / 2, y + g / 2, t - g, t - g);
      }
    }
}

function drawMarble(ctx: CanvasRenderingContext2D, s: number, color: string, grout: string) {
  drawNoise(ctx, s, color, 0.03, 3);
  const r = rng(99);
  const dark = isDark(color);
  ctx.lineCap = "round";
  for (let v = 0; v < 9; v++) {
    ctx.strokeStyle = dark ? "rgba(255,255,255,0.35)" : "rgba(90,90,100,0.28)";
    ctx.lineWidth = 0.6 + r() * 2.2;
    let x = r() * s;
    let y = r() * s;
    const ang = r() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 30; k++) {
      x += Math.cos(ang + (r() - 0.5) * 1.4) * 14;
      y += Math.sin(ang + (r() - 0.5) * 1.4) * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Slab joints: 2x2 slabs per texture.
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, s, 2);
  ctx.fillRect(0, s / 2, s, 2);
  ctx.fillRect(0, 0, 2, s);
  ctx.fillRect(s / 2, 0, 2, s);
}

function drawTerrazzo(ctx: CanvasRenderingContext2D, s: number, color: string) {
  drawNoise(ctx, s, color, 0.02, 5);
  const r = rng(1234);
  const chips = ["#8c8c8c", "#c25e48", "#3d3d3d", "#e8e4dc", "#6f8f80", "#d9b77a", "#ffffff"];
  for (let i = 0; i < 380; i++) {
    const x = r() * s;
    const y = r() * s;
    const rad = 2 + r() * 9;
    ctx.fillStyle = chips[Math.floor(r() * chips.length)];
    const sides = 4 + Math.floor(r() * 3);
    const rot = r() * Math.PI;
    wrapped(s, x, y, rad, (px, py) => {
      ctx.beginPath();
      for (let k = 0; k < sides; k++) {
        const a = rot + (k / sides) * Math.PI * 2;
        const rr = rad * (0.6 + 0.4 * Math.sin(k * 2.3 + i));
        ctx.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    });
  }
}

function drawNoise(ctx: CanvasRenderingContext2D, s: number, color: string, amount: number, seed: number, grain = 4) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, s, s);
  const r = rng(seed);
  for (let y = 0; y < s; y += grain)
    for (let x = 0; x < s; x += grain) {
      const v = (r() - 0.5) * amount;
      ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v * 2})` : `rgba(0,0,0,${-v * 2})`;
      ctx.fillRect(x, y, grain, grain);
    }
}

function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 110;
}

// ---------- Walls ----------

export function wallTexture(w: WallFinish): FinishTexture {
  const key = `wall:${JSON.stringify(w)}`;
  const k = w.scale;
  switch (w.pattern) {
    case "image":
    case "paint":
      return make(key, 2, (ctx, s) => drawNoise(ctx, s, w.color, 0.012, 3));
    case "stripes":
      return make(key, 0.5 * k, (ctx, s) => {
        ctx.fillStyle = w.color;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = w.accent;
        ctx.fillRect(0, 0, s * 0.35, s);
        ctx.globalAlpha = 0.5;
        ctx.fillRect(s * 0.5, 0, s * 0.04, s);
        ctx.globalAlpha = 1;
      });
    case "damask":
      return make(key, 0.45 * k, (ctx, s) => {
        ctx.fillStyle = w.color;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = w.accent;
        for (const [cx, cy] of [
          [s / 2, s / 2],
          [0, 0],
          [s, 0],
          [0, s],
          [s, s],
        ])
          drawDamask(ctx, cx, cy, s * 0.42);
      });
    case "blockprint":
      return make(key, 0.25 * k, (ctx, s) => {
        ctx.fillStyle = w.color;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = w.accent;
        for (const [cx, cy] of [
          [s / 4, s / 4],
          [(3 * s) / 4, (3 * s) / 4],
        ])
          drawBooti(ctx, cx, cy, s * 0.16);
        ctx.globalAlpha = 0.6;
        for (const [cx, cy] of [
          [(3 * s) / 4, s / 4],
          [s / 4, (3 * s) / 4],
        ]) {
          ctx.beginPath();
          ctx.arc(cx, cy, s * 0.03, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
    case "trellis":
      return make(key, 0.35 * k, (ctx, s) => {
        ctx.fillStyle = w.color;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = w.accent;
        ctx.lineWidth = s * 0.035;
        ctx.beginPath();
        ctx.moveTo(s / 2, 0);
        ctx.quadraticCurveTo(s * 0.9, s * 0.25, s / 2, s / 2);
        ctx.quadraticCurveTo(s * 0.1, s * 0.75, s / 2, s);
        ctx.moveTo(s / 2, 0);
        ctx.quadraticCurveTo(s * 0.1, s * 0.25, s / 2, s / 2);
        ctx.quadraticCurveTo(s * 0.9, s * 0.75, s / 2, s);
        ctx.moveTo(0, s / 2);
        ctx.quadraticCurveTo(s * 0.25, s * 0.1, s / 2, s / 2);
        ctx.moveTo(s, s / 2);
        ctx.quadraticCurveTo(s * 0.75, s * 0.9, s / 2, s / 2);
        ctx.stroke();
      });
    case "brick":
      return make(key, 0.6 * k, (ctx, s) => {
        ctx.fillStyle = shade(w.color, -0.1);
        ctx.fillRect(0, 0, s, s);
        const rows = 8;
        const h = s / rows;
        const bw = s / 2;
        const r = rng(5);
        for (let j = 0; j < rows; j++)
          for (let i = -1; i < 3; i++) {
            const x = i * bw + (j % 2 ? bw / 2 : 0);
            ctx.fillStyle = shade(w.accent, (r() - 0.5) * 0.14);
            ctx.fillRect(x + 3, j * h + 3, bw - 6, h - 6);
          }
      });
    case "panelling":
      return make(key, 0.6 * k, (ctx, s) => {
        const n = 4;
        const bw = s / n;
        for (let i = 0; i < n; i++) {
          const grad = ctx.createLinearGradient(i * bw, 0, (i + 1) * bw, 0);
          grad.addColorStop(0, shade(w.accent, 0.04));
          grad.addColorStop(1, shade(w.accent, -0.06));
          ctx.fillStyle = grad;
          ctx.fillRect(i * bw, 0, bw, s);
          ctx.fillStyle = shade(w.accent, -0.3);
          ctx.fillRect(i * bw, 0, 3, s);
        }
      });
  }
}

function drawDamask(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.85;
  for (const sx of [1, -1]) {
    ctx.save();
    ctx.scale(sx, 1);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.5, -r * 0.6, r * 0.2, -r * 0.2, r * 0.55, 0);
    ctx.bezierCurveTo(r * 0.2, r * 0.2, r * 0.5, r * 0.6, 0, r);
    ctx.bezierCurveTo(r * 0.12, r * 0.4, r * 0.05, -r * 0.4, 0, -r);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.35, -r * 0.55, r * 0.12, r * 0.06, 0.6, 0, Math.PI * 2);
    ctx.ellipse(r * 0.35, r * 0.55, r * 0.12, r * 0.06, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A small flower motif in the style of hand block prints. */
function drawBooti(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  for (let k = 0; k < 6; k++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.22, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
