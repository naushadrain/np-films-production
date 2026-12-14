/** Public account recovery, invitation and second-factor screens share the studio form design. */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ActionForm,
  AuthForm,
  Challenge,
  EmailField,
  FragmentToken,
  PasswordField,
} from "@/components/auth/Forms";
import { acceptInvitation, verifyMailbox } from "../account-actions";
const headings = {
  invitation: "Accept your invitation",
  "forgot-password": "Forgot password",
  "reset-password": "Choose a new password",
  "verify-email": "Verify your email",
  "resend-verification": "Resend verification",
  "two-factor": "Verify your sign-in",
};
export function generateStaticParams() {
  return Object.keys(headings).map((flow) => ({ flow }));
}
async function Screen({ params }: { params: Promise<{ flow: string }> }) {
  const { flow } = await params;
  if (!Object.hasOwn(headings, flow)) notFound();
  return (
    <section className="auth-card">
      <p className="admin-label">Studio access</p>
      <h1>{headings[flow as keyof typeof headings]}</h1>
      {flow === "invitation" && (
        <ActionForm action={acceptInvitation} submit="Create account">
          <FragmentToken />
          <label>
            Your name
            <input name="name" required maxLength={100} autoComplete="name" />
          </label>
          <PasswordField
            newPassword
            label="Create password (12 or more characters)"
          />
        </ActionForm>
      )}
      {flow === "verify-email" && (
        <ActionForm action={verifyMailbox} submit="Confirm email address">
          <FragmentToken />
        </ActionForm>
      )}
      {flow === "forgot-password" && (
        <AuthForm
          endpoint="request-password-reset"
          submit="Send reset email"
          success="If your account is eligible, check your inbox for a reset link."
        >
          <EmailField />
        </AuthForm>
      )}
      {flow === "resend-verification" && (
        <AuthForm
          endpoint="send-verification-email"
          submit="Send verification"
          success="If verification is available, check your inbox."
        >
          <EmailField />
        </AuthForm>
      )}
      {flow === "reset-password" && (
        <AuthForm
          endpoint="reset-password"
          submit="Reset password"
          success="Password updated. Sign in with your new password."
        >
          <FragmentToken />
          <PasswordField
            newPassword
            name="newPassword"
            label="New password (12 or more characters)"
          />
        </AuthForm>
      )}
      {flow === "two-factor" && <Challenge trust />}
      <Link className="preview-link" href="/admin/login">
        Back to sign in
      </Link>
    </section>
  );
}
export default function FlowPage(props: { params: Promise<{ flow: string }> }) {
  return (
    <Suspense>
      <Screen {...props} />
    </Suspense>
  );
}
