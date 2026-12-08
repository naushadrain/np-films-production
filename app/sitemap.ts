import type { MetadataRoute } from "next";
import { pages, homeInfo } from "@/config/pages";
import { origin } from "@/config/seo";
export default function sitemap(): MetadataRoute.Sitemap {
  return origin
    ? [homeInfo, ...pages].filter((p) => !p.noindex).map((p) => ({ url: origin + p.path }))
    : [];
}
