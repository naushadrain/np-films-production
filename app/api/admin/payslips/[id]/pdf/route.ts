import { parseId, withPayroll } from "@/lib/payslips/api";
import { payslipNumber } from "@/lib/payslips/model";
import { payslipPdf } from "@/lib/payslips/pdf";
import { findPayslip } from "@/lib/payslips/store";
import { studioSettings } from "@/lib/website-settings";

export function GET(request: Request, { params }: RouteContext<"/api/admin/payslips/[id]/pdf">) {
  return withPayroll(request, async () => {
    const row = await findPayslip(parseId((await params).id));
    const { values } = await studioSettings();
    return new Response(new Uint8Array(await payslipPdf(row, values.name)), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${payslipNumber(row.number)}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  });
}
