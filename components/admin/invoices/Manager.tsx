"use client";
import { useEffect, useState, useRef } from "react";
import { flushSync } from "react-dom";
import {
  calculate,
  content,
  draft,
  money,
  summary,
  type Book,
  type Invoice,
  type Settings,
} from "@/lib/invoices/model";
import "./invoices.css";
import { InvoiceSkeleton } from "./InvoiceSkeleton";
import { Bill } from "./Bill";
import { Defaults, Editor, Field, Numeric, Timeline } from "./Editor";
const endpoint = "/api/admin/invoices";
const initialPayment = () => ({
  amount: 0,
  date: "",
  kind: "Payment",
  note: "",
});
async function request(
  body?: object,
  method = body ? "POST" : "GET",
): Promise<Book & { id?: number }> {
  const response = await fetch(endpoint, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "Request failed.");
  return data;
}
export default function Manager() {
  const [book, setBook] = useState<Book>();
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    request()
      .then((b) => {
        if (current) setBook(b);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, []);
  if (!book)
    return (
      <div className="iv">
        {error ? (
          <p role="alert">
            {error} <button onClick={() => location.reload()}>Retry</button>
          </p>
        ) : (
          <InvoiceSkeleton />
        )}
      </div>
    );
  return <Workspace initial={book} />;
}
function Workspace({ initial }: { initial: Book }) {
  const [mode, setMode] = useState<"list" | "view" | "edit">("list");
  const [printRow, setPrintRow] = useState<Invoice>();
  const [reloading, setReloading] = useState(false);
  const [book, setBook] = useState(initial);
  const [saved, setSaved] = useState<Invoice>();
  const [i, setInvoice] = useState(() => draft(initial.settings));
  const [settings, setSettings] = useState(initial.settings);
  const [dirty, setDirty] = useState(false);
  const [trash, setTrash] = useState(false),
    [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [payment, setPayment] = useState(initialPayment);
  const paymentId = useRef("");
  const paying = JSON.stringify(payment) !== JSON.stringify(initialPayment());
  const changed = JSON.stringify(settings) !== JSON.stringify(book.settings);
  const unsaved = dirty || paying || changed;
  useEffect(() => {
    if (!unsaved && !busy) return;
    function onLeave(e: Event) {
      if (busy || !confirm("Discard unsaved invoice changes?"))
        e.preventDefault();
    }
    window.addEventListener("studio:leave-section", onLeave);
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("studio:leave-section", onLeave);
      window.removeEventListener("beforeunload", warn);
    };
  }, [unsaved, busy]);
  const today = new Date().toLocaleDateString("sv-SE");
  const visible = book.invoices.filter(
    (r) => r.deleted === trash && (!pending || calculate(r).balance > 0),
  );
  const groups = summary(book.invoices);
  const key = { id: saved?.id, revision: saved?.revision };
  const locked = !!saved?.deleted;
  function select(row?: Invoice, s: Settings = book.settings) {
    setSaved(row);
    setInvoice(row ? content.parse(row) : draft(s));
    setDirty(false);
    setPayment(initialPayment());
    paymentId.current = "";
    if (row) setTrash(row.deleted);
  }
  function back() {
    if (
      (dirty || paying) &&
      !confirm("Discard unsaved invoice or payment changes?")
    )
      return;
    select();
    setMode("list");
    setMessage("");
    window.scrollTo({ top: 0 });
  }
  function open(row?: Invoice, view = false) {
    setMode(view || row?.deleted ? "view" : "edit");
    window.scrollTo({ top: 0 });
    select(row);
    setMessage("");
    if (!row) setTrash(false);
  }
  async function run(work: () => Promise<string>) {
    setBusy(true);
    setMessage("Working…");
    try {
      setMessage(await work());
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : "Request failed. Reload to check the latest state.",
      );
    } finally {
      setBusy(false);
    }
  }
  function apply(data: Book & { id?: number }) {
    const row = data.invoices.find((r) => r.id === data.id);
    flushSync(() => {
      setBook({
        ...book,
        invoices: data.invoices,
        settings: data.settings,
      });
      if (!changed) setSettings(data.settings);
      select(row, data.settings);
    });
    return row;
  }
  async function save() {
    if (saved && !dirty) return saved;
    const data = await request(
      { ...key, content: i },
      saved ? "PATCH" : "POST",
    );
    return apply(data)!;
  }
  function reload() {
    if (changed && !confirm("Discard unsaved default changes and reload?"))
      return;
    void run(async () => {
      setReloading(true);
      try {
        const latest = await request();
        setBook(latest);
        setSettings(latest.settings);
        return "";
      } finally {
        setReloading(false);
      }
    });
  }
  function output(mode: "save" | "print" | "pdf", listed?: Invoice) {
    void run(async () => {
      const row = listed ?? (await save());
      if (mode === "print") {
        if (listed || (saved && !dirty)) {
          const latest = await request();
          const active = latest.invoices.find(
            (r) => r.id === row.id && !r.deleted,
          );
          if (active?.revision !== row.revision)
            throw Error("Invoice changed. Reload before printing.");
          flushSync(() => {
            setBook(latest);
            if (!changed) setSettings(latest.settings);
            if (listed) setPrintRow(active);
          });
        }
        try {
          await Promise.all(
            Array.from(
              document.querySelectorAll<HTMLImageElement>(".iv .bill img"),
              (img) => img.decode(),
            ),
          );
          window.print();
        } finally {
          if (listed) setPrintRow(undefined);
        }
        return "";
      }
      if (mode === "pdf") {
        const res = await fetch(
          endpoint + "/pdf?id=" + row.id + "&revision=" + row.revision,
        );
        if (!res.ok) throw Error((await res.json()).error);
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await res.blob());
        link.download = row.number + ".pdf";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      }
      return row.number + " saved.";
    });
  }
  function action(name: string, extra: object = {}) {
    void run(async () => {
      try {
        const data = await request({ ...key, action: name, ...extra });
        apply(data);
        if (["delete", "restore", "purge"].includes(name)) {
          setMode("list");
          setTrash(name !== "restore");
          window.scrollTo({ top: 0 });
        }
        return name === "email"
          ? "Accepted by SMTP. Delivery is unconfirmed."
          : name === "purge"
            ? "Invoice permanently removed."
            : name === "payment"
              ? "Payment recorded."
              : "Invoice " +
                (name === "restore" ? "restored." : "moved to Trash.");
      } catch (e) {
        if (name === "email") {
          const latest = await request().catch(() => null);
          if (latest) {
            const row = latest.invoices.find((x) => x.id === saved?.id);
            if (row && row.revision === saved?.revision) setSaved(row);
          }
        }
        throw e;
      }
    });
  }
  function updatePayment(p: Partial<typeof payment>) {
    paymentId.current = "";
    setPayment({ ...payment, ...p });
  }
  if (reloading) return <InvoiceSkeleton />;
  return (
    <div className="iv">
      {printRow && (
        <div className="iv-print-only">
          <Bill
            i={printRow}
            number={printRow.number}
            logo={book.settings.logo}
          />
        </div>
      )}
      {mode === "list" ? (
        <fieldset disabled={busy} className="iv-controls">
          <div className="iv-top">
            <div className="iv-actions">
              {["Active", "Trash"].map((label, n) => (
                <button
                  key={label}
                  aria-pressed={trash === !!n}
                  onClick={() => {
                    setTrash(!!n);
                    setMessage("");
                  }}
                >
                  {label}
                </button>
              ))}
              <label>
                <input
                  type="checkbox"
                  checked={pending}
                  onChange={(e) => setPending(e.target.checked)}
                />{" "}
                Pending only
              </label>
            </div>
            <div className="iv-actions">
              <button onClick={reload}>Reload</button>
              <button className="primary" onClick={() => open()}>
                + New invoice
              </button>
            </div>
          </div>
          {message && <p role="status">{message}</p>}
          <div className="iv-summary">
            {(groups.length
              ? groups
              : ([["NPR", { paid: 0, balance: 0, count: 0 }]] as typeof groups)
            ).map(([currency, g]) => (
              <div key={currency}>
                <b>{currency}</b>
                <span>
                  Received<strong>{money(g.paid)}</strong>
                </span>
                <span>
                  Remaining<strong>{money(g.balance)}</strong>
                </span>
                <span>
                  Unpaid<strong>{g.count}</strong>
                </span>
              </div>
            ))}
          </div>
          <div className="iv-card iv-list table-scroll">
            <table aria-label={trash ? "Trashed invoices" : "Active invoices"}>
              <thead>
                <tr>
                  {[
                    "Invoice",
                    "Customer",
                    "Date",
                    "Due",
                    "Total",
                    "Paid",
                    "Balance",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th scope="col" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!visible.length && (
                  <tr>
                    <td colSpan={9} className="cms-empty">
                      {pending
                        ? "No outstanding invoices."
                        : trash
                          ? "Trash is empty."
                          : "No invoices yet. Select New invoice to create your first one."}
                    </td>
                  </tr>
                )}
                {visible.map((r) => {
                  const t = calculate(r);
                  return (
                    <tr key={r.id}>
                      <th scope="row">
                        <button onClick={() => open(r, true)}>
                          {r.number}
                        </button>
                      </th>
                      <td>{r.customer}</td>
                      <td data-label="Date">{r.date}</td>
                      <td data-label="Due">{r.due || "—"}</td>
                      <td data-label="Total">{money(t.total, r.currency)}</td>
                      <td data-label="Paid">{money(t.paid, r.currency)}</td>
                      <td data-label="Balance">
                        {money(t.balance, r.currency)}
                      </td>
                      <td>
                        <span className="iv-status" data-paid={!t.balance}>
                          {t.status}
                        </span>
                        {r.due && r.due < today && t.balance > 0 && (
                          <small>Overdue</small>
                        )}
                      </td>
                      <td>
                        <div className="iv-actions">
                          <button
                            aria-label={"View " + r.number}
                            onClick={() => open(r, true)}
                          >
                            View
                          </button>
                          {!trash && (
                            <>
                              <button
                                aria-label={"Print " + r.number}
                                onClick={() => output("print", r)}
                              >
                                Print
                              </button>
                              <button
                                aria-label={"Edit " + r.number}
                                onClick={() => open(r)}
                              >
                                Edit
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Defaults
            s={settings}
            set={setSettings}
            logos={book.logos}
            save={() =>
              run(async () => {
                const data = await request({ action: "settings", settings });
                setBook({ ...book, settings: data.settings });
                setSettings(data.settings);
                if (!saved && !dirty) setInvoice(draft(data.settings));
                return "Defaults saved.";
              })
            }
          />
        </fieldset>
      ) : (
        <>
          <div className="iv-bar iv-controls">
            <button disabled={busy} onClick={back}>
              ← All invoices
            </button>
            <strong>
              {saved?.number || "New invoice"}{" "}
              {locked ? "· Trash" : dirty ? "· Unsaved" : ""}
            </strong>
            <fieldset disabled={busy || locked} className="iv-actions">
              <button
                disabled={!saved || dirty || !saved.customerEmail || paying}
                onClick={() => {
                  if (
                    confirm(
                      "Email " + saved?.number + " to " + i.customerEmail + "?",
                    )
                  )
                    action("email", {
                      confirmed: true,
                      requestId: crypto.randomUUID(),
                    });
                }}
              >
                Email
              </button>
              <button disabled={paying} onClick={() => output("print")}>
                Print
              </button>
              <button disabled={paying} onClick={() => output("pdf")}>
                PDF
              </button>
              {mode === "view" ? (
                !locked && (
                  <button className="primary" onClick={() => setMode("edit")}>
                    Edit
                  </button>
                )
              ) : (
                <button
                  disabled={paying || (!!saved && !dirty)}
                  className="primary"
                  onClick={() => output("save")}
                >
                  Save invoice
                </button>
              )}
            </fieldset>
            {message && <p role="status">{message}</p>}
          </div>
          <div className={mode === "view" ? "iv-view" : "iv-grid"}>
            <div className="iv-controls iv-stack">
              {mode === "edit" && (
                <fieldset
                  className="iv-card"
                  disabled={busy || locked || paying}
                >
                  <Editor
                    i={i}
                    saved={saved}
                    canPay={book.canPay}
                    change={(p) => {
                      setInvoice({ ...i, ...p });
                      setDirty(true);
                      setMessage("");
                    }}
                  />
                </fieldset>
              )}
              {saved && (mode === "edit" || locked) && (
                <fieldset disabled={busy} className="iv-card">
                  {!locked && book.canPay && calculate(saved).balance > 0 && (
                    <fieldset disabled={dirty}>
                      <h3>Record payment</h3>
                      {dirty && <p>Save edits before recording a payment.</p>}
                      <label>
                        Kind
                        <select
                          value={payment.kind}
                          onChange={(e) =>
                            updatePayment({ kind: e.target.value })
                          }
                        >
                          <option>Payment</option>
                          <option>Advance</option>
                        </select>
                      </label>
                      <Numeric
                        label={"Amount (" + saved.currency + ")"}
                        value={payment.amount}
                        onChange={(amount) => updatePayment({ amount })}
                      />
                      <Field
                        label="Payment date"
                        type="date"
                        value={payment.date}
                        onChange={(date) => updatePayment({ date })}
                      />
                      <Field
                        label="Note"
                        value={payment.note}
                        onChange={(note) => updatePayment({ note })}
                      />
                      <div className="iv-actions">
                        <button
                          className="primary"
                          onClick={() => {
                            paymentId.current ||= crypto.randomUUID();
                            action("payment", {
                              ...payment,
                              requestId: paymentId.current,
                            });
                          }}
                        >
                          Record payment
                        </button>
                        {paying && (
                          <button
                            onClick={() => updatePayment(initialPayment())}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </fieldset>
                  )}
                  {locked ? (
                    <div className="iv-actions">
                      <button onClick={() => action("restore")}>Restore</button>
                      <button
                        className="danger"
                        onClick={() => {
                          const confirmation = prompt(
                            "Type " +
                              saved.number +
                              " to permanently remove this invoice and history.",
                          );
                          if (confirmation !== null)
                            action("purge", { confirmation });
                        }}
                      >
                        Delete forever
                      </button>
                    </div>
                  ) : (
                    <button
                      className="danger"
                      disabled={dirty || paying}
                      onClick={() => {
                        if (confirm("Move " + saved.number + " to Trash?"))
                          action("delete");
                      }}
                    >
                      Move to Trash
                    </button>
                  )}
                </fieldset>
              )}
              {saved && <Timeline invoice={saved} />}
            </div>
            <div className="iv-preview">
              <Bill i={i} number={saved?.number} logo={book.settings.logo} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
