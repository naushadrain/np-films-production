import { Suspense } from "react";
import { redirect } from "next/navigation";
import { principal } from "@/lib/auth/access";

async function OpenUsers() {
  const actor = await principal();
  if (!actor) redirect("/admin/login");
  if (actor.rights.includes("users.read")) redirect("/admin/dashboard#users-roles");
  if (actor.rights.includes("audit_logs.read")) redirect("/admin/dashboard#activity-logs");
  return redirect("/admin/account");
}

export default function UserManagement() {
  return (
    <Suspense>
      <OpenUsers />
    </Suspense>
  );
}
