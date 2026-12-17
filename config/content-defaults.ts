import { films,packages,processSteps,services } from "./editorial";
import { menu,quickLinks,legalLinks } from "./navigation";
import type { Content,Entry } from "./content";

const focus=[
  "Ceremony, family groups, and portraits",
  "Voices, movement, and the edit",
  "Coordinated still and moving coverage",
  "Location and time together",
  "Setting, styling, and image use",
  "Schedule, key guests, and venue",
  "A brief built around your priorities",
];

const defaults:Content[]=[
  ...services.map(({name,frame,...rest})=>({...rest,kind:"service" as const,title:name,image:"/home/"+frame+".jpg"})),
  ...films.map(({file,frame,...rest})=>({...rest,kind:"film" as const,poster:"/home/"+frame+".jpg",video:"/home/"+file+".mp4"})),
  ...processSteps.map(([title,description])=>({kind:"step" as const,title,description})),
  ...packages.map((title,i)=>({kind:"package" as const,title,focus:focus[i],price:"Request a Quote"})),
  ...menu.map(({label,href})=>({kind:"header" as const,title:label,href})),
  ...quickLinks.map(({label,href})=>({kind:"footer" as const,title:label,href,group:"Explore" as const})),
  ...legalLinks.map(({label,href})=>({kind:"footer" as const,title:label,href,group:"Legal" as const})),
];
export const defaultEntries:Entry[]=defaults.map((data,i)=>({
  data,id:"00000000-0000-4000-8000-"+String(i+1).padStart(12,"0"),revision:1,
  position:10*(1+defaults.slice(0,i).filter(d=>d.kind===data.kind).length),published:true,
}));
