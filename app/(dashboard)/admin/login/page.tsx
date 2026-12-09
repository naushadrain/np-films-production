import { LoginForm } from "./LoginForm";

export const metadata = { title: "Admin login | NP Films Production" };

export default function AdminLoginPage() {
  return (
    <div className="admin-login">
      <section className="admin-login-panel">
        <p className="admin-label">Studio access</p>
        <h1>Admin sign in</h1>
        <p className="admin-muted">Sign in to manage your studio workspace.</p>
        <LoginForm />
      </section>
    </div>
  );
}
