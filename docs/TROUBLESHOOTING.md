# Database troubleshooting

| Symptom | Investigation and recovery |
| --- | --- |
| Environment validation fails | Check the named setting in the shell or appropriate local file. Use a PostgreSQL URL with a database path, percent-encode reserved credential characters and set a valid production sslmode. Check timeout bounds and log level in .env.example. Restart after updating deployed secrets. |
| Authentication failure | Confirm role, database and branch in Neon. Rotate stale credentials and update the secret store. Keep credentials out of terminals, tickets and logs. |
| Readiness times out | Compare the configured deadline with latency from the same deployment region. Check Neon compute status and proxy timeouts. A suspended compute can add first-request latency. Recheck once compute is active. |
| Network or DNS error | Check DNS resolution and outbound HTTPS from the application host. Check direct PostgreSQL connectivity separately from the migration host. Verify firewall, VPN and endpoint settings. |
| Liveness 200 and readiness 503 | The app handled the request but its dependency check failed. Inspect the database.unavailable log event and category. Run env:validate and db:test from the same environment. Keep process restarts tied to liveness. |
| Migration fails | Verify the direct URL, DDL role, branch and migration journal. Inspect the failing SQL and database locks on a restored branch. Resolve partial changes with a reviewed recovery plan before retrying. Avoid resets or editing an applied migration. |
| TypeScript or schema inference error | Install from the lockfile, export the schema from db/schema/index.ts and run npm run typecheck. Import database types with import type and keep database functions in server modules. |
| Integration suite skips | Set TEST_DATABASE_URL on a dedicated branch in .env.test.local or in the shell. A skipped suite provides no live integration coverage. |
