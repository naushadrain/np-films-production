import { calculate, money, totals, type Content } from "@/lib/invoices/model";
export function Bill({
  i,
  number,
  logo,
}: {
  i: Content;
  number?: string;
  logo: string;
}) {
  const t = calculate(i);
  return (
    <article className="bill">
      <div className="bill-head">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width="110" height="64" />
          <strong>{i.business}</strong>
          {i.businessDetails && <p>{i.businessDetails}</p>}
        </div>
        <div>
          <b>INVOICE</b>
          <p>{number || "DRAFT — not saved"}</p>
          {i.date && <p>Date　{i.date}</p>}
          {i.due && <p>Due　{i.due}</p>}
        </div>
      </div>
      <section>
        <h3>BILL TO</h3>
        <strong>{i.customer}</strong>
        {i.customerEmail && <p>{i.customerEmail}</p>}
        {i.customerDetails && <p>{i.customerDetails}</p>}
      </section>
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Hours</th>
            <th>Hourly rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {i.items.map((item, n) => (
            <tr key={n}>
              <td>{item.description}</td>
              <td>{item.quantity}</td>
              <td>{money(item.rate * 100)}</td>
              <td>{money(t.lines[n])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="bill-totals">
        {totals(i).map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <span>{value}</span>
          </div>
        ))}
      </div>
      {i.notes && (
        <section>
          <h3>PAYMENT INSTRUCTIONS / NOTES</h3>
          <p>{i.notes}</p>
        </section>
      )}
    </article>
  );
}
