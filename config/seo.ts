import type { Metadata } from "next";
import { site } from "./site";
import type { PageInfo } from "./pages";

export const origin = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : undefined;
export function metadataFor(info: PageInfo): Metadata {
  const title = info.title + " | " + site.name;
  const image = info.image ?? "/home/" + info.frame + ".jpg";
  return {
    title,
    description: info.description,
    alternates: origin ? { canonical: origin + info.path } : undefined,
    robots: info.noindex || !origin ? { index: false, follow: !info.noindex } : undefined,
    openGraph: {
      title,
      description: info.description,
      siteName: site.name,
      type: info.path.startsWith("/journal/") ? "article" : "website",
      url: origin && origin + info.path,
      images: origin ? [origin + image] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: info.description,
      images: origin ? [origin + image] : [],
    },
  };
}
