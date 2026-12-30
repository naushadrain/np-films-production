import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { balance, balanceStatus, dailyWork, issueText, payslipInput, payslipTotals, shiftMinutes, shiftPay, usDate, usTime } from "@/lib/payslips/model";
import { payslipPdf } from "@/lib/payslips/pdf";
import { principal } from "@/lib/auth/access";
import { findPayslip, listPayslips, createPayslip, updatePayslip } from "@/lib/payslips/store";
import { readMedia, readPayslipFile, removePayslipFile, savePayslipFile } from "@/lib/uploads";
import { grants, workspaceSections } from "@/lib/auth/policy";
import { GET, POST } from "@/app/api/admin/payslips/route";
import { GET as download, PUT as attach } from "@/app/api/admin/payslips/[id]/file/route";

vi.mock("@/lib/auth/access", () => ({ principal: vi.fn() }));
vi.mock("@/config/auth-env", () => ({ readAuthEnvironment: () => ({ BETTER_AUTH_URL: "https://studio.test" }) }));
vi.mock("@/lib/payslips/store", async (original) => ({
  ...(await original<typeof import("@/lib/payslips/store")>()),
  listPayslips: vi.fn(), createPayslip: vi.fn(), findPayslip: vi.fn(), updatePayslip: vi.fn(),
}));
vi.mock("@/lib/uploads", async (original) => ({
  ...(await original<typeof import("@/lib/uploads")>()),
  savePayslipFile: vi.fn(), readPayslipFile: vi.fn(), removePayslipFile: vi.fn(),
}));

const id = "a19ba808-eab2-4c09-b426-a293fdd61628";
const shift = { date: "2026-12-05", event: "Wedding", address: "1 Main St, Dallas, TX", start: "09:00", end: "17:30", rate: 35 };
const input = { name: "Asha", position: "Photographer", shifts: [shift], payments: [] };
const stored = {
  ...input, id, number: 1, revision: 3, createdBy: null, createdAt: new Date(), updatedAt: new Date(),
  attachment: { key: "payslips/old.pdf", name: "old's.pdf", type: "application/pdf" },
};
const signIn = (rights: string[]) =>
  vi.mocked(principal).mockResolvedValue({ user: { id: "u1" }, rights, roles: [], sessionId: "s" } as never);
const send = (method: string, body?: BodyInit, query = "", origin = "https://studio.test") =>
  new Request("https://studio.test/api/admin/payslips" + query, { method, body, headers: { origin } });
const context = { params: Promise.resolve({ id }) };

beforeEach(() => signIn(["payments.manage"]));
afterEach(() => vi.resetAllMocks());

it("calculates hours and pay, including shifts that pass midnight", () => {
  expect(shiftMinutes(shift)).toBe(510);
  expect(shiftPay(shift)).toBe(29750);
  expect(shiftMinutes({ start: "18:00", end: "01:15" })).toBe(435);
  const third = { ...shift, start: "09:00", end: "09:20", rate: 20 };
  expect(payslipTotals([third, third])).toEqual({ minutes: 40, pay: 1334 });
  expect([usDate("2026-12-05"), usTime("00:05"), usTime("12:00"), usTime("17:30")])
    .toEqual(["12/05/2026", "12:05 AM", "12:00 PM", "5:30 PM"]);
});

it("adds up each day across payslips, newest first", () => {
  const evening = { ...shift, event: "Reception", start: "20:00", end: "01:00", rate: 40 };
  const later = { ...shift, date: "2026-12-06" };
  expect(dailyWork([{ shifts: [shift] }, { shifts: [later, evening] }])).toEqual([
    { date: "2026-12-06", events: ["Wedding"], minutes: 510, pay: 29750 },
    { date: "2026-12-05", events: ["Wedding", "Reception"], minutes: 810, pay: 49750 },
  ]);
});

it("splits payments into cash and online and tracks what is still owed", () => {
  const pay = (amount: number, method: "cash" | "online") => ({ date: "2026-12-10", amount, method, note: "" });
  const part = { ...input, payments: [pay(100.1, "cash"), pay(50.2, "online")] };
  expect(balance(part)).toEqual({ minutes: 510, pay: 29750, cash: 10010, online: 5020, paid: 15030, remaining: 14720 });
  expect([balance(input), balance(part), { paid: 1, remaining: 0 }].map(balanceStatus)).toEqual(["Pending", "Partially paid", "Paid"]);
  expect(payslipInput.safeParse({ ...input, payments: [pay(297.5, "online")] }).success).toBe(true);
  const errors = (payments: object[]) => issueText(payslipInput.safeParse({ ...input, payments }).error!.issues[0]);
  expect(errors([pay(200, "cash"), pay(97.51, "online")])).toBe("Payments are more than the total pay.");
  expect(errors([pay(1, "cash"), { ...pay(1, "cash"), date: "" }])).toBe("Payment 2: Date is required.");
  expect(errors([{ ...pay(1, "cash"), method: "cheque" }])).toBe("Payment 1: Choose cash or online.");
  expect(errors([pay(0, "cash")])).toBe("Payment 1: Amount must be more than zero.");
});

