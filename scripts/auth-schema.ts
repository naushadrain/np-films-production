/** Official generator entry point. No live database or deployment credentials are required. */
import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins/two-factor";
import { authModel } from "../lib/auth/options";
export const auth = betterAuth({
  ...authModel,
  // Two-step sign-in is off at runtime. Its tables stay in the schema so existing data is not dropped.
  plugins: [twoFactor({ issuer: "NP Films" })],
  baseURL: "http://localhost:3000",
  telemetry: { enabled: false },
});
