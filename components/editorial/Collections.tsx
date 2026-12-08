import Link from "next/link";
import { categories, films, services, studies, type Service, type Study } from "@/config/editorial";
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
export function ServiceDetail({ service: s }: { service: Service }) {
  return (
    <>
      {s.chapters.map(([title, copy]) => (
        <section className="ed-copy" key={title}>
          <h2>{title}</h2>
          <p>{copy}</p>
        </section>
      ))}
      <h2>From the collection</h2>
      <StudyGrid items={studies.filter((p) => p.category === s.category)} />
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
export function StudyGrid({ items }: { items: Study[] }) {
  return (
    <div className="ed-grid">
      {items.map((s) => (
        <Link className="ed-tile" key={s.slug} href={"/portfolio/" + s.slug}>
          <div className="ed-image">
            <Photo frame={s.frames[0]} />
          </div>
          <small>{s.category} · Editorial study</small>
          <h3>{s.title} ↗</h3>
        </Link>
      ))}
    </div>
  );
}
export function Portfolio({ category }: { category?: string }) {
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
      <p className="ed-note">
        Editorial previews use sample photographs courtesy of Pexels. Client collections will appear
        with publication permission.
      </p>
      <StudyGrid items={studies.filter((s) => !category || s.category === category)} />
    </>
  );
}
export function Project({ study }: { study: Study }) {
  const i = studies.indexOf(study);
  const service = services.find((s) => s.category === study.category)!;
  return (
    <>
      <p className="ed-note">Editorial photography study · Sample imagery courtesy of Pexels</p>
      <Gallery images={study.frames} />
      <div className="ed-links">
        <Link href={"/services/" + service.slug}>{service.name}</Link>
        <BookingLink service={service.name} label="Book a Similar Session" />
      </div>
      <h2>Related photography</h2>
      <StudyGrid
        items={studies
          .filter((s) => s !== study)
          .sort(
            (a, b) => Number(b.category === study.category) - Number(a.category === study.category),
          )
          .slice(0, 2)}
      />
      <nav className="ed-links" aria-label="Project navigation">
        <Link href={"/portfolio/" + studies[(i + studies.length - 1) % studies.length].slug}>
          ← Previous project
        </Link>
        <Link href={"/portfolio/" + studies[(i + 1) % studies.length].slug}>Next project →</Link>
      </nav>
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
export function FilmDetail({ film }: { film: (typeof films)[number] }) {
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
        <Link href={"/portfolio/" + film.gallery}>Related photography gallery</Link>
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
