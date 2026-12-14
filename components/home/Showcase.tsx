"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Photo, type Frame } from "./Photo";
import type { PublicSlide } from "@/lib/home-slides";

/** Slides come from the studio dashboard (home_slide table). Each carries its own image and copy. */
export function Hero({ slides }: { slides: PublicSlide[] }) {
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
        setActive(index => (index + 1) % slides.length);
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, reduced, slides.length]);
  const slide = slides[active] ?? slides[0];
  const external = /^https:\/\//.test(slide.ctaHref);
  return <section ref={hero} className="hp-hero" aria-labelledby="home-title">
    {slides.map(({ id, imageUrl, imageAlt }, i) => <div key={id} className="hp-scene" data-active={active === i} aria-hidden={active !== i}>
      <Image src={imageUrl} alt={imageAlt} fill sizes="(max-width: 720px) 100vw, 62vw" preload={i === 0}/>
    </div>)}
    {/* Keyed so the entrance animation replays when the slide's copy changes. */}
    <div className="hp-hero-inner shell" key={slide.id} aria-live={paused ? "polite" : "off"}>
      {slide.kicker && <p className="hp-kicker">{slide.kicker}</p>}
      <h1 id="home-title">{slide.title}{slide.titleAccent && <><br/><em>{slide.titleAccent}</em></>}</h1>
      {slide.description && <p className="hp-lead">{slide.description}</p>}
      <div className="hp-actions">
        {slide.ctaLabel && slide.ctaHref && (external
          ? <a className="hp-button" href={slide.ctaHref} target="_blank" rel="noopener noreferrer">{slide.ctaLabel} <span aria-hidden="true">↗</span></a>
          : <Link className="hp-button" href={slide.ctaHref}>{slide.ctaLabel} <span aria-hidden="true">↗</span></Link>)}
        <Link className="hp-ghost" href="/booking">Book a Consultation</Link>
      </div>
    </div>
    <div className="hp-hero-foot shell"><a href="#studio">↓ &nbsp; Scroll to explore</a>
      <div role="group" aria-label="Slideshow controls">
        {!reduced && slides.length > 1 && <button aria-label={paused ? "Resume slideshow" : "Pause slideshow"} onClick={() => setPaused(!paused)}>{paused ? "▶" : "Ⅱ"}</button>}
        {slides.length > 1 && slides.map(({ id, label }, i) => <button key={id} aria-label={label} aria-pressed={i === active} onClick={() => { setActive(i); setPaused(true); }}>{String(i + 1).padStart(2, "0")}</button>)}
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
