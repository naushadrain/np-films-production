/** Transactional security mail. Secrets remain server-side; messages contain only fixed copy and generated links. */
import "server-only";
import { readAuthEnvironment } from "../../config/auth-env";
const copy = {
  verify: [
    "Verify your email",
    "Confirm the email address for your NP Films studio account.",
  ],
  reset: [
    "Reset your password",
    "Choose a new password for your studio account.",
  ],
  invite: [
    "Accept studio invitation",
    "You have been invited to the NP Films studio workspace.",
  ],
  password: [
    "Password changed",
    "Your studio password changed. Contact your administrator if you did not make this change.",
  ],
  security: [
    "Account security changed",
    "Your studio security settings changed. Review your devices and contact your administrator if this was unexpected.",
  ],
} as const;
export async function sendAuthMail(
  to: string,
  kind: keyof typeof copy,
  url?: string,
) {
  const env = readAuthEnvironment();
  if (url && new URL(url).origin !== env.BETTER_AUTH_URL)
    throw new Error("Invalid email destination");
  const [subject, description] = copy[kind];
  if (!env.RESEND_API_KEY || !env.AUTH_EMAIL_FROM) {
    // Development only (production requires mail settings): show the message instead of sending it.
    console.info(
      "[dev mail] To: " + to + " | " + subject + (url ? " | " + url : ""),
    );
    return;
  }
  const link = url?.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.AUTH_EMAIL_FROM,
      to: [to],
      subject: "NP Films · " + subject,
      text: description + (url ? "\n" + url : ""),
      html:
        '<main style="max-width:520px;margin:auto;padding:32px;font:16px/1.6 Arial;color:#211f20"><strong>NP Films Production</strong><h1>' +
        subject +
        "</h1><p>" +
        description +
        "</p>" +
        (link
          ? '<a style="background:#211f20;color:white;padding:12px 18px;display:inline-block" href="' +
            link +
            '">' +
            subject +
            "</a>"
          : "") +
        "</main>",
    }),
  });
  if (!response.ok) throw new Error("Security email unavailable");
}
