/** Portfolio projects: cached public reads, uncached studio reads. */
import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { portfolioProject as table } from "@/db/schema";
import { sampleProjects, type PortfolioProject } from "@/config/portfolio";

export const PORTFOLIO_TAG = "portfolio";

const columns = {
  id: table.id,
  slug: table.slug,
  title: table.title,
  category: table.category,
  summary: table.summary,
  description: table.description,
  images: table.images,
  position: table.position,
  published: table.published,
};

export async function publishedProjects(): Promise<PortfolioProject[]> {
  "use cache";
  cacheTag(PORTFOLIO_TAG);
  try {
    const rows = await getDb()
      .select(columns)
      .from(table)
      .where(eq(table.published, true))
      .orderBy(asc(table.position), asc(table.createdAt));
    cacheLife("days");
    return rows;
  } catch {
    // Retry soon instead of pinning the samples for days.
    cacheLife("minutes");
    return sampleProjects;
  }
}

/** Every project including hidden ones, for the studio editor. */
export async function allProjects(): Promise<PortfolioProject[]> {
  return getDb().select(columns).from(table).orderBy(asc(table.position), asc(table.createdAt));
}
