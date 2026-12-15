import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";

export function receiptKey() {
  const key = process.env.RECEIPT_KEY;
  if (key) return /^[a-f0-9]{64}$/i.test(key) ? Buffer.from(key, "hex") : null;
  const secret = process.env.BETTER_AUTH_SECRET;
  return secret && secret.length >= 32
    ? createHmac("sha256", secret)
        .update("np-films/inquiry-receipt/v1")
        .digest()
    : null;
}

export function inquirySettings() {
  const address = process.env.SITE_URL || process.env.BETTER_AUTH_URL;
  const url = address && URL.canParse(address) ? new URL(address) : null;
  const loopback =
    !!url && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const localDevelopment = process.env.NODE_ENV === "development" && loopback;
  const verify =
    !!process.env.TURNSTILE_SECRET &&
    !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const localWithoutKeys =
    localDevelopment &&
    !process.env.TURNSTILE_SECRET &&
    !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  return {
    origin: url?.origin,
    verify,
    enabled: Boolean(
      (url?.protocol === "https:" || localDevelopment) &&
      (verify || localWithoutKeys) &&
      process.env.DATABASE_URL &&
      receiptKey(),
    ),
  };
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
  const cipher = createCipheriv("aes-256-gcm", receiptKey()!, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(data), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString(
    "base64url",
  );
}
export function openReceipt(token?: string): Receipt | null {
  const key = receiptKey();
  if (!token || !key) return null;
  try {
    const bytes = Buffer.from(token, "base64url");
    const decoder = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
    decoder.setAuthTag(bytes.subarray(12, 28));
    const data = JSON.parse(
      Buffer.concat([
        decoder.update(bytes.subarray(28)),
        decoder.final(),
      ]).toString(),
    ) as Receipt;
    return data.expires > Date.now() ? data : null;
  } catch {
    return null;
  }
}
