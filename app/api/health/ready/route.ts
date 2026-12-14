/** Request-time Node readiness endpoint. Exposes only connectivity, latency and timestamp. */
import { connection } from "next/server";
import { checkDatabase } from "@/db/health";

export async function GET() {
  await connection();
  const result = await checkDatabase();
  return Response.json(result, { status: result.status === "healthy" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
