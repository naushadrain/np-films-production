/** Send one image to Wasabi through the studio upload route. Resolves to its public URL. */
export async function uploadImage(folder: "home-slides" | "about" | "portfolio", file: File) {
  const body = new FormData();
  body.set("folder", folder);
  body.set("file", file);
  let response: Response;
  try {
    response = await fetch("/api/admin/uploads", { method: "POST", body });
  } catch {
    throw new Error("Upload failed. Check your connection and try again.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.url) throw new Error(data.error ?? "Upload failed. Try again.");
  return data.url as string;
}
