"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  allowed,
  groups,
  roles,
  type Draft,
} from "@/lib/admin-model";
import { logout } from "@/app/(dashboard)/admin/actions";
import { Analytics } from "./Analytics";
import { Bookings, Details, Dialog, Inquiries } from "./Operations";
import { ClientDesk, clientSections } from "./ClientDesk";
import type { RequestSummary } from "@/lib/client-requests";
import { Hero, Portfolio, Stats } from "./Overview";
import {ContentEditor} from "./ContentEditor";
import {Library} from "./Library";
import {defaultEntries} from "@/config/content-defaults";
import {kinds,sections as contentSections,listed,type Entry} from "@/config/content";
import type {Asset} from "@/db/schema";
import { Media } from "./Media";
import { mediaUsage } from "@/config/media-usage";
import { JournalEditor } from "./JournalEditor";
import { TestimonialsEditor } from "./TestimonialsEditor";
import { testimonialInput } from "@/config/testimonials";
import { defaultSettings, type SettingsSnapshot } from "@/config/website-settings";
import { WebsiteSettingsEditor } from "./WebsiteSettingsEditor";
import { SocialLinksEditor } from "./SocialLinksEditor";
import type { StudioProfiles } from "@/config/site";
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
import { InvoiceSkeleton } from "./invoices/InvoiceSkeleton";
import DashboardLoading from "@/app/(dashboard)/admin/dashboard/loading";
const InvoiceManager = dynamic(() => import("./invoices/Manager"), {
  loading: InvoiceSkeleton,
});

