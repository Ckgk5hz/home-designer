import type { MetadataRoute } from "next";

/** Lets the editor be installed to a phone or desktop home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Home Designer",
    short_name: "Home",
    description: "Design your home together, in 3D.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#f97316",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
