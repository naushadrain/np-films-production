/** Validate runtime settings locally without contacting Neon or printing secret values. */
import { loadDatabaseEnvironment } from "../config/database";
import { ConfigurationError, readEnvironment } from "../config/env";

try {
  loadDatabaseEnvironment();
  readEnvironment();
  console.log("Runtime database configuration is valid.");
} catch (error) {
  console.error(error instanceof ConfigurationError ? error.message : "Environment validation failed.");
  process.exitCode = 1;
}
