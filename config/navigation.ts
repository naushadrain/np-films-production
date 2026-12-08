import { categories, services } from "./editorial";
import { pages } from "./pages";
export interface Destination {
  label: string;
  href: string;
  children?: Destination[];
}
function link(label: string, href: string, children?: Destination[]): Destination {
  return { label, href, children };
}
export const serviceLinks = services.map((s) => link(s.name, "/services/" + s.slug));
export const bookingUrl = "/booking";
export const published = new Set(["/", ...pages.map((p) => p.path)]);
export const menu = [
  link("Home", "/"),
  link("Services", "/services", [link("All Services", "/services"), ...serviceLinks]),
  link("Portfolio", "/portfolio", [
    link("All Photography", "/portfolio"),
    ...categories.map((c) => link(c[0].toUpperCase() + c.slice(1), "/portfolio/" + c)),
  ]),
  link("Films", "/films", [
    link("All Films", "/films"),
    link("Wedding Films", "/films/wedding-films"),
  ]),
  link("Experience", "/experience", [
    link("Our Experience", "/experience"),
    link("Frequently Asked Questions", "/faq"),
  ]),
  link("Packages", "/packages"),
  link("About", "/about", [link("Meet the Founder", "/about"), link("Studio Journal", "/journal")]),
  link("Contact", "/contact"),
].map((item) => ({ ...item, children: item.children ?? [] }));
export const quickLinks = [
  ...menu.map(({ label, href }) => link(label, href)),
  link("Journal", "/journal"),
  link("FAQ", "/faq"),
];
export const legalLinks = [
  link("Privacy Policy", "/privacy-policy"),
  link("Terms & Conditions", "/terms-and-conditions"),
  link("Cancellation Policy", "/cancellation-policy"),
];
