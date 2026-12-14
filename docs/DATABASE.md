# Database operations

## First connection

1. Create a Neon project in the deployment region. Provision separate development, test and production databases or branches. Use a runtime role limited to the tables and operations the application needs. Give DDL privileges to a separate migration role.
2. Install the locked packages with `npm ci`. Use a current Node LTS supported by Next.js and the test tools, such as Node 24.
3. Merge the settings from `.env.example` into your existing `.env.local`. Obtain a pooled connection URL from Neon's Connect dialog for `DATABASE_URL`. Set `DATABASE_URL_UNPOOLED` to the direct URL only on machines running migration tools. Keep other site settings already in the file.
4. Put `TEST_DATABASE_URL` in `.env.test.local` or the test runner's environment. Point it to the dedicated test database. Next's test loader skips `.env.local`. Shell variables take priority in every mode.
5. Run `npm run env:validate`, then `npm run db:test`. Validation checks syntax and policy. The second command executes a read-only query and returns exit code 1 on failure.

Set production values in the deployment secret store, with `NODE_ENV=production` and an explicit encrypted `sslmode` on connection URLs. Keep all database variables server-side. Rotate exposed credentials, update deployment secrets and restart application instances. The checked-in example contains blank credentials.

## Runtime and probes

The Node application lazily creates a Neon HTTP query function and its Drizzle wrapper. Each process or warm serverless instance reuses its wrapper. Queries travel over HTTPS. The pooled hostname selects Neon's pooling infrastructure. The JavaScript wrapper holds no persistent SQL connection. The same runtime works on a developer workstation, VPS or serverless Node deployment that can reach Neon.

Start the app with `npm run dev` and open the following paths on localhost.

| GET path | Check | HTTP result |
| --- | --- | --- |
| `/api/health` | App can handle a request | 200, service identifier and current timestamp |
| `/api/health/ready` | One `SELECT 1 AS health` against the runtime database | 200 when connected, 503 on failure, with elapsed milliseconds |

Both responses set `Cache-Control: no-store`. Readiness defaults to 5,000 ms, accepts 1–120,000 ms via `DB_HEALTH_TIMEOUT_MS`, aborts the fetch at its deadline and makes one attempt. Measure latency from your deployment region. A suspended Neon compute may take longer on the first request. Allow enough time for an ordinary cold start and put a longer timeout on the external monitor.

Use liveness for process restart decisions and readiness for routing. Restrict readiness to your load balancer or monitoring network at the reverse proxy or platform firewall. Rate-limit it there across instances. Each call consumes a database request and frequent polling can keep compute active. The public JSON omits failure details. Server logs contain event, level, timestamp, duration and a safe category. Set `LOG_LEVEL` to debug, info, warn or error.

## Migration workflow

1. Export new Drizzle tables and stable enums from `db/schema/index.ts`. Run `npm run db:generate` offline to generate SQL and snapshots in `db/migrations`.
2. Review generated SQL, indexes, locks, backfill cost and data-loss risk. Version SQL, metadata and snapshots together. Preserve applied migration history.
3. Apply the reviewed migration with `npm run db:migrate` against a disposable branch first. Exercise old and new application versions. Use additive changes and separate removal from deployment when possible.
4. In production, verify the target, restore point and approval for destructive changes. Run the migration once from a controlled release job with the direct URL. Deployment, build and application startup do not apply migrations or seeds.

`npm run db:push` compares and applies schema directly, bypassing the reviewed SQL history. The command requires explicit development mode. Use only with a disposable development target and review every prompt. `npm run db:studio` opens a local inspector using the direct URL. Use a read-only role for inspection and keep the inspector bound to a trusted workstation. The first generated migration adds the authentication schema and CMS access-control tables. See [Authentication operations](AUTHENTICATION.md).

Configure Neon restore history to meet the business recovery window. Keep periodic encrypted logical exports in separately controlled storage. Rehearse restoration to an isolated branch or database and record recovery time before the first production migration.

## Verification commands

Use `npm run test:unit` for mocked tests and `npm run test:integration` for the dedicated database. The latter runs a real read and an invalid-password check only when the test URL is configured. `npm test` runs both suites and `npm run test:watch` runs watch mode. Run `npm run typecheck`, `npm run lint` and `npm run build` before release.

Driver and migration references are maintained by [Neon](https://neon.com/docs/serverless/serverless-driver) and [Drizzle](https://orm.drizzle.team/docs/migrations).
