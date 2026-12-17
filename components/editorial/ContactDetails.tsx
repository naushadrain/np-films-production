import Link from "next/link";
import { ContactIcon } from "@/components/layout/Brand";
import { SocialIcon } from "@/components/layout/SocialIcon";
import { socialLabels, socialPlatforms } from "@/config/site";
import type { WebsiteSettings } from "@/config/website-settings";
import { publicSocialLinks } from "@/lib/social-links";

export async function ContactDetails({ settings }: { settings: WebsiteSettings }) {
  const links = await publicSocialLinks();
  const platforms = socialPlatforms.filter((key) => links[key]);
  const methods = [
    { label: "Email", value: settings.email, icon: "email" },
    { label: "Call · USA", value: settings.usaPhone, icon: "phone" },
    { label: "Call · Nepal", value: settings.nepalPhone, icon: "phone" },
  ] as const;

  return (
    <aside className="contact-details">
      <h2>{settings.location}</h2>
      {settings.businessHours && <p className="ed-note">{settings.businessHours}</p>}
      <p>
        Share a date, a place, or an idea. For a consultation, you can also{" "}
        <Link href="/booking">plan your booking request</Link>.
      </p>
      {methods.map(
        ({ label, value, icon }) =>
          value && (
            <a
              className="contact-row"
              key={label}
              href={icon === "email" ? "mailto:" + value : "tel:" + value.replace(/[^+\d]/g, "")}
            >
              <ContactIcon type={icon} />
              <span>
                <small>{label}</small>
                {value}
              </span>
              <span aria-hidden="true">↗</span>
            </a>
          ),
      )}
      {platforms.length > 0 && (
        <nav aria-label="Social profiles">
          <h3>Follow us</h3>
          {platforms.map((key) => (
            <a
              className="contact-row"
              data-platform={key}
              key={key}
              href={links[key]}
              target="_blank"
              rel="noopener noreferrer"
            >
              <SocialIcon platform={key} />
              {socialLabels[key]}
              <span aria-hidden="true">↗</span>
            </a>
          ))}
        </nav>
      )}
    </aside>
  );
}
