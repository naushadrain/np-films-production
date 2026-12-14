/** Homepage hero slides: cached public reads, uncached studio reads. */
import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { homeSlide, type HomeSlide } from "@/db/schema";

export const HOME_SLIDES_TAG = "home-slides";

/** What the public hero needs. Kept serializable for the client slider. */
export type PublicSlide = Pick<
  HomeSlide,
  "id" | "imageUrl" | "imageAlt" | "label" | "kicker" | "title" | "titleAccent" | "description" | "ctaLabel" | "ctaHref"
>;

/** Shown when the table is empty or the database is unreachable, so the homepage never renders blank. */
const fallback: PublicSlide[] = [
  {
    id: "fallback",
    imageUrl: "/home/arati-rabin.webp",
    imageAlt: "Rabin kissing Arati on the forehead",
    label: "Arati & Rabin",
    kicker: "Dallas, Texas — Photography & Cinematography",
    title: "Stories that",
    titleAccent: "live forever.",
    description:
      "Capturing the moments you feel, the people you love, and the memories you never want to forget.",
    ctaLabel: "Explore Our Work",
    ctaHref: "/portfolio",
  },
];

export async function publishedSlides(): Promise<PublicSlide[]> {
  "use cache";
  cacheTag(HOME_SLIDES_TAG);
  try {
    const rows = await getDb()
      .select({
        id: homeSlide.id,
        imageUrl: homeSlide.imageUrl,
        imageAlt: homeSlide.imageAlt,
        label: homeSlide.label,
        kicker: homeSlide.kicker,
        title: homeSlide.title,
        titleAccent: homeSlide.titleAccent,
        description: homeSlide.description,
        ctaLabel: homeSlide.ctaLabel,
        ctaHref: homeSlide.ctaHref,
      })
      .from(homeSlide)
      .where(eq(homeSlide.published, true))
      .orderBy(asc(homeSlide.position), asc(homeSlide.createdAt));
    cacheLife("days");
    return rows.length ? rows : fallback;
  } catch {
    // Retry soon instead of pinning the fallback for days.
    cacheLife("minutes");
    return fallback;
  }
}

/** Every slide, for the studio editor. */
export async function allSlides() {
  return getDb()
    .select()
    .from(homeSlide)
    .orderBy(asc(homeSlide.position), asc(homeSlide.createdAt));
}
