"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";
/** Studio editor for the homepage hero slider: upload images, edit copy, reorder, publish. */
import Image from "next/image";
import { useState, useTransition } from "react";
import {
  deleteSlide,
  reorderSlides,
  saveSlide,
  type SlideInput,
} from "@/app/(dashboard)/admin/home-slides-actions";
import type { HomeSlide } from "@/db/schema";
import { Icon } from "./Icons";
import { ImageUpload } from "./ImageUpload";

const blank: SlideInput = {
  imageUrl: "",
  imageAlt: "",
  label: "",
  kicker: "Dallas, Texas — Photography & Cinematography",
  title: "",
  titleAccent: "",
  description: "",
  ctaLabel: "Explore Our Work",
  ctaHref: "/portfolio",
  published: true,
};

const fields: { key: keyof SlideInput; label: string; hint?: string; long?: boolean; max: number }[] = [
  { key: "label", label: "Slide name", hint: "Shown on the slider controls, e.g. Engagements", max: 40 },
  { key: "kicker", label: "Small heading", max: 80 },
  { key: "title", label: "Heading", max: 80 },
  { key: "titleAccent", label: "Heading second line (italic)", max: 80 },
  { key: "description", label: "Description", long: true, max: 300 },
  { key: "ctaLabel", label: "Button text", max: 40 },
  { key: "ctaHref", label: "Button link", hint: "A page like /portfolio or a full https:// link", max: 300 },
  { key: "imageAlt", label: "Image description", hint: "Describes the photo for screen readers", max: 200 },
];

export function HomeSlides({ initial }: { initial: HomeSlide[] }) {
  const [slides, setSlides] = useState(initial);
  const [draft, setDraft] = useState<SlideInput>();
  const { feedback, setMessage, setSuccess } = useFeedback();
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const busy = pending || uploading;

  function run(action: () => ReturnType<typeof saveSlide>, success: string, after?: () => void) {
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) return setMessage(result.error);
        setSlides(result.slides);
        setSuccess(success);
        after?.();
      } catch {
        setMessage("That change could not be saved. Sign in again and retry.");
      }
    });
  }

  function move(index: number, by: -1 | 1) {
    const order = slides.map((s) => s.id);
    [order[index], order[index + by]] = [order[index + by], order[index]];
    run(() => reorderSlides(order), "Order saved.");
  }

  const edit = (s: HomeSlide) =>
    setDraft({
      id: s.id,
      imageUrl: s.imageUrl,
      imageAlt: s.imageAlt,
      label: s.label,
      kicker: s.kicker,
      title: s.title,
      titleAccent: s.titleAccent,
      description: s.description,
      ctaLabel: s.ctaLabel,
      ctaHref: s.ctaHref,
      published: s.published,
    });

  return (
    <>
      <section className="cms-panel">
        <div className="panel-heading">
          <div>
            <p className="cms-kicker">Home page</p>
            <h2>Hero slider</h2>
          </div>
          <button className="primary" disabled={busy} onClick={() => { setMessage(""); setDraft({ ...blank }); }}>
            <Icon name="plus" />
            Add slide
          </button>
        </div>
        <p className="cms-note">
          Published slides rotate on the homepage in this order. Changes go live as soon as you save.
        </p>
        <FeedbackMessage feedback={feedback} className="slide-status" />
        {slides.length ? (
          <ol className="slide-list">
            {slides.map((s, i) => (
              <li key={s.id} className="slide-row" data-hidden={!s.published}>
                <div className="slide-thumb">
                  <Image src={s.imageUrl} alt="" fill sizes="120px" />
                </div>
                <div className="slide-copy">
                  <b>{s.label}</b>
                  <span>{[s.title, s.titleAccent].filter(Boolean).join(" ")}</span>
                  <small>{s.published ? "Published" : "Hidden"} · Slide {i + 1}</small>
                </div>
                <div className="slide-actions">
                  <button className="icon-btn" aria-label={`Move ${s.label} up`} disabled={busy || i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button className="icon-btn" aria-label={`Move ${s.label} down`} disabled={busy || i === slides.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button className="outline-btn" disabled={busy} onClick={() => run(() => saveSlide({ ...s, published: !s.published }), s.published ? "Slide hidden." : "Slide published.")}>
                    {s.published ? "Hide" : "Publish"}
                  </button>
                  <button className="outline-btn" disabled={busy} onClick={() => { setMessage(""); edit(s); }}>Edit</button>
                  <button
                    className="outline-btn danger"
                    disabled={busy}
                    onClick={() => confirm(`Delete the slide "${s.label}"?`) && run(() => deleteSlide(s.id), "Slide deleted.")}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="cms-empty">No slides yet. The homepage shows its default image until you add one.</p>
        )}
      </section>

      {draft && (
        <section className="cms-panel">
          <div className="panel-heading">
            <h2>{draft.id ? "Edit slide" : "New slide"}</h2>
            <button className="icon-btn" aria-label="Close editor" onClick={() => setDraft(undefined)}>
              <Icon name="close" />
            </button>
          </div>
          <form
            className="slide-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.imageUrl) return setMessage("Upload an image first.");
              run(() => saveSlide(draft), draft.id ? "Slide updated." : "Slide added.", () => setDraft(undefined));
            }}
          >
            <ImageUpload
              folder="home-slides"
              label="Slide image (wide landscape photos work best)"
              value={draft.imageUrl}
              disabled={busy}
              onBusy={setUploading}
              onError={setMessage}
              onChange={(imageUrl) => setDraft((d) => d && { ...d, imageUrl })}
            />
            <div className="slide-fields">
              {fields.map(({ key, label, hint, long, max }) => (
                <label key={key}>
                  {label}
                  {long ? (
                    <textarea rows={3} maxLength={max} value={String(draft[key] ?? "")} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
                  ) : (
                    <input
                      maxLength={max}
                      required={key === "label" || key === "title"}
                      value={String(draft[key] ?? "")}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    />
                  )}
                  {hint && <small>{hint}</small>}
                </label>
              ))}
              <label className="slide-check">
                <input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />
                Show on the homepage
              </label>
              <div className="slide-actions">
                <button className="primary" disabled={busy}>{pending ? "Saving…" : "Save slide"}</button>
                <button type="button" className="outline-btn" onClick={() => setDraft(undefined)}>Cancel</button>
              </div>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
