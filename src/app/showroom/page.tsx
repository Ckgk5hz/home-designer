import type { Metadata } from "next";
import Link from "next/link";
import { CATALOG, CATEGORIES } from "@/lib/furniture";
import { EST_PRICE, formatMoney } from "@/lib/prices";

export const metadata: Metadata = {
  title: "Showroom",
  description: "Every piece in the Home Designer catalogue, in 3D.",
};

/** The catalogue as a static page: every piece, grouped by room, each with its own 3D page. */
export default function Showroom() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <Link href="/" className="text-sm text-orange-600 hover:underline">
            ← Back to your plan
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">Showroom</h1>
          <p className="mt-1 text-stone-600">Every piece in the catalogue. Open one to turn it around in 3D.</p>
        </div>
      </div>
      {CATEGORIES.map((cat) => (
        <section key={cat} className="mb-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-stone-500">{cat}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CATALOG.filter((f) => f.category === cat).map((f) => (
              <li key={f.id}>
                <Link href={`/showroom/${f.id}`} prefetch className="block rounded-xl border border-stone-200 bg-white p-4 transition hover:border-orange-300 hover:shadow-md">
                  <div className="text-3xl">{f.icon}</div>
                  <div className="mt-2 font-medium text-stone-900">{f.name}</div>
                  <div className="text-xs text-stone-500">
                    {f.w.toFixed(2)} × {f.d.toFixed(2)} × {f.h.toFixed(2)} m{EST_PRICE[f.id] ? ` · ~${formatMoney(EST_PRICE[f.id])}` : ""}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
