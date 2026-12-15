import type { NextConfig } from "next";
import { pages } from "./config/pages";

const nextConfig: NextConfig = {
  logging: { browserToTerminal: false },
  async rewrites() {
    return [
      ...pages.map(({ path }) => ({ source: path, destination: "/studio" + path })),
      { source: "/journal/:slug", destination: "/studio/journal/:slug" },
      // Projects are added from the dashboard, so their addresses are not known here.
      { source: "/portfolio/:slug", destination: "/studio/portfolio/:slug" },
    ];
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
