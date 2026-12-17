"use client";
import { useRef, useState } from "react";
import { fileError, formats, type Format } from "@/config/media";
import "./dropzone.css";

export function Dropzone({label,format="image",multiple=false,disabled=false,status="",limit,onFiles}:{
  label:string;format?:Format;multiple?:boolean;disabled?:boolean;status?:string;limit?:number;
  onFiles:(files:File[])=>void|Promise<void>;
}) {
  const picker=useRef<HTMLInputElement>(null);
  const [over,setOver]=useState(false);
  const [error,setError]=useState("");
  const [pending,setPending]=useState(false);
  const locked=disabled||pending||limit===0;
  async function accept(list:FileList|null){
    setOver(false);
    if(locked||!list?.length)return;
    const files=Array.from(list);
    if(!multiple&&files.length>1)return setError("Choose one file at a time.");
    if(limit!==undefined&&files.length>limit)return setError("Choose up to "+limit+" more files.");
    const errors:string[]=[];
    const valid=files.filter(file=>{
      const problem=fileError(file,format);
      if(problem)errors.push(file.name+" · "+problem);
      return !problem;
    });
    setError(errors.join(" "));
    if(!valid.length)return;
    setPending(true);
    try{await onFiles(valid)}catch(e){setError(e instanceof Error?e.message:"Upload failed. Try again.")}
    finally{setPending(false)}
  }
  return <div className="upload-zone" data-active={over&&!locked} aria-busy={pending}
    onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect=locked?"none":"copy";setOver(true)}}
    onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setOver(false)}}
    onDrop={e=>{e.preventDefault();void accept(e.dataTransfer.files)}}>
    <input ref={picker} type="file" hidden disabled={locked} multiple={multiple} accept={formats(format).join(",")}
      aria-label={label} onChange={e=>{void accept(e.currentTarget.files);e.currentTarget.value=""}}/>
    <button type="button" className="upload-target" disabled={locked} onClick={()=>picker.current?.click()}>
      <span className="upload-mark"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 16V3m-5 5 5-5 5 5M3 14v4a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-4"/>
      </svg></span>
      <strong>{over&&!locked?"Release to add":limit===0?"Upload limit reached":label}</strong>
      <span>Drag and drop or <b>{multiple?"choose files":"choose a file"}</b></span>
      <small>{format!=="video"&&"JPG, PNG, WebP, AVIF · 10 MB"}{format==="media"&&<br/>}{format!=="image"&&"MP4, WebM · 50 MB"}</small>
    </button>
    <div role="status">{status|| (pending?"Adding files…":"")}</div>
    {error&&<p role="alert">{error}</p>}
  </div>;
}
