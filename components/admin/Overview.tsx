import Image from "next/image";
import Link from "next/link";
import { films } from "@/config/editorial";
import type { PortfolioProject } from "@/config/portfolio";
import { bookings, examples } from "./Sample";
import { Icon, type IconName } from "./Icons";
import type { RequestSummary } from "@/lib/client-requests";
export function Stats({
  preview,
  sections,
  requests,
  navigate,
  projects,
}: {
  projects: PortfolioProject[];
  preview: boolean;
  sections: string[];
  requests: RequestSummary[];
  navigate: (name: string) => void;
}) {
  const published = projects.filter((p) => p.published).length;
  const tiles: [string, number | string, IconName, string, string, string][] = [
    [
      "Portfolio projects",
      published,
      "folder",
      "Public catalog",
      "Portfolio",
      "Published",
    ],
    [
      "Photo galleries",
      published,
      "camera",
      "Public catalog",
      "Photography Gallery",
      "Published",
    ],
    [
      "Cinematic films",
      films.length,
      "film",
      "Public catalog",
      "Cinematic Films",
      "Published",
    ],
    [
      "Client inquiries",
      preview ? examples.length : requests.length,
      "mail",
      "vs 0 prior period",
      "Client Inquiries",
      "Sample",
    ],
    [
      "Pending bookings",
      (preview ? bookings : requests).filter(b => b.status === "Pending").length,
      "clock",
      "vs 0 prior period",
      "Bookings",
      "Sample",
    ],
    [
      "Confirmed bookings",
      (preview ? bookings : requests).filter(b => b.status === "Confirmed").length,
      "calendar",
      "vs 0 prior period",
      "Bookings",
      "Sample",
    ],
    [
      "Monthly visitors",
      sampleMonthlyVisitors,
      "globe",
      "vs " + priorMonthlyVisitors.toLocaleString("en-US") + " prior period",
      "Analytics",
      "Sample",
    ],
    [
      "Unread messages",
      preview ? 2 : requests.filter(r => r.kind === "contact" && r.status === "New").length,
      "mail",
      "vs 1 prior period",
      "Contact Messages",
      "Sample",
    ],
  ];
  return (
    <div className="stats">
      {tiles.map(([title, value, icon, hint, dest, state], i) => {
        const operational = ["Bookings", "Client Inquiries", "Contact Messages"].includes(dest);
        if (operational && !sections.includes(dest)) return null;
        const unavailable = dest === "Analytics" && !preview;
        return (
          <div className="stat" key={title}>
            <div className="stat-top">
              <Icon name={icon} />
              <span>{title}</span>
            </div>
            <strong>{unavailable ? "—" : value.toLocaleString("en-US")}</strong>
            <div className="stat-foot">
              <i className={unavailable ? "off" : ""} />
              {unavailable ? "Source unconnected" : operational && !preview ? "Studio requests" : hint}
            </div>
            {operational && (
                <button
                  className="stat-overlay"
                  aria-label={"Open " + title}
                  onClick={() => navigate(dest)}
                />
              )}
            <span className="sr-only">
              {operational && !preview ? "Live" : state}
              {i < 3 ? ". Historical comparison unavailable." : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
import { sampleMonthlyVisitors, priorMonthlyVisitors } from "./Analytics";
export function Hero({ projects }: { projects: PortfolioProject[] }) {
  const featured = projects.find((p) => p.published);
  return (
    <div className="studio-hero">
      <Image
        src="/home/ceremony.jpg"
        fill
        sizes="(max-width: 800px) 100vw, 80vw"
        alt=""
        priority
      />
      <div className="hero-caption">
        <p className="cms-kicker">
          <i /> NP Films Production
        </p>
        <h1>Studio overview</h1>
        <p>Stories that live forever.</p>
      </div>
      {featured && (
        <Link href={"/portfolio/" + featured.slug} className="hero-link">
          Featured project <b>{featured.title} ↗</b>
        </Link>
      )}
    </div>
  );
}
export function Portfolio({
  full,
  edit,
  projects,
}: {
  projects: PortfolioProject[];
  full?: boolean;
  edit?: (title: string, story: string) => void;
}) {
  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <div>
          <p className="cms-kicker">From the archive</p>
          <h2>{full ? "Portfolio projects" : "Portfolio highlights"}</h2>
        </div>
        <span className="tag">Public catalog</span>
      </div>
      <div className="project-grid">
        {projects.filter((s) => s.published).slice(0, full ? undefined : 3).map((s) => (
          <article key={s.slug}>
            <Link href={"/portfolio/" + s.slug}>
              <Image
                src={s.images[0].url}
                width={410}
                height={230}
                alt={s.title}
              />
              <small>{s.category} · Published</small>
              <h3>{s.title}</h3>
            </Link>
            {edit && (
              <button
                className="text-btn"
                onClick={() => edit(s.title, s.summary)}
              >
                Edit a draft
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
