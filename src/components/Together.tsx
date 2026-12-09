"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PERSON_COLORS, useStore } from "@/lib/store";
import type { Person, Vote } from "@/lib/types";

const EMPTY: Record<string, Vote> = {};

export function Avatar({ person, size = 24, ring = false }: { person?: Person; size?: number; ring?: boolean }) {
  const name = person?.name ?? "?";
  return (
    <span
      title={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${ring ? "ring-2 ring-stone-900 ring-offset-2" : ""}`}
      style={{ width: size, height: size, background: person?.color ?? "#999", fontSize: size * 0.45 }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** Who loved and who vetoed something. */
export function useVotes(targetId: string) {
  const votes = useStore((s) => s.votes[targetId] ?? EMPTY);
  const people = useStore((s) => s.people);
  return useMemo(() => {
    const loves = people.filter((p) => votes[p.id] === "love");
    const vetoes = people.filter((p) => votes[p.id] === "veto");
    return { loves, vetoes };
  }, [votes, people]);
}

/** The header switcher: who is designing on this screen, and the list of people. */
export function PeopleSwitcher() {
  const people = useStore((s) => s.people);
  const me = useStore((s) => s.me);
  const setMe = useStore((s) => s.setMe);
  const update = useStore((s) => s.updatePerson);
  const add = useStore((s) => s.addPerson);
  const remove = useStore((s) => s.removePerson);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  const current = people.find((p) => p.id === me);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm text-stone-600 hover:bg-stone-100" aria-label="Who's designing">
        <span className="flex -space-x-1.5">
          {people.map((p) => (
            <Avatar key={p.id} person={p} size={24} ring={p.id === me} />
          ))}
        </span>
        <span className="hidden lg:inline">
          as <b className="text-stone-800">{current?.name}</b>
        </span>
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-30 w-72 rounded-xl border border-stone-200 bg-white p-3 shadow-xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">Designing together</p>
          <div className="flex flex-col gap-2">
            {people.map((p) => (
              <div key={p.id} className={`flex items-center gap-2 rounded-lg p-1.5 ${p.id === me ? "bg-orange-50" : ""}`}>
                <button onClick={() => setMe(p.id)} title={`Design as ${p.name}`}>
                  <Avatar person={p} size={28} ring={p.id === me} />
                </button>
                <input
                  value={p.name}
                  onChange={(e) => update(p.id, { name: e.target.value.slice(0, 24) })}
                  className="min-w-0 flex-1 rounded-md border border-stone-200 px-2 py-1 text-sm outline-none focus:border-orange-400"
                />
                <div className="flex gap-0.5">
                  {PERSON_COLORS.slice(0, 4).map((c) => (
                    <button
                      key={c}
                      aria-label={`Colour ${c}`}
                      onClick={() => update(p.id, { color: c })}
                      className={`h-3.5 w-3.5 rounded-full ${p.color === c ? "ring-2 ring-stone-400" : ""}`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
                {people.length > 1 && (
                  <button onClick={() => remove(p.id)} className="px-1 text-stone-400 hover:text-red-500" aria-label={`Remove ${p.name}`}>
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <button onClick={add} className="text-sm text-orange-600 hover:underline">
              + Add someone
            </button>
            <span className="text-xs text-stone-400">Tap a face to switch</span>
          </div>
        </div>
      )}
    </div>
  );
}

function VoteButton({ kind, targetId, compact }: { kind: Vote; targetId: string; compact?: boolean }) {
  const vote = useStore((s) => s.vote);
  const mine = useStore((s) => s.votes[targetId]?.[s.me]);
  const { loves, vetoes } = useVotes(targetId);
  const who = kind === "love" ? loves : vetoes;
  const on = mine === kind;
  const love = kind === "love";
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        vote(targetId, kind);
      }}
      title={love ? "Love it" : "Veto: not for our home"}
      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm transition ${
        on ? (love ? "border-pink-300 bg-pink-50 text-pink-700" : "border-red-300 bg-red-50 text-red-700") : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
      } ${compact ? "px-1.5 py-0.5 text-xs" : ""}`}
    >
      <span aria-hidden>{love ? "♥" : "✋"}</span>
      {!compact && <span>{love ? "Love" : "Veto"}</span>}
      {who.length > 0 && (
        <span className="flex -space-x-1">
          {who.map((p) => (
            <Avatar key={p.id} person={p} size={compact ? 14 : 18} />
          ))}
        </span>
      )}
    </button>
  );
}

export function VoteBar({ targetId, compact = false }: { targetId: string; compact?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <VoteButton kind="love" targetId={targetId} compact={compact} />
      <VoteButton kind="veto" targetId={targetId} compact={compact} />
    </div>
  );
}

function timeAgo(at: number) {
  const s = Math.round((Date.now() - at) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return new Date(at).toLocaleDateString();
}

export function CommentThread({ targetId }: { targetId: string }) {
  const all = useStore((s) => s.comments);
  const people = useStore((s) => s.people);
  const me = useStore((s) => s.me);
  const add = useStore((s) => s.addComment);
  const del = useStore((s) => s.deleteComment);
  const comments = useMemo(() => all.filter((c) => c.targetId === targetId), [all, targetId]);
  const [text, setText] = useState("");
  const send = () => {
    add(targetId, text);
    setText("");
  };
  return (
    <div className="flex flex-col gap-2">
      {comments.map((c) => {
        const who = people.find((p) => p.id === c.authorId);
        return (
          <div key={c.id} className="group flex gap-2">
            <Avatar person={who} size={22} />
            <div className="min-w-0 flex-1 rounded-lg bg-stone-50 px-2.5 py-1.5">
              <p className="text-xs text-stone-400">
                <b className="text-stone-700">{who?.name ?? "Someone"}</b> · {timeAgo(c.at)}
                {c.authorId === me && (
                  <button onClick={() => del(c.id)} className="ml-2 hidden text-stone-400 hover:text-red-500 group-hover:inline">
                    delete
                  </button>
                )}
              </p>
              <p className="whitespace-pre-wrap break-words text-sm text-stone-800">{c.text}</p>
            </div>
          </div>
        );
      })}
      <div className="flex gap-2">
        <Avatar person={people.find((p) => p.id === me)} size={22} />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
          placeholder="Add a note…"
          className="min-w-0 flex-1 rounded-lg border border-stone-200 px-2.5 py-1 text-sm outline-none focus:border-orange-400"
        />
        {text.trim() && (
          <button onClick={send} className="rounded-lg bg-stone-900 px-2.5 text-sm text-white">
            Post
          </button>
        )}
      </div>
    </div>
  );
}

/** Love, veto and notes for a room, a piece of furniture or a find. */
export function TogetherSection({ targetId }: { targetId: string }) {
  const { vetoes } = useVotes(targetId);
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-stone-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-400">Together</h3>
        <VoteBar targetId={targetId} />
      </div>
      {vetoes.length > 0 && (
        <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
          {vetoes.map((p) => p.name).join(" and ")} vetoed this. It stays off the shopping list until the veto is lifted.
        </p>
      )}
      <CommentThread targetId={targetId} />
    </section>
  );
}
