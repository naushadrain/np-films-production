"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Photo, type Frame } from "./Photo";

const scenes = [
  { frame: "embrace", label: "Wedding stories" },
  { frame: "couple", label: "Engagements" },
  { frame: "vows", label: "Ceremony details" },
] as const;

export function Hero() {
  const [active, setActive] = useState(0);
  return <section className="hp-hero" aria-labelledby="home-title">
    {scenes.map(({ frame }, i) => <div key={frame} className="hp-scene" data-active={active === i} aria-hidden="true">
      <Photo frame={frame} sizes="100vw" preload={i === 0}/>
    </div>)}
    <div className="hp-hero-inner shell">
      <p className="hp-kicker">Dallas, Texas — Photography &amp; Cinematography</p>
      <h1 id="home-title">Stories that<br/><em>live forever.</em></h1>
      <p className="hp-lead">Capturing the moments you feel, the people you love, and the memories you never want to forget.</p>
      <div className="hp-actions"><Link className="hp-button" href="/portfolio">Explore Our Work <span aria-hidden="true">↗</span></Link><Link className="hp-ghost" href="/booking">Book a Consultation</Link></div>
    </div>
    <div className="hp-hero-foot shell"><a href="#studio">↓ &nbsp; Scroll to explore</a>
      <div role="group" aria-label="Choose a hero photograph">{scenes.map(({ label }, i) => <button key={label} aria-label={label} aria-pressed={i === active} onClick={() => setActive(i)}>0{i + 1}</button>)}</div>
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
