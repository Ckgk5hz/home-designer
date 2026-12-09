import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
