import { categories } from "./editorial";
export interface Destination {
  label: string;
  href: string;
  children?: Destination[];
}
function link(label: string, href: string, children?: Destination[]): Destination {
  return { label, href, children };
}
export const bookingUrl = "/booking";
export const menu = [
  link("Home", "/"),
  link("Services", "/services"),
  link("Portfolio", "/portfolio", [
    link("All Photography", "/portfolio"),
    link("Photography Gallery", "/gallery"),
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
