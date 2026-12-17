import { z } from "zod";
import { withLedger } from "@/lib/invoices/api";
import { Problem } from "@/lib/invoices/store";
import { invoicePdf } from "@/lib/invoices/pdf";
export function GET(req: Request) {
  return withLedger(req, async (book) => {
    const url = new URL(req.url);
    const i = book.one(
      z.coerce.number().int().positive().parse(url.searchParams.get("id")),
    );
    if (i.deleted) throw new Problem("Restore before downloading.", 409);
    if (
      url.searchParams.has("revision") &&
      Number(url.searchParams.get("revision")) !== i.revision
    )
      throw new Problem("Reload the changed invoice.", 409);
    const bytes = await invoicePdf(i, book.settings()!.logo);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="' + i.number + '.pdf"',
        "Cache-Control": "private, no-store",
      },
    });
  });
}
