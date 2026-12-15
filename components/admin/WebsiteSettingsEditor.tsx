"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { publishWebsiteSettings } from "@/app/(dashboard)/admin/website-settings-actions";
import { websiteSettingsInput, type SettingsSnapshot, type WebsiteSettings } from "@/config/website-settings";
import { site } from "@/config/site";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";
import styles from "./WebsiteSettings.module.css";

type Key = keyof WebsiteSettings;
const groups: { title: string; fields: { key: Key; label: string; type?: string }[] }[] = [
  { title: "Studio identity", fields: [{ key: "name", label: "Studio name" }, { key: "tagline", label: "Tagline" }] },
  { title: "Contact & location", fields: [
    { key: "location", label: "Public location" }, { key: "businessHours", label: "Business hours" },
    { key: "email", label: "Public email", type: "email" },
    { key: "usaPhone", label: "USA phone", type: "tel" }, { key: "nepalPhone", label: "Nepal phone", type: "tel" },
  ] },
  { title: "Homepage search appearance", fields: [
    { key: "homeTitle", label: "Page title" }, { key: "homeDescription", label: "Description", type: "textarea" },
  ] },
];

export function WebsiteSettingsEditor({ initial, preview = false }: { initial: SettingsSnapshot; preview?: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial.values);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const { feedback, setFeedback, setMessage, setSuccess } = useFeedback();
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const dirty = groups.some(group => group.fields.some(({ key }) => draft[key] !== saved.values[key]));
  function change(key: Key, value: string) {
    setDraft(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: undefined }));
    setMessage("");
  }

  function publish() {
    const parsed = websiteSettingsInput.safeParse(draft);
    if (!parsed.success) {
      const nextErrors: Partial<Record<Key, string>> = {};
      for (const issue of parsed.error.issues) nextErrors[issue.path[0] as Key] ??= issue.message;
      setErrors(nextErrors);
      const first = form.current?.elements.namedItem(String(parsed.error.issues[0].path[0]));
      if (first instanceof HTMLElement) first.focus();
      return;
    }
    if (preview) {
      setDraft(parsed.data);
      setSaved({ values: parsed.data, revision: 0 });
      setSuccess("Settings applied to this preview.");
      return;
    }
    start(async () => {
      try {
        const result = await publishWebsiteSettings(parsed.data, saved.revision);
        setFeedback(result);
        if (result.ok) { setDraft(result.snapshot.values); setSaved(result.snapshot); }
      } catch {
        setMessage("Could not publish settings. Check your session and try again.");
      }
    });
  }

  return (
    <div className={styles.layout}>
      <form ref={form} className={styles.form} noValidate onSubmit={e => { e.preventDefault(); publish(); }}>
        {groups.map(group => (
          <fieldset key={group.title} className={styles.section} disabled={pending}>
            <legend>{group.title}</legend>
            {group.fields.map(({ key, label, type }) => {
              const props = {
                id: "website-" + key, name: key, value: draft[key],
                "aria-invalid": Boolean(errors[key]), "aria-describedby": errors[key] ? "website-error-" + key : undefined,
                required: ["name", "tagline", "location", "homeTitle", "homeDescription"].includes(key),
                onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(key, e.target.value),
              };
              return <div className={styles.field} key={key}>
                <label htmlFor={props.id}>{label}</label>
                {type === "textarea" ? <textarea {...props} rows={3} /> : <input {...props} type={type ?? "text"} />}
                {errors[key] && <small id={"website-error-" + key}>{errors[key]}</small>}
              </div>;
            })}
          </fieldset>
        ))}
        <div className={styles.actions}>
          <button className="primary" disabled={pending || !dirty}>{pending ? "Publishing…" : preview ? "Apply to preview" : "Publish settings"}</button>
          {dirty && <button type="button" className="outline-btn" disabled={pending} onClick={() => { setDraft(saved.values); setErrors({}); setMessage(""); }}>Discard edits</button>}
        </div>
        <FeedbackMessage feedback={feedback} />
      </form>
      <aside className={styles.preview} aria-label="Website settings preview">
        <div className={styles.heading}><h2>Live preview</h2><span>{dirty ? "Unsaved edits" : preview ? "Preview" : "Published"}</span></div>
        <div className={styles.card}>
          <Image src="/home/M4.jpg" alt="" fill sizes="(min-width: 1000px) 34vw, 90vw" />
          <div className={styles.overlay}>
            <Image src={site.logo.reverseSrc} alt="" width={42} height={55} />
            <p>{draft.location}</p>
            <h3>{draft.name}</h3>
            <div>{draft.tagline}</div>
          </div>
        </div>
        <div className={styles.contact}>
          {draft.businessHours && <p>{draft.businessHours}</p>}
          {draft.email && <p>{draft.email}</p>}
          {draft.usaPhone && <p>USA · {draft.usaPhone}</p>}
          {draft.nepalPhone && <p>Nepal · {draft.nepalPhone}</p>}
        </div>
        <div className={styles.search}>
          <h3>Search preview</h3>
          <div>{draft.homeTitle} | {draft.name}</div>
          <p>{draft.homeDescription}</p>
        </div>
      </aside>
    </div>
  );
}
