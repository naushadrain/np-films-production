/** Schema-affecting settings shared verbatim by the runtime and Better Auth's offline generator. */
import type { BetterAuthOptions } from "better-auth";
import { twoFactor } from "better-auth/plugins/two-factor";

export const authModel = {
  appName: "NP Films",
  user: {
    additionalFields: {
      phone: { type: "string", required: false, input: false },
      status: { type: "string", defaultValue: "active", input: false },
      lastLoginAt: { type: "date", required: false, input: false },
    },
  },
  session: {
    expiresIn: 8 * 3600,
    updateAge: 1800,
    freshAge: 900,
    cookieCache: { enabled: false },
    additionalFields: {
      secondFactor: {
        type: "boolean",
        defaultValue: false,
        input: false,
        returned: false,
      },
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 300, max: 8 },
      "/request-password-reset": { window: 300, max: 4 },
      "/two-factor/*": { window: 60, max: 5 },
      "/send-verification-email": { window: 300, max: 4 },
    },
  },
  plugins: [
    twoFactor({
      issuer: "NP Films",
      backupCodeOptions: { storeBackupCodes: "encrypted" },
    }),
  ],
} satisfies BetterAuthOptions;
