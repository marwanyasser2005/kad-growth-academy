// Loads content files. The catalog arrives before the first page; everything else arrives when a page needs it.
/* global __CONTENT__ */
const BASE=typeof __CONTENT__==="string"?__CONTENT__:"content/";
export class ContentError extends Error{}
const cache=new Map();
export const catalog={academies:[],tracks:[],lessons:[],skills:[],departments:[],stages:[],sectors:[],simulations:[]};
export let details=null;
const maps={};
async function fetchJson(path){
  let response;try{response=await fetch(path,path.endsWith("catalog.json")?{credentials:"same-origin"}:{});}catch{throw new ContentError("offline");}
  if(!response.ok)throw new ContentError(String(response.status));
  return response.json();
}
export function loadFile(name){
  if(!cache.has(name))cache.set(name,fetchJson(BASE+name).catch(error=>{cache.delete(name);throw error;}));
  return cache.get(name);
}
function index(){
  for(const key of ["academies","tracks","lessons","skills","departments","stages","sectors","simulations"])maps[key]=new Map(catalog[key].map(item=>[item.id,item]));
  catalog.modules=new Map(catalog.academies.flatMap((a,ai)=>a.modules.map((m,mi)=>[`${a.id}.${m.id}`,{...m,academy:a,key:`${a.id}.${m.id}`,number:mi+1,order:ai}])));
}
export async function loadCatalog(){Object.assign(catalog,await loadFile("catalog.json"));index();return catalog;}
export async function loadDetails(){
  if(details)return details;
  const file=await loadFile("details.json");
  for(const [kind,rows] of [["lessons",file.lessons],["skills",file.skills],["departments",file.departments],["sectors",file.sectors],["simulations",file.simulations]])for(const [id,row] of Object.entries(rows)){const item=maps[kind].get(id);if(item)Object.assign(item,row);}
  details=file;return details;
}
export const academy=id=>maps.academies?.get(id);
export const track=id=>maps.tracks?.get(id);
export const lessonCard=id=>maps.lessons?.get(id);
export const skill=id=>maps.skills?.get(id);
export const department=id=>maps.departments?.get(id);
export const stage=id=>maps.stages?.get(id);
export const sector=id=>maps.sectors?.get(id);
export const simulationCard=id=>maps.simulations?.get(id);
export const moduleOf=lesson=>catalog.modules.get(`${lesson.academy}.${lesson.module}`);
export const academyLessons=a=>a.modules.flatMap(m=>m.lessons).map(lessonCard).filter(Boolean);
// Lessons that an organization wrote in the content studio. They live on the team server only.
let extraLesson=null;
export function addTeamContent(items,loader){
  extraLesson=loader;
  for(const item of items){
    const target=academy(item.academy),module=target?.modules.find(m=>m.id===item.module);if(!module)continue;
    const {summary,keywords,...card}=item;
    if(!maps.lessons.has(item.id)){catalog.lessons.push({...card,summary,keywords,team:true});module.lessons.push(item.id);}
    else Object.assign(maps.lessons.get(item.id),{...card,summary,keywords,team:true});
  }
  index();
}
export async function loadLesson(id){
  const card=lessonCard(id);if(!card)return null;
  if(card.team&&extraLesson)return extraLesson(id);
  const file=await loadFile(`academy/${card.academy}.json`);
  return file.lessons.find(l=>l.id===id)||null;
}
// Answer keys. Personal mode grades on the device and loads them only when answers are submitted.
export async function loadKeys(ids){
  const names=[...new Set(ids.map(id=>lessonCard(id)?.academy).filter(Boolean))];
  return Object.assign({},...await Promise.all(names.map(name=>loadFile(`keys/${name}.json`))));
}
