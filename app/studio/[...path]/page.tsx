import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { pages } from "@/config/pages";
import { site } from "@/config/site";
import { metadataFor, origin } from "@/config/seo";
import { articles, categories, films, services, studies } from "@/config/editorial";
import { Photo } from "@/components/home/Photo";
import { Contacts, SocialLinks } from "@/components/layout/Brand";
import {
  Portfolio,
  Project,
  FilmDetail,
  FilmList,
  ServiceList,
  ServiceDetail,
} from "@/components/editorial/Collections";
import { Film } from "@/components/home/Showcase";
import { About, Experience, Packages, Article, Policy } from "@/components/editorial/StudioPages";
import { Questions, JournalList } from "@/components/editorial/Interactive";
import { InquiryForm } from "@/components/editorial/InquiryForm";
import { formsEnabled } from "@/lib/inquiries";
import Image from "next/image";
import { aboutContent, type AboutContent } from "@/lib/about-page";

type Props = { params: Promise<{ path: string[] }> };
export function generateStaticParams() {
  return pages.map((p) => ({ path: p.path.slice(1).split("/") }));
}
async function lookup(params: Props["params"]) {
  const path = "/" + (await params).path.join("/");
  return pages.find((p) => p.path === path) ?? notFound();
}
export async function generateMetadata({ params }: Props) {
  const info = await lookup(params);
  if (info.path !== "/about") return metadataFor(info);
  const about = await aboutContent();
  return metadataFor({ ...info, title: about.heroTitle, description: about.heroDescription });
}
function Content({ parts, about }: { parts: string[]; about?: AboutContent }) {
  const [area, slug] = parts;
  switch (area) {
    case "services":
      return slug ? (
        <ServiceDetail service={services.find((s) => s.slug === slug)!} />
      ) : (
        <ServiceList />
      );
    case "portfolio":
      return !slug || categories.includes(slug) ? (
        <Portfolio category={slug} />
      ) : (
        <Project study={studies.find((s) => s.slug === slug)!} />
      );
    case "films":
      return !slug || slug === "wedding-films" ? (
        <FilmList />
      ) : (
        <FilmDetail film={films.find((f) => f.slug === slug)!} />
      );
    case "experience":
      return <Experience />;
    case "about":
      return <About content={about!} />;
    case "packages":
      return <Packages />;
    case "faq":
      return <Questions />;
    case "journal":
      return slug ? <Article article={articles.find((a) => a.slug === slug)!} /> : <JournalList />;
    case "contact":
    case "booking":
      return (
        <>
          {area === "contact" && (
            <aside className="ed-copy">
              <h2>Dallas, Texas, USA</h2>
              <p>
                Share a date, a place, or an idea. For a service consultation, you can also{" "}
                <Link href="/booking">plan your booking request</Link>.
              </p>
              <Contacts />
              <SocialLinks />
              {site.businessHours && <p>{site.businessHours}</p>}
            </aside>
          )}
          <Suspense fallback={<p>Loading request form…</p>}>
            <InquiryForm kind={area} enabled={formsEnabled()} />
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
  const info = await lookup(params);
  const parts = info.path.slice(1).split("/");
  const isService = parts[0] === "services" && !!parts[1];
  const motionHero = info.path === "/films" || info.path === "/services/wedding-cinematography";
  const about = info.path === "/about" ? await aboutContent() : undefined;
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
              areaServed: "Dallas, Texas",
              provider: { "@type": "LocalBusiness", name: site.name, url: origin },
            }),
          }}
        />
      )}
      <header className={"ed-cover" + (motionHero ? " ed-motion-cover" : "")}>
        {about ? (
          <Image src={about.heroImageUrl} alt={about.heroImageAlt} fill sizes="100vw" preload />
        ) : (
          <Photo frame={info.frame} sizes="100vw" preload />
        )}
        <div className="shell">
          <small>{header.label}</small>
          <h1>{header.title}</h1>
          <p>{header.description}</p>
          {motionHero && <Film {...films[0]} description={films[0].story} hero />}
        </div>
      </header>
      <div className="shell ed-body">
        <Content parts={parts} about={about} />
      </div>
    </article>
  );
}
