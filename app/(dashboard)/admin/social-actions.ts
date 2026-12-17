"use server";

import { and, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { socialLabels, socialPlatforms, type SocialPlatform } from "@/config/site";
import { authDb } from "@/db/auth-client";
import { audit, socialLink } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { SOCIAL_LINKS_TAG } from "@/lib/social-links";

import { isSocialUrl } from "@/config/social-links";

export async function setSocialVisibility(platform: SocialPlatform, url: string, enabled: boolean) {
  const actor = await requirePermission("cms.manage");
  if (!z.enum(socialPlatforms).safeParse(platform).success || typeof enabled !== "boolean" || typeof url !== "string" || !url)
    return { ok: false, message: "Choose a saved profile and its visibility." };
  const updated = await authDb().transaction(async tx => {
    const [row] = await tx.update(socialLink).set({ enabled })
      .where(and(eq(socialLink.platform, platform), eq(socialLink.url, url)))
      .returning({ platform: socialLink.platform });
    if (!row) return false;
    await tx.insert(audit).values({ actorId: actor.user.id, event: "cms.social_link." + platform + (enabled ? ".enabled" : ".disabled") });
    return true;
  });
  if (!updated) return { ok: false, message: "This profile changed. Reload and try again." };
  updateTag(SOCIAL_LINKS_TAG);
  return { ok: true, message: socialLabels[platform] + (enabled ? " enabled." : " disabled.") };
}

export async function saveSocialLink(platform: SocialPlatform, input: string) {
  const actor = await requirePermission("cms.manage");
  if (!z.enum(socialPlatforms).safeParse(platform).success || typeof input !== "string")
    return { ok: false, message: "Choose a supported social platform." };
  const value = input.trim();
  if (value && !isSocialUrl(platform, value))
    return { ok: false, message: "Enter a valid HTTPS link for " + socialLabels[platform] + "." };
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
