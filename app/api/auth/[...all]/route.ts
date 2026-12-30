/** Narrow browser surface. Administrative endpoints and raw session/token responses stay server-only. */
import { isIP } from "node:net";
import { getAuth } from "@/lib/auth/server";
import { readAuthEnvironment } from "@/config/auth-env";
import { authDb } from "@/db/auth-client";
import { withinLimit } from "@/lib/auth/store";
import { principal } from "@/lib/auth/access";
import { z } from "zod";
const email = z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password = z.string().min(1).max(128);
const mailbox = z.object({ email });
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
};
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

// Only expose known recovery steps. Never forward provider messages or account data.
function authError(path: string, status: number, code: unknown) {
  if (status === 429) return "Too many attempts. Try again later.";
  if (status >= 500 || code === "FAILED_TO_CREATE_SESSION")
    return "Authentication is temporarily unavailable. Try again later.";
  if (path === "sign-in/email") {
    if (status === 401 && code === "INVALID_EMAIL_OR_PASSWORD")
      return "Incorrect email or password. Try again or reset your password.";
    if (status === 403 && code === "EMAIL_NOT_VERIFIED")
      return "Verify your email before signing in. Check your inbox or resend the verification email.";
    if (status === 403)
      return "We couldn’t sign you in. Contact your studio administrator.";
  }
  return "Unable to complete this request. Check your details and try again.";
}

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
    if (path === "change-password" && !(await principal()))
      return reply({ error: "Sign in again to change your password." }, 403);
    if (
      path === "sign-in/email" &&
      typeof body.email === "string" &&
      !(await withinLimit(
        authDb(),
        env.BETTER_AUTH_SECRET,
        "login:" + body.email,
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
    if (!result.ok) safe.error = authError(path, result.status, data?.code);
    else if (path === "sign-in/social") safe.url = data.url;
    const response = reply(safe, result.status);
    for (const cookie of result.headers.getSetCookie())
      response.headers.append("set-cookie", cookie);
    return response;
  } catch {
    return reply({ error: "Authentication is temporarily unavailable." }, 503);
  }
}
