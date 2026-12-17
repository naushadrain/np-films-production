"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteStory, saveStory } from "@/app/(dashboard)/admin/journal-actions";
import { frames } from "@/components/home/Photo";
import type {Item} from "@/config/content";
import type { Story } from "@/db/schema";
import type { Draft } from "@/lib/admin-model";

function newStory(services:Item<"service">[],legacy?: Draft): Story {
  return {
    title: legacy?.title ?? "", slug: "", category: "", intro: "",
    frame: "portrait", service: services[0]?.slug??"", date: new Date().toISOString().slice(0, 10),
    sections: [["", legacy?.body ?? ""]], published: false,
  };
}

export function JournalEditor({ stories, create, legacy,services,onPreview }: {services:Item<"service">[];onPreview?:(stories:Story[])=>void; stories: Story[]; create: boolean; legacy: Draft[] }) {
  const [draft, setDraft] = useState<Story | null>(() => create ? newStory(services) : null);
  const [creating, setCreating] = useState(create);
  const { feedback, setMessage: setNotice, setSuccess } = useFeedback();
  const [pending, start] = useTransition();

  function open(story: Story, isNew: boolean) {
    setNotice("");
    setCreating(isNew);
    setDraft(story);
  }

  function submit(action: () => ReturnType<typeof saveStory>, message: string) {
    setNotice("");
    start(async () => {
      try {
        const result = await action();
        if (result.error) return setNotice(result.error);
        setDraft(null);
        setSuccess(message);
      } catch {
        setNotice("Could not complete the change. Refresh to check the story and try again.");
      }
    });
  }

  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <h2>{draft ? (creating ? "New story" : "Edit story") : "Journal stories"}</h2>
        {!draft && <button className="primary" disabled={pending} onClick={() => open(newStory(services), true)}>Add story</button>}
      </div>
      <FeedbackMessage feedback={feedback} />
      {draft ? (
        <form className="about-form" onSubmit={event => {
          event.preventDefault();
          if(onPreview){
            if(creating&&stories.some(s=>s.slug===draft.slug))return setNotice("Choose another story address.");
            onPreview([draft,...stories.filter(s=>s.slug!==draft.slug)]);setDraft(null);setSuccess("Story saved in preview.");return
          }
          submit(() => saveStory(draft, creating), "Story saved.");
        }}>
          <fieldset className="slide-fields" disabled={pending}>
            <label>Title<input required maxLength={160} value={draft.title} onChange={e => setDraft({...draft, title: e.target.value})} /></label>
            <label>Journal URL slug<input required disabled={!creating} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} placeholder="my-story" value={draft.slug} onChange={e => setDraft({...draft, slug: e.target.value})} /></label>
            <label>Category<input required maxLength={160} value={draft.category} onChange={e => setDraft({...draft, category: e.target.value})} /></label>
            <label>Article date<input required type="date" value={draft.date} onChange={e => setDraft({...draft, date: e.target.value})} /></label>
            <label>Cover photograph<select value={draft.frame} onChange={e => setDraft({...draft, frame: e.target.value as Story["frame"]})}>
              {Object.entries(frames).map(([key, description]) => <option key={key} value={key}>{description}</option>)}
            </select></label>
            <label>Related service<select value={draft.service} onChange={e => setDraft({...draft, service: e.target.value})}>
              <option value="">All services</option>{services.map(service => <option key={service.slug} value={service.slug}>{service.title}</option>)}
            </select></label>
            <label className="wide">Introduction<textarea required maxLength={500} value={draft.intro} onChange={e => setDraft({...draft, intro: e.target.value})} /></label>
            {draft.sections.map(([heading, body], i) => (
              <div className="wide" key={i}>
                <label>Section {i + 1} heading<input required maxLength={160} value={heading} onChange={e => setDraft({...draft, sections: draft.sections.map((section, n) => n === i ? [e.target.value, body] : section)})} /></label>
                <label>Section text<textarea required rows={5} maxLength={10000} value={body} onChange={e => setDraft({...draft, sections: draft.sections.map((section, n) => n === i ? [heading, e.target.value] : section)})} /></label>
                {draft.sections.length > 1 && <button type="button" className="text-btn" onClick={() => setDraft({...draft, sections: draft.sections.filter((_, n) => n !== i)})}>Remove section {i + 1}</button>}
              </div>
            ))}
            <button type="button" className="outline-btn" disabled={draft.sections.length >= 50} onClick={() => setDraft({...draft, sections: [...draft.sections, ["", ""]]})}>Add section</button>
            <label className="slide-check"><input type="checkbox" checked={draft.published} onChange={e => setDraft({...draft, published: e.target.checked})} />Published on the website</label>
          </fieldset>
          <div className="about-save">
            <button className="primary" disabled={pending}>Save story</button>
            <button type="button" className="outline-btn" disabled={pending} onClick={() => { setDraft(null); setNotice(""); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          {!stories.length && <p className="cms-empty">No journal stories yet.</p>}
          {stories.map(story => (
            <div className="draft-row" key={story.slug}>
              <div><b>{story.title}</b><small>{story.published ? "Published" : "Draft"} · {story.date}</small></div>
              {!onPreview&&story.published && <Link href={"/journal/" + story.slug}>View</Link>}
              <button disabled={pending} onClick={() => open(story, false)}>Edit</button>
              <button disabled={pending} onClick={() => {
                if(!window.confirm("Delete this story?"))return;
                if(onPreview){onPreview(stories.filter(s=>s.slug!==story.slug));return;}
                submit(() => deleteStory(story.slug), "Story deleted.");
              }}>Delete</button>
            </div>
          ))}
          {legacy.length > 0 && <h3>Earlier studio drafts</h3>}
          {legacy.map(item => <div className="draft-row" key={item.id}>
            <div><b>{item.title}</b><small>{item.archived ? "Archived" : "Draft"}</small></div>
            <button disabled={pending} onClick={() => open(newStory(services,item), true)}>Copy into new story</button>
          </div>)}
        </>
      )}
    </section>
  );
}
