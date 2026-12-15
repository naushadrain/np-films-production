import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { principal } from "@/lib/auth/access";
import { workspaceSections } from "@/lib/auth/policy";
import { records } from "@/lib/admin-records";
import { allStories } from "@/lib/journal";
import { studioTestimonials } from "@/lib/testimonials";
import { studioSettings } from "@/lib/website-settings";
import { classifyDatabaseError } from "@/lib/errors/database-error";
import { studioSocialLinks } from "@/lib/social-links";
import { requestSummaries } from "@/lib/client-requests";
import { allSlides } from "@/lib/home-slides";
import { allProjects, publishedProjects } from "@/lib/portfolio";
import { aboutFallback, studioAbout } from "@/lib/about-page";
import { Workspace } from "@/components/admin/Workspace";
import Loading from "./loading";
import { SessionRenewal } from "@/components/auth/SessionRenewal";

export const metadata = { title: "Studio dashboard | NP Films Production" };
async function ProtectedWorkspace() {
  await io();
  const user = await principal();
  if (!user) redirect("/admin/login");
  if (!user.rights.length) redirect("/admin/account");
  const sections = workspaceSections(user.rights);
  const [{ drafts, logs, storage }, slides, about, projects, stories, requests, socials, settings, testimonials] = await Promise.all([
    records(sections),
    sections.includes("Home Page") ? allSlides() : undefined,
    sections.includes("About Us") ? studioAbout().then((row) => row ?? aboutFallback) : undefined,
    // Hidden projects are visible only to people who can edit them.
    sections.includes("Portfolio") ? allProjects() : publishedProjects(),
    sections.includes("Blog & Stories") ? allStories() : undefined,
    requestSummaries(user.rights),
    sections.includes("Social Media Links") ? studioSocialLinks() : undefined,
    sections.includes("Website Settings")
      ? studioSettings().catch((error: unknown) => {
          console.error({ event: "website_settings.read_failed", category: classifyDatabaseError(error) });
          return null;
        })
      : undefined,
    sections.includes("Testimonials") ? studioTestimonials().catch((error: unknown) => {
      console.error({ event: "testimonials.read_failed", category: classifyDatabaseError(error) });
      return null;
    }) : undefined,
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
        socials={socials}
        settings={settings}
        testimonials={testimonials}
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
