/** Database helpers for audit, short-lived proofs, atomic throttling and identity grants. */
import "server-only";
import { createHash, createHmac } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { AuthDb } from "../../db/auth-client";
import {
  attempt,
  audit,
  permission,
  role,
  rolePermission,
  userRole,
} from "../../db/schema";
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function writeAudit(
  db: AuthDb,
  event: string,
  actorId?: string,
  subjectId?: string,
) {
  await db.insert(audit).values({ event, actorId, subjectId });
}
/** One atomic fixed-window counter across all instances. Identifiers are keyed digests. */
export async function withinLimit(
  db: AuthDb,
  secret: string,
  identity: string,
  max: number,
  windowMs: number,
) {
  const key = createHmac("sha256", secret).update(identity).digest("hex");
  const until = sql`now() + ${windowMs} * interval '1 millisecond'`;
  const [row] = await db
    .insert(attempt)
    .values({ key, count: 1, until })
    .onConflictDoUpdate({
      target: attempt.key,
      set: {
        count: sql`case when ${attempt.until} <= now() then 1 else least(${attempt.count} + 1, ${max + 1}) end`,
        until: sql`case when ${attempt.until} <= now() then ${until} else ${attempt.until} end`,
      },
    })
    .returning({ count: attempt.count });
  return row.count <= max;
}
export async function identityGrants(db: Pick<AuthDb, "select">, id: string) {
  const rows = await db
    .select({ role: role.name, permission: permission.name })
    .from(userRole)
    .innerJoin(role, eq(role.id, userRole.roleId))
    .leftJoin(rolePermission, eq(rolePermission.roleId, role.id))
    .leftJoin(permission, eq(permission.id, rolePermission.permissionId))
    .where(eq(userRole.userId, id));
  return {
    roles: [...new Set(rows.map((r) => r.role))],
    rights: [
      ...new Set(rows.flatMap((r) => (r.permission ? [r.permission] : []))),
    ],
  };
}
