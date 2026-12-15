import type { MetadataRoute } from "next";
import { pages, homeInfo } from "@/config/pages";
import { origin } from "@/config/seo";
import { publishedProjects } from "@/lib/portfolio";
import { publishedStories } from "@/lib/journal";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!origin) return [];
  const [projects, stories] = await Promise.all([publishedProjects(), publishedStories()]);
  return [
    ...[homeInfo, ...pages].filter((p) => !p.noindex).map((p) => p.path),
    ...stories.map((story) => "/journal/" + story.slug),
    ...projects.map((p) => "/portfolio/" + p.slug),
  ].map((path) => ({ url: origin + path }));
}
