import { Suspense } from "react";
import { redirect } from "next/navigation";
import { principal } from "@/lib/auth/access";
import { workspaceSections } from "@/lib/auth/policy";
import { records } from "@/lib/admin-records";
import { allSlides } from "@/lib/home-slides";
import { aboutFallback, studioAbout } from "@/lib/about-page";
import { Workspace } from "@/components/admin/Workspace";
import Loading from "./loading";
import { SessionRenewal } from "@/components/auth/SessionRenewal";

export const metadata = { title: "Studio dashboard | NP Films Production" };
async function ProtectedWorkspace() {
  const user = await principal();
  if (!user) redirect("/admin/login");
  if (user.needsFactor || !user.rights.length) redirect("/admin/account");
  const sections = workspaceSections(user.rights);
  const [{ drafts, logs, storage }, slides, about] = await Promise.all([
    records(sections),
    sections.includes("Home Page") ? allSlides() : undefined,
    sections.includes("About Us") ? studioAbout().then((row) => row ?? aboutFallback) : undefined,
  ]);
  return (
    <>
      <SessionRenewal />
      <Workspace
        email={user.user.email}
        role={user.roles.join(", ")}
        sections={sections}
        initial={drafts}
        history={logs}
        storage={storage}
        slides={slides}
        about={about}
      />
    </>
  );
}
export default function DashboardPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ProtectedWorkspace />
    </Suspense>
  );
}
