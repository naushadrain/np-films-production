import {expect,it,vi} from "vitest";
import {catalogPaths,contentKey,entryInput,listed,sections,type Entry} from "@/config/content";
import {defaultEntries} from "@/config/content-defaults";
import {inquiryOptions,navigation,pageSeo,questions,tables} from "@/lib/content";
import {homeInfo} from "@/config/pages";
import {formCatalog,validate} from "@/config/inquiry";
import {changeContent} from "@/app/(dashboard)/admin/content-actions";
import {requirePermission} from "@/lib/auth/access";
import {workspaceSections} from "@/lib/auth/policy";
import {getTableName} from "drizzle-orm";
import {readFileSync} from "node:fs";

vi.mock("@/lib/auth/access",()=>({requirePermission:vi.fn(async()=>{throw new Error("Denied")})}));

const gallery:Entry={
  id:"fa64beda-4ab8-4cd0-88cf-449c6a6ee700",revision:0,published:true,position:0,
  data:{kind:"gallery",title:"A gallery",slug:"one-day",description:"",images:[{url:"/home/portrait.jpg",alt:"A portrait"}]},
};

it("matches each content kind to a migrated table and validates the existing public catalog",()=>{
  const migration=readFileSync("db/migrations/0009_studio_content.sql","utf8");
  expect(Object.keys(tables).sort()).toEqual(Object.keys(sections).sort());
  const unique=new Set<string>();
  for(const table of Object.values(tables))expect(migration).toContain('CREATE TABLE "' +getTableName(table)+'"');
  for(const row of defaultEntries){
    const {data}=entryInput.parse(row);
    unique.add(data.kind+"/"+contentKey(data));
    expect(migration).toContain(row.id);
  }
  expect(unique.size).toBe(defaultEntries.length);
});

it("checks the appropriate permission before writing each collection",async()=>{
  expect(workspaceSections(["galleries.manage"])).toContain("Photography Gallery");
  expect(workspaceSections(["galleries.manage"])).not.toContain("Services");
  await expect(changeContent(gallery)).rejects.toThrow("Denied");
  expect(requirePermission).toHaveBeenLastCalledWith("galleries.manage");
  await expect(changeContent(defaultEntries[0],true)).rejects.toThrow("Denied");
  expect(requirePermission).toHaveBeenLastCalledWith("cms.manage");
});

it("prevents unsafe links, duplicate gallery photos and reserved film slugs",async()=>{
  const photo={url:"/home/portrait.jpg",alt:"Portrait"};
  for(const data of [
    {kind:"header",title:"Link",href:"//outside.invalid"},
    {...gallery.data,images:[photo,photo]},
    {...gallery.data,images:[{...photo,alt:" "}]},
    {...listed(defaultEntries,"film")[0],slug:"wedding-films"},
    {...listed(defaultEntries,"film")[0],video:"/home/portrait.jpg"},
  ]){
    expect(entryInput.safeParse({...gallery,data}).success).toBe(false);
  }
});

it("uses the published catalog for pages, menu, FAQs and form validation",()=>{
  const sample=listed(defaultEntries,"service")[0];
  const entry:Entry={...gallery,data:{...sample,title:"Studio portraits",slug:"studio-portraits"}};
  const rows=[...defaultEntries.filter(e=>e.data.kind!=="service"),entry,{...gallery,published:false}];
  expect(catalogPaths(rows)).toContain("/services/studio-portraits");
  expect(catalogPaths(rows)).not.toContain("/gallery/one-day");
  expect(navigation(rows).find(l=>l.href==="/services")?.children).toContainEqual({label:"Studio portraits",href:"/services/studio-portraits"});
  expect(questions(rows,"Studio","Location").some(([category])=>category==="Studio portraits")).toBe(true);
  const serviceFields=formCatalog(inquiryOptions(rows)).steps[0].fields;
  expect(validate(serviceFields,{service:"Studio portraits"})).toEqual({});
  expect(validate(serviceFields,{service:sample.title})).toHaveProperty("service");
});

it("applies SEO overrides only to their page and honors existing exclusions",()=>{
  const seo:Entry={...gallery,data:{kind:"seo",title:"Search",href:"/",description:"Studio",image:"",noindex:false}};
  expect(pageSeo(homeInfo,[seo]).title).toBe("Search");
  expect(pageSeo(homeInfo,[{...seo,published:false}])).toBe(homeInfo);
  expect(pageSeo({...homeInfo,noindex:true},[seo]).noindex).toBe(true);
});
