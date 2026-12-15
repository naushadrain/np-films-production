/** Lazy Better Auth runtime. OAuth credentials are encrypted by the library. */
import "server-only";
import { betterAuth, APIError } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { authDb, type AuthDb } from "../../db/auth-client";
import * as schema from "../../db/schema";
import { readAuthEnvironment } from "../../config/auth-env";
import { authModel } from "./options";
import { sendAuthMail } from "./mail";
import { digest, writeAudit } from "./store";

/** Bind Better Auth to one transactional database and mail transport. Tests inject a private mailbox. */
export function createStudioAuth(
  db: AuthDb,
  env: ReturnType<typeof readAuthEnvironment>,
  mail = sendAuthMail,
) {
  const origin = env.BETTER_AUTH_URL;
  async function notifyChange(
    user: { id: string; email: string },
    kind: "password",
  ) {
    try {
      await mail(user.email, kind);
    } catch {
      await writeAudit(db, "security_email.delivery_failed", user.id);
    }
  }
  return betterAuth({
    ...authModel,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: origin,
    trustedOrigins: [origin],
    database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
    telemetry: { enabled: false },
    logger: { disabled: true },
    plugins: [nextCookies()],
    advanced: {
      useSecureCookies: origin.startsWith("https:"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
      ipAddress: { ipAddressHeaders: ["x-np-client-ip"] },
    },
    verification: { storeIdentifier: "hashed" },
    account: {
      encryptOAuthTokens: true,
      accountLinking: { enabled: true, trustedProviders: [] },
    },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
              disableSignUp: true,
              disableImplicitSignUp: true,
            },
          }
        : {},
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 1200,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) =>
        mail(
          user.email,
          "reset",
          origin + "/admin/reset-password#" + encodeURIComponent(token),
        ),
      onPasswordReset: async ({ user }) => {
        await db
          .delete(schema.verification)
          .where(eq(schema.verification.value, user.id));
        await writeAudit(db, "password.reset", user.id);
        await notifyChange(user, "password");
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      expiresIn: 1800,
      sendVerificationEmail: async ({ user, token }) => {
        await db
          .insert(schema.emailProof)
          .values({
            digest: digest(token),
            expiresAt: new Date(Date.now() + 1800000),
          })
          .onConflictDoNothing();
        await mail(
          user.email,
          "verify",
          origin + "/admin/verify-email#" + encodeURIComponent(token),
        );
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (data, ctx) => {
            const u = await ctx?.context.internalAdapter.findUserById(
              data.userId,
            );
            if (
              !u ||
              !("status" in u) ||
              u.status !== "active" ||
              !u.emailVerified
            )
              throw new APIError("FORBIDDEN");
          },
        },
        delete: {
          after: async (s) => {
            await writeAudit(db, "session.revoked", s.userId);
          },
        },
      },
    },
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        const fresh = ctx.context.newSession;
        const actor = fresh?.user ?? ctx.context.session?.user;
        const returned = ctx.context.returned;
        const failed =
          returned instanceof APIError ||
          (returned instanceof Response && !returned.ok);
        if (ctx.path === "/sign-in/email" && failed)
          await writeAudit(db, "login.failed");
        if (failed) return;
        if (
          fresh &&
          (ctx.path === "/sign-in/email" || ctx.path.startsWith("/callback/"))
        ) {
          await db
            .update(schema.user)
            .set({ lastLoginAt: new Date() })
            .where(eq(schema.user.id, fresh.user.id));
          await writeAudit(db, "login.success", fresh.user.id);
        }
        if (actor && ctx.path === "/change-password") {
          await writeAudit(db, "change-password", actor.id);
          await db
            .delete(schema.verification)
            .where(eq(schema.verification.value, actor.id));
          await notifyChange(actor, "password");
        }
      }),
    },
  });
}
let instance: ReturnType<typeof createStudioAuth> | undefined;
export function getAuth() {
  return (instance ??= createStudioAuth(authDb(), readAuthEnvironment()));
}
