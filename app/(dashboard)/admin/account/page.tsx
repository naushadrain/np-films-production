/** Private profile and device management. Browser receives device IDs and labels only. */
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { and, desc, eq, gt } from "drizzle-orm";
import { principal } from "@/lib/auth/access";
import { authDb } from "@/db/auth-client";
import { session } from "@/db/schema";
import {
  ActionForm,
  AuthForm,
  Challenge,
  PasswordField,
} from "@/components/auth/Forms";
import { saveProfile, revokeDevices } from "../account-actions";
import { logout } from "../actions";
import { SessionRenewal } from "@/components/auth/SessionRenewal";

function Enrollment() {
  return (
    <>
      <AuthForm
        endpoint="two-factor/enable"
        submit="Set up authenticator"
        success="Scan the QR code, save your backup codes, then verify a six-digit code below."
      >
        <PasswordField />
      </AuthForm>
      <Challenge />
    </>
  );
}

async function Account() {
  const actor = await principal();
  if (!actor) redirect("/admin/login");
  if (actor.needsFactor && actor.user.twoFactorEnabled)
    redirect("/admin/two-factor");
  if (actor.needsFactor)
    return (
      <section className="auth-card">
        <SessionRenewal />
        <p className="admin-label">Studio security</p>
        <h1>Set up two-factor authentication</h1>
        <p>Verify an authenticator before opening your staff workspace.</p>
        <Enrollment />
        <form action={logout}>
          <button className="preview-link">Sign out</button>
        </form>
      </section>
    );
  const devices = await authDb()
    .select({
      id: session.id,
      agent: session.userAgent,
      created: session.createdAt,
    })
    .from(session)
    .where(
      and(eq(session.userId, actor.user.id), gt(session.expiresAt, new Date())),
    )
    .orderBy(desc(session.createdAt));
  return (
    <section className="auth-card">
      <SessionRenewal />
      <p className="admin-label">Studio account</p>
      <h1>Account &amp; security</h1>
      <p>{actor.user.email}</p>
      <h2>Authenticator</h2>
      {!actor.user.twoFactorEnabled && <Enrollment />}
      {actor.user.twoFactorEnabled && (
        <>
          <h2>Backup codes</h2>
          <AuthForm
            endpoint="two-factor/generate-backup-codes"
            submit="Replace backup codes"
          >
            <PasswordField />
          </AuthForm>
          <h2>Disable authenticator</h2>
          <AuthForm
            endpoint="two-factor/disable"
            submit="Disable two-factor authentication"
            onSuccess="/admin/account"
          >
            <PasswordField />
          </AuthForm>
        </>
      )}
      <h2>Profile</h2>
      <ActionForm action={saveProfile} submit="Save profile">
        <label>
          Name
          <input
            name="name"
            required
            defaultValue={actor.user.name}
            maxLength={100}
          />
        </label>
        <label>
          Phone number
          <input
            type="tel"
            name="phone"
            defaultValue={actor.user.phone ?? ""}
            maxLength={32}
          />
        </label>
      </ActionForm>
      <h2>Password</h2>
      <AuthForm
        endpoint="change-password"
        submit="Change password"
        success="Password changed. Other sessions were revoked."
      >
        <PasswordField name="currentPassword" label="Current password" />
        <PasswordField
          newPassword
          name="newPassword"
          label="New password (12 or more characters)"
        />
      </AuthForm>
      <h2>Active sessions</h2>
      <ActionForm action={revokeDevices} submit="Revoke selected sessions">
        <label>
          Device
          <select name="device">
            {devices.map((d) => (
              <option value={d.id} key={d.id}>
                {d.id === actor.sessionId ? "This device" : "Device"} ·{" "}
                {d.agent?.slice(0, 90) || "Unknown browser"} ·{" "}
                {d.created.toISOString().slice(0, 10)}
              </option>
            ))}
            <option value="all">All sessions and trusted devices</option>
          </select>
        </label>
        <PasswordField />
      </ActionForm>
      <div className="auth-links">
        {actor.rights.length > 0 && (
          <Link href="/admin/dashboard">Studio dashboard</Link>
        )}
        <form action={logout}>
          <button>Sign out</button>
        </form>
      </div>
    </section>
  );
}
export default function AccountPage() {
  return (
    <Suspense>
      <Account />
    </Suspense>
  );
}
