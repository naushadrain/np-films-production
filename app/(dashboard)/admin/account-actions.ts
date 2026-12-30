"use server";
/** Commands for the signed-in administrator's own account. Reauthorize each mutation and keep all secrets out of results. */
import { and, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authDb } from "@/db/auth-client";
import * as s from "@/db/schema";
import { readAuthEnvironment } from "@/config/auth-env";
import { principal } from "@/lib/auth/access";
import { getAuth } from "@/lib/auth/server";
import { digest, withinLimit } from "@/lib/auth/store";

export type Result = { ok: boolean; message: string };
const success = (message: string): Result => ({ ok: true, message });
const fail = (): Result => ({
  ok: false,
  message:
    "Unable to complete this request. Check your details, permissions, or link expiration.",
});
const fields = (data: FormData) => Object.fromEntries(data);
async function confirmPassword(value: unknown) {
  const actor = await principal();
  if (
    !actor ||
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
    if (!actor) return fail();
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

