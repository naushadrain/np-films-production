import { reply, withPayroll } from "@/lib/payslips/api";
import { payslipInput } from "@/lib/payslips/model";
import { createPayslip, listPayslips, present } from "@/lib/payslips/store";

export function GET(request: Request) {
  return withPayroll(request, async () => reply({ payslips: await listPayslips() }));
}
export function POST(request: Request) {
  return withPayroll(request, async (actor) => {
    const input = payslipInput.parse(await request.json());
    return reply({ payslip: present(await createPayslip(input, actor)) }, 201);
  });
}
