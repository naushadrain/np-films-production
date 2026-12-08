"use client";

import { DestinationLink } from "./DestinationLink";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { menu } from "@/config/navigation";

interface NavigationProps { drawerBrand: ReactNode; drawerExtras: ReactNode }

function Links({ mobile, pathname, onChoose }: { mobile?: boolean; pathname: string; onChoose?: () => void }) {
  const [open, setOpen] = useState("");
  const nav = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const prefix = useId();

  useEffect(() => {
    if (!open || mobile) return;
    function outside(event: PointerEvent) {
      if (!nav.current?.contains(event.target as Node)) setOpen("");
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, mobile]);

  function choose() { setOpen(""); onChoose?.(); }
  return <nav ref={nav} aria-label={mobile ? "Mobile navigation" : "Main navigation"}
    className={mobile ? "drawer-nav" : "desktop-nav"}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(""); }}
    onKeyDown={event => {
      if (event.key === "Escape" && open && !mobile) {
        event.preventDefault(); setOpen(""); trigger.current?.focus();
      }
    }}>
    <ul>{menu.map(({ label, href, children }, index) => {
      const current = pathname === href;
      const expanded = open === href;
      const id = prefix + index;
      return <li key={href}>
        {children.length ? <>
          <button aria-expanded={expanded} aria-controls={id}
            className={current || pathname.startsWith(href + "/") ? "current-section" : ""}
            onClick={event => { trigger.current = event.currentTarget; setOpen(expanded ? "" : href); }}>
            {label}<span className="chevron" aria-hidden="true"/>
          </button>
          <ul className="submenu" id={id} inert={!expanded} data-open={expanded}>
            {children.map(child => <li key={child.href}><DestinationLink href={child.href}
              aria-current={pathname === child.href ? "page" : undefined} onClick={choose}>{child.label}</DestinationLink></li>)}
          </ul>
        </> : <DestinationLink href={href} aria-current={current ? "page" : undefined} onClick={choose}>{label}</DestinationLink>}
      </li>;
    })}</ul>
  </nav>;
}

function NavigationControls({ drawerBrand, drawerExtras, pathname }: NavigationProps & { pathname: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!opened) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = matchMedia("(min-width: 76rem)");
    function close() { dialog.current?.close(); }
    desktop.addEventListener("change", close);
    window.addEventListener("popstate", close);
    window.addEventListener("hashchange", close);
    return () => {
      document.body.style.overflow = previous;
      desktop.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
      window.removeEventListener("hashchange", close);
    };
  }, [opened]);

  return <>
    <Links pathname={pathname}/>
    <button ref={opener} className="menu-toggle" aria-label="Open navigation" aria-haspopup="dialog"
      aria-expanded={opened} aria-controls={id} onClick={() => { dialog.current?.showModal(); setOpened(true); }}>
      <span className="bars" aria-hidden="true"/>
    </button>
    <dialog ref={dialog} id={id} aria-label="Navigation" className="drawer"
      onClick={event => {
        if (event.target === dialog.current && event.clientX < event.currentTarget.getBoundingClientRect().left) dialog.current.close();
      }}
      onClose={() => { setOpened(false); opener.current?.focus({ preventScroll: true }); }}>
      <div className="drawer-top" onClick={event => { if ((event.target as Element).closest("a")) dialog.current?.close(); }}>
        {drawerBrand}<button className="menu-toggle" aria-label="Close navigation" onClick={() => dialog.current?.close()}>
          <span className="bars crossed" aria-hidden="true"/>
        </button>
      </div>
      <Links mobile pathname={pathname} onChoose={() => dialog.current?.close()}/>
      <div className="drawer-extras" onClick={event => { if ((event.target as Element).closest("a")) dialog.current?.close(); }}>{drawerExtras}</div>
    </dialog>
  </>;
}

export function Navigation(props: NavigationProps) {
  const pathname = usePathname();
  useEffect(() => {
    const header = document.getElementById("site-top");
    function update() { header?.toggleAttribute("data-scrolled", window.scrollY > 8); }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return <NavigationControls key={pathname} pathname={pathname} {...props}/>;
}
