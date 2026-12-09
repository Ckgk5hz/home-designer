"use client";

import { useEffect, useState } from "react";
import * as THREE from "three";
import { imageUrl } from "./imageStore";

const cache = new Map<string, Promise<THREE.Texture>>();

function load(id: string, repeat: boolean) {
  const key = `${id}:${repeat}`;
  let p = cache.get(key);
  if (!p) {
    p = imageUrl(id).then(
      (url) =>
        new Promise<THREE.Texture>((resolve, reject) => {
          if (!url) return reject(new Error("missing image"));
          new THREE.TextureLoader().load(
            url,
            (t) => {
              t.colorSpace = THREE.SRGBColorSpace;
              t.anisotropy = 8;
              if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
              resolve(t);
            },
            undefined,
            reject,
          );
        }),
    );
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

/** A three.js texture for a stored image, or null while it loads. */
export function useImageTexture(id: string | undefined, repeat = false) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!id) return setTex(null);
    let alive = true;
    load(id, repeat).then(
      (t) => alive && setTex(t),
      () => alive && setTex(null),
    );
    return () => {
      alive = false;
    };
  }, [id, repeat]);
  return tex;
}
