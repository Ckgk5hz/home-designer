"use client";

import { loadImageElement } from "./imageStore";

const MAX = 1024;

async function toCanvas(blob: Blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImageElement(url);
    const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Crops to the visible pixels plus a small margin. */
function cropToAlpha(c: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = c.getContext("2d")!;
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return c;
  const pad = 4;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(width - 1, x1 + pad);
  y1 = Math.min(height - 1, y1 + pad);
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext("2d")!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

const toBlob = (c: HTMLCanvasElement) => new Promise<Blob>((res) => c.toBlob((b) => res(b!), "image/png"));

/**
 * Instant removal for product photos on a plain backdrop: flood-fills from the
 * border, clearing every connected pixel close to the backdrop colour.
 */
export async function quickRemove(blob: Blob, tolerance = 38): Promise<Blob> {
  const c = await toCanvas(blob);
  const ctx = c.getContext("2d")!;
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const { data, width: w, height: h } = img;
  // Backdrop colour: the median of the border pixels.
  const border: number[][] = [];
  for (let x = 0; x < w; x += 2) border.push(px(x, 0), px(x, h - 1));
  for (let y = 0; y < h; y += 2) border.push(px(0, y), px(w - 1, y));
  const med = [0, 1, 2].map((i) => border.map((b) => b[i]).sort((a, b) => a - b)[border.length >> 1]);
  function px(x: number, y: number) {
    const i = (y * w + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  }
  const dist = (i: number) => Math.hypot(data[i] - med[0], data[i + 1] - med[1], data[i + 2] - med[2]);

  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    const k = y * w + x;
    if (seen[k]) return;
    seen[k] = 1;
    if (dist(k * 4) <= tolerance) stack.push(k);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  const clear = new Uint8Array(w * h);
  while (stack.length) {
    const k = stack.pop()!;
    clear[k] = 1;
    const x = k % w;
    const y = (k / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  // Soft edge: pixels next to cleared ones get partial alpha by how close they are to the backdrop.
  for (let k = 0; k < w * h; k++) {
    if (clear[k]) {
      data[k * 4 + 3] = 0;
      continue;
    }
    const x = k % w;
    const y = (k / w) | 0;
    const edge = (x > 0 && clear[k - 1]) || (x < w - 1 && clear[k + 1]) || (y > 0 && clear[k - w]) || (y < h - 1 && clear[k + w]);
    if (edge) data[k * 4 + 3] = Math.min(255, Math.round((dist(k * 4) / (tolerance * 2.2)) * 255));
  }
  ctx.putImageData(img, 0, 0);
  return toBlob(cropToAlpha(c));
}

type Segmenter = (input: unknown) => Promise<{ data: Uint8ClampedArray; width: number; height: number; channels: number }>;
let segmenter: Promise<Segmenter> | null = null;

/**
 * AI removal with BiRefNet-lite (MIT licence), run in the browser through transformers.js.
 * The model (about 100 MB) downloads once and is cached by the browser.
 */
export async function aiRemove(blob: Blob, onStatus?: (s: string) => void): Promise<Blob> {
  if (!segmenter) {
    onStatus?.("Downloading the background-removal model (first time only)…");
    segmenter = (async () => {
      const { pipeline } = await import("@huggingface/transformers");
      const hasGpu = typeof navigator !== "undefined" && "gpu" in navigator;
      const p = await pipeline("background-removal", "onnx-community/BiRefNet_lite-ONNX", {
        device: hasGpu ? "webgpu" : "wasm",
        dtype: hasGpu ? "fp16" : "fp32",
      });
      return p as unknown as Segmenter;
    })();
    segmenter.catch(() => (segmenter = null));
  }
  const seg = await segmenter;
  onStatus?.("Cutting out…");
  const src = await toCanvas(blob);
  const url = src.toDataURL("image/png");
  const out = await seg(url);
  const c = document.createElement("canvas");
  c.width = out.width;
  c.height = out.height;
  const ctx = c.getContext("2d")!;
  const rgba = out.channels === 4 ? out.data : toRgba(out.data, out.channels);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), out.width, out.height), 0, 0);
  return toBlob(cropToAlpha(c));
}

function toRgba(d: Uint8ClampedArray, ch: number) {
  const out = new Uint8ClampedArray((d.length / ch) * 4);
  for (let i = 0, j = 0; i < d.length; i += ch, j += 4) {
    out[j] = d[i];
    out[j + 1] = d[i + 1];
    out[j + 2] = d[i + 2];
    out[j + 3] = ch === 4 ? d[i + 3] : 255;
  }
  return out;
}

export async function imageSize(blob: Blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImageElement(url);
    return { w: img.naturalWidth, h: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}
