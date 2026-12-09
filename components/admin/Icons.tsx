const paths = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  chart: "M3 3v17h18 M7 15l4-5 4 2 6-8",
  image: "M3 4h18v16H3z M3 17l6-7 5 5 3-3 4 4 M16 8h.01",
  film: "M3 4h18v16H3z M7 4v16 M17 4v16 M3 9h4 M3 15h4 M17 9h4 M17 15h4",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  calendar: "M3 6h18v15H3z M3 11h18 M7 3v5 M17 3v5",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2",
  settings: "M4 7h9m4 0h3 M4 17h3m4 0h9 M13 4v6 M8 14v6",
  page: "M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6",
  folder: "M3 6h7l2 2h9v12H3z",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M15 15l6 6",
  plus: "M12 5v14 M5 12h14",
  bell: "M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20q2 2 4 0",
  moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z",
  link: "M14 3h7v7 M21 3l-11 11 M10 5H4v15h15v-6",
  menu: "M3 5h18v14H3z M9 5v14",
  down: "M6 9l6 6 6-6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  logout: "M10 4H4v16h6 M10 12h11m-5-5 5 5-5 5",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v6l4 2",
  globe:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3q-8 9 0 18 8-9 0-18",
  check: "M3 12l6 6L21 5",
  layers: "M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5",
  close: "M5 5l14 14 M19 5L5 19",
  camera: "M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
};
export type IconName = keyof typeof paths;
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function sectionIcon(name: string): IconName {
  const icons: Record<string, IconName> = {
    Dashboard: "grid",
    Analytics: "chart",
    Portfolio: "folder",
    "Photography Gallery": "camera",
    "Cinematic Films": "film",
    "Client Inquiries": "mail",
    Bookings: "calendar",
    Clients: "user",
    "Contact Messages": "mail",
    "Media Library": "image",
    "Users & Roles": "user",
    "My Profile": "user",
    "Activity Logs": "clock",
    "Website Settings": "settings",
    "Social Media Links": "globe",
    Packages: "layers",
  };
  return icons[name] ?? "page";
}
