import type { SocialPlatform } from "./site";

const hosts: Record<SocialPlatform, string[]> = {
  instagramUSA: ["instagram.com"],
  instagramNepal: ["instagram.com"],
  facebook: ["facebook.com", "fb.com", "fb.me"],
  twitter: ["x.com", "twitter.com"],
  tiktok: ["tiktok.com"],
  youtube: ["youtube.com", "youtu.be"],
};

export function isSocialUrl(platform: SocialPlatform, value: string) {
  const url = URL.canParse(value) ? new URL(value) : null;
  return (
    !!url &&
    value.length <= 2048 &&
    /^https:\/\//i.test(value) &&
    !/[\s\\]/.test(value) &&
    !url.username &&
    !url.password &&
    !url.port &&
    hosts[platform].some(
      (host) => url.hostname === host || url.hostname.endsWith("." + host),
    )
  );
}
