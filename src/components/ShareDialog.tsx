"use client";

import { useEffect, useRef, useState } from "react";
import { useStore, type ProjectData } from "@/lib/store";
import { downloadProject, readProjectFile, readShareHash, shareLink } from "@/lib/share";

export function ShareDialog({ onClose }: { onClose: () => void }) {
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const loadProject = useStore((s) => s.loadProject);
  const hasPictures = useStore((s) => s.finds.length > 0 || s.items.some((it) => it.imageId));

  useEffect(() => {
    shareLink()
      .then(setLink)
      .catch(() => setError("This browser can't make share links."));
  }, []);

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Clipboard may be blocked; the link is selectable below.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-stone-900/30" onMouseDown={onClose}>
      <div className="w-[30rem] rounded-2xl bg-white p-5 shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-stone-800">Share with your partner</h2>
          <button onClick={onClose} className="text-xl text-stone-400 hover:text-stone-700" aria-label="Close">
            ×
          </button>
        </div>

        <section className="flex flex-col gap-2">
          <p className="text-sm font-medium text-stone-700">Link</p>
          <p className="text-xs text-stone-500">
            The whole design, votes and notes travel inside the link itself, so nothing is uploaded. When they open it, they can make changes and send a link back.
            {hasPictures && " Pictures from My finds don't fit in a link; send the project file for those."}
          </p>
          <div className="flex gap-2">
            <input readOnly value={link ?? "Making link…"} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs text-stone-600" />
            <button onClick={copy} disabled={!link} className="rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50">
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          {link && <p className="text-[11px] text-stone-400">{(link.length / 1024).toFixed(1)} KB link</p>}
        </section>

        <section className="mt-5 flex flex-col gap-2 border-t border-stone-100 pt-4">
          <p className="text-sm font-medium text-stone-700">Project file</p>
          <p className="text-xs text-stone-500">Everything including pictures, as one file to send over WhatsApp, email or Drive.</p>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                setBusy(true);
                await downloadProject().finally(() => setBusy(false));
              }}
              className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50"
            >
              {busy ? "Packing…" : "Download project file"}
            </button>
            <button onClick={() => fileRef.current?.click()} className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50">
              Open a project file…
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const p = await readProjectFile(f);
                if (!p) return setError("That file isn't a Home Designer project.");
                loadProject(p);
                onClose();
              }}
            />
          </div>
        </section>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}

/** Offers to open a design that arrived in the page link. */
export function SharedLinkBanner() {
  const [incoming, setIncoming] = useState<ProjectData | null>(null);
  const loadProject = useStore((s) => s.loadProject);

  useEffect(() => {
    const check = () => readShareHash(location.hash).then((p) => p && setIncoming(p));
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  if (!incoming) return null;
  const clearHash = () => history.replaceState(null, "", location.pathname + location.search);
  const names = incoming.people.map((p) => p.name).join(" & ");
  return (
    <div className="flex items-center gap-3 border-b border-orange-200 bg-orange-50 px-4 py-2 text-sm text-stone-700">
      <span>
        A shared design is in this link{names ? ` from ${names}` : ""}: {incoming.rooms.length} rooms, {incoming.items.length} pieces, {incoming.comments.length} notes. Opening it replaces what&apos;s on this screen.
      </span>
      <span className="ml-auto shrink-0 text-stone-500">Open as</span>
      {(incoming.people.length ? incoming.people : [{ id: "", name: "me", color: "#e0703a" }]).map((p) => (
        <button
          key={p.id || "me"}
          onClick={() => {
            loadProject(incoming, p.id || undefined);
            clearHash();
            setIncoming(null);
          }}
          className="shrink-0 rounded-lg px-3 py-1 font-medium text-white hover:opacity-90"
          style={{ background: p.color }}
        >
          {p.name}
        </button>
      ))}
      <button
        onClick={() => {
          clearHash();
          setIncoming(null);
        }}
        className="shrink-0 rounded-lg px-3 py-1 text-stone-600 hover:bg-orange-100"
      >
        Keep mine
      </button>
    </div>
  );
}
