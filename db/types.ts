/** Repository client type follows the registered Drizzle schema without creating a runtime dependency. */
import type { getDb } from "./index";
export type Database = ReturnType<typeof getDb>;
