import Link from "next/link";
import Image from "next/image";
import { services, faqs } from "@/config/editorial";
import { usesStockPhotos } from "@/config/portfolio";
import { publishedProjects } from "@/lib/portfolio";
import { homeInfo } from "@/config/pages";
import { metadataFor, origin } from "@/config/seo";
import { Film, Hero } from "@/components/home/Showcase";
import { Photo } from "@/components/home/Photo";
import { site } from "@/config/site";
import { publishedSlides } from "@/lib/home-slides";
import "./homepage.css";

export const metadata = metadataFor(homeInfo);

const journey = [
  ["Connect", "Start with a conversation about your people, your plans, and what matters most."],
  ["Plan", "Choose locations, light, and a timeline that gives your day room to breathe."],
  [
    "Capture",
    "Settle into the moment. We follow the emotion and offer direction when you need it.",
  ],
  [
    "Deliver",
    "Revisit your day through a carefully edited collection of photographs or a finished film.",
  ],
];

// Add only client-approved quotations with verified attribution.
const testimonials: { quote: string; attribution: string }[] = [];

function Heading({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <p className="hp-kicker">{label}</p>
      <h2>{children}</h2>
    </>
  );
}

export default async function Home() {
  const [slides, projects] = await Promise.all([publishedSlides(), publishedProjects()]);
  const featured = projects.slice(0, 4);
  const instagram = site.socials.instagramUSA ?? site.socials.instagramNepal;
  return (
    <div className="hp" data-home-hero>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            name: site.name,
            url: origin,
            description: homeInfo.description,
            areaServed: "Dallas, Texas",
            founder: { "@type": "Person", name: site.founder },
            address: {
              "@type": "PostalAddress",
              addressLocality: "Dallas",
              addressRegion: "TX",
              addressCountry: "US",
            },
          }),
        }}
      />
      <Hero slides={slides} />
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
              {site.name} is a Dallas photography and cinematography studio. We look for the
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
      <section className="shell hp-pad">
        <Heading label="What we do">
          Every story deserves to be <em>beautifully told.</em>
        </Heading>
        <div className="hp-services">
          {services.map((service) => (
            <article key={service.name}>
              <div className="hp-print">
                <Photo frame={service.frame} />
              </div>
              <h3>{service.name}</h3>
              <p>{service.intro}</p>
              <Link
                className="hp-link"
                href={"/services/" + service.slug}
                aria-label={"Explore " + service.name}
              >
                Explore Service →
              </Link>
            </article>
          ))}
        </div>
      </section>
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
        </div>
      </section>
      <section id="films" className="shell hp-pad">
        <Heading label="Stories in motion">
          Some moments are meant to be <em>felt again.</em>
        </Heading>
        <p className="hp-note">Silent motion studies made with temporary editorial stills.</p>
        <Film
          title="A closer look"
          file="wedding-study"
          frame="vows"
          description="Hands, fabric, and the small gestures of a wedding day."
        />
        <Link className="hp-link" href="/films">
          View All Films →
        </Link>
      </section>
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
      <section className="hp-paper">
        <div className="shell hp-pad">
          <Heading label="The experience">
            From our first hello to your <em>forever memories.</em>
          </Heading>
          <ol className="hp-steps">
            {journey.map(([name, description]) => (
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
      </section>
      {testimonials.length > 0 && (
        <section className="shell hp-pad">
          <Heading label="Kind words">
            Beautiful stories. <em>Beautiful people.</em>
          </Heading>
          {testimonials.map(({ quote, attribution }) => (
            <figure className="hp-quote" key={quote}>
              <blockquote>{quote}</blockquote>
              <figcaption>{attribution}</figcaption>
            </figure>
          ))}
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
            Follow {site.name} on Instagram ↗
          </a>
        )}
      </section>
      <section className="hp-paper">
        <div className="shell hp-pad">
          <Heading label="Frequently asked questions">Before your session.</Heading>
          {[faqs[0], faqs[6], faqs[7]].map(([, q, a]) => (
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
          <Heading label={site.locations.join(" · ")}>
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
