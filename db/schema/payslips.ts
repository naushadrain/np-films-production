import { index, integer, jsonb, pgTable, serial, text } from "drizzle-orm/pg-core";
import type { Attachment, Payment, Shift } from "../../lib/payslips/model";
import { entityColumns } from "./common";
import { user } from "./users";

export const payslip = pgTable(
  "payslip",
  {
    ...entityColumns(),
    number: serial("number").notNull().unique(),
    name: text("name").notNull(),
    position: text("position").notNull(),
    shifts: jsonb("shifts").$type<Shift[]>().notNull(),
    payments: jsonb("payments").$type<Payment[]>().notNull().default([]),
    attachment: jsonb("attachment").$type<Attachment>(),
    revision: integer("revision").notNull().default(1),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  },
  (table) => [
    index("payslip_created_by_idx").on(table.createdBy),
  ],
);
