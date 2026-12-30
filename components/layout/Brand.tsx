import { SocialIcon } from "./SocialIcon";
import Image from "next/image";
import Link from "next/link";
import { bookingUrl } from "@/config/navigation";
import { DestinationLink } from "./DestinationLink";
import { site, socialLabels, socialPlatforms, type SocialProfiles } from "@/config/site";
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

export async function SocialLinks(props: { email?: string; name?: string }) {
  return <SocialIcons {...props} links={await publicSocialLinks()} />;
}

export function SocialIcons({ links, email, name }: {links: SocialProfiles; email?:string; name?:string}) {
  const platforms = socialPlatforms.filter(key => links[key]);
  return (platforms.length > 0 || !!email) && <div className="socials">{platforms.map(key =>
    <a key={key} href={links[key]} aria-label={socialLabels[key]} title={socialLabels[key]} target="_blank" rel="noopener noreferrer">
      <SocialIcon platform={key}/>
    </a>)}{email && <a href={`mailto:${email}`} aria-label={`Email ${name ?? site.name}`}><ContactIcon type="email"/></a>}</div>;
}

export function ContactIcon({ type }: { type: "location" | "email" | "phone" | "clock" }) {
  const paths = {
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2",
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
