import type { Metadata } from "next";
import { Film, Hero } from "@/components/home/Showcase";
import { Photo, type Frame } from "@/components/home/Photo";
import { site } from "@/config/site";
import "./homepage.css";

export const metadata: Metadata = {
  title: `${site.name} | Dallas Wedding Photography & Cinematography`,
  description: `Explore photography and cinematic storytelling by ${site.name}, a Dallas photography studio founded by Nikesh Shrestha. Weddings, engagements, portraits and celebrations.`,
};

const services: { name: string; frame: Frame; intro: string; detail: string }[] = [
  { name: "Wedding Photography", frame: "bouquet", intro: "The ceremony, the quiet glances, and everyone who came to witness them.", detail: "As your Dallas wedding photographer, we leave room in the timeline for family portraits and the unplanned moments in between." },
  { name: "Engagement Photography", frame: "couple", intro: "An evening together, somewhere that already feels like yours.", detail: "Work with a Dallas engagement photographer to choose a familiar place, a comfortable pace, and light that suits your story." },
  { name: "Portrait Photography", frame: "portrait", intro: "Honest portraits shaped by light, expression, and a little conversation.", detail: "Our Dallas portrait photography sessions start with how you want to feel in the frame. We build the setting and direction around you." },
  { name: "Event Photography", frame: "gathering", intro: "From the table settings to the people who fill the room.", detail: "Share the people, details, and turning points you want remembered so we can follow the rhythm of your celebration." },
  { name: "Wedding Cinematography", frame: "vows", intro: "A promise spoken softly. A room rising to its feet. A day in motion.", detail: "As your Dallas wedding videographer, we weave voices, movement, and small gestures into Texas wedding cinematography with a personal sense of place." },
];

const projects: { frame: Frame; title: string; category: string }[] = [
  { frame: "ceremony", title: "The last light", category: "Wedding" },
  { frame: "portrait", title: "An open smile", category: "Portrait" },
  { frame: "couple", title: "Just the two of us", category: "Engagement" },
  { frame: "gathering", title: "A place at the table", category: "Event" },
];

const journey = [
  ["Connect", "Start with a conversation about your people, your plans, and what matters most."],
  ["Plan", "Choose locations, light, and a timeline that gives your day room to breathe."],
  ["Capture", "Settle into the moment. We follow the emotion and offer direction when you need it."],
  ["Deliver", "Revisit your day through a carefully edited collection of photographs or a finished film."],
];

// Add only client-approved quotations with verified attribution.
const testimonials: { quote: string; attribution: string }[] = [];

function Heading({ label, children }: { label: string; children: React.ReactNode }) {
  return <><p className="hp-kicker">{label}</p><h2>{children}</h2></>;
}

function Work({ project }: { project: typeof projects[number] }) {
  return <figure><div className="hp-print"><Photo frame={project.frame} /></div>
    <figcaption><span>{project.category}</span><h3>{project.title}</h3></figcaption></figure>;
}

