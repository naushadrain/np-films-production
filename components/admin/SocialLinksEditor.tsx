"use client";

import { useState, useTransition } from "react";
import {
  saveSocialLink,
  setSocialVisibility,
} from "@/app/(dashboard)/admin/social-actions";
import {
  socialLabels,
  socialPlatforms,
  type SocialPlatform,
  type StudioProfiles,
} from "@/config/site";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";

import { Dialog } from "./Operations";
import { Icon } from "./Icons";
import { SocialIcon } from "@/components/layout/SocialIcon";
import { isSocialUrl } from "@/config/social-links";
import "./social-profiles.css";

type Action = "edit" | "remove" | "toggle";
type Selection = {
  platform: SocialPlatform;
  action: Exclude<Action, "toggle">;
};

export function SocialLinksEditor({
  profiles,
  onPreview,
}: {
  profiles: StudioProfiles;
  onPreview?: (value: StudioProfiles) => void;
}) {
  const [selection, select] = useState<Selection>();
  const [url, setUrl] = useState("");
  const [pending, start] = useTransition();
  const { feedback, setFeedback, setMessage } = useFeedback();
  const enabledCount = socialPlatforms.filter(
    (key) => profiles[key]?.enabled,
  ).length;

  function open(platform: SocialPlatform, action: Selection["action"]) {
    setMessage("");
    setUrl(profiles[platform]?.url ?? "");
    select({ platform, action });
  }
  function close() {
    select(undefined);
    setMessage("");
  }
  function run(platform: SocialPlatform, action: Action) {
    const saved = profiles[platform];
    const label = socialLabels[platform];
    if (action === "toggle" && !saved) return;
    const value =
      action === "remove" ? "" : action === "toggle" ? saved!.url : url.trim();
    if (action === "edit" && (!value || !isSocialUrl(platform, value))) {
      setMessage("Enter a valid HTTPS link for " + label + ".");
      return;
    }
    const enabled =
      action === "toggle" ? !saved?.enabled : (saved?.enabled ?? true);
    setMessage("");
    start(async () => {
      try {
        if (onPreview) {
          onPreview({
            ...profiles,
            [platform]: value ? { url: value, enabled } : undefined,
          });
          setFeedback({ ok: true, message: label + " preview updated." });
        } else {
          const result =
            action === "toggle"
              ? await setSocialVisibility(platform, value, enabled)
              : await saveSocialLink(platform, value);
          setFeedback(result);
          if (!result.ok) return;
        }
        select(undefined);
      } catch {
        setMessage(
          "Could not update this profile. Check your session and try again.",
        );
      }
    });
  }

  const current = selection && profiles[selection.platform];
  const removing = selection?.action === "remove";
  const name = selection ? socialLabels[selection.platform] : "";
  return (
    <section className="cms-panel social-profiles">
      <div className="panel-heading">
        <h2>Social profiles</h2>
        <span className="social-count">
          {enabledCount} of {socialPlatforms.length} enabled
        </span>
      </div>
      <p className="cms-note">
        Enabled profiles appear on the website, including the home slider.
        Disable a profile to hide it and keep its link.
      </p>
      {!selection && (
        <FeedbackMessage feedback={feedback} onDismiss={() => setMessage("")} />
      )}
      <table aria-label="Social profiles" aria-busy={pending}>
        <thead>
          <tr>
            <th scope="col">Platform</th>
            <th scope="col">Profile URL</th>
            <th scope="col">Status</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {socialPlatforms.map((platform) => {
            const saved = profiles[platform];
            const label = socialLabels[platform];
            const toggle = saved?.enabled ? "Disable" : "Enable";
            return (
              <tr key={platform}>
                <th scope="row">
                  <span className="social-name">
                    <SocialIcon platform={platform} />
                    {label}
                  </span>
                </th>
                <td className="social-address">
                  {saved ? (
                    <a
                      href={saved.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={saved.url}
                      aria-label={"Open " + label + " in a new tab"}
                    >
                      <span>{saved.url}</span>
                      <Icon name="link" size={14} />
                    </a>
                  ) : (
                    "No link added"
                  )}
                </td>
                <td className="social-state">
                  <span
                    data-visibility={saved ? String(saved.enabled) : "empty"}
                  >
                    {saved
                      ? saved.enabled
                        ? "Enabled"
                        : "Disabled"
                      : "Not set"}
                  </span>
                </td>
                <td>
                  <div className="social-actions">
                    {saved ? (
                      <>
                        <button
                          type="button"
                          className="outline-btn"
                          disabled={pending}
                          aria-label={"Edit " + label}
                          onClick={() => open(platform, "edit")}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="outline-btn"
                          disabled={pending}
                          aria-label={toggle + " " + label}
                          onClick={() => run(platform, "toggle")}
                        >
                          {toggle}
                        </button>
                        <button
                          type="button"
                          className="outline-btn social-remove"
                          disabled={pending}
                          aria-label={"Remove " + label}
                          onClick={() => open(platform, "remove")}
                        >
                          Remove
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="outline-btn"
                        disabled={pending}
                        aria-label={"Add link for " + label}
                        onClick={() => open(platform, "edit")}
                      >
                        <Icon name="plus" size={14} />
                        Add link
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {selection && (
        <Dialog
          title={(removing ? "Remove " : current ? "Edit " : "Add ") + name}
          close={close}
        >
          <form
            className="social-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!pending) run(selection.platform, selection.action);
            }}
          >
            {removing ? (
              <p>
                Remove the saved link for {name}? To hide it without deleting
                the URL, choose Disable instead.
              </p>
            ) : (
              <>
                <label>
                  Profile URL
                  <input
                    autoFocus
                    type="url"
                    required
                    maxLength={2048}
                    placeholder="https://"
                    disabled={pending}
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setMessage("");
                    }}
                  />
                </label>
                <p className="cms-note">
                  {current && !current.enabled
                    ? "This profile will stay disabled after editing."
                    : "This link will be visible on the website."}
                </p>
              </>
            )}
            <FeedbackMessage feedback={feedback} />
            <div className="social-actions">
              <button
                type="button"
                className="outline-btn"
                disabled={pending}
                onClick={close}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="primary"
                disabled={
                  pending ||
                  (!removing && (!url.trim() || url.trim() === current?.url))
                }
              >
                {pending ? "Saving…" : removing ? "Remove link" : "Save link"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  );
}
