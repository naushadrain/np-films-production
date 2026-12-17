import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { principal } from "@/lib/auth/access";
export const metadata = {
  title: "Invoices | NP Films",
  robots: { index: false, follow: false },
};
async function Protected() {
  await io();
  const actor = await principal();
  if (!actor) redirect("/admin/login");
  if (!actor.rights.includes("invoices.manage")) redirect("/admin/account");
  return redirect("/admin/dashboard#invoices");
}
export default function Page() {
  return (
    <Suspense fallback={<p>Loading invoices…</p>}>
      <Protected />
    </Suspense>
  );
}
