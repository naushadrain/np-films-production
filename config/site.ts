export type SocialPlatform = "instagramUSA" | "instagramNepal" | "facebook" | "tiktok" | "youtube";

interface SiteConfig {
  name: string;
  tagline: string;
  founder: string;
  websiteUrl?: string;
  logo: { src: string; reverseSrc: string; width: number; height: number };
  socials: Partial<Record<SocialPlatform, string>>;
  phones: Partial<Record<"USA" | "Nepal", string>>;
  email?: string;
  locations: string[];
  businessHours?: string;
}

// Populate optional fields only after the studio confirms their public values.
export const site: SiteConfig = {
  name: "NP Films Production",
  logo: {
    src: "/brand/np-films-production.png",
    reverseSrc: "/brand/np-films-production-reverse.png",
    width: 480,
    height: 424,
  },
  tagline: "Stories that live forever.",
  founder: "Nikesh Shrestha",
  locations: ["Dallas, Texas, USA"],
  socials: {},
  phones: {},
};

export const socialLabels: Record<SocialPlatform, string> = {
  instagramUSA: "Instagram USA", instagramNepal: "Instagram Nepal",
  facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube",
};
