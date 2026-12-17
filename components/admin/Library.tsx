"use client";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import type {Asset} from "@/db/schema";
import type {UploadFolder} from "@/lib/uploads";
import {imageTypes,videoTypes} from "@/config/media";
import {uploadMedia} from "./upload-image";

type LibraryState={
  preview:boolean;assets:Asset[];
  upload:(folder:UploadFolder,file:File)=>Promise<string>;
  resolve:(url:string)=>string;
  update:(asset:Asset)=>void;
  remove:(url:string)=>void;
};
const LibraryContext=createContext<LibraryState|null>(null);
export function useLibrary(){
  const value=useContext(LibraryContext);
  if(!value)throw Error("Missing media library");
  return value;
}

export function Library({preview,initial,children}:{preview:boolean;initial:Asset[];children:ReactNode}){
  const [changes,setChanges]=useState<Asset[]>([]);
  const [removed,setRemoved]=useState<string[]>([]);
  const urls=useRef(new Map<string,string>());
  useEffect(()=>{
    const objects=urls.current;
    return ()=>objects.forEach(url=>URL.revokeObjectURL(url));
  },[]);
  function update(asset:Asset){
    setChanges(current=>[asset,...current.filter(a=>a.url!==asset.url)]);
  }
  async function upload(folder:UploadFolder,file:File){
    if(!preview){
      const result=await uploadMedia(folder,file);
      if(result.asset)update(result.asset);
      return result.url;
    }
    const ext=Object.entries({...imageTypes,...videoTypes}).find(([,type])=>type===file.type)?.[0];
    const url="/media/library/"+crypto.randomUUID()+"."+ext;
    urls.current.set(url,URL.createObjectURL(file));
    update({url,title:file.name,kind:file.type,folder:"Preview",alt:"",caption:"",revision:1,bytes:file.size,createdAt:new Date().toISOString()});
    return url;
  }
  function remove(url:string){
    setRemoved(current=>[...current,url]);
    const local=urls.current.get(url);
    if(local)URL.revokeObjectURL(local);
    urls.current.delete(url);
    setChanges(current=>current.filter(a=>a.url!==url));
  }
  const assets=[...changes,...initial.filter(a=>!removed.includes(a.url)&&!changes.some(c=>c.url===a.url))];
  return <LibraryContext.Provider value={{preview,assets,upload,update,remove,resolve:url=>urls.current.get(url)??url}}>{children}</LibraryContext.Provider>
}

export function AssetPicker({format="image",onPick,disabled}:{format?:"image"|"video";onPick:(asset:Asset)=>void;disabled?:boolean}){
  const {assets}=useLibrary();
  const matches=assets.filter(a=>a.kind.startsWith(format+"/"));
  if(!matches.length)return null;
  return <select disabled={disabled} aria-label={"Choose "+format+" from media library"} value="" onChange={e=>{
    const match=matches.find(a=>a.url===e.target.value);
    if(match)onPick(match);
  }}>
    <option value="">Choose from media library</option>
    {matches.map(a=><option key={a.url} value={a.url}>{a.folder} / {a.title}</option>)}
  </select>
}
