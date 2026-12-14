/** Server-side Neon HTTP transport shared by Drizzle queries and cancellable readiness probes. */
import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { readEnvironment } from "../config/env";
import * as schema from "./schema";

/** Build an isolated client from a validated URL. Creating the HTTP wrapper does no network I/O. */
export function createClient(url: string) {
  const sql = neon(url);
  return {
    db: drizzle({ client: sql, schema }),
    async probe(signal: AbortSignal) {
      const rows = await sql.query("SELECT 1 AS health", [], { fetchOptions: { signal, cache: "no-store" } });
      if (rows[0]?.health !== 1) throw new Error("Unexpected readiness result");
    },
  };
}

const instance = globalThis as typeof globalThis & {
  npFilmsDatabase?: { url: string; client: ReturnType<typeof createClient> };
};

/** Reuse a wrapper across requests and hot reloads, replacing it when credentials rotate. */
export function getClient(url = readEnvironment().DATABASE_URL) {
  if (instance.npFilmsDatabase?.url !== url) instance.npFilmsDatabase = { url, client: createClient(url) };
  return instance.npFilmsDatabase.client;
}
