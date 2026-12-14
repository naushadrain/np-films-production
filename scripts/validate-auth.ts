/** Check authentication and email settings separately from database liveness. */
import { loadDatabaseEnvironment } from "../config/database";
import { ConfigurationError, readEnvironment } from "../config/env";
import { readAuthEnvironment } from "../config/auth-env";
try {
  loadDatabaseEnvironment();
  readEnvironment();
  readAuthEnvironment();
  console.log("Authentication configuration is valid.");
} catch (error) {
  console.error(
    error instanceof ConfigurationError
      ? error.message
      : "Configuration unavailable.",
  );
  process.exitCode = 1;
}
