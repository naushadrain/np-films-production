/** Run the pinned Better Auth generator, retaining its fields and splitting its PostgreSQL output by entity. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "np-auth-schema-"));
try {
  const output = join(dir, "schema.ts");
  execFileSync(
    process.execPath,
    [
      "node_modules/auth/dist/index.mjs",
      "generate",
      "--config",
      "scripts/auth-schema.ts",
      "--adapter",
      "drizzle",
      "--dialect",
      "postgresql",
      "--output",
      output,
      "--yes",
    ],
    { stdio: "inherit", env: { ...process.env, BETTER_AUTH_TELEMETRY: "0" } },
  );
  const generated = readFileSync(output, "utf8");
  const files = {
    user: "users",
    session: "sessions",
    account: "accounts",
    verification: "verifications",
    twoFactor: "two-factor",
    rateLimit: "rate-limit",
  };
  for (const [name, file] of Object.entries(files)) {
    const block = generated
      .split("export const " + name + " = ")[1]
      ?.split("export const ")[0]
      ?.trim();
    if (!block?.startsWith("pgTable("))
      throw Error("Unexpected generator output for " + name);
    const source = block
      .replace(/timestamp\((".*?")\)/g, "timestamp($1, { withTimezone: true })")
      .replace(
        'index("twoFactor_userId_idx")',
        'uniqueIndex("twoFactor_userId_idx")',
      )
      .replace(
        'index("account_userId_idx").on(table.userId)',
        'index("account_userId_idx").on(table.userId), uniqueIndex("account_provider_identity").on(table.providerId, table.accountId)',
      );
    const helpers = [
      "pgTable",
      "text",
      "bigint",
      "timestamp",
      "boolean",
      "integer",
      "index",
      "uniqueIndex",
    ].filter((h) => source.includes(h + "("));
    writeFileSync(
      "db/schema/" + file + ".ts",
      "/** Generated from Better Auth " +
        name +
        " metadata. Regenerate with npm run auth:schema. */\nimport { " +
        helpers.join(", ") +
        " } from 'drizzle-orm/pg-core';\n" +
        (source.includes("user.id")
          ? "import { user } from './users';\n"
          : "") +
        "\nexport const " +
        name +
        " = " +
        source +
        "\n",
    );
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
