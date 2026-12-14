"use server";
/** Account and administration commands. Reauthorize each mutation and keep all secrets out of results. */
import { randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authDb } from "@/db/auth-client";
import * as s from "@/db/schema";
import { readAuthEnvironment } from "@/config/auth-env";
import { requirePermission, principal } from "@/lib/auth/access";
import { getAuth } from "@/lib/auth/server";
import { canManageTarget, permissions, roleNames } from "@/lib/auth/policy";
import {
  digest,
  identityGrants,
  withinLimit,
  writeAudit,
} from "@/lib/auth/store";
import { assignInitialRole } from "@/lib/auth/provision";
import { sendAuthMail } from "@/lib/auth/mail";

export type Result = { ok: boolean; message: string };
const success = (message: string): Result => ({ ok: true, message });
const fail = (): Result => ({
  ok: false,
  message:
    "Unable to complete this request. Check your details, permissions, or link expiration.",
});
const fields = (data: FormData) => Object.fromEntries(data);
const password = z.string().min(12).max(128);
async function confirmPassword(value: unknown) {
  const actor = await principal();
  if (
    !actor ||
    actor.needsFactor ||
    !(await withinLimit(
      authDb(),
      readAuthEnvironment().BETTER_AUTH_SECRET,
      "confirm:" + actor.user.id,
      8,
      300000,
    ))
  )
    throw Error("Access denied");
  await getAuth().api.verifyPassword({
    headers: await headers(),
    body: { password: z.string().min(1).max(128).parse(value) },
  });
  return actor;
}

export async function acceptInvitation(
  _: Result,
  data: FormData,
): Promise<Result> {
  try {
    const input = z
      .object({
        token: z.string().regex(/^[\da-f]{64}$/),
        name: z.string().trim().min(1).max(100),
        password,
      })
      .parse(fields(data));
    const db = authDb();
    const [invite] = await db
      .delete(s.invitation)
      .where(
        and(
          eq(s.invitation.digest, digest(input.token)),
          gt(s.invitation.expiresAt, new Date()),
        ),
      )
      .returning();
    if (!invite) return fail();
    const created = await getAuth().api.signUpEmail({
      body: { email: invite.email, name: input.name, password: input.password },
    });
    await assignInitialRole(db, created.user.id, "CUSTOMER");
    await writeAudit(db, "invitation.accepted", created.user.id);
    return success("Account created. Check your email to verify your address.");
  } catch {
    return fail();
  }
}

export async function verifyMailbox(
  _: Result,
  data: FormData,
): Promise<Result> {
  try {
    const token = z.string().min(12).max(4096).parse(data.get("token"));
    const consumed = await authDb()
      .delete(s.emailProof)
      .where(
        and(
          eq(s.emailProof.digest, digest(token)),
          gt(s.emailProof.expiresAt, new Date()),
        ),
      )
      .returning({ id: s.emailProof.id });
    if (!consumed.length) return fail();
    await getAuth().api.verifyEmail({ query: { token } });
    return success("Email verified. You can now sign in.");
  } catch {
    return fail();
  }
}

export async function saveProfile(_: Result, data: FormData): Promise<Result> {
  try {
    const actor = await principal();
    if (!actor || actor.needsFactor) return fail();
    const input = z
      .object({
        name: z.string().trim().min(1).max(100),
        phone: z
          .string()
          .trim()
          .regex(/^[+\d ()-]{0,32}$/),
      })
      .parse(fields(data));
    await authDb()
      .update(s.user)
      .set(input)
      .where(eq(s.user.id, actor.user.id));
    revalidatePath("/admin/account");
    return success("Profile saved.");
  } catch {
    return fail();
  }
}

export async function revokeDevices(
  _: Result,
  data: FormData,
): Promise<Result> {
  try {
    const actor = await confirmPassword(data.get("password"));
    const device = z.string().min(1).max(128).parse(data.get("device"));
    await authDb().transaction(async (tx) => {
      const rows = await tx
        .delete(s.session)
        .where(
          device === "all"
            ? eq(s.session.userId, actor.user.id)
            : and(
                eq(s.session.id, device),
                eq(s.session.userId, actor.user.id),
              ),
        )
        .returning({ id: s.session.id });
      if (!rows.length) throw Error("Invalid session");
      if (device === "all")
        await tx
          .delete(s.verification)
          .where(eq(s.verification.value, actor.user.id));
      await tx.insert(s.audit).values({
        event: device === "all" ? "session.all_revoked" : "session.revoked",
        actorId: actor.user.id,
      });
    });
    revalidatePath("/admin/account");
    return success("Selected sessions revoked.");
  } catch {
    return fail();
  }
}

