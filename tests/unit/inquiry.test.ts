import { afterEach, expect, it, vi } from "vitest";
import { bookingFields, contactFields, validate } from "../../config/inquiry";
import { services } from "../../config/editorial";
import { inquirySettings, openReceipt, seal } from "../../lib/inquiries";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

const answers = {
  service: services[0].name,
  name: "Test Client",
  phone: "+1 (202) 555-0123",
  email: "studio@example.invalid",
  location: "Dallas",
  date: "2030-05-12",
  consultDate: "2030-05-10",
  consultTime: "11:30",
  method: "Email",
  message: "A portrait session",
};

it("accepts both forms and checks event order, calendar validity, and Dallas local time", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2030-05-10T16:00:00Z"));
  expect(validate(bookingFields, answers)).toEqual({});
  expect(validate(contactFields, answers)).toEqual({});
  expect(
    validate(bookingFields, { ...answers, consultTime: "10:00" }),
  ).toHaveProperty("consultTime");
  expect(
    validate(bookingFields, { ...answers, consultDate: "2030-05-13" }),
  ).toHaveProperty("consultDate");
  expect(
    validate(bookingFields, { ...answers, date: "2030-06-31" }),
  ).toHaveProperty("date");
});

it("rejects missing contact details, invalid choices, and negative amounts", () => {
  const errors = validate(contactFields, {
    ...answers,
    email: "wrong",
    phone: "++",
    message: " ",
    service: "unknown",
    budget: "-1",
  });
  for (const field of ["email", "phone", "message", "service", "budget"])
    expect(errors).toHaveProperty(field);
});

it("requires a complete Turnstile configuration outside local development", () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  vi.stubEnv("DATABASE_URL", "postgres://example.invalid/test");
  vi.stubEnv("BETTER_AUTH_SECRET", "a".repeat(32));
  vi.stubEnv("RECEIPT_KEY", "");
  vi.stubEnv("TURNSTILE_SECRET", "");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
  expect(inquirySettings()).toMatchObject({ enabled: true, verify: false });
  vi.stubEnv("SITE_URL", "https://studio.example");
  expect(inquirySettings().enabled).toBe(false);
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("TURNSTILE_SECRET", "test-secret");
  expect(inquirySettings().enabled).toBe(false);
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");
  expect(inquirySettings()).toMatchObject({ enabled: true, verify: true });
});

it("opens a private receipt with the same key and rejects expired or altered receipts", () => {
  vi.stubEnv("RECEIPT_KEY", "ab".repeat(32));
  const receipt = {
    reference: "test",
    name: "Test",
    service: "Portraits",
    date: "2030-05-10",
    time: "12:30",
    expires: Date.now() + 60000,
  };
  const token = seal(receipt);
  expect(openReceipt(token)).toEqual(receipt);
  expect(openReceipt("invalid" + token)).toBeNull();
  expect(openReceipt(seal({ ...receipt, expires: 0 }))).toBeNull();
});
