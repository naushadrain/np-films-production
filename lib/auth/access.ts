/** Resolve authoritative session, live account status and grants on every protected entry point. */
import "server-only";
import { headers, cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { authDb } from "../../db/auth-client";
import { session } from "../../db/schema";
import { getAuth } from "./server";
import { identityGrants } from "./store";
import type { Permission } from "./policy";

/** Return an active, verified identity and its current grants, or null for a missing or revoked session. */
export async function principal() {
  if (
    !(await cookies())
      .getAll()
      .some((c) => c.name.endsWith("better-auth.session_token"))
  )
    return null;
  const found = await getAuth().api.getSession({
    headers: await headers(),
    query: { disableRefresh: true },
  });
  if (!found || !found.user.emailVerified || found.user.status !== "active")
    return null;
  const db = authDb();
  const [entry] = await db
    .select({ proof: session.secondFactor })
    .from(session)
    .where(eq(session.id, found.session.id));
  if (!entry) return null;
  const access = await identityGrants(db, found.user.id);
  const needsFactor =
    Boolean(access.rights.length || found.user.twoFactorEnabled) &&
    !(entry.proof && found.user.twoFactorEnabled);
  return {
    user: found.user,
    sessionId: found.session.id,
    ...access,
    needsFactor,
  };
}
/** All staff capabilities require an enrolled authenticator and a session carrying second-factor proof. */
export async function requirePermission(permission: Permission) {
  const actor = await principal();
  if (!actor || actor.needsFactor || !actor.rights.includes(permission))
    throw new Error("Access denied.");
  return actor;
}
