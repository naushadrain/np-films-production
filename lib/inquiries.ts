import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function formsEnabled() {
  if (!process.env.SITE_URL) return false;
  const url = new URL(process.env.SITE_URL);
  const secureOrigin =
    url.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return (
    secureOrigin &&
    Boolean(
      process.env.RESEND_API_KEY &&
      process.env.STUDIO_INBOX &&
      process.env.INQUIRY_FROM &&
      process.env.TURNSTILE_SECRET &&
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
      /^[a-f0-9]{64}$/i.test(process.env.RECEIPT_KEY ?? ""),
    )
  );
}
export type Receipt = {
  reference: string;
  name: string;
  service: string;
  date: string;
  time: string;
  expires: number;
};
export function seal(data: Receipt) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(process.env.RECEIPT_KEY!, "hex"), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}
export function openReceipt(token?: string): Receipt | null {
  if (!token || !process.env.RECEIPT_KEY) return null;
  try {
    const bytes = Buffer.from(token, "base64url");
    const decoder = createDecipheriv(
      "aes-256-gcm",
      Buffer.from(process.env.RECEIPT_KEY, "hex"),
      bytes.subarray(0, 12),
    );
    decoder.setAuthTag(bytes.subarray(12, 28));
    const data = JSON.parse(
      Buffer.concat([decoder.update(bytes.subarray(28)), decoder.final()]).toString(),
    ) as Receipt;
    return data.expires > Date.now() ? data : null;
  } catch {
    return null;
  }
}
