import { z } from "zod";

export const testimonialIdentity = z.object({ id: z.uuid(), revision: z.int().nonnegative() });
export const testimonialInput = testimonialIdentity.extend({
  attribution: z.string().trim().min(1, "Enter the client attribution.").max(120),
  quote: z.string().trim().min(1, "Enter the client’s quote.").max(2000),
  position: z.int().min(0).max(9999),
  published: z.boolean(),
});
