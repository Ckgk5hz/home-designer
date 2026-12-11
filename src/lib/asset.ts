/** The folder the app is served from: "" normally, "/home-designer" on GitHub Pages. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** True on the static GitHub Pages build, where there is no server to read shop pages. */
export const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
/** Path of a file in public/, with the base folder in front. */
export const asset = (p: string) => BASE + p;

/** What the server could read off a product page. */
export type PageInfo = { title?: string; site?: string; text?: string; image?: string; price?: number; productUrl?: string; via?: string; error?: string };

/** Reads a product page through the app's server. On the static build there is none, so it says so. */
export async function unfurl(url: string): Promise<{ ok: boolean; info: PageInfo }> {
  if (STATIC) return { ok: false, info: { error: "The online version can't open shop pages" } };
  const r = await fetch(`${BASE}/api/unfurl?url=${encodeURIComponent(url)}`);
  const info: PageInfo = await r.json().catch(() => ({ error: "Couldn't read that link." }));
  return { ok: r.ok, info };
}

/** Downloads a shop's picture through the app's server, or null on the static build. */
export async function fetchImage(url: string): Promise<Response | null> {
  if (STATIC) return null;
  return fetch(`${BASE}/api/image?url=${encodeURIComponent(url)}`).catch(() => null);
}
