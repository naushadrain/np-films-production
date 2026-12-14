"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Renders website chrome (header, footer) everywhere except the studio admin.
 * Decided by route, not CSS :has(), because cacheComponents keeps visited pages hidden in the DOM.
 * The login page is public-facing and keeps the website chrome.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isStudio = pathname === "/admin" || pathname.startsWith("/admin/");
  return isStudio && pathname !== "/admin/login" ? null : children;
}
