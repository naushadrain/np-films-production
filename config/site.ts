export const socialPlatforms = ["instagramUSA", "instagramNepal", "facebook", "twitter", "tiktok", "youtube"] as const;
export type SocialPlatform = typeof socialPlatforms[number];
export type SocialProfiles = Partial<Record<SocialPlatform, string>>;
export type StudioProfiles = Partial<Record<SocialPlatform, { url: string; enabled: boolean }>>;

interface SiteConfig {
  name: string;
  tagline: string;
  founder: string;
  websiteUrl?: string;
  logo: { src: string; reverseSrc: string; width: number; height: number };
  phones: Partial<Record<"USA" | "Nepal", string>>;
  email?: string;
  locations: string[];
  businessHours?: string;
}

// Populate optional fields only after the studio confirms their public values.
export const site: SiteConfig = {
  name: "NP Films Production",
  logo: {
    src: "/brand/np-films-ink.webp",
    reverseSrc: "/brand/np-films-white.webp",
    width: 184,
    height: 240,
  },
  tagline: "Stories that live forever.",
  founder: "Nikesh Shrestha",
  locations: ["Dallas, Texas, USA"],
  phones: {},
};

export const socialLabels: Record<SocialPlatform, string> = {
  instagramUSA: "Instagram USA", instagramNepal: "Instagram Nepal",
  facebook: "Facebook", twitter: "X (Twitter)", tiktok: "TikTok", youtube: "YouTube",
};
