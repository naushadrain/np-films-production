import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { bookingFields, contactFields, validate, type Answers } from "@/config/inquiry";
import { formsEnabled, seal } from "@/lib/inquiries";
const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  if (!formsEnabled()) return fail("Online inquiries are temporarily unavailable.", 503);
  const origin = new URL(process.env.SITE_URL!).origin;
  if (request.headers.get("origin") !== origin)
    return fail("Please submit using the studio website.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return fail("Please submit the form again.", 415);
  const stream = request.body?.getReader();
  if (!stream) return fail("Missing form.", 400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await stream.read();
    if (done) break;
    size += value.byteLength;
    if (size > 24576) {
      await stream.cancel();
      return fail("Your message is too long.", 413);
    }
    chunks.push(value);
  }
  let input;
  try {
    input = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    return fail("Invalid form.", 400);
  }
  if (
    !input ||
    !["booking", "contact"].includes(input.kind) ||
    input.consent !== true ||
    !input.answers ||
    typeof input.answers !== "object" ||
    !/^[a-f0-9-]{36}$/i.test(input.id ?? "") ||
    typeof input.token !== "string" ||
    !input.token ||
    input.token.length > 2048
  )
    return fail("Please check your information, privacy consent, and verification.", 400);
  const fields = input.kind === "booking" ? bookingFields : contactFields;
  const answers: Answers = {};
  for (const f of fields) {
    const value = input.answers[f.key] ?? "";
    if (typeof value !== "string") return fail("Invalid field.", 400);
    answers[f.key] = value.trim();
  }
  if (Object.keys(validate(fields, answers)).length)
    return fail("Please review the required fields and dates.", 422);
  const reference =
    "NP-" +
    createHmac("sha256", Buffer.from(process.env.RECEIPT_KEY!, "hex"))
      .update(JSON.stringify([input.id, input.kind, answers]))
      .digest("hex")
      .slice(0, 16)
      .toUpperCase();
  try {
    const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET!, response: input.token }),
      signal: AbortSignal.timeout(10000),
    });
    if (!check.ok) return fail("Verification is unavailable. Please try again.", 503);
    const verification = await check.json();
    if (
      !verification.success ||
      verification.hostname !== new URL(origin).hostname ||
      verification.action !== input.kind
    )
      return fail("Verification expired. Please complete it again.", 400);
    const subject = input.kind === "booking" ? "Consultation request" : "Contact inquiry";
    const consent = "Privacy consent supplied with this request.";
    const result = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Idempotency-Key": reference,
      },
      body: JSON.stringify([
        {
          from: process.env.INQUIRY_FROM,
          to: [process.env.STUDIO_INBOX],
          reply_to: answers.email,
          subject: subject + " · " + reference,
          text: [
            subject,
            reference,
            ...fields.filter((f) => answers[f.key]).map((f) => f.label + ": " + answers[f.key]),
            consent,
          ].join("\n"),
        },
        {
          from: process.env.INQUIRY_FROM,
          to: [answers.email],
          reply_to: process.env.STUDIO_INBOX,
          subject: "NP Films Production · " + reference,
          text:
            "Thank you for contacting NP Films Production. Your request reference is " +
            reference +
            ". The studio will review your inquiry. A consultation request does not reserve a date.",
        },
      ]),
      signal: AbortSignal.timeout(12000),
    });
    if (!result.ok || (await result.json()).data?.length !== 2)
      return fail("We could not confirm receipt. Please retry this request.", 503);
    const response = NextResponse.json({ reference }, { headers: { "Cache-Control": "no-store" } });
    if (input.kind === "booking")
      response.cookies.set(
        "np_receipt",
        seal({
          reference,
          name: answers.name,
          service: answers.service,
          date: answers.consultDate,
          time: answers.consultTime,
          expires: Date.now() + 1800000,
        }),
        {
          httpOnly: true,
          secure: origin.startsWith("https:"),
          sameSite: "strict",
          path: "/booking/confirmation",
          maxAge: 1800,
        },
      );
    return response;
  } catch {
    return fail("The service is temporarily unavailable. Please retry this request.", 503);
  }
}
