/** Server-rendered directory displays only permitted controls and safe audit fields. */
import { AddUsers } from "@/components/admin/AddUsers";

import { asc, desc, eq } from "drizzle-orm";

import type { principal } from "@/lib/auth/access";
import { authDb } from "@/db/auth-client";
import { user, role, userRole, audit, permission, rolePermission } from "@/db/schema";
import { permissions, roleNames } from "@/lib/auth/policy";
import { ActionForm, PasswordField } from "@/components/auth/Forms";
import { inviteUser, manageAccess } from "../account-actions";
type Actor = NonNullable<Awaited<ReturnType<typeof principal>>>;
export async function Directory({ actor }: { actor: Actor }) {
  const can = (p: string) => actor.rights.includes(p);
  if (!can("users.read")) return null;
  const db = authDb();
  const members = await db
    .select({
      id: user.id,
      email: user.email,
      status: user.status,
      verified: user.emailVerified,
      role: role.name,
    })
    .from(user)
    .leftJoin(userRole, eq(userRole.userId, user.id))
    .leftJoin(role, eq(userRole.roleId, role.id))
    .orderBy(asc(user.email));
  const unique = new Map(members.map((m) => [m.id, m]));
  const protectedIds = new Set(members.filter((m) => m.role === "SUPER_ADMIN").map((m) => m.id));
  const target = (
    <label>
      Account
      <select name="target" required defaultValue="">
        <option value="">Select account</option>
        {[...unique.values()]
          .filter((m) => m.id !== actor.user.id && !protectedIds.has(m.id))
          .map((m) => (
            <option key={m.id} value={m.id}>
              {m.email}
            </option>
          ))}
      </select>
    </label>
  );
  const roleField = (
    <label>
      Role
      <select name="role" required defaultValue="">
        <option value="">Select role</option>
        {roleNames
          .filter((r) => r !== "SUPER_ADMIN")
          .map((r) => (
            <option key={r}>{r}</option>
          ))}
      </select>
    </label>
  );
  const root = can("roles.manage") && actor.roles.includes("SUPER_ADMIN");
  const mappings = root
    ? await db
        .select({ role: role.name, right: permission.name })
        .from(rolePermission)
        .innerJoin(role, eq(role.id, rolePermission.roleId))
        .innerJoin(permission, eq(permission.id, rolePermission.permissionId))
        .orderBy(asc(role.name), asc(permission.name))
    : [];
  return (
    <section className="cms-panel user-directory">
      <div className="panel-heading">
        <h2>Team accounts</h2>
        <span className="tag">{unique.size} users</span>
      </div>
      {root && can("users.create") && <AddUsers grants={mappings} />}
      <div className="user-list">
        {[...unique.values()].map((m) => (
          <div key={m.id} className="record">
            <b>
              {m.email}
              {m.id === actor.user.id ? " (you)" : ""}
            </b>
            <span>
              {members
                .filter((row) => row.id === m.id)
                .map((row) => row.role)
                .filter(Boolean)
                .join(", ") || "Unassigned"}
            </span>
            <span>{m.status === "active" && !m.verified ? "Awaiting verification" : m.status}</span>
          </div>
        ))}
      </div>
      {can("users.create") && (
        <>
          <h2>Invite a user</h2>
          <ActionForm action={inviteUser} submit="Email invitation">
            <label>
              Email
              <input name="email" required type="email" />
            </label>
            <PasswordField label="Confirm your password" />
          </ActionForm>
        </>
      )}
      {can("users.update") && (
        <>
          <h2>Account status</h2>
          <ActionForm action={manageAccess} submit="Update status">
            {target}
            <select aria-label="Status change" name="operation">
              <option value="suspend">Suspend</option>
              <option value="restore">Restore</option>
            </select>
            <PasswordField label="Confirm your password" />
          </ActionForm>
        </>
      )}
      {root && (
        <>
          <h2>User roles</h2>
          <ActionForm action={manageAccess} submit="Update role">
            {target}
            {roleField}
            <select name="operation" aria-label="Role change">
              <option value="assign">Assign role</option>
              <option value="remove">Remove role</option>
            </select>
            <PasswordField label="Confirm your password" />
          </ActionForm>
          <h2>Role permissions</h2>
          <details>
            <summary>Current grants</summary>
            {mappings.map((m) => (
              <p key={m.role + m.right}>
                {m.role} · {m.right}
              </p>
            ))}
          </details>
          <ActionForm action={manageAccess} submit="Update permission">
            {roleField}
            <label>
              Permission
              <select name="permission">
                {permissions
                  .filter((p) => p !== "roles.manage")
                  .map((p) => (
                    <option key={p}>{p}</option>
                  ))}
              </select>
            </label>
            <select name="operation" aria-label="Permission change">
              <option value="grant">Grant</option>
              <option value="withdraw">Withdraw</option>
            </select>
            <PasswordField label="Confirm your password" />
          </ActionForm>
        </>
      )}
    </section>
  );
}

export async function SecurityEvents({ actor }: { actor: Actor }) {
  if (!actor.rights.includes("audit_logs.read")) return null;
  const events = await authDb().select().from(audit).orderBy(desc(audit.createdAt)).limit(100);
  return (
    <details>
      <summary>Recent security events</summary>
      {events.map((e) => (
        <p key={e.id} className="record">
          {e.createdAt.toISOString()} / {e.event} / {e.actorId ?? "System or unauthenticated"}
        </p>
      ))}
    </details>
  );
}
