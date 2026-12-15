"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";
import { useRef, useState } from "react";
import Link from "next/link";
import type { Story } from "@/db/schema";
import { faqs } from "@/config/editorial";
import { Photo } from "@/components/home/Photo";
import Image from "next/image";
import type { PortfolioImage } from "@/config/portfolio";

export function Gallery({ images }: { images: PortfolioImage[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  function move(by: number) {
    setIndex((i) => (i + by + images.length) % images.length);
  }
  return (
    <>
      <div className="ed-gallery">
        {images.map((image, i) => (
          <button
            className="ed-image"
            key={image.url}
            aria-label={"Enlarge: " + (image.alt || "photo " + (i + 1))}
            onClick={() => {
              setIndex(i);
              dialog.current?.showModal();
            }}
          >
            <Image src={image.url} alt={image.alt} fill sizes="(max-width: 720px) 100vw, 50vw" />
          </button>
        ))}
      </div>
      <dialog
        className="ed-lightbox"
        ref={dialog}
        aria-label="Photography viewer"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        <div className="ed-controls">
          <span aria-live="polite">
            {index + 1} / {images.length}
          </span>
          <button onClick={() => dialog.current?.close()}>Close ×</button>
        </div>
        <div className="ed-large">
          <Image src={images[index].url} alt={images[index].alt} fill sizes="100vw" />
        </div>
        <div className="ed-controls">
          {images.length > 1 && <button onClick={() => move(-1)}>← Previous</button>}
          <p>{images[index].alt}</p>
          {images.length > 1 && <button onClick={() => move(1)}>Next →</button>}
        </div>
      </dialog>
    </>
  );
}

export function Questions() {
  const [query, setQuery] = useState("");
  const results = faqs.filter((row) =>
    row.join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <label className="ed-field">
        Search questions
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {results.length === 0 && (
        <p role="status">
          No matching questions. Try a service name or{" "}
          <Link href="/contact">contact the studio</Link>.
        </p>
      )}
      {results.map(([category, q, a]) => (
        <details className="ed-question" key={q}>
          <summary>{q}</summary>
          <small>{category}</small>
          <p>{a}</p>
        </details>
      ))}
    </>
  );
}

export function JournalList({ articles }: { articles: Story[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const results = articles.filter(
    (a) =>
      (!category || a.category === category) &&
      (a.title + " " + a.intro).toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="ed-fields">
        <label className="ed-field">
          Search articles
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <label className="ed-field">
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {[...new Set(articles.map((a) => a.category))].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="ed-grid">
        {results.map((a) => (
          <article key={a.slug}>
            <div className="ed-image">
              <Photo frame={a.frame} />
            </div>
            <small>
              {a.category} · <time dateTime={a.date}>{a.date}</time>
            </small>
            <h2>{a.title}</h2>
            <p>{a.intro}</p>
            <Link href={"/journal/" + a.slug}>Read More →</Link>
          </article>
        ))}
      </div>
      {!results.length && <p role="status">No articles match your search.</p>}
    </>
  );
}
export function ArticleActions({ children }: { children: React.ReactNode }) {
  const { feedback, setMessage, setSuccess } = useFeedback();
  return (
    <>
      <div className="ed-links ed-article-actions">
        <button
          type="button"
          className="ed-button"
          onClick={async () => {
            try {
              if (navigator.share)
                await navigator.share({ title: document.title, url: location.href });
              else {
                await navigator.clipboard.writeText(location.href);
                setSuccess("Article link copied.");
              }
            } catch (error) {
              if (!(error instanceof DOMException && error.name === "AbortError"))
                setMessage("Copy the address from your browser to share this article.");
            }
          }}
        >
          Share article ↗
        </button>
        {children}
      </div>
      <FeedbackMessage feedback={feedback} />
    </>
  );
}
