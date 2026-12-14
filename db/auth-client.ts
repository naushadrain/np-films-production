/** Auth changes use interactive transactions; health and general CMS queries retain the Neon HTTP client. */
import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import { readEnvironment } from "../config/env";
export function createAuthDb(connectionString: string) {
  return drizzle({
    connection: {
      connectionString,
      max: 4,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 15000,
    },
    schema,
  });
}
export type AuthDb = ReturnType<typeof createAuthDb>;
const scope = globalThis as typeof globalThis & { npAuthDb?: AuthDb };
export function authDb() {
  return (scope.npAuthDb ??= createAuthDb(readEnvironment().DATABASE_URL));
}
