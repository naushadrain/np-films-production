import Link from "next/link";
import { articles, packages, processSteps, studies } from "@/config/editorial";
import { Photo } from "@/components/home/Photo";
import { StudyGrid } from "./Collections";
import { Share } from "./Interactive";

export function About() {
  return (
    <>
      <div className="ed-copy">
        <h2>Founder, Photographer &amp; Cinematic Storyteller.</h2>
        <p>
          From Nepal to Dallas, Texas, Nikesh Shrestha brings a personal eye to the people in front
          of his camera. He founded NP Films Production to preserve the sound of a promise, the
          expression before a laugh, and the feeling of being together.
        </p>
      </div>
      <div className="ed-row">
        <div className="ed-image">
          <Photo frame="camera" />
        </div>
        <div>
          <small>Behind the frame · Editorial still life</small>
          <h2>A little less posing. A little more you.</h2>
          <p>
            The studio’s mission is to capture genuine emotion in photographs and films. Its vision
            is a studio people return to for honest storytelling and a thoughtful experience from
            the first conversation to the final edit.
          </p>
        </div>
      </div>
      <h2>What guides the work</h2>
      <p>
        Authenticity and creativity begin with listening. Clear communication, professional
        preparation, and attention to detail make space for meaningful connections and a collection
        that feels personal to its owner.
      </p>
      <h2>Explore the visual approach</h2>
      <StudyGrid items={studies.slice(0, 2)} />
      <Link href="/experience">Follow the client experience →</Link>
    </>
  );
}
export function Experience() {
  return (
    <>
      <ol className="ed-process">
        {processSteps.map(([title, copy], i) => (
          <li key={title}>
            <small>Step 0{i + 1}</small>
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
            </div>
          </li>
        ))}
      </ol>
      <h2>Before we meet</h2>
      <p>
        Share one or two references and tell us what draws you to them. Mention family traditions,
        accessibility needs, and any moments you prefer to keep private. Agree on your preferred
        contact method during planning.
      </p>
      <div className="ed-links">
        <Link href="/journal/preparing-for-a-portrait-session">Session preparation guide</Link>
        <Link href="/faq">Frequently asked questions</Link>
        <Link className="ed-button" href="/booking">
          Start Your Experience ↗
        </Link>
      </div>
    </>
  );
}
export function Packages() {
  const focus = [
    "Ceremony, family groups, and portraits",
    "Voices, movement, and the edit",
    "Coordinated still and moving coverage",
    "Location and time together",
    "Setting, styling, and image use",
    "Schedule, key guests, and venue",
    "A brief built around your priorities",
  ];
  return (
    <>
      <h2>Compare coverage</h2>
      <p>
        Request a Quote for pricing in USD. Your proposal identifies the coverage window, crew,
        edited photographs, film deliverables, gallery access, optional extras, and travel
        conditions.
      </p>
      <div className="ed-table">
        <table>
          <caption>Package options</caption>
          <thead>
            <tr>
              <th>Package</th>
              <th>Planning focus</th>
              <th>Pricing</th>
            </tr>
          </thead>
          <tbody>
            {packages.map((name, i) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{focus[i]}</td>
                <td>
                  <Link
                    href={"/booking?package=" + encodeURIComponent(name)}
                    aria-label={"Request a quote for " + name}
                  >
                    Request a Quote ↗
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Make the coverage your own</h2>
      <p>
        Ask about additional coverage time, a second perspective, alternate edits, or travel.
        Availability and cost belong in the written quote.
      </p>
      <details className="ed-question">
        <summary>How are payments and deposits handled?</summary>
        <p>
          Your proposal should specify the amount, payment schedule, and conditions before you
          commit.
        </p>
      </details>
      <details className="ed-question">
        <summary>What happens if the date changes?</summary>
        <p>
          Review the signed agreement and discuss the new date with the studio.{" "}
          <Link href="/cancellation-policy">Cancellation information</Link>
        </p>
      </details>
      <Link className="ed-button" href="/booking?package=Custom%20coverage">
        Request a custom package ↗
      </Link>
    </>
  );
}
export function Article({ article: a }: { article: (typeof articles)[number] }) {
  const other = articles.find((item) => a.slug !== item.slug)!;
  const words = a.sections.flat().join(" ").split(/\s+/).length;
  return (
    <>
      <p className="ed-note">
        NP Films Production · <time dateTime={a.date}>{a.date}</time> ·{" "}
        {Math.max(1, Math.ceil(words / 200))} min read
      </p>
      {a.sections.map(([title, copy]) => (
        <section className="ed-copy" key={title}>
          <h2>{title}</h2>
          <p>{copy}</p>
        </section>
      ))}
      <Share />
      <div className="ed-links">
        <Link href={"/services/" + a.service}>Explore the service</Link>
        <Link href={"/journal/" + other.slug}>Read next · {other.title}</Link>
      </div>
    </>
  );
}
const draftCopy: Record<string, string[][]> = {
  "privacy-policy": [
    [
      "Information used for inquiries",
      "When enabled, the forms ask for contact details, service preferences, dates, and planning information. Provide only information relevant to your inquiry.",
    ],
    [
      "Delivery, cookies, and security",
      "The configured forms use Cloudflare Turnstile for spam checks and Resend to send the studio inquiry and an acknowledgment. A short-lived encrypted, HTTP-only cookie lets the submitting browser display booking details. The application does not install advertising analytics.",
    ],
    [
      "Photography, retention, and requests",
      "Public editorial samples are labeled. Private client galleries are closed. The studio must confirm retention periods, provider arrangements, and procedures for access, correction, or deletion before this draft is adopted. Use the contact page for privacy questions.",
    ],
  ],
  "terms-and-conditions": [
    [
      "Using the website",
      "The site provides service information, editorial examples, and a way to request a consultation. A request does not reserve a date.",
    ],
    [
      "Service agreements",
      "The signed proposal should define coverage, crew, fees, payments, delivery, limitations, venue permissions, and each party’s responsibilities.",
    ],
    [
      "Photographs and licensing",
      "Publication on the site does not grant a client or commercial license. Request permission before reuse. The studio must approve the final terms and usage rights.",
    ],
  ],
  "cancellation-policy": [
    [
      "Changing a date",
      "Include the booking reference, original date, and proposed alternatives when contacting the studio. Availability needs individual confirmation.",
    ],
    [
      "Deposits and refunds",
      "Consult the signed agreement for payment treatment and refund eligibility. The studio has not supplied public percentages or cancellation deadlines.",
    ],
    [
      "Weather and emergencies",
      "Discuss venue access, a backup location, and a revised schedule with the studio. Confirm changes in writing before making new arrangements.",
    ],
  ],
};
export function Policy({ slug }: { slug: string }) {
  return (
    <>
      <p className="ed-notice">
        Draft pending business and legal review. Consult your signed agreement for the terms of your
        booking.
      </p>
      {draftCopy[slug].map(([title, copy]) => (
        <section key={title} className="ed-copy">
          <h2>{title}</h2>
          <p>{copy}</p>
        </section>
      ))}
      <Link href="/contact">Contact the studio →</Link>
    </>
  );
}
