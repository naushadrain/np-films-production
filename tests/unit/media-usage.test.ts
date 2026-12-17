import { expect, it } from "vitest";
import { mediaUsage } from "@/config/media-usage";

const photo = "/media/library/photo.jpg";
const video = "/media/editorial/clip.mp4";
const images = [{ url: photo, alt: "Portrait" }];

it("tracks shared covers, hidden slides and SEO without publishing draft paths", () => {
  const usage = mediaUsage(
    [
      {
        published: true,
        data: { kind: "gallery", title: "Portraits", description: "", slug: "portraits", images },
      },
      {
        published: false,
        data: { kind: "gallery", title: "Private", description: "", slug: "private", images },
      },
      {
        published: true,
        data: {
          kind: "seo",
          href: "/contact",
          image: photo,
          title: "Contact",
          description: "",
          noindex: false,
        },
      },
    ],
    [{ imageUrl: photo, published: false, ctaHref: "" }],
    [],
  );
  expect(usage[photo]).toEqual({
    pages: ["/gallery/portraits", "/gallery"],
    drafts: ["/", "Gallery"],
    metadata: ["/contact"],
  });
});

it("tracks the first published film on the home page and protects unpublished video", () => {
  const film = {
    kind: "film" as const,
    slug: "summer",
    title: "Summer",
    story: "A film",
    poster: photo,
    video,
    gallery: "",
  };
  const usage = mediaUsage(
    [
      { published: false, data: { ...film, video: video + "-draft" } },
      { published: true, data: film },
    ],
    [],
    [],
  );
  expect(usage[video].pages).toEqual(["/films/summer", "/films", "/films/wedding-films", "/"]);
  expect(usage[video + "-draft"].drafts).toEqual(["Films"]);
  expect(usage[photo].pages).toEqual(usage[video].pages);
});

it("distinguishes a portfolio cover from interior photos and deduplicates shared images", () => {
  const inside = "/media/gallery/detail.jpg";
  const usage = mediaUsage(
    [],
    [{ imageUrl: photo, published: true, ctaHref: "" }],
    [
      {
        published: true,
        category: "other",
        slug: "session",
        images: [...images, { url: inside, alt: "Detail" }],
      },
    ],
    { heroImageUrl: photo, featureImageUrl: photo, portfolioHeading: "Work", linkHref: "" },
  );
  expect(usage[photo].pages).toEqual([
    "/",
    "/about",
    "/portfolio/session",
    "/portfolio",
    "/portfolio/other",
  ]);
  expect(usage[inside].pages).toEqual(["/portfolio/session"]);
  expect(usage["/media/gallery/unused.jpg"]).toBeUndefined();
});
