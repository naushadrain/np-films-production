/** Homepage hero slider. Each slide carries its own image and copy, managed from the studio dashboard. */
import { boolean, index, integer, pgTable, text } from "drizzle-orm/pg-core";
import { entityColumns } from "./common";

export const homeSlide = pgTable(
  "home_slide",
  {
    ...entityColumns(),
    /** Public path, e.g. /uploads/home-slides/<uuid>.webp */
    imageUrl: text("image_url").notNull(),
    imageAlt: text("image_alt").notNull().default(""),
    /** Short name for the slider control, e.g. "Engagements". */
    label: text("label").notNull(),
    kicker: text("kicker").notNull().default(""),
    title: text("title").notNull(),
    /** Optional second heading line, shown in italics. */
    titleAccent: text("title_accent").notNull().default(""),
    description: text("description").notNull().default(""),
    ctaLabel: text("cta_label").notNull().default(""),
    ctaHref: text("cta_href").notNull().default(""),
    position: integer("position").notNull().default(0),
    published: boolean("published").notNull().default(true),
  },
  (table) => [index("home_slide_order_idx").on(table.published, table.position)],
);

export type HomeSlide = typeof homeSlide.$inferSelect;
