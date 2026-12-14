"use server";
/** Studio edits to the About Us page. Saving refreshes the public page immediately. */
import { sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { authDb } from "@/db/auth-client";
import { aboutPage } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { writeAudit } from "@/lib/auth/store";
import { ABOUT_PAGE_TAG, studioAbout, type AboutContent } from "@/lib/about-page";
import { removeUpload, storedImage } from "@/lib/uploads";

const line = (max: number, name: string) => z.string().trim().min(1, `Add ${name}.`).max(max);
const optional = (max: number) => z.string().trim().max(max);
const link = optional(300).refine(
  (v) => v === "" || /^\/(?!\/)/.test(v) || /^https:\/\//.test(v),
  "Use a /path or https:// link.",
);

const aboutInput = z.object({
  heroLabel: line(60, "a small heading"),
  heroTitle: line(120, "a page title"),
  heroDescription: line(300, "a page description"),
  heroImageUrl: storedImage,
  heroImageAlt: optional(200),
  introHeading: line(120, "an introduction heading"),
  introBody: line(4000, "introduction text"),
  featureImageUrl: storedImage,
  featureImageAlt: optional(200),
  featureCaption: optional(120),
  featureHeading: line(120, "a feature heading"),
  featureBody: line(4000, "feature text"),
  valuesHeading: line(120, "a values heading"),
  valuesBody: line(4000, "values text"),
  portfolioHeading: optional(120),
  linkLabel: optional(60),
  linkHref: link,
}) satisfies z.ZodType<AboutContent>;

export type AboutInput = z.input<typeof aboutInput>;
type Result = { ok: true; about: AboutContent } | { ok: false; error: string };

export async function saveAbout(input: AboutInput): Promise<Result> {
  const actor = await requirePermission("cms.manage");
  const parsed = aboutInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const values = parsed.data;
  const previous = await studioAbout();
  await getDb()
    .insert(aboutPage)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: aboutPage.id, set: { ...values, updatedAt: sql`now()` } });
  // Delete replaced uploads that no field still uses.
  const kept = new Set([values.heroImageUrl, values.featureImageUrl]);
  for (const url of new Set([previous?.heroImageUrl, previous?.featureImageUrl]))
    if (url && !kept.has(url)) await removeUpload(url);
  updateTag(ABOUT_PAGE_TAG);
  await writeAudit(authDb(), "cms.about_page.saved", actor.user.id);
  return { ok: true, about: values };
}
