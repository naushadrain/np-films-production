import { z } from "zod";
import { withLedger, reply, logoOptions } from "@/lib/invoices/api";
import { sendInvoice } from "@/lib/invoices/mail";
import { Problem } from "@/lib/invoices/store";
export function GET(req: Request) {
  return withLedger(req, async (book, canPay) =>
    reply({ ...book.list(), canPay, logos: await logoOptions() }),
  );
}
function change(req: Request) {
  return withLedger(req, async (book, canPay) => {
    const b = z.record(z.string(), z.unknown()).parse(await req.json());
    const action =
      req.method === "PATCH"
        ? "edit"
        : z
            .enum([
              "settings",
              "payment",
              "email",
              "delete",
              "restore",
              "purge",
              "create",
            ])
            .parse(b.action ?? "create");
    const logos =
      action === "settings" ? (await logoOptions()).map((l) => l.url) : [];
    const result = book.write(action, b, logos, canPay);
    if (result.mail) {
      const { snapshot, number, requestId } = result.mail;
      try {
        await sendInvoice(snapshot, number);
      } catch (e) {
        book.finish(requestId, "Acceptance unconfirmed");
        throw e instanceof Problem
          ? e
          : new Problem(
              "SMTP acceptance unconfirmed. Check mail logs before retrying.",
              502,
            );
      }
      book.finish(requestId, "Accepted by SMTP • delivery unconfirmed");
    }
    return reply(
      { id: result.id, ...book.list() },
      action === "create" ? 201 : 200,
    );
  });
}
export { change as POST, change as PATCH };
