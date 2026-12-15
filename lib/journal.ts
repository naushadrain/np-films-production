import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { journalStory as story } from "@/db/schema";

export const JOURNAL_TAG = "journal-stories";

export function allStories() {
  return getDb().select().from(story).orderBy(desc(story.date), asc(story.slug));
}

export async function publishedStories() {
  "use cache";
  cacheTag(JOURNAL_TAG);
  try {
    const stories = await getDb().select().from(story).where(eq(story.published, true))
      .orderBy(desc(story.date), asc(story.slug));
    cacheLife("days");
    return stories;
  } catch {
    cacheLife("minutes");
    return [];
  }
}
