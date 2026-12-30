import "server-only";
import { z } from "zod";
import { readAuthEnvironment } from "@/config/auth-env";
import { principal } from "@/lib/auth/access";
import { UploadError } from "@/lib/uploads";
import { issueText } from "./model";
import { Problem } from "./store";

export const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export const parseId = (id: string) => {
  if (!z.uuid().safeParse(id).success) throw new Problem("Payslip not found.", 404);
  return id;
};
export const parseRevision = (request: Request) =>
  z.coerce.number().int().positive().parse(new URL(request.url).searchParams.get("revision"));

/** Every payslip endpoint requires a live session with the payments grant. */
export async function withPayroll(request: Request, run: (actorId: string) => Promise<Response>) {
  // Read request data outside the error boundary so Next can defer prerendering.
  const origin = request.headers.get("origin");
  try {
    if (request.method !== "GET" && origin !== readAuthEnvironment().BETTER_AUTH_URL)
      throw new Problem("Invalid origin.", 403);
    const actor = await principal();
    if (!actor) throw new Problem("Sign in again.", 401);
    if (!actor.rights.includes("payments.manage")) throw new Problem("Access denied.", 403);
    return await run(actor.user.id);
  } catch (e) {
    if (e instanceof Problem) return reply({ error: e.message }, e.status);
    if (e instanceof UploadError) return reply({ error: e.message }, 400);
    if (e instanceof z.ZodError) return reply({ error: issueText(e.issues[0]) }, 400);
    if (e instanceof SyntaxError) return reply({ error: "Invalid JSON." }, 400);
    const cause = e instanceof Error ? (e.cause ?? e) : e;
    // PostgreSQL "undefined_table" and "undefined_column".
    if (cause instanceof Error && "code" in cause && ["42P01", "42703"].includes(String(cause.code)))
      return reply({ error: "Payslips are not set up yet. Apply the latest database migrations." }, 503);
    console.error("payslip.request.failed", e instanceof Error ? e.name : "unknown");
    return reply({ error: "Payslip service unavailable. Reload to check the latest state." }, 500);
  }
}
