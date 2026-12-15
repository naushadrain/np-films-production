import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { testimonial } from "@/db/schema";

export const TESTIMONIALS_TAG = "testimonials";
const order = [asc(testimonial.position), asc(testimonial.attribution), asc(testimonial.id)];

export function studioTestimonials() {
  return getDb().select().from(testimonial).orderBy(...order);
}

export async function publishedTestimonials() {
  "use cache";
  cacheTag(TESTIMONIALS_TAG);
  try {
    const rows = await getDb().select({
      id: testimonial.id, quote: testimonial.quote, attribution: testimonial.attribution,
    }).from(testimonial).where(eq(testimonial.published, true)).orderBy(...order);
    cacheLife("days");
    return rows;
  } catch {
    cacheLife("minutes");
    return [];
  }
}
