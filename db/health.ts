/** One bounded, read-only probe shared by readiness, standalone diagnostics and tests. */
import "server-only";
import { readEnvironment } from "../config/env";
import { classifyDatabaseError } from "../lib/errors";
import { log } from "../lib/logger";
import { getClient } from "./client";

function runtimeProbe() {
  const env = readEnvironment();
  return { probe: getClient(env.DATABASE_URL).probe, timeoutMs: env.DB_HEALTH_TIMEOUT_MS };
}

/** Resolve a safe readiness result even if configuration or transport setup fails. */
export async function checkDatabase(resolve = runtimeProbe) {
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { probe, timeoutMs } = resolve();
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(controller.signal.reason);
      }, timeoutMs);
    });
    await Promise.race([probe(controller.signal), deadline]);
    const latencyMs = elapsed();
    log("debug", "database.ready", latencyMs);
    return { status: "healthy", database: "connected", latencyMs, timestamp: new Date().toISOString() } as const;
  } catch (error) {
    const latencyMs = elapsed();
    log("error", "database.unavailable", latencyMs, controller.signal.aborted ? "timeout" : classifyDatabaseError(error));
    return { status: "unhealthy", database: "disconnected", latencyMs, timestamp: new Date().toISOString() } as const;
  } finally {
    clearTimeout(timer);
  }
}
