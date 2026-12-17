import { expect, it, vi } from "vitest";
import { deleteAsset } from "@/app/(dashboard)/admin/content-actions";
import { homeSlide, mediaAsset } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { deleteLibraryFile } from "@/lib/uploads";

vi.mock("@/lib/auth/access", () => ({
  requirePermission: vi.fn(async () => ({ user: { id: "editor" } })),
}));
vi.mock("@/lib/uploads", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/uploads")>()),
  deleteLibraryFile: vi.fn(),
}));
vi.mock("@/db/auth-client", () => ({
  authDb: () => ({ transaction: async (run: (db: typeof tx) => unknown) => run(tx) }),
}));

const url = "/media/library/49b99bee-9534-40bb-95a7-711daa5c5a0e.jpg";
const locked = vi.fn(() => [{ url }]);
const slides = vi.fn((): { imageUrl: string; published: boolean; ctaHref: string }[] => []);
const tx = {
  select: () => ({
    from(table: unknown) {
      if (table === mediaAsset) return { where: () => ({ for: locked }) };
      if (table === homeSlide) return slides();
      return Object.assign([], { orderBy: () => [] });
    },
  }),
  delete: vi.fn(() => ({ where: vi.fn() })),
  insert: vi.fn(() => ({ values: vi.fn() })),
};

it("requires media permissions and rejects stale or referenced files before storage deletion", async () => {
  locked.mockReturnValueOnce([]);
  expect((await deleteAsset(url, 2)).ok).toBe(false);
  expect(requirePermission).toHaveBeenCalledWith("media.manage");
  slides.mockReturnValueOnce([{ imageUrl: url, published: false, ctaHref: "" }]);
  expect((await deleteAsset(url, 1)).message).toContain("draft");
  expect(tx.delete).not.toHaveBeenCalled();
  expect(deleteLibraryFile).not.toHaveBeenCalled();
});

it("deletes an unused file and reports storage failures", async () => {
  vi.mocked(deleteLibraryFile).mockRejectedValueOnce(new Error("Unavailable"));
  expect((await deleteAsset(url, 1)).ok).toBe(false);
  expect((await deleteAsset(url, 1)).ok).toBe(true);
  expect(tx.delete).toHaveBeenCalledWith(mediaAsset);
  expect(deleteLibraryFile).toHaveBeenCalledWith(url);
});
