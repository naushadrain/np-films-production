"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Dropzone } from "./Dropzone";
import { useLibrary } from "./Library";
import { saveAsset, deleteAsset, getMediaUsage } from "@/app/(dashboard)/admin/content-actions";
import type { Asset } from "@/db/schema";
import type { MediaUsage } from "@/config/media-usage";
import { Dialog } from "./Operations";

export function Media({ previewUsage }: { previewUsage?: MediaUsage }) {
  const { assets, preview, resolve, upload, update, remove } = useLibrary();
  const [usage, setUsage] = useState<MediaUsage | null | undefined>(previewUsage);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (preview) return;
    let current = true;
    getMediaUsage().then(
      (result) => {
        if (current) setUsage(result);
      },
      () => {
        if (current) setUsage(null);
      },
    );
    return () => {
      current = false;
    };
  }, [preview]);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [query, search] = useState("");
  const [type, filter] = useState("");
  const [folder, setFolder] = useState("");
  const [active, select] = useState<Asset>();
  const { feedback, setMessage, setSuccess } = useFeedback();
  const used = active && usage?.[active.url];
  function open(asset: Asset, confirmDelete = false) {
    setMessage("");
    setError("");
    setDeleting(confirmDelete);
    select(asset);
  }
  async function confirmRemoval() {
    if (!active || !usage || used || saving) return;
    setSaving(true);
    try {
      if (!preview) {
        const result = await deleteAsset(active.url, active.revision);
        if (!result.ok) {
          setError(result.message);
          return;
        }
      }
      remove(active.url);
      select(undefined);
      setSuccess(preview ? "Preview file removed." : "Media deleted.");
      if (folder && !assets.some((a) => a.url !== active.url && a.folder === folder)) setFolder("");
    } catch {
      setError("Could not delete this file. Refresh and try again.");
    } finally {
      setSaving(false);
    }
  }
  async function importFiles(files: File[]) {
    setMessage("");
    const failed: string[] = [];
    for (const [i, file] of files.entries()) {
      setStatus("Uploading " + (i + 1) + " of " + files.length + " · " + file.name);
      try {
        await upload("library", file);
      } catch (e) {
        failed.push(file.name + " · " + (e instanceof Error ? e.message : "Upload failed."));
      }
    }
    setStatus("");
    search("");
    filter("");
    setFolder("");
    if (failed.length) setMessage(failed.join(" "));
    else setSuccess(files.length + (preview ? " added to preview." : " added to the media library."));
  }
  const shown = assets.filter(
    (a) =>
      (!folder || a.folder === folder) &&
      a.kind.startsWith(type) &&
      (a.title + " " + a.alt + " " + a.caption).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <h2>Media library</h2>
        <span className="tag">{assets.length} assets</span>
      </div>
      <Dropzone
        label="Add photos and films"
        format="media"
        multiple
        status={status}
        onFiles={importFiles}
      />
      <p className="cms-note">
        {preview
          ? "Preview files stay in this tab until reload."
          : "Files are accessible by public URL immediately. Only add media approved for public use."}
      </p>
      <FeedbackMessage feedback={feedback} />
      <div className="cms-tools">
        <input
          aria-label="Search media"
          placeholder="Search media…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select aria-label="Media type" value={type} onChange={(e) => filter(e.target.value)}>
          <option value="">All formats</option>
          <option value="image">Photos</option>
          <option value="video">Films</option>
        </select>
        <select aria-label="Media folder" value={folder} onChange={(e) => setFolder(e.target.value)}>
          <option value="">All folders</option>
          {[...new Set(assets.map((a) => a.folder))].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </div>
      <div className="asset-grid">
        {shown.map((a) => (
          <article key={a.url}>
            <button className="asset-open" onClick={() => open(a)}>
              {a.kind.startsWith("image") ? (
                <Image unoptimized src={resolve(a.url)} width={300} height={200} alt={a.alt} />
              ) : (
                <video muted preload="metadata" src={resolve(a.url)} />
              )}
              <b>{a.title}</b>
              <small>
                {a.folder} · {a.kind.split("/")[1]}
              </small>
            </button>
            {usage?.[a.url]?.pages.length ? (
              <small>
                On website ·{" "}
                {usage[a.url].pages.map((path) => (
                  <a key={path} href={path} target="_blank" rel="noopener noreferrer">
                    {path === "/" ? "Home page" : path} ↗
                  </a>
                ))}
              </small>
            ) : (
              <small>
                {usage === null
                  ? "Usage unavailable"
                  : !usage
                    ? "Checking usage…"
                    : usage[a.url]?.metadata.length
                      ? "SEO image"
                      : usage[a.url]
                        ? "Draft or hidden"
                        : "Unused"}
              </small>
            )}
            <div className="slide-actions">
              <button className="outline-btn" onClick={() => open(a)}>
                Edit
              </button>
              <button
                className="outline-btn danger"
                disabled={!usage || !!usage[a.url]}
                onClick={() => open(a, true)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
      {!shown.length && <p className="cms-empty">No media matches your filters.</p>}
      {active && (
        <Dialog
          title={deleting ? "Delete " + active.title + "?" : active.title}
          close={() => select(undefined)}
        >
          {active.kind.startsWith("image") ? (
            <Image
              className="media-preview"
              unoptimized
              src={resolve(active.url)}
              width={600}
              height={400}
              alt={active.alt}
            />
          ) : (
            <video className="media-preview" src={resolve(active.url)} controls />
          )}
          <p>
            {active.kind} · {Math.ceil(active.bytes / 1024) + " KB"}
          </p>
          <div className="asset-usage">
            <b>Where this file is used</b>
            {!usage ? (
              <p>{usage === null ? "Usage unavailable. Reload to check again." : "Checking usage…"}</p>
            ) : !used ? (
              <p>No saved website references.</p>
            ) : (
              <>
                {used.pages.map((path) => (
                  <a key={path} href={path} target="_blank" rel="noopener noreferrer">
                    {path === "/" ? "Home page" : path} ↗
                  </a>
                ))}
                {used.metadata.map((path) => (
                  <a key={path} href={path} target="_blank" rel="noopener noreferrer">
                    SEO image · {path} ↗
                  </a>
                ))}
                {used.drafts.map((section) => (
                  <span key={section}>Draft or hidden · {section === "/" ? "Home page" : section}</span>
                ))}
                <p>Remove these references before deleting this file.</p>
              </>
            )}
          </div>
          {error && (
            <p className="slide-status" role="alert">
              {error}
            </p>
          )}
          {deleting ? (
            <>
              <p>
                {preview
                  ? "Remove this preview file?"
                  : "Permanently delete this file from storage? Shared links may stop working."}
              </p>
              <div className="slide-actions">
                <button className="outline-btn" disabled={saving} onClick={() => select(undefined)}>
                  Cancel
                </button>
                <button
                  className="outline-btn danger"
                  disabled={saving || !!used || !usage}
                  onClick={confirmRemoval}
                >
                  {saving ? "Deleting…" : "Confirm delete"}
                </button>
              </div>
            </>
          ) : (
            <form
              className="editor"
              onSubmit={async (e) => {
                e.preventDefault();
                const original = assets.find((a) => a.url === active.url);
                if (!original || saving) return;
                const next: Asset = {
                  ...original,
                  title: active.title.trim(),
                  alt: active.alt.trim(),
                  caption: active.caption.trim(),
                  folder: active.folder.trim(),
                };
                setSaving(true);
                try {
                  if (!preview) {
                    const result = await saveAsset(next);
                    if (!result.ok) {
                      setError(result.message);
                      return;
                    }
                  }
                  update({ ...next, revision: next.revision + 1 });
                  setSuccess(preview ? "Preview details saved." : "Media details saved.");
                  select(undefined);
                } catch {
                  setError("Could not save media details.");
                } finally {
                  setSaving(false);
                }
              }}
            >
              {(["title", "alt", "caption", "folder"] as const).map((key) => (
                <label key={key}>
                  {
                    {
                      title: "File label",
                      alt: "Alternative text",
                      caption: "Caption",
                      folder: "Folder",
                    }[key]
                  }
                  <input
                    value={active[key]}
                    required={key === "folder" || key === "title"}
                    maxLength={{ title: 255, alt: 200, caption: 500, folder: 80 }[key]}
                    onChange={(e) => select({ ...active, [key]: e.target.value })}
                  />
                </label>
              ))}
              <button className="primary" disabled={saving}>
                Save details
              </button>
            </form>
          )}
        </Dialog>
      )}
    </section>
  );
}
