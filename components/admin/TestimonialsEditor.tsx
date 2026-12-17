"use client";

import { useState, useTransition } from "react";
import { deleteTestimonial, saveTestimonial } from "@/app/(dashboard)/admin/testimonial-actions";
import type { Testimonial } from "@/db/schema";
import type { Draft } from "@/lib/admin-model";
import { testimonialInput } from "@/config/testimonials";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";

export function TestimonialsEditor({ items, legacy, create, onPreviewChange }: {
  items: Testimonial[]; legacy: Draft[]; create: boolean;
  onPreviewChange?: (items: Testimonial[]) => void;
}) {
  function newEntry(): Testimonial {
    const last = items.at(-1);
    return { id: "", revision: 0, attribution: "", quote: "", position: last ? Math.min(last.position + 1, 9999) : 0, published: false };
  }
  const [draft, setDraft] = useState<Testimonial | null>(() => create ? newEntry() : null);
  const [pending, start] = useTransition();
  const { feedback, setFeedback, setMessage, setSuccess } = useFeedback();

  function open(value: Testimonial | null) {
    setMessage("");
    setDraft(value);
  }

  function run(entry: Testimonial, remove = false) {
    if (onPreviewChange) {
      const next = items.filter(item => item.id !== entry.id);
      if (!remove) {
        const parsed = testimonialInput.safeParse(entry);
        if (!parsed.success) return setMessage(parsed.error.issues[0].message);
        next.push({ ...parsed.data, revision: entry.revision + 1 });
        next.sort((a, b) => a.position - b.position || a.attribution.localeCompare(b.attribution) || a.id.localeCompare(b.id));
      }
      onPreviewChange(next);
      setDraft(null);
      setSuccess(remove ? "Removed from preview." : "Saved in preview.");
      return;
    }
    setMessage("");
    start(async () => {
      try {
        const result = remove ? await deleteTestimonial(entry.id, entry.revision) : await saveTestimonial(entry);
        setFeedback(result);
        if (result.ok) setDraft(null);
      } catch {
        setMessage("Could not save this change. Check your session and try again.");
      }
    });
  }

  function saveLabel(entry: Testimonial) {
    if (pending) return "Saving…";
    if (onPreviewChange) return "Save in preview";
    if (entry.published) return "Save and publish";
    const wasPublished = items.some(item => item.id === entry.id && item.published);
    return wasPublished ? "Unpublish and save draft" : "Save as draft";
  }

  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <h2>{draft ? (draft.revision ? "Edit testimonial" : "New testimonial") : "Client testimonials"}</h2>
        {!draft && <button className="primary" disabled={pending} onClick={() => open(newEntry())}>Add testimonial</button>}
      </div>
      {onPreviewChange && <p className="cms-note">Preview only. Changes stay in this tab and won’t appear on the live website.</p>}
      <FeedbackMessage feedback={feedback} />
      {draft ? (
        <form className="about-form" onSubmit={event => {
          event.preventDefault();
          const entry = draft.id ? draft : { ...draft, id: crypto.randomUUID() };
          setDraft(entry);
          run(entry);
        }}>
          <fieldset className="slide-fields" disabled={pending}>
            <label className="wide">Client attribution
              <input required maxLength={120} value={draft.attribution} onChange={e => setDraft({ ...draft, attribution: e.target.value })} />
            </label>
            <label className="wide">Client quote
              <textarea required rows={5} maxLength={2000} value={draft.quote} onChange={e => setDraft({ ...draft, quote: e.target.value })} />
            </label>
            <label>Display order
              <input type="number" required min={0} max={9999} step={1} value={Number.isNaN(draft.position) ? "" : draft.position}
                onChange={e => setDraft({ ...draft, position: e.target.valueAsNumber })} />
              <small>Lower numbers appear first.</small>
            </label>
            <label className="slide-check">
              <input type="checkbox" checked={draft.published} onChange={e => setDraft({ ...draft, published: e.target.checked })} />
              {onPreviewChange ? "Mark as published in preview" : "Publish this client-approved quote on the homepage"}
            </label>
          </fieldset>
          {(draft.quote.trim() || draft.attribution.trim()) && (
            <figure className="testimonial-preview">
              <blockquote>{draft.quote.trim()}</blockquote>
              <figcaption>{draft.attribution.trim()}</figcaption>
            </figure>
          )}
          <div className="about-save">
            <button className="primary" disabled={pending}>{saveLabel(draft)}</button>
            <button type="button" className="outline-btn" disabled={pending} onClick={() => open(null)}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          {items.length === 0 && <p className="cms-empty">Add a client quote to feature it in the homepage’s Kind words section.</p>}
          {items.map(item => (
            <div className="draft-row" key={item.id}>
              <div className="draft-body"><b>{item.attribution}</b><p>{item.quote}</p><small>{item.published ? "Published" : "Draft"} · Order {item.position}</small></div>
              <button disabled={pending} onClick={() => open(item)}>Edit</button>
              <button disabled={pending} onClick={() => {
                if (window.confirm("Delete this testimonial?")) run(item, true);
              }}>Delete</button>
            </div>
          ))}
          {legacy.length > 0 && <h3>Earlier studio drafts</h3>}
          {legacy.map(item => (
            <div className="draft-row" key={item.id}>
              <div><b>{item.title}</b><small>{item.archived ? "Archived" : "Draft"}</small></div>
              <button disabled={pending} onClick={() => open({ ...newEntry(), quote: item.body })}>Copy into testimonial</button>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
