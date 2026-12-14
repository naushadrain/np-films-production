/** Narrow browser surface. Administrative endpoints and raw session/token responses stay server-only. */
import { isIP } from "node:net";
import { getAuth } from "@/lib/auth/server";
import { readAuthEnvironment } from "@/config/auth-env";
import { authDb } from "@/db/auth-client";
import { withinLimit } from "@/lib/auth/store";
import { principal } from "@/lib/auth/access";
import { z } from "zod";
const email = z.email().max(254).toLowerCase(),
  password = z.string().min(1).max(128);
const confirmation = z.object({ password }),
  mailbox = z.object({ email }),
  trustDevice = z.boolean().optional();
const inputs: Record<string, z.ZodType<Record<string, unknown>>> = {
  "refresh-session": z.object({}),
  "sign-in/email": z.object({ email, password }),
  "sign-in/social": z.object({ provider: z.literal("google") }),
  "request-password-reset": mailbox,
  "send-verification-email": mailbox,
  "reset-password": z.object({
    token: z.string().min(1).max(512),
    newPassword: password.min(12),
  }),
  "change-password": z.object({
    currentPassword: password,
    newPassword: password.min(12),
  }),
  "two-factor/enable": confirmation,
  "two-factor/disable": confirmation,
  "two-factor/generate-backup-codes": confirmation,
  "two-factor/verify-totp": z.object({
    code: z.string().regex(/^\d{6}$/),
    trustDevice,
  }),
  "two-factor/verify-backup-code": z.object({
    code: z.string().min(1).max(80),
    trustDevice,
  }),
};
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });
export async function GET(request: Request) {
  if (new URL(request.url).pathname !== "/api/auth/callback/google")
    return reply({}, 404);
  try {
    return await getAuth().handler(request);
  } catch {
    return reply({ error: "Authentication unavailable." }, 503);
  }
}
export async function POST(request: Request) {
  const path = new URL(request.url).pathname.slice("/api/auth/".length);
  if (!Object.hasOwn(inputs, path)) return reply({}, 404);
  try {
    const env = readAuthEnvironment();
    if (
      request.headers.get("origin") !== env.BETTER_AUTH_URL ||
      !request.headers.get("content-type")?.startsWith("application/json")
    )
      return reply({}, 403);
    if (Number(request.headers.get("content-length")) > 16384)
      return reply({}, 413);
    const input = inputs[path].safeParse(
      await request.json().catch(() => null),
    );
    if (!input.success)
      return reply({ error: "Check the form fields and try again." }, 400);
    const body = input.data;
    const headers = new Headers(request.headers);
    const candidate =
      env.AUTH_TRUSTED_IP_HEADER &&
      headers.get(env.AUTH_TRUSTED_IP_HEADER)?.trim();
    headers.set(
      "x-np-client-ip",
      candidate && isIP(candidate) ? candidate : "127.0.0.1",
    );
    headers.delete("content-length");
    if (
      [
        "two-factor/enable",
        "two-factor/disable",
        "two-factor/generate-backup-codes",
        "change-password",
      ].includes(path)
    ) {
      const actor = await principal();
      if (
        !actor ||
        (actor.needsFactor &&
          (actor.user.twoFactorEnabled || path !== "two-factor/enable"))
      )
        return reply(
          { error: "Verify your session before changing security settings." },
          403,
        );
    }
    if (
      path === "sign-in/email" &&
      typeof body.email === "string" &&
      !(await withinLimit(
        authDb(),
        env.BETTER_AUTH_SECRET,
        "login:" + body.email.trim().toLowerCase(),
        12,
        300000,
      ))
    )
      return reply({ error: "Try again later." }, 429);
    if (path === "sign-in/social") {
      if (!env.GOOGLE_CLIENT_ID || body.provider !== "google")
        return reply({}, 403);
      Object.assign(body, {
        provider: "google",
        callbackURL: "/admin/dashboard",
        disableRedirect: true,
      });
    }
    if (path === "change-password") body.revokeOtherSessions = true;
    const refresh = path === "refresh-session";
    const result = await getAuth().handler(
      new Request(
        env.BETTER_AUTH_URL + "/api/auth/" + (refresh ? "get-session" : path),
        {
          method: refresh ? "GET" : "POST",
          headers,
          ...(!refresh && { body: JSON.stringify(body) }),
        },
      ),
    );
    const data = await result.json().catch(() => ({}));
    if (refresh && !data?.user) return reply({}, 401);
    if (
      ["request-password-reset", "send-verification-email"].includes(path) &&
      result.status !== 429
    ) {
      if (!result.ok)
        console.warn(
          JSON.stringify({
            event: "auth.mail_request_failed",
            status: result.status,
          }),
        );
      return reply({});
    }
    const safe: Record<string, unknown> = {};
    if (!result.ok)
      safe.error =
        result.status === 429
          ? "Too many attempts. Try again later."
          : "Unable to complete this request. Check your details and try again.";
    else {
      if (data.twoFactorRedirect) safe.twoFactorRedirect = true;
      if (path === "sign-in/social") safe.url = data.url;
      if (path === "two-factor/enable") safe.totpURI = data.totpURI;
      if (
        path === "two-factor/enable" ||
        path === "two-factor/generate-backup-codes"
      )
        safe.backupCodes = data.backupCodes;
    }
    const response = reply(safe, result.status);
    for (const cookie of result.headers.getSetCookie())
      response.headers.append("set-cookie", cookie);
    return response;
  } catch {
    return reply({ error: "Authentication is temporarily unavailable." }, 503);
  }
}
