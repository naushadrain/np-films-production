/** Exercise probe deadlines, safe diagnostics and the actual HTTP handlers without network access. */
import { afterEach, expect, it, vi } from "vitest";
import { checkDatabase } from "../../db/health";
import { getClient } from "../../db/client";
import { GET as live } from "../../app/api/health/route";
import { GET as ready } from "../../app/api/health/ready/route";
import { classifyDatabaseError } from "../../lib/errors/database-error";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../db/client", () => ({ getClient: vi.fn() }));
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

it("liveness succeeds without database configuration", async () => {
  vi.stubEnv("DATABASE_URL", "");
  const response = await live();
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toMatchObject({ service: "np-films", status: "healthy" });
});
it("returns 200 for a successful probe", async () => {
  vi.stubEnv("DATABASE_URL", "postgres://db.invalid/test");
  vi.mocked(getClient).mockReturnValue({ probe: vi.fn().mockResolvedValue(undefined), db: {} as ReturnType<typeof getClient>["db"] });
  const result = await ready();
  expect(result.status).toBe(200);
  expect(await result.json()).toMatchObject({ status: "healthy", database: "connected", latencyMs: expect.any(Number) });
});
it("returns 503 for invalid configuration and prevents caching", async () => {
  vi.stubEnv("DATABASE_URL", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
  const result = await ready();
  expect(result.status).toBe(503);
  expect(result.headers.get("Cache-Control")).toBe("no-store");
  expect(await result.json()).toMatchObject({ status: "unhealthy", database: "disconnected" });
});
it("keeps raw database errors out of responses and logs", async () => {
  const records = vi.spyOn(console, "error").mockImplementation(() => {});
  const error = Object.assign(new Error("secret-value"), { code: "28P01" });
  const result = await checkDatabase(() => ({ probe: async () => { throw error; }, timeoutMs: 25 }));
  expect(result.status).toBe("unhealthy");
  expect(records).toHaveBeenCalledWith(expect.stringContaining("authentication"));
  expect(JSON.stringify([result, records.mock.calls])).not.toContain("secret-value");
});
it("aborts the underlying request and bounds even an unresponsive transport", async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  let signal: AbortSignal | undefined;
  const pending = checkDatabase(() => ({ timeoutMs: 50, probe: received => {
    signal = received;
    return new Promise<void>(() => {});
  } }));
  await vi.advanceTimersByTimeAsync(50);
  expect(signal?.aborted).toBe(true);
  expect((await pending).database).toBe("disconnected");
});
it.each([["23505", "constraint"], ["08006", "connection"], ["42601", "query"], ["unclassified", "unknown"]])("classifies %s", (code, expected) => {
  expect(classifyDatabaseError(Object.assign(new Error(), { code }))).toBe(expected);
});
