"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";
/** Studio editor for the About Us page. Text, links and images (uploaded to Wasabi). */
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveAbout, type AboutInput } from "@/app/(dashboard)/admin/about-actions";
import type { AboutContent } from "@/lib/about-page";
import { ImageUpload } from "./ImageUpload";

type Key = keyof AboutInput;
type Field = { key: Key; label: string; max: number; long?: boolean; hint?: string; required?: boolean };

const sections: { legend: string; image?: { key: Key; label: string }; fields: Field[] }[] = [
  {
    legend: "Page header",
    image: { key: "heroImageUrl", label: "Header background image" },
    fields: [
      { key: "heroLabel", label: "Small heading", max: 60, required: true },
      { key: "heroTitle", label: "Page title", max: 120, required: true },
      { key: "heroDescription", label: "Description", max: 300, long: true, required: true, hint: "Also used as the page description in search results." },
      { key: "heroImageAlt", label: "Image description", max: 200, hint: "Describes the photo for screen readers." },
    ],
  },
  {
    legend: "Introduction",
    fields: [
      { key: "introHeading", label: "Heading", max: 120, required: true },
      { key: "introBody", label: "Text", max: 4000, long: true, required: true, hint: "Leave a blank line between paragraphs." },
    ],
  },
  {
    legend: "Image and story",
    image: { key: "featureImageUrl", label: "Story image" },
    fields: [
      { key: "featureCaption", label: "Caption above the heading", max: 120 },
      { key: "featureHeading", label: "Heading", max: 120, required: true },
      { key: "featureBody", label: "Text", max: 4000, long: true, required: true, hint: "Leave a blank line between paragraphs." },
      { key: "featureImageAlt", label: "Image description", max: 200 },
    ],
  },
  {
    legend: "Values",
    fields: [
      { key: "valuesHeading", label: "Heading", max: 120, required: true },
      { key: "valuesBody", label: "Text", max: 4000, long: true, required: true, hint: "Leave a blank line between paragraphs." },
    ],
  },
  {
    legend: "Portfolio and closing link",
    fields: [
      { key: "portfolioHeading", label: "Portfolio heading", max: 120, hint: "Leave empty to hide the portfolio preview." },
      { key: "linkLabel", label: "Link text", max: 60 },
      { key: "linkHref", label: "Link address", max: 300, hint: "A page like /experience or a full https:// link." },
    ],
  },
];

export function AboutEditor({ initial,onPreview }: { initial: AboutContent;onPreview?:(value:AboutContent)=>void }) {
  const [draft, setDraft] = useState<AboutInput>(initial);
  const [saved, setSaved] = useState(initial);
  const { feedback, setMessage, setSuccess } = useFeedback();
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const busy = pending || uploading;
  const dirty = (Object.keys(draft) as Key[]).some((k) => draft[k] !== saved[k]);
  const set = (key: Key, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <div>
          <p className="cms-kicker">Content management</p>
          <h2>About Us page</h2>
        </div>
        <Link className="outline-btn" href="/about" target="_blank">
          View page ↗
        </Link>
      </div>
      {!onPreview&&<p className="cms-note">Changes go live on the website as soon as you save.</p>}
      <form
        className="about-form"
        onSubmit={(e) => {
          e.preventDefault();
          if(onPreview){onPreview(draft);setSaved(draft);setSuccess("Preview updated.");return;}
          start(async () => {
            try {
              const result = await saveAbout(draft);
              if (!result.ok) return setMessage(result.error);
              setSaved(result.about);
              setDraft(result.about);
              setSuccess("About page saved.");
            } catch {
              setMessage("The page could not be saved. Sign in again and retry.");
            }
          });
        }}
      >
        {sections.map(({ legend, image, fields }) => (
          <fieldset key={legend} className={image ? undefined : "text-only"}>
            <legend>{legend}</legend>
            {image && (
              <ImageUpload
                folder="about"
                label={image.label}
                value={draft[image.key]}
                disabled={busy}
                onBusy={setUploading}
                onError={setMessage}
                onChange={(url) => set(image.key, url)}
              />
            )}
            <div className="slide-fields">
              {fields.map(({ key, label, max, long, hint, required }) => (
                <label key={key}>
                  {label}
                  {long ? (
                    <textarea maxLength={max} required={required} value={draft[key]} onChange={(e) => set(key, e.target.value)} />
                  ) : (
                    <input maxLength={max} required={required} value={draft[key]} onChange={(e) => set(key, e.target.value)} />
                  )}
                  {hint && <small>{hint}</small>}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="about-save">
          <button className="primary" disabled={busy || !dirty}>
            {pending ? "Saving…" : "Save changes"}
          </button>
          {dirty && (
            <button type="button" className="outline-btn" disabled={busy} onClick={() => { setDraft(saved); setMessage(""); }}>
              Discard changes
            </button>
          )}
          <FeedbackMessage feedback={feedback} className="slide-status" />
        </div>
      </form>
    </section>
  );
}
