import { NextResponse } from "next/server";
import { safeFetch } from "@/lib/server/safeFetch";

export const runtime = "nodejs";

function meta(html: string, keys: string[]) {
  for (const k of keys) {
    const re = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${k}["'][^>]*>`, "i");
    const tag = html.match(re)?.[0];
    const content = tag?.match(/content=["']([^"']*)["']/i)?.[1];
    if (content) return decode(content);
  }
  return null;
}

function decode(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

type LD = Record<string, unknown>;

/** Schema.org Product data, which most shops embed for search engines. */
function productLD(html: string): LD | null {
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1].trim());
      const all: LD[] = (Array.isArray(data) ? data : [data]).flatMap((d: LD) => (Array.isArray(d["@graph"]) ? (d["@graph"] as LD[]) : [d]));
      const p = all.find((d) => {
        const t = d["@type"];
        return t === "Product" || (Array.isArray(t) && t.includes("Product"));
      });
      if (p) return p;
    } catch {
      // Not valid JSON: skip it.
    }
  }
  return null;
}

const qv = (v: unknown) => {
  if (!v || typeof v !== "object") return null;
  const o = v as LD;
  const n = parseFloat(String(o.value ?? ""));
  if (!Number.isFinite(n)) return null;
  const u = String(o.unitCode ?? o.unitText ?? "").toUpperCase();
  return `${n}${u === "CMT" || u === "CM" ? " cm" : u === "MMT" || u === "MM" ? " mm" : '"'}`;
};

/** Reads a product, pin or article link and returns its main image, title and price. */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url");
  if (!url) return NextResponse.json({ error: "Missing url" }, { status: 400 });
  try {
    const { res, body, url: final } = await safeFetch(url, 3_000_000, "text/html,application/xhtml+xml,image/*");
    const type = res.headers.get("content-type") ?? "";
    if (type.startsWith("image/")) return NextResponse.json({ image: final.toString(), title: null, price: null, site: final.hostname });
    const html = new TextDecoder().decode(body);
    let image = meta(html, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]);
    if (!image) image = html.match(/<img[^>]+id=["']landingImage["'][^>]+src=["']([^"']+)/i)?.[1] ?? null;
    if (!image) image = html.match(/"hiRes":"(https:[^"]+)"/)?.[1] ?? null;
    const title = meta(html, ["og:title", "twitter:title"]) ?? html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? null;
    const price = meta(html, ["product:price:amount", "og:price:amount", "price"]);
    const currency = meta(html, ["product:price:currency", "og:price:currency", "priceCurrency"]);
    const ld = productLD(html);
    const offers = (Array.isArray(ld?.offers) ? (ld?.offers as LD[])[0] : (ld?.offers as LD | undefined)) ?? undefined;
    const ldPrice = offers ? parseFloat(String(offers.price ?? offers.lowPrice ?? "")) : NaN;
    const description = meta(html, ["og:description", "description", "twitter:description"]) ?? (typeof ld?.description === "string" ? ld.description : null);
    const dims = [qv(ld?.width) && `W ${qv(ld?.width)}`, qv(ld?.depth) && `D ${qv(ld?.depth)}`, qv(ld?.height) && `H ${qv(ld?.height)}`].filter(Boolean).join(" x ");
    // Everything that might say what it is, how big and what colour, for the planner to read.
    const text = [title, typeof ld?.name === "string" ? ld.name : null, typeof ld?.color === "string" ? ld.color : null, dims || null, description].filter(Boolean).join(" · ").slice(0, 1200);
    return NextResponse.json({
      text: text ? decode(text) : null,
      image: image ? new URL(image, final).toString() : null,
      title: title ? decode(title).slice(0, 140) : null,
      price: price ? parseFloat(price.replace(/[^0-9.]/g, "")) || null : Number.isFinite(ldPrice) ? ldPrice : null,
      currency,
      site: final.hostname.replace(/^www\./, ""),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }
}
