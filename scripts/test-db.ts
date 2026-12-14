/** Run the application readiness check independently of the Next.js server. */
import { loadDatabaseEnvironment } from "../config/database";
import { checkDatabase } from "../db/health";

async function main() {
  loadDatabaseEnvironment();
  const result = await checkDatabase();
  const connected = result.status === "healthy";
  const rule = "=".repeat(40);
  console.log([rule, " NP-FILMS DATABASE CONNECTION TEST", rule, " Database: Neon PostgreSQL",
    connected ? " Status: CONNECTED" : " Status: DISCONNECTED",
    connected ? " Result: SUCCESS" : " Result: FAILED",
    connected ? ` Response time: ${result.latencyMs}ms` : " Error: Database connection unavailable", rule].join("\n"));
  process.exitCode = connected ? 0 : 1;
}
void main().catch(() => { console.error("Database configuration unavailable"); process.exitCode = 1; });
