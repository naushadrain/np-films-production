/** Lazy Better Auth runtime. Authenticator keys and OAuth credentials are encrypted by the library. */
import "server-only";
import { betterAuth, APIError } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { and, eq, ne } from "drizzle-orm";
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
    kind: "security" | "password",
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
    plugins: [...authModel.plugins, nextCookies()],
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
            return {
              data: {
                ...data,
                secondFactor:
                  ctx?.path === "/two-factor/verify-totp" ||
                  ctx?.path === "/two-factor/verify-backup-code",
              },
            };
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
        const verification = [
          "/two-factor/verify-totp",
          "/two-factor/verify-backup-code",
        ].includes(ctx.path);
        if (ctx.path === "/sign-in/email" && failed)
          await writeAudit(db, "login.failed");
        if (failed) return;
        if (
          fresh &&
          (verification ||
            ctx.path === "/sign-in/email" ||
            ctx.path.startsWith("/callback/"))
        ) {
          await db
            .update(schema.user)
            .set({ lastLoginAt: new Date() })
            .where(eq(schema.user.id, fresh.user.id));
          await writeAudit(db, "login.success", fresh.user.id);
        }
        // A final credential session for an enrolled user exists only if the plugin
        // accepted its signed trusted-device cookie. OAuth never takes this branch.
        const trustedSignIn =
          ctx.path === "/sign-in/email" && fresh?.user.twoFactorEnabled;
        if ((verification || trustedSignIn) && actor) {
          const current = fresh?.session ?? ctx.context.session?.session;
          if (current)
            await db
              .update(schema.session)
              .set({ secondFactor: true })
              .where(eq(schema.session.id, current.id));
          if (
            ctx.context.session?.user.twoFactorEnabled === false &&
            fresh?.user.twoFactorEnabled
          ) {
            await writeAudit(db, "two-factor.enabled", actor.id);
          }
        }
        if (ctx.path === "/two-factor/disable" && actor) {
          const current = fresh?.session ?? ctx.context.session?.session;
          await db
            .delete(schema.session)
            .where(
              current
                ? and(
                    eq(schema.session.userId, actor.id),
                    ne(schema.session.id, current.id),
                  )
                : eq(schema.session.userId, actor.id),
            );
          await db
            .delete(schema.verification)
            .where(eq(schema.verification.value, actor.id));
        }
        if (
          actor &&
          [
            "/change-password",
            "/two-factor/disable",
            "/two-factor/generate-backup-codes",
            "/two-factor/enable",
          ].includes(ctx.path)
        ) {
          await writeAudit(db, ctx.path.slice(1), actor.id);
          if (ctx.path === "/change-password")
            await db
              .delete(schema.verification)
              .where(eq(schema.verification.value, actor.id));
          await notifyChange(
            actor,
            ctx.path === "/change-password" ? "password" : "security",
          );
        }
      }),
    },
  });
}
let instance: ReturnType<typeof createStudioAuth> | undefined;
export function getAuth() {
  return (instance ??= createStudioAuth(authDb(), readAuthEnvironment()));
}
