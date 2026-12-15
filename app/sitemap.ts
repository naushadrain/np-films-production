import type { MetadataRoute } from "next";
import { pages, homeInfo } from "@/config/pages";
import { origin } from "@/config/seo";
import { publishedProjects } from "@/lib/portfolio";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!origin) return [];
  const projects = await publishedProjects();
  return [
    ...[homeInfo, ...pages].filter((p) => !p.noindex).map((p) => p.path),
    ...projects.map((p) => "/portfolio/" + p.slug),
  ].map((path) => ({ url: origin + path }));
}
