import { safeFetch } from "@/lib/server/safeFetch";

export const runtime = "nodejs";

/** Fetches a remote image so the browser can edit it without cross-origin limits. */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url");
  if (!url) return new Response("Missing url", { status: 400 });
  try {
    const { res, body } = await safeFetch(url, 15_000_000, "image/avif,image/webp,image/png,image/jpeg,image/*");
    const type = res.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) return new Response("Not an image", { status: 415 });
    return new Response(Buffer.from(body), { headers: { "content-type": type, "cache-control": "public, max-age=86400" } });
  } catch (e) {
    return new Response((e as Error).message, { status: 422 });
  }
}
