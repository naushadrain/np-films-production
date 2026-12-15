import { boolean, date, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import type { Frame } from "../../components/home/Photo";

export const journalStory = pgTable("journal_story", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  intro: text("intro").notNull(),
  frame: text("frame").$type<Frame>().notNull(),
  service: text("service").notNull(),
  date: date("date").notNull(),
  sections: jsonb("sections").$type<[string, string][]>().notNull(),
  published: boolean("published").notNull().default(false),
});

export type Story = typeof journalStory.$inferSelect;
