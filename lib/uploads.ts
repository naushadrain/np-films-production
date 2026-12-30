/**
 * Public media uploads stored in the Wasabi bucket under <folder>/<file> and served by this site at
 * /media/<folder>/<file> (app/media/[folder]/[file]/route.ts). The bucket stays private.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { imageTypes,videoTypes,imageLimit,videoLimit } from "@/config/media";
import { z } from "zod";
import type { Permission } from "@/lib/auth/policy";
import { attachmentTypes, type Attachment } from "@/lib/payslips/model";

/** Upload folders and the grant needed to write to each. Add a folder here before using it. */
export const uploadFolders = {
  "home-slides": "cms.manage",
  about: "cms.manage",
  portfolio: "cms.manage",
  gallery:"galleries.manage",
  editorial:"cms.manage",
  library:"media.manage",
} as const satisfies Record<string, Permission>;
export type UploadFolder = keyof typeof uploadFolders;

const types={...imageTypes,...videoTypes};
type Extension = keyof typeof types;

const storage = (() => {
  let cached: { client: S3Client; bucket: string } | undefined;
  return () => {
    if (cached) return cached;
    const env = z
      .object({
        WASABI_ACCESS_KEY: z.string().min(1),
        WASABI_SECRET_KEY: z.string().min(1),
        WASABI_BUCKET: z.string().min(1),
        WASABI_REGION: z.string().min(1),
        WASABI_ENDPOINT: z.url(),
      })
      .safeParse(process.env);
    if (!env.success)
      throw new Error("Invalid storage settings: " + env.error.issues.map((i) => i.path[0]).join(", "));
    const e = env.data;
    cached = {
      bucket: e.WASABI_BUCKET,
      client: new S3Client({
        region: e.WASABI_REGION,
        endpoint: e.WASABI_ENDPOINT,
        forcePathStyle: true,
        credentials: { accessKeyId: e.WASABI_ACCESS_KEY, secretAccessKey: e.WASABI_SECRET_KEY },
      }),
    };
    return cached;
  };
})();

/** Identify the format from the file's bytes, never from its name or the browser's claim. */
export function sniff(bytes: Uint8Array): Extension | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "avif";
  if (ascii(4,8)==="ftyp" && ["isom","iso2","iso4","iso5","iso6","mp41","mp42","avc1","M4V ","dash"].includes(ascii(8,12))) return "mp4";
  if (ascii(0,4)==="\x1a\x45\xdf\xa3" && ascii(4,128).includes("webm")) return "webm";
  return null;
}

export function isUploadFolder(value: unknown): value is UploadFolder {
  return typeof value === "string" && Object.hasOwn(uploadFolders, value);
}

/** File names saveMedia produces. */
const fileName = /^[a-f0-9-]{36}\.(jpg|png|webp|avif|mp4|webm)$/;

/** Matches only URLs produced by saveMedia. */
export const uploadedUrl = /^\/media\/([a-z-]+)\/([a-f0-9-]{36}\.(?:jpg|png|webp|avif|mp4|webm))$/;

/** Only the editorial and library folders accept video. */
export async function saveMedia(folder:UploadFolder,file:File) {
  const videos=folder==="editorial"||folder==="library";
  if (!file.size||file.size>(videos?videoLimit:imageLimit))throw new UploadError("Empty file or file too large.");
  const ext=sniff(new Uint8Array(await file.slice(0,128).arrayBuffer()));
  if (!ext || (!videos && ext in videoTypes)) throw new UploadError("Unsupported media format.");
  if (!(ext in videoTypes)&&file.size>imageLimit)throw new UploadError("Choose an image up to 10 MB.");
  const bytes=new Uint8Array(await file.arrayBuffer());
  const name = `${randomUUID()}.${ext}`;
  const { client, bucket } = storage();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: `${folder}/${name}`,
      Body: bytes,
      ContentType: types[ext],
      // Names are random and never reused, so the content behind a URL never changes.
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return {url:`/media/${folder}/${name}`,kind:types[ext]};
}

/** Fetch a stored image for the /media route, or null if the path is not one saveMedia could produce. */
export async function readMedia(folder: string, name: string,range?:string) {
  const match = fileName.exec(name);
  if (!isUploadFolder(folder) || !match) return null;
  const { client, bucket } = storage();
  try {
    const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: `${folder}/${name}`,Range:range }));
    if (!object.Body) return null;
    return { body: object.Body.transformToWebStream(), type: types[match[1] as Extension], size: object.ContentLength,range:object.ContentRange };
  } catch (error) {
    if (error instanceof Error && (error.name === "NoSuchKey" || error.name === "NotFound")) return null;
    throw error;
  }
}

/** An image a page may reference: an upload from saveMedia, or an image bundled in public/home/. */
export const storedImage = z
  .string()
  .refine(
    (url) => (uploadedUrl.test(url)&&!url.match(/\.(mp4|webm)$/)) || /^\/home\/[\w.-]+\.(?:jpe?g|png|webp|avif)$/.test(url),
    "Upload an image.",
  );

/** Explicit library deletion must surface storage errors to the transaction. */
export async function deleteLibraryFile(url: string) {
  const match = uploadedUrl.exec(url);
  if (!match || !["library", "editorial", "gallery"].includes(match[1])) throw new Error("Invalid library path");
  const { client, bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: match[1] + "/" + match[2] }));
}

/** Delete a file saveMedia created. Anything else (e.g. bundled /home/ images) is left alone. */
export async function removeUpload(url: string, rollback=false) {
  const match = uploadedUrl.exec(url);
  if (!match || !isUploadFolder(match[1])) return;
  if (!rollback && ["library","editorial","gallery"].includes(match[1]))return;
  const { client, bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: `${match[1]}/${match[2]}` })).catch(() => {});
}

export class UploadError extends Error {}

/**
 * Payslip attachments share the bucket, but "payslips" is deliberately not an upload folder:
 * /media serves those to everyone. These are read only through the authorized payslip route.
 */
export async function savePayslipFile(bytes: Uint8Array, name: string): Promise<Attachment> {
  const found = String.fromCharCode(...bytes.subarray(0, 5)) === "%PDF-" ? "pdf" : sniff(bytes);
  if (!found || !Object.hasOwn(attachmentTypes, found))
    throw new UploadError("Attach a PDF, JPG, PNG or WebP file.");
  const type = attachmentTypes[found as keyof typeof attachmentTypes];
  const key = `payslips/${randomUUID()}.${found}`;
  const { client, bucket } = storage();
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes, ContentType: type }));
  return { key, name, type };
}

export async function readPayslipFile(key: string) {
  const { client, bucket } = storage();
  const { Body } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!Body) throw new Error("Empty storage response");
  return Body.transformToWebStream();
}

/** The payslip row is already updated, so a storage failure is logged instead of reported as a failed save. */
export async function removePayslipFile(key: string) {
  try {
    const { client, bucket } = storage();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  } catch {
    console.error("payslip.file.cleanup_failed", key);
  }
}
