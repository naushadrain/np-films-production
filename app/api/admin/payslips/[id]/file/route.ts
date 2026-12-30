/** Private payslip attachment. PUT sends the raw file as the body, with its name in the query. */
import { parseId, parseRevision, reply, withPayroll } from "@/lib/payslips/api";
import { attachmentLimit } from "@/lib/payslips/model";
import { findPayslip, present, Problem, updatePayslip } from "@/lib/payslips/store";
import { readPayslipFile, removePayslipFile, savePayslipFile } from "@/lib/uploads";

type Context = RouteContext<"/api/admin/payslips/[id]/file">;

/** Stops reading at the limit, whatever Content-Length claims. */
async function readBody(request: Request) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > attachmentLimit) {
      await reader.cancel();
      throw new Problem("Choose a file up to 10 MB.", 413);
    }
    chunks.push(value);
  }
  if (!size) throw new Problem("Choose a file to attach.");
  return new Uint8Array(Buffer.concat(chunks));
}

export function GET(request: Request, { params }: Context) {
  return withPayroll(request, async () => {
    const { attachment } = await findPayslip(parseId((await params).id));
    if (!attachment) throw new Problem("No file attached.", 404);
    return new Response(await readPayslipFile(attachment.key), {
      headers: {
        "Content-Type": attachment.type,
        "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(attachment.name).replace(/['()*]/g, escape),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
export function PUT(request: Request, { params }: Context) {
  return withPayroll(request, async (actor) => {
    const id = parseId((await params).id);
    const revision = parseRevision(request);
    const name = (new URL(request.url).searchParams.get("name") || "attachment").toWellFormed().slice(0, 200).toWellFormed();
    const previous = await findPayslip(id);
    if (previous.revision !== revision)
      throw new Problem("This payslip changed. Reload before continuing.", 409);
    const attachment = await savePayslipFile(await readBody(request), name);
    let row;
    try {
      row = await updatePayslip(id, revision, { attachment }, actor);
    } catch (error) {
      await removePayslipFile(attachment.key);
      throw error;
    }
    if (previous.attachment) await removePayslipFile(previous.attachment.key);
    return reply({ payslip: present(row) });
  });
}
export function DELETE(request: Request, { params }: Context) {
  return withPayroll(request, async (actor) => {
    const id = parseId((await params).id);
    const revision = parseRevision(request);
    const previous = await findPayslip(id);
    const row = await updatePayslip(id, revision, { attachment: null }, actor);
    if (previous.attachment) await removePayslipFile(previous.attachment.key);
    return reply({ payslip: present(row) });
  });
}
