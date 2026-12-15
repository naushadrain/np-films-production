import { cookies } from "next/headers";
import { io } from "next/cache";
import { Suspense } from "react";
import Link from "next/link";
import { SuccessAlert } from "@/components/feedback/SuccessAlert";
import { openReceipt } from "@/lib/inquiries";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { clientRequest } from "@/db/schema";
import { publicSettings } from "@/lib/website-settings";
export async function generateMetadata() {
  const settings = await publicSettings();
  return { title: "Consultation request | " + settings.name, robots: { index: false, follow: false } };
}
async function Confirmation() {
  const token = (await cookies()).get("np_receipt")?.value;
  // A prefetch can read cookies, but receipt expiry must use the request-time clock.
  if (token) await io();
  const data = openReceipt(token);
  const [booking] = data ? await getDb()
    .select({ status: clientRequest.status })
    .from(clientRequest)
    .where(and(eq(clientRequest.reference, data.reference), eq(clientRequest.kind, "booking"))) : [];
  return (
    <div className="shell ed-body">
      <h1>Your story starts here.</h1>
      {data ? (
        <SuccessAlert>
          <h2>Request received, {data.name}.</h2>
          <p>
            Reference <strong>{data.reference}</strong>
          </p>
          <p>
            {data.service} · {data.date} at {data.time} Dallas local time
          </p>
          <p>Consultation status: <strong>{booking?.status ?? "Request received"}</strong>.</p>
          {booking?.status === "Pending" && <p>The studio will check availability and contact you.</p>}
        </SuccessAlert>
      ) : (
        <p>
          Your confirmation is available in this browser for 30 minutes after submission.
          Contact the studio if you need to check an earlier request.
        </p>
      )}
      <div className="ed-links">
        <Link href="/">Return to Home</Link>
        <Link href="/portfolio">Explore Portfolio →</Link>
      </div>
    </div>
  );
}
export default function Page() {
  return (
    <article className="ed">
      <Suspense fallback={<p>Loading confirmation…</p>}>
        <Confirmation />
      </Suspense>
    </article>
  );
}
