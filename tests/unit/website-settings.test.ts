import { beforeEach, expect, it, vi } from "vitest";
import { updateTag } from "next/cache";
import { defaultSettings, websiteSettingsInput } from "@/config/website-settings";
import { publishWebsiteSettings } from "@/app/(dashboard)/admin/website-settings-actions";
import { requirePermission } from "@/lib/auth/access";

const db = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("@/db/auth-client", () => ({ authDb: () => db }));
vi.mock("@/lib/auth/access", () => ({ requirePermission: vi.fn(async () => ({ user: { id: "admin" } })) }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
beforeEach(() => vi.clearAllMocks());

it("accepts the existing public defaults and optional contact fields", () => {
  expect(websiteSettingsInput.parse(defaultSettings)).toEqual(defaultSettings);
  const values = { ...defaultSettings, email: "  studio@example.com ", nepalPhone: "+977 9812345678" };
  expect(websiteSettingsInput.parse(values).email).toBe("studio@example.com");
});

it.each([{ email: "typo" }, { usaPhone: "++44" }, { location: " " }, { homeTitle: "" }])(
  "rejects invalid settings before saving", async change => {
    expect((await publishWebsiteSettings({ ...defaultSettings, ...change }, 0)).ok).toBe(false);
    expect(db.transaction).not.toHaveBeenCalled();
  },
);

it("requires the settings grant and invalidates public reads after publication", async () => {
  db.transaction.mockResolvedValueOnce(true);
  expect(await publishWebsiteSettings(defaultSettings, 2)).toMatchObject({ ok: true, snapshot: { revision: 3 } });
  expect(requirePermission).toHaveBeenCalledWith("settings.manage");
  expect(updateTag).toHaveBeenCalledWith("website-settings");
});

it("keeps a stale draft from being reported as published", async () => {
  db.transaction.mockResolvedValueOnce(false);
  expect((await publishWebsiteSettings(defaultSettings, 1)).ok).toBe(false);
  expect(updateTag).not.toHaveBeenCalled();
});
