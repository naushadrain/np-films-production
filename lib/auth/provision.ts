/** Idempotent bootstrap of a new role catalog. Existing role policies are preserved on reruns. */
import "server-only";
import { eq } from "drizzle-orm";
import type { AuthDb } from "../../db/auth-client";
import { permission, role, rolePermission, userRole } from "../../db/schema";
import { grants, permissions, roleNames, type RoleName } from "./policy";

/** Initialize defaults only for newly inserted roles so a seed rerun preserves operator edits. */
export async function initializeRoles(db: AuthDb) {
  await db.transaction(async (tx) => {
    await tx
      .insert(permission)
      .values(permissions.map((name) => ({ name })))
      .onConflictDoNothing();
    const rights = await tx.select().from(permission);
    for (const name of roleNames) {
      const [created] = await tx
        .insert(role)
        .values({ name })
        .onConflictDoNothing()
        .returning();
      if (!created) continue;
      const mappings = rights.filter((p) =>
        (grants[name] as readonly string[]).includes(p.name),
      );
      if (mappings.length)
        await tx
          .insert(rolePermission)
          .values(
            mappings.map((p) => ({ roleId: created.id, permissionId: p.id })),
          );
    }
  });
}
export async function assignInitialRole(
  db: AuthDb,
  userId: string,
  name: RoleName,
) {
  const [entry] = await db.select().from(role).where(eq(role.name, name));
  if (!entry) throw new Error("Initialize the role catalog first.");
  await db
    .insert(userRole)
    .values({ userId, roleId: entry.id })
    .onConflictDoNothing();
}
