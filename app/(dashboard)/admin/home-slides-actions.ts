"use server";
/** Studio edits to the homepage hero slider. Every change refreshes the public homepage cache. */
import { eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { authDb } from "@/db/auth-client";
import { homeSlide } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { writeAudit } from "@/lib/auth/store";
import { HOME_SLIDES_TAG, allSlides } from "@/lib/home-slides";
import { removeUpload, storedImage } from "@/lib/uploads";

const text = (max: number) => z.string().trim().max(max);
const slideInput = z.object({
  id: z.uuid().optional(),
  imageUrl: storedImage,
  imageAlt: text(200),
  label: text(40).min(1, "Add a short slide name."),
  kicker: text(80),
  title: text(80).min(1, "Add a heading."),
  titleAccent: text(80),
  description: text(300),
  ctaLabel: text(40),
  // Same-site path or an absolute https link.
  ctaHref: text(300).refine((v) => v === "" || /^\/(?!\/)/.test(v) || /^https:\/\//.test(v), "Use a /path or https:// link."),
  published: z.boolean(),
});
export type SlideInput = z.input<typeof slideInput>;
type Result = { ok: true; slides: Awaited<ReturnType<typeof allSlides>> } | { ok: false; error: string };

async function done(event: string, actorId: string): Promise<Result> {
  updateTag(HOME_SLIDES_TAG);
  await writeAudit(authDb(), event, actorId);
  return { ok: true, slides: await allSlides() };
}

/** Delete an uploaded file once no slide references it. */
async function releaseImage(url: string) {
  const [{ uses }] = await getDb()
    .select({ uses: sql<number>`count(*)::int` })
    .from(homeSlide)
    .where(eq(homeSlide.imageUrl, url));
  if (uses === 0) await removeUpload(url);
}

export async function saveSlide(input: SlideInput): Promise<Result> {
  const actor = await requirePermission("cms.manage");
  const parsed = slideInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const db = getDb();
  if (id) {
    const [previous] = await db.select({ imageUrl: homeSlide.imageUrl }).from(homeSlide).where(eq(homeSlide.id, id));
    if (!previous) return { ok: false, error: "This slide no longer exists." };
    await db.update(homeSlide).set(values).where(eq(homeSlide.id, id));
    if (previous.imageUrl !== values.imageUrl) await releaseImage(previous.imageUrl);
  } else {
    const [{ next }] = await db
      .select({ next: sql<number>`coalesce(max(${homeSlide.position}) + 1, 0)::int` })
      .from(homeSlide);
    await db.insert(homeSlide).values({ ...values, position: next });
  }
  return done("cms.home_slide.saved", actor.user.id);
}

export async function deleteSlide(id: string): Promise<Result> {
  const actor = await requirePermission("cms.manage");
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid slide." };
  const [removed] = await getDb().delete(homeSlide).where(eq(homeSlide.id, id)).returning({ imageUrl: homeSlide.imageUrl });
  if (removed) await releaseImage(removed.imageUrl);
  return done("cms.home_slide.deleted", actor.user.id);
}

/** Persist a full ordering, as the editor shows it after a move. */
export async function reorderSlides(ids: string[]): Promise<Result> {
  const actor = await requirePermission("cms.manage");
  if (!z.array(z.uuid()).max(100).safeParse(ids).success) return { ok: false, error: "Invalid order." };
  const db = getDb();
  // neon-http has no interactive transactions; positions are independent writes, batched together.
  await Promise.all(ids.map((id, position) => db.update(homeSlide).set({ position }).where(eq(homeSlide.id, id))));
  return done("cms.home_slide.reordered", actor.user.id);
}
