import "server-only";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import {
  calculate,
  cents,
  content,
  date,
  decimal,
  defaults,
  limit,
  numberFor,
  type Content,
  type Invoice,
  type Settings,
} from "./model";

export class Problem extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
function conflict(
  message = "This record changed. Reload before continuing.",
): never {
  throw new Problem(message, 409);
}
const key = z.object({ id: z.int().positive(), revision: z.int().positive() });
const payment = z.object({
  requestId: z.uuid(),
  amount: decimal(limit).positive(),
  date: z.string().trim().pipe(date),
  kind: z.enum(["Advance", "Payment"]),
  note: z.string().trim().max(1000).default(""),
});
type Row = { id: number; revision: number; content: string; deleted: number };
export class Ledger {
  db: DatabaseSync;
  constructor(path: string) {
    const db = (this.db = new DatabaseSync(path));
    db.exec(`PRAGMA busy_timeout=5000;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS invoices(id INTEGER PRIMARY KEY AUTOINCREMENT,content TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,deleted INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS invoice_history(id INTEGER PRIMARY KEY AUTOINCREMENT,invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,kind TEXT NOT NULL,created INTEGER NOT NULL,detail TEXT NOT NULL,request_id TEXT UNIQUE);
CREATE INDEX IF NOT EXISTS invoice_events ON invoice_history(invoice_id,id);
CREATE TABLE IF NOT EXISTS invoice_settings(id INTEGER PRIMARY KEY CHECK(id=1),business TEXT NOT NULL,details TEXT NOT NULL,notes TEXT NOT NULL,logo TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0);`);
  }
  settings() {
    return this.db
      .prepare(
        "SELECT business,details,notes,logo,revision FROM invoice_settings",
      )
      .get() as Settings | undefined;
  }
  seed(s: Omit<Settings, "revision">) {
    this.db
      .prepare(
        "INSERT OR IGNORE INTO invoice_settings(id,business,details,notes,logo) VALUES(1,?,?,?,?)",
      )
      .run(s.business, s.details, s.notes, s.logo);
  }
  transaction<T>(fn: () => T, write = true) {
    this.db.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
    try {
      const result = fn();
      this.db.exec("COMMIT");
      return result;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  read(row: Row): Invoice {
    const history = this.db
      .prepare(
        "SELECT kind,created,detail FROM invoice_history WHERE invoice_id=? ORDER BY id DESC",
      )
      .all(row.id)
      .map((h) => ({
        kind: String(h.kind),
        created: Number(h.created),
        detail: JSON.parse(String(h.detail)),
      }));
    return {
      ...JSON.parse(row.content),
      id: row.id,
      number: numberFor(row.id),
      revision: row.revision,
      deleted: !!row.deleted,
      history,
    };
  }
  one(id: number) {
    const row = this.db.prepare("SELECT * FROM invoices WHERE id=?").get(id) as
      Row | undefined;
    if (!row) throw new Problem("Invoice not found.", 404);
    return this.read(row);
  }
  list() {
    return this.transaction(
      () => ({
        settings: this.settings(),
        invoices: this.db
          .prepare("SELECT * FROM invoices ORDER BY id DESC")
          .all()
          .map((row) => this.read(row as Row)),
      }),
      false,
    );
  }
  log(
    id: number,
    kind: string,
    detail: object,
    requestId: string | null = null,
  ) {
    this.db
      .prepare(
        "INSERT INTO invoice_history(invoice_id,kind,created,detail,request_id) VALUES(?,?,?,?,?)",
      )
      .run(id, kind, Date.now(), JSON.stringify(detail), requestId);
  }
  write(
    action: string,
    b: Record<string, unknown>,
    logos: string[],
    canPay: boolean,
  ) {
    return this.transaction(() => {
      if (action === "settings") {
        const s = defaults.parse(b.settings ?? b);
        if (!logos.includes(s.logo)) throw new Problem("Select a stored logo.");
        if (
          !this.db
            .prepare(
              "UPDATE invoice_settings SET business=?,details=?,notes=?,logo=?,revision=revision+1 WHERE revision=?",
            )
            .run(s.business, s.details, s.notes, s.logo, s.revision).changes
        )
          conflict();
        return {};
      }
      if (action === "create") {
        const snapshot = content.parse(b.content ?? b);
        if (snapshot.paid && !canPay)
          throw new Problem("Payment permission required.", 403);
        const id = Number(
          this.db
            .prepare("INSERT INTO invoices(content) VALUES(?)")
            .run(JSON.stringify(snapshot)).lastInsertRowid,
        );
        this.log(id, "Created", { snapshot });
        if (snapshot.paid)
          this.log(id, "Advance", {
            amount: snapshot.paid,
            date: snapshot.date,
            currency: snapshot.currency,
            balance: calculate(snapshot).balance / 100,
          });
        return { id };
      }
      const { id, revision } = key.parse(b);
      const i = this.one(id);
      if (action === "payment" && !canPay)
        throw new Problem("Payment permission required.", 403);
      if (action === "payment" || action === "email") {
        const uuid = z.uuid().parse(b.requestId).toLowerCase();
        const prior = this.db
          .prepare(
            "SELECT invoice_id,kind,detail FROM invoice_history WHERE request_id=?",
          )
          .get(uuid);
        if (prior) {
          if (
            action === "payment" &&
            prior.invoice_id === id &&
            ["Advance", "Payment"].includes(String(prior.kind))
          ) {
            const p = payment.parse(b),
              d = JSON.parse(String(prior.detail));
            if (
              prior.kind === p.kind &&
              p.amount === d.amount &&
              p.date === d.date &&
              p.note === d.note
            )
              return { id };
          }
          conflict("Request ID already used.");
        }
      }
      if (revision !== i.revision) conflict();
      if (i.deleted !== (action === "restore" || action === "purge"))
        conflict("Check the invoice in Active or Trash.");
      let snapshot: Content = content.parse(i);
      if (action === "purge") {
        if (b.confirmation !== i.number)
          throw new Problem("Enter the exact invoice number.");
        if (
          i.history.some(
            (h) =>
              h.kind === "Email" &&
              h.detail.status === "Sending" &&
              h.created > Date.now() - 600000,
          )
        )
          conflict("Email is still in progress.");
        this.db.prepare("DELETE FROM invoices WHERE id=?").run(id);
        return {};
      }
      if (action === "email") {
        if (!i.customerEmail || b.confirmed !== true)
          throw new Problem("Confirm the saved email address.");
        const requestId = z.uuid().parse(b.requestId).toLowerCase();
        const now = Date.now();
        if (
          this.db
            .prepare(
              "SELECT 1 FROM invoice_history WHERE kind='Email' AND ((invoice_id=? AND created>?) OR created>?) ORDER BY id DESC LIMIT 1",
            )
            .get(id, now - 60000, now - 1000) ||
          Number(
            this.db
              .prepare(
                "SELECT count(*) AS n FROM invoice_history WHERE kind='Email' AND created>?",
              )
              .get(now - 3600000)?.n,
          ) >= 30
        )
          throw new Problem("Email limit reached. Try again later.", 429);
        this.log(
          id,
          "Email",
          { snapshot, recipient: i.customerEmail, status: "Sending" },
          requestId,
        );
        return { id, mail: { snapshot, requestId, number: i.number } };
      }
      if (action === "edit") {
        snapshot = content.parse({
          ...z.record(z.string(), z.unknown()).parse(b.content ?? b),
          paid: i.paid,
        });
        if (i.paid && snapshot.currency !== i.currency)
          throw new Problem("Currency is locked after payment.");
        this.log(id, "Edited", { snapshot });
      } else if (action === "payment") {
        const p = payment.parse(b);
        if (cents(p.amount) > calculate(i).balance)
          throw new Problem("Payment exceeds remaining balance.");
        snapshot.paid = (cents(i.paid) + cents(p.amount)) / 100;
        this.log(
          id,
          p.kind,
          {
            amount: p.amount,
            date: p.date,
            note: p.note,
            currency: i.currency,
            balance: calculate(snapshot).balance / 100,
          },
          p.requestId.toLowerCase(),
        );
      } else if (action === "delete" || action === "restore") {
        this.log(id, action === "delete" ? "Trashed" : "Restored", {});
      } else throw new Problem("Unknown action.");
      this.db
        .prepare(
          "UPDATE invoices SET content=?,deleted=?,revision=revision+1 WHERE id=?",
        )
        .run(JSON.stringify(snapshot), Number(action === "delete"), id);
      return { id };
    });
  }
  finish(requestId: string, status: string) {
    this.db
      .prepare(
        "UPDATE invoice_history SET detail=json_set(detail,'$.status',?) WHERE request_id=? AND kind='Email'",
      )
      .run(status, requestId);
  }
}
