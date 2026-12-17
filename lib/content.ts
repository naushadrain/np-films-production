import "server-only";
import { desc,eq } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";
import { cacheLife,cacheTag } from "next/cache";
import { getDb } from "@/db";
import { photoGallery,cinematicFilm,studioService,experienceStep,studioQuestion,studioPackage,headerLink,footerLink,seoPage,mediaAsset } from "@/db/schema";
import { catalogPaths,kinds, sections, listed, type Entry, type Kind } from "@/config/content";
import { defaultEntries } from "@/config/content-defaults";
import {studioFaqs} from "@/config/editorial";
import {publishedProjects} from "@/lib/portfolio";
import {publishedStories} from "@/lib/journal";
import {menu} from "@/config/navigation";
import type { PageInfo } from "@/config/pages";

export const CONTENT_TAG="studio-content";
export const tables={
  gallery:photoGallery,film:cinematicFilm,service:studioService,step:experienceStep,faq:studioQuestion,
  package:studioPackage,header:headerLink,footer:footerLink,seo:seoPage,
} satisfies Record<Kind,typeof photoGallery>;

async function read(collections:Kind[],publicOnly:boolean):Promise<Entry[]> {
  if(!collections.length)return [];
  const queries=collections.map(kind=>{
    const table=tables[kind];
    const {id,data,published,revision,position}=table;
    return getDb().select({id,data,published,revision,position}).from(table)
      .where(publicOnly?eq(published,true):undefined);
  });
  const [first,...others]=queries;
  const rows=await (others.length?unionAll(first,others[0],...others.slice(1)):first);
  return rows.sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id));
}

export function studioEntries(allowed:string[]){
  return read(kinds.filter(k=>allowed.includes(sections[k])),false);
}

export function studioMedia(){
  return getDb().select().from(mediaAsset).orderBy(desc(mediaAsset.createdAt));
}

export async function publicEntries(){
  "use cache";
  cacheTag(CONTENT_TAG);
  try {
    const rows=await read(kinds,true);
    cacheLife("days");
    return rows;
  } catch {
    cacheLife("minutes");
    return defaultEntries;
  }
}

export function pageSeo(page:PageInfo,entries:Entry[]):PageInfo {
  const seo=listed(entries,"seo").find(s=>s.href===page.path);
  return seo?{...page,title:seo.title,description:seo.description,image:seo.image||page.image,noindex:page.noindex||seo.noindex}:page;
}

export function serviceLinks(rows:Entry[]){
  return listed(rows,"service").map(s=>({href:"/services/"+s.slug,label:s.title}));
}
export function navigation(rows:Entry[]){
  return listed(rows,"header").map(({title,href})=>({
    label:title,href,children:href==="/services"?[{label:"All Services",href},...serviceLinks(rows)]
      :menu.find(m=>m.href===href)?.children??[],
  }));
}
export function inquiryOptions(rows:Entry[]){
  const service=listed(rows,"service").map(s=>s.title);
  return {service:service.length?service:["General inquiry"],package:listed(rows,"package").map(p=>p.title)};
}

export function questions(rows:Entry[],name:string,location:string){
  const services=listed(rows,"service").map(s=>({name:s.title,question:s.question,answer:s.answer}));
  return [...listed(rows,"faq").map(q=>[q.category,q.title,q.answer]),...studioFaqs(name,location,services)];
}

// Recheck linked destinations after publishing changes so hidden pages leave both menus.
export async function linkedEntries(){
  const rows=await publicEntries();
  const links=[...listed(rows,"header"),...listed(rows,"footer")];
  const valid=new Set(["/",...catalogPaths(rows)]);
  if(links.some(l=>l.href.startsWith("/portfolio/")&&!valid.has(l.href))){
    for(const project of await publishedProjects())valid.add("/portfolio/"+project.slug);
  }
  if(links.some(l=>l.href.startsWith("/journal/"))){
    for(const story of await publishedStories())valid.add("/journal/"+story.slug);
  }
  return rows.filter(({data})=>(data.kind!=="header"&&data.kind!=="footer")||valid.has(data.href));
}
