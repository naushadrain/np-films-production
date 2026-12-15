import Image from "next/image";
import Link from "next/link";
import { bookingUrl } from "@/config/navigation";
import { DestinationLink } from "./DestinationLink";
import { site, socialLabels, socialPlatforms, type SocialPlatform } from "@/config/site";
import type { WebsiteSettings } from "@/config/website-settings";
import { publicSocialLinks } from "@/lib/social-links";

export function BrandLogo({ surface = "dark", name }: { surface?: "light" | "dark"; name: string }) {
  const { src, reverseSrc, width, height } = site.logo;
  return <Link href="/" className="brand" aria-label={name + " home"}>
    <Image src={surface === "dark" ? reverseSrc : src} width={width} height={height}
      sizes="(max-width: 639px) 64px, 120px" alt={name}/>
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
    twitter: "M3 3h4.5L21 21h-4.5L3 3ZM20 3l-7.4 8.5M11.1 13.2 4 21",
    youtube: "M21 7c.8 2 .8 8 0 10-1 2-17 2-18 0-.8-2-.8-8 0-10 1-2 17-2 18 0ZM10 9l5 3-5 3Z",
    tiktok: "M15 3c.5 3 2.5 5 6 5v3c-2 0-4-1-6-2v7a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3V3Z",
  };
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    {platform === "instagramUSA" || platform === "instagramNepal" ?
      <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/></>
      : <path d={paths[platform]}/>}
  </svg>;
}

export async function SocialLinks({ email, name, showUnconfigured = false }: {
  email?: string;
  name?: string;
  showUnconfigured?: boolean;
}) {
  const links = await publicSocialLinks();
  const platforms = showUnconfigured ? socialPlatforms : socialPlatforms.filter(key => links[key]);
  return (platforms.length > 0 || !!email) && <div className="socials">{platforms.map(key => links[key] ?
    <a key={key} href={links[key]} aria-label={socialLabels[key]} title={socialLabels[key]} target="_blank" rel="noopener noreferrer">
      <SocialIcon platform={key}/>
    </a> :
    <span key={key} role="link" aria-disabled="true" aria-label={socialLabels[key]} title={socialLabels[key] + " profile unavailable"}>
      <SocialIcon platform={key}/>
    </span>)}{email && <a href={`mailto:${email}`} aria-label={`Email ${name ?? site.name}`}><ContactIcon type="email"/></a>}</div>;
}

export function ContactIcon({ type }: { type: "location" | "email" | "phone" }) {
  const paths = {
    location: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    email: "M3 5h18v14H3z M3 6l9 7 9-7",
    phone: "M6 3h3l2 5-3 2a14 14 0 0 0 6 6l2-3 5 2v3a3 3 0 0 1-3 3C10 20 4 14 3 6a3 3 0 0 1 3-3Z",
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d={paths[type]}/></svg>;
}

export function Contacts({ settings, footer = false }: { settings: WebsiteSettings; footer?: boolean }) {
  return <>{settings.email && <a href={`mailto:${settings.email}`}>{footer && <ContactIcon type="email"/>}{settings.email}</a>}
    {Object.entries({ USA: settings.usaPhone, Nepal: settings.nepalPhone }).map(([region, number]) => number &&
      <a key={region} href={`tel:${number.replace(/[^+\d]/g, "")}`}>{footer && <ContactIcon type="phone"/>}{region} · {number}</a>)}</>;
}
