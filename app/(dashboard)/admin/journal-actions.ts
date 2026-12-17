"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { frames } from "@/components/home/Photo";
import { publicEntries } from "@/lib/content";
import {listed} from "@/config/content";
import { getDb } from "@/db";
import { journalStory, type Story } from "@/db/schema";
import { authDb } from "@/db/auth-client";
import { requirePermission } from "@/lib/auth/access";
import { writeAudit } from "@/lib/auth/store";
import { JOURNAL_TAG } from "@/lib/journal";

const shortText = z.string().trim().min(1).max(160);
const slugName = z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens for the address.");
const fields = z.object({
  slug: slugName,
  title: shortText,
  category: shortText,
  intro: z.string().trim().min(1).max(500),
  frame: z.enum(Object.keys(frames) as [Story["frame"], ...Story["frame"][]]),
  service: slugName.or(z.literal("")),
  date: z.iso.date(),
  sections: z.array(z.tuple([shortText, z.string().trim().min(1).max(10000)])).min(1).max(50),
  published: z.boolean(),
});

export async function saveStory(input: Story, create: boolean) {
  const actor = await requirePermission("cms.manage");
  const parsed = fields.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { slug, ...values } = parsed.data;
  if(values.service&&!listed(await publicEntries(),"service").some(s=>s.slug===values.service))return {error:"Select a published service or all services."};
  const db = getDb();
  const rows = create
    ? await db.insert(journalStory).values(parsed.data).onConflictDoNothing().returning({slug: journalStory.slug})
    : await db.update(journalStory).set(values).where(eq(journalStory.slug, slug)).returning({slug: journalStory.slug});
  if (!rows.length) return { error: create ? "That address is in use. Choose another." : "This story was deleted." };
  updateTag(JOURNAL_TAG);
  await writeAudit(authDb(), "cms.journal.saved", actor.user.id);
  return { success: true };
}

export async function deleteStory(slug: string) {
  const actor = await requirePermission("cms.manage");
  if (!slugName.safeParse(slug).success) return { error: "Invalid story address." };
  await getDb().delete(journalStory).where(eq(journalStory.slug, slug));
  updateTag(JOURNAL_TAG);
  await writeAudit(authDb(), "cms.journal.deleted", actor.user.id);
  return { success: true };
}
