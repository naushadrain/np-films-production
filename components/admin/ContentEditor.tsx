"use client";
import Image from "next/image";
import Link from "next/link";
import {useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import {categories} from "@/config/editorial";
import {catalogPaths,contentKey,emptyContent,entryInput,kinds,nouns,sections,type Entry,type Content,type Item} from "@/config/content";
import type {Draft} from "@/lib/admin-model";
import {changeContent} from "@/app/(dashboard)/admin/content-actions";
import {FeedbackMessage,useFeedback} from "@/components/feedback/Feedback";
import {AssetPicker,useLibrary} from "./Library";
import {Dropzone} from "./Dropzone";
import {ImageUpload} from "./ImageUpload";
import "./content-editor.css";

function publicPath(data:Content){
  switch(data.kind){
    case "gallery":return "/gallery/"+data.slug;
    case "service":return "/services/"+data.slug;
    case "film":return "/films/"+data.slug;
    case "package":return "/packages";
    case "step":return "/experience";
    case "faq":return "/faq";
    default:return data.href;
  }
}
function cover(data:Content){
  if(data.kind==="gallery")return data.images[0]?.url;
  if(data.kind==="film")return data.poster;
  if("image" in data)return data.image;
}

export function ContentEditor({section,entries,create,legacy,extraPaths,onPreview}:{
  section:string;entries:Entry[];create:boolean;legacy:Draft[];extraPaths:string[];
  onPreview:(entries:Entry[])=>void;
}){
  const {preview,upload,resolve}=useLibrary();
  const router=useRouter();
  const available=kinds.filter(k=>sections[k]===section);
  const [kind,setKind]=useState(available[0]);
  const [query,search]=useState("");
  const items=entries.filter(row=>row.data.kind===kind);
  const shown=items.filter(row=>row.data.title.toLowerCase().includes(query.trim().toLowerCase()));
  const paths=["/",...catalogPaths(entries),...extraPaths];
  function blank():Entry{
    return {id:"",revision:0,position:Math.min(9999,(items.at(-1)?.position??0)+10),published:false,data:emptyContent(kind)};
  }
  const [draft,setDraft]=useState<Entry|null>(()=>create?blank():null);
  const [pending,start]=useTransition();
  const [uploading,setUploading]=useState(false);
  const [status,setStatus]=useState("");
  const busy=pending||uploading;
  const {feedback,setFeedback,setMessage,setSuccess}=useFeedback();

  function open(row:Entry|null){
    setMessage("");setDraft(row);window.scrollTo({top:0});
  }
  function save(row:Entry,remove=false){
    if(busy)return;
    const result=entryInput.safeParse({...row,id:row.id||crypto.randomUUID()});
    if(!result.success){
      const issue=result.error.issues[0];
      return setMessage(issue.path.slice(1).join(" ")+" · "+issue.message);
    }
    const next=result.data;
    const others=items.filter(i=>i.id!==next.id);
    if(!remove&&others.some(i=>contentKey(i.data)===contentKey(next.data)))return setMessage("That name or address is already in use.");
    if(!remove&&next.published&&"href" in next.data&&!paths.includes(next.data.href))return setMessage("Choose an available website page.");
    if(!remove&&kind==="service"&&others.some(i=>i.data.title.toLowerCase()===next.data.title.toLowerCase()))return setMessage("Choose a unique service name.");
    if(preview){
      const rows=entries.filter(e=>e.id!==next.id);
      if(!remove)rows.push({...next,revision:next.revision+1});
      onPreview(rows.sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id)));
      setDraft(null);setSuccess(remove?"Removed from preview.":"Saved in preview.");return;
    }
    start(async()=>{
      try{
        const response=await changeContent(next,remove);
        setFeedback(response);
        if(response.ok)setDraft(null);
      }catch{setMessage("Could not save. Check your session and try again.")}
    });
  }
  function patch(values:Partial<Content>){
    setDraft(current=>current&&({...current,data:{...current.data,...values} as Content}));
  }
  async function photos(files:File[]){
    setUploading(true);setMessage("");
    const failures:string[]=[];
    for(const [i,file] of files.entries()){
      setStatus("Adding "+(i+1)+" of "+files.length+" · "+file.name);
      try{
        const url=await upload("gallery",file);
        setDraft(d=>d?.data.kind==="gallery"?{...d,data:{...d.data,images:[...d.data.images,{url,alt:""}]}}:d);
      }catch{failures.push(file.name)}
    }
    setUploading(false);setStatus("");
    if(failures.length)setMessage("Could not add "+failures.join(", ")+". Try again.");
  }
  function photoFields(data:Item<"gallery">){
    const {images}=data;
    function move(i:number,by:number){
      const next=[...images];next.splice(i+by,0,...next.splice(i,1));patch({images:next});
    }
    return <div className="wide slide-fields">
      <Dropzone label="Add gallery photos" multiple limit={60-images.length} status={status} disabled={busy} onFiles={photos}/>
      <AssetPicker disabled={busy||images.length>=60} onPick={a=>{
        if(images.some(i=>i.url===a.url))return setMessage("Already in this gallery.");
        patch({images:[...images,{url:a.url,alt:a.alt}]});
      }}/>
      <ol className="photo-list">{images.map((image,i)=><li key={image.url}>
        <div className="slide-thumb"><Image src={resolve(image.url)} alt="" fill sizes="250px"/>{i===0&&<span className="photo-cover">Cover</span>}</div>
        <input required aria-label={"Photo description "+(i+1)} placeholder="Describe this photo" maxLength={200} value={image.alt} onChange={e=>patch({images:images.map((v,n)=>n===i?{...v,alt:e.target.value}:v)})}/>
        <div className="slide-actions">
          <button type="button" className="icon-btn" aria-label="Move earlier" disabled={!i} onClick={()=>move(i,-1)}>←</button>
          <button type="button" className="icon-btn" aria-label="Move later" disabled={i===images.length-1} onClick={()=>move(i,1)}>→</button>
          <button type="button" className="text-btn" onClick={()=>patch({images:images.filter((_,n)=>i!==n)})}>Remove</button>
        </div>
      </li>)}</ol>
    </div>
  }
  function fields(data:Content){
    function text(key:string,label:string,max=140,long=false,required=true){
      const input={value:String(Reflect.get(data,key)??""),maxLength:max,required,onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>patch({[key]:e.target.value})};
      return <label className={long?"wide":""}>{label}{long?<textarea {...input} rows={4}/>:<input {...input}/>}</label>
    }
    return <>
      {text("title",kind==="faq"?"Question":kind==="seo"?"Search title":kind==="header"||kind==="footer"?"Link label":"Title",kind==="faq"?300:kind==="header"?40:kind==="footer"?60:140)}
      {"slug" in data&&<label>URL slug<input value={data.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} disabled={!!draft?.revision} placeholder="lowercase-words" onChange={e=>patch({slug:e.target.value})}/><small>{publicPath(data)}</small></label>}
      {"href" in data&&<label>Website page<select required value={data.href} onChange={e=>patch({href:e.target.value})}>
        <option value="">Select page</option>{Array.from(new Set(paths)).map(path=><option key={path}>{path}</option>)}
      </select></label>}
      {data.kind==="footer"&&<label>Column<select value={data.group} onChange={e=>patch({group:e.target.value as "Explore"|"Legal"})}><option>Explore</option><option>Legal</option></select></label>}
      {data.kind==="seo"&&<label className="slide-check"><input type="checkbox" checked={data.noindex} onChange={e=>patch({noindex:e.target.checked})}/>Exclude from search results and sitemap</label>}
      {"description" in data&&text("description",kind==="seo"?"Search description":"Description",kind==="seo"?320:kind==="gallery"?800:3000,true,kind!=="gallery")}
      {data.kind==="package"&&<>{text("price","Price or quote label",100)}{text("focus","Coverage and planning focus",500,true)}</>}
      {data.kind==="gallery"&&photoFields(data)}
      {data.kind==="faq"&&<>{text("category","Topic",100)}{text("answer","Answer",3000,true)}</>}
      {data.kind==="service"&&<>
        <label>Portfolio category<select value={data.category} onChange={e=>patch({category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
        {text("heading","Page heading")}{text("intro","Introduction",600,true)}
        {data.chapters.map(([heading,body],i)=><div className="wide slide-fields" key={i}>
          <label>Section {i+1} heading<input required maxLength={140} value={heading} onChange={e=>patch({chapters:data.chapters.map((c,n)=>n===i?[e.target.value,body]:c)})}/></label>
          <label>Section text<textarea required maxLength={3000} value={body} onChange={e=>patch({chapters:data.chapters.map((c,n)=>n===i?[heading,e.target.value]:c)})}/></label>
          {data.chapters.length>1&&<button type="button" className="text-btn" onClick={()=>patch({chapters:data.chapters.filter((_,n)=>n!==i)})}>Remove section</button>}
        </div>)}
        <button className="outline-btn" type="button" disabled={data.chapters.length>=20} onClick={()=>patch({chapters:[...data.chapters,["",""]]})}>Add section</button>
        {text("cta","Booking button",80)}{text("question","Frequently asked question",300,true)}{text("answer","Answer",3000,true)}
      </>}
      {("image" in data||data.kind==="film")&&<div className="wide">
        <ImageUpload folder="editorial" label={kind==="seo"?"Social sharing image (optional)":"Cover photograph"} value={cover(data)??""} disabled={busy} onBusy={setUploading} onError={setMessage} onChange={url=>patch(kind==="film"?{poster:url}:{image:url})}/>
        {data.kind==="seo"&&data.image&&<button type="button" onClick={()=>patch({image:""})}>Use page image</button>}
      </div>}
      {data.kind==="film"&&<>
        <div className="wide slide-fields">
          {data.video&&<video className="media-preview" controls src={resolve(data.video)} preload="metadata"/>}
          <Dropzone label={data.video?"Replace film":"Upload film"} format="video" disabled={busy} onFiles={async ([file])=>{
            setUploading(true);try{patch({video:await upload("editorial",file)})}finally{setUploading(false)}
          }}/>
          <AssetPicker format="video" disabled={busy} onPick={a=>patch({video:a.url})}/>
        </div>
        {text("story","Film story",3000,true)}
        <label>Related project<select value={data.gallery} onChange={e=>patch({gallery:e.target.value})}>
          <option value="">Wedding portfolio</option>
          {extraPaths.filter(p=>p.startsWith("/portfolio/")).map(p=><option key={p} value={p.split("/")[2]}>{p}</option>)}
        </select></label>
      </>}
    </>
  }
  return <section className="cms-panel collection-panel">
    <div className="panel-heading">
      <div><p className="cms-kicker">{preview?"Preview only":items.filter(r=>r.published).length+" published"}</p>
        <h2>{draft?(draft.revision?"Edit ":"New ")+nouns[kind]:kind==="faq"?"Frequently asked questions":kind==="step"?"Experience steps":section}</h2></div>
      {!draft&&<button className="primary" disabled={busy} onClick={()=>open(blank())}>+ Add {nouns[kind]}</button>}
    </div>
    {preview&&<p className="cms-note">Preview changes last until reload. No files are uploaded.</p>}
    {!preview&&["film","gallery","service","seo"].includes(kind)&&<p className="cms-note">Upload only approved public media. Drafts keep the entry off the site, but uploaded files have public URLs.</p>}
    {draft?<form className="about-form" onSubmit={e=>{e.preventDefault();save(draft)}}>
      <fieldset className="slide-fields" disabled={busy}>
        {fields(draft.data)}
        <label>Display order<input type="number" min="0" max="9999" required value={Number.isNaN(draft.position)?"":draft.position} onChange={e=>setDraft({...draft,position:e.target.valueAsNumber})}/><small>Lower numbers appear first.</small></label>
        <label className="slide-check"><input type="checkbox" checked={draft.published} onChange={e=>setDraft({...draft,published:e.target.checked})}/>Published</label>
      </fieldset>
      <div className="about-save">
        <button className="primary" disabled={busy}>{pending?"Saving…":preview?"Save preview":draft.published?"Save and publish":"Save as draft"}</button>
        <button type="button" className="outline-btn" disabled={busy} onClick={()=>open(null)}>Cancel</button>
        <FeedbackMessage feedback={feedback}/>
      </div>
    </form>:<>
      <FeedbackMessage feedback={feedback}/>
      {available.length>1&&<div className="category-tabs">{available.map(k=><button key={k} aria-pressed={k===kind} onClick={()=>{search("");setKind(k);setMessage("")}}>{k==="faq"?"FAQs":"Steps"}</button>)}</div>}
      <div className="cms-tools"><input type="search" aria-label="Search titles" placeholder="Search titles…" value={query} onChange={e=>search(e.target.value)}/></div>
      {!shown.length&&<p className="cms-empty">{query?"No matching entries.":"No entries yet."}</p>}
      {shown.map(row=>{
        const image=cover(row.data);
        return <div className="collection-row" key={row.id}>
          {image&&<Image src={resolve(image)} width={88} height={60} alt=""/>}
          <div><b>{row.data.title}</b><small>{row.published?"Published":"Draft"} · Order {row.position} · {publicPath(row.data)}</small></div>
          <div className="slide-actions">
            {row.published&&!preview&&<Link className="text-btn" href={publicPath(row.data)} target="_blank">View ↗</Link>}
            <button className="outline-btn" disabled={busy} onClick={()=>open(row)}>Edit</button>
            <button className="outline-btn" disabled={busy} onClick={()=>save({...row,published:!row.published})}>{row.published?"Unpublish":"Publish"}</button>
            <button className="outline-btn danger" disabled={busy} onClick={()=>confirm("Delete "+row.data.title+"?")&&save(row,true)}>Delete</button>
          </div>
        </div>
      })}
      {legacy.length>0&&<details><summary>Earlier studio drafts</summary>{legacy.map(d=><article className="record" key={d.id}><b>{d.title}</b><p className="draft-body">{d.body}</p></article>)}</details>}
      {!preview&&feedback.message&&!feedback.ok&&<button className="outline-btn" onClick={()=>router.refresh()}>Refresh list</button>}
    </>}
  </section>
}