const actions = [
  ["Add portfolio project", "Portfolio"],
  ["Upload photographs", "Media Library"],
  ["Create photo gallery","Photography Gallery"],
  ["Add cinematic film", "Cinematic Films"],
  ["Create photography package", "Packages"],
  ["Add testimonial", "Testimonials"],
  ["Create blog post", "Blog & Stories"],
  ["Manage bookings", "Bookings"],
  ["Update website content", "Home Page"],
];
type Props = {
  preview?: boolean;
  role: string;
  sections?: string[];
  directory?: React.ReactNode;
  securityEvents?: React.ReactNode;
  email: string;
  initial?: Draft[];
  history?: string[];
  /** Present only in the live workspace; enables the database-backed hero slider editor. */
  slides?: HomeSlide[];
  stories?: Story[];
  entries?:Entry[]|null;
  media?:Asset[]|null;
  testimonials?: Testimonial[] | null;
  socials?: StudioProfiles;
  settings?: SettingsSnapshot | null;
  requests?: RequestSummary[];
  /** Present only in the live workspace; enables the database-backed About Us editor. */
  about?: AboutContent;
  /** Live portfolio. The sample preview leaves this out and shows bundled samples. */
  projects?: PortfolioProject[];
};
const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
export function Workspace({
  preview = false,
  role,
  sections,
  directory,
  securityEvents,
  email,
  initial = [],
  history = [],
  slides:liveSlides,
  stories:liveStories,
  entries,media,
  testimonials,
  socials:liveSocials,
  settings,
  requests = [],
  about:liveAbout,
  projects:liveProjects,
}: Props) {
  const [demoProjects,setDemoProjects]=useState(sampleProjects);
  const [demoSlides,setDemoSlides]=useState<HomeSlide[]>([]);
  const [demoAbout,setDemoAbout]=useState(liveAbout);
  const [demoStories,setDemoStories]=useState<Story[]>([]);
  const [demoSocials,setDemoSocials]=useState<StudioProfiles>({});
  const slides=preview?demoSlides:liveSlides;
  const stories=preview?demoStories:liveStories;
  const projects=preview?demoProjects:liveProjects;
  const about=preview?demoAbout:liveAbout;
  const socials=preview?demoSocials:liveSocials;
  const [demoEntries,setDemoEntries]=useState(defaultEntries);
  const catalogEntries=preview?demoEntries:entries;
  const [quickCreate,setQuickCreate]=useState("");
  const [journalCreate, setJournalCreate] = useState(0);
  const [testimonialCreate, setTestimonialCreate] = useState(0);
  const [demoQuotes, setDemoQuotes] = useState<Testimonial[]>([]);
  const [section, setSection] = useState("");
  const [slidePage, setSlidePage] = useState("");
  function openSlidePage(page: string) {
    if (page) window.history.pushState(null, "", "#home-page/" + page);
    else window.history.replaceState(null, "", "#home-page");
    setSlidePage(page);
    window.scrollTo({ top: 0 });
  }
  function canLeaveInvoices() {
    return window.dispatchEvent(new Event("studio:leave-section", { cancelable: true }));
  }
  const router = useRouter();
  const [retryingSettings, retrySettings] = useTransition();
  const [dark, setDark] = useState(false);
  const [compact, setCompact] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const [popup, setPopup] = useState("");
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState(initial);
  const logs=history;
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
  const quick=actions.filter(([,s])=>options.includes(s)&&(s!=="Testimonials"||preview||testimonials));
  useEffect(() => {
    const sync = () => {
      const key = location.hash.slice(1);
      if (key !== "invoices" && !canLeaveInvoices()) {
        window.history.replaceState(null, "", "#invoices");
        return;
      }
      setQuickCreate("");setJournalCreate(0);setTestimonialCreate(0);
      const page = key.match(/^home-page\/(new|edit\/[^/]+)$/)?.[1] ?? "";
      setSlidePage(page);
      setSection(options.find((s) => slug(s) === (page ? "home-page" : key)) ?? "Dashboard");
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
          const quotes = sessionStorage.getItem("np-demo-testimonials");
          if (quotes) setDemoQuotes(testimonialInput.array().parse(JSON.parse(quotes)));
        }
      } catch {}
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", sync);
    };
  }, [options, preview]);
  function navigate(s: string) {
    if (s !== "Invoices" && !canLeaveInvoices()) return false;
    const hash = "#" + slug(s);
    if (location.hash !== hash) window.history.pushState(null, "", hash);
    setSlidePage("");
    setQuickCreate("");
    setJournalCreate(0);
    setTestimonialCreate(0);
    setSection(s);window.scrollTo({top:0});
    setPopup("");
    setMobile(false);
    return true;
  }
  function runAction(s:string){
    if (!navigate(s)) return;
    if(s==="Blog & Stories")setJournalCreate(n=>n+1);
    else if(s==="Testimonials")setTestimonialCreate(n=>n+1);
    else if(s!=="Home Page")setQuickCreate(s);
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
  function analytics(){
    if(preview)return <Analytics/>;
    const rows=catalogEntries??[];
    const totals:[string,number][]=[
      ["Portfolio projects",projects?.filter(p=>p.published).length??0],
      ["Journal stories",stories?.filter(s=>s.published).length??0],
      ["Testimonials",testimonials?.filter(t=>t.published).length??0],
      ...kinds.filter(k=>options.includes(contentSections[k])&&k!=="faq").map((k):[string,number]=>[contentSections[k],listed(rows,k).length]),
    ];
    return <section className="cms-panel analytics">
      <div className="panel-heading"><h2>Published content</h2><span className="tag">Live</span></div>
      {!catalogEntries?<p className="cms-empty">Catalog data is unavailable.</p>:<div className="bars">{totals.map(([label,n])=><div key={label}><span>{label}</span><meter min={0} max={Math.max(1,...totals.map(([,count])=>count))} value={n}/><b>{n}</b></div>)}</div>}
      {requests.length>0&&<p className="cms-note">{requests.length} requests · {requests.filter(r=>r.status==="Pending").length} pending bookings · {requests.filter(r=>r.status==="New").length} unread messages</p>}
    </section>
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
          <Stats galleries={listed(catalogEntries??[],"gallery").length} films={listed(catalogEntries??[],"film").length}
            projects={projects ?? sampleProjects}
            preview={preview}
            sections={options}
            requests={requests}
            navigate={navigate}
          />
          <div className="feature-grid">
            {options.includes("Analytics") && analytics()}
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
    if (section === "Analytics") return analytics();
    if (!preview && section === "Invoices" && options.includes(section))
      return <InvoiceManager />;
    const clientSection = clientSections.find(name => name === section);
    if (!preview && clientSection) return <ClientDesk key={section} section={clientSection} requests={requests} />;
    if (section === "Client Inquiries") return <Inquiries preview={preview} />;
    if (section === "Bookings") return <Bookings preview={preview} />;
    if(kinds.some(k=>contentSections[k]===section)||section==="Media Library"){
      if(section==="Media Library"?(preview||media):catalogEntries){
        if(section==="Media Library")return <Media previewUsage={preview ? mediaUsage(demoEntries,demoSlides,demoProjects,demoAbout) : undefined}/>;
        return <ContentEditor key={section+quickCreate} section={section} entries={catalogEntries!} create={!!quickCreate}
          legacy={drafts.filter(d=>d.section===section)} onPreview={setDemoEntries}
          extraPaths={[...(projects??[]).filter(p=>p.published).map(p=>"/portfolio/"+p.slug),...(stories??[]).filter(s=>s.published).map(s=>"/journal/"+s.slug)]}/>;
      }
      return <section className="cms-panel"><h2>Could not load {section}</h2><p className="cms-note">Check database connectivity and apply the studio content migration.</p><button className="outline-btn" onClick={()=>router.refresh()}>Retry</button></section>;
    }
    if (section === "Home Page" && slides) return (
      <HomeSlides initial={slides} page={slidePage} onNavigate={openSlidePage}
        onPreview={preview ? setDemoSlides : undefined} />
    );
    if (section === "Portfolio" && projects) return <PortfolioEditor key={quickCreate} create={!!quickCreate} initial={projects} onPreview={preview?setDemoProjects:undefined} />;
    if (section === "Blog & Stories" && stories) return <JournalEditor onPreview={preview?setDemoStories:undefined} services={listed(catalogEntries??[],"service")} key={journalCreate} stories={stories} create={journalCreate > 0} legacy={drafts.filter(d => d.section === section)} />;
    if (section === "About Us" && about) return <AboutEditor initial={about} onPreview={preview?setDemoAbout:undefined} />;
    if (section === "Testimonials") {
      const items = preview ? demoQuotes : testimonials;
      if (items) return <TestimonialsEditor key={testimonialCreate} items={items} create={testimonialCreate > 0}
        onPreviewChange={preview ? next => {
          setDemoQuotes(next);
          try { sessionStorage.setItem("np-demo-testimonials", JSON.stringify(next)); } catch {}
        } : undefined}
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
    if (section === "Social Media Links" && socials) return <SocialLinksEditor profiles={socials} onPreview={preview?setDemoSocials:undefined} />;
    if (section === "My Profile")
      return (
        <section className="cms-panel">
          <h2>Account details</h2>
          {!preview && (
            <Link href="/admin/account">
              Manage profile, devices and security ↗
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
          <h2>Studio activity</h2>
          {securityEvents}
          {logs.length ? (
            logs.map((l, i) => (
              <p className="record" key={i}>
                {l}
              </p>
            ))
          ) : (
            <p className="cms-empty">Studio changes will appear here.</p>
          )}
        </section>
      );
    if (section === "Users & Roles" && !preview) return directory;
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
    if (preview && (section === "Clients" || section === "Contact Messages"))
      return (
        <section className="cms-panel">
          <h2>
            {section === "Clients" ? "Client directory" : "Message inbox"}
          </h2>
          {(section === "Clients"
              ? examples
              : examples.filter((i) => i.status === "New")
            ).map((i) => (
              <div className="record" key={i.email}>
                <b>{i.name}</b>
                <p>
                  {i.email} · {i.service}
                </p>
              </div>
            ))}
        </section>
      );
    return <section className="cms-panel"><h2>Unable to load {section}</h2><button className="outline-btn" onClick={()=>router.refresh()}>Retry</button></section>;
  }
  if (!section) return <DashboardLoading />;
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
                      onClick={e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();navigate(s)}}}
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
            <a href="#dashboard" onClick={e => {e.preventDefault(); navigate("Dashboard")}}>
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
          {preview&&section!=="Dashboard"&&<p className="cms-note">Sample workspace · Changes stay in this tab.</p>}
          <Library preview={preview} initial={media??[]}>{content()}</Library>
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
                        if (!navigate(d.section)) return;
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
