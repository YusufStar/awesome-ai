import type { NextConfig } from "next";

// Static export for Cloudflare Pages: `next build` writes plain files to `out/`.
// Cache Components and Partial Prefetching need a server, so they stay off.
// Export mode is on for builds only: in `next dev` it turns an unknown URL into a
// runtime error instead of the 404 page.
const nextConfig: NextConfig = {
  output: process.env.NODE_ENV === "production" ? "export" : undefined,
  images: { unoptimized: true },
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
