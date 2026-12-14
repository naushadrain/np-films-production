/** Vitest runs in Node outside the React server loader. Bypass only its import marker in tests. */
import { vi } from "vitest";
vi.mock("server-only", () => ({}));
