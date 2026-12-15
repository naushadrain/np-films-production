import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { websiteSettings } from "@/db/schema";
import { defaultSettings, type SettingsSnapshot } from "@/config/website-settings";

export const WEBSITE_SETTINGS_TAG = "website-settings";

export async function studioSettings(): Promise<SettingsSnapshot> {
  const [row] = await getDb().select().from(websiteSettings).where(eq(websiteSettings.id, 1));
  if (!row) return { values: defaultSettings, revision: 0 };
  const { id, revision, ...values } = row;
  void id;
  return { values, revision };
}

export async function publicSettings() {
  "use cache";
  cacheTag(WEBSITE_SETTINGS_TAG);
  try {
    const { values } = await studioSettings();
    cacheLife("days");
    return values;
  } catch {
    cacheLife("minutes");
    return defaultSettings;
  }
}