export default function Home() {
  const instagram = site.socials.instagramUSA ?? site.socials.instagramNepal;
  return <div className="hp" data-home-hero>
    <Hero />
    <section id="studio" className="hp-paper"><div className="shell hp-split hp-pad">
      <div className="hp-layer"><div className="hp-print"><Photo frame="couple" /></div><div className="hp-inset"><Photo frame="vows" sizes="28vw" /></div></div>
      <div><Heading label="For the moments that matter">More than photographs. <em>Memories you can feel.</em></Heading>
        <p>{site.name} is a Dallas photography and cinematography studio. We look for the familiar gesture in a crowded room, the hand reaching for yours, and the way a place feels when your favorite people are in it.</p>
        <a className="hp-link" href="#founder">Discover Our Story <span aria-hidden="true">↗</span></a>
        <small className="hp-credit">Preview imagery throughout courtesy of Pexels. Studio photography and films are forthcoming.</small>
      </div>
    </div></section>
    <section className="shell hp-pad"><Heading label="What we do">Every story deserves to be <em>beautifully told.</em></Heading>
      <div className="hp-services">{services.map(service => <article key={service.name}><div className="hp-print"><Photo frame={service.frame} /></div><h3>{service.name}</h3><p>{service.intro}</p>
        <details><summary aria-label={`Explore service: ${service.name}`}>Explore Service</summary><p>{service.detail}</p></details>
      </article>)}</div>
    </section>
    <section id="selected-work" className="hp-paper"><div className="shell hp-pad"><Heading label="Selected work">Stories worth <em>remembering.</em></Heading>
      <p className="hp-note">Portfolio preview · Temporary editorial photography</p>
      <div className="hp-gallery">{projects.map(project => <Work key={project.frame} project={project} />)}</div>
      <details><summary>View Full Portfolio</summary><div className="hp-gallery hp-extra">{[
        { frame: "embrace" as const, title: "At your side", category: "Wedding" },
        { frame: "dancing" as const, title: "Before the vows", category: "Event" },
      ].map(project => <Work project={project} key={project.frame} />)}</div></details>
    </div></section>
    <section id="films" className="shell hp-pad"><Heading label="Stories in motion">Some moments are meant to be <em>felt again.</em></Heading>
      <p className="hp-note">Silent motion studies made with temporary editorial stills.</p>
      <Film title="A closer look" file="wedding-study" frame="vows" description="Hands, fabric, and the small gestures of a wedding day." />
      <details><summary>View All Films</summary><Film title="Into the evening" file="evening-study" frame="ceremony" description="A ceremony by the water gives way to the last light of the day." /></details>
    </section>
    <section id="founder" className="hp-paper"><div className="shell hp-split hp-pad"><figure><div className="hp-print"><Photo frame="camera" /></div><figcaption className="hp-note">Studio still life · Founder portrait forthcoming</figcaption></figure>
      <div><Heading label="Behind the frame">Meet <em>{site.founder}.</em></Heading>
        <p><strong>Founder, Photographer &amp; Cinematic Storyteller.</strong></p>
        <p>Originally from Nepal and now based in Dallas, Texas, Nikesh brings an eye for natural emotion to his photography and filmmaking. His attention often falls on the edges of a scene, where a glance or a small gesture tells its own story.</p>
        <details><summary>More About Me</summary><p>Nikesh founded {site.name} to make photographs and films that feel personal to the people in them. Getting to know the people in front of his lens is where that work begins.</p></details>
      </div></div></section>
    <section className="shell hp-split hp-pad"><div><Heading label="Our philosophy">A little less posing. <em>A little more you.</em></Heading>
      <p>We start by listening. Knowing who makes you laugh and which traditions matter helps us recognize the moments worth holding onto. We make space for them, then shape each photograph and film with care.</p></div><div className="hp-print"><Photo frame="bouquet" /></div></section>
    <section className="hp-paper"><div className="shell hp-pad"><Heading label="The experience">From our first hello to your <em>forever memories.</em></Heading>
      <ol className="hp-steps">{journey.map(([name, description]) => <li key={name}><h3>{name}</h3><p>{description}</p></li>)}</ol>
      <details><summary>Learn About the Experience</summary><p>For our first conversation, bring your date, location, and a few thoughts about how you picture the day. Together we can explore photography, cinematography, or both.</p></details>
    </div></section>
    {testimonials.length > 0 && <section className="shell hp-pad"><Heading label="Kind words">Beautiful stories. <em>Beautiful people.</em></Heading>
      {testimonials.map(({ quote, attribution }) => <figure className="hp-quote" key={quote}><blockquote>{quote}</blockquote><figcaption>{attribution}</figcaption></figure>)}
    </section>}
    <section className="shell hp-pad"><Heading label="Follow our journey">Life through <em>our lens.</em></Heading>
      <div className="hp-strip">{(["embrace", "dancing", "vows", "couple"] as const).map(frame => <div className="hp-print" key={frame}><Photo frame={frame} sizes="(max-width: 720px) 50vw, 25vw" /></div>)}</div>
      {instagram && <a className="hp-link" href={instagram}>Follow {site.name} on Instagram ↗</a>}
    </section>
    <section id="consultation" className="hp-final"><Photo frame="ceremony" sizes="100vw" /><div className="shell hp-pad">
      <Heading label={site.locations.join(" · ")}>Let’s create something <em>timeless.</em></Heading>
      <p>Every beautiful story begins with a conversation. We would love to hear yours.</p>
      <div className="hp-contact">{site.email ? <div className="hp-actions"><a className="hp-button" href={`mailto:${site.email}?subject=Consultation%20request`}>Book a Consultation</a><a className="hp-ghost" href={`mailto:${site.email}`}>Get in Touch</a></div> : <>
        <details name="studio-contact"><summary>Book a Consultation</summary><p>Online consultation booking will open here once the studio confirms its booking details.</p></details>
        <details name="studio-contact"><summary>Get in Touch</summary><p>The studio is based in Dallas, Texas, USA. Public contact details are forthcoming.</p></details></>}
      </div>
    </div></section>
  </div>;
}
