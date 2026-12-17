import { it, expect, vi } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { calculate, content, summary, type Book } from "@/lib/invoices/model";
import { message } from "@/lib/invoices/mail";
import { GET, POST, PATCH } from "@/app/api/admin/invoices/route";
import { GET as pdf } from "@/app/api/admin/invoices/pdf/route";
const mocks = vi.hoisted(() => ({ actor: vi.fn(), send: vi.fn() }));
vi.mock("@/lib/auth/access", () => ({ principal: mocks.actor }));
vi.mock("@/config/auth-env", () => ({
  readAuthEnvironment: () => ({ BETTER_AUTH_URL: "https://example.org" }),
}));
vi.mock("@/lib/content", () => ({ studioMedia: async () => [] }));
vi.mock("@/lib/website-settings", () => ({
  studioSettings: async () => ({
    values: { name: "NP Films", location: "Nepal" },
  }),
}));
vi.mock("@/lib/uploads", () => ({
  uploadedUrl: /^never$/,
  readMedia: vi.fn(),
}));
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail: mocks.send }) },
}));
const sample = {
  business: "NP Films",
  businessDetails: "Kathmandu, Nepal",
  customer: "Example Studio",
  customerEmail: "billing@example.com",
  customerDetails: "Lalitpur, Nepal",
  date: "2026-12-16",
  due: "2026-12-30",
  currency: "NPR",
  items: [
    { description: "Video editing", quantity: 2.5, rate: 2000 },
    { description: "Color grading", quantity: 1, rate: 1500 },
  ],
  discount: 500,
  tax: 13,
  paid: 2000,
  notes: "Please include the invoice number with your payment.",
} as const;
it("rounds each service and validates dates, limits and escaped mail", () => {
  const i = content.parse(sample);
  expect(calculate(i)).toMatchObject({
    subtotal: 650000,
    tax: 78000,
    total: 678000,
    balance: 478000,
    status: "Partially paid",
  });
  expect(
    calculate({
      ...i,
      items: [{ description: "x", quantity: 1.15, rate: 0.1 }],
    }).subtotal,
  ).toBe(12);
  for (const patch of [
    { items: [] },
    { paid: 6781 },
    { date: "2026-02-29" },
    { due: "2026-12-15" },
    { tax: 13.001 },
    { discount: 6501 },
    { customerEmail: "bad" },
    { items: [{ description: "x", quantity: 10000, rate: 10000000 }] },
  ])
    expect(content.safeParse({ ...i, ...patch }).success).toBe(false);
  const mail = message({ ...i, customer: "<A & B>" }, "INV-00001");
  expect(mail.html).toContain("&lt;A &amp; B&gt;");
  for (const body of [mail.text, mail.html]) {
    expect(body).toContain("6,780.00");
    expect(body).toContain("NPR 4,780.00");
  }
});
it("protects invoices and reconciles payments, retries, mail, PDF and trash", async () => {
  const dir = mkdtempSync(join(tmpdir(), "invoice-test-"));
  vi.stubEnv("INVOICE_DB_PATH", join(dir, "test.sqlite"));
  vi.stubEnv("SMTP_HOST", "localhost");
  vi.stubEnv("SMTP_FROM", "studio@example.org");
  const url = "https://example.org/api/admin/invoices";
  const read = () => GET(new Request(url));
  const write = (
    body: object,
    method = "POST",
    origin = "https://example.org",
  ) =>
    (method === "PATCH" ? PATCH : POST)(
      new Request(url, {
        method,
        headers: { origin },
        body: JSON.stringify(body),
      }),
    );
  const download = () => pdf(new Request(url + "/pdf?id=1"));
  const state = async (): Promise<Book> => (await read()).json();
  try {
    expect((await read()).status).toBe(401);
    mocks.actor.mockResolvedValue({ rights: [] });
    expect((await download()).status).toBe(403);
    mocks.actor.mockResolvedValue({ rights: ["invoices.manage"] });
    expect((await write(sample)).status).toBe(403);
    mocks.actor.mockResolvedValue({
      rights: ["invoices.manage", "payments.manage"],
    });
    expect(
      (await write(sample, "POST", "https://wrong.example.org")).status,
    ).toBe(403);
    expect((await write(sample)).status).toBe(201);
    const initial = await state();
    expect(initial.invoices[0].number).toBe("INV-00001");
    expect(summary(initial.invoices)).toEqual([
      ["NPR", { paid: 200000, balance: 478000, count: 1 }],
    ]);
    expect(
      summary([
        ...initial.invoices,
        { ...initial.invoices[0], currency: "USD", paid: 0 },
      ]),
    ).toEqual([
      ["NPR", { paid: 200000, balance: 478000, count: 1 }],
      ["USD", { paid: 0, balance: 678000, count: 1 }],
    ]);
    const defaults = {
      action: "settings",
      ...initial.settings,
      business: "New studio",
    };
    expect((await write({ ...defaults, logo: "/untrusted" })).status).toBe(400);
    expect((await write(defaults)).status).toBe(200);
    expect((await write(defaults)).status).toBe(409);
    expect((await state()).invoices[0].business).toBe(sample.business);
    const email = {
      id: 1,
      revision: 1,
      action: "email",
      confirmed: true,
      requestId: crypto.randomUUID(),
    };
    mocks.send.mockResolvedValue({ accepted: [sample.customerEmail] });
    expect((await write(email)).status).toBe(200);
    expect(mocks.send.mock.calls[0][0].text).toContain("NPR 4,780.00");
    expect((await write(email)).status).toBe(409);
    expect(
      (await write({ ...email, requestId: crypto.randomUUID() })).status,
    ).toBe(429);
    async function checkPdf(long = false) {
      const response = await download();
      expect(response.status).toBe(200);
      expect(response.headers.get("content-disposition")).toContain(
        "INV-00001.pdf",
      );
      const bytes = Buffer.from(await response.arrayBuffer());
      expect(
        bytes.toString("latin1").match(/\/Type \/Page\b/g)?.length,
      ).toBeGreaterThan(long ? 1 : 0);
      if (process.env.INVOICE_TEST_OUTPUT)
        writeFileSync(
          join(
            process.env.INVOICE_TEST_OUTPUT,
            long ? "long.pdf" : "sample.pdf",
          ),
          bytes,
        );
    }
    await checkPdf();
    const payment = {
      action: "payment",
      id: 1,
      revision: 1,
      requestId: crypto.randomUUID(),
      amount: 4780,
      kind: "Payment",
      date: sample.due,
      note: "Final",
    };
    expect((await write({ ...payment, amount: 4780.01 })).status).toBe(400);
    expect((await write(payment)).status).toBe(200);
    expect((await write(payment)).status).toBe(200);
    const paid = await state();
    expect(
      paid.invoices[0].history.filter((h) => h.kind === "Payment"),
    ).toHaveLength(1);
    expect(calculate(paid.invoices[0]).status).toBe("Paid");
    expect(summary(paid.invoices)).toEqual([
      ["NPR", { paid: 678000, balance: 0, count: 0 }],
    ]);
    const edit = { id: 1, revision: 2, content: { ...sample, paid: 0 } };
    expect((await write({ ...edit, revision: 1 }, "PATCH")).status).toBe(409);
    expect(
      (
        await write(
          { ...edit, content: { ...sample, currency: "USD" } },
          "PATCH",
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await write(
          {
            ...edit,
            content: {
              ...sample,
              items: Array.from({ length: 20 }, (_, n) => ({
                description: "सेवा " + n + " Video editing काठमाडौं ".repeat(15),
                quantity: 1,
                rate: 1000,
              })),
            },
          },
          "PATCH",
        )
      ).status,
    ).toBe(200);
    await checkPdf(true);
    expect((await state()).invoices[0].paid).toBe(6780);
    const move = (action: string, revision: number, confirmation = "") =>
      write({ id: 1, action, revision, confirmation });
    expect((await move("delete", 3)).status).toBe(200);
    expect(summary((await state()).invoices)).toEqual([]);
    expect((await download()).status).toBe(409);
    expect((await move("restore", 4)).status).toBe(200);
    expect(summary((await state()).invoices)[0][1].paid).toBe(678000);
    expect((await move("delete", 5)).status).toBe(200);
    expect((await move("purge", 6, "wrong")).status).toBe(400);
    expect((await move("purge", 6, "INV-00001")).status).toBe(200);
    expect((await state()).invoices).toEqual([]);
    expect((await write(sample)).status).toBe(201);
    mocks.send.mockImplementationOnce(async () => {
      expect(
        (await write({ action: "delete", id: 2, revision: 1 })).status,
      ).toBe(200);
      expect(
        (
          await write({
            action: "purge",
            id: 2,
            revision: 2,
            confirmation: "INV-00002",
          })
        ).status,
      ).toBe(409);
      return { accepted: [sample.customerEmail] };
    });
    expect(
      (await write({ ...email, id: 2, requestId: crypto.randomUUID() })).status,
    ).toBe(200);
    expect((await state()).invoices[0].history[1].detail.status).toContain(
      "Accepted by SMTP",
    );
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
}, 20000);
