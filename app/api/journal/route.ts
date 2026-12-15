import { publishedStories } from "@/lib/journal";

export async function GET() {
  return Response.json({ stories: await publishedStories() });
}
