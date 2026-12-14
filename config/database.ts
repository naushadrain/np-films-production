/** Standalone tools load the same layered environment files as the App Router. */
import { loadEnvConfig } from "@next/env";

/** Shell variables take precedence. Test mode skips .env.local, as in Next.js. */
export function loadDatabaseEnvironment() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production", {
    info() {},
    error() { throw new Error("Environment files could not be loaded."); },
  });
}
