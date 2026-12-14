/** Explicit, operator-only bootstrap. Never convert an existing ordinary account into an administrator. */
import { eq } from "drizzle-orm";
import { z } from "zod";
import { loadDatabaseEnvironment } from "../config/database";
import { readAuthEnvironment } from "../config/auth-env";
import { authDb } from "../db/auth-client";
import { user } from "../db/schema";
import { createStudioAuth } from "../lib/auth/server";
import { sendAuthMail } from "../lib/auth/mail";
import { initializeRoles, assignInitialRole } from "../lib/auth/provision";
import { identityGrants, writeAudit } from "../lib/auth/store";

/**
 * Without Resend settings (development only; production requires them), seeding skips the
 * verification email and marks the administrator verified so local sign-in works.
 */
function authSettings() {
  const env = readAuthEnvironment();
  return { env, offline: !(env.RESEND_API_KEY && env.AUTH_EMAIL_FROM) };
}

async function run() {
  loadDatabaseEnvironment();
  const config = z
    .object({
      NP_SEED_EMAIL: z.email().toLowerCase(),
      NP_SEED_PASSWORD: z.string().min(12).max(128),
      NP_SEED_NAME: z.string().trim().min(1).max(100).default("Studio administrator"),
    })
    .safeParse(process.env);
  if (!config.success)
    throw new Error(
      "Missing seed settings: " +
        config.error.issues.map((issue) => issue.path[0]).join(", "),
    );
  const { env, offline } = authSettings();
  const db = authDb();
  try {
    await initializeRoles(db);
    const email = config.data.NP_SEED_EMAIL;
    const [existing] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email));
    if (existing) {
      if (
        !(await identityGrants(db, existing.id)).roles.includes("SUPER_ADMIN")
      )
        throw new Error("Existing identity requires manual review");
      console.log("Administrator already exists.");
      return;
    }
    const auth = createStudioAuth(db, env, offline ? async () => {} : sendAuthMail);
    const created = await auth.api.signUpEmail({
      body: { email, password: config.data.NP_SEED_PASSWORD, name: config.data.NP_SEED_NAME },
    });
    if (offline)
      await db.update(user).set({ emailVerified: true }).where(eq(user.id, created.user.id));
    await assignInitialRole(db, created.user.id, "SUPER_ADMIN");
    await writeAudit(db, "role.bootstrap", undefined, created.user.id);
    console.log(
      offline
        ? "Administrator created and marked verified (development, no email sent). Sign in and enroll an authenticator."
        : "Administrator created. Verify the mailbox and enroll an authenticator.",
    );
  } finally {
    await db.$client.end();
  }
}
void run().catch((error: unknown) => {
  const detail = error instanceof Error && error.message.startsWith("Missing seed settings") ? " " + error.message + "." : "";
  console.error(
    "Seed failed." + detail + " Check settings, migration state, email delivery and existing identity before retrying.",
  );
  process.exitCode = 1;
});
