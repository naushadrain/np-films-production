import {getDb} from "@/db";
import {audit} from "@/db/schema";
import {desc,like} from "drizzle-orm";
import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { principal } from "@/lib/auth/access";
import { workspaceSections } from "@/lib/auth/policy";
import { records } from "@/lib/admin-records";
import { allStories } from "@/lib/journal";
import {studioEntries,studioMedia} from "@/lib/content";
import { studioTestimonials } from "@/lib/testimonials";
import { studioSettings } from "@/lib/website-settings";
import { classifyDatabaseError } from "@/lib/errors/database-error";
import { studioSocialLinks } from "@/lib/social-links";
import { requestSummaries } from "@/lib/client-requests";
import { allSlides } from "@/lib/home-slides";
import { allProjects, publishedProjects } from "@/lib/portfolio";
import { aboutFallback, studioAbout } from "@/lib/about-page";
import { Workspace } from "@/components/admin/Workspace";
import { Directory, SecurityEvents } from "../users/Directory";
import Loading from "./loading";
import { SessionRenewal } from "@/components/auth/SessionRenewal";

export const metadata = { title: "Studio dashboard | NP Films Production" };
async function ProtectedWorkspace() {
  await io();
  const user = await principal();
  if (!user) redirect("/admin/login");
  if (!user.rights.length) redirect("/admin/account");
  const sections = workspaceSections(user.rights);
  const [{ drafts, logs }, slides, about, projects, stories, requests, socials, settings, testimonials, entries, media, activity] = await Promise.all([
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
    studioEntries(sections).catch((error: unknown) => {
      console.error({event:"content.read_failed",category:classifyDatabaseError(error)});
      return null;
    }),
    sections.includes("Media Library")?studioMedia().catch((error:unknown)=>{
      console.error({event:"media.read_failed",category:classifyDatabaseError(error)});
      return null;
    }):undefined,
    sections.includes("Activity Logs")?getDb().select({event:audit.event,at:audit.createdAt}).from(audit)
      .where(like(audit.event,"cms.%")).orderBy(desc(audit.createdAt)).limit(100):[],
  ]);
  return (
    <>
      <SessionRenewal />
      <Workspace
        directory={sections.includes("Users & Roles") && <Directory actor={user} />}
        securityEvents={sections.includes("Activity Logs") && <SecurityEvents actor={user} />}
        email={user.user.email}
        role={user.roles.join(", ")}
        sections={sections}
        initial={drafts}
        history={[...activity.map(row=>row.at.toISOString()+" · "+row.event),...logs]}
        slides={slides}
        about={about}
        projects={projects}
        stories={stories}
        requests={requests}
        socials={socials}
        settings={settings}
        entries={entries} media={media}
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
