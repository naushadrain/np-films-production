import type { NextConfig } from "next";
import { pages } from "./config/pages";

const nextConfig: NextConfig = {
  logging: { browserToTerminal: false },
  async rewrites() {
    return pages.map(({ path }) => ({ source: path, destination: "/studio" + path }));
  },
  async redirects() {
    return [{ source: "/studio/:path*", destination: "/:path*", permanent: false }];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
