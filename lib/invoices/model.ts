import { z } from "zod";
export const currencies = ["NPR", "INR", "USD", "EUR", "GBP", "AUD"] as const;
const text = z.string().trim().max(2000);
const name = text.min(1, "Name is required");
export const date = z.iso.date();
export const decimal = (max: number) =>
  z
    .number()
    .min(0)
    .max(max)
    .refine(
      (v) => Math.round(v * 100) / 100 === v,
      "Use at most two decimal places",
    );
export const limit = 1_000_000_000;
const amount = decimal(limit);
export const defaults = z.object({
  business: name,
  details: text,
  notes: text,
  logo: text,
  revision: z.int().nonnegative(),
});
export type Settings = z.infer<typeof defaults>;
const fields = z.object({
  business: name,
  businessDetails: text,
  customer: name,
  customerDetails: text,
  customerEmail: z
    .string()
    .trim()
    .max(254)
    .pipe(z.union([z.literal(""), z.email()])),
  date: z.string().trim().pipe(date),
  due: z
    .string()
    .trim()
    .pipe(z.union([z.literal(""), date])),
  currency: z.enum(currencies),
  items: z
    .array(
      z.object({
        description: z.string().trim().min(1, "Describe this service").max(500),
        quantity: decimal(10000).positive(),
        rate: decimal(10000000),
      }),
    )
    .min(1)
    .max(100),
  discount: amount,
  tax: decimal(100),
  paid: amount,
  notes: text,
});
export type Content = z.infer<typeof fields>;
export type EventRow = {
  kind: string;
  created: number;
  detail: {
    snapshot?: Content;
    amount?: number;
    balance?: number;
    date?: string;
    note?: string;
    currency?: string;
    status?: string;
    recipient?: string;
  };
};
export type Invoice = Content & {
  id: number;
  number: string;
  revision: number;
  deleted: boolean;
  history: EventRow[];
};
export type Book = {
  invoices: Invoice[];
  settings: Settings;
  logos: { url: string; title: string }[];
  canPay: boolean;
};
export const numberFor = (id: number) => "INV-" + String(id).padStart(5, "0");
export const cents = (n: number) => Math.round(n * 100);
// Split before multiplying to avoid overflowing safe integers at the input limits.
function roundedProduct(value: number, factor: number, divisor: number) {
  return (
    Math.floor(value / divisor) * factor +
    Math.round(((value % divisor) * factor) / divisor)
  );
}
export function calculate(i: Content) {
  const lines = i.items.map((row) =>
    roundedProduct(cents(row.rate), cents(row.quantity), 100),
  );
  const subtotal = lines.reduce((a, b) => a + b, 0);
  const discount = cents(i.discount),
    paid = cents(i.paid);
  const tax = roundedProduct(subtotal - discount, cents(i.tax), 10000);
  const total = subtotal - discount + tax,
    balance = total - paid;
  return {
    lines,
    subtotal,
    discount,
    tax,
    total,
    paid,
    balance,
    status: balance === 0 ? "Paid" : paid > 0 ? "Partially paid" : "Pending",
  };
}
export const content = fields
  .refine(
    (i) => !i.due || i.due >= i.date,
    "Due date must be on or after the invoice date.",
  )
  .superRefine((i, ctx) => {
    const t = calculate(i);
    for (const [bad, message] of [
      [t.discount > t.subtotal, "Discount exceeds subtotal."],
      [t.total > cents(limit), "Total exceeds 1,000,000,000."],
      [t.balance < 0, "Payment exceeds total."],
    ] as const)
      if (bad) ctx.addIssue({ code: "custom", message });
  });
export const money = (n: number, currency = "") =>
  !Number.isFinite(n)
    ? "—"
    : (currency ? currency + " " : "") +
      (n / 100).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
export function totals(i: Content): [string, string][] {
  const t = calculate(i);
  return [
    ["Subtotal", money(t.subtotal)],
    ["Discount", money(t.discount === 0 ? 0 : -t.discount)],
    ["Tax (" + (Number.isFinite(i.tax) ? i.tax : "—") + "%)", money(t.tax)],
    ["Total", money(t.total)],
    ["Amount paid", money(t.paid)],
    ["Balance due", money(t.balance, i.currency)],
  ];
}
export function summary(list: Invoice[]) {
  const groups = new Map<
    string,
    { paid: number; balance: number; count: number }
  >();
  for (const i of list) {
    if (i.deleted) continue;
    const g = groups.get(i.currency) ?? { paid: 0, balance: 0, count: 0 };
    const t = calculate(i);
    g.paid += t.paid;
    g.balance += t.balance;
    if (t.balance > 0) g.count++;
    groups.set(i.currency, g);
  }
  return Array.from(groups);
}
export function draft(s: Settings): Content {
  return {
    business: s.business,
    businessDetails: s.details,
    notes: s.notes,
    customer: "",
    customerEmail: "",
    customerDetails: "",
    date: "",
    due: "",
    items: [{ description: "", quantity: 1, rate: 0 }],
    discount: 0,
    tax: 0,
    paid: 0,
    currency: "NPR",
  };
}
