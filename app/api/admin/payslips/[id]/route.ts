import { parseId, parseRevision, reply, withPayroll } from "@/lib/payslips/api";
import { payslipInput } from "@/lib/payslips/model";
import { deletePayslip, present, updatePayslip } from "@/lib/payslips/store";
import { removePayslipFile } from "@/lib/uploads";

type Context = RouteContext<"/api/admin/payslips/[id]">;

export function PATCH(request: Request, { params }: Context) {
  return withPayroll(request, async (actor) => {
    const id = parseId((await params).id);
    const revision = parseRevision(request);
    const input = payslipInput.parse(await request.json());
    return reply({ payslip: present(await updatePayslip(id, revision, input, actor)) });
  });
}
export function DELETE(request: Request, { params }: Context) {
  return withPayroll(request, async (actor) => {
    const row = await deletePayslip(parseId((await params).id), parseRevision(request), actor);
    if (row.attachment) await removePayslipFile(row.attachment.key);
    return reply({});
  });
}
