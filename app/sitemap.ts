import type { MetadataRoute } from "next";
import {pages} from "@/config/pages";
import { origin } from "@/config/seo";
import { publishedProjects } from "@/lib/portfolio";
import {publicEntries} from "@/lib/content";
import {listed,catalogPaths} from "@/config/content";
import { publishedStories } from "@/lib/journal";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!origin) return [];
  const [projects, stories,entries] = await Promise.all([publishedProjects(), publishedStories(),publicEntries()]);
  const excluded=new Set([...pages.filter(p=>p.noindex).map(p=>p.path),...listed(entries,"seo").filter(s=>s.noindex).map(s=>s.href)]);
  return ["/",...catalogPaths(entries),
    ...stories.map((story) => "/journal/" + story.slug),
    ...projects.map((p) => "/portfolio/" + p.slug),
  ].filter(path=>!excluded.has(path)).map((path) => ({ url: origin + path }));
}
