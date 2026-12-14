/** About Us page content. A single row (id = 1) edited from the studio dashboard. */
import { sql } from "drizzle-orm";
import { check, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const aboutPage = pgTable(
  "about_page",
  {
    id: integer("id").primaryKey().default(1),
    // Page header (also used for the page's search title and description)
    heroLabel: text("hero_label").notNull(),
    heroTitle: text("hero_title").notNull(),
    heroDescription: text("hero_description").notNull(),
    heroImageUrl: text("hero_image_url").notNull(),
    heroImageAlt: text("hero_image_alt").notNull().default(""),
    // Founder introduction
    introHeading: text("intro_heading").notNull(),
    /** Paragraphs separated by a blank line. */
    introBody: text("intro_body").notNull(),
    // Image and text row
    featureImageUrl: text("feature_image_url").notNull(),
    featureImageAlt: text("feature_image_alt").notNull().default(""),
    featureCaption: text("feature_caption").notNull().default(""),
    featureHeading: text("feature_heading").notNull(),
    featureBody: text("feature_body").notNull(),
    // Values
    valuesHeading: text("values_heading").notNull(),
    valuesBody: text("values_body").notNull(),
    // Portfolio teaser and closing link
    portfolioHeading: text("portfolio_heading").notNull().default(""),
    linkLabel: text("link_label").notNull().default(""),
    linkHref: text("link_href").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
  },
  (table) => [check("about_page_singleton", sql`${table.id} = 1`)],
);

export type AboutPage = typeof aboutPage.$inferSelect;
