"use client";

import { useEffect } from "react";

/** Shown if the editor throws while rendering; your design is still saved in this browser. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="flex h-screen flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 className="text-lg font-semibold text-stone-800">Something went wrong</h1>
      <p className="max-w-md text-sm text-stone-600">Your design is saved in this browser. Try again, and if it keeps happening, reload the page.</p>
      <button onClick={reset} className="rounded-lg bg-stone-900 px-4 py-2 text-sm text-white">
        Try again
      </button>
    </main>
  );
}
