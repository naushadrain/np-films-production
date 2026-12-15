import type { Frame } from "@/components/home/Photo";
import { articles, categories, films, services } from "./editorial";

export type PageInfo = {
  path: string;
  title: string;
  label: string;
  description: string;
  frame: Frame;
  /** Public path of an uploaded cover. Takes the place of `frame`. */
  image?: string;
  noindex?: boolean;
};
function page(
  path: string,
  title: string,
  label: string,
  description: string,
  frame: Frame,
  noindex = false,
): PageInfo {
  return { path, title, label, description, frame, noindex };
}
export const pages = [
  page(
    "/services",
    "Every story deserves to be beautifully told.",
    "What we do",
    "Explore wedding, engagement, portrait, and event photography and wedding cinematography in Dallas.",
    "embrace",
  ),
  page(
    "/portfolio",
    "Stories worth remembering.",
    "Selected work",
    "Browse editorial photography studies by subject, light, and composition.",
    "ceremony",
  ),
  page(
    "/films",
    "Some moments are meant to be felt again.",
    "Stories in motion",
    "Explore silent wedding film studies and the choices that turn a sequence of images into a story.",
    "vows",
  ),
  page(
    "/experience",
    "From our first hello to your forever memories.",
    "The experience",
    "Follow a session from consultation and preparation through photography, editing, and delivery.",
    "couple",
  ),
  page(
    "/packages",
    "Invest in memories that last a lifetime.",
    "Your investment",
    "Compare photography and cinematography coverage and request a quote tailored to your day.",
    "bouquet",
  ),
  page(
    "/about",
    "Meet Nikesh Shrestha.",
    "Behind the frame",
    "Meet the photographer and cinematic storyteller from Nepal behind NP Films Production in Dallas.",
    "camera",
  ),
  page(
    "/contact",
    "Every beautiful story begins with a conversation.",
    "Let’s connect",
    "Contact the Dallas studio about a photography session, event, film, or existing inquiry.",
    "gathering",
  ),
  page(
    "/booking",
    "Let’s create something timeless.",
    "Consultation",
    "Plan your photography or film consultation and request a time with the Dallas studio.",
    "embrace",
  ),
  page(
    "/faq",
    "Everything you need to know.",
    "Studio questions",
    "Find answers about planning, pricing, booking, editing, delivery, and usage permissions.",
    "couple",
  ),
  page(
    "/journal",
    "Stories, inspiration and moments worth sharing.",
    "The journal",
    "Read studio guides to planning a wedding timeline and preparing for a portrait session.",
    "portrait",
  ),
  page(
    "/privacy-policy",
    "Privacy policy",
    "Draft for review",
    "How the website handles inquiries, booking information, browser data, and photography.",
    "camera",
    true,
  ),
  page(
    "/terms-and-conditions",
    "Terms and conditions",
    "Draft for review",
    "Information about website use, booking agreements, and photography licensing.",
    "camera",
    true,
  ),
  page(
    "/cancellation-policy",
    "Cancellation policy",
    "Draft for review",
    "Information to review when requesting a cancellation, reschedule, or weather-related change.",
    "camera",
    true,
  ),
  ...services.map((s) => page("/services/" + s.slug, s.heading, s.name, s.intro, s.frame)),
  // Individual projects live in the database; see lib/portfolio.ts.
  ...categories.map((c) =>
    page(
      "/portfolio/" + c,
      c[0].toUpperCase() + c.slice(1),
      "Selected work",
      c === "other"
        ? "Explore more photography from the studio, beyond weddings, portraits and events."
        : "Explore the studio’s " + c + " photography.",
      services.find((s) => s.category === c)?.frame ?? "camera",
    ),
  ),
  page(
    "/films/wedding-films",
    "Wedding films",
    "Film collection",
    "A collection of wedding motion studies exploring light, gesture, and the rhythm of a celebration.",
    "ceremony",
  ),
  ...films.map((f) => page("/films/" + f.slug, f.title, "Wedding film study", f.story, f.frame)),
  ...articles.map((a) => page("/journal/" + a.slug, a.title, a.category, a.intro, a.frame)),
];
export const homeInfo = page(
  "/",
  "Dallas Wedding Photography & Cinematography",
  "NP Films Production",
  "Photography and cinematic storytelling by Nikesh Shrestha in Dallas, Texas. Explore weddings, engagements, portraits and celebrations.",
  "embrace",
);
