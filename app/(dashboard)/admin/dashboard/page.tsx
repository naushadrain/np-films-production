import { Suspense } from "react";
import { redirect } from "next/navigation";
import { principal } from "@/lib/auth/access";
import { workspaceSections } from "@/lib/auth/policy";
import { records } from "@/lib/admin-records";
import { allStories } from "@/lib/journal";
import { requestSummaries } from "@/lib/client-requests";
import { allSlides } from "@/lib/home-slides";
import { allProjects, publishedProjects } from "@/lib/portfolio";
import { aboutFallback, studioAbout } from "@/lib/about-page";
import { Workspace } from "@/components/admin/Workspace";
import Loading from "./loading";
import { SessionRenewal } from "@/components/auth/SessionRenewal";

export const metadata = { title: "Studio dashboard | NP Films Production" };
async function ProtectedWorkspace() {
  const user = await principal();
  if (!user) redirect("/admin/login");
  if (!user.rights.length) redirect("/admin/account");
  const sections = workspaceSections(user.rights);
  const [{ drafts, logs, storage }, slides, about, projects, stories, requests] = await Promise.all([
    records(sections),
    sections.includes("Home Page") ? allSlides() : undefined,
    sections.includes("About Us") ? studioAbout().then((row) => row ?? aboutFallback) : undefined,
    // Hidden projects are visible only to people who can edit them.
    sections.includes("Portfolio") ? allProjects() : publishedProjects(),
    sections.includes("Blog & Stories") ? allStories() : undefined,
    requestSummaries(user.rights),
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
        projects={projects}
        stories={stories}
        requests={requests}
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
