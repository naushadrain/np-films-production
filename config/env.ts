/** Shared, lazy validation for server configuration and CLI tools. Errors contain field names only. */
import { z } from "zod";
type ProcessEnv = Readonly<Record<string, string | undefined>>;

export const levels = ["debug", "info", "warn", "error"] as const;
const mode = z.enum(["development", "test", "production"]).default("development");
const postgres = z.url().refine(value => {
  try {
    const url = new URL(value);
    return ["postgres:", "postgresql:"].includes(url.protocol) && !!url.hostname &&
      url.pathname.length > 1 && !url.hash && !/\s/.test(value);
  } catch { return false; }
});

/** A configuration failure safe to display to operators. */
export class ConfigurationError extends Error {}

/** Validate one database URL for its intended purpose without interpolating its value into errors. */
export function databaseUrl(env: ProcessEnv, key: "DATABASE_URL" | "DATABASE_URL_UNPOOLED" | "TEST_DATABASE_URL") {
  const parsed = postgres.safeParse(env[key]);
  if (!parsed.success) throw new ConfigurationError(key + " must be a PostgreSQL URL with a database name.");
  const url = new URL(parsed.data);
  if (key === "DATABASE_URL_UNPOOLED" && url.hostname.split(".")[0].endsWith("-pooler")) {
    throw new ConfigurationError(key + " must use the direct endpoint.");
  }
  if (env.NODE_ENV === "production") {
    const tls = url.searchParams.getAll("sslmode");
    if (tls.length !== 1 || !["require", "verify-ca", "verify-full"].includes(tls[0]) ||
        url.searchParams.has("ssl") || url.searchParams.has("sslnegotiation")) {
      throw new ConfigurationError(key + " requires an explicit encrypted sslmode in production.");
    }
  }
  return parsed.data;
}

/** Parse runtime settings on demand. Migration and test credentials have separate lifecycles. */
export function readEnvironment(env: ProcessEnv = process.env) {
  const settings = z.object({
    NODE_ENV: mode,
    LOG_LEVEL: z.enum(levels).default("info"),
    DB_HEALTH_TIMEOUT_MS: z.coerce.number().int().min(1).max(120000).default(5000),
  }).safeParse(env);
  if (!settings.success) throw new ConfigurationError("Invalid setting: " + settings.error.issues.map(i => i.path.join(".")).join(", "));
  return { ...settings.data, DATABASE_URL: databaseUrl(env, "DATABASE_URL") };
}
