import { z } from "zod";
import type { payslip } from "@/db/schema";

const label = (field: string, max = 200) =>
  z.string().trim().min(1, field + " is required").max(max);
const time = (field: string) =>
  z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, field + " is required");

export const shift = z
  .object({
    date: z.iso.date("Date is required"),
    event: label("Event"),
    address: label("Address", 500),
    start: time("Start time"),
    end: time("End time"),
    rate: z
      .number("Rate per hour is required")
      .positive("Rate per hour must be more than zero")
      .max(10_000)
      .refine((v) => Math.round(v * 100) / 100 === v, "Use at most two decimal places"),
  })
  .refine((s) => s.start !== s.end, "Start and end time cannot be the same");
export type Shift = z.infer<typeof shift>;

export const methods = { cash: "Cash", online: "Online" } as const;
export type Method = keyof typeof methods;
export const payment = z.object({
  date: z.iso.date("Date is required"),
  amount: z
    .number("Amount is required")
    .positive("Amount must be more than zero")
    .max(10_000_000)
    .refine((v) => Math.round(v * 100) / 100 === v, "Use at most two decimal places"),
  method: z.enum(["cash", "online"], "Choose cash or online"),
  note: z.string().trim().max(200),
});
export type Payment = z.infer<typeof payment>;

export const payslipInput = z
  .object({
    name: label("Name"),
    position: label("Position"),
    shifts: z.array(shift).min(1, "Add at least one shift").max(50),
    payments: z.array(payment).max(100),
  })
  .refine((p) => balance(p).remaining >= 0, "Payments are more than the total pay");
export type PayslipInput = z.infer<typeof payslipInput>;

/** Name the row at fault, for example "Payment 2: Amount is required." */
export function issueText({ path, message }: { path: PropertyKey[]; message: string }) {
  const row = path[0] === "shifts" ? "Shift" : "Payment";
  return (typeof path[1] === "number" ? `${row} ${path[1] + 1}: ` : "") + message + ".";
}

/** Private object in the Wasabi bucket. The key stays on the server. */
export type Attachment = { key: string; name: string; type: string };
export type Payslip = Omit<typeof payslip.$inferSelect, "attachment" | "createdAt" | "updatedAt" | "createdBy"> & {
  attachment: string | null;
};

export const attachmentLimit = 10 * 1024 * 1024;
export const attachmentTypes = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

export const payslipNumber = (n: number) => "PS-" + String(n).padStart(5, "0");

const minuteOfDay = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};
/** An end time earlier than the start belongs to the next day, as with late receptions. */
export function shiftMinutes({ start, end }: Pick<Shift, "start" | "end">) {
  const minutes = minuteOfDay(end) - minuteOfDay(start);
  return Number.isFinite(minutes) ? (minutes + 1440) % 1440 : 0;
}
/** Pay in cents, rounded once per shift so the lines always add up to the total. */
export function shiftPay(s: Pick<Shift, "start" | "end" | "rate">) {
  return Number.isFinite(s.rate) ? Math.round((Math.round(s.rate * 100) * shiftMinutes(s)) / 60) : 0;
}
export function payslipTotals(shifts: Shift[]) {
  return {
    minutes: shifts.reduce((sum, s) => sum + shiftMinutes(s), 0),
    pay: shifts.reduce((sum, s) => sum + shiftPay(s), 0),
  };
}

/** What a payslip is worth, how much was paid by each method and what is still owed, in cents. */
export function balance(p: { shifts: Shift[]; payments: Payment[] }) {
  const sum = (method: Method) =>
    p.payments.reduce(
      (total, { method: used, amount }) =>
        total + (used === method && Number.isFinite(amount) ? Math.round(amount * 100) : 0),
      0,
    );
  const { minutes, pay } = payslipTotals(p.shifts);
  const cash = sum("cash"), online = sum("online");
  return { minutes, pay, cash, online, paid: cash + online, remaining: pay - cash - online };
}
export function balanceStatus({ paid, remaining }: Pick<ReturnType<typeof balance>, "paid" | "remaining">) {
  return remaining <= 0 ? "Paid" : paid > 0 ? "Partially paid" : "Pending";
}
/** Work per calendar day, newest first. A shift that passes midnight counts on the day it started. */
export function dailyWork(payslips: Pick<PayslipInput, "shifts">[]) {
  const days = new Map<string, Shift[]>();
  for (const s of payslips.flatMap((p) => p.shifts)) days.set(s.date, [...(days.get(s.date) ?? []), s]);
  return [...days]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, shifts]) => ({ date, events: [...new Set(shifts.map((s) => s.event))], ...payslipTotals(shifts) }));
}

export const hours = (minutes: number) => (minutes / 60).toFixed(2);
export const usd = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
/** Calendar date without a time zone, so it never shifts by a day. */
export const usDate = (iso: string) => iso.replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$2/$3/$1");
export function usTime(value: string) {
  if (!value) return "";
  const [h, m] = value.split(":");
  return (Number(h) % 12 || 12) + ":" + m + (Number(h) < 12 ? " AM" : " PM");
}
