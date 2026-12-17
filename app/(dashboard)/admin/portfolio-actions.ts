"use server";
/** Studio edits to portfolio projects. Every change refreshes the public pages immediately. */
import { eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { categories } from "@/config/editorial";
import type { PortfolioProject } from "@/config/portfolio";
import { getDb } from "@/db";
import { authDb } from "@/db/auth-client";
import { portfolioProject as table } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { writeAudit } from "@/lib/auth/store";
import { PORTFOLIO_TAG, allProjects } from "@/lib/portfolio";
import { cleanRichText } from "@/lib/rich-text";
import { removeUpload, storedImage } from "@/lib/uploads";

const projectInput = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(1, "Add a project title.").max(100),
  category: z.string().refine((c) => categories.includes(c), "Choose a category."),
  summary: z.string().trim().max(300),
  description: z.string().max(20000, "The description is too long.").transform(cleanRichText),
  images: z
    .array(
      z.object({
        url: storedImage.refine((u) => /^\/(?:home|media\/(?:portfolio|library|editorial|gallery))\//.test(u), "Upload an image."),
        alt: z.string().trim().max(200),
      }),
    )
    .min(1, "Upload at least one photo.")
    .max(60, "Use up to 60 photos per project."),
  published: z.boolean(),
});
export type ProjectInput = z.input<typeof projectInput>;
type Result = { ok: true; projects: PortfolioProject[] } | { ok: false; error: string };

async function done(event: string, actorId: string): Promise<Result> {
  updateTag(PORTFOLIO_TAG);
  await writeAudit(authDb(), event, actorId);
  return { ok: true, projects: await allProjects() };
}

/** Delete uploaded files no project shows any more. */
async function releaseImages(urls: string[]) {
  if (!urls.length) return;
  const rows = await getDb().select({ images: table.images }).from(table);
  const used = new Set(rows.flatMap((row) => row.images.map((image) => image.url)));
  await Promise.all(urls.filter((url) => !used.has(url)).map(url=>removeUpload(url)));
}

/** A readable, unused address. Category names are reserved because they share /portfolio/<slug>. */
async function freeSlug(title: string) {
  const base =
    title
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[̀-ͯ'’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 60)
      .replace(/^-+|-+$/g, "") || "project";
  const rows = await getDb().select({ slug: table.slug }).from(table);
  const taken = new Set([...categories, ...rows.map((row) => row.slug)]);
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function saveProject(input: ProjectInput): Promise<Result> {
  const actor = await requirePermission("cms.manage");
  const parsed = projectInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const db = getDb();
  if (id) {
    const [previous] = await db.select({ images: table.images }).from(table).where(eq(table.id, id));
    if (!previous) return { ok: false, error: "This project no longer exists." };
    await db.update(table).set(values).where(eq(table.id, id));
    const kept = new Set(values.images.map((image) => image.url));
    await releaseImages(previous.images.map((image) => image.url).filter((url) => !kept.has(url)));
  } else {
    const [{ next }] = await db
      .select({ next: sql<number>`coalesce(max(${table.position}) + 1, 0)::int` })
      .from(table);
    await db.insert(table).values({ ...values, slug: await freeSlug(values.title), position: next });
  }
  return done("cms.portfolio.saved", actor.user.id);
}

export async function deleteProject(id: string): Promise<Result> {
  const actor = await requirePermission("cms.manage");
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid project." };
  const [removed] = await getDb().delete(table).where(eq(table.id, id)).returning({ images: table.images });
  if (removed) await releaseImages(removed.images.map((image) => image.url));
  return done("cms.portfolio.deleted", actor.user.id);
}

/** Persist a full ordering, as the editor shows it after a move. */
export async function reorderProjects(ids: string[]): Promise<Result> {
  const actor = await requirePermission("cms.manage");
  if (!z.array(z.uuid()).max(500).safeParse(ids).success) return { ok: false, error: "Invalid order." };
  const db = getDb();
  await Promise.all(ids.map((id, position) => db.update(table).set({ position }).where(eq(table.id, id))));
  return done("cms.portfolio.reordered", actor.user.id);
}
