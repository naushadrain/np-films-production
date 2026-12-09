import { randomBytes, scryptSync } from "node:crypto";

const [email, role] = process.argv.slice(2);
if (
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? "") ||
  !["Super Admin", "Content Manager", "Booking Manager"].includes(role)
) {
  console.error(
    'Usage: node scripts/create-admin-account.mjs name@example.com "Super Admin"',
  );
  process.exit(1);
}
const password = randomBytes(24).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");
console.log(
  "Store the generated sign-in password in your password manager:",
  password,
);
console.log("Account record for NP_ADMIN_ACCOUNTS:");
console.log(JSON.stringify({ email, role, salt, hash }));
