"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Photo, type Frame } from "./Photo";

const scenes = [
  { src: "/home/arati-rabin.webp", label: "Arati & Rabin" },
  { src: "/home/couple.jpg", label: "Engagements" },
  { src: "/home/vows.jpg", label: "Ceremony details" },
] as const;

export function Hero() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(preference.matches);
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (paused || reduced) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && (hero.current?.getBoundingClientRect().bottom ?? 0) > 0) {
        setActive(index => (index + 1) % scenes.length);
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, reduced]);
  return <section ref={hero} className="hp-hero" aria-labelledby="home-title">
    {scenes.map(({ src }, i) => <div key={src} className="hp-scene" data-active={active === i} aria-hidden="true">
      <Image src={src} alt="" fill sizes="(max-width: 720px) 100vw, 62vw" preload={i === 0}/>
    </div>)}
    <div className="hp-hero-inner shell">
      <p className="hp-kicker">Dallas, Texas — Photography &amp; Cinematography</p>
      <h1 id="home-title">Stories that<br/><em>live forever.</em></h1>
      <p className="hp-lead">Capturing the moments you feel, the people you love, and the memories you never want to forget.</p>
      <div className="hp-actions"><Link className="hp-button" href="/portfolio">Explore Our Work <span aria-hidden="true">↗</span></Link><Link className="hp-ghost" href="/booking">Book a Consultation</Link></div>
    </div>
    <div className="hp-hero-foot shell"><a href="#studio">↓ &nbsp; Scroll to explore</a>
      <div role="group" aria-label="Slideshow controls">
        {!reduced && <button aria-label={paused ? "Resume slideshow" : "Pause slideshow"} onClick={() => setPaused(!paused)}>{paused ? "▶" : "Ⅱ"}</button>}
        {scenes.map(({ label }, i) => <button key={label} aria-label={label} aria-pressed={i === active} onClick={() => { setActive(i); setPaused(true); }}>0{i + 1}</button>)}
      </div>
    </div>
  </section>;
}

export function Film({ title, file, frame, description, hero = false }: {title: string; file: string; frame: Frame; description: string; hero?: boolean}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);
  return <article className="hp-film">
    <button className={hero ? "ed-button" : "hp-cover"} aria-label={`Play ${title}`} onClick={() => { dialog.current?.showModal(); setPlaying(true); }}>
      {hero ? "Play film preview" : <Photo frame={frame}/>}<span aria-hidden="true">▶</span>
    </button>
    {!hero && <><h3>{title}</h3><p>{description}</p></>}
    <dialog ref={dialog} aria-label={title} onClose={() => setPlaying(false)}>
      <div className="hp-player-head"><strong>{title}</strong><button onClick={() => dialog.current?.close()}>Close ×</button></div>
      {playing && <video src={`/home/${file}.mp4`} poster={`/home/${frame}.jpg`} controls autoPlay muted playsInline aria-label={description}/>}
    </dialog>
  </article>;
}
