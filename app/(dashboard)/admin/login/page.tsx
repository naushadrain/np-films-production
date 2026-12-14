import Image from "next/image";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Admin login | NP Films Production" };

export default function AdminLoginPage() {
  return (
    <div className="admin-login">
      <figure className="login-print">
        <Image src="/home/arati-rabin.webp" alt="Rabin kissing Arati on the forehead" fill sizes="(max-width: 720px) 92vw, (max-width: 1150px) 46vw, 510px" />
        <figcaption>Arati <em>&amp;</em> Rabin</figcaption>
      </figure>
      <section className="admin-login-panel" aria-labelledby="login-heading">
        <p className="admin-label">Studio access</p>
        <h1 id="login-heading">Studio <em>sign in.</em></h1>
        <p className="admin-muted">Enter your credentials to open the studio workspace.</p>
        <LoginForm />
      </section>
    </div>
  );
}
