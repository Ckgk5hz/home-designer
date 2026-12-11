"use client";

import { useMemo, useState } from "react";
import { ROOM_PRESETS } from "@/lib/catalog";
import { CATALOG, CATEGORIES, type Category } from "@/lib/furniture";
import { useStore } from "@/lib/store";
import { formatLength } from "@/lib/units";
import FindsPanel from "./FindsPanel";
import { useUI } from "@/lib/ui";
import { IKEA_PRODUCTS } from "@/lib/ikeaCatalog";
import { placeBest } from "@/lib/placeBest";
import { asset } from "@/lib/asset";

export default function Palette() {
  const [tab, setTab] = useState<"rooms" | "furniture" | "finds">("furniture");
  return (
    <aside className="flex w-64 shrink-0 flex-col overflow-hidden border-r border-stone-200 bg-white/80">
      <div className="grid grid-cols-3 gap-1 border-b border-stone-200 p-2">
        {(["rooms", "furniture", "finds"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-1 py-1.5 text-[13px] capitalize ${tab === t ? "bg-stone-900 font-semibold text-white" : "text-stone-600 hover:bg-stone-100"}`}
          >
            {t === "finds" ? "My finds" : t}
          </button>
        ))}
      </div>
      {tab === "rooms" ? <RoomPalette /> : tab === "furniture" ? <FurniturePalette /> : <FindsPanel />}
    </aside>
  );
}

function FurniturePalette() {
  const unit = useStore((s) => s.unit);
  const addItem = useStore((s) => s.addItem);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "All" | "Real scans">("All");
  const list = useMemo(
    () =>
      CATALOG.filter(
        (f) => (cat === "All" || f.category === cat || (cat === "Real scans" && !!f.model)) && `${f.name} ${f.search ?? ""} ${f.product?.colour ?? ""} ${f.product?.store ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [q, cat],
  );

  const addToRoom = (defId: string) => {
    const { rooms, selection, items } = useStore.getState();
    const selRoomId =
      selection?.kind === "item"
        ? undefined
        : selection?.roomId;
    const selItem = selection?.kind === "item" ? items.find((i) => i.id === selection.itemId) : undefined;
    const room =
      rooms.find((r) => r.id === selRoomId) ??
      (selItem ? rooms.find((r) => selItem.x >= r.x && selItem.x <= r.x + r.w && selItem.y >= r.y && selItem.y <= r.y + r.d) : undefined) ??
      [...rooms].sort((a, b) => b.w * b.d - a.w * a.d)[0];
    if (!room) return;
    // Put it in the free spot with the most room around it; if there's none, in the middle to move by hand.
    const def = CATALOG.find((f) => f.id === defId);
    const placed = def ? placeBest({ defId, w: def.w, d: def.d, h: def.h, name: def.name, price: def.product?.price, sourceUrl: def.product?.url }, room) : { id: null };
    if (!placed.id) addItem(defId, room.x + room.w / 2, room.y + room.d / 2);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => useUI.getState().openCatalogue(true)}
          className="flex flex-col items-start rounded-lg bg-[#0058a3] px-2.5 py-2 text-left text-white hover:bg-[#004f93]"
        >
          <span className="rounded bg-[#ffdb00] px-1 text-[10px] font-black text-[#0058a3]">IKEA</span>
          <span className="mt-1 text-xs font-semibold leading-tight">All {IKEA_PRODUCTS.length} products</span>
        </button>
        <button onClick={() => useUI.getState().openChecker({})} className="flex flex-col items-start rounded-lg bg-orange-500 px-2.5 py-2 text-left text-white hover:bg-orange-600">
          <span className="text-sm leading-none">🔎</span>
          <span className="mt-1 text-xs font-semibold leading-tight">Check any furniture</span>
        </button>
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search sofas, swings, lamps…"
        className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-orange-400"
      />
      <div className="flex flex-wrap gap-1">
        {(["All", ...CATEGORIES, "Real scans"] as const).map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-full border px-2.5 py-0.5 text-xs ${cat === c ? "border-orange-400 bg-orange-50 font-semibold text-orange-700" : "border-stone-200 bg-white text-stone-600"}`}
          >
            {c}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-stone-500">Drag onto the plan, or click to add to the selected room.</p>
      <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto pb-2">
        {list.map((f) => (
          <button
            key={f.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("application/x-item", f.id);
              e.dataTransfer.effectAllowed = "copy";
            }}
            onClick={() => addToRoom(f.id)}
            // Warm the browser cache for scanned models, so they appear at once when placed.
            onPointerEnter={() => f.model && fetch(asset(`/models/${f.model}.glb`), { priority: "low" } as RequestInit).catch(() => {})}
            className="group relative flex cursor-grab flex-col items-start gap-1 rounded-xl border border-stone-200 bg-white p-2 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
          >
            <span
              className="relative flex h-20 w-full items-center justify-center overflow-hidden rounded-lg"
              style={{ background: "#f7f3ed" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(`/thumbs/${f.id}.webp`)} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-contain mix-blend-multiply transition group-hover:scale-105" />
              {f.tag && (
                <span
                  className={`absolute left-1 top-1 rounded-full px-1.5 py-px text-[9px] font-semibold ${
                    f.tag === "IKEA" ? "bg-[#0058a3] text-[#ffdb00]" : f.tag === "Trending" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {f.tag === "IKEA" ? "IKEA" : f.tag === "Trending" ? "Trending" : "Real scan"}
                </span>
              )}
              {f.product && <span className="absolute bottom-1 right-1 rounded-md bg-white/90 px-1 text-[10px] font-semibold tabular-nums text-stone-800 shadow-sm">${f.product.price % 1 ? f.product.price.toFixed(2) : f.product.price}</span>}
            </span>
            <span className="text-[12px] font-medium leading-tight text-stone-800">{f.name}</span>
            {f.product && <span className="-mt-1 text-[10px] leading-tight text-stone-500">{f.product.colour}</span>}
            <span className="text-[10px] text-stone-500">
              {formatLength(f.w, unit)} × {formatLength(f.d, unit)}
            </span>
          </button>
        ))}
        {!list.length && <p className="col-span-2 text-xs text-stone-400">Nothing matches.</p>}
      </div>
    </div>
  );
}

