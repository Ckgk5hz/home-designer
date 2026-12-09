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
    return NextResponse.json({
      image: image ? new URL(image, final).toString() : null,
      title: title ? decode(title).slice(0, 140) : null,
      price: price ? parseFloat(price.replace(/[^0-9.]/g, "")) || null : null,
      currency,
      site: final.hostname.replace(/^www\./, ""),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }
}
