import type { SocialPlatform } from "@/config/site";

export function SocialIcon({ platform }: { platform: SocialPlatform }) {
  const paths = {
    facebook:
      "M14 21v-8h3l.5-3H14V8c0-1 .4-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8",
    twitter: "M3 3h4.5L21 21h-4.5L3 3ZM20 3l-7.4 8.5M11.1 13.2 4 21",
    youtube:
      "M21 7c.8 2 .8 8 0 10-1 2-17 2-18 0-.8-2-.8-8 0-10 1-2 17-2 18 0ZM10 9l5 3-5 3Z",
    tiktok:
      "M15 3c.5 3 2.5 5 6 5v3c-2 0-4-1-6-2v7a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3V3Z",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      {platform === "instagramUSA" || platform === "instagramNepal" ? (
        <>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r=".8" />
        </>
      ) : (
        <path d={paths[platform]} />
      )}
    </svg>
  );
}
