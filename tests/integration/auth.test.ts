/** Real Better Auth and PostgreSQL integration. Isolate each run in its own schema and capture mail in memory. */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { loadDatabaseEnvironment } from "../../config/database";
import { databaseUrl } from "../../config/env";
import { createAuthDb, type AuthDb } from "../../db/auth-client";
import { createStudioAuth } from "../../lib/auth/server";
import { initializeRoles, assignInitialRole } from "../../lib/auth/provision";
import { identityGrants, withinLimit } from "../../lib/auth/store";
import * as schema from "../../db/schema";
import * as authModule from "../../lib/auth/server";
import * as dbModule from "../../db/auth-client";
import * as envModule from "../../config/auth-env";
import { POST } from "../../app/api/auth/[...all]/route";
import {
  acceptInvitation,
  verifyMailbox,
  manageAccess,
  revokeDevices,
} from "../../app/(dashboard)/admin/account-actions";
import { digest } from "../../lib/auth/store";
import { principal, requirePermission } from "../../lib/auth/access";

const requestScope = vi.hoisted(() => ({ cookie: "" }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ cookie: requestScope.cookie }),
  cookies: async () => ({
    getAll: () =>
      requestScope.cookie
        .split("; ")
        .map((pair) => ({ name: pair.split("=")[0] })),
  }),
}));

loadDatabaseEnvironment();
const configured = Boolean(process.env.TEST_DATABASE_URL);
const scope = "auth_test_" + randomBytes(10).toString("hex");
const origin = "http://localhost:3000",
  secret = randomBytes(48).toString("base64url");
const settings = {
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: secret,
  RESEND_API_KEY: "test",
  AUTH_EMAIL_FROM: "test@example.invalid",
};
const emails = new Map<string, string>();
const password = randomBytes(20).toString("hex");
let admin: AuthDb,
  db: AuthDb,
  auth: ReturnType<typeof createStudioAuth>,
  ip = 0,
  ownsSchema = false;
