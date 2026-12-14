/** CMS authorization and security events reference Better Auth's text identity keys. */
import {
  pgTable,
  text,
  timestamp,
  uuid,
  primaryKey,
  index,
  integer,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./users";
const id = () => uuid("id").defaultRandom().primaryKey();
const at = (name: string) => timestamp(name, { withTimezone: true });

export const role = pgTable("cms_role", {
  id: id(),
  name: text("name").notNull().unique(),
});
export const permission = pgTable("cms_permission", {
  id: id(),
  name: text("name").notNull().unique(),
});
export const userRole = pgTable(
  "cms_user_role",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.roleId] }),
    index("cms_user_role_role").on(t.roleId),
  ],
);
export const rolePermission = pgTable(
  "cms_role_permission",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permission.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permissionId] })],
);
export const audit = pgTable(
  "cms_security_event",
  {
    id: id(),
    event: text("event").notNull(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    subjectId: text("subject_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: at("created_at").defaultNow().notNull(),
  },
  (t) => [index("cms_event_date").on(t.createdAt)],
);
export const invitation = pgTable("cms_invitation", {
  id: id(),
  email: text("email").notNull().unique(),
  digest: text("digest").notNull().unique(),
  expiresAt: at("expires_at").notNull(),
});
export const emailProof = pgTable(
  "cms_email_proof",
  {
    id: id(),
    digest: text("digest").notNull(),
    expiresAt: at("expires_at").notNull(),
  },
  (t) => [uniqueIndex("cms_proof_digest").on(t.digest)],
);
export const attempt = pgTable("cms_auth_attempt", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  until: at("until").notNull(),
});
