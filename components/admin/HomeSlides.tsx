"use client";
import { useFeedback } from "@/components/feedback/Feedback";
/** Studio editor for the homepage hero slider: upload images, edit copy, reorder, publish. */
import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import {
  deleteSlide as removeLive,
  reorderSlides as orderLive,
  saveSlide as saveLive,
  type SlideInput,
} from "@/app/(dashboard)/admin/home-slides-actions";
import type { HomeSlide } from "@/db/schema";
import { Icon } from "./Icons";
import { useLibrary } from "./Library";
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

export function HomeSlides({
  initial,
  onPreview,
  page,
  onNavigate,
}: {
  initial: HomeSlide[];
  onPreview?: (items: HomeSlide[]) => void;
  page: string;
  onNavigate: (page: string) => void;
}) {
  const [slides, setSlides] = useState(initial);
  const [deleting, setDeleting] = useState("");
  const { feedback, setMessage, setSuccess } = useFeedback();

  const [pending, start] = useTransition();
  const busy = pending;
  useEffect(() => {
    if (!feedback.message) return;
    const timer = window.setTimeout(() => setMessage(""), feedback.ok ? 3500 : 6500);
    return () => window.clearTimeout(timer);
  }, [feedback, setMessage]);

  function navigate(next: string) {
    setMessage("");
    setDeleting("");
    onNavigate(next);
  }

  const { resolve } = useLibrary();
  async function saveSlide(value: SlideInput): ReturnType<typeof saveLive> {
    if (!onPreview) return saveLive(value);
    const row = {
      ...value,
      id: value.id ?? crypto.randomUUID(),
      position: slides.length,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return {
      ok: true,
      slides: value.id ? slides.map((s) => (s.id === value.id ? row : s)) : [...slides, row],
    };
  }
  async function deleteSlide(id: string): ReturnType<typeof saveLive> {
    return onPreview ? { ok: true, slides: slides.filter((s) => s.id !== id) } : removeLive(id);
  }
  async function reorderSlides(ids: string[]): ReturnType<typeof saveLive> {
    return onPreview
      ? { ok: true, slides: ids.map((id) => slides.find((s) => s.id === id)!) }
      : orderLive(ids);
  }
  function run(action: () => ReturnType<typeof saveSlide>, success: string, after?: () => void) {
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) return setMessage(result.error);
        onPreview?.(result.slides);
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

  const selected = page === "new" ? blank : slides.find((s) => "edit/" + s.id === page);
  return (
    <>
      {feedback.message && (
        <div className="slide-toast" data-success={feedback.ok} role={feedback.ok ? "status" : "alert"}>
          <span>{feedback.message}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      {page ? (
        selected ? (
          <SlideForm
            key={page}
            initial={selected}
            pending={pending}
            setMessage={setMessage}
            onClose={() => navigate("")}
            onSave={(draft) =>
              run(
                () => saveSlide(draft),
                draft.id ? "Slide updated." : "Slide added.",
                () => onNavigate(""),
              )
            }
          />
        ) : (
          <section className="cms-panel">
            <h2>Slide unavailable</h2>
            <button className="outline-btn" onClick={() => navigate("")}>
              Back to slides
            </button>
          </section>
        )
      ) : (
        <section className="cms-panel">
          <div className="panel-heading">
            <div>
              <p className="cms-kicker">Home page</p>
              <h2>Hero slider</h2>
            </div>
            <button className="primary" disabled={busy} onClick={() => navigate("new")}>
              <Icon name="plus" />
              Add slide
            </button>
          </div>
          <p className="cms-note">
            Published slides rotate on the homepage in this order.{" "}
            {!onPreview && "Changes go live as soon as you save."}
          </p>
          {slides.length ? (
            <ol className="slide-list">
              {slides.map((s, i) => (
                <li key={s.id} className="slide-row" data-hidden={!s.published}>
                  <div className="slide-thumb">
                    <Image src={resolve(s.imageUrl)} alt="" fill sizes="120px" />
                  </div>
                  <div className="slide-copy">
                    <b>{s.label}</b>
                    <span>{[s.title, s.titleAccent].filter(Boolean).join(" ")}</span>
                    <small>
                      {s.published ? "Published" : "Hidden"} · Slide {i + 1}
                    </small>
                  </div>
                  <div className="slide-actions">
                    <button
                      className="icon-btn"
                      aria-label={`Move ${s.label} up`}
                      disabled={busy || i === 0}
                      onClick={() => move(i, -1)}
                    >
                      ↑
                    </button>
                    <button
                      className="icon-btn"
                      aria-label={`Move ${s.label} down`}
                      disabled={busy || i === slides.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      ↓
                    </button>
                    <button
                      className="outline-btn"
                      disabled={busy}
                      onClick={() =>
                        run(
                          () => saveSlide({ ...s, published: !s.published }),
                          s.published ? "Slide hidden." : "Slide published.",
                        )
                      }
                    >
                      {s.published ? "Hide" : "Publish"}
                    </button>
                    <button className="outline-btn" disabled={busy} onClick={() => navigate("edit/" + s.id)}>
                      Edit
                    </button>
                    {deleting === s.id ? (
                      <>
                        <span>Delete {s.label}?</span>
                        <button className="outline-btn" disabled={busy} onClick={() => setDeleting("")}>
                          Cancel
                        </button>
                        <button
                          className="outline-btn danger"
                          disabled={busy}
                          onClick={() =>
                            run(
                              () => deleteSlide(s.id),
                              "Slide deleted.",
                              () => setDeleting(""),
                            )
                          }
                        >
                          Confirm delete
                        </button>
                      </>
                    ) : (
                      <button
                        className="outline-btn danger"
                        disabled={busy}
                        onClick={() => setDeleting(s.id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="cms-empty">
              No slides yet. The homepage shows its default image until you add one.
            </p>
          )}
        </section>
      )}
    </>
  );
}

function SlideForm({
  initial,
  pending,
  setMessage,
  onClose,
  onSave,
}: {
  initial: SlideInput;
  pending: boolean;
  setMessage: (message: string) => void;
  onClose: () => void;
  onSave: (draft: SlideInput) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const busy = pending || uploading;
  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <h2>{draft.id ? "Edit slide" : "New slide"}</h2>
        <button className="icon-btn" disabled={busy} aria-label="Close editor" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <form
        className="slide-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.imageUrl) return setMessage("Upload an image first.");
          onSave(draft);
        }}
      >
        <ImageUpload
          folder="home-slides"
          label="Slide image (wide landscape photos work best)"
          value={draft.imageUrl}
          disabled={busy}
          onBusy={setUploading}
          onError={setMessage}
          onChange={(imageUrl) => setDraft((d) => ({ ...d, imageUrl }))}
        />
        <div className="slide-fields">
          {fields.map(({ key, label, hint, long, max }) => (
            <label key={key}>
              {label}
              {long ? (
                <textarea
                  rows={3}
                  maxLength={max}
                  value={String(draft[key] ?? "")}
                  onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                />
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
            <input
              type="checkbox"
              checked={draft.published}
              onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
            />
            Show on the homepage
          </label>
          <div className="slide-actions">
            <button className="primary" disabled={busy}>
              {pending ? "Saving…" : "Save slide"}
            </button>
            <button type="button" className="outline-btn" disabled={busy} onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
