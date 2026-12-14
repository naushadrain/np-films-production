/** Explicit, operator-only bootstrap. Never convert an existing ordinary account into an administrator. */
import { eq } from "drizzle-orm";
import { z } from "zod";
import { loadDatabaseEnvironment } from "../config/database";
import { authDb } from "../db/auth-client";
import { user } from "../db/schema";
import { getAuth } from "../lib/auth/server";
import { initializeRoles, assignInitialRole } from "../lib/auth/provision";
import { identityGrants, writeAudit } from "../lib/auth/store";

async function run() {
  loadDatabaseEnvironment();
  const config = z
    .object({
      NP_SEED_EMAIL: z.email().toLowerCase(),
      NP_SEED_PASSWORD: z.string().min(12).max(128),
    })
    .safeParse(process.env);
  if (!config.success) throw new Error("Missing seed settings");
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
    const created = await getAuth().api.signUpEmail({
      body: {
        email,
        password: config.data.NP_SEED_PASSWORD,
        name: "Studio administrator",
      },
    });
    await assignInitialRole(db, created.user.id, "SUPER_ADMIN");
    await writeAudit(db, "role.bootstrap", undefined, created.user.id);
    console.log(
      "Administrator created. Verify the mailbox and enroll an authenticator.",
    );
  } finally {
    await db.$client.end();
  }
}
void run().catch(() => {
  console.error(
    "Seed failed. Check settings, migration state, email delivery and existing identity before retrying.",
  );
  process.exitCode = 1;
});
