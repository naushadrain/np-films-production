import { cookies } from "next/headers";
import { Suspense } from "react";
import Link from "next/link";
import { openReceipt } from "@/lib/inquiries";
export const metadata = {
  title: "Consultation request | NP Films Production",
  robots: { index: false, follow: false },
};
async function Confirmation() {
  const data = openReceipt((await cookies()).get("np_receipt")?.value);
  return (
    <div className="shell ed-body">
      <h1>Your story starts here.</h1>
      {data ? (
        <>
          <h2>Request received, {data.name}.</h2>
          <p>
            Reference <strong>{data.reference}</strong>
          </p>
          <p>
            {data.service} · {data.date} at {data.time} Dallas local time
          </p>
          <p>
            Status: pending studio review. The studio will check availability and contact you. Your
            date is not yet reserved.
          </p>
        </>
      ) : (
        <p>
          No current confirmation is available in this browser. If you have submitted a request,
          refer to your acknowledgment email.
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
