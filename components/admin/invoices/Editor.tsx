import {
  currencies,
  type Content,
  type Invoice,
  type Settings,
  type Book,
  money,
} from "@/lib/invoices/model";
type FieldProps = {
  label: string;
  value: string;
  onChange: (s: string) => void;
  type?: string;
};
export function Field({ label, value, onChange, type = "text" }: FieldProps) {
  const props = {
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
  };
  return (
    <label>
      {label}
      {type === "area" ? (
        <textarea rows={3} {...props} />
      ) : (
        <input type={type} {...props} />
      )}
    </label>
  );
}
export function Numeric({
  label,
  value,
  onChange,
  locked = false,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  locked?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        min="0"
        step="0.01"
        readOnly={locked}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
    </label>
  );
}
export function Editor({
  i,
  saved,
  change,
  canPay,
}: {
  i: Content;
  saved?: Invoice;
  change: (patch: Partial<Content>) => void;
  canPay: boolean;
}) {
  const field = (key: keyof Content, label: string, type?: string) => (
    <Field
      label={label}
      type={type}
      value={String(i[key])}
      onChange={(v) => change({ [key]: v })}
    />
  );
  return (
    <>
      <details>
        <summary>Business details</summary>
        {field("business", "Business")}
        {field("businessDetails", "Contact details", "area")}
      </details>
      {field("customer", "Customer")}
      {field("customerEmail", "Customer email", "email")}
      {field("customerDetails", "Billing details", "area")}
      <div className="iv-pair">
        {field("date", "Invoice date", "date")}
        {field("due", "Due date", "date")}
      </div>
      <label>
        Currency
        <select
          disabled={!!saved?.paid}
          value={i.currency}
          onChange={(e) =>
            change({ currency: e.target.value as Content["currency"] })
          }
        >
          {currencies.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <h3>Services</h3>
      {i.items.map((item, n) => {
        const update = (patch: Partial<typeof item>) =>
          change({
            items: i.items.map((row, j) =>
              j === n ? { ...row, ...patch } : row,
            ),
          });
        return (
          <div className="iv-service" key={n}>
            <Field
              label={"Service " + (n + 1)}
              value={item.description}
              type="area"
              onChange={(description) => update({ description })}
            />
            <div className="iv-row">
              <Numeric
                label="Hours"
                value={item.quantity}
                onChange={(quantity) => update({ quantity })}
              />
              <Numeric
                label="Hourly rate"
                value={item.rate}
                onChange={(rate) => update({ rate })}
              />
              <button
                disabled={i.items.length === 1}
                aria-label={"Remove service " + (n + 1)}
                onClick={() =>
                  change({ items: i.items.filter((_, j) => j !== n) })
                }
              >
                ×
              </button>
            </div>
          </div>
        );
      })}
      <button
        disabled={i.items.length >= 100}
        onClick={() =>
          change({
            items: [...i.items, { description: "", quantity: 1, rate: 0 }],
          })
        }
      >
        + Add service
      </button>
      <div className="iv-pair">
        <Numeric
          label="Discount"
          value={i.discount}
          onChange={(discount) => change({ discount })}
        />
        <Numeric
          label="Tax (%)"
          value={i.tax}
          onChange={(tax) => change({ tax })}
        />
      </div>
      <Numeric
        label={saved ? "Amount paid" : "Opening advance"}
        value={i.paid}
        locked={!!saved || !canPay}
        onChange={(paid) => change({ paid })}
      />
      {field("notes", "Payment instructions / notes", "area")}
    </>
  );
}
export function Defaults({
  s,
  logos,
  set,
  save,
}: {
  s: Settings;
  logos: Book["logos"];
  set: (s: Settings) => void;
  save: () => void;
}) {
  return (
    <details className="iv-card iv-defaults">
      <summary>Invoice defaults</summary>
      <p>
        Business details and notes apply to future drafts. The logo applies to
        every invoice.
      </p>
      <Field
        label="Business"
        value={s.business}
        onChange={(business) => set({ ...s, business })}
      />
      <Field
        label="Business details"
        value={s.details}
        type="area"
        onChange={(details) => set({ ...s, details })}
      />
      <Field
        label="Payment instructions / notes"
        value={s.notes}
        type="area"
        onChange={(notes) => set({ ...s, notes })}
      />
      <label>
        Global logo
        <select
          value={s.logo}
          onChange={(e) => set({ ...s, logo: e.target.value })}
        >
          {logos.map((l) => (
            <option key={l.url} value={l.url}>
              {l.title}
            </option>
          ))}
        </select>
      </label>
      <button onClick={save}>Save defaults</button>
    </details>
  );
}
export function Timeline({ invoice }: { invoice: Invoice }) {
  return (
    <section className="iv-card iv-history">
      <h3>History</h3>
      {invoice.history.map(({ created, kind, detail: d }, n) => (
        <div key={n}>
          <b>{kind}</b> · {new Date(created).toLocaleString()}
          {d.amount !== undefined && (
            <p>
              {money(d.amount * 100, d.currency)} on {d.date} ·{" "}
              {money((d.balance ?? 0) * 100, d.currency)} left
            </p>
          )}
          {d.note && <p>{d.note}</p>}
          {d.status && (
            <p>
              {d.recipient} · {d.status}
            </p>
          )}
          {d.snapshot && (
            <details>
              <summary>Saved details</summary>
              <pre>{JSON.stringify(d.snapshot, null, 2)}</pre>
            </details>
          )}
        </div>
      ))}
    </section>
  );
}
