"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { homeInfo, pages } from "@/config/pages";
import {
  allowed,
  editable,
  groups,
  roles,
  type Draft,
} from "@/lib/admin-model";
import { changeDraft, logout } from "@/app/(dashboard)/admin/actions";
import { Analytics } from "./Analytics";
import { Bookings, Details, Dialog, Inquiries } from "./Operations";
import { ClientDesk, clientSections } from "./ClientDesk";
import type { RequestSummary } from "@/lib/client-requests";
import { Hero, Portfolio, Stats } from "./Overview";
import { Media } from "./Media";
import { JournalEditor } from "./JournalEditor";
import { TestimonialsEditor } from "./TestimonialsEditor";
import { defaultSettings, type SettingsSnapshot } from "@/config/website-settings";
import { WebsiteSettingsEditor } from "./WebsiteSettingsEditor";
import { SocialLinksEditor } from "./SocialLinksEditor";
import type { SocialProfiles } from "@/config/site";
import type { Story, Testimonial } from "@/db/schema";
import { HomeSlides } from "./HomeSlides";
import type { HomeSlide } from "@/db/schema";
import { AboutEditor } from "./AboutEditor";
import { PortfolioEditor } from "./PortfolioEditor";
import { sampleProjects, type PortfolioProject } from "@/config/portfolio";
import type { AboutContent } from "@/lib/about-page";
import { examples } from "./Sample";
import { Icon, sectionIcon } from "./Icons";
import "./workspace.css";

