"use client";
/** Image picker that uploads to Wasabi through /api/admin/uploads and reports the public URL. */
import Image from "next/image";
import { useState } from "react";
import { uploadImage } from "./upload-image";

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
      onChange(await uploadImage(folder, file));
    } catch (error) {
      onError(error instanceof Error ? error.message : "Upload failed. Try again.");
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
