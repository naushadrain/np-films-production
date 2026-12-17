import type { Item } from "./content";

// The public metadata helper appends the studio name to each title.
const pages: [string, string, string][] = [
  [
    "/",
    "Dallas Wedding Photographer & Filmmaker",
    "Explore wedding photography and films by Nikesh Shrestha in Dallas, Texas. Browse recent work and ask about coverage for your wedding date.",
  ],
  [
    "/services/wedding-photography",
    "Wedding Photography in Dallas, TX",
    "Plan photography for your Dallas wedding, from getting ready and family portraits to the ceremony, reception and last dance.",
  ],
  [
    "/services/engagement-photography",
    "Dallas Engagement Photographer",
    "Plan an engagement session in Dallas. Explore couples portraits and get help choosing a location, time of day and look for your photos.",
  ],
  [
    "/services/portrait-photography",
    "Portrait Photographer in Dallas, TX",
    "Explore portrait photography in Dallas, Texas. Talk with the studio about styling, locations and how you plan to use your portraits.",
  ],
  [
    "/services/event-photography",
    "Dallas Event Photographer",
    "Find photography coverage for your Dallas celebration or special event. Share your venue, schedule and the people you want photographed.",
  ],
  [
    "/services/wedding-cinematography",
    "Wedding Videographer in Dallas, TX",
    "Hear the vows, speeches and voices of your wedding day in a cinematic film. Explore Dallas wedding videography and discuss your plans.",
  ],
  [
    "/services",
    "Dallas Photography & Video Services",
    "Compare wedding, engagement, portrait and event photography services in Dallas, Texas, and explore wedding film coverage.",
  ],
  [
    "/portfolio",
    "Dallas Photography Portfolio",
    "Browse wedding days, engagements, portraits and events in the NP Films Production portfolio. Explore individual projects by category.",
  ],
  [
    "/portfolio/weddings",
    "Dallas Wedding Photography Portfolio",
    "See how a wedding day unfolds in photographs, from quiet moments between the couple to family portraits and the reception.",
  ],
  [
    "/films",
    "Dallas Wedding Films & Cinematography",
    "Watch wedding films from NP Films Production in Dallas, Texas. Explore the sound, pacing and visual style of each celebration.",
  ],
  [
    "/packages",
    "Dallas Wedding Photo & Video Packages",
    "Compare photography, wedding film and combined coverage options in Dallas. Request a quote based on your date, venue and timeline.",
  ],
  [
    "/about",
    "Nikesh Shrestha, Dallas Photographer",
    "Meet Nikesh Shrestha, the photographer and filmmaker behind NP Films Production. Learn about his journey from Nepal to Dallas, Texas.",
  ],
  [
    "/faq",
    "Dallas Photography & Booking FAQs",
    "Get answers to common questions about booking a photographer in Dallas, planning a session, editing and receiving your photos or wedding film.",
  ],
  [
    "/contact",
    "Contact Our Dallas Photography Studio",
    "Contact NP Films Production in Dallas, Texas, about wedding photography, portraits, event coverage or a film. Share your date and location.",
  ],
  [
    "/booking",
    "Book a Photographer in Dallas, TX",
    "Request a photography or wedding film consultation in Dallas. Tell the studio about your date, venue and the coverage you need.",
  ],
];

export const seoDefaults: Item<"seo">[] = pages.map(([href, title, description]) => ({
  kind: "seo",
  href,
  title,
  description,
  image: "",
  noindex: false,
}));
