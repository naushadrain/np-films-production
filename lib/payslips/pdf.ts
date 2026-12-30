import "server-only";
import PDFDocument from "pdfkit";
import { site } from "@/config/site";
import { fontFor, graphemes, logoBytes, registerFonts, runs } from "@/lib/invoices/pdf";
import {
  balance, hours, methods, payslipNumber, shiftMinutes, shiftPay, usd, usDate, usTime,
  type PayslipInput,
} from "./model";

const margin = 48;
const columns = [
  { title: "Date", width: 68 },
  { title: "Event and address", width: 0 },
  { title: "Start", width: 62 },
  { title: "End", width: 62 },
  { title: "Hours", width: 52, right: true },
  { title: "Rate / hour", width: 78, right: true },
  { title: "Total pay", width: 88, right: true },
];

/** US Letter, landscape, so every timesheet column fits on one line. */
export async function payslipPdf(p: PayslipInput & { number: number }, business: string) {
  const image = await logoBytes(site.logo.src);
  const doc = new PDFDocument({
    size: "LETTER",
    layout: "landscape",
    margin,
    info: { Title: payslipNumber(p.number) },
  });
  registerFonts(doc);
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (b) => chunks.push(b));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  const right = doc.page.width - margin;
  const bottom = doc.page.height - margin;
  const flexible = right - margin - columns.reduce((sum, c) => sum + c.width, 0);
  const widths = columns.map((c) => c.width || flexible);

  const measure = (s: string) => runs(s).reduce((sum, r) => sum + doc.font(fontFor(r)).widthOfString(r), 0);
  function draw(s: string, x: number, y: number, size = 10, alignRight = false) {
    doc.fontSize(size).fillColor("#20242a");
    if (alignRight) x -= measure(s);
    for (const r of runs(s)) {
      doc.font(fontFor(r)).text(r, x, y, { lineBreak: false });
      x += doc.widthOfString(r);
    }
  }
  function wrap(value: string, width: number, size = 10) {
    doc.fontSize(size);
    const lines: string[] = [];
    let line = "";
    for (const token of value.split(/(\s+)/)) {
      if (line && measure(line + token) > width) {
        lines.push(line.trimEnd());
        line = "";
      }
      if (measure(token) <= width) line += line ? token : token.trimStart();
      else
        for (const { segment } of graphemes.segment(token)) {
          if (measure(line + segment) > width) {
            lines.push(line);
            line = "";
          }
          line += segment;
        }
    }
    if (line.trim()) lines.push(line.trimEnd());
    return lines;
  }
  let y = margin;
  function row(cells: string[][]) {
    let x = margin;
    cells.forEach((lines, n) => {
      const { right: alignRight } = columns[n];
      lines.forEach((s, i) => draw(s, alignRight ? x + widths[n] - 6 : x + 6, y + i * 15, 10, alignRight));
      x += widths[n];
    });
    y += Math.max(...cells.map((c) => c.length)) * 15;
  }
  function heading() {
    doc.rect(margin, y, right - margin, 25).fill("#eff1f2");
    y += 5;
    row(columns.map((c) => [c.title]));
    y += 12;
  }

  doc.image(image, margin, y, { fit: [120, 56] });
  draw("PAYSLIP", right, y, 23, true);
  draw(payslipNumber(p.number), right, y + 34, 12, true);
  y += 68;
  for (const [text, size] of [[business, 11], [p.name, 16], [p.position, 11]] as const) {
    for (const line of wrap(text, right - margin, size)) {
      draw(line, margin, y, size);
      y += size + 8;
    }
  }
  y += 12;
  heading();
  for (const s of p.shifts) {
    const place = [...wrap(s.event, flexible - 12), ...wrap(s.address, flexible - 12)];
    if (y + place.length * 15 + 12 > bottom) {
      doc.addPage();
      y = margin;
      heading();
    }
    row([
      [usDate(s.date)], place, [usTime(s.start)], [usTime(s.end)],
      [hours(shiftMinutes(s))], [usd(s.rate * 100)], [usd(shiftPay(s))],
    ]);
    y += 5;
    doc.moveTo(margin, y).lineTo(right, y).strokeColor("#dddddd").stroke();
    y += 7;
  }
  function room(height: number) {
    if (y + height > bottom) {
      doc.addPage();
      y = margin;
    }
  }
  const total = balance(p);
  if (p.payments.length) {
    room(70);
    y += 14;
    draw("PAYMENTS", margin, y, 11);
    y += 24;
    for (const { date, method, note, amount } of p.payments) {
      const lines = wrap(note, 380);
      const height = Math.max(1, lines.length) * 15 + 6;
      room(height);
      draw(usDate(date), margin + 6, y);
      draw(methods[method], margin + 90, y);
      lines.forEach((line, n) => draw(line, margin + 160, y + n * 15));
      draw(usd(amount * 100), right - 6, y, 10, true);
      y += height;
    }
  }
  room(145);
  y += 12;
  for (const [text, value, size] of [
    ["Total hours", hours(total.minutes), 10],
    ["Total pay", usd(total.pay), 12],
    ["Paid in cash", usd(total.cash), 10],
    ["Paid online", usd(total.online), 10],
    ["Total paid", usd(total.paid), 10],
    ["Remaining", usd(total.remaining), 13],
  ] as const) {
    draw(text, right - 220, y, size);
    draw(value, right - 6, y, size, true);
    y += size + 11;
  }
  doc.end();
  return result;
}
