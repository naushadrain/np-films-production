"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";
/** Studio editor for portfolio projects: photos, category, description, order and visibility. */
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import {
  deleteProject as removeLive,
  reorderProjects as orderLive,
  saveProject as saveLive,
  type ProjectInput,
} from "@/app/(dashboard)/admin/portfolio-actions";
import { categories } from "@/config/editorial";
import type { PortfolioProject } from "@/config/portfolio";
import { Icon } from "./Icons";
import { Dropzone } from "./Dropzone";
import {AssetPicker,useLibrary} from "./Library";

const RichText = dynamic(() => import("./RichText"), {
  ssr: false,
  loading: () => <p className="cms-note">Loading text editor…</p>,
});
const name = (category: string) => category[0].toUpperCase() + category.slice(1);
const toInput = (p: PortfolioProject): ProjectInput => ({
  id: p.id,
  title: p.title,
  category: p.category,
  summary: p.summary,
  description: p.description,
  images: p.images,
  published: p.published,
});

export function PortfolioEditor({ initial,create,onPreview }: { initial: PortfolioProject[];create:boolean;onPreview?:(items:PortfolioProject[])=>void }) {
  const {upload,resolve}=useLibrary();
  const [projects, setProjects] = useState(initial);
  const [filter, setFilter] = useState("");
  const [draft, setDraft] = useState<ProjectInput|undefined>(create?{title:"",category:categories[0],summary:"",description:"",images:[],published:false}:undefined);
  const { feedback, setMessage, setSuccess } = useFeedback();
  const [progress, setProgress] = useState("");
  const [pending, start] = useTransition();
  const busy = pending || Boolean(progress);
  const visible = projects.filter((p) => !filter || p.category === filter);

  function open(next?: ProjectInput) {
    setMessage("");
    setDraft(next);
    window.scrollTo({ top: 0 });
  }

  async function saveProject(value:ProjectInput):ReturnType<typeof saveLive>{
    if(!onPreview)return saveLive(value);
    const id=value.id??crypto.randomUUID();
    const row={...value,id,position:projects.length,slug:projects.find(p=>p.id===id)?.slug??id};
    return {ok:true,projects:value.id?projects.map(p=>p.id===id?row:p):[...projects,row]};
  }
  async function deleteProject(id:string):ReturnType<typeof saveLive>{
    return onPreview?{ok:true,projects:projects.filter(p=>p.id!==id)}:removeLive(id);
  }
  async function reorderProjects(ids:string[]):ReturnType<typeof saveLive>{
    return onPreview?{ok:true,projects:ids.map(id=>projects.find(p=>p.id===id)!)}:orderLive(ids);
  }
  function run(action: () => ReturnType<typeof saveProject>, success: string, after?: () => void) {
    setMessage("");
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) return setMessage(result.error);
        onPreview?.(result.projects);setProjects(result.projects);
        after?.();
        setSuccess(success);
      } catch {
        setMessage("That change could not be saved. Sign in again and retry.");
      }
    });
  }

  async function addPhotos(files: File[]) {
    setMessage("");
    const failed: string[] = [];
    for (const [i, file] of files.entries()) {
      setProgress(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const url = await upload("portfolio", file);
        setDraft((d) => d && { ...d, images: [...d.images, { url, alt: "" }] });
      } catch (error) {
        failed.push(`${file.name}: ${error instanceof Error ? error.message : "Upload failed."}`);
      }
    }
    setProgress("");
    if (failed.length) setMessage(failed.join(" "));
  }

  /** Swap with the neighbour currently shown, so ordering also works inside one category. */
  function move(index: number, by: -1 | 1) {
    const ids = projects.map((p) => p.id);
    const a = ids.indexOf(visible[index].id);
    const b = ids.indexOf(visible[index + by].id);
    [ids[a], ids[b]] = [ids[b], ids[a]];
    run(() => reorderProjects(ids), "Order saved.");
  }

  function movePhoto(from: number, to: number) {
    setDraft((d) => {
      if (!d) return d;
      const images = [...d.images];
      images.splice(to, 0, ...images.splice(from, 1));
      return { ...d, images };
    });
  }

  if (draft)
    return (
      <section className="cms-panel">
        <div className="panel-heading">
          <div>
            <p className="cms-kicker">Portfolio</p>
            <h2>{draft.id ? "Edit project" : "New project"}</h2>
          </div>
          <button className="outline-btn" disabled={busy} onClick={() => open()}>
            ← All projects
          </button>
        </div>
        <form
          className="about-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveProject(draft), draft.id ? "Project updated." : "Project added.", () => open());
          }}
        >
          <div className="slide-fields project-fields">
            <label>
              Project title
              <input required maxLength={100} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <label>
              Category
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                {categories.map((c) => (
                  <option key={c} value={c}>{name(c)}</option>
                ))}
              </select>
            </label>
            <label className="wide">
              Short summary
              <textarea rows={2} maxLength={300} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
              <small>One or two sentences under the title. Also used in search results.</small>
            </label>
          </div>
          <div className="project-description">
            <span className="upload-label">Description</span>
            <RichText
              label="Description"
              value={draft.description}
              onChange={(description) => setDraft((d) => d && { ...d, description })}
            />
          </div>
          <div>
            <div className="photo-heading">
              <span className="upload-label">Photos ({draft.images.length})</span>
            </div>
            <Dropzone label="Add project photos" multiple status={progress} disabled={busy} limit={60-draft.images.length} onFiles={addPhotos} />
            <AssetPicker disabled={busy||draft.images.length>=60} onPick={asset=>{
              if(draft.images.some(i=>i.url===asset.url))return setMessage("This photo is already included.");
              setDraft({...draft,images:[...draft.images,{url:asset.url,alt:asset.alt}]});
            }}/>
            <small>The first photo is the cover.</small>
            {draft.images.length > 0 && (
              <ol className="photo-list">
                {draft.images.map((image, i) => (
                  <li key={image.url}>
                    <div className="slide-thumb">
                      <Image src={resolve(image.url)} alt="" fill sizes="240px" />
                      {i === 0 && <span className="photo-cover">Cover</span>}
                    </div>
                    <input
                      aria-label={`Description of photo ${i + 1}`}
                      placeholder="Describe this photo"
                      maxLength={200}
                      value={image.alt}
                      onChange={(e) => {
                        const alt = e.target.value;
                        setDraft((d) => d && { ...d, images: d.images.map((img, n) => (n === i ? { ...img, alt } : img)) });
                      }}
                    />
                    <div className="slide-actions">
                      <button type="button" className="icon-btn" aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => movePhoto(i, i - 1)}>←</button>
                      <button type="button" className="icon-btn" aria-label={`Move photo ${i + 1} later`} disabled={i === draft.images.length - 1} onClick={() => movePhoto(i, i + 1)}>→</button>
                      {i > 0 && <button type="button" className="text-btn" onClick={() => movePhoto(i, 0)}>Make cover</button>}
                      <button
                        type="button"
                        className="text-btn"
                        aria-label={`Remove photo ${i + 1}`}
                        onClick={() => setDraft((d) => d && { ...d, images: d.images.filter((_, n) => n !== i) })}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="slide-fields">
            <label className="slide-check">
              <input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />
              Show on the website
            </label>
          </div>
          <div className="about-save">
            <button className="primary" disabled={busy || !draft.images.length}>
              {pending ? "Saving…" : "Save project"}
            </button>
            <button type="button" className="outline-btn" disabled={busy} onClick={() => open()}>
              Cancel
            </button>
            <span className="slide-status" role="status">
              {feedback.message || (draft.images.length ? "" : "Upload at least one photo to save.")}
            </span>
          </div>
        </form>
      </section>
    );

  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <div>
          <p className="cms-kicker">Content management</p>
          <h2>Portfolio projects</h2>
        </div>
        <button
          className="primary"
          disabled={busy}
          onClick={() =>
            open({ title: "", category: filter || categories[0], summary: "", description: "", images: [], published: true })
          }
        >
          <Icon name="plus" />
          Add project
        </button>
      </div>
      <p className="cms-note">
        Published projects appear on the portfolio in this order, and the first four on the homepage.{!onPreview&&" Changes go live as soon as you save."}
      </p>
      <div className="category-tabs" role="group" aria-label="Filter by category">
        {["", ...categories].map((c) => (
          <button key={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>
            {c ? name(c) : "All"} <span>{projects.filter((p) => !c || p.category === c).length}</span>
          </button>
        ))}
      </div>
      <FeedbackMessage feedback={feedback} className="slide-status" />
      {visible.length ? (
        <ol className="slide-list">
          {visible.map((p, i) => (
            <li key={p.id} className="slide-row" data-hidden={!p.published}>
              <div className="slide-thumb">
                {p.images[0] && <Image src={resolve(p.images[0].url)} alt="" fill sizes="120px" />}
              </div>
              <div className="slide-copy">
                <b>{p.title}</b>
                <span>{p.summary}</span>
                <small>
                  {name(p.category)} · {p.images.length} {p.images.length === 1 ? "photo" : "photos"} ·{" "}
                  {p.published ? "Published" : "Hidden"}
                </small>
              </div>
              <div className="slide-actions">
                <button className="icon-btn" aria-label={`Move ${p.title} up`} disabled={busy || i === 0} onClick={() => move(i, -1)}>↑</button>
                <button className="icon-btn" aria-label={`Move ${p.title} down`} disabled={busy || i === visible.length - 1} onClick={() => move(i, 1)}>↓</button>
                {p.published && !onPreview && <Link className="outline-btn" href={"/portfolio/" + p.slug} target="_blank">View ↗</Link>}
                <button
                  className="outline-btn"
                  disabled={busy}
                  onClick={() =>
                    run(
                      () => saveProject({ ...toInput(p), published: !p.published }),
                      p.published ? "Project hidden." : "Project published.",
                    )
                  }
                >
                  {p.published ? "Hide" : "Publish"}
                </button>
                <button className="outline-btn" disabled={busy} onClick={() => open(toInput(p))}>Edit</button>
                <button
                  className="outline-btn danger"
                  disabled={busy}
                  onClick={() =>
                    confirm(`Delete "${p.title}" and its uploaded photos?`) &&
                    run(() => deleteProject(p.id), "Project deleted.")
                  }
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="cms-empty">No projects here yet. Use “Add project” to upload the first one.</p>
      )}
    </section>
  );
}
