import type { Entry } from "./content";
import type { PortfolioProject } from "./portfolio";

export type MediaUsage = Record<string, { pages: string[]; drafts: string[]; metadata: string[] }>;

export function mediaUsage(
  entries: Pick<Entry, "data" | "published">[],
  slides: { imageUrl: string; published: boolean; ctaHref: string }[],
  projects: Pick<PortfolioProject, "slug" | "images" | "category" | "published">[],
  about?: { heroImageUrl: string; featureImageUrl: string; portfolioHeading: string; linkHref: string },
) {
  const usage: MediaUsage = {};
  function add(url: string | undefined, path: string, published = true, seo = false) {
    if (!url?.startsWith("/media/")) return;
    const key = url.split(/[?#]/)[0];
    const item = (usage[key] ??= { pages: [], drafts: [], metadata: [] });
    const list = !published ? item.drafts : seo ? item.metadata : item.pages;
    if (!list.includes(path)) list.push(path);
  }
  for (const slide of slides) {
    add(slide.imageUrl, "/", slide.published);
    add(slide.ctaHref, "/", slide.published);
  }
  if (about) {
    add(about.heroImageUrl, "/about");
    add(about.featureImageUrl, "/about");
    add(about.linkHref, "/about");
  }
  const live = projects.filter((p) => p.published);
  for (const project of projects) {
    const path = "/portfolio/" + project.slug;
    for (const image of project.images)
      add(image.url, project.published ? path : "Portfolio", project.published);
    if (!project.published) continue;
    const cover = project.images[0]?.url;
    add(cover, "/portfolio");
    add(cover, "/portfolio/" + project.category);
    const rank = live.indexOf(project);
    if (rank < 4) add(cover, "/");
    if (rank < 2 && about?.portfolioHeading) add(cover, "/about");
    const others = live.filter((p) => p !== project);
    const related = [
      ...others.filter((p) => p.category === project.category),
      ...others.filter((p) => p.category !== project.category),
    ];
    for (const p of related.slice(0, 2)) add(p.images[0]?.url, path);
  }
  const cinema = entries.some(
    ({ published, data }) => published && data.kind === "service" && data.slug === "wedding-cinematography",
  );
  let featuredFilm = true;
  for (const { data, published } of entries) {
    switch (data.kind) {
      case "gallery":
        for (const image of data.images)
          add(image.url, published ? "/gallery/" + data.slug : "Gallery", published);
        if (published) add(data.images[0]?.url, "/gallery");
        break;
      case "service":
        add(data.image, published ? "/services/" + data.slug : "Services", published);
        if (published) {
          add(data.image, "/services");
          add(data.image, "/");
          for (const p of live.filter((p) => p.category === data.category).slice(0, 4))
            add(p.images[0]?.url, "/services/" + data.slug);
        }
        break;
      case "film":
        for (const url of [data.poster, data.video]) {
          add(url, published ? "/films/" + data.slug : "Films", published);
          if (!published) continue;
          add(url, "/films");
          add(url, "/films/wedding-films");
          if (featuredFilm) {
            add(url, "/");
            if (cinema) add(url, "/services/wedding-cinematography");
          }
        }
        if (published) featuredFilm = false;
        break;
      case "seo":
        add(data.image, published ? data.href : "SEO", published, true);
        break;
    }
  }
  return usage;
}
