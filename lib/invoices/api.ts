import "server-only";
import { z } from "zod";
import { principal } from "@/lib/auth/access";
import { readAuthEnvironment } from "@/config/auth-env";
import { studioSettings } from "@/lib/website-settings";
import { studioMedia } from "@/lib/content";
import { uploadedUrl } from "@/lib/uploads";
import { site } from "@/config/site";
import { Ledger, Problem } from "./store";

export const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function withLedger(
  request: Request,
  run: (book: Ledger, canPay: boolean) => Promise<Response>,
) {
  // Read request data outside the error boundary so Next can defer prerendering.
  const origin = request.headers.get("origin");
  try {
    if (
      request.method !== "GET" &&
      origin !== readAuthEnvironment().BETTER_AUTH_URL
    )
      throw new Problem("Invalid origin.", 403);
    const actor = await principal();
    if (!actor) throw new Problem("Sign in again.", 401);
    if (!actor.rights.includes("invoices.manage"))
      throw new Problem("Access denied.", 403);
    const book = new Ledger(process.env.INVOICE_DB_PATH || "invoices.sqlite");
    try {
      if (!book.settings()) {
        const { values: s } = await studioSettings();
        book.seed({
          business: s.name,
          details: [s.email, s.nepalPhone, s.usaPhone, s.location]
            .filter(Boolean)
            .join("\n"),
          notes: "",
          logo: site.logo.src,
        });
      }
      return await run(book, actor.rights.includes("payments.manage"));
    } finally {
      book.db.close();
    }
  } catch (e) {
    if (e instanceof Problem) return reply({ error: e.message }, e.status);
    if (e instanceof z.ZodError) {
      const issue = e.issues[0];
      return reply(
        {
          error: [issue.path.join("."), issue.message]
            .filter(Boolean)
            .join(" — "),
        },
        400,
      );
    }
    if (e instanceof SyntaxError) return reply({ error: "Invalid JSON." }, 400);
    console.error(
      "invoice.request.failed",
      e instanceof Error ? e.name : "unknown",
    );
    return reply(
      {
        error: "Invoice service unavailable. Reload to check the latest state.",
      },
      500,
    );
  }
}
export async function logoOptions() {
  return [
    { url: site.logo.src, title: "Studio logo" },
    ...(await studioMedia())
      .filter((a) => uploadedUrl.test(a.url) && a.kind.startsWith("image/"))
      .map(({ url, title }) => ({ url, title })),
  ];
}
