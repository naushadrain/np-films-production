import "server-only";
import nodemailer from "nodemailer";
import { calculate, money, totals, type Content } from "./model";
import { Problem } from "./store";
export function message(i: Content, number: string) {
  const t = calculate(i);
  const text = [
    i.business,
    i.businessDetails,
    "INVOICE " + number,
    "Date " + i.date,
    i.due && "Due " + i.due,
    "",
    "Bill to",
    i.customer,
    i.customerEmail,
    i.customerDetails,
    "",
    ...i.items.map(
      (r, n) =>
        r.description +
        " — " +
        r.quantity +
        " hours × " +
        money(r.rate * 100) +
        " = " +
        money(t.lines[n], i.currency),
    ),
    "",
    ...totals(i).map((row) => row.join("  ")),
    "",
    i.notes,
  ].join("\n");
  const html =
    '<div style="font:16px/1.6 Arial;color:#202922">' +
    text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;")
      .replaceAll("\n", "<br>") +
    "</div>";
  return {
    to: i.customerEmail,
    subject:
      "Invoice " + number + " • " + money(t.balance, i.currency) + " due",
    text,
    html,
  };
}
export async function sendInvoice(i: Content, number: string) {
  const {
    SMTP_HOST: host,
    SMTP_USER: user,
    SMTP_PASS: pass,
    SMTP_FROM: from,
  } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!host || !from || !!user !== !!pass)
    throw new Problem("Invoice SMTP is not configured.", 503);
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });
  const result = await transport.sendMail({ from, ...message(i, number) });
  if (!result.accepted.length)
    throw new Problem("SMTP did not accept the email.", 502);
}
