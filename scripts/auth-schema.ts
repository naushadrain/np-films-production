/** Official generator entry point. No live database or deployment credentials are required. */
import { betterAuth } from "better-auth";
import { authModel } from "../lib/auth/options";
export const auth = betterAuth({
  ...authModel,
  baseURL: "http://localhost:3000",
  telemetry: { enabled: false },
});
