/** Server-rendered directory displays only permitted controls and safe audit fields. */
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { principal } from "@/lib/auth/access";
import { authDb } from "@/db/auth-client";
import {
  user,
  role,
  userRole,
  audit,
  permission,
  rolePermission,
} from "@/db/schema";
import { permissions, roleNames } from "@/lib/auth/policy";
import { ActionForm, PasswordField } from "@/components/auth/Forms";
import { inviteUser, manageAccess } from "../account-actions";
async function Directory() {
  const actor = await principal();
  if (!actor) redirect("/admin/login");
  if (actor.needsFactor) redirect("/admin/account");
  const can = (p: string) => actor.rights.includes(p);
  if (!can("users.read") && !can("audit_logs.read")) redirect("/admin/account");
  const db = authDb();
  const members = can("users.read")
    ? await db
        .select({
          id: user.id,
          email: user.email,
          status: user.status,
          role: role.name,
        })
        .from(user)
        .leftJoin(userRole, eq(userRole.userId, user.id))
        .leftJoin(role, eq(userRole.roleId, role.id))
        .orderBy(asc(user.email))
    : [];
  const unique = new Map(members.map((m) => [m.id, m]));
  const target = (
    <label>
      Account
      <select name="target" required>
        {[...unique.values()]
          .filter((m) => m.id !== actor.user.id)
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
      <select name="role">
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
  const events = can("audit_logs.read")
    ? await db.select().from(audit).orderBy(desc(audit.createdAt)).limit(100)
    : [];
  return (
    <section className="auth-card">
      <Link href="/admin/dashboard">← Dashboard</Link>
      <h1>Users &amp; access</h1>
      {members.map((m) => (
        <p key={m.id + (m.role ?? "")}>
          {m.email} · {m.status} · {m.role ?? "Unassigned"}
        </p>
      ))}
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
      {can("audit_logs.read") && (
        <>
          <h2>Recent security events</h2>
          {events.map((e) => (
            <p key={e.id}>
              {e.createdAt.toISOString()} · {e.event} ·{" "}
              {e.actorId ?? "System or unauthenticated"}
            </p>
          ))}
        </>
      )}
    </section>
  );
}
export default function UserManagement() {
  return (
    <Suspense>
      <Directory />
    </Suspense>
  );
}
