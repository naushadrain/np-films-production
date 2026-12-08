import Image from "next/image";
import Link from "next/link";
import { bookingUrl } from "@/config/navigation";
import { DestinationLink } from "./DestinationLink";
import { site, socialLabels, type SocialPlatform } from "@/config/site";

export function BrandLogo({ surface = "dark" }: { surface?: "light" | "dark" }) {
  const { src, reverseSrc, width, height } = site.logo;
  return <Link href="/" className="brand" aria-label={site.name + " home"}>
    <Image src={surface === "dark" ? reverseSrc : src} width={width} height={height}
      sizes="(max-width: 639px) 64px, 120px" alt={site.name}/>
  </Link>;
}

export function BookingButton({ children = "Book a Consultation" }: { children?: React.ReactNode }) {
  return <DestinationLink className="booking" href={bookingUrl}>
    {children}<span aria-hidden="true">↗</span>
  </DestinationLink>;
}

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  const paths = {
    facebook: "M14 21v-8h3l.5-3H14V8c0-1 .4-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8",
    youtube: "M21 7c.8 2 .8 8 0 10-1 2-17 2-18 0-.8-2-.8-8 0-10 1-2 17-2 18 0ZM10 9l5 3-5 3Z",
    tiktok: "M15 3c.5 3 2.5 5 6 5v3c-2 0-4-1-6-2v7a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3V3Z",
  };
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    {platform === "instagramUSA" || platform === "instagramNepal" ?
      <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/></>
      : <path d={paths[platform]}/>}
  </svg>;
}

export function SocialLinks({ includeEmail = false }: { includeEmail?: boolean }) {
  const platforms = (Object.keys(socialLabels) as SocialPlatform[]).filter(key => site.socials[key]);
  return (platforms.length > 0 || (includeEmail && !!site.email)) && <div className="socials">{platforms.map(key =>
    <a key={key} href={site.socials[key]} aria-label={socialLabels[key]} title={socialLabels[key]} target="_blank" rel="noopener noreferrer">
      <SocialIcon platform={key}/>
    </a>)}{includeEmail && site.email && <a href={`mailto:${site.email}`} aria-label={`Email ${site.name}`}><ContactIcon type="email"/></a>}</div>;
}

export function ContactIcon({ type }: { type: "location" | "email" | "phone" }) {
  const paths = {
    location: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    email: "M3 5h18v14H3z M3 6l9 7 9-7",
    phone: "M6 3h3l2 5-3 2a14 14 0 0 0 6 6l2-3 5 2v3a3 3 0 0 1-3 3C10 20 4 14 3 6a3 3 0 0 1 3-3Z",
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d={paths[type]}/></svg>;
}

export function Contacts({ footer = false }: { footer?: boolean }) {
  return <>{site.email && <a href={`mailto:${site.email}`}>{footer && <ContactIcon type="email"/>}{site.email}</a>}
    {Object.entries(site.phones).map(([region, number]) =>
      <a key={region} href={`tel:${number.replace(/[^+\d]/g, "")}`}>{footer && <ContactIcon type="phone"/>}{region} · {number}</a>)}</>;
}
