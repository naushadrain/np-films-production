"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Renders website chrome (header, footer) everywhere except the studio admin.
 * Decided by route, not CSS :has(), because cacheComponents keeps visited pages hidden in the DOM.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isStudio = pathname === "/admin" || pathname.startsWith("/admin/");
  return isStudio ? null : children;
}
