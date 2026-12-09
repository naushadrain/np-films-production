import { Suspense } from "react";
import { redirect } from "next/navigation";
import { session } from "@/lib/admin-session";
import { records } from "@/lib/admin-records";
import { Workspace } from "@/components/admin/Workspace";
import Loading from "./loading";

export const metadata = { title: "Studio dashboard | NP Films Production" };
async function ProtectedWorkspace() {
  const user = await session();
  if (!user) redirect("/admin/login");
  const { drafts, logs, storage } = await records(user.role);
  return (
    <Workspace {...user} initial={drafts} history={logs} storage={storage} />
  );
}
export default function DashboardPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ProtectedWorkspace />
    </Suspense>
  );
}
