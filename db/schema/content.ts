import { boolean,check,index,integer,jsonb,pgTable,text,uuid,timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { Content } from "../../config/content";

// All collections use the same publishing operations. Each table accepts only its own payload.
function collection(name:string,kind:Content["kind"]) {
  return pgTable(name,{
    id:uuid("id").primaryKey(),
    key:text("key").notNull().unique(),
    data:jsonb("data").$type<Content>().notNull(),
    position:integer("position").notNull().default(0),
    published:boolean("published").notNull().default(false),
    revision:integer("revision").notNull().default(1),
  },t=>[
    check(name+"_kind",sql`(${t.data}->>'kind') IS NOT DISTINCT FROM ${sql.raw("'"+kind+"'")}`),
    index(name+"_listing").on(t.published,t.position),
  ]);
}
export const photoGallery=collection("photo_gallery","gallery");
export const cinematicFilm=collection("cinematic_film","film");
export const studioService=collection("studio_service","service");
export const experienceStep=collection("experience_step","step");
export const studioQuestion=collection("studio_question","faq");
export const studioPackage=collection("studio_package","package");
export const headerLink=collection("header_link","header");
export const footerLink=collection("footer_link","footer");
export const seoPage=collection("seo_page","seo");

export const mediaAsset=pgTable("media_asset",{
  url:text("url").primaryKey(),
  title:text("title").notNull(),
  kind:text("kind").notNull(),
  bytes:integer("bytes").notNull(),
  folder:text("folder").notNull(),
  alt:text("alt").notNull().default(""),
  caption:text("caption").notNull().default(""),
  revision:integer("revision").notNull().default(1),
  createdAt:timestamp("created_at",{withTimezone:true,mode:"string"}).defaultNow().notNull()
});
export type Asset=typeof mediaAsset.$inferSelect;
