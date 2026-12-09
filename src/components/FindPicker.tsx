"use client";

import { useImageUrl } from "@/lib/imageStore";
import { useStore } from "@/lib/store";

function Thumb({ id, active, onClick, title }: { id: string; active: boolean; onClick: () => void; title: string }) {
  const url = useImageUrl(id);
  return (
    <button
      onClick={onClick}
      title={title}
      className={`h-12 w-12 overflow-hidden rounded-lg border bg-stone-100 bg-cover bg-center transition hover:scale-105 ${active ? "ring-2 ring-orange-400 ring-offset-1" : "border-stone-200"}`}
      style={{ backgroundImage: url ? `url(${url})` : undefined }}
    />
  );
}

/** Lets a saved find be used as a print or wallpaper. Uses the original photo, not the cutout. */
export default function FindPicker({ value, onPick, onClear, label }: { value?: string; onPick: (imageId: string) => void; onClear: () => void; label: string }) {
  const finds = useStore((s) => s.finds);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-stone-600">{label}</span>
      {finds.length === 0 ? (
        <p className="text-[11px] text-stone-500">Add a photo under My finds (left panel) to use it here.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {finds.map((f) => (
            <Thumb key={f.id} id={f.originalId} title={f.title} active={value === f.originalId} onClick={() => onPick(f.originalId)} />
          ))}
          {value && (
            <button onClick={onClear} className="h-12 rounded-lg border border-stone-200 px-2 text-[11px] text-stone-600 hover:bg-stone-50">
              No print
            </button>
          )}
        </div>
      )}
    </div>
  );
}
