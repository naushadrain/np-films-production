"use client";

import { useRef, useState } from "react";
import { createUsers, type Result } from "@/app/(dashboard)/admin/account-actions";
import { PasswordField } from "@/components/auth/Forms";
import { batchSize } from "@/lib/auth/new-users";
import { roleNames } from "@/lib/auth/policy";

export function AddUsers({ grants }: { grants: { role: string; right: string }[] }) {
  const next = useRef(1);
  const [rows, setRows] = useState([{ id: 0, role: "" }]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>();
  return (
    <form
      className="admin-form add-users"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget;
        const data = new FormData(form);
        setBusy(true);
        setResult(undefined);
        try {
          const reply = await createUsers(data);
          setResult(reply);
          if (reply.ok) {
            form.reset();
            setRows([{ id: next.current++, role: "" }]);
          }
        } catch {
          setResult({
            ok: false,
            message: "Unable to confirm creation. Refresh the directory before retrying.",
          });
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3>Add users</h3>
      <p className="cms-note">
        Use at least 12 characters per password. Each user must verify their email before signing
        in.
      </p>
      {rows.map(({ id, role }, i) => (
        <fieldset key={id} disabled={busy}>
          <legend>User {i + 1}</legend>
          <label>
            Email
            <input type="email" name="email" required maxLength={254} autoComplete="off" />
          </label>
          <PasswordField newPassword name="newPassword" label="New user password" />
          <label>
            Role
            <select
              name="role"
              required
              value={role}
              onChange={(e) => {
                const value = e.target.value;
                setRows(rows.map((row) => (row.id === id ? { id, role: value } : row)));
              }}
            >
              <option value="">Select role</option>
              {roleNames
                .filter((r) => r !== "SUPER_ADMIN")
                .map((r) => (
                  <option key={r}>{r}</option>
                ))}
            </select>
          </label>
          {rows.length > 1 && (
            <button
              className="outline-btn danger"
              type="button"
              onClick={() => setRows(rows.filter((row) => row.id !== id))}
            >
              Remove row
            </button>
          )}
          {role && (
            <p className="cms-note">
              Access ·{" "}
              {grants
                .filter((g) => g.role === role)
                .map((g) => g.right)
                .join(", ") || "Account only"}
            </p>
          )}
        </fieldset>
      ))}
      <button
        className="outline-btn"
        type="button"
        disabled={busy || rows.length >= batchSize}
        onClick={() => setRows([...rows, { id: next.current++, role: "" }])}
      >
        + Add another user
      </button>
      <PasswordField label="Confirm your superadmin password" />
      <button className="primary" disabled={busy}>
        {busy
          ? "Creating…"
          : rows.length === 1
            ? "Create user"
            : "Create " + rows.length + " users"}
      </button>
      {result && <p role={result.ok ? "status" : "alert"}>{result.message}</p>}
    </form>
  );
}