function RoomPalette() {
  const unit = useStore((s) => s.unit);
  const addRoom = useStore((s) => s.addRoom);
  const rooms = useStore((s) => s.rooms);

  const addToRight = (type: (typeof ROOM_PRESETS)[number]["type"]) => {
    const maxX = rooms.length ? Math.max(...rooms.map((r) => r.x + r.w)) : 0;
    const minY = rooms.length ? Math.min(...rooms.map((r) => r.y)) : 0;
    addRoom(type, maxX + 1, minY);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">Rooms</h2>
        <p className="mt-1 text-xs text-stone-500">Drag onto the plan, or click to add.</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ROOM_PRESETS.map((p) => (
          <button
            key={p.type}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("application/x-room", p.type);
              e.dataTransfer.effectAllowed = "copy";
            }}
            onClick={() => addToRight(p.type)}
            className="group flex cursor-grab flex-col items-start gap-1 rounded-xl border border-stone-200 bg-white p-2.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md active:cursor-grabbing"
          >
            <span className="flex h-8 w-full items-center justify-center rounded-lg text-lg" style={{ background: p.floorColor + "55" }}>
              {p.icon}
            </span>
            <span className="text-[13px] font-medium leading-tight text-stone-800">{p.label}</span>
            <span className="text-[11px] text-stone-500">
              {formatLength(p.w, unit)} × {formatLength(p.d, unit)}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-auto rounded-xl bg-stone-100 p-3 text-[11px] leading-relaxed text-stone-600">
        <p className="font-semibold text-stone-700">Tips</p>
        <p>Drag a room to move it. Edges snap to neighbours.</p>
        <p>Drag the orange handles to resize.</p>
        <p>Drag a door or window along its wall.</p>
        <p>Furniture moves with its room.</p>
        <p>Scroll to zoom, drag empty space to pan.</p>
      </div>
    </div>
  );
}
