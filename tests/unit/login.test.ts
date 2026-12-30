import { betterAuth } from "better-auth";
import { beforeAll, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/[...all]/route";

const origin = "http://localhost:3000";
const secret = "test-only-secret-for-an-isolated-login";
const email = "member@example.invalid";
const password = "  example password  ";

// Use Better Auth's in-memory adapter and keep all mail and counters local.
const verificationTokens = new Map<string, string>();
const auth = betterAuth({
  baseURL: origin,
  secret,
  telemetry: { enabled: false },
  logger: { disabled: true },
  emailAndPassword: { enabled: true, requireEmailVerification: true },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, token }) => {
      verificationTokens.set(user.email, token);
    },
  },
});
const withinLimit = vi.hoisted(() => vi.fn(async () => true));
vi.mock("@/lib/auth/server", () => ({ getAuth: () => auth }));
vi.mock("@/db/auth-client", () => ({ authDb: () => ({}) }));
vi.mock("@/lib/auth/store", () => ({ withinLimit }));
vi.mock("@/config/auth-env", () => ({
  readAuthEnvironment: () => ({ BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: secret }),
}));

beforeAll(async () => {
  await auth.api.signUpEmail({ body: { name: "Member", email, password } });
});

function signIn(address: string, input: string) {
  return POST(
    new Request(origin + "/api/auth/sign-in/email", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ email: address, password: input }),
    }),
  );
}

it("gives the same guidance for unknown emails and incorrect passwords", async () => {
  const unknown = await signIn("unknown@example.invalid", password);
  const incorrect = await signIn(email, password.trim());
  expect(unknown.status).toBe(401);
  expect(incorrect.status).toBe(401);
  const body = await incorrect.json();
  expect(body).toEqual({ error: expect.stringContaining("Incorrect email or password") });
  expect(await unknown.json()).toEqual(body);
});

it("normalizes the email for throttling and login, preserving password spaces", async () => {
  const response = await signIn("  MEMBER@example.invalid ", password);
  expect(withinLimit).toHaveBeenLastCalledWith({}, secret, "login:" + email, 12, 300000);
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: expect.stringContaining("Verify your email") });
});

it("forwards the session cookie without exposing tokens after verification", async () => {
  const address = "verified@example.invalid";
  await auth.api.signUpEmail({ body: { name: "Verified", email: address, password } });
  await auth.api.verifyEmail({ query: { token: verificationTokens.get(address)! } });
  const response = await signIn(" " + address.toUpperCase() + " ", password);
  expect(response.status).toBe(200);
  expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  expect(await response.json()).toEqual({});
});

it("keeps internal failures private and distinguishes them from bad credentials", async () => {
  vi.spyOn(auth, "handler").mockResolvedValueOnce(
    Response.json({ message: "private details", token: "private token" }, { status: 500 }),
  );
  const response = await signIn(email, password);
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({
    error: "Authentication is temporarily unavailable. Try again later.",
  });
});
