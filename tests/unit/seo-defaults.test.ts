import { expect, it } from "vitest";
import { catalogPaths, seoInput } from "@/config/content";
import { defaultEntries } from "@/config/content-defaults";
import { homeInfo } from "@/config/pages";
import { seoDefaults } from "@/config/seo-defaults";
import { metadataFor } from "@/config/seo";
import { site } from "@/config/site";
import { pageSeo } from "@/lib/content";

it("provides distinct Dallas search metadata for 15 available pages", () => {
  const paths = ["/", ...catalogPaths(defaultEntries)];
  expect(seoDefaults[0].href).toBe("/");
  expect(seoDefaults).toHaveLength(15);
  for (const field of ["href", "title", "description"] as const) {
    expect(new Set(seoDefaults.map((page) => page[field])).size).toBe(seoDefaults.length);
  }
  for (const [i, data] of seoDefaults.entries()) {
    expect(seoInput.parse(data)).toEqual(data);
    expect(paths).toContain(data.href);
    expect(data.noindex).toBe(false);
    const info = pageSeo({ ...homeInfo, path: data.href }, [{ ...defaultEntries[i], data }]);
    const metadata = metadataFor(info, site.name);
    expect(metadata.title).toBe(data.title + " | " + site.name);
    expect(metadata.description).toBe(data.description);
    expect(metadata.openGraph?.title).toBe(metadata.title);
  }
});
