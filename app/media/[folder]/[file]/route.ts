/** Public delivery for media stored in the private Wasabi bucket. URLs are immutable. */
import { readMedia } from "@/lib/uploads";

export async function GET(request: Request, { params }: RouteContext<"/media/[folder]/[file]">) {
  const { folder, file } = await params;
  try {
    const range=request.headers.get("range");
    if(range&&!/^bytes=(?:\d+-\d*|-\d+)$/.test(range))return new Response(null,{status:416});
    const image=await readMedia(folder,file,range??undefined);
    if (!image) return new Response("Not found", { status: 404 });
    return new Response(image.body, {
      status:image.range?206:200,
      headers: {
        "accept-ranges":"bytes",
        ...(image.range&&{"content-range":image.range}),
        "content-type": image.type,
        ...(image.size !== undefined && { "content-length": String(image.size) }),
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch(error) {
    if(error instanceof Error && error.name==='InvalidRange')return new Response(null,{status:416});
    return new Response("Media unavailable", { status: 502, headers: { "cache-control": "no-store" } });
  }
}
