/** Node liveness probe independent of all database configuration and network services. */
import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({ status: "healthy", service: "np-films", timestamp: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } });
}
