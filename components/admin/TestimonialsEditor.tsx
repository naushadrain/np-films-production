"use client";

import { useState, useTransition } from "react";
import { deleteTestimonial, saveTestimonial } from "@/app/(dashboard)/admin/testimonial-actions";
import type { Testimonial } from "@/db/schema";
import type { Draft } from "@/lib/admin-model";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";

export function TestimonialsEditor({ items, legacy, create }: {
  items: Testimonial[]; legacy: Draft[]; create: boolean;
}) {
  function newEntry(): Testimonial {
    const last = items.at(-1);
    return { id: "", revision: 0, attribution: "", quote: "", position: last ? Math.min(last.position + 1, 9999) : 0, published: false };
  }
  const [draft, setDraft] = useState<Testimonial | null>(() => create ? newEntry() : null);
  const [pending, start] = useTransition();
  const { feedback, setFeedback, setMessage } = useFeedback();

  function open(value: Testimonial | null) {
    setMessage("");
    setDraft(value);
  }

  function run(action: () => ReturnType<typeof saveTestimonial>) {
    setMessage("");
    start(async () => {
      try {
        const result = await action();
        setFeedback(result);
        if (result.ok) setDraft(null);
      } catch {
        setMessage("Could not save this change. Check your session and try again.");
      }
    });
  }

  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <h2>{draft ? (draft.revision ? "Edit testimonial" : "New testimonial") : "Client testimonials"}</h2>
        {!draft && <button className="primary" disabled={pending} onClick={() => open(newEntry())}>Add testimonial</button>}
      </div>
      <FeedbackMessage feedback={feedback} />
      {draft ? (
        <form className="about-form" onSubmit={event => {
          event.preventDefault();
          const entry = draft.id ? draft : { ...draft, id: crypto.randomUUID() };
          setDraft(entry);
          run(() => saveTestimonial(entry));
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
              Publish this client-approved quote on the homepage
            </label>
          </fieldset>
          <div className="about-save">
            <button className="primary" disabled={pending}>{pending ? "Saving…" : draft.published ? "Save and publish" : "Save as draft"}</button>
            <button type="button" className="outline-btn" disabled={pending} onClick={() => open(null)}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          {items.length === 0 && <p className="cms-empty">Add a client quote to feature it in the homepage’s Kind words section.</p>}
          {items.map(item => (
            <div className="draft-row" key={item.id}>
              <div><b>{item.attribution}</b><p>{item.quote}</p><small>{item.published ? "Published" : "Draft"} · Order {item.position}</small></div>
              <button disabled={pending} onClick={() => open(item)}>Edit</button>
              <button disabled={pending} onClick={() => {
                if (window.confirm("Delete this testimonial?")) run(() => deleteTestimonial(item.id, item.revision));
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
