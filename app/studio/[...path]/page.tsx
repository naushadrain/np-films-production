import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ContactDetails } from "@/components/editorial/ContactDetails";
import { pages, type PageInfo } from "@/config/pages";
import type { WebsiteSettings } from "@/config/website-settings";
import { publicSettings } from "@/lib/website-settings";
import { metadataFor, origin } from "@/config/seo";
import type { Story } from "@/db/schema";
import { publishedStories } from "@/lib/journal";
import {publicEntries,inquiryOptions,pageSeo,questions} from "@/lib/content";
import {listed,type Entry} from "@/config/content";
import { categories } from "@/config/editorial";
import type { PortfolioProject } from "@/config/portfolio";
import { publishedProjects } from "@/lib/portfolio";
import { Photo } from "@/components/home/Photo";
import {
  GalleryList,
  Portfolio,
  Project,
  FilmDetail,
  FilmList,
  ServiceList,
  ServiceDetail,
} from "@/components/editorial/Collections";
import { Film } from "@/components/home/Showcase";
import { About, Experience, Packages, Article, Policy } from "@/components/editorial/StudioPages";
import { Questions, JournalList, Gallery } from "@/components/editorial/Interactive";
import { InquiryForm } from "@/components/editorial/InquiryForm";
import { inquirySettings } from "@/lib/inquiries";
import Image from "next/image";
import { aboutContent, type AboutContent } from "@/lib/about-page";

type Props = { params: Promise<{ path: string[] }> };
export function generateStaticParams() {
  return pages.map((p) => ({ path: p.path.slice(1).split("/") }));
}
async function lookup(params: Props["params"]): Promise<PageInfo> {
  const segments = (await params).path;
  const path = "/" + segments.join("/");
  const info = pages.find((p) => p.path === path);
  const [area, slug] = segments;
  if(segments.length===2&&slug&&["services","films","gallery"].includes(area)&&path!=="/films/wedding-films"){
    const kind=area==="films"?"film":area==="services"?"service":"gallery";
    const item=listed(await publicEntries(),kind).find(d=>d.slug===slug);
    if(!item)notFound();
    if(item.kind==="service")return {path,title:item.heading,label:item.title,description:item.intro,image:item.image,frame:"camera"};
    if(item.kind==="film")return {path,title:item.title,label:"Cinematic films",description:item.story,image:item.poster,frame:"vows"};
    return {path,title:item.title,label:"Photography gallery",description:item.description,image:item.images[0].url,frame:"camera"};
  }
  if (area === "journal" && slug && segments.length === 2) {
    const story = (await publishedStories()).find((item) => item.slug === slug);
    if (!story) notFound();
    return { path, title: story.title, label: story.category, description: story.intro, frame: story.frame };
  }
  if (area === "portfolio" && slug && segments.length === 2) {
    const projects = await publishedProjects();
    // A category page borrows the cover of its first project.
    if (info) return { ...info, image: projects.find((p) => p.category === slug)?.images[0].url };
    const project = projects.find((p) => p.slug === slug);
    if (project)
      return {
        path,
        title: project.title,
        label: "Portfolio · " + project.category,
        description: project.summary,
        frame: "camera",
        image: project.images[0].url,
      };
  }
  return info ?? notFound();
}
export async function generateMetadata({ params }: Props) {
  const [info, settings,entries] = await Promise.all([lookup(params), publicSettings(),publicEntries()]);
  const about=info.path==="/about"?await aboutContent():undefined;
  const base=about?{...info,title:about.heroTitle,description:about.heroDescription,image:about.heroImageUrl}:info;
  return metadataFor(pageSeo(base,entries),settings.name);
}
function Content({
  entries,
  parts,
  settings,
  articles,
  about,
  projects,
}: {
  entries:Entry[];
  parts: string[];
  settings: WebsiteSettings;
  articles: Story[];
  about?: AboutContent;
  projects: PortfolioProject[];
}) {
  const [area, slug] = parts;
  const services=listed(entries,"service");
  const films=listed(entries,"film");
  const cinema=services.find(s=>s.slug==="wedding-cinematography");
  const galleries=listed(entries,"gallery");
  switch (area) {
    case "gallery":return slug?<Gallery images={galleries.find(g=>g.slug===slug)!.images}/>:<GalleryList galleries={galleries}/>;
    case "services":
      return slug ? (
        <ServiceDetail service={services.find((s) => s.slug === slug)!} projects={projects} />
      ) : (
        <ServiceList services={services} />
      );
    case "portfolio":
      return !slug || categories.includes(slug) ? (
        <Portfolio category={slug} projects={projects} />
      ) : (
        <Project services={services} project={projects.find((p) => p.slug === slug)!} projects={projects} />
      );
    case "films":
      return !slug || slug === "wedding-films" ? (
        <FilmList films={films} cinema={cinema} />
      ) : (
        <FilmDetail films={films} cinema={cinema} film={films.find((f) => f.slug === slug)!} projects={projects} />
      );
    case "experience":
      return <Experience steps={listed(entries,"step")} />;
    case "about":
      return <About content={about!} projects={projects} />;
    case "packages":
      return <Packages packages={listed(entries,"package")}/>;
    case "faq":
      return <Questions faqs={questions(entries,settings.name,settings.location)} />;
    case "journal":
      return slug ? <Article hasService={services.some(s=>s.slug===articles.find(a=>a.slug===slug)?.service)} studioName={settings.name} article={articles.find((a) => a.slug === slug)!} articles={articles} /> : <JournalList articles={articles} />;
    case "contact":
    case "booking":
      return (
        <>
          {area === "contact" && <ContactDetails settings={settings} />}
          <Suspense fallback={<p>Loading request form…</p>}>
            <InquiryForm options={inquiryOptions(entries)} key={area} kind={area} {...inquirySettings()} />
          </Suspense>
        </>
      );
    default:
      return <Policy slug={area} />;
  }
}
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<p className="shell ed-body" role="status">Loading studio page…</p>}>
      <StudioPage params={params} />
    </Suspense>
  );
}

