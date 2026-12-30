import { DestinationLink } from "./DestinationLink";
import { cacheLife } from "next/cache";
import {listed} from "@/config/content";
import {linkedEntries,serviceLinks} from "@/lib/content";
import type { Destination } from "@/config/navigation";
import { publicSettings } from "@/lib/website-settings";
import { BrandLogo, BookingButton, ContactIcon, Contacts, SocialLinks } from "./Brand";
import { BackToTop } from "./BackToTop";

export function FooterCTA() {
  return <section className="invitation" aria-labelledby="invitation-heading">
    <div className="shell invitation-inner">
      <p className="eyebrow">Your story starts here</p>
      <h2 id="invitation-heading">Let&rsquo;s Create Something <em>Timeless.</em></h2>
      <p className="invitation-copy">From your most intimate moments to life&rsquo;s biggest celebrations, let&rsquo;s capture a story you will cherish forever.</p>
      <div className="cta-links"><BookingButton>Tell Us Your Story</BookingButton>
        <DestinationLink href="/portfolio">Explore Our Portfolio <span aria-hidden="true">↗</span></DestinationLink>
      </div>
    </div>
  </section>;
}

function FooterLinks({ title, links, split = false }: { title: string; links: Destination[]; split?: boolean }) {
  if (!links.length) return null;
  return <nav aria-label={title}>
    <h2>{title}</h2>
    <ul className={split && links.length > 5 ? "footer-columns" : undefined}>
      {links.map(item => <li key={item.href}><DestinationLink href={item.href}>{item.label}</DestinationLink></li>)}
    </ul>
  </nav>;
}

async function copyrightYear() {
  "use cache";
  cacheLife("hours");
  return new Date().getUTCFullYear();
}

export async function Footer() {
  const [year,site,entries]=await Promise.all([copyrightYear(),publicSettings(),linkedEntries()]);
  const links=(group:string)=>listed(entries,"footer").filter(l=>l.group===group).map(l=>({label:l.title,href:l.href}));
  const legal = links("Legal");
  return <footer className="site-footer">
    <FooterCTA/>
    <div className="shell footer-grid">
      <div className="footer-brand"><BrandLogo name={site.name}/><p className="tagline">{site.tagline}</p>
        <p className="intro">Photography and cinematic films for weddings, engagements and celebrations.</p>
        <SocialLinks email={site.email} name={site.name}/>
      </div>
      <FooterLinks title="Explore" links={links("Explore")} split/>
      <FooterLinks title="Our Services" links={serviceLinks(entries)}/>
      <div>
        <h2>Get In Touch</h2>
        <address>
          <p><ContactIcon type="location"/>{site.location}</p>
          <Contacts settings={site} footer/>
          {site.businessHours && <p><ContactIcon type="clock"/>{site.businessHours}</p>}
        </address>
        <BookingButton/>
      </div>
    </div>
    <div className="shell footer-bottom"><small>© {year} {site.name}. All rights reserved.</small>
      {legal.length > 0 && <nav aria-label="Legal">
        {legal.map(item => <DestinationLink key={item.href} href={item.href}>{item.label}</DestinationLink>)}
      </nav>}
      <BackToTop/>
    </div>
  </footer>;
}
