/** The folder the app is served from: "" normally, "/home-designer" on GitHub Pages. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** True on the static GitHub Pages build, where there is no server to read shop pages. */
export const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
/** Path of a file in public/, with the base folder in front. */
export const asset = (p: string) => BASE + p;

/** What the server could read off a product page. */
export type PageInfo = { title?: string; site?: string; text?: string; image?: string; price?: number; productUrl?: string; via?: string; error?: string };

/**
 * Tidies a pasted link: adds https://, undoes "&amp;" from copying out of an email or a page, and
 * cuts Amazon links (wish lists, tracking) down to the plain product page.
 */
export function normalizeLink(raw: string): string {
  let s = raw.trim().replace(/&amp;/g, "&").replace(/^<|>$/g, "");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s.replace(/^\/+/, "")}`;
  try {
    const u = new URL(s);
    const asin = u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i)?.[1];
    if (/(^|\.)amazon\./i.test(u.hostname) && asin) return `https://${u.hostname.replace(/^(?!www\.)/, "www.")}/dp/${asin.toUpperCase()}`;
    return u.toString();
  } catch {
    return s;
  }
}

const withTimeout = (ms: number) => (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(ms) : undefined);

/** Reads a page with public link-preview services that answer browsers directly (no server of ours needed). */
async function readPublic(url: string): Promise<PageInfo | null> {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const [meta, text] = await Promise.all([
    // Title, description and picture, the way chat apps preview a link.
    fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}`, { signal: withTimeout(15000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j?.status === "success" ? j.data : null))
      .catch(() => null),
    // The page as plain text, which is where sizes like "31.5"W x 33"D x 30"H" are.
    fetch(`https://r.jina.ai/${url}`, { headers: { Accept: "text/plain", "X-Return-Format": "text" }, signal: withTimeout(20000) })
      .then((r) => (r.ok ? r.text() : null))
      .catch(() => null),
  ]);
  const blocked = (t?: string | null) => !t || /robot check|captcha|enter the characters|access denied|page not found|sorry! something went wrong/i.test(t.slice(0, 2000));
  const generic = (t?: string) => !t || /^(amazon(\.com)?|walmart\.com|temu|wayfair\.com)$/i.test(t.trim());
  const title: string | undefined = meta?.title && !blocked(meta.title) && !generic(meta.title) ? meta.title : (text && !blocked(text) ? text.match(/^Title:\s*(.+)$/m)?.[1] : undefined);
  const body = text && !blocked(text) ? text.slice(0, 60000) : "";
  if (!title && !body) return null;
  return {
    title: title?.replace(/^Amazon\.com\s*:\s*/i, "").replace(/\s*:\s*(Home & Kitchen|Furniture|Amazon\.com).*$/i, "").trim(),
    site: meta?.publisher ?? host,
    text: [meta?.description, body].filter(Boolean).join("\n"),
    image: meta?.image?.url ?? undefined,
  };
}

/**
 * Reads a product page: through the app's own server when there is one, otherwise (or if that
 * fails) through public link-preview services.
 */
export async function unfurl(url: string): Promise<{ ok: boolean; info: PageInfo }> {
  if (!STATIC) {
    const r = await fetch(`${BASE}/api/unfurl?url=${encodeURIComponent(url)}`).catch(() => null);
    const info: PageInfo | null = r ? await r.json().catch(() => null) : null;
    if (r?.ok && info) return { ok: true, info };
  }
  const pub = await readPublic(url).catch(() => null);
  return pub ? { ok: true, info: pub } : { ok: false, info: { error: "Couldn't read that page" } };
}

/** Downloads a shop's picture: through the app's server, or straight from the shop. */
export async function fetchImage(url: string): Promise<Response | null> {
  if (!STATIC) {
    const r = await fetch(`${BASE}/api/image?url=${encodeURIComponent(url)}`).catch(() => null);
    if (r?.ok) return r;
  }
  // Most shop image servers (Amazon's included) let browsers read their pictures directly.
  return fetch(url, { mode: "cors" }).catch(() => null);
}
