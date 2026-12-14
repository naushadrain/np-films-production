"use client";
/** Accessible credential forms. Recovery tokens live in URL fragments and memory, never persistent browser storage. */
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Result } from "@/app/(dashboard)/admin/account-actions";

export function PasswordField({
  name = "password",
  label = "Password",
  newPassword = false,
}: {
  name?: string;
  label?: string;
  newPassword?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label>
      {label}
      <span className="admin-password auth-password">
        <input
          name={name}
          required
          minLength={newPassword ? 12 : 1}
          maxLength={128}
          type={visible ? "text" : "password"}
          autoComplete={newPassword ? "new-password" : "current-password"}
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  );
}
export function FragmentToken() {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (field.current && location.hash) {
      field.current.value = location.hash.slice(1);
      history.replaceState(null, "", location.pathname + location.search);
    }
  }, []);
  return <input ref={field} type="hidden" name="token" />;
}
export function ActionForm({
  action,
  submit,
  children,
}: {
  action: (previous: Result, data: FormData) => Promise<Result>;
  submit: string;
  children?: ReactNode;
}) {
  const [state, send, busy] = useActionState(action, {
    ok: false,
    message: "",
  });
  return (
    <form action={send} className="admin-form">
      {children}
      <button className="admin-submit" disabled={busy}>
        {busy ? "Please wait…" : submit}
      </button>
      {state.message && (
        <p role={state.ok ? "status" : "alert"}>{state.message}</p>
      )}
    </form>
  );
}

interface Reply {
  error?: string;
  url?: string;
  twoFactorRedirect?: boolean;
  totpURI?: string;
  backupCodes?: string[];
}
export function AuthForm({
  endpoint,
  submit,
  children,
  success,
  onSuccess,
}: {
  endpoint: string;
  submit: string;
  children?: ReactNode;
  success?: string;
  onSuccess?: string;
}) {
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const [qr, setQr] = useState(""),
    [codes, setCodes] = useState<string[]>([]);
  const router = useRouter();
  return (
    <form
      className="admin-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget,
          body: Record<string, string | boolean> = {};
        for (const [name, value] of new FormData(form))
          if (typeof value === "string")
            body[name] = name === "trustDevice" ? value === "on" : value;
        setBusy(true);
        setNotice("");
        setError("");
        setCodes([]);
        setQr("");
        try {
          const response = await fetch("/api/auth/" + endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const data: Reply = await response.json();
          if (!response.ok) throw Error(data.error || "Request failed.");
          if (data.twoFactorRedirect) {
            router.push("/admin/two-factor");
            return;
          }
          if (endpoint === "sign-in/social" && data.url) {
            location.assign(data.url);
            return;
          }
          if (onSuccess) {
            location.assign(onSuccess);
            return;
          }
          if (data.totpURI) {
            const { toDataURL } = await import("qrcode");
            setQr(await toDataURL(data.totpURI, { width: 220, margin: 2 }));
          }
          setCodes(data.backupCodes ?? []);
          setNotice(success ?? "Saved.");
          form.reset();
        } catch (e) {
          setError(e instanceof Error ? e.message : "Request failed.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <button className="admin-submit" type="submit" disabled={busy}>
        {busy ? "Please wait…" : submit}
      </button>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {qr && (
        <Image
          unoptimized
          src={qr}
          width={220}
          height={220}
          alt="Scan this setup code with your authenticator app"
        />
      )}
      {codes.length > 0 && (
        <div>
          <strong>Save these single-use recovery codes privately.</strong>
          <ul>
            {codes.map((code) => (
              <li key={code}>
                <code>{code}</code>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              setQr("");
              setCodes([]);
            }}
          >
            Hide setup details
          </button>
        </div>
      )}
    </form>
  );
}
export function EmailField() {
  return (
    <label>
      Email address
      <input
        name="email"
        type="email"
        maxLength={254}
        required
        autoComplete="username"
      />
    </label>
  );
}
export function Challenge({
  destination = "/admin/dashboard",
  trust = false,
}: {
  destination?: string;
  trust?: boolean;
}) {
  const [backup, setBackup] = useState(false);
  return (
    <>
      <AuthForm
        key={String(backup)}
        endpoint={
          backup ? "two-factor/verify-backup-code" : "two-factor/verify-totp"
        }
        submit="Verify code"
        onSuccess={destination}
      >
        <label>
          {backup ? "Backup code" : "Six-digit authenticator code"}
          <input
            name="code"
            autoComplete="one-time-code"
            inputMode={backup ? "text" : "numeric"}
            pattern={backup ? undefined : "[0-9]{6}"}
            required
            maxLength={backup ? 80 : 6}
          />
        </label>
        {trust && (
          <label>
            <input type="checkbox" name="trustDevice" /> Trust this device
          </label>
        )}
      </AuthForm>
      <button
        className="preview-link"
        type="button"
        onClick={() => setBackup(!backup)}
      >
        {backup ? "Use an authenticator code" : "Use a backup code"}
      </button>
    </>
  );
}
export function LoginFields({ google }: { google: boolean }) {
  return (
    <>
      <AuthForm
        endpoint="sign-in/email"
        submit="Sign in →"
        onSuccess="/admin/dashboard"
      >
        <EmailField />
        <PasswordField />
      </AuthForm>
      {google && (
        <AuthForm endpoint="sign-in/social" submit="Continue with Google">
          <input type="hidden" name="provider" value="google" />
        </AuthForm>
      )}
      <div className="auth-links">
        <Link href="/admin/forgot-password">Forgot password?</Link>
        <Link href="/admin/resend-verification">Resend verification</Link>
        <Link href="/admin/preview">Explore studio preview ↗</Link>
      </div>
    </>
  );
}
