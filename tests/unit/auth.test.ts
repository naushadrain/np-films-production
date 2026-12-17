/** Policy and boundary contracts for unconfigured or unauthenticated requests. */
import { describe, expect, it, vi } from "vitest";
import {
  permissions,
  grants,
  canManageTarget,
  workspaceSections,
} from "../../lib/auth/policy";
import { readAuthEnvironment } from "../../config/auth-env";
import { GET, POST } from "../../app/api/auth/[...all]/route";
import { principal, requirePermission } from "../../lib/auth/access";
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [] }),
  headers: async () => new Headers(),
}));
describe("studio access boundaries", () => {
  it("keeps customers out of staff features", () => {
    expect(grants.CUSTOMER).toHaveLength(0);
    expect(workspaceSections([])).not.toContain("Bookings");
  });
  it("unions exact permissions without granting unrelated sections", () => {
    expect(workspaceSections(grants.ACCOUNTANT)).toContain("Invoices");
    expect(workspaceSections(["customers.manage","cms.manage"])).not.toContain("Invoices");
    const s = workspaceSections(["cms.manage", "bookings.manage"]);
    expect(s).toContain("Bookings");
    expect(s).toContain("Portfolio");
    expect(s).not.toContain("Website Settings");
  });
  it("reserves policy administration for root", () => {
    expect(grants.SUPER_ADMIN).toEqual(permissions);
    expect(grants.ADMIN).not.toContain("roles.manage");
  });
  it("blocks self modification and changes to another root", () => {
    expect(canManageTarget("a", "a", [])).toBe(false);
    expect(canManageTarget("a", "b", ["SUPER_ADMIN"])).toBe(false);
  });
  it("denies an unauthenticated dashboard principal and privileged operation", async () => {
    expect(await principal()).toBeNull();
    await expect(requirePermission("cms.manage")).rejects.toThrow(
      "Access denied",
    );
  });
  it.each([
    "sign-up/email",
    "admin/create-user",
    "get-session",
    "list-sessions",
    "two-factor/view-backup-codes",
    "totp/generate",
  ])("keeps %s off the public API", async (path) => {
    const r = new Request("http://localhost/api/auth/" + path);
    expect((await GET(r)).status).toBe(404);
    expect((await POST(r)).status).toBe(404);
  });
  it("rejects insecure production origins without printing secrets", () => {
    expect(() =>
      readAuthEnvironment({
        NODE_ENV: "production",
        BETTER_AUTH_URL: "http://localhost:3000",
        BETTER_AUTH_SECRET: "private",
      }),
    ).toThrow(/^Invalid authentication settings: (?!.*private)/);
  });
});
