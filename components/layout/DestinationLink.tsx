import Link from "next/link";
import type { ComponentProps } from "react";
import { previewNavigation, published } from "@/config/navigation";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

export function DestinationLink({ href, children, className, ...props }: Props) {
  if (published.has(href)) {
    return <Link href={href} className={className} {...props}>{children}</Link>;
  }
  if (previewNavigation) {
    return <span role="link" aria-disabled="true" title="Page in development" className={className}>
      {children}
    </span>;
  }
  return null;
}
