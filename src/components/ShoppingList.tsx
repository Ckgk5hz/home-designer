"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { furnitureById } from "@/lib/furniture";
import { roomAt } from "@/lib/placement";
import { formatMoney, itemPrice, shopLinks } from "@/lib/prices";
import { useImageUrl } from "@/lib/imageStore";
import type { Item } from "@/lib/types";
import { VoteBar } from "./Together";

type Filter = "all" | "loved" | "open";

function Thumb({ it }: { it: Item }) {
  const url = useImageUrl(it.imageId);
  const def = furnitureById(it.defId);
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" className="h-10 w-10 rounded-lg bg-stone-100 object-contain" />;
  return <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 text-xl">{def?.icon ?? "🪑"}</span>;
}

function Row({ it, room, onOpen }: { it: Item; room: string; onOpen: () => void }) {
  const bought = useStore((s) => !!s.bought[it.id]);
  const setBought = useStore((s) => s.setBought);
  const update = useStore((s) => s.updateItem);
  const price = itemPrice(it);
  const [editing, setEditing] = useState(false);
  return (
    <div className={`flex items-center gap-3 border-b border-stone-100 py-2 ${bought ? "opacity-60" : ""}`}>
      <input type="checkbox" checked={bought} onChange={(e) => setBought(it.id, e.target.checked)} className="h-4 w-4 accent-orange-500" aria-label={`Bought ${it.name}`} />
      <Thumb it={it} />
      <div className="min-w-0 flex-1">
        <button onClick={onOpen} className={`truncate text-left text-sm font-medium text-stone-800 hover:text-orange-600 ${bought ? "line-through" : ""}`}>
          {it.name}
        </button>
        <p className="text-xs text-stone-400">{room}</p>
      </div>
      <VoteBar targetId={it.id} compact />
      <div className="flex w-56 flex-wrap justify-end gap-x-2 text-xs">
        {it.sourceUrl ? (
          <a href={it.sourceUrl} target="_blank" rel="noreferrer noopener" className="text-orange-600 hover:underline">
            {furnitureById(it.defId)?.product ? `Buy at ${furnitureById(it.defId)!.product!.store} ↗` : "Open saved link ↗"}
          </a>
        ) : (
          shopLinks(furnitureById(it.defId)?.search ?? it.name).map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noreferrer noopener" className="text-stone-500 hover:text-orange-600 hover:underline">
              {l.label}
            </a>
          ))
        )}
      </div>
      <div className="w-24 text-right">
        {editing ? (
          <input
            autoFocus
            type="number"
            defaultValue={price.estimate ? "" : price.value}
            placeholder={String(price.value)}
            onBlur={(e) => {
              const v = parseFloat(e.target.value);
              update(it.id, { price: Number.isFinite(v) && v > 0 ? v : undefined });
              setEditing(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="w-20 rounded-md border border-orange-300 px-1.5 py-0.5 text-right text-sm outline-none"
          />
        ) : (
          <button onClick={() => setEditing(true)} title="Set the real price" className="text-sm tabular-nums text-stone-800 hover:text-orange-600">
            {price.value ? formatMoney(price.value) : "—"}
            {price.estimate && price.value > 0 && <span className="ml-1 text-[10px] text-stone-400">est.</span>}
          </button>
        )}
      </div>
    </div>
  );
}

function csvCell(v: string | number) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function ShoppingList({ onClose }: { onClose: () => void }) {
  const items = useStore((s) => s.items);
  const rooms = useStore((s) => s.rooms);
  const votes = useStore((s) => s.votes);
  const bought = useStore((s) => s.bought);
  const people = useStore((s) => s.people);
  const select = useStore((s) => s.select);
  const [filter, setFilter] = useState<Filter>("all");
  const [showVetoed, setShowVetoed] = useState(false);

  const rows = useMemo(
    () =>
      items
        .filter((it) => it.defId !== "cutout" || it.price)
        .map((it) => {
          const v = votes[it.id] ?? {};
          const vals = Object.values(v);
          return {
            it,
            room: roomAt(it.x, it.y, rooms)?.name ?? "Unplaced",
            vetoed: vals.includes("veto"),
            loved: vals.includes("love"),
            lovedByAll: people.length > 0 && people.every((p) => v[p.id] === "love"),
          };
        }),
    [items, rooms, votes, people],
  );

  const keep = rows.filter((r) => !r.vetoed);
  const vetoed = rows.filter((r) => r.vetoed);
  const shown = keep.filter((r) => (filter === "loved" ? r.loved : filter === "open" ? !bought[r.it.id] : true));
  const total = keep.reduce((a, r) => a + itemPrice(r.it).value, 0);
  const spent = keep.filter((r) => bought[r.it.id]).reduce((a, r) => a + itemPrice(r.it).value, 0);
  const estimates = keep.filter((r) => itemPrice(r.it).estimate).length;
  const agreed = keep.filter((r) => r.lovedByAll).length;

  const groups = useMemo(() => {
    const m = new Map<string, typeof shown>();
    for (const r of shown) m.set(r.room, [...(m.get(r.room) ?? []), r]);
    return [...m.entries()];
  }, [shown]);

  const exportCsv = () => {
    const lines = [["Room", "Item", "Price (USD)", "Estimate", "Bought", "Loved by", "Link"].join(",")];
    for (const r of keep) {
      const p = itemPrice(r.it);
      const lovedBy = people.filter((q) => votes[r.it.id]?.[q.id] === "love").map((q) => q.name).join(" & ");
      lines.push([r.room, r.it.name, p.value, p.estimate ? "yes" : "no", bought[r.it.id] ? "yes" : "no", lovedBy, r.it.sourceUrl ?? ""].map(csvCell).join(","));
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "shopping-list.csv";
    a.click();
  };

  const open = (id: string) => {
    select({ kind: "item", itemId: id });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-stone-900/30" onMouseDown={onClose}>
      <div className="flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3">
          <h2 className="text-lg font-semibold text-stone-800">Shopping list</h2>
          <div className="flex items-center gap-2">
            <button onClick={exportCsv} className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50">
              Export CSV
            </button>
            <button onClick={onClose} className="rounded-lg px-2 py-1 text-xl text-stone-400 hover:text-stone-700" aria-label="Close">
              ×
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 border-b border-stone-200 px-5 py-4">
          {[
            ["Total", formatMoney(total), `${keep.length} pieces`],
            ["Bought", formatMoney(spent), `${keep.filter((r) => bought[r.it.id]).length} done`],
            ["Still to buy", formatMoney(total - spent), estimates ? `${estimates} prices are estimates` : "all prices set"],
            ["Agreed on", `${agreed}`, `loved by everyone · ${vetoed.length} vetoed`],
          ].map(([label, value, sub]) => (
            <div key={label} className="rounded-xl bg-stone-50 p-3">
              <p className="text-xs text-stone-500">{label}</p>
              <p className="text-xl font-semibold tabular-nums text-stone-900">{value}</p>
              <p className="text-xs text-stone-400">{sub}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-1 px-5 pt-3">
          {(
            [
              ["all", "Everything"],
              ["loved", "Loved"],
              ["open", "Not bought yet"],
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-sm ${filter === f ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"}`}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto self-center text-xs text-stone-400">Click a price to set the real one</span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
          {groups.map(([room, list]) => (
            <section key={room} className="mt-4">
              <h3 className="flex justify-between text-xs font-semibold uppercase tracking-wide text-stone-400">
                <span>{room}</span>
                <span className="tabular-nums">{formatMoney(list.reduce((a, r) => a + itemPrice(r.it).value, 0))}</span>
              </h3>
              {list.map((r) => (
                <Row key={r.it.id} it={r.it} room={room} onOpen={() => open(r.it.id)} />
              ))}
            </section>
          ))}
          {!groups.length && <p className="mt-8 text-center text-sm text-stone-400">Nothing here yet.</p>}
          {vetoed.length > 0 && (
            <section className="mt-6">
              <button onClick={() => setShowVetoed(!showVetoed)} className="text-xs font-semibold uppercase tracking-wide text-red-500">
                {showVetoed ? "▾" : "▸"} Vetoed ({vetoed.length}) · not counted
              </button>
              {showVetoed && vetoed.map((r) => <Row key={r.it.id} it={r.it} room={r.room} onOpen={() => open(r.it.id)} />)}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
