"use server";

import { and, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { authDb } from "@/db/auth-client";
import { audit, testimonial, type Testimonial } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { TESTIMONIALS_TAG } from "@/lib/testimonials";

const identity = z.object({ id: z.uuid(), revision: z.int().nonnegative() });
const fields = identity.extend({
  attribution: z.string().trim().min(1, "Enter the client attribution.").max(120),
  quote: z.string().trim().min(1, "Enter the client’s quote.").max(2000),
  position: z.int().min(0).max(9999),
  published: z.boolean(),
});

export async function saveTestimonial(input: Testimonial) {
  const actor = await requirePermission("cms.manage");
  const parsed = fields.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, revision, ...values } = parsed.data;
  const saved = await authDb().transaction(async tx => {
    const rows = revision === 0
      ? await tx.insert(testimonial).values({ id, ...values }).onConflictDoNothing().returning({ id: testimonial.id })
      : await tx.update(testimonial).set({ ...values, revision: revision + 1 })
          .where(and(eq(testimonial.id, id), eq(testimonial.revision, revision))).returning({ id: testimonial.id });
    if (!rows.length) return false;
    await tx.insert(audit).values({ actorId: actor.user.id, event: "cms.testimonial.saved" });
    return true;
  });
  if (!saved) return { ok: false, message: "This testimonial changed. Reload to see the latest version." };
  updateTag(TESTIMONIALS_TAG);
  return { ok: true, message: values.published ? "Testimonial published." : "Testimonial saved as a draft." };
}

export async function deleteTestimonial(id: string, revision: number) {
  const actor = await requirePermission("cms.manage");
  if (!identity.safeParse({ id, revision }).success) return { ok: false, message: "Invalid testimonial." };
  const removed = await authDb().transaction(async tx => {
    const rows = await tx.delete(testimonial).where(and(eq(testimonial.id, id), eq(testimonial.revision, revision)))
      .returning({ id: testimonial.id });
    if (!rows.length) return false;
    await tx.insert(audit).values({ actorId: actor.user.id, event: "cms.testimonial.deleted" });
    return true;
  });
  if (!removed) return { ok: false, message: "This testimonial changed. Reload to see the latest version." };
  updateTag(TESTIMONIALS_TAG);
  return { ok: true, message: "Testimonial deleted." };
}
