import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import {inquiryOptions,publicEntries} from "@/lib/content";
import { formCatalog, validate, type Answers } from "@/config/inquiry";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { clientRequest } from "@/db/schema";
import { storeRequest } from "@/lib/client-requests";
import { inquirySettings, receiptKey, seal } from "@/lib/inquiries";
const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  const { enabled, origin, verify } = inquirySettings();
  if (!enabled || !origin) return fail("Online inquiries are temporarily unavailable.", 503);
  if (request.headers.get("origin") !== origin || (!verify && new URL(request.url).origin !== origin))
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
    Array.isArray(input.answers) ||
    !z.uuidv4().safeParse(input.id).success ||
    (verify && (typeof input.token !== "string" || !input.token || input.token.length > 2048))
  )
    return fail("Please check your information, privacy consent, and verification.", 400);
  const {bookingFields,contactFields}=formCatalog(inquiryOptions(await publicEntries()));
  const fields = input.kind === "booking" ? bookingFields : contactFields;
  const answers: Answers = {};
  for (const f of fields) {
    const value = input.answers[f.key] ?? "";
    if (typeof value !== "string") return fail("Invalid field.", 400);
    answers[f.key] = value.trim();
  }
  answers.email = answers.email.toLowerCase();
  const errors = validate(fields, answers);
  if (Object.keys(errors).length)
    return NextResponse.json({ error: "Please review the highlighted fields.", errors }, { status: 422 });
  const reference =
    "NP-" +
    createHmac("sha256", receiptKey()!)
      .update(JSON.stringify([input.id, input.kind, answers]))
      .digest("hex")
      .slice(0, 16)
      .toUpperCase();
  try {
    if (verify) {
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
    }
    const saved = await storeRequest(input.id, reference, input.kind, answers);
    if (saved.reference !== reference) return fail("This request was already submitted with different details.", 409);
    if (!saved.notifiedAt && process.env.RESEND_API_KEY && process.env.STUDIO_INBOX && process.env.INQUIRY_FROM) {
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
        return fail("Your request was saved. Please retry to send the acknowledgment.", 503);
      await getDb().update(clientRequest).set({ notifiedAt: new Date() }).where(eq(clientRequest.id, input.id));
    }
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
