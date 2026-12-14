import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Admin login | NP Films Production" };

export default function AdminLoginPage() {
  return (
    <div className="admin-login">
      <Image className="admin-login-backdrop" src="/home/arati-rabin.webp" alt="" fill priority sizes="100vw" />
      <section className="admin-login-card" aria-labelledby="login-heading">
        <Link href="/" className="admin-login-brand" aria-label={`${site.name} website`}>
          <Image src={site.logo.src} width={site.logo.width} height={site.logo.height} alt={site.name} />
        </Link>
        <p className="admin-label">Studio access</p>
        <h1 id="login-heading">Welcome <em>back.</em></h1>
        <p className="admin-muted">Sign in to open the studio workspace.</p>
        <LoginForm />
        <Link href="/" className="admin-login-back">
          <span aria-hidden="true">←</span> Back to website
        </Link>
      </section>
    </div>
  );
}