const client = () => {
  const jar = new Map<string, string>();
  const addr = "192.0.2." + ++ip;
  return async (path: string, body?: Record<string, unknown>) => {
    const response = await auth.handler(
      new Request(origin + "/api/auth/" + path, {
        method: body ? "POST" : "GET",
        headers: {
          "content-type": "application/json",
          origin,
          "x-np-client-ip": addr,
          cookie: [...jar].map(([k, v]) => k + "=" + v).join("; "),
        },
        body: body ? JSON.stringify(body) : undefined,
      }),
    );
    for (const item of response.headers.getSetCookie()) {
      const [pair] = item.split(";");
      const split = pair.indexOf("=");
      jar.set(pair.slice(0, split), pair.slice(split + 1));
    }
    const text = await response.text();
    return {
      status: response.status,
      data: text ? JSON.parse(text) : null,
      cookie: [...jar].map(([k, v]) => k + "=" + v).join("; "),
    };
  };
};
async function account() {
  const email = randomBytes(8).toString("hex") + "@example.invalid";
  const { user } = await auth.api.signUpEmail({
    body: { name: "Integration Tester", email, password },
  });
  const verify = () =>
    auth.api.verifyEmail({
      query: { token: new URL(emails.get(email + ":verify")!).hash.slice(1) },
    });
  return { email, id: user.id, verify };
}
describe.skipIf(!configured)("isolated PostgreSQL authentication", () => {
  beforeAll(async () => {
    const target = new URL(databaseUrl(process.env, "TEST_DATABASE_URL"));
    const identity = (u: URL) =>
      u.hostname.replace("-pooler.", ".") + u.pathname;
    for (const name of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"] as const)
      if (
        process.env[name] &&
        identity(new URL(databaseUrl(process.env, name))) === identity(target)
      )
        throw Error("Dedicated test database required");
    admin = createAuthDb(target.href);
    await admin.execute(sql.raw('create schema "' + scope + '"'));
    ownsSchema = true;
    target.searchParams.set("options", "-c search_path=" + scope);
    db = createAuthDb(target.href);
    const migration = readFileSync(
      "db/migrations/0000_ambitious_ogun.sql",
      "utf8",
    ).replaceAll('"public".', '"' + scope + '".');
    for (const statement of migration.split("--> statement-breakpoint"))
      await db.execute(sql.raw(statement));
    await initializeRoles(db);
    auth = createStudioAuth(db, settings, async (to, kind, url) => {
      if (url) emails.set(to + ":" + kind, url);
    });
  }, 30000);
  afterAll(async () => {
    if (db) await db.$client.end();
    if (admin) {
      try {
        if (ownsSchema)
          await admin.execute(sql.raw('drop schema "' + scope + '" cascade'));
      } finally {
        await admin.$client.end();
      }
    }
  });
  it("requires verification and a valid password, audits failure, expires sessions", async () => {
    const a = await account(),
      call = client();
    expect(
      (await call("sign-in/email", { email: a.email, password })).status,
    ).toBe(403);
    await a.verify();
    expect(
      (
        await call("sign-in/email", {
          email: a.email,
          password: "incorrect-password",
        })
      ).status,
    ).toBe(401);
    expect(
      (await call("sign-in/email", { email: a.email, password })).status,
    ).toBe(200);
    expect((await call("get-session")).data.user.id).toBe(a.id);
    await db
      .update(schema.session)
      .set({ expiresAt: new Date(0) })
      .where(eq(schema.session.userId, a.id));
    expect((await call("get-session")).data).toBeNull();
    expect(
      (
        await db
          .select()
          .from(schema.audit)
          .where(eq(schema.audit.event, "login.failed"))
      ).length,
    ).toBeGreaterThan(0);
  });
  it("rejects expired and consumed reset tokens and revokes prior sessions", async () => {
    const a = await account(),
      call = client();
    await a.verify();
    await call("sign-in/email", { email: a.email, password });
    await call("request-password-reset", { email: a.email });
    const first = new URL(emails.get(a.email + ":reset")!).hash.slice(1);
    await db
      .update(schema.verification)
      .set({ expiresAt: new Date(0) })
      .where(eq(schema.verification.value, a.id));
    expect(
      (
        await call("reset-password", {
          token: first,
          newPassword: password + "2",
        })
      ).status,
    ).toBeGreaterThanOrEqual(400);
    await call("request-password-reset", { email: a.email });
    const token = new URL(emails.get(a.email + ":reset")!).hash.slice(1);
    expect(
      (await call("reset-password", { token, newPassword: password + "2" }))
        .status,
    ).toBe(200);
    expect(
      (await call("reset-password", { token, newPassword: password + "3" }))
        .status,
    ).toBeGreaterThanOrEqual(400);
    expect((await call("get-session")).data).toBeNull();
  });
  it("signs in with a password alone, even for a previously enrolled account", async () => {
    const a = await account(),
      call = client();
    await a.verify();
    await db
      .update(schema.user)
      .set({ twoFactorEnabled: true })
      .where(eq(schema.user.id, a.id));
    expect(
      (await call("sign-in/email", { email: a.email, password })).status,
    ).toBe(200);
    expect((await call("get-session")).data).not.toBeNull();
  });
  it("reads shared grants, enforces suspension and atomically limits attempts", async () => {
    const a = await account();
    await a.verify();
    await assignInitialRole(db, a.id, "EDITOR");
    await assignInitialRole(db, a.id, "MANAGER");
    const rights = (await identityGrants(db, a.id)).rights;
    expect(rights).toContain("bookings.manage");
    expect(rights).not.toContain("roles.manage");
    await db
      .update(schema.user)
      .set({ status: "suspended" })
      .where(eq(schema.user.id, a.id));
    expect(
      (await client()("sign-in/email", { email: a.email, password })).status,
    ).toBe(403);
    const attempts = await Promise.all(
      Array.from({ length: 8 }, () =>
        withinLimit(db, secret, "limit-test", 3, 60000),
      ),
    );
    expect(attempts.filter(Boolean)).toHaveLength(3);
  });
  it("accepts verification once and returns only a cookie from browser sign-in", async () => {
    vi.spyOn(authModule, "getAuth").mockReturnValue(auth);
    vi.spyOn(dbModule, "authDb").mockReturnValue(db);
    vi.spyOn(envModule, "readAuthEnvironment").mockReturnValue(settings);
    const a = await account(),
      form = new FormData();
    form.set("token", new URL(emails.get(a.email + ":verify")!).hash.slice(1));
    const initial = { ok: false, message: "" };
    expect((await verifyMailbox(initial, form)).ok).toBe(true);
    expect((await verifyMailbox(initial, form)).ok).toBe(false);
    const signIn = (source: string) =>
      POST(
        new Request(origin + "/api/auth/sign-in/email", {
          method: "POST",
          headers: { origin: source, "content-type": "application/json" },
          body: JSON.stringify({ email: a.email, password }),
        }),
      );
    expect((await signIn("https://another.invalid")).status).toBe(403);
    const response = await signIn(origin);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({});
    expect(
      response.headers.getSetCookie().some((c) => c.includes("HttpOnly")),
    ).toBe(true);
  });
  it("applies live grants after sign-in, blocks self-escalation and revokes selected devices", async () => {
    vi.spyOn(authModule, "getAuth").mockReturnValue(auth);
    vi.spyOn(dbModule, "authDb").mockReturnValue(db);
    vi.spyOn(envModule, "readAuthEnvironment").mockReturnValue(settings);
    const a = await account(),
      call = client();
    await a.verify();
    await assignInitialRole(db, a.id, "SUPER_ADMIN");
    requestScope.cookie = (
      await call("sign-in/email", { email: a.email, password })
    ).cookie;
    const actor = await requirePermission("roles.manage");
    expect(actor.user.id).toBe(a.id);
    const input = new FormData();
    input.set("target", a.id);
    input.set("role", "ADMIN");
    input.set("operation", "assign");
    input.set("password", password);
    expect((await manageAccess({ ok: false, message: "" }, input)).ok).toBe(
      false,
    );
    const target = await account(),
      other = client();
    await target.verify();
    await other("sign-in/email", { email: target.email, password });
    input.set("target", target.id);
    input.set("operation", "suspend");
    expect((await manageAccess({ ok: false, message: "" }, input)).ok).toBe(
      true,
    );
    expect((await other("get-session")).data).toBeNull();
    input.set("device", actor.sessionId);
    expect((await revokeDevices({ ok: false, message: "" }, input)).ok).toBe(
      true,
    );
    expect(await principal()).toBeNull();
  });
  it("binds an invitation to its mailbox, grants CUSTOMER, and rejects a second acceptance", async () => {
    vi.spyOn(authModule, "getAuth").mockReturnValue(auth);
    vi.spyOn(dbModule, "authDb").mockReturnValue(db);
    const token = randomBytes(32).toString("hex"),
      email = "invited@example.invalid";
    await db.insert(schema.invitation).values({
      email,
      digest: digest(token),
      expiresAt: new Date(Date.now() + 60000),
    });
    const form = new FormData();
    form.set("token", token);
    form.set("email", "other@example.invalid");
    form.set("name", "Invited");
    form.set("password", password);
    expect((await acceptInvitation({ ok: false, message: "" }, form)).ok).toBe(
      true,
    );
    expect((await acceptInvitation({ ok: false, message: "" }, form)).ok).toBe(
      false,
    );
    const [created] = await db
      .select()
      .from(schema.user)
      .where(eq(schema.user.email, email));
    expect(created.emailVerified).toBe(false);
    expect(await identityGrants(db, created.id)).toEqual({
      roles: ["CUSTOMER"],
      rights: [],
    });
  });
  it("enforces Better Auth's shared sign-in rate limit", async () => {
    const call = client();
    let status = 0;
    for (let i = 0; i < 10 && status !== 429; i++)
      status = (
        await call("sign-in/email", {
          email: "missing@example.invalid",
          password,
        })
      ).status;
    expect(status).toBe(429);
  });
});
