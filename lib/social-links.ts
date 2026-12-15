import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { SocialProfiles } from "@/config/site";
import { getDb } from "@/db";
import { socialLink } from "@/db/schema";

export const SOCIAL_LINKS_TAG = "social-links";

export async function studioSocialLinks(): Promise<SocialProfiles> {
  const rows = await getDb().select().from(socialLink);
  return Object.fromEntries(rows.map(({ platform, url }) => [platform, url]));
}

export async function publicSocialLinks(): Promise<SocialProfiles> {
  "use cache";
  cacheTag(SOCIAL_LINKS_TAG);
  try {
    const links = await studioSocialLinks();
    cacheLife("days");
    return links;
  } catch {
    cacheLife("minutes");
    return {};
  }
}
