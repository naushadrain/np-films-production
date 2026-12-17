import {expect,it,vi} from "vitest";
import {formats,fileError,imageLimit,videoLimit} from "@/config/media";
import {sniff,storedImage,saveMedia,removeUpload} from "@/lib/uploads";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {Dropzone} from "@/components/admin/Dropzone";

it("provides keyboard and multi-file selection with format hints",()=>{
  const html=renderToStaticMarkup(createElement(Dropzone,{label:"Add photos",multiple:true,onFiles:vi.fn()}));
  expect(html).toContain('type="button"');
  expect(html).toContain("multiple");
  expect(html).toContain('accept="'+formats("image").join(",")+'"');
  expect(html).toContain("Drag and drop");
  expect(html).toContain('role="status"');
});

it("enforces separate image and video size limits and rejects unsupported files",()=>{
  expect(fileError({type:"image/avif",size:imageLimit},"image")).toBeUndefined();
  expect(fileError({type:"image/png",size:imageLimit+1},"media")).toContain("10 MB");
  expect(fileError({type:"video/mp4",size:videoLimit},"video")).toBeUndefined();
  expect(fileError({type:"video/mp4",size:videoLimit+1},"media")).toContain("50 MB");
  expect(fileError({type:"video/mp4",size:1},"image")).toBeTruthy();
  expect(fileError({type:"image/svg+xml",size:1},"media")).toBeTruthy();
  expect(fileError({type:"image/jpeg",size:0},"media")).toBeTruthy();
});

it("distinguishes byte signatures even when a file is renamed",async()=>{
  const mp4=Buffer.from("0000ftypisom");
  expect(sniff(mp4)).toBe("mp4");
  expect(sniff(Buffer.from("0000ftypavif"))).toBe("avif");
  expect(sniff(Buffer.from("1a45dfa34282847765626d","hex"))).toBe("webm");
  expect(sniff(Buffer.from("<html>"))).toBeNull();
  await expect(saveMedia("gallery",new File([mp4],"renamed.jpg",{type:"image/jpeg"}))).rejects.toThrow("Unsupported");
  await expect(saveMedia("library",new File(["text"],"renamed.png"))).rejects.toThrow("Unsupported");
});

it("keeps shared files when a page stops using them and rejects videos in image fields",async()=>{
  const base="/media/library/49b99bee-9534-40bb-95a7-711daa5c5a0e";
  expect(storedImage.safeParse(base+".mp4").success).toBe(false);
  expect(storedImage.safeParse(base+".webp").success).toBe(true);
  await expect(removeUpload(base+".jpg")).resolves.toBeUndefined();
});
