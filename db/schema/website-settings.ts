import { sql } from "drizzle-orm";
import { check, integer, pgTable, text } from "drizzle-orm/pg-core";

export const websiteSettings = pgTable("website_settings", {
  id: integer("id").primaryKey(),
  revision: integer("revision").notNull(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull(),
  location: text("location").notNull(),
  email: text("email").notNull(),
  usaPhone: text("usa_phone").notNull(),
  nepalPhone: text("nepal_phone").notNull(),
  businessHours: text("business_hours").notNull(),
  homeTitle: text("home_title").notNull(),
  homeDescription: text("home_description").notNull(),
}, table => [check("website_settings_singleton", sql`${table.id} = 1`)]);
