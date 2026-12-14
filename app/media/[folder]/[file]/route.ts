/** Public delivery for images stored in the private Wasabi bucket. URLs are immutable. */
import { readImage } from "@/lib/uploads";

export async function GET(_request: Request, { params }: RouteContext<"/media/[folder]/[file]">) {
  const { folder, file } = await params;
  try {
    const image = await readImage(folder, file);
    if (!image) return new Response("Not found", { status: 404 });
    return new Response(image.body, {
      headers: {
        "content-type": image.type,
        ...(image.size !== undefined && { "content-length": String(image.size) }),
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Image unavailable", { status: 502, headers: { "cache-control": "no-store" } });
  }
}
