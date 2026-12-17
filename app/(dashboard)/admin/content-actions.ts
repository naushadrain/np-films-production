"use server";

import { and,eq } from "drizzle-orm";
import { mediaUsage } from "@/config/media-usage";
import { deleteLibraryFile, uploadedUrl } from "@/lib/uploads";
import { updateTag } from "next/cache";
import { z } from "zod";
import { contentKey,entryInput,type Entry } from "@/config/content";
import { authDb } from "@/db/auth-client";
import { audit,mediaAsset,type Asset,homeSlide,aboutPage,portfolioProject } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { CONTENT_TAG,tables } from "@/lib/content";

const conflict={ok:false,message:"This entry changed. Reload the dashboard before editing again."};

async function readUsage(db: Pick<ReturnType<typeof authDb>, "select">) {
  const [slides, about, projects, ...collections] = await Promise.all([
    db.select({imageUrl:homeSlide.imageUrl, ctaHref:homeSlide.ctaHref, published:homeSlide.published}).from(homeSlide),
    db.select({heroImageUrl:aboutPage.heroImageUrl, featureImageUrl:aboutPage.featureImageUrl,
      portfolioHeading:aboutPage.portfolioHeading, linkHref:aboutPage.linkHref}).from(aboutPage),
    db.select({slug:portfolioProject.slug, images:portfolioProject.images, category:portfolioProject.category,
      published:portfolioProject.published}).from(portfolioProject).orderBy(portfolioProject.position,portfolioProject.createdAt),
    ...[tables.gallery,tables.film,tables.service,tables.seo].map(t =>
      db.select({data:t.data,published:t.published}).from(t).orderBy(t.position,t.id)),
  ]);
  return mediaUsage(collections.flat(), slides, projects, about[0]);
}

export async function getMediaUsage() {
  await requirePermission("media.manage");
  return readUsage(authDb());
}

export async function deleteAsset(url: string, revision: number) {
  const actor = await requirePermission("media.manage");
  if (typeof url !== "string" || !uploadedUrl.test(url) || !Number.isSafeInteger(revision))
    return {ok:false, message:"Invalid media file."};
  return authDb().transaction(async tx => {
    const [row] = await tx.select().from(mediaAsset)
      .where(and(eq(mediaAsset.url,url),eq(mediaAsset.revision,revision))).for("update");
    if (!row) return conflict;
    if ((await readUsage(tx))[url]) {
      return {ok:false, message:"A page or draft uses this file. Remove its references first."};
    }
    await tx.delete(mediaAsset).where(eq(mediaAsset.url,row.url));
    await tx.insert(audit).values({actorId:actor.user.id,event:"cms.media.deleted"});
    await deleteLibraryFile(row.url);
    return {ok:true, message:"Media deleted."};
  }).catch(() => ({
    ok:false, message:"Could not delete this file. Refresh and try again."
  }));
}

export async function changeContent(input:Entry,remove=false) {
  const parsed=entryInput.safeParse(input);
  if(!parsed.success||typeof remove!=="boolean")return {ok:false,message:parsed.error?.issues[0].message??"Invalid request."};
  const {id,data,position,published,revision}=parsed.data;
  const actor=await requirePermission(data.kind==="gallery"?"galleries.manage":"cms.manage");
  const table=tables[data.kind];
  const target=and(eq(table.id,id),eq(table.revision,revision));
  const values={id,key:contentKey(data),position,published,data,revision:revision+1};
  try{
    const saved=await authDb().transaction(async tx=>{
      const returning={id:table.id};
      const rows=remove?await tx.delete(table).where(target).returning(returning)
        :revision?await tx.update(table).set(values).where(target).returning(returning)
        :await tx.insert(table).values(values).returning(returning);
      if(!rows.length)return false;
      await tx.insert(audit).values({actorId:actor.user.id,event:"cms."+data.kind+(remove?".deleted":published?".published":".draft")});
      return true;
    });
    if(!saved)return conflict;
  }catch(error){
    if(error instanceof Error && (error.cause as {code?:string})?.code==="23505")
      return {ok:false,message:"That address or name is already in use. Choose another."};
    throw error;
  }
  updateTag(CONTENT_TAG);
  return {ok:true,message:remove?"Entry deleted.":published?"Published on the website.":"Saved as a draft."};
}

const details=z.object({
  url:z.string().max(300),revision:z.int().positive(),title:z.string().trim().min(1).max(255),
  alt:z.string().trim().max(200),caption:z.string().trim().max(500),folder:z.string().trim().min(1).max(80),
});
export async function saveAsset(input:Asset){
  const actor=await requirePermission("media.manage");
  const parsed=details.safeParse(input);
  if(!parsed.success)return {ok:false,message:parsed.error.issues[0].message};
  const {url,revision,...values}=parsed.data;
  const saved=await authDb().transaction(async tx=>{
    const [row]=await tx.update(mediaAsset).set({...values,revision:revision+1})
      .where(and(eq(mediaAsset.url,url),eq(mediaAsset.revision,revision))).returning();
    if(row)await tx.insert(audit).values({actorId:actor.user.id,event:"cms.media.saved"});
    return row;
  });
  if(!saved)return conflict;
  updateTag(CONTENT_TAG);
  return {ok:true,message:"Media details saved."};
}
