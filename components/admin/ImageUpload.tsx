"use client";
/** Image picker that uploads to Wasabi through /api/admin/uploads and reports the public URL. */
import Image from "next/image";
import { useState } from "react";
import { Dropzone } from "./Dropzone";
import {AssetPicker,useLibrary} from "./Library";

export function ImageUpload({
  folder,
  value,
  onChange,
  onError,
  onBusy,
  disabled = false,
  label = "Image",
}: {
  folder: "home-slides" | "about" | "editorial";
  value: string;
  onChange: (url: string) => void;
  onError: (message: string) => void;
  onBusy?: (busy: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  const {upload:send,resolve}=useLibrary();
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    onBusy?.(true);
    onError("");
    try {
      onChange(await send(folder, file));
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
      {value && <div className="slide-preview">
        <Image src={resolve(value)} alt="" fill sizes="(max-width: 900px) 100vw, 420px" />
      </div>}
      <Dropzone label={value ? "Replace image" : "Upload image"} disabled={disabled || uploading} onFiles={files=>upload(files[0])} />
      <AssetPicker disabled={disabled||uploading} onPick={a=>onChange(a.url)}/>
    </div>
  );
}
