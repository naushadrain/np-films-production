"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { login } from "../actions";

export function LoginForm() {
  const [visible, setVisible] = useState(false);
  const [error, action, pending] = useActionState(login, "");

  return (
    <form className="admin-form" action={action}>
      <label htmlFor="admin-email">Email address</label>
      <input
        id="admin-email"
        name="email"
        type="email"
        autoComplete="username"
        required
      />
      <label htmlFor="admin-password">Password</label>
      <div className="admin-password">
        <input
          id="admin-password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          required
        />
        <button
          type="button"
          aria-controls="admin-password"
          onClick={() => setVisible(!visible)}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="admin-submit" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span>
      </button>
      <Link className="preview-link" href="/admin/preview">
        Explore studio preview
      </Link>
    </form>
  );
}
