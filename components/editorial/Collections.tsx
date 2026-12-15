import Image from "next/image";
import Link from "next/link";
import { categories, films, services, type Service } from "@/config/editorial";
import { usesStockPhotos, type PortfolioProject } from "@/config/portfolio";
import { Photo } from "@/components/home/Photo";
import { Gallery } from "./Interactive";

export function BookingLink({ service, label }: { service: string; label: string }) {
  return (
    <Link className="ed-button" href={"/booking?service=" + encodeURIComponent(service)}>
      {label} ↗
    </Link>
  );
}
export function FilmsPlayer({ film }: { film: (typeof films)[number] }) {
  return (
    <video
      className="ed-video"
      controls
      muted
      playsInline
      preload="none"
      poster={"/home/" + film.frame + ".jpg"}
      aria-label={film.title + " — silent editorial motion study"}
      src={"/home/" + film.file + ".mp4"}
    />
  );
}
export function ServiceList() {
  return services.map((s) => (
    <article key={s.slug} className="ed-row">
      <div className="ed-image">
        <Photo frame={s.frame} />
      </div>
      <div>
        <small>{s.name}</small>
        <h2>{s.heading}</h2>
        <p>{s.intro}</p>
        <ul>
          {s.chapters.map(([title]) => (
            <li key={title}>{title}</li>
          ))}
        </ul>
        <div className="ed-links">
          <Link href={"/services/" + s.slug}>Explore Service →</Link>
          <Link
            href={
              s.slug === "wedding-cinematography"
                ? "/films/wedding-films"
                : "/portfolio/" + s.category
            }
          >
            View collection
          </Link>
        </div>
      </div>
    </article>
  ));
}
export function ServiceDetail({
  service: s,
  projects,
}: {
  service: Service;
  projects: PortfolioProject[];
}) {
  const related = projects.filter((p) => p.category === s.category);
  return (
    <>
      {s.chapters.map(([title, copy]) => (
        <section className="ed-copy" key={title}>
          <h2>{title}</h2>
          <p>{copy}</p>
        </section>
      ))}
      {related.length > 0 && (
        <>
          <h2>From the collection</h2>
          <StudyGrid items={related.slice(0, 4)} />
        </>
      )}
      <div className="ed-links">
        <Link href="/packages">Explore package options</Link>
        {s.category === "weddings" && <Link href="/films/wedding-films">Watch wedding films</Link>}
      </div>
      <details className="ed-question">
        <summary>{s.question}</summary>
        <p>{s.answer}</p>
      </details>
      <BookingLink service={s.name} label={s.cta} />
    </>
  );
}
export function StudyGrid({ items }: { items: PortfolioProject[] }) {
  return (
    <div className="ed-grid">
      {items.map((s) => (
        <Link className="ed-tile" key={s.slug} href={"/portfolio/" + s.slug}>
          <div className="ed-image">
            <Image src={s.images[0].url} alt={s.images[0].alt} fill sizes="(max-width: 720px) 100vw, 50vw" />
          </div>
          <small>
            {s.category}
            {usesStockPhotos(s) && " · Editorial study"}
          </small>
          <h3>{s.title} ↗</h3>
        </Link>
      ))}
    </div>
  );
}
export function Portfolio({ category, projects }: { category?: string; projects: PortfolioProject[] }) {
  const items = projects.filter((p) => !category || p.category === category);
  return (
    <>
      <nav className="ed-filters" aria-label="Photography categories">
        {["all", ...categories].map((c) => (
          <Link
            key={c}
            aria-current={(category ?? "all") === c ? "page" : undefined}
            href={c === "all" ? "/portfolio" : "/portfolio/" + c}
          >
            {c}
          </Link>
        ))}
      </nav>
      {items.some(usesStockPhotos) && (
        <p className="ed-note">
          Projects marked “Editorial study” use sample photographs courtesy of Pexels.
        </p>
      )}
      {items.length > 0 ? (
        <StudyGrid items={items} />
      ) : (
        <p>
          New work is on its way. Until then, <Link href="/portfolio">see the full portfolio</Link>.
        </p>
      )}
    </>
  );
}
export function Project({ project, projects }: { project: PortfolioProject; projects: PortfolioProject[] }) {
  const i = projects.findIndex((p) => p.id === project.id);
  const others = projects.filter((p) => p.id !== project.id);
  const service = services.find((s) => s.category === project.category);
  return (
    <>
      {usesStockPhotos(project) && (
        <p className="ed-note">Editorial photography study · Sample imagery courtesy of Pexels</p>
      )}
      {/* Cleaned by lib/rich-text.ts before it is stored. */}
      {project.description && (
        <div className="ed-rich" dangerouslySetInnerHTML={{ __html: project.description }} />
      )}
      <Gallery images={project.images} />
      <div className="ed-links">
        {service ? (
          <>
            <Link href={"/services/" + service.slug}>{service.name}</Link>
            <BookingLink service={service.name} label="Book a Similar Session" />
          </>
        ) : (
          <Link className="ed-button" href="/booking">
            Book a Session ↗
          </Link>
        )}
      </div>
      {others.length > 0 && (
        <>
          <h2>Related photography</h2>
          <StudyGrid
            items={[...others]
              .sort(
                (a, b) =>
                  Number(b.category === project.category) - Number(a.category === project.category),
              )
              .slice(0, 2)}
          />
          <nav className="ed-links" aria-label="Project navigation">
            <Link href={"/portfolio/" + projects[(i + projects.length - 1) % projects.length].slug}>
              ← Previous project
            </Link>
            <Link href={"/portfolio/" + projects[(i + 1) % projects.length].slug}>Next project →</Link>
          </nav>
        </>
      )}
    </>
  );
}
export function FilmList() {
  return (
    <>
      <p className="ed-note">
        Silent motion studies using temporary editorial photography. Commissioned films will appear
        with client permission.
      </p>
      <Link href="/films/wedding-films">Wedding films →</Link>
      {films.map((f) => (
        <article className="ed-film" key={f.slug}>
          <FilmsPlayer film={f} />
          <h2>{f.title}</h2>
          <p>{f.story}</p>
          <Link href={"/films/" + f.slug}>Explore film →</Link>
        </article>
      ))}
      <Link href="/services/wedding-cinematography">Explore wedding cinematography →</Link>
    </>
  );
}
export function FilmDetail({ film, projects }: { film: (typeof films)[number]; projects: PortfolioProject[] }) {
  const gallery = projects.some((p) => p.slug === film.gallery) ? film.gallery : "weddings";
  const other = films.find((f) => f !== film)!;
  return (
    <>
      <p className="ed-note">Wedding motion study · 9 seconds · Silent · Sample photography</p>
      <FilmsPlayer film={film} />
      <h2>Behind the edit</h2>
      <p>
        {film.story} Each frame lingers before the next cut, letting changes in scale carry the
        sequence.
      </p>
      <div className="ed-links">
        <Link href={"/portfolio/" + gallery}>Related photography gallery</Link>
        <BookingLink service="Wedding Cinematography" label="Book Your Film" />
      </div>
      <h2>Also in the collection</h2>
      <Link href={"/films/" + other.slug}>{other.title} ↗</Link>
      <nav className="ed-links" aria-label="Film navigation">
        <Link href={"/films/" + other.slug}>← Previous film</Link>
        <Link href={"/films/" + other.slug}>Next film →</Link>
      </nav>
    </>
  );
}
