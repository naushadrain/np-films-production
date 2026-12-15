import "server-only";
import { and, desc, eq, getTableColumns, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { clientRequest as table } from "@/db/schema";
import type { Answers, Kind } from "@/config/inquiry";

export async function storeRequest(
  id: string,
  reference: string,
  kind: Kind,
  answers: Answers,
) {
  const db = getDb();
  const fields = { reference: table.reference, notifiedAt: table.notifiedAt };
  const [inserted] = await db
    .insert(table)
    .values({
      id,
      reference,
      kind,
      answers,
      status: kind === "booking" ? "Pending" : "New",
    })
    .onConflictDoNothing({ target: table.id })
    .returning(fields);
  if (inserted) return inserted;
  const [previous] = await db
    .select(fields)
    .from(table)
    .where(eq(table.id, id));
  return previous;
}

export async function requestSummaries(rights: readonly string[]) {
  const kinds: Kind[] = [];
  if (rights.includes("bookings.manage")) kinds.push("booking");
  if (rights.includes("customers.manage")) kinds.push("contact");
  if (!kinds.length) return [];
  const { id, reference, kind, status, consentAt } = getTableColumns(table);
  return getDb()
    .select({
      id,
      reference,
      kind,
      status,
      received: consentAt,
      name: sql<string>`${table.answers}->>'name'`,
      email: sql<string>`${table.answers}->>'email'`,
      phone: sql<string>`${table.answers}->>'phone'`,
      service: sql<string>`${table.answers}->>'service'`,
      eventDate: sql<string>`${table.answers}->>'date'`,
      consultDate: sql<string | null>`${table.answers}->>'consultDate'`,
      consultTime: sql<string | null>`${table.answers}->>'consultTime'`,
    })
    .from(table)
    .where(inArray(kind, kinds))
    .orderBy(desc(consentAt), id);
}

export type RequestSummary = Awaited<
  ReturnType<typeof requestSummaries>
>[number];

export function requestMatch(id: string, kind: Kind) {
  return and(eq(table.id, id), eq(table.kind, kind));
}