export async function inviteUser(_: Result, data: FormData): Promise<Result> {
  try {
    const actor = await requirePermission("users.create");
    await confirmPassword(data.get("password"));
    const email = z.email().toLowerCase().parse(data.get("email"));
    const db = authDb();
    if (
      (
        await db
          .select({ id: s.user.id })
          .from(s.user)
          .where(eq(s.user.email, email))
      ).length
    )
      return fail();
    const token = randomBytes(32).toString("hex");
    const value = {
      email,
      digest: digest(token),
      expiresAt: new Date(Date.now() + 86400000),
    };
    await db
      .insert(s.invitation)
      .values(value)
      .onConflictDoUpdate({ target: s.invitation.email, set: value });
    await sendAuthMail(
      email,
      "invite",
      readAuthEnvironment().BETTER_AUTH_URL + "/admin/invitation#" + token,
    );
    await writeAudit(db, "invitation.sent", actor.user.id);
    return success("Invitation sent.");
  } catch {
    return fail();
  }
}

/** Serialize administrative edits; only a root may delegate grants or manage staff identities. */
export async function manageAccess(_: Result, data: FormData): Promise<Result> {
  try {
    const operation = z
      .enum(["suspend", "restore", "assign", "remove", "grant", "withdraw"])
      .parse(data.get("operation"));
    const accountOp = operation === "suspend" || operation === "restore";
    const actor = await requirePermission(
      accountOp ? "users.update" : "roles.manage",
    );
    await confirmPassword(data.get("password"));
    const db = authDb();
    await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(608193)`);
      const [active] = await tx
        .select({ id: s.session.id })
        .from(s.session)
        .innerJoin(s.user, eq(s.user.id, s.session.userId))
        .where(
          and(
            eq(s.session.id, actor.sessionId),
            eq(s.user.id, actor.user.id),
            eq(s.user.status, "active"),
            eq(s.user.twoFactorEnabled, true),
            eq(s.session.secondFactor, true),
            gt(s.session.expiresAt, new Date()),
          ),
        );
      if (!active) throw Error("Denied");
      const live = await identityGrants(tx, actor.user.id);
      if (!live.rights.includes(accountOp ? "users.update" : "roles.manage"))
        throw Error("Denied");
      const isRoot = live.roles.includes("SUPER_ADMIN");
      if (!accountOp && !isRoot) throw Error("Denied");
      const target = z
        .string()
        .min(1)
        .max(128)
        .parse(data.get("target") ?? "-");
      const roleName = z
        .enum(roleNames)
        .exclude(["SUPER_ADMIN"])
        .optional()
        .parse(data.get("role") || undefined);
      if (operation === "grant" || operation === "withdraw") {
        if (!roleName || live.roles.includes(roleName)) throw Error("Denied");
        const right = z.enum(permissions).parse(data.get("permission"));
        if (right === "roles.manage") throw Error("Reserved");
        const [r] = await tx
          .select()
          .from(s.role)
          .where(eq(s.role.name, roleName));
        const [p] = await tx
          .select()
          .from(s.permission)
          .where(eq(s.permission.name, right));
        if (operation === "grant")
          await tx
            .insert(s.rolePermission)
            .values({ roleId: r.id, permissionId: p.id })
            .onConflictDoNothing();
        else
          await tx
            .delete(s.rolePermission)
            .where(
              and(
                eq(s.rolePermission.roleId, r.id),
                eq(s.rolePermission.permissionId, p.id),
              ),
            );
        await tx.insert(s.audit).values({
          event: "permission." + operation + "." + roleName + "." + right,
          actorId: actor.user.id,
        });
        return;
      }
      const targetAccess = await identityGrants(tx, target);
      if (
        !canManageTarget(actor.user.id, target, targetAccess.roles) ||
        (!isRoot && targetAccess.rights.length)
      )
        throw Error("Denied");
      if (accountOp) {
        const updated = await tx
          .update(s.user)
          .set({ status: operation === "suspend" ? "suspended" : "active" })
          .where(eq(s.user.id, target))
          .returning({ id: s.user.id });
        if (!updated.length) throw Error("Missing");
        await tx.delete(s.session).where(eq(s.session.userId, target));
        await tx.delete(s.verification).where(eq(s.verification.value, target));
      } else {
        if (!roleName) throw Error("Missing role");
        const [r] = await tx
          .select()
          .from(s.role)
          .where(eq(s.role.name, roleName));
        if (operation === "assign")
          await tx
            .insert(s.userRole)
            .values({ userId: target, roleId: r.id })
            .onConflictDoNothing();
        else
          await tx
            .delete(s.userRole)
            .where(
              and(eq(s.userRole.userId, target), eq(s.userRole.roleId, r.id)),
            );
      }
      await tx.insert(s.audit).values({
        event: accountOp
          ? "account." + operation
          : "role." + operation + "." + roleName,
        actorId: actor.user.id,
        subjectId: target,
      });
    });
    revalidatePath("/admin/users");
    return success("Access settings updated.");
  } catch {
    return fail();
  }
}
