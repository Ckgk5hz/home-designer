"use client";

import dynamic from "next/dynamic";

/** Loads the 3D viewer on the client only, after the page's text is already on screen. */
const ProductViewer = dynamic(() => import("./ProductViewer"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-stone-500">Loading 3D…</div>,
});

export default function ProductStage({ defId }: { defId: string }) {
  return <ProductViewer defId={defId} />;
}
