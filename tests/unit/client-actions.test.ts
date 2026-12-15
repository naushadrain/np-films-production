import { afterEach, expect, it, vi } from "vitest";
import { changeRequestStatus, requestDetails } from "../../app/(dashboard)/admin/client-actions";
import { requirePermission } from "../../lib/auth/access";
import { getDb } from "../../db";

vi.mock("../../lib/auth/access", () => ({ requirePermission: vi.fn() }));
vi.mock("../../db", () => ({ getDb: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const id = "a19ba808-eab2-4c09-b426-a293fdd61628";
afterEach(() => vi.resetAllMocks());

it.each([
  ["booking", "bookings.manage", "Pending", "Confirmed"],
  ["contact", "customers.manage", "New", "Read"],
] as const)("checks the live grant before reading or updating a %s", async (kind, permission, previous, status) => {
  vi.mocked(requirePermission).mockRejectedValue(new Error("Access denied."));
  await expect(requestDetails(id, kind)).rejects.toThrow("Access denied.");
  await expect(changeRequestStatus(id, kind, previous, status)).rejects.toThrow("Access denied.");
  expect(requirePermission).toHaveBeenCalledWith(permission);
  expect(getDb).not.toHaveBeenCalled();
});

it("rejects a contact-only status on a booking before writing", async () => {
  expect(await changeRequestStatus(id, "booking", "Pending", "Read")).toMatchObject({ ok: false, message: expect.stringMatching(/valid status/) });
  expect(getDb).not.toHaveBeenCalled();
});
