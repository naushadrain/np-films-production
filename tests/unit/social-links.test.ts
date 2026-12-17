import { beforeEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { SocialLinksEditor } from "@/components/admin/SocialLinksEditor";
import { SocialLinks } from "@/components/layout/Brand";
import { saveSocialLink, setSocialVisibility } from "@/app/(dashboard)/admin/social-actions";
import { publicSocialLinks } from "@/lib/social-links";
import { requirePermission } from "@/lib/auth/access";
import { updateTag } from "next/cache";

const db = vi.hoisted(() => {
  const upsert = vi.fn();
  const remove = vi.fn();
  const values = vi.fn(() => ({ onConflictDoUpdate: upsert }));
  const returning = vi.fn();
  const set = vi.fn(()=>({where:()=>({returning})}));
  const tx = { insert: () => ({ values }), delete: () => ({ where: remove }), update:()=>({set}) };
  return { upsert, remove, values, set, returning, transaction: (run: (t: typeof tx) => Promise<unknown>) => run(tx) };
});
vi.mock("@/db/auth-client", () => ({ authDb: () => db }));
vi.mock("@/lib/auth/access", () => ({ requirePermission: vi.fn(async () => ({ user: { id: "editor" } })) }));
vi.mock("@/lib/social-links", () => ({ SOCIAL_LINKS_TAG: "social-links", publicSocialLinks: vi.fn() }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
beforeEach(() => vi.clearAllMocks());

it("lists every platform with actions matching its saved visibility", () => {
  const html = renderToStaticMarkup(createElement(SocialLinksEditor, { profiles: {
    facebook: { url: "https://facebook.com/example", enabled: true },
    youtube: { url: "https://youtube.com/example", enabled: false },
  }}));
  expect(html.match(/scope="row"/g)).toHaveLength(6);
  expect(html).toContain("1 of 6 enabled");
  expect(html).toContain('aria-label="Disable Facebook"');
  expect(html).toContain('aria-label="Enable YouTube"');
  expect(html).toContain('aria-label="Edit YouTube"');
  expect(html).toContain('aria-label="Remove Facebook"');
  expect(html).toContain('aria-label="Add link for TikTok"');
  expect(html).not.toContain("<dialog");
});

it("saves one profile, clears it on a blank value, and refreshes the public links", async () => {
  const url = "https://www.instagram.com/example/";
  expect((await saveSocialLink("instagramUSA", " " + url + " ")).ok).toBe(true);
  expect(db.values).toHaveBeenCalledWith({ platform: "instagramUSA", url });
  expect(db.upsert).toHaveBeenCalledOnce();
  expect((await saveSocialLink("instagramUSA", "")).ok).toBe(true);
  expect(db.remove).toHaveBeenCalledOnce();
  expect(requirePermission).toHaveBeenCalledWith("cms.manage");
  expect(updateTag).toHaveBeenCalledTimes(2);
});

it.each(["http://youtube.com/profile", "https://youtube.com.example.org/profile", "https://name@youtube.com/profile"])(
  "rejects invalid YouTube profile URL %s", async url => {
    expect((await saveSocialLink("youtube", url)).ok).toBe(false);
    expect(db.values).not.toHaveBeenCalled();
  },
);

it.each(["https://x.com/example", "https://twitter.com/example"])("supports the X icon for %s", async url => {
  expect((await saveSocialLink("twitter", url)).ok).toBe(true);
  vi.mocked(publicSocialLinks).mockResolvedValue({ twitter: url });
  const html = renderToStaticMarkup(await SocialLinks({ email: "" }));
  expect(html).toContain('aria-label="X (Twitter)"');
  expect(html).toContain('href="' + url + '"');
  expect(html).toContain("<svg");
});

it("renders configured public profiles with accessible names and omits empty profiles", async () => {
  vi.mocked(publicSocialLinks).mockResolvedValue({ instagramNepal: "https://instagram.com/example" });
  const html = renderToStaticMarkup(await SocialLinks({ email: "" }));
  expect(html).toContain('href="https://instagram.com/example"');
  expect(html).toContain('aria-label="Instagram Nepal"');
  expect(html).not.toContain("Instagram USA");
  vi.mocked(publicSocialLinks).mockResolvedValue({});
  expect(renderToStaticMarkup(await SocialLinks({}))).toBe("");
});

it("shows only visible profiles in the footer", async () => {
  vi.mocked(publicSocialLinks).mockResolvedValue({ facebook: "https://facebook.com/example" });
  const html = renderToStaticMarkup(await SocialLinks({ email: "" }));
  expect(html.match(/<svg /g)).toHaveLength(1);
  expect(html).not.toContain("aria-disabled");
  expect(html.match(/<a /g)).toHaveLength(1);
  expect(html).toContain('href="https://facebook.com/example"');
});

it("disables and re-enables a saved profile without removing or rewriting its URL",async()=>{
  const url="https://facebook.com/example"
  for(const enabled of [false,true]){
    db.returning.mockResolvedValueOnce([{platform:"facebook"}])
    expect((await setSocialVisibility("facebook",url,enabled)).ok).toBe(true)
    expect(db.set).toHaveBeenLastCalledWith({enabled})
  }
  expect(requirePermission).toHaveBeenCalledWith("cms.manage")
  expect(db.remove).not.toHaveBeenCalled()
  expect(updateTag).toHaveBeenCalledTimes(2)
  db.returning.mockResolvedValueOnce([])
  expect((await setSocialVisibility("facebook",url,false)).ok).toBe(false)
  expect(updateTag).toHaveBeenCalledTimes(2)
})
