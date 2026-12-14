/** Server-side JSON logger. Restrict metadata to probe metrics and known failure categories. */
import { levels } from "../config/env";
import type { DatabaseFailure } from "./errors/database-error";

type Level = (typeof levels)[number];

/** Emit only allowlisted fields. Raw errors, query text and connection strings are never accepted. */
export function log(level: Level, event: "database.ready" | "database.unavailable", latencyMs: number, category?: DatabaseFailure) {
  const threshold = levels.find(item => item === process.env.LOG_LEVEL) ?? "info";
  if (levels.indexOf(level) < levels.indexOf(threshold)) return;
  console[level](JSON.stringify({ timestamp: new Date().toISOString(), level, event, latencyMs, category }));
}
