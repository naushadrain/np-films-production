import { beforeEach, expect, it, vi } from "vitest";
import { createUsers } from "@/app/(dashboard)/admin/account-actions";
import { parseNewUsers } from "@/lib/auth/new-users";
import { account, role, session, userRole, user, audit } from "@/db/schema";

const actor = {
  user: { id: "root" },
  sessionId: "session",
  roles: ["SUPER_ADMIN"],
  rights: ["roles.manage", "users.create"],
};
const live = vi.fn(() => actor);
const authorize = vi.fn(() => actor);
const verify = vi.fn();
const send = vi.fn();
const existing = vi.fn((): { id: string }[] => []);
const insert = vi.fn();
const tx = {
  execute: vi.fn(),
  select: () => ({
    from(table: unknown) {
      if (table === session)
        return { innerJoin: () => ({ where: () => [{ id: "session" }] }) };
      if (table === role)
        return [
          { name: "EDITOR", id: "editor" },
          { name: "SUPPORT", id: "support" },
        ];
      return { where: existing };
    },
  }),
  insert: (table: unknown) => ({
    values: (rows: unknown) => insert(table, rows),
  }),
  delete: () => ({ where: vi.fn() }),
};
vi.mock("@/db/auth-client", () => ({
  authDb: () => ({ transaction: (run: (db: typeof tx) => unknown) => run(tx) }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/config/auth-env", () => ({
  readAuthEnvironment: () => ({ BETTER_AUTH_SECRET: "test" }),
}));
vi.mock("@/lib/auth/access", () => ({
  principal: () => actor,
  requirePermission: () => authorize(),
}));
vi.mock("@/lib/auth/store", () => ({
  identityGrants: () => live(),
  withinLimit: () => true,
}));
vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({
    api: { verifyPassword: verify, sendVerificationEmail: send },
    $context: { password: { hash: async () => "hashed" } },
  }),
}));

function batch() {
  const form = new FormData();
  form.set("password", "admin-confirmation");
  for (const [email, role] of [
    ["A@example.com", "EDITOR"],
    ["b@example.com", "SUPPORT"],
  ]) {
    form.append("email", email);
    form.append("role", role);
    form.append("newPassword", "test-password-" + role);
  }
  return form;
}

beforeEach(() => {
  vi.clearAllMocks();
});

it("creates verified-by-email credentials and assigns distinct roles in row order", async () => {
  const result = await createUsers(batch());
  expect(result.ok).toBe(true);
  expect(verify).toHaveBeenCalledOnce();
  expect(insert).toHaveBeenCalledWith(user, [
    expect.objectContaining({ email: "a@example.com", emailVerified: false }),
    expect.objectContaining({ email: "b@example.com", emailVerified: false }),
  ]);
  expect(insert).toHaveBeenCalledWith(account, [
    expect.objectContaining({ password: "hashed", providerId: "credential" }),
    expect.objectContaining({ password: "hashed", providerId: "credential" }),
  ]);
  expect(insert).toHaveBeenCalledWith(userRole, [
    expect.objectContaining({ roleId: "editor" }),
    expect.objectContaining({ roleId: "support" }),
  ]);
  expect(insert).toHaveBeenCalledWith(audit, expect.any(Array));
  expect(send).toHaveBeenCalledTimes(2);
  expect(
    JSON.stringify([result, insert.mock.calls.map(([, rows]) => rows), send.mock.calls]),
  ).not.toContain("test-password");
});

it("blocks ordinary admins, revoked grants, bad confirmation and existing users", async () => {
  authorize.mockReturnValueOnce({ ...actor, roles: ["ADMIN"] });
  expect((await createUsers(batch())).ok).toBe(false);
  live.mockReturnValueOnce({ ...actor, rights: [] });
  expect((await createUsers(batch())).ok).toBe(false);
  verify.mockRejectedValueOnce(Error("denied"));
  expect((await createUsers(batch())).ok).toBe(false);
  existing.mockReturnValueOnce([{ id: "existing" }]);
  expect((await createUsers(batch())).ok).toBe(false);
  expect(insert).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});

it("rejects duplicate emails, invalid rows and reserved roles", () => {
  const duplicate = batch();
  duplicate.append("email", "a@example.com");
  duplicate.append("role", "SUPPORT");
  duplicate.append("newPassword", "test-password-extra");
  expect(parseNewUsers(duplicate).success).toBe(false);
  const invalid = batch();
  invalid.delete("role");
  expect(parseNewUsers(invalid).success).toBe(false);
  invalid.append("role", "SUPER_ADMIN");
  invalid.append("role", "SUPPORT");
  expect(parseNewUsers(invalid).success).toBe(false);
});
