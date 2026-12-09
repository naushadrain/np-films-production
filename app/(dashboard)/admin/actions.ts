"use server";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { authenticate, clearSession, session } from "@/lib/admin-session";
import { allowed, editable, type Draft } from "@/lib/admin-model";
import { appendEntry, records } from "@/lib/admin-records";

export async function login(_: string, data: FormData) {
  if (
    !(await authenticate(
      String(data.get("email") ?? ""),
      String(data.get("password") ?? ""),
    ))
  ) {
    return "Sign-in failed. Check your credentials or open the studio preview.";
  }
  redirect("/admin/dashboard");
}
export async function logout() {
  await clearSession();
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
  const user = await session();
  if (!user || !editable.includes(section) || !allowed(user.role, section))
    throw new Error("Access denied.");
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 140 ||
    typeof body !== "string" ||
    body.length > 8000 ||
    typeof remove !== "boolean" || typeof archived !== "boolean" ||
    (id !== undefined && (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id))) ||
    ((remove || archived) && !id)
  )
    throw new Error("Invalid draft.");
  if (
    id &&
    !(await records(user.role)).drafts.some(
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
    actor: user.email,
  });
  return draft;
}
