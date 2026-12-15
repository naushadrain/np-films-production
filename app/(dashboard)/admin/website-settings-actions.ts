"use server";

import { and, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { authDb } from "@/db/auth-client";
import { audit, websiteSettings as table } from "@/db/schema";
import { websiteSettingsInput, type WebsiteSettings } from "@/config/website-settings";
import { requirePermission } from "@/lib/auth/access";
import { WEBSITE_SETTINGS_TAG } from "@/lib/website-settings";

export async function publishWebsiteSettings(input: WebsiteSettings, revision: number) {
  const actor = await requirePermission("settings.manage");
  const parsed = websiteSettingsInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message } as const;
  if (!Number.isSafeInteger(revision) || revision < 0) return { ok: false, message: "Invalid settings revision." } as const;
  const next = revision + 1;
  const saved = await authDb().transaction(async tx => {
    const values = { ...parsed.data, revision: next };
    const result = revision === 0
      ? await tx.insert(table).values({ id: 1, ...values }).onConflictDoNothing().returning({ id: table.id })
      : await tx.update(table).set(values).where(and(eq(table.id, 1), eq(table.revision, revision))).returning({ id: table.id });
    if (!result.length) return false;
    await tx.insert(audit).values({ actorId: actor.user.id, event: "settings.website.published" });
    return true;
  });
  if (!saved) return { ok: false, message: "Another administrator published changes. Reload this page before publishing." } as const;
  updateTag(WEBSITE_SETTINGS_TAG);
  return { ok: true, message: "Website settings published.", snapshot: { revision: next, values: parsed.data } } as const;
}
