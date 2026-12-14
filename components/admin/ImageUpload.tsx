"use client";
/** Image picker that uploads to Wasabi through /api/admin/uploads and reports the public URL. */
import Image from "next/image";
import { useState } from "react";

export function ImageUpload({
  folder,
  value,
  onChange,
  onError,
  onBusy,
  disabled = false,
  label = "Image",
}: {
  folder: "home-slides" | "about";
  value: string;
  onChange: (url: string) => void;
  onError: (message: string) => void;
  onBusy?: (busy: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    onBusy?.(true);
    onError("");
    try {
      const body = new FormData();
      body.set("folder", folder);
      body.set("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) return onError(data.error ?? "Upload failed. Try again.");
      onChange(data.url);
    } catch {
      onError("Upload failed. Check your connection and try again.");
    } finally {
      setUploading(false);
      onBusy?.(false);
    }
  }

  return (
    <div className="slide-upload">
      <span className="upload-label">{label}</span>
      <div className="slide-preview">
        {value ? <Image src={value} alt="" fill sizes="(max-width: 900px) 100vw, 420px" /> : <span>No image yet</span>}
      </div>
      <label className="outline-btn">
        {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          hidden
          disabled={disabled || uploading}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) void upload(file);
          }}
        />
      </label>
      <small>JPEG, PNG, WebP or AVIF, up to 10 MB.</small>
    </div>
  );
}
