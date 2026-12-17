import { beforeEach, expect, it, vi } from "vitest";
import { updateTag } from "next/cache";
import { saveTestimonial, deleteTestimonial } from "@/app/(dashboard)/admin/testimonial-actions";
import { requirePermission } from "@/lib/auth/access";
import { audit } from "@/db/schema";

const db = vi.hoisted(() => {
  const returning = vi.fn();
  const where = vi.fn(() => ({ returning }));
  const set = vi.fn(() => ({ where }));
  const values = vi.fn(() => ({ onConflictDoNothing: () => ({ returning }) }));
  const insert = vi.fn((table: unknown) => ({ table, values }));
  const tx = { insert, update: () => ({ set }), delete: () => ({ where }) };
  return { returning, set, values, insert, transaction: vi.fn(async (run: (t: typeof tx) => Promise<boolean>) => run(tx)) };
});
vi.mock("@/db/auth-client", () => ({ authDb: () => db }));
vi.mock("@/lib/auth/access", () => ({ requirePermission: vi.fn(async () => ({ user: { id: "editor" } })) }));
vi.mock("@/lib/testimonials", () => ({ TESTIMONIALS_TAG: "testimonials" }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));

const entry = {
  id: "d590a872-0c42-4693-8c25-a525f92194c1", revision: 0, position: 3,
  attribution: " Client ", quote: " First line\nSecond line ", published: true,
};
beforeEach(() => {
  vi.clearAllMocks();
  db.returning.mockResolvedValue([{ id: entry.id }]);
});

it("publishes trimmed text, unpublishes and removes the quote with audit and refresh", async () => {
  expect((await saveTestimonial(entry)).ok).toBe(true);
  expect(db.values).toHaveBeenCalledWith({
    id: entry.id, attribution: "Client", quote: "First line\nSecond line", position: 3, published: true,
  });
  expect((await saveTestimonial({ ...entry, revision: 1, published: false })).ok).toBe(true);
  expect(db.set).toHaveBeenCalledWith(expect.objectContaining({ revision: 2, published: false }));
  expect((await deleteTestimonial(entry.id, 2)).ok).toBe(true);
  expect(requirePermission).toHaveBeenCalledWith("cms.manage");
  expect(db.insert.mock.calls.filter(([table]) => table === audit)).toHaveLength(3);
  expect(updateTag).toHaveBeenCalledWith("testimonials");
  expect(updateTag).toHaveBeenCalledTimes(3);
});

it("rejects invalid content and unsaved deletions before writing", async () => {
  for (const fields of [{ quote: " " }, { attribution: "" }, { position: -1 }, { quote: "x".repeat(2001) }]) {
    expect((await saveTestimonial({ ...entry, ...fields })).ok).toBe(false);
  }
  expect((await deleteTestimonial(entry.id, 0)).ok).toBe(false);
  expect(db.transaction).not.toHaveBeenCalled();
});

it("leaves audit and caches untouched on conflicting edits and deletions", async () => {
  db.returning.mockResolvedValue([]);
  expect((await saveTestimonial({ ...entry, revision: 1 })).ok).toBe(false);
  expect((await deleteTestimonial(entry.id, 1)).ok).toBe(false);
  expect(db.insert).not.toHaveBeenCalled();
  expect(updateTag).not.toHaveBeenCalled();
});
