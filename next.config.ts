import type { NextConfig } from "next";
import { pages } from "./config/pages";

// Read from disk while a PDF is generated, so file tracing cannot find them.
const pdfAssets = ["./node_modules/@fontsource/noto-sans-devanagari/files/*400-normal.woff", "./public/brand/np-films-ink.webp"];

const nextConfig: NextConfig = {
  output: process.env.FLY_STANDALONE === "1" ? "standalone" : undefined,
  serverExternalPackages: ["pdfkit", "nodemailer"],
  outputFileTracingIncludes: {
    "/api/admin/invoices/pdf": pdfAssets,
    "/api/admin/payslips/*/pdf": pdfAssets,
  },
  logging: { browserToTerminal: false },
  async rewrites() {
    return [
      ...pages.map(({ path }) => ({ source: path, destination: "/studio" + path })),
      { source: "/gallery/:slug", destination: "/studio/gallery/:slug" },
      { source: "/films/:slug", destination: "/studio/films/:slug" },
      { source: "/services/:slug", destination: "/studio/services/:slug" },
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
