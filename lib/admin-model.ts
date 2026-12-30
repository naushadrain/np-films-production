export const roles = [
  "Super Admin",
  "Content Manager",
  "Booking Manager",
] as const;
export type Role = (typeof roles)[number];
export const groups = [
  ["Overview", "Dashboard", "Analytics"],
  [
    "Content Management",
    "Home Page",
    "About Us",
    "Portfolio",
    "Photography Gallery",
    "Cinematic Films",
    "Services",
    "Experience",
    "Packages",
    "Testimonials",
    "Blog & Stories",
  ],
  [
    "Client Management",
    "Client Inquiries",
    "Bookings",
    "Invoices",
    "Payslips",
    "Clients",
    "Contact Messages",
  ],
  [
    "Website Management",
    "Media Library",
    "Header & Navigation",
    "Footer Management",
    "SEO Management",
    "Social Media Links",
  ],
  [
    "Administration",
    "Activity Logs",
    "Website Settings",
    "My Profile",
  ],
];
export function allowed(role: Role, section: string) {
  if (section === "Invoices" || section === "Payslips") return false; // No financial data in the sample workspace.
  if (!groups.some(([, ...items]) => items.includes(section))) return false;
  if (role === "Super Admin" || ["Dashboard", "My Profile"].includes(section))
    return true;
  return role === "Booking Manager"
    ? groups[2].slice(1).includes(section)
    : [...groups[0], ...groups[1], ...groups[3]].includes(section);
}
export const editable = [
  ...groups[1].slice(1),
  ...groups[3].slice(2),
  "Website Settings",
];
export type Draft = {
  archived?: boolean;
  id: string;
  section: string;
  title: string;
  body: string;
  date: string;
};
