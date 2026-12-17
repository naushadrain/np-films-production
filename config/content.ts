import { z } from "zod";
import { pages } from "./pages";
import { categories } from "./editorial";

export const sections = {
  gallery:"Photography Gallery", film:"Cinematic Films", service:"Services",
  step:"Experience", faq:"Experience", package:"Packages", header:"Header & Navigation",
  footer:"Footer Management", seo:"SEO Management",
} as const;
export type Kind = keyof typeof sections;
export const kinds = Object.keys(sections) as Kind[];
export const nouns: Record<Kind,string> = {
  gallery:"gallery",film:"film",service:"service",step:"step",faq:"question",package:"package",
  header:"menu link",footer:"footer link",seo:"page override",
};
const line=(max:number)=>z.string().trim().min(1,"Complete this field.").max(max);
const slug=line(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens.");
const path=line(240).regex(/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/, "Use a site path like /portfolio.");
const image=z.string().regex(/^\/(?:home\/[\w.-]+|media\/(?:gallery|library|editorial)\/[a-f0-9-]{36})\.(?:jpg|jpeg|png|webp|avif)$/, "Upload a photo.");
const movie=z.string().regex(/^\/(?:home\/[\w-]+|media\/(?:library|editorial)\/[a-f0-9-]{36})\.(?:mp4|webm)$/, "Upload a film.");
const title=line(140);
const body=line(3000);
const category=z.string().refine(value=>categories.includes(value),"Choose a category.");
export const galleryInput=z.object({
  kind:z.literal("gallery"),title,slug,description:z.string().trim().max(800),
  images:z.array(z.object({url:image,alt:line(200)})).min(1,"Add at least one photo.").max(60)
    .refine(list=>new Set(list.map(item=>item.url)).size===list.length,"Use each photo once."),
});
export const filmInput=z.object({
  kind:z.literal("film"),title,slug:slug.refine(s=>s!=="wedding-films","That collection address is reserved."),
  story:body,poster:image,video:movie,gallery:slug.or(z.literal("")),
});
export const serviceInput=z.object({
  kind:z.literal("service"),title,slug,category,image,heading:title,intro:line(600),question:line(300),answer:body,cta:line(80),
  chapters:z.array(z.tuple([title,body])).min(1).max(20),
});
export const stepInput=z.object({kind:z.literal("step"),title,description:body});
export const faqInput=z.object({kind:z.literal("faq"),title:line(300),category:line(100),answer:body});
export const packageInput=z.object({kind:z.literal("package"),title,focus:line(500),price:line(100)});
export const headerInput=z.object({kind:z.literal("header"),title:line(40),href:path});
export const footerInput=z.object({kind:z.literal("footer"),title:line(60),href:path,group:z.enum(["Explore","Legal"])});
export const seoInput=z.object({kind:z.literal("seo"),title,href:path,description:line(320),noindex:z.boolean(),image:image.or(z.literal(""))});
export const contentInput=z.discriminatedUnion("kind",[galleryInput,filmInput,serviceInput,stepInput,faqInput,packageInput,headerInput,footerInput,seoInput]);
export type Content=z.infer<typeof contentInput>;
export type Item<K extends Kind>=Extract<Content,{kind:K}>;
export const entryInput=z.object({
  id:z.uuid(),revision:z.int().min(0).max(2147483646),position:z.int().min(0).max(9999),published:z.boolean(),data:contentInput
});
export type Entry=z.infer<typeof entryInput>;
export function contentKey(data:Content){
  if("slug" in data)return data.slug;
  if("href" in data)return data.href;
  return data.title.toLowerCase();
}
export function listed<K extends Kind>(rows:Entry[],kind:K):Item<K>[] {
  return rows.filter(row=>row.published).map(row=>row.data).filter((data):data is Item<K>=>data.kind===kind);
}

export function emptyContent(kind:Kind):Content {
  const title="";
  switch(kind){
    case "gallery":return {kind,title,slug:"",description:"",images:[]};
    case "film":return {kind,title,slug:"",story:"",poster:"",video:"",gallery:""};
    case "service":return {kind,title,slug:"",category:categories[0],image:"",heading:"",intro:"",question:"",answer:"",cta:"Book a session",chapters:[["",""]]};
    case "step":return {kind,title,description:""};
    case "faq":return {kind,title,category:"Planning",answer:""};
    case "package":return {kind,title,focus:"",price:"Request a Quote"};
    case "header":return {kind,title,href:""};
    case "footer":return {kind,title,href:"",group:"Explore"};
    case "seo":return {kind,title,href:"",description:"",noindex:false,image:""};
  }
}

export function catalogPaths(entries:Entry[]){
  return [
    ...pages.map(p=>p.path),
    ...listed(entries,"service").map(d=>"/services/"+d.slug),
    ...listed(entries,"gallery").map(d=>"/gallery/"+d.slug),
    ...listed(entries,"film").map(d=>"/films/"+d.slug),
  ];
}
