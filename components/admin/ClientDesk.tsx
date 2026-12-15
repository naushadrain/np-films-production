"use client";
import { FeedbackMessage, useFeedback } from "@/components/feedback/Feedback";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  changeRequestStatus,
  requestDetails,
} from "@/app/(dashboard)/admin/client-actions";
import {
  bookingFields,
  contactFields,
  requestStatuses,
  type Answers,
  type RequestStatus,
} from "@/config/inquiry";
import type { RequestSummary } from "@/lib/client-requests";
import { Details, Dialog } from "./Operations";

export const clientSections = [
  "Client Inquiries",
  "Bookings",
  "Clients",
  "Contact Messages",
] as const;
export type ClientSection = (typeof clientSections)[number];

function displayDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function RequestDialog({
  row,
  close,
}: {
  row: RequestSummary;
  close: () => void;
}) {
  const [answers, setAnswers] = useState<Answers>();
  const { feedback, setMessage: setNotice, setFeedback } = useFeedback();
  const [pending, start] = useTransition();
  const { id, kind } = row;
  useEffect(() => {
    let active = true;
    requestDetails(id, kind).then(
      (data) => {
        if (active) setAnswers(data);
      },
      () => {
        if (active)
          setNotice(
            "Could not load the request. Close and reopen it to retry.",
          );
      },
    );
    return () => {
      active = false;
    };
  }, [id, kind, setNotice]);
  const fields = kind === "booking" ? bookingFields : contactFields;
  return (
    <Dialog title={row.name} close={close}>
      <p>
        {row.reference} ·{" "}
        {kind === "booking" ? "Consultation request" : "Contact message"}
      </p>
      <p>Received with privacy consent on {displayDate(row.received)}.</p>
      <label className="cms-tools">
        Status
        <select
          value={row.status}
          disabled={pending}
          onChange={(event) => {
            const status = event.target.value as RequestStatus;
            start(async () => {
              try {
                setFeedback(
                  await changeRequestStatus(id, kind, row.status, status),
                );
              } catch {
                setNotice(
                  "Status could not be saved. Check your access and try again.",
                );
              }
            });
          }}
        >
          {requestStatuses[kind].map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </label>
      <FeedbackMessage feedback={feedback} />
      {answers ? (
        <Details
          data={Object.fromEntries(
            fields.map((field) => [
              field.label,
              answers[field.key] || "Not specified",
            ]),
          )}
        />
      ) : (
        !feedback.message && <p role="status">Loading submission…</p>
      )}
    </Dialog>
  );
}

export function ClientDesk({
  section,
  requests,
  compact = false,
}: {
  section: ClientSection;
  requests: RequestSummary[];
  compact?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("Newest");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState("");
  const [client, setClient] = useState("");
  const [calendar, setCalendar] = useState(false);
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [refreshing, refresh] = useTransition();
  const directory = section === "Clients";
  const bookings = section === "Bookings";
  const scope = requests.filter((r) =>
    bookings
      ? r.kind === "booking"
      : section === "Contact Messages"
        ? r.kind === "contact"
        : true,
  );
  const selectedRow = scope.find((r) => r.id === selected);
  const counts = new Map<string, number>();
  for (const r of scope) counts.set(r.email, (counts.get(r.email) ?? 0) + 1);
  const seen = new Set<string>();
  const needle = query.trim().toLowerCase();
  const matches = scope.filter((r) => {
    if (directory && client && r.email !== client) return false;
    if (calendar && !r.consultDate?.startsWith(day || month)) return false;
    if (status && r.status !== status) return false;
    if (
      ![r.name, r.email, r.phone, r.service, r.reference]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    )
      return false;
    if (directory && !client) {
      if (seen.has(r.email)) return false;
      seen.add(r.email);
    }
    return true;
  });
  if (sort === "Client name")
    matches.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "Event date")
    matches.sort((a, b) =>
      (a.eventDate || "9999").localeCompare(b.eventDate || "9999"),
    );
  if (sort === "Consultation date")
    matches.sort(
      (a, b) =>
        (a.consultDate || "").localeCompare(b.consultDate || "") ||
        (a.consultTime || "").localeCompare(b.consultTime || ""),
    );
  const size = compact ? 4 : 10;
  const pages = Math.max(1, Math.ceil(matches.length / size));
  const current = Math.min(page, pages - 1);
  const clientList = directory && !client;
  const statuses = [...new Set(scope.map((r) => r.status))];

  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <div>
          <p className="cms-kicker">Client management</p>
          <h2>{directory && client ? client : section}</h2>
        </div>
        <button
          className="outline-btn"
          disabled={refreshing}
          onClick={() => refresh(() => router.refresh())}
        >
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <div className="cms-tools">
        {client && (
          <button
            className="outline-btn"
            onClick={() => {
              setClient("");
              setPage(0);
              setStatus("");
              setQuery("");
            }}
          >
            All clients
          </button>
        )}
        <input
          type="search"
          aria-label={"Search " + section}
          placeholder={clientList ? "Search clients…" : "Search requests…"}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
        />
        {!clientList && (
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        <select
          aria-label="Sort records"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(0);
          }}
        >
          <option>Newest</option>
          <option>Client name</option>
          {!clientList && <option>Event date</option>}
          {bookings && <option>Consultation date</option>}
        </select>
        {bookings && (
          <button
            className="outline-btn"
            onClick={() => {
              if (!month)
                setMonth(
                  new Intl.DateTimeFormat("en-CA", {
                    year: "numeric",
                    month: "2-digit",
                    timeZone: "America/Chicago",
                  }).format(new Date()),
                );
              setCalendar(!calendar);
              setDay("");
              setPage(0);
            }}
          >
            {calendar ? "List view" : "Calendar view"}
          </button>
        )}
      </div>
      {calendar && month && (
        <>
          <label className="cms-tools">
            Consultation month (Dallas)
            <input
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) {
                  setMonth(e.target.value);
                  setDay("");
                  setPage(0);
                }
              }}
            />
            {day && (
              <button
                className="text-btn"
                onClick={() => {
                  setDay("");
                  setPage(0);
                }}
              >
                Show whole month
              </button>
            )}
          </label>
          <div className="calendar">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((w) => (
              <b key={w}>{w}</b>
            ))}
            {Array.from(
              { length: new Date(month + "-01T12:00:00Z").getUTCDay() },
              (_, i) => (
                <span key={"blank" + i} />
              ),
            )}
            {Array.from(
              {
                length: new Date(
                  Date.UTC(
                    Number(month.slice(0, 4)),
                    Number(month.slice(5)),
                    0,
                  ),
                ).getUTCDate(),
              },
              (_, i) => {
                const date = month + "-" + String(i + 1).padStart(2, "0");
                const count = scope.filter(
                  (r) => r.consultDate === date,
                ).length;
                return count ? (
                  <button
                    key={date}
                    aria-pressed={day === date}
                    aria-label={date + ", " + count + " requests"}
                    onClick={() => {
                      setDay(date);
                      setPage(0);
                    }}
                  >
                    {i + 1} ({count})
                  </button>
                ) : (
                  <span key={date}>{i + 1}</span>
                );
              },
            )}
          </div>
        </>
      )}
      {matches.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>{clientList ? "Phone" : "Request"}</th>
                <th>{clientList ? "Requests" : "Service"}</th>
                <th>{bookings ? "Consultation (Dallas)" : "Received"}</th>
                {!clientList && <th>Status</th>}
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {matches
                .slice(current * size, (current + 1) * size)
                .map((row) => (
                  <tr key={row.id}>
                    <td>
                      <b>{row.name}</b>
                      <small>{row.email}</small>
                    </td>
                    <td>
                      {clientList ? (
                        row.phone
                      ) : (
                        <>
                          {row.reference}
                          <small>
                            {row.kind === "booking" ? "Booking" : "Contact"}
                          </small>
                        </>
                      )}
                    </td>
                    <td>{clientList ? counts.get(row.email) : row.service}</td>
                    <td>
                      {bookings
                        ? row.consultDate + " " + row.consultTime
                        : displayDate(row.received)}
                    </td>
                    {!clientList && (
                      <td>
                        <span className="tag">{row.status}</span>
                      </td>
                    )}
                    <td>
                      <button
                        className="text-btn"
                        onClick={() => {
                          if (clientList) {
                            setClient(row.email);
                            setQuery("");
                            setPage(0);
                          } else setSelected(row.id);
                        }}
                      >
                        {clientList ? "View history" : "View request"}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="cms-empty">
          {scope.length
            ? "No records match these filters."
            : "No " + section.toLowerCase() + " yet."}
        </p>
      )}
      {pages > 1 && (
        <div className="pager">
          <span>
            Page {current + 1} of {pages}
          </span>
          <button disabled={!current} onClick={() => setPage(current - 1)}>
            Previous
          </button>
          <button
            disabled={current === pages - 1}
            onClick={() => setPage(current + 1)}
          >
            Next
          </button>
        </div>
      )}
      {selectedRow && (
        <RequestDialog
          key={selectedRow.id}
          row={selectedRow}
          close={() => setSelected("")}
        />
      )}
    </section>
  );
}
