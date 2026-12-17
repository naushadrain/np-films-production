import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { loadDatabaseEnvironment } from "../config/database";
import { seoInput } from "../config/content";
import { seoDefaults } from "../config/seo-defaults";
import { authDb } from "../db/auth-client";
import { seoPage, studioService } from "../db/schema";

async function seed() {
  loadDatabaseEnvironment();
  const db = authDb();
  try {
    const result = await db.transaction(async (tx) => {
      const services = await tx
        .select({ key: studioService.key })
        .from(studioService)
        .where(eq(studioService.published, true));
      const rows = seoDefaults
        .filter(
          (p) =>
            !p.href.startsWith("/services/") || services.some((s) => p.href === "/services/" + s.key),
        )
        .map((page, i) => ({
          id: randomUUID(),
          key: page.href,
          data: seoInput.parse(page),
          position: (i + 1) * 10,
          published: true,
        }));
      const inserted = await tx
        .insert(seoPage)
        .values(rows)
        .onConflictDoNothing({ target: seoPage.key })
        .returning({ key: seoPage.key });
      const saved = await tx
        .select()
        .from(seoPage)
        .where(
          inArray(
            seoPage.key,
            rows.map((r) => r.key),
          ),
        );
      if (saved.length !== rows.length) throw Error("Incomplete seed");
      for (const { key } of inserted) {
        const row = saved.find((s) => s.key === key);
        const expected = rows.find((r) => r.key === key);
        if (
          !row?.published ||
          row.data.kind !== "seo" ||
          row.data.title !== expected?.data.title ||
          row.data.description !== expected.data.description ||
          row.data.noindex
        )
          throw Error("Invalid SEO row");
      }
      return {
        added: inserted.length,
        preserved: saved.length - inserted.length,
        published: saved.filter((s) => s.published).length,
      };
    });
    console.log("SEO pages", result);
  } finally {
    await db.$client.end();
  }
}

seed().catch((error: unknown) => {
  console.error("SEO seed failed.", error instanceof Error ? error.name : "Unknown error");
  process.exitCode = 1;
});
