/** Generated from Better Auth rateLimit metadata. Regenerate with npm run auth:schema. */
import { pgTable, text, bigint, integer } from 'drizzle-orm/pg-core';

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});
