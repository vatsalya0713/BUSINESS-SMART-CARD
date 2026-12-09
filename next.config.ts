import type { NextConfig } from "next";

/**
 * Phase 1 note: `cacheComponents` / `partialPrefetching` are intentionally
 * disabled. The Phase 1 frontend is driven by typed mock services and static
 * rendering. Cache Components (PPR + Activity-preserved routes) will be
 * evaluated in Phase 2 once real data sources (Supabase) are introduced.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  experimental: {
    turbopackPluginRuntimeStrategy: "forceWorkerThreads",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
