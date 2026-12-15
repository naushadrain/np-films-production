"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { studies, films } from "@/config/editorial";
import { Dialog } from "./Operations";
type Asset = {
  url: string;
  title: string;
  kind: string;
  folder: string;
  bytes?: number;
  alt: string;
  caption: string;
  used: boolean;
};
const catalog: Asset[] = [
  ...Array.from(new Set(studies.flatMap((s) => s.frames))).map((frame) => ({
    url: "/home/" + frame + ".jpg",
    title: frame + ".jpg",
    kind: "image/jpeg",
    folder: "Photography",
    alt: frame,
    caption: "",
    used: true,
  })),
  ...films.map((f) => ({
    url: "/home/" + f.file + ".mp4",
    title: f.title,
    kind: "video/mp4",
    folder: "Films",
    alt: f.title,
    caption: f.story,
    used: true,
  })),
];
export function Media() {
  const [assets, setAssets] = useState(catalog);
  const [query, search] = useState("");
  const [type, filter] = useState("");
  const [folder, setFolder] = useState("");
  const [active, select] = useState<Asset>();
  const { feedback, setMessage, setSuccess } = useFeedback();
  const urls = useRef<string[]>([]);
  useEffect(() => {
    const items = urls.current;
    return () => items.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  function importFiles(list: FileList | null) {
    if (!list) return;
    const files = [...list].filter(
      (f) =>
        [
          "image/jpeg",
          "image/png",
          "image/webp",
          "video/mp4",
          "video/webm",
        ].includes(f.type) && f.size <= 50 * 1024 * 1024,
    );
    setAssets((current) => [
      ...files.map((f) => {
        const url = URL.createObjectURL(f);
        urls.current.push(url);
        return {
          url,
          title: f.name,
          kind: f.type,
          folder: "Imports",
          alt: "",
          caption: "",
          bytes: f.size,
          used: false,
        };
      }),
      ...current,
    ]);
    const reportImport = files.length ? setSuccess : setMessage;
    reportImport(
      files.length +
        " added to this view. " +
        (files.length < list.length
          ? "Unsupported or oversized files were skipped."
          : ""),
    );
  }
  const shown = assets.filter(
    (a) =>
      (!folder || a.folder === folder) &&
      a.kind.startsWith(type) &&
      (a.title + " " + a.alt + " " + a.caption)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <h2>Media library</h2>
        <span className="tag">{assets.length} assets</span>
      </div>
      <label
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          importFiles(e.dataTransfer.files);
        }}
      >
        <b>Drop photos and films here</b>
        <small>
          Local preview · JPG, PNG, WebP, MP4 or WebM · 50 MB per file
        </small>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          multiple
          onChange={(e) => importFiles(e.target.files)}
        />
      </label>
      <FeedbackMessage feedback={feedback} />
      <div className="cms-tools">
        <input
          aria-label="Search media"
          placeholder="Search media…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Media type"
          value={type}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All formats</option>
          <option value="image">Photos</option>
          <option value="video">Films</option>
        </select>
        <select
          aria-label="Media folder"
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
        >
          <option value="">All folders</option>
          {[...new Set(assets.map((a) => a.folder))].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </div>
      <div className="asset-grid">
        {shown.map((a) => (
          <button key={a.url} onClick={() => select(a)}>
            {a.kind.startsWith("image") ? (
              <Image
                unoptimized={!a.used}
                src={a.url}
                width={300}
                height={200}
                alt={a.alt}
              />
            ) : (
              <video muted preload="metadata" src={a.url} />
            )}
            <b>{a.title}</b>
            <small>
              {a.folder} · {a.kind.split("/")[1]}
            </small>
          </button>
        ))}
      </div>
      {!shown.length && (
        <p className="cms-empty">No media matches your filters.</p>
      )}
      {active && (
        <Dialog title={active.title} close={() => select(undefined)}>
          {active.kind.startsWith("image") ? (
            <Image
              className="media-preview"
              unoptimized={!active.used}
              src={active.url}
              width={600}
              height={400}
              alt={active.alt}
            />
          ) : (
            <video className="media-preview" src={active.url} controls />
          )}
          <p>
            {active.kind} ·{" "}
            {active.bytes === undefined
              ? "Website asset"
              : Math.ceil(active.bytes / 1024) + " KB"}
          </p>
          <form
            className="editor"
            onSubmit={(e) => {
              e.preventDefault();
              setAssets((a) =>
                a.map((v) => (v.url === active.url ? active : v)),
              );
              select(undefined);
              setSuccess("Media details saved in this view.");
            }}
          >
            {(["alt", "caption", "folder"] as const).map((key) => (
              <label key={key}>
                {
                  {
                    alt: "Alternative text",
                    caption: "Caption",
                    folder: "Folder",
                  }[key]
                }
                <input
                  value={active[key]}
                  required={key === "folder"}
                  onChange={(e) => select({ ...active, [key]: e.target.value })}
                />
              </label>
            ))}
            <button className="primary">Save preview details</button>
          </form>
          {active.used ? (
            <p className="cms-note">
              Used by the public website. This asset is protected from deletion.
            </p>
          ) : (
            <button
              onClick={() => {
                if (
                  window.confirm("Remove this imported file from the view?")
                ) {
                  setAssets((a) => a.filter((v) => v.url !== active.url));
                  select(undefined);
                }
              }}
            >
              Remove import
            </button>
          )}
        </Dialog>
      )}
    </section>
  );
}
