/** Offline generation uses the schema alone. Online operations require a direct connection. */
import { defineConfig } from "drizzle-kit";
import { loadDatabaseEnvironment } from "./config/database";
import { databaseUrl } from "./config/env";

loadDatabaseEnvironment();
const online = ["migrate", "studio", "push", "pull"].some(command => process.argv.includes(command));
if (process.argv.includes("push") && process.env.NODE_ENV !== "development") {
  throw new Error("db:push requires NODE_ENV=development and a disposable development database.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema/index.ts",
  out: "./db/migrations",
  strict: true,
  ...(online && { dbCredentials: { url: databaseUrl(process.env, "DATABASE_URL_UNPOOLED") } }),
});
