import { pgTable, text } from "drizzle-orm/pg-core";
import type { SocialPlatform } from "../../config/site";

export const socialLink = pgTable("social_link", {
  platform: text("platform").$type<SocialPlatform>().primaryKey(),
  url: text("url").notNull(),
});
