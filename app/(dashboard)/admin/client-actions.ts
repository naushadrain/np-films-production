"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  type Kind,
  requestStatuses,
  type RequestStatus,
} from "@/config/inquiry";
import { getDb } from "@/db";
import { clientRequest } from "@/db/schema";
import { requirePermission } from "@/lib/auth/access";
import { requestMatch } from "@/lib/client-requests";

async function authorize(id: string, kind: Kind) {
  if (!z.uuid().safeParse(id).success || !["booking", "contact"].includes(kind))
    throw Error("Invalid request.");
  await requirePermission(
    kind === "booking" ? "bookings.manage" : "customers.manage",
  );
}

export async function requestDetails(id: string, kind: Kind) {
  await authorize(id, kind);
  const [row] = await getDb()
    .select({ answers: clientRequest.answers })
    .from(clientRequest)
    .where(requestMatch(id, kind));
  if (!row) throw Error("Request unavailable.");
  return row.answers;
}

export async function changeRequestStatus(
  id: string,
  kind: Kind,
  previous: RequestStatus,
  status: RequestStatus,
) {
  await authorize(id, kind);
  const allowed: readonly string[] = requestStatuses[kind];
  if (!allowed.includes(status) || !allowed.includes(previous))
    return { ok: false, message: "Choose a valid status." };
  const rows = await getDb()
    .update(clientRequest)
    .set({ status })
    .where(and(requestMatch(id, kind), eq(clientRequest.status, previous)))
    .returning({ id: clientRequest.id });
  revalidatePath("/admin/dashboard");
  return rows.length
    ? { ok: true, message: "Status saved." }
    : { ok: false, message: "Another editor changed this request. Check the latest status." };
}
