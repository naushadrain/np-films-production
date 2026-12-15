import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { Answers, Kind, RequestStatus } from "../../config/inquiry";

export const clientRequest = pgTable(
  "client_request",
  {
    id: uuid("id").primaryKey(),
    reference: text("reference").notNull().unique(),
    kind: text("kind").$type<Kind>().notNull(),
    status: text("status").$type<RequestStatus>().notNull(),
    answers: jsonb("answers").$type<Answers>().notNull(),
    // Submissions are accepted only with explicit consent.
    consentAt: timestamp("consent_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
  },
  (table) => [
    index("client_request_kind_received_idx").on(table.kind, table.consentAt),
  ],
);
