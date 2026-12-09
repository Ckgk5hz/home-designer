"use client";

import { createJSONStorage, type StateStorage } from "zustand/middleware";

/**
 * localStorage, written at most once every `delay` ms. Dragging a sofa changes the store on every
 * pointer move; serialising the whole home each time would stall the frame. Pending writes are
 * flushed when the tab is hidden or closed, so nothing is lost.
 */
function debouncedLocalStorage(delay = 400): StateStorage {
  const pending = new Map<string, string>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    for (const [k, v] of pending) {
      try {
        localStorage.setItem(k, v);
      } catch {
        // Storage full or blocked (private mode): keep working in memory.
      }
    }
    pending.clear();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }

  return {
    getItem: (k) => pending.get(k) ?? localStorage.getItem(k),
    setItem: (k, v) => {
      pending.set(k, v);
      if (!timer) timer = setTimeout(flush, delay);
    },
    removeItem: (k) => {
      pending.delete(k);
      localStorage.removeItem(k);
    },
  };
}

export const persistStorage = createJSONStorage(() => debouncedLocalStorage());
