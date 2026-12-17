import { z } from "zod";
import { roleNames } from "./policy";

export const batchSize = 10;
const batch = z
  .array(
    z.object({
      email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
      password: z.string().min(12).max(128),
      role: z.enum(roleNames).exclude(["SUPER_ADMIN"]),
    }),
  )
  .min(1)
  .max(batchSize)
  .refine(
    (rows) => new Set(rows.map((row) => row.email)).size === rows.length,
    "Use a different email for each user.",
  );

export function parseNewUsers(data: FormData) {
  const emails = data.getAll("email");
  const passwords = data.getAll("newPassword");
  const roles = data.getAll("role");
  if (emails.length !== passwords.length || emails.length !== roles.length)
    return batch.safeParse([]);
  return batch.safeParse(
    emails.map((email, i) => ({ email, password: passwords[i], role: roles[i] })),
  );
}
