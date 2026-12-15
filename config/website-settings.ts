import { z } from "zod";
import { homeInfo } from "./pages";
import { site } from "./site";

const phone = z.string().trim().max(32).refine(
  value => !value || (/^\+?[\d ()-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""))),
  "Enter a phone number with 7 to 15 digits.",
);
export const websiteSettingsInput = z.object({
  name: z.string().trim().min(1, "Enter the studio name.").max(100),
  tagline: z.string().trim().min(1, "Enter a tagline.").max(180),
  location: z.string().trim().min(1, "Enter the studio location.").max(160),
  email: z.string().trim().pipe(z.union([z.literal(""), z.email().max(254)])),
  usaPhone: phone,
  nepalPhone: phone,
  businessHours: z.string().trim().max(180),
  homeTitle: z.string().trim().min(1, "Enter a homepage title.").max(120),
  homeDescription: z.string().trim().min(1, "Enter a homepage description.").max(320),
});

export type WebsiteSettings = z.infer<typeof websiteSettingsInput>;
export type SettingsSnapshot = { values: WebsiteSettings; revision: number };
export const defaultSettings: WebsiteSettings = {
  name: site.name,
  tagline: site.tagline,
  location: site.locations.join(" · "),
  email: site.email ?? "",
  usaPhone: site.phones.USA ?? "",
  nepalPhone: site.phones.Nepal ?? "",
  businessHours: site.businessHours ?? "",
  homeTitle: homeInfo.title,
  homeDescription: homeInfo.description,
};
