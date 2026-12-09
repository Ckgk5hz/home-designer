"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { floorTexture, wallTexture, type FinishTexture } from "./textures";
import type { FloorFinish, WallFinish } from "./types";

const threeCache = new WeakMap<FinishTexture, THREE.CanvasTexture>();

function toThree(ft: FinishTexture) {
  let t = threeCache.get(ft);
  if (!t) {
    t = new THREE.CanvasTexture(ft.canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    threeCache.set(ft, t);
  }
  return t;
}

export function useFloorTexture(f: FloorFinish) {
  return useMemo(() => {
    const ft = floorTexture(f);
    return { map: toThree(ft), unit: ft.unit };
  }, [f]);
}

export function useWallTexture(w: WallFinish) {
  return useMemo(() => {
    const ft = wallTexture(w);
    return { map: toThree(ft), unit: ft.unit };
  }, [w]);
}

/**
 * A box whose UVs are in world metres divided by `unit`, so a repeating texture
 * keeps its real-world scale on every wall piece and lines up across pieces.
 */
export function worldBox(size: [number, number, number], pos: [number, number, number], unit: number) {
  const g = new THREE.BoxGeometry(...size);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  const min = [pos[0] - size[0] / 2, pos[1] - size[1] / 2, pos[2] - size[2] / 2];
  // Face order: +x, -x, +y, -y, +z, -z. Each face has 4 vertices.
  const axes: [number, number][] = [
    [2, 1],
    [2, 1],
    [0, 2],
    [0, 2],
    [0, 1],
    [0, 1],
  ];
  for (let f = 0; f < 6; f++) {
    const [ua, va] = axes[f];
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (min[ua] + uv.getX(i) * size[ua]) / unit, (min[va] + uv.getY(i) * size[va]) / unit);
    }
  }
  uv.needsUpdate = true;
  return g;
}

export function worldPlane(w: number, d: number, x: number, z: number, unit: number) {
  const g = new THREE.PlaneGeometry(w, d);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / unit, (z + (1 - uv.getY(i)) * d) / unit);
  uv.needsUpdate = true;
  return g;
}
