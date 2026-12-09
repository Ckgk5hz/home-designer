import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductStage from "@/components/ProductStage";
import { CATALOG, MAT_LABEL, furnitureById } from "@/lib/furniture";
import { EST_PRICE, formatMoney } from "@/lib/prices";

/** Every product page is built ahead of time. */
export function generateStaticParams() {
  return CATALOG.map((f) => ({ id: f.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const f = furnitureById(id);
  return f ? { title: f.name, description: `${f.name} in 3D: ${f.w} × ${f.d} × ${f.h} m.` } : {};
}

export default async function Product({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = furnitureById(id);
  if (!f || f.hidden) notFound();
  const i = CATALOG.indexOf(f);
  const prev = CATALOG[(i - 1 + CATALOG.length) % CATALOG.length];
  const next = CATALOG[(i + 1) % CATALOG.length];
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-[#f3efe8] lg:grid-cols-[1fr_340px] lg:grid-rows-1">
      <div className="relative h-[60dvh] lg:h-dvh">
        <ProductStage defId={f.id} />
        <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/70 px-3 py-1 text-xs text-stone-600 backdrop-blur">Drag to turn · scroll to zoom</p>
      </div>
      <aside className="flex flex-col gap-5 border-l border-stone-200 bg-white p-6">
        <Link href="/showroom" className="text-sm text-orange-600 hover:underline">
          ← Showroom
        </Link>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">{f.category}</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">{f.name}</h1>
          {EST_PRICE[f.id] ? <div className="mt-1 text-stone-600">About {formatMoney(EST_PRICE[f.id])}</div> : null}
        </div>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            ["Width", f.w],
            ["Depth", f.d],
            ["Height", f.h],
          ].map(([k, v]) => (
            <div key={k as string} className="rounded-lg bg-stone-50 p-2">
              <dt className="text-xs text-stone-500">{k}</dt>
              <dd className="font-medium text-stone-900">{(v as number).toFixed(2)} m</dd>
            </div>
          ))}
        </dl>
        <div>
          <h2 className="mb-2 text-sm font-semibold text-stone-700">Materials</h2>
          <ul className="space-y-1.5">
            {Object.entries(f.parts).map(([part, m]) => (
              <li key={part} className="flex items-center gap-2 text-sm text-stone-700">
                <span className="h-4 w-4 rounded-full border border-stone-300" style={{ background: m.color }} />
                <span className="capitalize">{part}</span>
                <span className="text-stone-400">· {MAT_LABEL[m.kind]}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-auto flex justify-between text-sm">
          <Link href={`/showroom/${prev.id}`} className="text-stone-600 hover:text-orange-600">
            ← {prev.name}
          </Link>
          <Link href={`/showroom/${next.id}`} className="text-stone-600 hover:text-orange-600">
            {next.name} →
          </Link>
        </div>
      </aside>
    </main>
  );
}
