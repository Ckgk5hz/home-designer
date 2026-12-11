import { create } from "zustand";

/** Which big panels are open. Not saved: they start closed. */
interface UI {
  catalogue: boolean;
  /** The furniture checker, optionally opened on an IKEA product and colour. */
  checker: null | { productId?: string; variant?: number };
  openCatalogue: (open: boolean) => void;
  openChecker: (c: UI["checker"]) => void;
}

export const useUI = create<UI>((set) => ({
  catalogue: false,
  checker: null,
  openCatalogue: (catalogue) => set({ catalogue }),
  openChecker: (checker) => set({ checker, catalogue: false }),
}));
