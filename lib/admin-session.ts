import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { roles, type Role } from "./admin-model";

type Account = { email: string; role: Role; salt: string; hash: string };
const derive = promisify(scrypt);
const cookie = "np_admin_session";
const attempts = new Map<string, { count: number; until: number }>();
let activeChecks = 0;

function accounts(): Account[] {
  try {
    const data: unknown = JSON.parse(process.env.NP_ADMIN_ACCOUNTS ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter(
      (a) =>
        a &&
        typeof a.email === "string" &&
        roles.includes(a.role) &&
        /^[a-f0-9]{32}$/i.test(a.salt) &&
        /^[a-f0-9]{128}$/i.test(a.hash),
    );
  } catch {
    return [];
  }
}
function signature(payload: string, account: Account) {
  const secret = process.env.NP_ADMIN_SECRET;
  if (!secret || secret.length < 32) return null;
  return createHmac("sha256", secret)
    .update(payload + "." + account.hash)
    .digest("hex");
}
export async function authenticate(email: string, password: string) {
  if (!password || password.length > 256 || email.length > 254) return false;
  const account = accounts().find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase(),
  );
  const bucket = account?.email ?? "unrecognized";
  const now = Date.now();
  const previous = attempts.get(bucket);
  const window =
    previous && previous.until > now
      ? previous
      : { count: 0, until: now + 300000 };
  if (window.count >= 10 || activeChecks >= 4) return false;
  attempts.set(bucket, window);
  window.count++;
  activeChecks++;
  let key: Buffer;
  try {
    key = (await derive(
      password,
      account?.salt ?? "0".repeat(32),
      64,
    )) as Buffer;
  } finally {
    activeChecks--;
  }
  if (!account || !timingSafeEqual(key, Buffer.from(account.hash, "hex")))
    return false;
  attempts.delete(bucket);
  const expires = Date.now() + 8 * 3600000;
  const payload = Buffer.from(
    JSON.stringify([account.email, expires, randomBytes(16).toString("hex")]),
  ).toString("base64url");
  const mac = signature(payload, account);
  if (!mac) return false;
  (await cookies()).set(cookie, payload + "." + mac, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: 8 * 3600,
  });
  return true;
}
export async function session() {
  const value = (await cookies()).get(cookie)?.value;
  if (!value) return null;
  try {
    const [payload, mac] = value.split(".");
    const [email, expiry] = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    );
    const account = accounts().find((a) => a.email === email);
    if (
      !account ||
      !Number.isFinite(expiry) ||
      expiry <= Date.now() ||
      !/^[a-f0-9]{64}$/.test(mac)
    )
      return null;
    const expected = signature(payload, account);
    if (!expected || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected)))
      return null;
    return { email: account.email, role: account.role };
  } catch {
    return null;
  }
}
export async function clearSession() {
  (await cookies()).set(cookie, "", { path: "/admin", maxAge: 0 });
}