const actions = [
  ["Add portfolio project", "Portfolio"],
  ["Upload photographs", "Media Library"],
  ["Add cinematic film", "Cinematic Films"],
  ["Create photography package", "Packages"],
  ["Add testimonial", "Testimonials"],
  ["Create blog post", "Blog & Stories"],
  ["Manage bookings", "Bookings"],
  ["Update website content", "Home Page"],
];
const catalogPaths: Record<string, string[]> = {
  "Home Page": ["/"],
  "About Us": ["/about"],
  "Cinematic Films": ["/films/"],
  Services: ["/services/"],
  Experience: ["/experience", "/faq"],
  Packages: ["/packages"],
  "Blog & Stories": ["/journal/"],
  "Header & Navigation": ["/"],
  "Footer Management": ["/contact"],
  "Website Settings": ["/contact"],
};
type Props = {
  preview?: boolean;
  role: string;
  sections?: string[];
  email: string;
  initial?: Draft[];
  history?: string[];
  storage?: boolean;
  /** Present only in the live workspace; enables the database-backed hero slider editor. */
  slides?: HomeSlide[];
  stories?: Story[];
  testimonials?: Testimonial[] | null;
  socials?: SocialProfiles;
  settings?: SettingsSnapshot | null;
  requests?: RequestSummary[];
  /** Present only in the live workspace; enables the database-backed About Us editor. */
  about?: AboutContent;
  /** Live portfolio. The sample preview leaves this out and shows bundled samples. */
  projects?: PortfolioProject[];
};
type Editor = { section: string; title: string; body: string; id?: string };
const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
export function Workspace({
  preview = false,
  role,
  sections,
  email,
  initial = [],
  history = [],
  storage = false,
  slides,
  stories,
  testimonials,
  socials,
  settings,
  requests = [],
  about,
  projects,
}: Props) {
  const [journalCreate, setJournalCreate] = useState(0);
  const [testimonialCreate, setTestimonialCreate] = useState(0);
  const [section, setSection] = useState("Dashboard");
  const router = useRouter();
  const [retryingSettings, retrySettings] = useTransition();
  const [dark, setDark] = useState(false);
  const [compact, setCompact] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const [popup, setPopup] = useState("");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<Editor>();
  const [drafts, setDrafts] = useState(initial);
  const [logs, setLogs] = useState(history);
  const { feedback, setMessage: report, setSuccess } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [previewDraft, viewDraft] = useState<Draft>();
  const options = useMemo(() => {
    if (sections) return sections;
    const sampleRole = roles.find((name) => name === role);
    return preview && sampleRole
      ? groups
          .flatMap(([, ...items]) => items)
          .filter((name) => allowed(sampleRole, name))
      : [];
  }, [sections, preview, role]);
  const canSave = preview || storage;
  const quick = actions.filter(
    ([, s]) => options.includes(s) && (canSave || !editable.includes(s) || (s === "Blog & Stories" && stories) || (s === "Testimonials" && testimonials)),
  );
  useEffect(() => {
    const sync = () => {
      const key = location.hash.slice(1);
      setSection(options.find((s) => slug(s) === key) ?? "Dashboard");
      setMobile(false);
      setPopup("");
    };
    sync();
    window.addEventListener("hashchange", sync);
    const frame = requestAnimationFrame(() => {
      try {
        setDark(localStorage.getItem("np-theme") === "dark");
        if (preview) {
          const saved = sessionStorage.getItem("np-demo-drafts");
          if (saved) setDrafts(JSON.parse(saved));
        }
      } catch {}
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", sync);
    };
  }, [options, preview]);
  function navigate(s: string) {
    const hash = "#" + slug(s);
    if (location.hash !== hash) window.history.pushState(null, "", hash);
    setJournalCreate(0);
    setTestimonialCreate(0);
    setSection(s);
    setPopup("");
    setMobile(false);
    report("");
  }
  function openEditor(s: string, title = "", body = "", id?: string) {
    setPopup("");
    setEditor({ section: s, title, body, id });
  }
  function runAction(s: string) {
    navigate(s);
    if (s === "Blog & Stories" && stories) {
      setJournalCreate(n => n + 1);
    } else if (s === "Testimonials" && !preview) {
      setTestimonialCreate(n => n + 1);
    } else if (editable.includes(s)) openEditor(s);
  }
  async function save(value: Editor, remove = false, archived = false) {
    if (remove && !window.confirm("Delete this draft?")) return;
    if (busy) return;
    setBusy(true);
    try {
      const d: Draft = preview
        ? {
            ...value,
            archived,
            id: value.id ?? crypto.randomUUID(),
            date: new Date().toISOString(),
          }
        : await changeDraft(
            value.section,
            value.title,
            value.body,
            value.id,
            remove,
            archived,
          );
      const next = drafts.filter((row) => row.id !== d.id);
      if (!remove) next.unshift(d);
      if (preview)
        sessionStorage.setItem("np-demo-drafts", JSON.stringify(next));
      setDrafts(next);
      setLogs((l) => [
        [d.date, email, remove ? "Removed" : "Saved", d.title].join(" · "),
        ...l,
      ]);
      setEditor(undefined);
      setSuccess(remove ? "Draft deleted." : "Draft saved.");
    } catch {
      report(
        "Could not save this change. Check the session and storage configuration.",
      );
    } finally {
      setBusy(false);
    }
  }
  function actionButtons() {
    return (
      <div className="action-grid">
        {quick.map(([label, s]) => (
          <button key={label} onClick={() => runAction(s)}>
            <Icon name={sectionIcon(s)} />
            {label}
            <Icon name="arrow" size={14} />
          </button>
        ))}
      </div>
    );
  }
  function content() {
    if (section === "Dashboard")
      return (
        <>
          <Hero projects={projects ?? sampleProjects} />
          <div className="section-title">
            <h2>Studio snapshot</h2>
            <span>
              {preview ? "Sample activity · Dec 09, 2026" : "Current catalog"}
            </span>
          </div>
          <Stats
            projects={projects ?? sampleProjects}
            preview={preview}
            sections={options}
            requests={requests}
            navigate={navigate}
          />
          <div className="feature-grid">
            {options.includes("Analytics") && <Analytics preview={preview} />}
            <section className="cms-panel">
              <div className="panel-heading">
                <div>
                  <p className="cms-kicker">Workspace</p>
                  <h2>Quick actions</h2>
                </div>
                <Icon name="plus" />
              </div>
              {actionButtons()}
            </section>
          </div>
          {options.includes("Client Inquiries") && (preview ? <Inquiries preview /> : <ClientDesk section="Client Inquiries" requests={requests} compact />)}
          {options.includes("Bookings") && (preview ? <Bookings preview /> : <ClientDesk section="Bookings" requests={requests} compact />)}
          {options.includes("Portfolio") && <Portfolio projects={projects ?? sampleProjects} />}
        </>
      );
    if (section === "Analytics") return <Analytics preview={preview} />;
    const clientSection = clientSections.find(name => name === section);
    if (!preview && clientSection) return <ClientDesk key={section} section={clientSection} requests={requests} />;
    if (section === "Client Inquiries") return <Inquiries preview={preview} />;
    if (section === "Bookings") return <Bookings preview={preview} />;
    if (section === "Media Library") return <Media />;
    if (section === "Home Page" && slides) return <HomeSlides initial={slides} />;
    if (section === "Portfolio" && projects) return <PortfolioEditor initial={projects} />;
    if (section === "Blog & Stories" && stories) return <JournalEditor key={journalCreate} stories={stories} create={journalCreate > 0} legacy={drafts.filter(d => d.section === section)} />;
    if (section === "About Us" && about) return <AboutEditor initial={about} />;
    if (section === "Testimonials" && !preview) {
      if (testimonials) return <TestimonialsEditor key={testimonialCreate} items={testimonials} create={testimonialCreate > 0}
        legacy={drafts.filter(d => d.section === section)} />;
      return <section className="cms-panel"><h2>Testimonials could not load</h2>
        <button className="outline-btn" onClick={() => router.refresh()}>Retry</button>
      </section>;
    }
    if (section === "Website Settings") {
      if (preview || settings)
        return <WebsiteSettingsEditor initial={settings ?? { values: defaultSettings, revision: 0 }} preview={preview} />;
      return (
        <section className="cms-panel">
          <h2>Website settings could not load</h2>
          <p className="cms-note">Reload the saved settings to continue editing.</p>
          <button className="outline-btn" disabled={retryingSettings} onClick={() => retrySettings(() => router.refresh())}>
            {retryingSettings ? "Loading settings…" : "Retry"}
          </button>
        </section>
      );
    }
    if (section === "Social Media Links" && socials) return <SocialLinksEditor profiles={socials} />;
    if (section === "My Profile")
      return (
        <section className="cms-panel">
          <h2>Account details</h2>
          {!preview && (
            <Link href="/admin/account">
              Manage profile, devices and security ?
            </Link>
          )}
          <Details
            data={{
              Email: email,
              Role: role,
              Workspace: preview ? "Sample preview" : "Studio administration",
            }}
          />
        </section>
      );
    if (section === "Activity Logs")
      return (
        <section className="cms-panel">
          <h2>Draft activity</h2>
          {!preview && <Link href="/admin/users">View security events ?</Link>}
          {logs.length ? (
            logs.map((l, i) => (
              <p className="record" key={i}>
                {l}
              </p>
            ))
          ) : (
            <p className="cms-empty">Draft changes will appear here.</p>
          )}
        </section>
      );
    if (section === "Users & Roles" && !preview)
      return (
        <section className="cms-panel">
          <h2>Users and permissions</h2>
          <Link href="/admin/users">Manage users and access ?</Link>
        </section>
      );
    if (section === "Users & Roles")
      return (
        <section className="cms-panel">
          <h2>Workspace permissions</h2>
          {roles.map((r) => (
            <div key={r} className="record">
              <b>{r}</b>
              <p>
                {groups
                  .filter(([, ...items]) => items.some((s) => allowed(r, s)))
                  .map((g) => g[0])
                  .join(" · ")}
              </p>
            </div>
          ))}
          <p className="cms-note">
            Administrator accounts are provisioned through the server
            configuration.
          </p>
        </section>
      );
    if (section === "Clients" || section === "Contact Messages")
      return (
        <section className="cms-panel">
          <h2>
            {section === "Clients" ? "Client directory" : "Message inbox"}
          </h2>
          {preview ? (
            (section === "Clients"
              ? examples
              : examples.filter((i) => i.status === "New")
            ).map((i) => (
              <div className="record" key={i.email}>
                <b>{i.name}</b>
                <p>
                  {i.email} · {i.service}
                </p>
              </div>
            ))
          ) : (
            <p className="cms-empty">Inbox synchronization is pending.</p>
          )}
        </section>
      );
    const catalog = [homeInfo, ...pages].filter(
      (p) =>
        section === "SEO Management" ||
        catalogPaths[section]?.some((path) =>
          path.endsWith("/") && path !== "/"
            ? p.path.startsWith(path)
            : p.path === path,
        ),
    );
    const items = drafts.filter((d) => d.section === section);
    return (
      <>
        {(section === "Portfolio" || section === "Photography Gallery") && (
          <Portfolio
            projects={projects ?? sampleProjects}
            full
            edit={canSave ? (t, b) => openEditor(section, t, b) : undefined}
          />
        )}
        <section className="cms-panel">
          <div className="panel-heading">
            <div>
              <p className="cms-kicker">Editorial workspace</p>
              <h2>Content drafts</h2>
            </div>
            {(preview || storage) && (
              <button className="primary" onClick={() => openEditor(section)}>
                <Icon name="plus" />
                New draft
              </button>
            )}
          </div>
          <p className="cms-note">
            {preview
              ? "Preview drafts stay in this browser tab."
              : storage
                ? "Drafts are saved to studio storage."
                : "Persistent draft storage needs configuration."}{" "}
            Public-site publishing is pending integration.
          </p>
          {items.length ? (
            items.map((d) => (
              <div className="draft-row" key={d.id}>
                <div>
                  <b>{d.title}</b>
                  <small>
                    {d.archived ? "Archived" : "Draft"} · {d.date.slice(0, 10)}
                  </small>
                </div>
                <button onClick={() => viewDraft(d)}>Preview</button>
                {!d.archived && (
                  <button
                    onClick={() => openEditor(section, d.title, d.body, d.id)}
                  >
                    Edit
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => save(d, false, !d.archived)}
                >
                  {d.archived ? "Restore draft" : "Archive"}
                </button>
                <button disabled={busy} onClick={() => save(d, true)}>
                  Delete
                </button>
              </div>
            ))
          ) : (
            <p className="cms-empty">No drafts for this section yet.</p>
          )}
        </section>
        {catalog.length > 0 && (
          <section className="cms-panel">
            <h2>Website content</h2>
            {catalog.map((p) => (
              <div className="record" key={p.path}>
                <Link href={p.path}>
                  <b>{p.title} ↗</b>
                </Link>
                <p>{p.description}</p>
                {(preview || storage) && (
                  <button
                    className="text-btn"
                    onClick={() => openEditor(section, p.title, p.description)}
                  >
                    Create editing draft
                  </button>
                )}
              </div>
            ))}
          </section>
        )}
      </>
    );
  }
  return (
    <div
      className={
        "cms" +
        (dark ? " night" : "") +
        (compact ? " compact" : "") +
        (mobile ? " mobile-open" : "")
      }
    >
      {mobile && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className="cms-rail" aria-label="Studio navigation">
        <div className="rail-brand">
          <div>
            NP Films<small>Studio management</small>
          </div>
          <button
            aria-label="Close navigation"
            className="mobile-close"
            onClick={() => setMobile(false)}
          >
            <Icon name="close" />
          </button>
        </div>
        <nav>
          {groups.map(([group, ...items]) => {
            const available = items.filter((s) => options.includes(s));
            if (!available.length) return null;
            return (
              <div className="nav-group" key={group}>
                <button
                  className="group-toggle"
                  aria-expanded={compact || !closed.includes(group)}
                  onClick={() =>
                    setClosed((c) =>
                      c.includes(group)
                        ? c.filter((n) => n !== group)
                        : [...c, group],
                    )
                  }
                >
                  {group}
                  <Icon name="down" size={11} />
                </button>
                {(compact || !closed.includes(group)) &&
                  available.map((s) => (
                    <a
                      href={"#" + slug(s)}
                      key={s}
                      title={s}
                      aria-label={s}
                      aria-current={s === section ? "page" : undefined}
                      onClick={() => navigate(s)}
                    >
                      <Icon name={sectionIcon(s)} size={16} />
                      <span>{s}</span>
                    </a>
                  ))}
              </div>
            );
          })}
        </nav>
        <div className="rail-bottom">
          {preview ? (
            <Link href="/admin/login" title="Exit preview">
              <Icon name="logout" />
              <span>Exit preview</span>
            </Link>
          ) : (
            <form action={logout}>
              <button title="Logout">
                <Icon name="logout" />
                <span>Logout</span>
              </button>
            </form>
          )}
        </div>
      </aside>
      <div className="cms-main">
        <header className="cms-top">
          <button
            className="icon-btn desktop-menu"
            title="Toggle sidebar"
            aria-label="Toggle sidebar"
            onClick={() => setCompact(!compact)}
          >
            <Icon name="menu" />
          </button>
          <button
            className="icon-btn mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Icon name="menu" />
          </button>
          <nav className="crumb" aria-label="Breadcrumb">
            <a href="#dashboard" onClick={() => navigate("Dashboard")}>
              Studio
            </a>
            <span>/</span>
            <b>{section}</b>
          </nav>
          <div className="top-actions">
            <button
              className="icon-btn"
              aria-label="Search workspace"
              title="Search workspace"
              onClick={() => {
                setQuery("");
                setPopup("Search workspace");
              }}
            >
              <Icon name="search" />
            </button>
            <button
              className="primary create"
              aria-label="Quick create"
              onClick={() => setPopup("Quick create")}
            >
              <Icon name="plus" size={16} />
              <span>Create</span>
            </button>
            <Link className="website" href="/" target="_blank">
              View website <Icon name="link" size={13} />
            </Link>
            <button
              className="icon-btn"
              aria-label="Notifications"
              title="Notifications"
              onClick={() => setPopup("Notifications")}
            >
              <Icon name="bell" />
            </button>
            <button
              className="icon-btn"
              aria-label="Toggle dark mode"
              aria-pressed={dark}
              title="Toggle dark mode"
              onClick={() => {
                setDark(!dark);
                try {
                  localStorage.setItem("np-theme", dark ? "light" : "dark");
                } catch {}
              }}
            >
              <Icon name="moon" />
            </button>
            <button
              className="avatar"
              aria-label="Administrator menu"
              onClick={() =>
                setPopup((p) => (p === "Account" ? "" : "Account"))
              }
            >
              {email.slice(0, 2).toUpperCase()}
            </button>
          </div>
          {popup === "Account" && (
            <div className="account-pop">
              <b>{role}</b>
              <small>{email}</small>
              <button onClick={() => navigate("My Profile")}>My profile</button>
              {preview ? (
                <Link href="/admin/login">Exit preview</Link>
              ) : (
                <form action={logout}>
                  <button>Logout</button>
                </form>
              )}
            </div>
          )}
        </header>
        <div className="cms-body">
          {section !== "Dashboard" && (
            <div className="module-title">
              <p className="cms-kicker">
                {groups.find(([, ...items]) => items.includes(section))?.[0]}
                {preview ? " · Sample workspace" : ""}
              </p>
              <h1>{section}</h1>
            </div>
          )}
          <FeedbackMessage feedback={feedback} className="notice" onDismiss={() => report("")} />
          {content()}
        </div>
      </div>
      {popup && popup !== "Account" && (
        <Dialog title={popup} close={() => setPopup("")}>
          {popup === "Quick create" ? (
            actionButtons()
          ) : popup === "Notifications" ? (
            <p className="cms-empty">
              {logs[0] ?? "You have no new workspace notifications."}
            </p>
          ) : (
            <>
              <input
                autoFocus
                aria-label="Search all workspace sections and drafts"
                className="search-field"
                value={query}
                placeholder="Search sections and drafts…"
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="results">
                {options
                  .filter((s) => s.toLowerCase().includes(query.toLowerCase()))
                  .map((s) => (
                    <button key={s} onClick={() => navigate(s)}>
                      <Icon name={sectionIcon(s)} />
                      {s}
                    </button>
                  ))}
                {drafts
                  .filter((d) =>
                    d.title.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((d) => (
                    <button
                      key={d.id}
                      onClick={() => {
                        navigate(d.section);
                        viewDraft(d);
                      }}
                    >
                      {d.title} · Draft
                    </button>
                  ))}
                {![...options, ...drafts.map((d) => d.title)].some((s) =>
                  s.toLowerCase().includes(query.toLowerCase()),
                ) && <p>No matching results.</p>}
              </div>
            </>
          )}
        </Dialog>
      )}
      {editor && (
        <Dialog
          title={editor.id ? "Edit draft" : "New draft"}
          close={() => {
            if (!busy) setEditor(undefined);
          }}
        >
          <p className="cms-note">
            {editor.section} · {preview ? "Browser preview" : "Studio draft"}
          </p>
          <form
            className="editor"
            onSubmit={(e) => {
              e.preventDefault();
              if (editor.title.trim()) save(editor);
            }}
          >
            <label>
              Title
              <input
                required
                maxLength={140}
                value={editor.title}
                onChange={(e) =>
                  setEditor({ ...editor, title: e.target.value })
                }
              />
            </label>
            <label>
              Content
              <textarea
                rows={6}
                maxLength={8000}
                value={editor.body}
                onChange={(e) => setEditor({ ...editor, body: e.target.value })}
              />
            </label>
            <FeedbackMessage feedback={feedback} />
            <button
              className="primary"
              disabled={busy || !editor.title.trim() || (!preview && !storage)}
            >
              {busy ? "Saving…" : "Save draft"}
            </button>
          </form>
        </Dialog>
      )}
      {previewDraft && (
        <Dialog title={previewDraft.title} close={() => viewDraft(undefined)}>
          <p className="draft-body">
            {previewDraft.body || "No body content yet."}
          </p>
        </Dialog>
      )}
    </div>
  );
}
