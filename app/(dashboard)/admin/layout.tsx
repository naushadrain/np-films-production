import "./admin.css";

export const metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="studio-admin">
      {children}
    </div>
  );
}
