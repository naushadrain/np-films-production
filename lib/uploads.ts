/**
 * Image uploads stored in the Wasabi bucket under <folder>/<file> and served by this site at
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
import { z } from "zod";
import type { Permission } from "@/lib/auth/policy";

/** Upload folders and the grant needed to write to each. Add a folder here before using it. */
export const uploadFolders = {
  "home-slides": "cms.manage",
  about: "cms.manage",
  portfolio: "cms.manage",
} as const satisfies Record<string, Permission>;
export type UploadFolder = keyof typeof uploadFolders;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const types = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" } as const;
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
function sniff(bytes: Uint8Array): Extension | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "avif";
  return null;
}

export function isUploadFolder(value: unknown): value is UploadFolder {
  return typeof value === "string" && Object.hasOwn(uploadFolders, value);
}

/** File names saveImage produces. */
const fileName = /^[a-f0-9-]{36}\.(jpg|png|webp|avif)$/;

/** Matches only URLs produced by saveImage. */
export const uploadedUrl = /^\/media\/([a-z-]+)\/([a-f0-9-]{36}\.(?:jpg|png|webp|avif))$/;

/** Upload an image to Wasabi and return the public URL this site serves it at. */
export async function saveImage(folder: UploadFolder, file: File | Blob) {
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES)
    throw new UploadError("Choose an image up to 10 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext) throw new UploadError("Use a JPEG, PNG, WebP or AVIF image.");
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
  return `/media/${folder}/${name}`;
}

/** Fetch a stored image for the /media route, or null if the path is not one saveImage could produce. */
export async function readImage(folder: string, name: string) {
  const match = fileName.exec(name);
  if (!isUploadFolder(folder) || !match) return null;
  const { client, bucket } = storage();
  try {
    const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: `${folder}/${name}` }));
    if (!object.Body) return null;
    return { body: object.Body.transformToWebStream(), type: types[match[1] as Extension], size: object.ContentLength };
  } catch (error) {
    if (error instanceof Error && (error.name === "NoSuchKey" || error.name === "NotFound")) return null;
    throw error;
  }
}

/** An image a page may reference: an upload from saveImage, or an image bundled in public/home/. */
export const storedImage = z
  .string()
  .refine(
    (url) => uploadedUrl.test(url) || /^\/home\/[\w.-]+\.(?:jpe?g|png|webp|avif)$/.test(url),
    "Upload an image.",
  );

/** Delete a file saveImage created. Anything else (e.g. bundled /home/ images) is left alone. */
export async function removeUpload(url: string) {
  const match = uploadedUrl.exec(url);
  if (!match || !isUploadFolder(match[1])) return;
  const { client, bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: `${match[1]}/${match[2]}` })).catch(() => {});
}

export class UploadError extends Error {}
