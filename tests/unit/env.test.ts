/** Configuration contract tests use synthetic URLs only. */
import { expect, it } from "vitest";
import { databaseUrl, readEnvironment } from "../../config/env";

const url = "postgresql://user:private-value@db.invalid/cms";
it("validates runtime settings independently of migration credentials", () => {
  expect(readEnvironment({ DATABASE_URL: url })).toMatchObject({ DB_HEALTH_TIMEOUT_MS: 5000, LOG_LEVEL: "info" });
});
it.each([undefined, "https://db.invalid/cms", "postgres://", "secret"])("rejects invalid runtime URLs", value => {
  expect(() => readEnvironment({ DATABASE_URL: value })).toThrow(/^DATABASE_URL must be/);
});
it.each(["", "-1", "0", "1.5", "120001", "invalid"])("rejects invalid timeout %s", value => {
  expect(() => readEnvironment({ DATABASE_URL: url, DB_HEALTH_TIMEOUT_MS: value })).toThrow("DB_HEALTH_TIMEOUT_MS");
});
it.each(["", "?sslmode=disable", "?sslmode=require&sslmode=disable", "?sslmode=require&ssl=false"])("requires explicit production TLS", query => {
  expect(() => readEnvironment({ DATABASE_URL: url + query, NODE_ENV: "production" })).toThrow(/^DATABASE_URL requires/);
});
it("accepts verified TLS", () => {
  expect(readEnvironment({ DATABASE_URL: url + "?sslmode=verify-full", NODE_ENV: "production" }).NODE_ENV).toBe("production");
});
it("validates the direct endpoint separately", () => {
  expect(() => databaseUrl({ DATABASE_URL: url }, "DATABASE_URL_UNPOOLED")).toThrow("DATABASE_URL_UNPOOLED");
  expect(() => databaseUrl({ DATABASE_URL_UNPOOLED: url.replace("db.invalid", "db-pooler.invalid") }, "DATABASE_URL_UNPOOLED")).toThrow("direct endpoint");
});
