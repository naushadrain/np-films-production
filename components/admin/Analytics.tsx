"use client";
import { useState } from "react";
import { bookings, dateLabel, examples } from "./Sample";

const metrics = [
  "Website visitors",
  "Monthly bookings",
  "Client inquiries",
  "Inquiry services",
  "Portfolio categories",
  "Booking status",
  "Traffic sources",
];
const end = "2026-12-09";
const day = 86400000;
const days = Array.from({ length: 90 }, (_, i) => {
  const date = new Date(Date.parse(end) - (89 - i) * day)
    .toISOString()
    .slice(0, 10);
  const organic = Math.round(34 + i * 0.7 + 18 * Math.sin(i * 0.6));
  const direct = 10 + (i % 15);
  const social = 6 + (i % 11);
  return { date, organic, direct, social, visitors: organic + direct + social };
});
export const sampleMonthlyVisitors = days
  .slice(-30)
  .reduce((sum, d) => sum + d.visitors, 0);
export const priorMonthlyVisitors = days
  .slice(-60, -30)
  .reduce((sum, d) => sum + d.visitors, 0);
function tally(labels: string[]) {
  const counts = new Map<string, number>();
  labels.forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}
export function Analytics({ preview }: { preview: boolean }) {
  const [metric, select] = useState(metrics[0]);
  const [period, setPeriod] = useState("30");
  const [from, setFrom] = useState("2026-11-10");
  const [to, setTo] = useState(end);
  const start =
    period === "custom"
      ? from
      : new Date(Date.parse(end) - (Number(period) - 1) * day)
          .toISOString()
          .slice(0, 10);
  const stop = period === "custom" ? to : end;
  const within = (date: string) => date >= start && date <= stop;
  const points = days.filter((d) => within(d.date));
  const inquiries = examples.filter((i) => within(i.received));
  // Sample bookings use the inquiry receipt date as the reservation creation date.
  const reservations = bookings
    .map((b) => ({
      ...b,
      created: examples.find((i) => i.name === b.name)!.received,
    }))
    .filter((b) => within(b.created));
  const values = points.map((p) =>
    metric === metrics[2]
      ? inquiries.filter((i) => i.received === p.date).length
      : p.visitors,
  );
  const maximum = Math.max(1, ...values);
  const coords = values
    .map((n, i) =>
      [
        (i / Math.max(1, values.length - 1)) * 600,
        108 - (n / maximum) * 94,
      ].join(","),
    )
    .join(" ");
  const previousStart =
    Date.parse(start) - (Date.parse(stop) - Date.parse(start) + day);
  const previousPoints = days.filter(
    (p) => Date.parse(p.date) >= previousStart && p.date < start,
  );
  const total = values.reduce((a, b) => a + b, 0);
  const last =
    metric === metrics[2]
      ? examples.filter(
          (i) => Date.parse(i.received) >= previousStart && i.received < start,
        ).length
      : previousPoints.reduce((n, p) => n + p.visitors, 0);
  const rows: [string, number][] =
    metric === metrics[1]
      ? tally(reservations.map((b) => b.created.slice(0, 7)))
      : metric === metrics[3]
        ? tally(
            inquiries.map((i) =>
              i.service.includes("cinematography")
                ? "Cinematography"
                : "Photography",
            ),
          )
        : metric === metrics[4]
          ? tally(
              points.flatMap((p, i) =>
                Array.from(
                  { length: p.visitors },
                  (_, n) =>
                    [
                      "Weddings",
                      "Weddings",
                      "Engagements",
                      "Portraits",
                      "Events",
                    ][(n + i) % 5],
                ),
              ),
            )
          : metric === metrics[5]
            ? tally(reservations.map((b) => b.status))
            : ["Organic", "Direct", "Social"].map((s, i) => [
                s,
                points.reduce(
                  (n, p) => n + [p.organic, p.direct, p.social][i],
                  0,
                ),
              ]);
  return (
    <section className="cms-panel analytics">
      <div className="panel-heading">
        <div>
          <p className="cms-kicker">Performance</p>
          <h2>Studio analytics</h2>
        </div>
        <select
          aria-label="Analytics date range"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        >
          {["7", "30", "90"].map((n) => (
            <option key={n} value={n}>
              Last {n} days
            </option>
          ))}
          <option value="custom">Custom range</option>
        </select>
      </div>
      {period === "custom" && (
        <div className="cms-tools">
          <label>
            From{" "}
            <input
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            To{" "}
            <input
              type="date"
              min={from}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
      )}
      <select
        className="metric-select"
        aria-label="Analytics metric"
        value={metric}
        onChange={(e) => select(e.target.value)}
      >
        {metrics.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      {!preview ? (
        <p className="cms-empty">
          Connect a reporting source to see activity for this period.
        </p>
      ) : !points.length || !start || !stop ? (
        <p className="cms-empty">No sample activity in this range.</p>
      ) : [metrics[0], metrics[2]].includes(metric) ? (
        <>
          <div className="chart-value">
            {total.toLocaleString("en-US")}{" "}
            <small>
              {previousPoints.length === points.length && last > 0
                ? Math.round(((total - last) / last) * 100) +
                  "% vs prior period"
                : "Prior period unavailable"}
            </small>
          </div>
          <svg
            className="trend"
            viewBox="0 0 600 115"
            preserveAspectRatio="none"
            role="img"
            aria-label={`${metric}: ${total} from ${start} to ${stop}`}
          >
            {[14, 46, 78, 108].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2="600"
                y2={y}
                stroke="var(--edge)"
                strokeDasharray="4 5"
              />
            ))}
            <polygon
              points={`0,108 ${coords} 600,108`}
              fill="var(--chart-fill)"
            />
            <polyline
              points={coords}
              fill="none"
              stroke="var(--signal)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <div className="axis">
            <span>{dateLabel(points[0].date)}</span>
            <span>{dateLabel(points[points.length - 1].date)}</span>
          </div>
        </>
      ) : rows.length ? (
        <div className="bars">
          {rows.map(([name, n]) => (
            <div key={name}>
              <span>{name}</span>
              <meter
                min={0}
                max={Math.max(1, ...rows.map((row) => row[1]))}
                value={n}
              />
              <b>{n}</b>
            </div>
          ))}
        </div>
      ) : (
        <p className="cms-empty">No records in this range.</p>
      )}
    </section>
  );
}
