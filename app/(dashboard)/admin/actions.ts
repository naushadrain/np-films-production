"use server";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { principal } from "@/lib/auth/access";
import { workspaceSections } from "@/lib/auth/policy";
import { getAuth } from "@/lib/auth/server";
import { headers } from "next/headers";
import { authDb } from "@/db/auth-client";
import { writeAudit } from "@/lib/auth/store";
import { editable, type Draft } from "@/lib/admin-model";
import { appendEntry, records } from "@/lib/admin-records";

export async function logout() {
  const actor = await principal();
  await getAuth().api.signOut({ headers: await headers() });
  if (actor) await writeAudit(authDb(), "logout", actor.user.id);
  redirect("/admin/login");
}
export async function changeDraft(
  section: string,
  title: string,
  body: string,
  id?: string,
  remove = false,
  archived = false,
) {
  const user = await principal();
  const sections = workspaceSections(user?.rights ?? []);
  if (
    !user ||
    user.needsFactor ||
    !editable.includes(section) ||
    !sections.includes(section)
  )
    throw new Error("Access denied.");
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 140 ||
    typeof body !== "string" ||
    body.length > 8000 ||
    typeof remove !== "boolean" ||
    typeof archived !== "boolean" ||
    (id !== undefined &&
      (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id))) ||
    ((remove || archived) && !id)
  )
    throw new Error("Invalid draft.");
  if (
    id &&
    !(await records(sections)).drafts.some(
      (d) => d.id === id && d.section === section,
    )
  )
    throw new Error("Draft unavailable.");
  const draft: Draft = {
    id: id ?? randomUUID(),
    title: title.trim(),
    archived,
    section,
    body,
    date: new Date().toISOString(),
  };
  await appendEntry({
    action: remove ? "Removed" : "Saved",
    draft,
    actor: user.user.email,
  });
  return draft;
}
