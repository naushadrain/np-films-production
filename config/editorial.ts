import type { Frame } from "@/components/home/Photo";

export interface Service {
  name: string;
  slug: string;
  category: string;
  frame: Frame;
  heading: string;
  intro: string;
  chapters: [string, string][];
  question: string;
  answer: string;
  cta: string;
}
export const services: Service[] = [
  {
    name: "Wedding Photography",
    slug: "wedding-photography",
    category: "weddings",
    frame: "embrace",
    heading: "Your love story, beautifully preserved.",
    intro:
      "There is a whole day around the vows. We make room for the people getting you ready, the first look, and the last dance.",
    chapters: [
      [
        "Before the ceremony",
        "Start with the people and traditions you want remembered. Set aside a quiet place for getting ready and decide whether a private first look feels right.",
      ],
      [
        "Vows and family portraits",
        "We plan ceremony sightlines and a short family group list ahead of time so the people you love can spend more of the day with you.",
      ],
      [
        "The two of you",
        "Step away together for a few portraits. A walk and a little direction leave room for a look or a laugh that belongs to you.",
      ],
      [
        "The reception and beyond",
        "Choose coverage around entrances, speeches, dances, and the moments between them. Review the edit, delivery format, and coverage window in your proposal.",
      ],
    ],
    question: "How much of the wedding should we cover?",
    answer:
      "Build a timeline around the first and last moments you want photographed. Bring it to the consultation to discuss coverage options.",
    cta: "Plan Your Wedding Photography",
  },
  {
    name: "Engagement Photography",
    slug: "engagement-photography",
    category: "engagements",
    frame: "couple",
    heading: "The beginning of forever.",
    intro:
      "Take an ordinary evening together and turn it into a set of photographs that feels like the two of you.",
    chapters: [
      [
        "Choose a place with meaning",
        "Think about a favorite walking route or an indoor space with good window light. Check access, permission, and a weather alternative before choosing.",
      ],
      [
        "Dress for movement",
        "Choose clothes you can sit, walk, and hold each other in. Bring a layer for changes in light or temperature.",
      ],
      [
        "Ease into the session",
        "Start with a walk. Simple prompts give your hands something to do and leave space for candid expressions.",
      ],
    ],
    question: "Can we bring a location idea?",
    answer:
      "Yes. Share what draws you to the place, the time you picture being there, and any access requirements.",
    cta: "Book an Engagement Session",
  },
  {
    name: "Portrait Photography",
    slug: "portrait-photography",
    category: "portraits",
    frame: "portrait",
    heading: "Authentic portraits. Timeless impressions.",
    intro: "A portrait begins with a conversation about how you want to be seen.",
    chapters: [
      [
        "Individual and lifestyle portraits",
        "A familiar room, an outdoor setting, or the tools of your craft can say as much as a pose. Choose the setting around your story.",
      ],
      [
        "Creative direction",
        "Share colors, textures, and references that feel like you. We consider light and framing before adding movement and expression.",
      ],
      [
        "Prepare for the session",
        "Bring comfortable clothing options and explain where the photographs will appear. Intended use helps shape composition and the package discussion.",
      ],
    ],
    question: "Should I choose an indoor or outdoor session?",
    answer:
      "Indoor settings offer consistency. Outdoor sessions can bring movement and a sense of place. Discuss light, weather, privacy, and access before deciding.",
    cta: "Book Your Portrait Session",
  },
  {
    name: "Event Photography",
    slug: "event-photography",
    category: "events",
    frame: "gathering",
    heading: "Every celebration has a story.",
    intro:
      "A table before the guests arrive. A familiar face across the room. Documentary coverage connects the details to the people who give them meaning.",
    chapters: [
      [
        "Define the occasion",
        "Tell us about the celebration, audience, traditions, and any restrictions on photography. The consultation establishes whether the event is a fit.",
      ],
      [
        "Coordinate the timeline",
        "Identify a point of contact, key arrivals, speeches, performances, and group photographs. Include venue access and lighting information.",
      ],
      [
        "Choose the coverage",
        "Prioritize the people and turning points you want documented. A tailored quote can then address the coverage window and intended use.",
      ],
    ],
    question: "What should an event quote request include?",
    answer:
      "Share the date, venue, guest estimate, schedule, and how you intend to use the finished photographs.",
    cta: "Request an Event Quote",
  },
  {
    name: "Wedding Cinematography",
    slug: "wedding-cinematography",
    category: "weddings",
    frame: "vows",
    heading: "Relive the moments. Feel the story.",
    intro:
      "Voices, gestures, and the rhythm of the celebration shape a wedding film long after the room falls quiet.",
    chapters: [
      [
        "The story and its sound",
        "Identify the vows, readings, and speeches you want recorded. Discuss microphone placement, venue sound connections, and recording permission in advance.",
      ],
      [
        "The edit",
        "A highlight edit distills a day into a shorter story. Picture selection, pacing, sound mixing, and consistent color grading guide the finished piece.",
      ],
      [
        "Coverage and delivery",
        "Agree on film length, format, delivery method, and coverage in writing. Ask about full ceremony edits or aerial footage if important to you. Availability, venue approval, and flight restrictions must be confirmed.",
      ],
    ],
    question: "Can we request a particular speech?",
    answer:
      "Yes. Tell the studio who will speak, when it happens, and whether the venue has a sound system. Confirm the recording and edit in your proposal.",
    cta: "Book Your Wedding Film",
  },
];
/** Portfolio categories. "other" holds work outside the bookable services. */
export const categories = [...new Set(services.map((s) => s.category)), "other"];
export interface Study {
  slug: string;
  title: string;
  category: string;
  frames: Frame[];
  story: string;
}
export const studies: Study[] = [
  {
    slug: "the-last-light",
    title: "The last light",
    category: "weddings",
    frames: ["ceremony", "vows", "embrace"],
    story:
      "A wide view establishes the space before closer frames move to hands and expressions. This wedding study explores how a sequence can hold both scale and intimacy.",
  },
  {
    slug: "just-the-two-of-us",
    title: "Just the two of us",
    category: "engagements",
    frames: ["couple"],
    story:
      "Warm light separates the two figures from the field. Their shared posture does most of the storytelling, leaving the landscape quiet around them.",
  },
  {
    slug: "an-open-smile",
    title: "An open smile",
    category: "portraits",
    frames: ["portrait"],
    story:
      "Soft light keeps the attention on the expression. The close crop lets a small shift in the eyes carry the picture.",
  },
  {
    slug: "a-place-at-the-table",
    title: "A place at the table",
    category: "events",
    frames: ["gathering", "dancing"],
    story:
      "A reception table and an empty aisle introduce a celebration through its details. Both frames use repetition to draw the eye into the scene.",
  },
  {
    slug: "at-your-side",
    title: "At your side",
    category: "weddings",
    frames: ["bouquet", "embrace"],
    story:
      "An overhead composition and a close portrait offer two ways to picture closeness. The change in distance gives the sequence its rhythm.",
  },
];
export const films = [
  {
    slug: "a-closer-look",
    title: "A closer look",
    frame: "vows" as Frame,
    file: "wedding-study",
    story:
      "Hands, embroidered fabric, and a quiet embrace give this silent motion study its rhythm.",
    gallery: "at-your-side",
  },
  {
    slug: "into-the-evening",
    title: "Into the evening",
    frame: "ceremony" as Frame,
    file: "evening-study",
    story:
      "From an open aisle to the water at sunset, the edit moves from anticipation to stillness.",
    gallery: "the-last-light",
  },
];
export const processSteps = [
  [
    "Initial consultation",
    "Tell us who is involved, what you are celebrating, and which photographs or sounds you want to take away.",
  ],
  [
    "Planning",
    "Compare settings, light, visual references, access needs, and a timeline that fits the day.",
  ],
  [
    "Preparation",
    "Bring clothing options, a list of important people, and a contact for the venue. Confirm the meeting point and a weather alternative.",
  ],
  [
    "Photography and filming",
    "We start with simple direction, then leave room for conversation, movement, and the unexpected.",
  ],
  [
    "Editing",
    "Selection brings the story into focus. Color, composition, and film pacing connect individual moments into a collection.",
  ],
  [
    "Final delivery",
    "Review the delivery format, usage permissions, timing, and any revisions in your agreed package. Use the contact page for questions about your collection.",
  ],
];
export const faqs = [
  [
    "General photography",
    "Where is the studio based?",
    "NP Films Production is based in Dallas, Texas, USA.",
  ],
  ...services.map((s) => [s.name, s.question, s.answer]),
  [
    "Packages and pricing",
    "Where can I find a price?",
    "Packages are quoted individually. Share your service, date, location, and intended coverage to request a written estimate.",
  ],
  [
    "Booking and consultation",
    "Does a request reserve my date?",
    "A request starts a conversation. The studio must confirm availability and the booking agreement before a date is reserved.",
  ],
  [
    "Payments and deposits",
    "When should I make a payment?",
    "Review the payment schedule, amount, and payment method in your written proposal before paying.",
  ],
  [
    "Travel and locations",
    "Can I suggest a venue outside Dallas?",
    "Include the location in your inquiry so the studio can confirm travel availability, costs, and any venue restrictions.",
  ],
  [
    "Editing and delivery",
    "When will I receive my photographs or film?",
    "Ask for the delivery schedule and formats in your proposal. Delivery depends on the agreed coverage and edit.",
  ],
  [
    "Rescheduling and cancellations",
    "What if my plans change?",
    "Contact the studio with your reference, original date, and proposed change. Review your signed agreement for applicable conditions.",
  ],
  [
    "Photography usage rights",
    "May I use my photographs in an advertisement?",
    "Explain the intended use before booking and request written confirmation of the relevant license.",
  ],
];
export const packages = [
  "Wedding photography",
  "Wedding cinematography",
  "Photography and film",
  "Engagement photography",
  "Portrait photography",
  "Event photography",
  "Custom coverage",
];
export const articles = [
  {
    slug: "building-a-wedding-photo-timeline",
    title: "Making room for photographs on your wedding day",
    category: "Wedding planning",
    frame: "embrace" as Frame,
    date: "2026-12-08",
    service: "wedding-photography",
    intro: "Build a timeline around people and light before filling in the minutes.",
    sections: [
      [
        "Begin with the fixed moments",
        "Write down the ceremony start, dinner service, and any venue access limits. Work outward from those points. Walking between rooms and gathering family members both need space on the timeline.",
      ],
      [
        "Make the group list personal",
        "List names alongside each grouping. Ask someone who knows both families to help gather people, and photograph guests with mobility or time constraints first.",
      ],
      [
        "Leave a quiet interval",
        "Choose one moment when you can step away together. Tell the coordinator where you will be and leave a little room before the next scheduled event.",
      ],
    ],
  },
  {
    slug: "preparing-for-a-portrait-session",
    title: "What to bring to a portrait session",
    category: "Photography tips",
    frame: "portrait" as Frame,
    date: "2026-12-08",
    service: "portrait-photography",
    intro: "A few familiar things can make the time in front of the camera feel more natural.",
    sections: [
      [
        "Start with where the image will live",
        "A close profile portrait asks different things of a photograph than a print for the wall. Share your intended use so there is room for the right crop.",
      ],
      [
        "Pack for comfort",
        "Choose clothes you have worn before. Sit and move in them before the session. A second texture or layer can change the feeling of a frame without a full change of outfit.",
      ],
      [
        "Bring a point of reference",
        "One picture, object, or piece of clothing can help describe the mood you want. Talk about the detail that matters to you, whether it is the light, color, or expression.",
      ],
    ],
  },
];
