import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Camera, mic and location are never used; clipboard is, for share links.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), clipboard-write=(self)" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  reactStrictMode: true,
  experimental: {
    // Import only the pieces of these large libraries that are used.
    optimizePackageImports: ["@react-three/drei", "@react-three/postprocessing", "postprocessing"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Scanned models and their thumbnails never change under the same name: cache them for a year.
      { source: "/models/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/thumbs/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
  webpack: (config) => {
    // transformers.js runs in the browser here; keep its Node-only backends out of the bundle.
    config.resolve.alias = {
      ...config.resolve.alias,
      sharp$: false,
      "onnxruntime-node$": false,
    };
    return config;
  },
};

export default nextConfig;
