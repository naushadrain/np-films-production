import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { eq } from "drizzle-orm";
import type { SocialProfiles, StudioProfiles } from "@/config/site";
import { getDb } from "@/db";
import { socialLink } from "@/db/schema";

export const SOCIAL_LINKS_TAG = "social-links";

export async function studioSocialLinks(): Promise<StudioProfiles> {
  const rows = await getDb().select().from(socialLink);
  return Object.fromEntries(
    rows.map(({ platform, url, enabled }) => [platform, { url, enabled }]),
  );
}

export async function publicSocialLinks(): Promise<SocialProfiles> {
  "use cache";
  cacheTag(SOCIAL_LINKS_TAG);
  try {
    const rows = await getDb()
      .select({ platform: socialLink.platform, url: socialLink.url })
      .from(socialLink)
      .where(eq(socialLink.enabled, true));
    cacheLife("days");
    return Object.fromEntries(rows.map(({ platform, url }) => [platform, url]));
  } catch {
    cacheLife("minutes");
    return {};
  }
}
