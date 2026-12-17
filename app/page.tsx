import Link from "next/link";
import Image from "next/image";
import {publicEntries,pageSeo,questions} from "@/lib/content";
import {listed} from "@/config/content";
import { usesStockPhotos } from "@/config/portfolio";
import { publishedProjects } from "@/lib/portfolio";
import { homeInfo } from "@/config/pages";
import { metadataFor, origin } from "@/config/seo";
import { Film, Hero } from "@/components/home/Showcase";
import { SocialIcons } from "@/components/layout/Brand";
import { Photo } from "@/components/home/Photo";
import { site } from "@/config/site";
import { publishedSlides } from "@/lib/home-slides";
import { publicSettings } from "@/lib/website-settings";
import { publicSocialLinks } from "@/lib/social-links";
import { publishedTestimonials } from "@/lib/testimonials";
import "./homepage.css";

export async function generateMetadata() {
  const [settings,entries]=await Promise.all([publicSettings(),publicEntries()]);
  return metadataFor(pageSeo({ ...homeInfo, title: settings.homeTitle, description: settings.homeDescription },entries), settings.name);
}



function Heading({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <p className="hp-kicker">{label}</p>
      <h2>{children}</h2>
    </>
  );
}

export default async function Home() {
  const [slides, projects, socials, settings, testimonials,entries] = await Promise.all([
    publishedSlides(), publishedProjects(), publicSocialLinks(), publicSettings(), publishedTestimonials(),publicEntries(),
  ]);
  const featured = projects.slice(0, 4);
  const services=listed(entries,"service");
  const film=listed(entries,"film")[0];
  const journey=listed(entries,"step");
  const galleries=listed(entries,"gallery");
  const faqs=questions(entries,settings.name,settings.location);
  const instagram = socials.instagramUSA ?? socials.instagramNepal;
  return (
    <div className="hp" data-home-hero>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            name: settings.name,
            url: origin,
            description: settings.homeDescription,
            areaServed: settings.location,
            founder: { "@type": "Person", name: site.founder },
            address: settings.location,
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Hero slides={slides}><SocialIcons links={socials}/></Hero>
      <section id="studio" className="hp-paper">
        <div className="shell hp-split hp-pad">
          <div className="hp-layer">
            <div className="hp-print">
              <Image src="/home/M4.jpg" alt="Arati and Rabin’s wedding portrait in its original floral print layout" fill sizes="(max-width: 720px) 90vw, 40vw" />
            </div>
          </div>
          <div>
            <Heading label="For the moments that matter">
              More than photographs. <em>Memories you can feel.</em>
            </Heading>
            <p>
              {settings.name} is a photography and cinematography studio based in {settings.location}. We look for the
              familiar gesture in a crowded room, the hand reaching for yours, and the way a place
              feels when your favorite people are in it.
            </p>
            <Link className="hp-link" href="/about">
              Discover Our Story <span aria-hidden="true">↗</span>
            </Link>
            <small className="hp-credit">
              Additional editorial preview photography courtesy of Pexels.
            </small>
          </div>
        </div>
      </section>
      {services.length>0&&<section className="shell hp-pad">
        <Heading label="What we do">
          Every story deserves to be <em>beautifully told.</em>
        </Heading>
        <div className="hp-services">
          {services.map((service) => (
            <article key={service.title}>
              <div className="hp-print">
                <Image src={service.image} alt="" fill sizes="(max-width:720px) 100vw,50vw"/>
              </div>
              <h3>{service.title}</h3>
              <p>{service.intro}</p>
              <Link
                className="hp-link"
                href={"/services/" + service.slug}
                aria-label={"Explore " + service.title}
              >
                Explore Service →
              </Link>
            </article>
          ))}
        </div>
      </section>}
      <section id="selected-work" className="hp-paper">
        <div className="shell hp-pad">
          <Heading label="Selected work">
            Stories worth <em>remembering.</em>
          </Heading>
          {featured.some(usesStockPhotos) && (
            <p className="hp-note">Portfolio preview · Includes temporary editorial photography</p>
          )}
          <div className="hp-gallery">
            {featured.map((s) => (
              <Link key={s.slug} href={"/portfolio/" + s.slug}>
                <figure>
                  <div className="hp-print">
                    <Image src={s.images[0].url} alt={s.images[0].alt} fill sizes="50vw" />
                  </div>
                  <figcaption>
                    <span>{s.category}</span>
                    <h3>{s.title}</h3>
                  </figcaption>
                </figure>
              </Link>
            ))}
          </div>
          <Link className="hp-link" href="/portfolio">
            View Full Portfolio →
          </Link>
          {galleries.length>0&&<Link className="hp-link" href="/gallery">Photography gallery →</Link>}
        </div>
      </section>
      {film&&<section id="films" className="shell hp-pad">
        <Heading label="Stories in motion">
          Some moments are meant to be <em>felt again.</em>
        </Heading>
        {film.video.startsWith("/home/")&&<p className="hp-note">Silent motion study made with temporary editorial stills.</p>}
        <Film {...film}/>
        <Link className="hp-link" href="/films">
          View All Films →
        </Link>
      </section>}
      <section id="founder" className="hp-paper">
        <div className="shell hp-split hp-pad">
          <figure>
            <div className="hp-print">
              <Photo frame="camera" />
            </div>
            <figcaption className="hp-note">
              Studio still life · Founder portrait forthcoming
            </figcaption>
          </figure>
          <div>
            <Heading label="Behind the frame">
              Meet <em>{site.founder}.</em>
            </Heading>
            <p>
              <strong>Founder, Photographer &amp; Cinematic Storyteller.</strong>
            </p>
            <p>
              Originally from Nepal and now based in Dallas, Texas, Nikesh brings an eye for natural
              emotion to his photography and filmmaking. His attention often falls on the edges of a
              scene, where a glance or a small gesture tells its own story.
            </p>
            <Link className="hp-link" href="/about">
              More About Me →
            </Link>
          </div>
        </div>
      </section>
      <section className="shell hp-split hp-pad">
        <div>
          <Heading label="Our philosophy">
            A little less posing. <em>A little more you.</em>
          </Heading>
          <p>
            We start by listening. Knowing who makes you laugh and which traditions matter helps us
            recognize the moments worth holding onto. We make space for them, then shape each
            photograph and film with care.
          </p>
        </div>
        <div className="hp-print">
          <Photo frame="bouquet" />
        </div>
      </section>
      {journey.length>0&&<section className="hp-paper">
        <div className="shell hp-pad">
          <Heading label="The experience">
            From our first hello to your <em>forever memories.</em>
          </Heading>
          <ol className="hp-steps">
            {journey.map(({title:name,description}) => (
              <li key={name}>
                <h3>{name}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
          <Link className="hp-link" href="/experience">
            Learn About the Experience →
          </Link>
        </div>
      </section>}
      {testimonials.length > 0 && (
        <section id="testimonials" aria-label="Client testimonials" className="shell hp-pad">
          <Heading label="Kind words">
            Beautiful stories. <em>Beautiful people.</em>
          </Heading>
          <div className="hp-quotes">
            {testimonials.map(({ id, quote, attribution }) => (
              <figure className="hp-quote" key={id}>
                <blockquote>{quote}</blockquote>
                <figcaption>{attribution}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      <section className="shell hp-pad">
        <Heading label="Follow our journey">
          Life through <em>our lens.</em>
        </Heading>
        <div className="hp-strip">
          {(["embrace", "dancing", "vows", "couple"] as const).map((frame) => (
            <div className="hp-print" key={frame}>
              <Photo frame={frame} sizes="(max-width: 720px) 50vw, 25vw" />
            </div>
          ))}
        </div>
        {instagram && (
          <a className="hp-link" href={instagram}>
            Follow {settings.name} on Instagram ↗
          </a>
        )}
      </section>
      <section className="hp-paper">
        <div className="shell hp-pad">
          <Heading label="Frequently asked questions">Before your session.</Heading>
          {faqs.slice(0,3).map(([, q, a]) => (
            <details className="ed-question" key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
          <Link href="/faq" className="hp-link">
            Explore all questions →
          </Link>
        </div>
      </section>
      <section id="consultation" className="hp-final">
        <Photo frame="ceremony" sizes="100vw" />
        <div className="shell hp-pad">
          <Heading label={settings.location}>
            Let’s create something <em>timeless.</em>
          </Heading>
          <p>Every beautiful story begins with a conversation. We would love to hear yours.</p>
          <div className="hp-actions hp-contact">
            <Link className="hp-button" href="/booking">
              Book a Consultation
            </Link>
            <Link className="hp-ghost" href="/contact">
              Get in Touch
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
