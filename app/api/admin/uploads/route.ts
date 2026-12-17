/** Studio media upload. POST multipart { folder, file } and receive { url } (a public path). */
import { principal } from "@/lib/auth/access";
import { readAuthEnvironment } from "@/config/auth-env";
import {videoLimit} from "@/config/media";
import {authDb} from "@/db/auth-client";
import {mediaAsset,audit} from "@/db/schema";
import { UploadError, isUploadFolder, saveMedia, removeUpload, uploadFolders } from "@/lib/uploads";

const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

// Bound chunked bodies too, before the multipart parser buffers any files.
const maxBody=videoLimit+64*1024;
async function readUpload(request:Request){
  if(!request.body)return null;
  let total=0;
  const limited=request.body.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({
    transform(chunk,controller){
      total+=chunk.byteLength;
      if(total>maxBody)throw new UploadError("Maximum upload size is 50 MB.");
      controller.enqueue(chunk);
    },
  }));
  try{return await new Response(limited,{headers:request.headers}).formData()}
  catch(error){
    if(error instanceof UploadError)throw error;
    return null;
  }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== readAuthEnvironment().BETTER_AUTH_URL) return reply({}, 403);
    if (Number(request.headers.get("content-length")) > maxBody)
      return reply({ error: "Maximum upload size is 50 MB." }, 413);
    const actor = await principal();
    if (!actor) return reply({ error: "Sign in again to upload." }, 401);
    if(!Object.values(uploadFolders).some(permission=>actor.rights.includes(permission)))return reply({error:"Access denied."},403);
    if(!request.headers.get("content-type")?.startsWith("multipart/form-data"))return reply({error:"Expected a file upload."},415);
    const form=await readUpload(request);
    const folder = form?.get("folder");
    const file = form?.get("file");
    if (!isUploadFolder(folder) || !(file instanceof File))
      return reply({ error: "Choose a file to upload." }, 400);
    if (!actor.rights.includes(uploadFolders[folder])) return reply({ error: "Access denied." }, 403);
    const saved=await saveMedia(folder,file);
    if(!["library","editorial","gallery"].includes(folder))return reply(saved,201);
    try {
      const asset=await authDb().transaction(async tx=>{
        const [row]=await tx.insert(mediaAsset).values({...saved,bytes:file.size,title:file.name.slice(0,255),folder}).returning();
        await tx.insert(audit).values({actorId:actor.user.id,event:"cms.media.uploaded"});
        return row;
      });
      return reply({...saved,asset},201);
    }catch(error){
      await removeUpload(saved.url,true);
      throw error;
    }
  } catch (error) {
    if (error instanceof UploadError) return reply({ error: error.message }, 400);
    console.error(JSON.stringify({ event: "upload.failed", name: error instanceof Error ? error.name : "unknown" }));
    return reply({ error: "Upload failed. Try again." }, 500);
  }
}
