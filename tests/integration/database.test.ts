/** Read-only Neon integration suite. Select the dedicated test URL explicitly for every probe. */
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { loadDatabaseEnvironment } from "../../config/database";
import { databaseUrl } from "../../config/env";
import { createClient } from "../../db/client";
import { checkDatabase } from "../../db/health";

loadDatabaseEnvironment();
const configured = Boolean(process.env.TEST_DATABASE_URL?.trim());
if (!configured) console.info("Integration tests skipped: TEST_DATABASE_URL is not configured.");

function testConnection() {
  const url = new URL(databaseUrl(process.env, "TEST_DATABASE_URL"));
  const identity = (target: URL) => target.hostname.replace(/-pooler\./, ".") + target.pathname;
  for (const key of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"] as const) {
    if (process.env[key] && identity(new URL(databaseUrl(process.env, key))) === identity(url)) {
      throw new Error("Use a dedicated test database or branch.");
    }
  }
  return url;
}

describe.skipIf(!configured)("dedicated Neon database", () => {
  it("returns SELECT 1 and measures elapsed time", async () => {
    const client = createClient(testConnection().href);
    const result = await checkDatabase(() => ({ probe: client.probe, timeoutMs: 10000 }));
    expect(result.database).toBe("connected");
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
  }, 12000);
  it("rejects invalid credentials on the isolated test database", async () => {
    const url = testConnection();
    url.password = randomUUID();
    const result = await checkDatabase(() => ({ probe: createClient(url.href).probe, timeoutMs: 10000 }));
    expect(result.database).toBe("disconnected");
  }, 12000);
});
