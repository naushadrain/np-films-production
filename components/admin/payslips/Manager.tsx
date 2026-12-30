"use client";
import { useEffect, useRef, useState } from "react";
import {
  attachmentLimit,
  attachmentTypes,
  balance,
  balanceStatus,
  dailyWork,
  hours,
  issueText,
  methods,
  payslipInput,
  payslipNumber,
  shiftMinutes,
  shiftPay,
  usDate,
  usTime,
  usd,
  type Method,
  type Payment,
  type Payslip,
  type PayslipInput,
  type Shift,
} from "@/lib/payslips/model";
import { site } from "@/config/site";
import { Field, Numeric } from "../invoices/Editor";
import "../invoices/invoices.css";
import "./payslips.css";

const endpoint = "/api/admin/payslips";
const emptyShift = (): Shift => ({ date: "", event: "", address: "", start: "", end: "", rate: NaN });
const emptyForm = (): PayslipInput => ({ name: "", position: "", shifts: [emptyShift()], payments: [] });

async function request<T>(path = "", method = "GET", body?: object | File): Promise<T> {
  const response = await fetch(endpoint + path, {
    method,
    cache: "no-store",
    body: body instanceof File ? body : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(data.error || "Request failed. Try again.");
  return data;
}
type Saved = { payslip: Payslip };
async function downloadPdf({ id, number }: Payslip) {
  const response = await fetch(`${endpoint}/${id}/pdf`, { cache: "no-store" });
  if (!response.ok) throw Error((await response.json().catch(() => ({}))).error || "PDF download failed. Try again.");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await response.blob());
  link.download = payslipNumber(number) + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
const failure = (e: unknown) => (e instanceof Error ? e.message : "Request failed. Try again.");

export default function Manager() {
  const [rows, setRows] = useState<Payslip[]>();
  const [person, setPerson] = useState("");
  const [open, setOpen] = useState<Payslip | "new">();
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    request<{ payslips: Payslip[] }>()
      .then((data) => {
        if (!current) return;
        setRows(data.payslips);
        setMessage("");
      })
      .catch((e) => {
        if (current) setMessage(failure(e));
      });
    return () => {
      current = false;
    };
  }, [attempt]);

  if (!rows)
    return (
      <div className="iv">
        {message ? (
          <p role="alert">
            {message} <button onClick={() => setAttempt((n) => n + 1)}>Retry</button>
          </p>
        ) : (
          <p role="status">Loading payslips…</p>
        )}
      </div>
    );
  // Latest position for every name used so far, so repeat entries need no retyping.
  const team = new Map([...rows].reverse().map((r) => [r.name, r.position]));
  if (open)
    return (
      <PayslipForm
        initial={open === "new" ? undefined : open}
        team={team}
        name={person}
        onSaved={(row) =>
          setRows((list = []) =>
            list.some((r) => r.id === row.id) ? list.map((r) => (r.id === row.id ? row : r)) : [row, ...list],
          )
        }
        onDeleted={(row) => {
          setRows((list = []) => list.filter((r) => r.id !== row.id));
          setMessage(payslipNumber(row.number) + " deleted.");
          setOpen(undefined);
        }}
        close={() => setOpen(undefined)}
      />
    );
  function show(row: Payslip | "new") {
    setMessage("");
    setOpen(row);
    window.scrollTo({ top: 0 });
  }
  // A renamed or deleted payslip can leave the filter pointing at nobody.
  const selected = team.has(person) ? person : "";
  const visible = selected ? rows.filter((r) => r.name === selected) : rows;
  const total = balance({
    shifts: visible.flatMap((r) => r.shifts),
    payments: visible.flatMap((r) => r.payments),
  });
  const days = selected ? dailyWork(visible) : [];
  const received = selected
    ? visible
        .flatMap((r) => r.payments.map((p) => ({ ...p, number: payslipNumber(r.number) })))
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];
  return (
    <div className="iv">
      <div className="iv-top">
        {message ? <p role="status">{message}</p> : <span />}
        <div className="iv-actions">
          <button onClick={() => setAttempt((n) => n + 1)}>Reload</button>
          <button className="primary" onClick={() => show("new")}>+ New payslip</button>
        </div>
      </div>
      <label>
        Team member
        <select value={selected} onChange={(e) => setPerson(e.target.value)}>
          <option value="">All team members</option>
          {[...team.keys()].sort((a, b) => a.localeCompare(b)).map((name) => <option key={name}>{name}</option>)}
        </select>
      </label>
      <div className="iv-summary">
        <div>
          {([
            ["Total pay", usd(total.pay)],
            ["Cash", usd(total.cash)],
            ["Online", usd(total.online)],
            ["Remaining", usd(total.remaining)],
            ["Hours", hours(total.minutes)],
          ]).map(([title, value]) => (
            <span key={title}>{title}<strong>{value}</strong></span>
          ))}
        </div>
      </div>
      {selected && (
        <div className="ps-history">
          <section className="iv-card table-scroll">
            <h3>Hours per day</h3>
            <table aria-label="Hours per day">
              <thead>
                <tr>{["Date", "Events", "Hours", "Pay"].map((h) => <th scope="col" key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date}>
                    <td>{usDate(d.date)}</td>
                    <td>{d.events.join(", ")}</td>
                    <td>{hours(d.minutes)}</td>
                    <td>{usd(d.pay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="iv-card table-scroll">
            <h3>Payments</h3>
            <table aria-label="Payments">
              <thead>
                <tr>{["Date", "Method", "Payslip", "Note", "Amount"].map((h) => <th scope="col" key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {!received.length && <tr><td colSpan={5}>No payments recorded yet.</td></tr>}
                {received.map((p, n) => (
                  <tr key={n}>
                    <td>{usDate(p.date)}</td>
                    <td>{methods[p.method]}</td>
                    <td>{p.number}</td>
                    <td>{p.note || "—"}</td>
                    <td>{usd(p.amount * 100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
      <div className="iv-card iv-list table-scroll">
        <table aria-label="Payslips">
          <thead>
            <tr>
              {["Payslip", "Name", "Position", "Dates", "Total pay", "Paid", "Remaining", "Status", "Actions"].map((h) => (
                <th scope="col" key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!visible.length && (
              <tr>
                <td colSpan={9} className="cms-empty">
                  No payslips yet. Select New payslip to create your first one.
                </td>
              </tr>
            )}
            {visible.map((row) => {
              const number = payslipNumber(row.number);
              const dates = row.shifts.map((s) => s.date).sort();
              const first = usDate(dates[0]), last = usDate(dates[dates.length - 1]);
              const t = balance(row);
              return (
                <tr key={row.id}>
                  <th scope="row"><button onClick={() => show(row)}>{number}</button></th>
                  <td>{row.name}</td>
                  <td data-label="Position">{row.position}</td>
                  <td data-label="Dates">{first === last ? first : first + " – " + last}</td>
                  <td data-label="Total pay">{usd(t.pay)}</td>
                  <td data-label="Paid">{usd(t.paid)}</td>
                  <td data-label="Remaining">{usd(t.remaining)}</td>
                  <td><span className="iv-status" data-paid={t.remaining <= 0}>{balanceStatus(t)}</span></td>
                  <td>
                    <div className="iv-actions">
                      <button aria-label={"Edit " + number} onClick={() => show(row)}>Edit</button>
                      <button
                        aria-label={"Download PDF for " + number}
                        onClick={() => {
                          setMessage("Preparing " + number + "…");
                          downloadPdf(row).then(() => setMessage(""), (e) => setMessage(failure(e)));
                        }}
                      >
                        PDF
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PayslipForm({
  initial,
  team,
  name,
  onSaved,
  onDeleted,
  close,
}: {
  initial?: Payslip;
  /** Known names with their latest position. */
  team: Map<string, string>;
  /** Team member selected in the list; prefills a new payslip. */
  name: string;
  onSaved: (row: Payslip) => void;
  onDeleted: (row: Payslip) => void;
  close: () => void;
}) {
  const [saved, setSaved] = useState(initial);
  const [form, setForm] = useState<PayslipInput>(() =>
    initial
      ? { name: initial.name, position: initial.position, shifts: initial.shifts, payments: initial.payments }
      : { ...emptyForm(), name, position: team.get(name) ?? "" },
  );
  const [file, setFile] = useState<File>();
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const dirty = edited || !!file;

  useEffect(() => {
    if (!dirty && !busy) return;
    const onLeave = (e: Event) => {
      if (busy || !confirm("Discard unsaved payslip changes?")) e.preventDefault();
    };
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("studio:leave-section", onLeave);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("studio:leave-section", onLeave);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, busy]);

  function change(patch: Partial<PayslipInput>) {
    setForm({ ...form, ...patch });
    setEdited(true);
    setMessage("");
  }
  const changeShift = (index: number, patch: Partial<Shift>) =>
    change({ shifts: form.shifts.map((s, n) => (n === index ? { ...s, ...patch } : s)) });

  const changePayment = (index: number, patch: Partial<Payment>) =>
    change({ payments: form.payments.map((p, n) => (n === index ? { ...p, ...patch } : p)) });

  function accept(row: Payslip) {
    setSaved(row);
    onSaved(row);
  }
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setMessage("Working…");
    try {
      await work();
    } catch (e) {
      setMessage(failure(e));
    } finally {
      setBusy(false);
    }
  }
  function save() {
    const parsed = payslipInput.safeParse(form);
    if (!parsed.success) {
      setMessage(issueText(parsed.error.issues[0]));
      return;
    }
    void run(async () => {
      let row = saved;
      if (!row || edited) {
        const target = row ? `/${row.id}?revision=${row.revision}` : "";
        row = (await request<Saved>(target, row ? "PATCH" : "POST", parsed.data)).payslip;
        accept(row);
        setForm(parsed.data);
        setEdited(false);
      }
      const number = payslipNumber(row.number);
      if (file) {
        try {
          const query = new URLSearchParams({ revision: String(row.revision), name: file.name });
          accept((await request<Saved>(`/${row.id}/file?${query}`, "PUT", file)).payslip);
        } catch (e) {
          throw Error(`${number} is saved, but the file was not attached. ${failure(e)}`);
        }
        clearFile();
      }
      setMessage(number + " saved.");
    });
  }
  function clearFile() {
    setFile(undefined);
    if (picker.current) picker.current.value = "";
  }
  function choose(next?: File) {
    setMessage("");
    if (next && (!next.size || next.size > attachmentLimit)) {
      clearFile();
      setMessage(next.size ? "Choose a file up to 10 MB." : "This file is empty.");
    } else setFile(next);
  }
  const number = saved && payslipNumber(saved.number);
  const total = balance(form);
  return (
    <div className="iv">
      <div className="iv-bar iv-controls">
        <button
          disabled={busy}
          onClick={() => {
            if (!dirty || confirm("Discard unsaved payslip changes?")) close();
          }}
        >
          ← All payslips
        </button>
        <strong>{number ?? "New payslip"}{dirty ? " · Unsaved" : ""}</strong>
        <div className="iv-actions">
          <button
            disabled={busy || !saved || dirty}
            title={!saved || dirty ? "Save the payslip first" : undefined}
            onClick={() => void run(async () => {
              await downloadPdf(saved!);
              setMessage("");
            })}
          >
            Download PDF
          </button>
          <button className="primary" disabled={busy || (!!saved && !dirty)} onClick={save}>Save payslip</button>
        </div>
        {message && <p role="status">{message}</p>}
      </div>
      <div className="iv-grid">
        <div className="iv-controls iv-stack">
          <fieldset className="iv-card" disabled={busy}>
            <label>
              Name
              <input
                list="payslip-team"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  change({ name, position: form.position || team.get(name) || "" });
                }}
              />
            </label>
            <datalist id="payslip-team">
              {[...team.keys()].map((name) => <option key={name} value={name} />)}
            </datalist>
            <Field label="Position" value={form.position} onChange={(position) => change({ position })} />
            <h3>Timesheet</h3>
            {form.shifts.map((s, n) => (
              <div className="iv-service" key={n} role="group" aria-label={"Shift " + (n + 1)}>
                <div className="iv-top">
                  <b>Shift {n + 1}</b>
                  {form.shifts.length > 1 && (
                    <button
                      aria-label={"Remove shift " + (n + 1)}
                      onClick={() => change({ shifts: form.shifts.filter((_, i) => i !== n) })}
                    >
                      ×
                    </button>
                  )}
                </div>
                <Field label="Date" type="date" value={s.date} onChange={(date) => changeShift(n, { date })} />
                <Field label="Event" value={s.event} onChange={(event) => changeShift(n, { event })} />
                <Field label="Address" type="area" value={s.address} onChange={(address) => changeShift(n, { address })} />
                <div className="iv-pair">
                  <Field label="Start time" type="time" value={s.start} onChange={(start) => changeShift(n, { start })} />
                  <Field label="End time" type="time" value={s.end} onChange={(end) => changeShift(n, { end })} />
                </div>
                <Numeric label="Rate per hour (USD)" value={s.rate} onChange={(rate) => changeShift(n, { rate })} />
                <div className="ps-total">
                  <span>
                    {hours(shiftMinutes(s))} hours
                    {s.start && s.end && s.end < s.start ? " (ends next day)" : ""}
                  </span>
                  <span>{usd(shiftPay(s))}</span>
                </div>
              </div>
            ))}
            <button
              disabled={form.shifts.length >= 50}
              onClick={() =>
                change({
                  shifts: [...form.shifts, { ...emptyShift(), rate: form.shifts[form.shifts.length - 1].rate }],
                })
              }
            >
              + Add shift
            </button>
          </fieldset>
          <fieldset className="iv-card" disabled={busy}>
            <h3>Payments</h3>
            <div className="ps-total"><span>Total pay</span><span>{usd(total.pay)}</span></div>
            <div className="ps-total"><span>Remaining</span><span>{usd(total.remaining)}</span></div>
            {form.payments.map((p, n) => (
              <div className="iv-service" key={n} role="group" aria-label={"Payment " + (n + 1)}>
                <div className="iv-top">
                  <b>Payment {n + 1}</b>
                  <button
                    aria-label={"Remove payment " + (n + 1)}
                    onClick={() => change({ payments: form.payments.filter((_, i) => i !== n) })}
                  >
                    ×
                  </button>
                </div>
                <div className="iv-pair">
                  <Field label="Date paid" type="date" value={p.date} onChange={(date) => changePayment(n, { date })} />
                  <label>
                    Method
                    <select value={p.method} onChange={(e) => changePayment(n, { method: e.target.value as Method })}>
                      {Object.entries(methods).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
                    </select>
                  </label>
                </div>
                <Numeric label="Amount (USD)" value={p.amount} onChange={(amount) => changePayment(n, { amount })} />
                <Field label="Note (optional)" value={p.note} onChange={(note) => changePayment(n, { note })} />
              </div>
            ))}
            <button
              disabled={total.remaining <= 0 || form.payments.length >= 100}
              onClick={() =>
                change({
                  payments: [
                    ...form.payments,
                    // Local calendar day; the amount starts as everything still owed.
                    { date: new Date().toLocaleDateString("sv-SE"), amount: total.remaining / 100, method: "cash", note: "" },
                  ],
                })
              }
            >
              + Add payment
            </button>
          </fieldset>
          <fieldset className="iv-card" disabled={busy}>
            <label>
              Attachment (optional; PDF, JPG, PNG or WebP up to 10 MB)
              <input
                ref={picker}
                type="file"
                accept={Object.values(attachmentTypes).join(",")}
                onChange={(e) => choose(e.target.files?.[0])}
              />
            </label>
            {file && <button onClick={clearFile}>Clear selected file</button>}
            {saved?.attachment && (
              <div className="iv-actions">
                <a href={`${endpoint}/${saved.id}/file`} download>{saved.attachment}</a>
                <button
                  onClick={() => {
                    if (!confirm("Remove the attached file?")) return;
                    void run(async () => {
                      accept((await request<Saved>(`/${saved.id}/file?revision=${saved.revision}`, "DELETE")).payslip);
                      setMessage("File removed.");
                    });
                  }}
                >
                  Remove file
                </button>
              </div>
            )}
          </fieldset>
          {saved && (
            <button
              className="danger"
              disabled={busy}
              onClick={() => {
                if (!confirm(`Permanently delete ${number} for ${saved.name}?`)) return;
                void run(async () => {
                  await request(`/${saved.id}?revision=${saved.revision}`, "DELETE");
                  onDeleted(saved);
                });
              }}
            >
              Delete payslip
            </button>
          )}
        </div>
        <div className="iv-preview">
          <article className="bill ps-bill" aria-label="Payslip preview">
            <div className="bill-head">
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={site.logo.src} alt="" width="110" height="64" />
                <strong className="ps-person">{form.name || "Team member"}</strong>
                <p>{form.position || "Position"}</p>
              </div>
              <div>
                <b>PAYSLIP</b>
                <p>{number ?? "DRAFT — not saved"}</p>
                <p>{hours(total.minutes)} hours</p>
              </div>
            </div>
            <div className="ps-scroll">
              <table>
                <thead>
                  <tr>
                    {["Date", "Event and address", "Start", "End", "Hours", "Rate / hour", "Total pay"].map((h) => (
                      <th scope="col" key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {form.shifts.map((s, n) => (
                    <tr key={n}>
                      <td>{usDate(s.date) || "—"}</td>
                      <td>{[s.event, s.address].filter(Boolean).join("\n") || "—"}</td>
                      <td>{usTime(s.start) || "—"}</td>
                      <td>{usTime(s.end) || "—"}</td>
                      <td>{hours(shiftMinutes(s))}</td>
                      <td>{Number.isFinite(s.rate) ? usd(s.rate * 100) : "—"}</td>
                      <td>{usd(shiftPay(s))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {form.payments.length > 0 && (
              <section className="ps-scroll">
                <h3>PAYMENTS</h3>
                <table>
                  <thead>
                    <tr>{["Date", "Note", "Method", "Amount"].map((h) => <th scope="col" key={h}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {form.payments.map((p, n) => (
                      <tr key={n}>
                        <td>{usDate(p.date) || "—"}</td>
                        <td>{p.note || "—"}</td>
                        <td>{methods[p.method]}</td>
                        <td>{Number.isFinite(p.amount) ? usd(p.amount * 100) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            <div className="bill-totals">
              <div><span>Total pay</span><span>{usd(total.pay)}</span></div>
              <div><span>Paid in cash</span><span>{usd(total.cash)}</span></div>
              <div><span>Paid online</span><span>{usd(total.online)}</span></div>
              <div><span>Total paid</span><span>{usd(total.paid)}</span></div>
              <div><span>Remaining</span><span>{usd(total.remaining)}</span></div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
