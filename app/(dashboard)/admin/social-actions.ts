"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { socialLabels, socialPlatforms, type SocialPlatform } from "@/config/site";
import { authDb } from "@/db/auth-client";
import { audit, socialLink } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { SOCIAL_LINKS_TAG } from "@/lib/social-links";

const hosts: Record<SocialPlatform, string[]> = {
  instagramUSA: ["instagram.com"],
  instagramNepal: ["instagram.com"],
  facebook: ["facebook.com", "fb.com", "fb.me"],
  twitter: ["x.com", "twitter.com"],
  tiktok: ["tiktok.com"],
  youtube: ["youtube.com", "youtu.be"],
};

export async function saveSocialLink(platform: SocialPlatform, input: string) {
  const actor = await requirePermission("cms.manage");
  if (!z.enum(socialPlatforms).safeParse(platform).success || typeof input !== "string")
    return { ok: false, message: "Choose a supported social platform." };
  const value = input.trim();
  if (value) {
    const url = URL.canParse(value) ? new URL(value) : null;
    if (!url || value.length > 2048 || !/^https:\/\//i.test(value) || /[\s\\]/.test(value) || url.username || url.password ||
      url.port || !hosts[platform].some(host => url.hostname === host || url.hostname.endsWith("." + host)))
      return { ok: false, message: "Enter a valid HTTPS link for " + socialLabels[platform] + "." };
  }
  await authDb().transaction(async tx => {
    if (value) {
      await tx.insert(socialLink).values({ platform, url: value })
        .onConflictDoUpdate({ target: socialLink.platform, set: { url: value } });
    } else {
      await tx.delete(socialLink).where(eq(socialLink.platform, platform));
    }
    await tx.insert(audit).values({ actorId: actor.user.id, event: "cms.social_link." + (value ? "saved" : "removed") });
  });
  updateTag(SOCIAL_LINKS_TAG);
  return { ok: true, message: socialLabels[platform] + (value ? " link saved." : " link removed.") };
}