it("rejects incomplete or impossible timesheets", () => {
  expect(payslipInput.safeParse(input).success).toBe(true);
  for (const patch of [{ date: "2026-02-30" }, { event: " " }, { address: "" }, { start: "25:00" }, { end: "09:00" }, { rate: 0 }, { rate: 10.005 }, { rate: NaN }])
    expect(payslipInput.safeParse({ ...input, shifts: [{ ...shift, ...patch }] }).success, JSON.stringify(patch)).toBe(false);
  expect(payslipInput.safeParse({ ...input, shifts: [] }).success).toBe(false);
});

it("limits payslips to accounts with the payments grant", async () => {
  expect(workspaceSections(grants.ACCOUNTANT)).toContain("Payslips");
  expect(workspaceSections(grants.MANAGER)).not.toContain("Payslips");
  vi.mocked(principal).mockResolvedValue(null);
  expect((await GET(send("GET"))).status).toBe(401);
  signIn(["invoices.manage"]);
  expect((await GET(send("GET"))).status).toBe(403);
  expect((await download(send("GET"), context)).status).toBe(403);
  signIn(["payments.manage"]);
  expect((await POST(send("POST", JSON.stringify(input), "", "https://evil.test"))).status).toBe(403);
  expect(listPayslips).not.toHaveBeenCalled();
  expect(createPayslip).not.toHaveBeenCalled();
  expect(findPayslip).not.toHaveBeenCalled();
});

it("creates a payslip and names the shift that fails validation", async () => {
  vi.mocked(createPayslip).mockResolvedValue({ ...stored, attachment: null });
  expect((await POST(send("POST", JSON.stringify(input)))).status).toBe(201);
  expect(createPayslip).toHaveBeenCalledWith(input, "u1");
  const bad = await POST(send("POST", JSON.stringify({ ...input, shifts: [shift, { ...shift, event: "" }] })));
  expect(bad.status).toBe(400);
  expect((await bad.json()).error).toBe("Shift 2: Event is required.");
});

it.each(["42P01", "42703"])("explains a missing migration (%s)", async (code) => {
  vi.mocked(listPayslips).mockRejectedValue(new Error("query", { cause: Object.assign(new Error(), { code }) }));
  const response = await GET(send("GET"));
  expect(response.status).toBe(503);
  expect((await response.json()).error).toContain("migration");
});

it("replaces an attachment without exposing its storage key, and cleans up a failed save", async () => {
  const next = { key: "payslips/new.pdf", name: "new.pdf", type: "application/pdf" };
  vi.mocked(findPayslip).mockResolvedValue(stored);
  vi.mocked(savePayslipFile).mockResolvedValue(next);
  vi.mocked(updatePayslip).mockResolvedValueOnce({ ...stored, attachment: next, revision: 4 });
  const ok = await attach(send("PUT", "%PDF-1.7", "?revision=3&name=new.pdf"), context);
  expect((await ok.json()).payslip).toMatchObject({ attachment: "new.pdf", revision: 4 });
  expect(removePayslipFile).toHaveBeenLastCalledWith("payslips/old.pdf");
  vi.mocked(updatePayslip).mockRejectedValueOnce(new Error("offline"));
  expect((await attach(send("PUT", "%PDF-1.7", "?revision=3"), context)).status).toBe(500);
  expect(removePayslipFile).toHaveBeenLastCalledWith("payslips/new.pdf");
  vi.mocked(savePayslipFile).mockClear();
  expect((await attach(send("PUT", "%PDF-1.7", "?revision=2"), context)).status).toBe(409);
  expect((await attach(send("PUT", new Uint8Array(10 * 1024 * 1024 + 1), "?revision=3"), context)).status).toBe(413);
  expect(savePayslipFile).not.toHaveBeenCalled();
});

it("downloads attachments privately and never through public media", async () => {
  vi.mocked(findPayslip).mockResolvedValue(stored);
  vi.mocked(readPayslipFile).mockResolvedValue(new Response("x").body as never);
  const response = await download(send("GET"), context);
  expect(response.headers.get("content-disposition")).toBe("attachment; filename*=UTF-8''old%27s.pdf");
  expect(response.headers.get("cache-control")).toContain("private");
  expect(await readMedia("payslips", id + ".png")).toBeNull();
});

it("paginates a long timesheet PDF", async () => {
  const long = { ...shift, event: "विवाह Reception ".repeat(10), address: "x".repeat(400) };
  const pdf = await payslipPdf({ ...input, number: 7, shifts: Array(20).fill(long),
    payments: Array(30).fill({ date: "2026-12-10", amount: 5, method: "online", note: "नोट ".repeat(40) }) }, "NP Films");
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.toString("latin1").match(/\/Type \/Page\b/g)!.length).toBeGreaterThan(1);
});
