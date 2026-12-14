# CMS database architecture

| Location | Responsibility |
| --- | --- |
| `app/api/health/` | Independent HTTP liveness and database readiness handlers |
| `config/env.ts`, `config/database.ts` | Purpose-specific validation and standalone environment-file loading |
| `db/client.ts`, `db/index.ts`, `db/types.ts` | Lazy Neon transport, server-only Drizzle entry point and inferred repository client type |
| `db/health.ts` | One timed SQL probe, cancellation, safe outcome and latency |
| `db/schema/`, `db/migrations/` | Reviewed schema exports, reusable column builders and migration history |
| `lib/errors/`, `lib/logger.ts` | Classify server failures and emit structured, allowlisted diagnostic fields |
| `scripts/`, `tests/unit/`, `tests/integration/` | Standalone checks, isolated contract tests and dedicated Neon verification |
| `repositories/`, `services/` | Future data access functions and business workflows |
| `app/`, `components/`, `public/` | Existing routes, UI and publicly distributable assets |

## Request flow

A server route or action authenticates the caller and validates input. Future services enforce permissions and business rules, then call repositories. Repositories import `getDb()` from `db/index.ts` and use typed Drizzle expressions or parameterized SQL. Return a purpose-specific result to the UI. Database credentials, driver errors and raw records stay on the server. Studio draft records use the existing private volume. Better Auth sessions and access grants live in PostgreSQL.

Readiness calls the same client's Neon query function directly to supply a per-request abort signal. Independent queries and predetermined batches fit HTTP. When bookings, invoices or payments require reads that determine subsequent writes inside a transaction, add a transaction-capable server-side driver (for example Drizzle with node-postgres on a VPS, or Neon's WebSocket driver). Pass the transaction handle through repositories, bound connection counts and timeouts, and use idempotency keys and database constraints for concurrent requests.

## Schema policy

Use camelCase TypeScript properties and explicit snake_case SQL names. The business column factory provides a random UUID primary key and time-zone-aware creation and update timestamps. Drizzle writes updatedAt on ORM updates. Raw SQL writers must set updated_at themselves, or the introducing migration must install a database trigger. Add deleted_at only when a recovery or retention workflow requires soft deletion.

Use bounded varchar for short validated strings, text for descriptions and media URLs, integer for counts, boolean for flags, date for calendar dates and timestamptz for events. Use numeric with a documented precision, scale and currency for payments. Use PostgreSQL enums for stable controlled statuses and jsonb for genuinely flexible metadata. Add foreign keys, unique constraints and indexes based on access patterns. Keep image and video bytes in object storage and store references, ownership and metadata in PostgreSQL.

Better Auth 1.7.30 owns the credential schema and text identifiers. Custom roles, permissions and audit events reference those identities. The auth adapter uses a bounded PostgreSQL pool and interactive transactions. Future modules should call the shared server permission guard before fetching protected data. See [Authentication operations](AUTHENTICATION.md).
