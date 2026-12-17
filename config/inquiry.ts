import { packages, services } from "./editorial";

export type Kind = "contact" | "booking";
export const requestStatuses = {
  booking: ["Pending", "Confirmed", "Completed", "Cancelled"],
  contact: ["New", "Read", "Replied", "Closed"],
} as const;
export type RequestStatus = typeof requestStatuses[Kind][number];
export type Answers = Record<string, string>;
export type Field = {
  key: string;
  label: string;
  type?: string;
  options?: string[];
  required?: boolean;
  max?: number;
};
const service: Field = {
  key: "service",
  label: "Service",
  options: services.map((s) => s.name),
  required: true,
};
const personal: Field[] = [
  { key: "name", label: "Full name", required: true },
  { key: "email", label: "Email address", type: "email", required: true },
  { key: "phone", label: "Phone number", type: "tel", required: true },
];
const date: Field = { key: "date", label: "Event or session date", type: "date" };
const location: Field = { key: "location", label: "Event or session location" };
const budget: Field = { key: "budget", label: "Estimated budget (USD)", type: "number" };
const message: Field = { key: "message", label: "Message", type: "textarea", max: 2000 };
export const contactFields: Field[] = [
  ...personal,
  service,
  date,
  location,
  budget,
  { key: "source", label: "How did you hear about us?" },
  { ...message, required: true },
];
export const steps: { title: string; fields: Field[] }[] = [
  { title: "Select a service", fields: [service] },
  {
    title: "Event information",
    fields: [
      date,
      { key: "consultDate", label: "Preferred consultation date", type: "date", required: true },
      {
        key: "consultTime",
        label: "Preferred consultation time (Dallas, Central Time)",
        type: "time",
        required: true,
      },
      { ...location, required: true },
      { key: "venue", label: "Venue name" },
      { key: "guests", label: "Estimated guest count", type: "number" },
      { key: "coverage", label: "Required coverage" },
      { key: "requirements", label: "Additional requirements", type: "textarea", max: 1000 },
    ],
  },
  {
    title: "Personal information",
    fields: [
      ...personal,
      { key: "partner", label: "Partner’s name" },
      {
        key: "method",
        label: "Preferred communication",
        options: ["Email", "Phone"],
        required: true,
      },
    ],
  },
  {
    title: "Budget and preferences",
    fields: [
      budget,
      { key: "package", label: "Preferred package", options: packages },
      { key: "extras", label: "Additional services" },
      { key: "style", label: "Photography style preferences" },
      { ...message, label: "Special requests" },
    ],
  },
  { title: "Review and submit", fields: [] },
];
export const bookingFields = steps.flatMap((s) => s.fields);
export type CatalogOptions={service:string[];package:string[]};
export function formCatalog(options:CatalogOptions){
  const adapt=(f:Field)=>f.key==="service"||f.key==="package"?{...f,options:options[f.key]}:f;
  return {steps:steps.map(s=>({...s,fields:s.fields.map(adapt)})),bookingFields:bookingFields.map(adapt),contactFields:contactFields.map(adapt)};
}
export function validate(fields: Field[], answers: Answers) {
  const errors: Answers = {};
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  for (const f of fields) {
    const value = answers[f.key]?.trim() ?? "";
    if (!value) {
      if (f.required) errors[f.key] = "Please complete this field.";
      continue;
    }
    if (value.length > (f.max ?? 160) || (f.options && !f.options.includes(value)))
      errors[f.key] = "Please enter a valid value.";
    if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      errors[f.key] = "Enter a valid email address.";
    if (
      f.type === "tel" &&
      (!/^[+\d ().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, "")))
    )
      errors[f.key] = "Enter a valid phone number with area code.";
    if (f.type === "number" && !/^\d{1,9}$/.test(value))
      errors[f.key] = "Enter a nonnegative whole number.";
    if (
      f.type === "date" &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value ||
        value < today)
    )
      errors[f.key] = "Choose today or a future date.";
    if (f.type === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
      errors[f.key] = "Choose a valid time in Dallas.";
  }
  if (
    fields.some((f) => f.key === "consultTime") &&
    answers.consultDate === today &&
    answers.consultTime <=
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "America/Chicago",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(now)
  )
    errors.consultTime = "Choose a future consultation time.";
  if (fields.some(f => f.key === "consultDate") && answers.date && answers.consultDate > answers.date)
    errors.consultDate = "Choose a consultation on or before the event date.";
  return errors;
}
