import { DestinationLink } from "./DestinationLink";
import { cacheLife } from "next/cache";
import { bookingUrl, legalLinks, published, quickLinks, serviceLinks, type Destination } from "@/config/navigation";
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

function FooterLinks({ title, links }: { title: string; links: Destination[] }) {
  return links.length > 0 && <nav aria-label={title}><h2>{title}</h2><ul>
    {links.map(item => <li key={item.href}><DestinationLink href={item.href}>{item.label}</DestinationLink></li>)}
  </ul></nav>;
}

async function copyrightYear() {
  "use cache";
  cacheLife("hours");
  return new Date().getUTCFullYear();
}

export async function Footer() {
  const [year, site] = await Promise.all([copyrightYear(), publicSettings()]);
  return <footer className="site-footer">
    <FooterCTA/>
    <div className="shell footer-grid">
      <div className="footer-brand"><BrandLogo name={site.name}/><p className="tagline">{site.tagline}</p>
        <p className="intro">{site.name} captures authentic emotions and unforgettable moments through photography and cinematic filmmaking. Every frame is crafted to tell a story that lasts a lifetime.</p>
        <SocialLinks email={site.email} name={site.name} showUnconfigured/>
      </div>
      <FooterLinks title="Explore" links={quickLinks}/>
      <section><h2>Our Services</h2><ul>
        {serviceLinks.map(item => <li key={item.href}>{published.has(item.href)
          ? <DestinationLink href={item.href}>{item.label}</DestinationLink>
          : <span className="service-name">{item.label}</span>}</li>)}
      </ul></section>
      <div><h2>Get In Touch</h2><address>
        <p><ContactIcon type="location"/>{site.location}</p>
        <Contacts settings={site} footer/>{site.businessHours && <p>{site.businessHours}</p>}
        <DestinationLink className="consultation" href={bookingUrl}>Book a Consultation <span aria-hidden="true">→</span></DestinationLink>
      </address></div>
    </div>
    <div className="shell footer-bottom"><small>© {year} {site.name}. All rights reserved.</small>
      {legalLinks.map(item => <DestinationLink key={item.href} href={item.href}>{item.label}</DestinationLink>)}<BackToTop/>
    </div>
  </footer>;
}
