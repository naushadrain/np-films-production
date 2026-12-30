/** Canonical grants and legacy workspace sections. Database grants are authoritative at request time. */
import { groups } from "../admin-model";
export const permissions = [
  "bookings.manage",
  "photographers.manage",
  "customers.manage",
  "galleries.manage",
  "media.manage",
  "invoices.manage",
  "payments.manage",
  "cms.manage",
  "settings.manage",
  "audit_logs.read",
] as const;
export type Permission = (typeof permissions)[number];
export const grants = {
  SUPER_ADMIN: permissions,
  ADMIN: permissions,
  MANAGER: [
    "bookings.manage",
    "customers.manage",
    "photographers.manage",
    "galleries.manage",
  ],
  PHOTOGRAPHER: ["galleries.manage"],
  EDITOR: ["cms.manage", "media.manage", "galleries.manage"],
  ACCOUNTANT: ["invoices.manage", "payments.manage"],
  SUPPORT: ["customers.manage"],
  CUSTOMER: [],
} satisfies Record<string, readonly Permission[]>;
export type RoleName = keyof typeof grants;
export const roleNames = Object.keys(grants) as RoleName[];
export function workspaceSections(rights: readonly string[]) {
  const special: Record<string, Permission> = {
    "Activity Logs": "audit_logs.read",
    "Website Settings": "settings.manage",
    Bookings: "bookings.manage",
    Invoices: "invoices.manage",
    Payslips: "payments.manage",
    "Media Library": "media.manage",
    "Photography Gallery": "galleries.manage",
  };
  return groups
    .flatMap(([, ...items]) => items)
    .filter((s) => {
      if (s === "Dashboard" || s === "My Profile") return true;
      return rights.includes(
        special[s] ??
          (groups[2].includes(s) ? "customers.manage" : "cms.manage"),
      );
    });
}
