/** Portfolio types and samples shared by the public site and the dashboard. Safe for client components. */
import { frames } from "@/components/home/Photo";
import { studies } from "./editorial";

export type PortfolioImage = { url: string; alt: string };
export type PortfolioProject = {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  images: PortfolioImage[];
  position: number;
  published: boolean;
};

/** Used by the sample dashboard preview, and publicly only while the database is unreachable. */
export const sampleProjects: PortfolioProject[] = studies.map((s, position) => ({
  id: s.slug,
  slug: s.slug,
  title: s.title,
  category: s.category,
  summary: s.story,
  description: "",
  images: s.frames.map((f) => ({ url: `/home/${f}.jpg`, alt: frames[f] })),
  position,
  published: true,
}));

/** True while a project still shows only the bundled stock photographs. */
export const usesStockPhotos = (p: PortfolioProject) =>
  p.images.every((image) => image.url.startsWith("/home/"));
