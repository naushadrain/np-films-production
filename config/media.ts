export const imageTypes = { jpg:"image/jpeg", png:"image/png", webp:"image/webp", avif:"image/avif" };
export const videoTypes = { mp4:"video/mp4", webm:"video/webm" };
export const imageLimit = 10 * 1024 * 1024;
export const videoLimit = 50 * 1024 * 1024;
export type Format = "image" | "video" | "media";

export function formats(format: Format) {
  return Object.values(format === "image" ? imageTypes : format === "video" ? videoTypes : {...imageTypes,...videoTypes});
}
export function fileError(file: Pick<File, "size"|"type">, format: Format) {
  if(!formats(format).includes(file.type)) return "Unsupported format.";
  if(!file.size) return "This file is empty.";
  const limit = file.type.startsWith("video/") ? videoLimit : imageLimit;
  if(file.size > limit) return "Maximum file size is " + limit / 1024 / 1024 + " MB.";
}
