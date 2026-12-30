import { desc } from "drizzle-orm";
import { authDb } from "@/db/auth-client";
import { audit } from "@/db/schema";

/** Recent sign-in and account events. Render only for people who can read the audit log. */
export async function SecurityEvents() {
  const events = await authDb().select().from(audit).orderBy(desc(audit.createdAt)).limit(100);
  return (
    <details>
      <summary>Recent security events</summary>
      {events.map((e) => (
        <p key={e.id} className="record">
          {e.createdAt.toISOString()} / {e.event} / {e.actorId ?? "System or unauthenticated"}
        </p>
      ))}
    </details>
  );
}
