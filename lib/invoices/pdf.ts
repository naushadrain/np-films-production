import "server-only";
import PDFDocument from "pdfkit";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { site } from "@/config/site";
import { readMedia, uploadedUrl } from "@/lib/uploads";
import { calculate, money, totals, type Invoice } from "./model";

export async function logoBytes(path: string) {
  const match = uploadedUrl.exec(path);
  const media = match && (await readMedia(match[1], match[2]));
  const bytes = media
    ? Buffer.from(await new Response(media.body).arrayBuffer())
    : await readFile("public" + site.logo.src);
  return sharp(bytes).resize(320, 160, { fit: "inside" }).png().toBuffer();
}
const devanagari = /[\u0900-\u097f]/;
export const runs = (s: string) =>
  s.split(/([\u0900-\u097f\u200c\u200d]+|[\u0100-\u024f]+)/u).filter(Boolean);
export const graphemes = new Intl.Segmenter("ne", { granularity: "grapheme" });
export function registerFonts(doc: PDFKit.PDFDocument) {
  for (const subset of ["devanagari", "latin", "latin-ext"]) {
    doc.registerFont(
      subset,
      "node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-" +
        subset +
        "-400-normal.woff",
    );
  }
}
export const fontFor = (s: string) =>
  devanagari.test(s)
    ? "devanagari"
    : /[\u0100-\u024f]/.test(s)
      ? "latin-ext"
      : "latin";
export async function invoicePdf(i: Invoice, logo: string) {
  const image = await logoBytes(logo);
  const doc = new PDFDocument({
    size: "A4",
    margin: 48,
    info: { Title: i.number },
  });
  registerFonts(doc);
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (b) => chunks.push(b));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  const right = doc.page.width - 48,
    bottom = doc.page.height - 48;
  let y = 48;
  const font = (s: string) => doc.font(fontFor(s));
  function width(s: string) {
    return runs(s).reduce((sum, r) => sum + font(r).widthOfString(r), 0);
  }
  function draw(s: string, x: number, size = 10, alignRight = false) {
    doc.fontSize(size).fillColor("#20242a");
    if (alignRight) x -= width(s);
    for (const r of runs(s)) {
      font(r).text(r, x, y, { lineBreak: false });
      x += doc.widthOfString(r);
    }
  }
  function room(height: number, table = false) {
    if (y + height > bottom) {
      doc.addPage();
      y = 48;
      if (table) heading();
    }
  }
  function paragraph(value: string, w: number, size = 10, table = false) {
    if (!value) return;
    doc.fontSize(size);
    function line(s: string) {
      room(size + 7, table);
      draw(s, 48, size);
      y += size + 7;
    }
    for (const part of value.split(/\r?\n/)) {
      let current = "";
      for (const token of part.split(/(\s+)/)) {
        if (width(current + token) > w && current) {
          line(current.trimEnd());
          current = "";
        }
        if (width(token) > w) {
          for (const { segment } of graphemes.segment(token)) {
            if (width(current + segment) > w) {
              line(current);
              current = "";
            }
            current += segment;
          }
        } else current += current ? token : token.trimStart();
      }
      line(current);
    }
  }
  function heading() {
    doc.rect(48, y, right - 48, 26).fill("#eff1f2");
    y += 5;
    draw("Service", 48);
    draw("Hours", 305, 10, true);
    draw("Hourly rate", 410, 10, true);
    draw("Amount", right, 10, true);
    y += 27;
  }
  doc.image(image, 48, y, { fit: [120, 56] });
  draw("INVOICE", right, 23, true);
  y += 34;
  draw(i.number, right, 12, true);
  y += 22;
  draw("Date   " + i.date, right, 10, true);
  y += 17;
  if (i.due) draw("Due   " + i.due, right, 10, true);
  y = 112;
  paragraph(i.business, 275, 15);
  paragraph(i.businessDetails, 275);
  y = Math.max(y, 145) + 16;
  room(45);
  paragraph("BILL TO", 490, 9);
  paragraph(i.customer, 490, 13);
  paragraph(i.customerEmail, 490);
  paragraph(i.customerDetails, 490);
  y += 18;
  room(64);
  heading();
  const t = calculate(i);
  i.items.forEach((item, n) => {
    room(28, true);
    draw(String(item.quantity), 305, 10, true);
    draw(money(item.rate * 100), 410, 10, true);
    draw(money(t.lines[n]), right, 10, true);
    paragraph(item.description, 205, 10, true);
    y += 4;
    doc.moveTo(48, y).lineTo(right, y).strokeColor("#ddd").stroke();
    y += 7;
  });
  room(148);
  y += 9;
  for (const [label, value] of totals(i)) {
    const size = label === "Balance due" ? 12 : 10;
    draw(label, 275, size);
    draw(value, right, size, true);
    y += 21;
  }
  if (i.notes) {
    room(60);
    y += 18;
    paragraph("PAYMENT INSTRUCTIONS / NOTES", 490, 9);
    paragraph(i.notes, 490);
  }
  doc.end();
  return result;
}
