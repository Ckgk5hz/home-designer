import type { MetadataRoute } from "next";
import { BASE } from "@/lib/asset";

/** Lets the editor be installed to a phone or desktop home screen. */
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Home Designer",
    short_name: "Home",
    description: "Design your home together, in 3D.",
    start_url: `${BASE}/`,
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#f97316",
    icons: [
      { src: `${BASE}/icon`, sizes: "512x512", type: "image/png" },
      { src: `${BASE}/apple-icon`, sizes: "180x180", type: "image/png" },
    ],
  };
}
