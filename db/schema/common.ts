/** Column factories for future business tables. Authentication keys are owned by Better Auth. */
import { timestamp, uuid } from "drizzle-orm/pg-core";

/** Fresh column builders for each table. Drizzle maintains updatedAt on ORM updates. */
export function entityColumns() {
  return {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
  };
}
