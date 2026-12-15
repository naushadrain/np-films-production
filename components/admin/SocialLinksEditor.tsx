"use client";

import { useState, useTransition } from "react";
import { saveSocialLink } from "@/app/(dashboard)/admin/social-actions";
import { socialLabels, socialPlatforms, type SocialPlatform, type SocialProfiles } from "@/config/site";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";

function ProfileField({ platform, saved }: { platform: SocialPlatform; saved: string }) {
  const [url, setUrl] = useState(saved);
  const [pending, start] = useTransition();
  const { feedback, setFeedback, setMessage } = useFeedback();
  return (
    <form className="about-form" onSubmit={event => {
      event.preventDefault();
      start(async () => {
        try {
          const result = await saveSocialLink(platform, url);
          setFeedback(result);
          if (result.ok) setUrl(url.trim());
        } catch {
          setMessage("Could not save this link. Check your session and try again.");
        }
      });
    }}>
      <div className="slide-fields">
        <label className="wide">{socialLabels[platform]}
          <input type="url" maxLength={2048} placeholder="https://" value={url} disabled={pending}
            onChange={event => { setUrl(event.target.value); setMessage(""); }} />
        </label>
      </div>
      <div className="about-save">
        <button className="primary" disabled={pending || url.trim() === saved}>
          {pending ? "Saving…" : !url.trim() && saved ? "Remove link" : "Save link"}
        </button>
        <FeedbackMessage feedback={feedback} />
      </div>
    </form>
  );
}

export function SocialLinksEditor({ profiles }: { profiles: SocialProfiles }) {
  return (
    <section className="cms-panel">
      <h2>Social profiles</h2>
      <p className="cms-note">Save a profile URL to activate its footer icon. Clearing the URL leaves the icon dimmed.</p>
      {socialPlatforms.map(platform => (
        <ProfileField key={platform} platform={platform} saved={profiles[platform] ?? ""} />
      ))}
    </section>
  );
}
