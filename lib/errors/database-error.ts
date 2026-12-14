/** Convert driver and application failures to safe categories without serializing raw exceptions. */
import { ConfigurationError } from "../../config/env";

export type DatabaseFailure = "configuration" | "authentication" | "connection" | "timeout" | "query" | "constraint" | "unknown";

/** Interpret PostgreSQL SQLSTATE and Neon transport errors, including wrapped causes. */
export function classifyDatabaseError(error: unknown): DatabaseFailure {
  let current = error;
  for (let depth = 0; depth < 5 && current instanceof Error; depth++) {
    if (current instanceof ConfigurationError) return "configuration";
    if (["AbortError", "TimeoutError"].includes(current.name)) return "timeout";
    const code = "code" in current && typeof current.code === "string" ? current.code : "";
    if (code.startsWith("28")) return "authentication";
    if (code.startsWith("23")) return "constraint";
    if (code.startsWith("08") || ["57P01", "57P02", "57P03", "ENOTFOUND", "ECONNREFUSED", "ECONNRESET", "EAI_AGAIN"].includes(code)) return "connection";
    if (/^[A-Z0-9]{5}$/.test(code)) return "query";
    if (/fetch failed|error connecting|network error/i.test(current.message)) return "connection";
    current = current.cause;
  }
  return "unknown";
}
