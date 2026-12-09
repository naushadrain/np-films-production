import Link from "next/link";
import "./admin.css";

export const metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="studio-admin">
      <header className="admin-bar">
        <Link href="/" className="admin-brand">
          NP Films <span>Production</span>
        </Link>
        <span className="admin-label">Studio workspace</span>
      </header>
      {children}
    </div>
  );
}
