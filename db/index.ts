/** Server-only repository entry point. Importing it never connects to Neon. */
import "server-only";
import { getClient } from "./client";

/** Return the schema-aware Drizzle client for the configured runtime database. */
export const getDb = () => getClient().db;
