"use client";

import { useSyncExternalStore } from "react";
import { InvoiceSkeleton } from "@/components/admin/invoices/InvoiceSkeleton";

function subscribe(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

export default function Loading() {
  const invoices = useSyncExternalStore(
    subscribe,
    () => location.hash === "#invoices",
    () => false,
  );
  if (invoices)
    return (
      <div className="cms">
        <div className="cms-rail" aria-hidden="true" />
        <div className="cms-main">
          <div className="cms-top" aria-hidden="true" />
          <div className="cms-body">
            <h1>Invoices</h1>
            <InvoiceSkeleton />
          </div>
        </div>
      </div>
    );
  return (
    <div
      className="admin-loading"
      role="status"
      aria-label="Loading studio dashboard"
    >
      <i />
      <i />
      <i />
    </div>
  );
}
