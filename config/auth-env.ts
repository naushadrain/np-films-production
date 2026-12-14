/** Validate deployment secrets lazily. Configuration errors identify keys only. */
import { z } from "zod";
import { ConfigurationError } from "./env";

export function readAuthEnvironment(
  env: Record<string, string | undefined> = process.env,
) {
  const result = z
    .object({
      BETTER_AUTH_URL: z.url().refine((value) => {
        const u = new URL(value);
        return (
          u.origin === value &&
          (u.protocol === "https:" ||
            (env.NODE_ENV !== "production" &&
              ["localhost", "127.0.0.1"].includes(u.hostname) &&
              u.protocol === "http:"))
        );
      }),
      BETTER_AUTH_SECRET: z.string().min(32),
      RESEND_API_KEY: z.string().min(1),
      AUTH_EMAIL_FROM: z.email(),
      GOOGLE_CLIENT_ID: z.string().optional(),
      GOOGLE_CLIENT_SECRET: z.string().optional(),
      AUTH_TRUSTED_IP_HEADER: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .optional(),
    })
    .safeParse(env);
  if (!result.success)
    throw new ConfigurationError(
      "Invalid authentication settings: " +
        result.error.issues.map((i) => i.path[0]).join(", "),
    );
  if (!!result.data.GOOGLE_CLIENT_ID !== !!result.data.GOOGLE_CLIENT_SECRET)
    throw new ConfigurationError("Configure both Google OAuth settings.");
  return result.data;
}
