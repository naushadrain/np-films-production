/** Portfolio projects shown at /portfolio and /portfolio/<slug>, managed from the studio dashboard. */
import { boolean, index, integer, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { entityColumns } from "./common";

export const portfolioProject = pgTable(
  "portfolio_project",
  {
    ...entityColumns(),
    /** Public address. Set once from the title so shared links keep working after edits. */
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    /** One of `categories` in config/editorial.ts. Validated on save. */
    category: text("category").notNull(),
    /** Plain text for the page header and search results. */
    summary: text("summary").notNull().default(""),
    /** Sanitized HTML from the text editor. */
    description: text("description").notNull().default(""),
    /** Ordered photos. The first is the cover. */
    images: jsonb("images").$type<{ url: string; alt: string }[]>().notNull().default([]),
    position: integer("position").notNull().default(0),
    published: boolean("published").notNull().default(true),
  },
  (table) => [index("portfolio_project_order_idx").on(table.published, table.position)],
);
