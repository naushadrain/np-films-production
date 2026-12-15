import { boolean, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";

export const testimonial = pgTable("testimonial", {
  id: uuid("id").primaryKey(),
  attribution: text("attribution").notNull(),
  quote: text("quote").notNull(),
  published: boolean("published").notNull().default(false),
  position: integer("position").notNull().default(0),
  revision: integer("revision").notNull().default(1),
});

export type Testimonial = typeof testimonial.$inferSelect;
