import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { authDb, type AuthDb } from "@/db/auth-client";
import { audit, payslip as table } from "@/db/schema";
import type { Attachment, Payslip, PayslipInput } from "./model";

export class Problem extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
type Row = typeof table.$inferSelect;
type Tx = Pick<AuthDb, "insert">;

export function present({ id, number, name, position, shifts, payments, revision, attachment }: Row): Payslip {
  return { id, number, name, position, shifts, payments, revision, attachment: attachment?.name ?? null };
}
const log = (tx: Tx, event: string, actorId: string) =>
  tx.insert(audit).values({ event: "cms.payslip." + event, actorId });
const match = (id: string, revision: number) => and(eq(table.id, id), eq(table.revision, revision));
function changed(row: Row | undefined): Row {
  if (!row) throw new Problem("This payslip changed or was deleted. Reload before continuing.", 409);
  return row;
}

export async function listPayslips() {
  return (await authDb().select().from(table).orderBy(desc(table.number))).map(present);
}
export async function findPayslip(id: string) {
  const [row] = await authDb().select().from(table).where(eq(table.id, id));
  if (!row) throw new Problem("Payslip not found.", 404);
  return row;
}
export function createPayslip(input: PayslipInput, actor: string) {
  return authDb().transaction(async (tx) => {
    const [row] = await tx.insert(table).values({ ...input, createdBy: actor }).returning();
    await log(tx, "created", actor);
    return row;
  });
}
/** The revision check stops two editors from silently overwriting each other. */
export function updatePayslip(
  id: string,
  revision: number,
  values: PayslipInput | { attachment: Attachment | null },
  actor: string,
) {
  return authDb().transaction(async (tx) => {
    const [row] = await tx
      .update(table)
      .set({ ...values, revision: sql`${table.revision} + 1` })
      .where(match(id, revision))
      .returning();
    changed(row);
    await log(tx, "updated", actor);
    return row;
  });
}
export function deletePayslip(id: string, revision: number, actor: string) {
  return authDb().transaction(async (tx) => {
    const [row] = await tx.delete(table).where(match(id, revision)).returning();
    changed(row);
    await log(tx, "deleted", actor);
    return row;
  });
}
