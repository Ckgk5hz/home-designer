"use client";

import { getImage, putImage } from "./imageStore";
import { useStore, type ProjectData } from "./store";

const FILE_KIND = "home-designer-project";

export function currentProject(): ProjectData {
  const s = useStore.getState();
  return { rooms: s.rooms, items: s.items, finds: s.finds, people: s.people, votes: s.votes, comments: s.comments, bought: s.bought };
}

/** Checks the shape of a project from a link or file before it replaces anything. */
export function asProject(raw: unknown): ProjectData | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<ProjectData>;
  if (!Array.isArray(r.rooms) || !Array.isArray(r.items)) return null;
  return {
    rooms: r.rooms,
    items: r.items,
    finds: Array.isArray(r.finds) ? r.finds : [],
    people: Array.isArray(r.people) ? r.people : [],
    votes: r.votes && typeof r.votes === "object" ? r.votes : {},
    comments: Array.isArray(r.comments) ? r.comments : [],
    bought: r.bought && typeof r.bought === "object" ? r.bought : {},
  };
}

function toBase64Url(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

/** A link that carries the whole design (without pictures) in its #fragment, so nothing is uploaded anywhere. */
export async function shareLink(): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(currentProject()));
  const packed = await pipe(json, new CompressionStream("deflate-raw"));
  return `${location.origin}${location.pathname}#p=${toBase64Url(packed)}`;
}

export async function readShareHash(hash: string): Promise<ProjectData | null> {
  const m = hash.match(/[#&]p=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    const json = await pipe(fromBase64Url(m[1]), new DecompressionStream("deflate-raw"));
    return asProject(JSON.parse(new TextDecoder().decode(json)));
  } catch {
    return null;
  }
}

function imageIds(p: ProjectData) {
  const ids = new Set<string>();
  for (const f of p.finds) {
    ids.add(f.originalId);
    if (f.cutoutId) ids.add(f.cutoutId);
  }
  for (const it of p.items) {
    if (it.imageId) ids.add(it.imageId);
    for (const part of Object.values(it.parts)) if (part.imageId) ids.add(part.imageId);
  }
  for (const r of p.rooms) if (r.wall.imageId) ids.add(r.wall.imageId);
  return [...ids];
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

/** Downloads the design with every picture, for sending as a file. */
export async function downloadProject() {
  const project = currentProject();
  const images: Record<string, string> = {};
  for (const id of imageIds(project)) {
    const blob = await getImage(id);
    if (blob) images[id] = await blobToDataUrl(blob);
  }
  const blob = new Blob([JSON.stringify({ kind: FILE_KIND, version: 1, project, images })], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `our-home-${new Date().toISOString().slice(0, 10)}.home.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Reads a project file, saving its pictures into this browser. */
export async function readProjectFile(file: File): Promise<ProjectData | null> {
  try {
    const data = JSON.parse(await file.text());
    if (data?.kind !== FILE_KIND) return null;
    const project = asProject(data.project);
    if (!project) return null;
    const images = (data.images ?? {}) as Record<string, string>;
    for (const [id, url] of Object.entries(images)) {
      if (typeof url !== "string" || !url.startsWith("data:image/")) continue;
      await putImage(id, await (await fetch(url)).blob());
    }
    return project;
  } catch {
    return null;
  }
}
