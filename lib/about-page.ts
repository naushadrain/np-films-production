/** About Us content: cached public read, uncached studio read. */
import "server-only";
import { eq, getTableColumns } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { aboutPage, type AboutPage } from "@/db/schema";

export const ABOUT_PAGE_TAG = "about-page";

export type AboutContent = Omit<AboutPage, "id" | "updatedAt">;

/** Shown if the row is missing or the database is unreachable. Mirrors the seeded content. */
export const aboutFallback: AboutContent = {
  heroLabel: "Behind the frame",
  heroTitle: "Meet Nikesh Shrestha.",
  heroDescription:
    "Meet the photographer and cinematic storyteller from Nepal behind NP Films Production in Dallas.",
  heroImageUrl: "/home/camera.jpg",
  heroImageAlt: "A studio camera and lens against a pale backdrop",
  introHeading: "Founder, Photographer & Cinematic Storyteller.",
  introBody:
    "From Nepal to Dallas, Texas, Nikesh Shrestha brings a personal eye to the people in front of his camera. He founded NP Films Production to preserve the sound of a promise, the expression before a laugh, and the feeling of being together.",
  featureImageUrl: "/home/camera.jpg",
  featureImageAlt: "A studio camera and lens against a pale backdrop",
  featureCaption: "Behind the frame · Editorial still life",
  featureHeading: "A little less posing. A little more you.",
  featureBody:
    "The studio’s mission is to capture genuine emotion in photographs and films. Its vision is a studio people return to for honest storytelling and a thoughtful experience from the first conversation to the final edit.",
  valuesHeading: "What guides the work",
  valuesBody:
    "Authenticity and creativity begin with listening. Clear communication, professional preparation, and attention to detail make space for meaningful connections and a collection that feels personal to its owner.",
  portfolioHeading: "Explore the visual approach",
  linkLabel: "Follow the client experience",
  linkHref: "/experience",
};

export async function aboutContent(): Promise<AboutContent> {
  "use cache";
  cacheTag(ABOUT_PAGE_TAG);
  try {
    const row = await studioAbout();
    cacheLife("days");
    return row ?? aboutFallback;
  } catch {
    cacheLife("minutes");
    return aboutFallback;
  }
}

/** The stored row without id/timestamp, or undefined if it has not been created. */
export async function studioAbout(): Promise<AboutContent | undefined> {
  // Everything except the row id and timestamp.
  const { id, updatedAt, ...columns } = getTableColumns(aboutPage);
  void id;
  void updatedAt;
  const [row] = await getDb().select(columns).from(aboutPage).where(eq(aboutPage.id, 1));
  return row;
}

/** Split text into paragraphs on blank lines. */
export const paragraphs = (text: string) =>
  text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
