"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { bookings, dateLabel, examples, statuses } from "./Sample";
import { Icon } from "./Icons";

export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="cms-dialog"
      onCancel={close}
      aria-label={title}
    >
      <div className="panel-heading">
        <h2>{title}</h2>
        <button className="icon-btn" aria-label="Close dialog" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Details({ data }: { data: Record<string, string> }) {
  return (
    <dl className="details">
      {Object.entries(data).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Inquiries({ preview }: { preview: boolean }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState("Newest");
  const [page, setPage] = useState(0);
  const [item, setItem] = useState<(typeof examples)[number]>();
  const records = (preview ? examples : [])
    .filter(
      (r) =>
        (!filter || r.status === filter) &&
        [r.name, r.email, r.service, r.location]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Client name"
        ? a.name.localeCompare(b.name)
        : sort === "Event date"
          ? a.date.localeCompare(b.date)
          : b.received.localeCompare(a.received),
    );
  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <div>
          <p className="cms-kicker">Client desk</p>
          <h2>Recent inquiries</h2>
        </div>
        <span className="tag">{records.length} inquiries</span>
      </div>
      <div className="cms-tools">
        <input
          aria-label="Search inquiries"
          placeholder="Search inquiries…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <select
          aria-label="Inquiry status"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(0);
          }}
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Sort inquiries"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(0);
          }}
        >
          {["Newest", "Client name", "Event date"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {records.length ? (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Client / email",
                    "Service",
                    "Event date",
                    "Location",
                    "Received",
                    "Status",
                    "Actions",
                  ].map((s) => (
                    <th key={s}>{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.slice(page * 4, page * 4 + 4).map((r) => (
                  <tr key={r.email}>
                    <td>
                      <b>{r.name}</b>
                      <small>{r.email}</small>
                    </td>
                    <td>{r.service}</td>
                    <td>{dateLabel(r.date)}</td>
                    <td>{r.location}</td>
                    <td>{dateLabel(r.received)}</td>
                    <td>
                      <span className="tag">{r.status}</span>
                    </td>
                    <td>
                      <button className="text-btn" onClick={() => setItem(r)}>
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span>
              Page {page + 1} of {Math.ceil(records.length / 4)}
            </span>
            <button disabled={!page} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <button
              disabled={(page + 1) * 4 >= records.length}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <p className="cms-empty">
          {preview
            ? "No inquiries match your filters."
            : "Submitted inquiries are delivered to the studio inbox. Inbox synchronization is pending."}
        </p>
      )}
      {item && (
        <Dialog title={item.name} close={() => setItem(undefined)}>
          <Details
            data={{
              Email: item.email,
              Service: item.service,
              "Event date": dateLabel(item.date),
              Location: item.location,
              Received: dateLabel(item.received),
              Status: item.status,
            }}
          />
        </Dialog>
      )}
    </section>
  );
}
export function Bookings({ preview }: { preview: boolean }) {
  const [calendar, setCalendar] = useState(false);
  const [month, setMonth] = useState("2026-12");
  const [item, setItem] = useState<(typeof bookings)[number]>();
  const rows = preview ? bookings : [];
  const first = new Date(month + "-01T12:00:00Z");
  const count = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return (
    <section className="cms-panel">
      <div className="panel-heading">
        <div>
          <p className="cms-kicker">Production calendar</p>
          <h2>Upcoming bookings</h2>
        </div>
        <button className="outline-btn" onClick={() => setCalendar(!calendar)}>
          <Icon name="calendar" />
          {calendar ? "List" : "Calendar"}
        </button>
      </div>
      {calendar ? (
        <>
          <label className="cms-tools">
            Month{" "}
            <input
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) setMonth(e.target.value);
              }}
            />
          </label>
          <div className="calendar">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((w) => (
              <b key={w}>{w}</b>
            ))}
            {Array.from({ length: first.getUTCDay() }, (_, i) => (
              <span key={"blank" + i} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const b = rows.find(
                (r) => r.date === month + "-" + String(i + 1).padStart(2, "0"),
              );
              return b ? (
                <button title={b.service} key={i} onClick={() => setItem(b)}>
                  {i + 1}
                </button>
              ) : (
                <span key={i}>{i + 1}</span>
              );
            })}
          </div>
        </>
      ) : rows.length ? (
        <div>
          {rows.map((r) => (
            <button
              className="booking-row"
              key={r.name}
              onClick={() => setItem(r)}
            >
              <time>
                <small>{dateLabel(r.date).split(" ")[0]}</small>
                {Number(r.date.slice(-2))}
              </time>
              <span>
                <b>{r.service}</b>
                <small>
                  {r.name} · {r.location}
                </small>
              </span>
              <Icon name="arrow" />
            </button>
          ))}
        </div>
      ) : (
        <p className="cms-empty">No booking calendar is connected.</p>
      )}
      {item && (
        <Dialog title={item.service} close={() => setItem(undefined)}>
          <Details
            data={{
              Client: item.name,
              Date: dateLabel(item.date),
              "Dallas time": item.time,
              Location: item.location,
              Package: item.package,
              Status: item.status,
            }}
          />
        </Dialog>
      )}
    </section>
  );
}
