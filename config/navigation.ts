export interface Destination {
  label: string;
  href: string;
  children?: Destination[];
}

function link(label: string, href: string, children?: Destination[]): Destination {
  return { label, href, children };
}

// Add the exact URL only once its page, filter or anchor and service are ready.
export const published = new Set(["/", "/#consultation"]);
export const previewNavigation = process.env.NODE_ENV === "development";
const services = [
  link("Wedding Photography", "/services/wedding-photography"),
  link("Wedding Cinematography", "/services/wedding-films"),
  link("Engagement Photography", "/services/engagement"),
  link("Event Photography", "/services/events"),
  link("Portrait Photography", "/services/portraits"),
];

export const navigation = [
  link("Home", "/"),
  link("Services", "/services", [link("All Services", "/services"), ...services]),
  link("Portfolio", "/portfolio", [
    link("All Projects", "/portfolio"), link("Weddings", "/portfolio?category=weddings"),
    link("Engagements", "/portfolio?category=engagements"), link("Portraits", "/portfolio?category=portraits"),
    link("Events", "/portfolio?category=events"),
  ]),
  link("Films", "/films", [
    link("All Films", "/films"),
    link("Wedding Films", "/films?category=weddings"),
    link("Cinematic Stories", "/films?category=cinematic"),
  ]),
  link("Experience", "/experience", [
    link("Our Experience", "/experience"),
    link("Our Process", "/experience#process"),
    link("Client Stories", "/experience#testimonials"),
    link("Frequently Asked Questions", "/faq"),
  ]),
  link("Packages", "/packages", [
    link("All Packages", "/packages"),
    link("Photography Packages", "/packages#photography"),
    link("Cinematography Packages", "/packages#cinematography"),
    link("Custom Packages", "/packages#custom"),
  ]),
  link("About", "/about", [
    link("Our Story", "/about"),
    link("Meet the Founder", "/about#founder"),
    link("Our Team", "/team"),
  ]),
  link("Contact", "/contact"),
];

export const available = (links: Destination[]) => links.filter(({ href }) => previewNavigation || published.has(href));
export const menu = navigation.map(item => ({ ...item, children: available(item.children ?? []) }))
  .filter(item => previewNavigation || published.has(item.href) || item.children.length > 0);
export const quickLinks = available([
  link("Home", "/"), link("About Us", "/about"), link("Portfolio", "/portfolio"),
  link("Cinematic Films", "/films"), link("Our Experience", "/experience"), link("Packages", "/packages"),
  link("Blog", "/blog"), link("Contact", "/contact"),
]);
export const serviceLinks = [...services, ...available([link("Custom Photography Sessions", "/services/custom")])];
export const legalLinks = [
  ...available([link("Privacy Policy", "/privacy"), link("Terms & Conditions", "/terms")]),
  ...[link("Sitemap", "/sitemap.xml"), link("Client Login", "/client-login")].filter(item => published.has(item.href)),
];
export const bookingUrl = published.has("/booking") ? "/booking" : "/#consultation";
