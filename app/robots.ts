import type { MetadataRoute } from "next";
import { origin } from "@/config/seo";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: origin ? ["/admin", "/api/", "/client-gallery", "/booking/confirmation"] : "/",
    },
    sitemap: origin ? origin + "/sitemap.xml" : undefined,
  };
}
