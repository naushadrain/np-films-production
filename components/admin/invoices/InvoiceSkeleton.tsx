import "./invoice-skeleton.css";

export function InvoiceSkeleton() {
  return (
    <div
      className="invoice-skeleton"
      role="status"
      aria-label="Loading invoices"
      aria-busy="true"
    >
      <div aria-hidden="true" className="invoice-placeholder-tools">
        <i />
        <i />
      </div>
      <div aria-hidden="true" className="invoice-placeholder-summary">
        <i />
        <i />
        <i />
      </div>
      <div aria-hidden="true" className="invoice-placeholder-table">
        {Array.from({ length: 7 }, (_, index) => (
          <div key={index}>
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
    </div>
  );
}
