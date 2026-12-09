"use client";

import { useEffect, useState } from "react";

/**
 * Image blobs live in IndexedDB so photos don't fill up localStorage.
 * Items and finds refer to them by id.
 */
const DB = "home-designer-images";
const STORE = "blobs";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const urls = new Map<string, string>();
const listeners = new Map<string, Set<() => void>>();

export const newImageId = () => `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export async function putImage(id: string, blob: Blob) {
  await tx("readwrite", (s) => s.put(blob, id));
  const old = urls.get(id);
  if (old) URL.revokeObjectURL(old);
  urls.set(id, URL.createObjectURL(blob));
  listeners.get(id)?.forEach((f) => f());
}

export async function getImage(id: string): Promise<Blob | undefined> {
  return tx("readonly", (s) => s.get(id) as IDBRequest<Blob | undefined>);
}

export async function deleteImage(id: string) {
  await tx("readwrite", (s) => s.delete(id));
  const old = urls.get(id);
  if (old) URL.revokeObjectURL(old);
  urls.delete(id);
}

export async function imageUrl(id: string): Promise<string | null> {
  const hit = urls.get(id);
  if (hit) return hit;
  const blob = await getImage(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urls.set(id, url);
  return url;
}

/** Object URL for a stored image, or null while it loads. */
export function useImageUrl(id: string | undefined | null) {
  const [url, setUrl] = useState<string | null>(id ? (urls.get(id) ?? null) : null);
  useEffect(() => {
    if (!id) return setUrl(null);
    let alive = true;
    const load = () => imageUrl(id).then((u) => alive && setUrl(u));
    load();
    const set = listeners.get(id) ?? new Set();
    set.add(load);
    listeners.set(id, set);
    return () => {
      alive = false;
      set.delete(load);
    };
  }, [id]);
  return url;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}