async function StudioPage({ params }: Props) {
  const [info,entries]=await Promise.all([lookup(params),publicEntries()]);
  const films=listed(entries,"film");
  const parts = info.path.slice(1).split("/");
  const isService = parts[0] === "services" && !!parts[1];
  const motionHero = info.path === "/films" || info.path === "/services/wedding-cinematography";
  const about = info.path === "/about" ? await aboutContent() : undefined;
  const articles = parts[0] === "journal" ? await publishedStories() : [];
  const [projects, settings] = await Promise.all([publishedProjects(), publicSettings()]);
  const cover = about
    ? { src: about.heroImageUrl, alt: about.heroImageAlt }
    : info.image && { src: info.image, alt: "" };
  const header = about
    ? { label: about.heroLabel, title: about.heroTitle, description: about.heroDescription }
    : info;
  return (
    <article className="ed">
      {isService && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Service",
              name: info.label,
              description: info.description,
              areaServed: settings.location,
              provider: { "@type": "LocalBusiness", name: settings.name, url: origin },
            }).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <header className={"ed-cover" + (motionHero ? " ed-motion-cover" : "")}>
        {cover ? (
          <Image src={cover.src} alt={cover.alt} fill sizes="100vw" preload />
        ) : (
          <Photo frame={info.frame} sizes="100vw" preload />
        )}
        <div className="shell">
          <small>{header.label}</small>
          <h1>{header.title}</h1>
          <p>{header.description}</p>
          {motionHero && films[0] && <Film {...films[0]} hero />}
        </div>
      </header>
      <div className={parts[0] === "contact" ? "shell ed-body contact-layout" : "shell ed-body"}>
        <Content entries={entries} settings={settings} articles={articles} parts={parts} about={about} projects={projects} />
      </div>
    </article>
  );
}
