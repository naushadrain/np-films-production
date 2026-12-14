import "server-only";
import path from "node:path";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { type Draft } from "./admin-model";

type Entry = { action: "Saved" | "Removed"; draft: Draft; actor: string };
function directory() {
  if (!process.env.NP_ADMIN_DATA_DIR)
    throw new Error("Configure persistent CMS storage.");
  return path.resolve(process.env.NP_ADMIN_DATA_DIR);
}
export async function appendEntry(entry: Entry) {
  const dir = directory();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const base = path.join(dir, Date.now() + "-" + randomUUID());
  await writeFile(base + ".tmp", JSON.stringify(entry), { mode: 0o600 });
  await rename(base + ".tmp", base + ".json");
}
export async function records(sections: readonly string[]) {
  const drafts = new Map<string, Draft>();
  const logs: string[] = [];
  if (!process.env.NP_ADMIN_DATA_DIR)
    return { drafts: [], logs, storage: false };
  const dir = directory();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  for (const file of (await readdir(dir))
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    const entry: Entry = JSON.parse(
      await readFile(path.join(dir, file), "utf8"),
    );
    if (!sections.includes(entry.draft.section)) continue;
    if (entry.action === "Removed") drafts.delete(entry.draft.id);
    else drafts.set(entry.draft.id, entry.draft);
    if (sections.includes("Activity Logs"))
      logs.unshift(
        [entry.draft.date, entry.actor, entry.action, entry.draft.title].join(
          " · ",
        ),
      );
  }
  return { drafts: [...drafts.values()], logs, storage: true };
}
