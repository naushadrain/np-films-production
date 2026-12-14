/** Studio image upload. POST multipart { folder, file } and receive { url } (a public path). */
import { principal } from "@/lib/auth/access";
import { readAuthEnvironment } from "@/config/auth-env";
import { MAX_UPLOAD_BYTES, UploadError, isUploadFolder, saveImage, uploadFolders } from "@/lib/uploads";

const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== readAuthEnvironment().BETTER_AUTH_URL) return reply({}, 403);
    if (Number(request.headers.get("content-length")) > MAX_UPLOAD_BYTES + 64 * 1024)
      return reply({ error: "Choose an image up to 10 MB." }, 413);
    const actor = await principal();
    if (!actor || actor.needsFactor) return reply({ error: "Sign in again to upload." }, 401);
    const form = await request.formData().catch(() => null);
    const folder = form?.get("folder");
    const file = form?.get("file");
    if (!isUploadFolder(folder) || !(file instanceof File))
      return reply({ error: "Choose an image to upload." }, 400);
    if (!actor.rights.includes(uploadFolders[folder])) return reply({ error: "Access denied." }, 403);
    return reply({ url: await saveImage(folder, file) }, 201);
  } catch (error) {
    if (error instanceof UploadError) return reply({ error: error.message }, 400);
    console.error(JSON.stringify({ event: "upload.failed", name: error instanceof Error ? error.name : "unknown" }));
    return reply({ error: "Upload failed. Try again." }, 500);
  }
}
