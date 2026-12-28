// Loads content files. The catalog arrives before the first page; everything else arrives when a page needs it.
/* global __CONTENT__ */
const BASE=typeof __CONTENT__==="string"?__CONTENT__:"content/";
export class ContentError extends Error{}
const cache=new Map();
export const catalog={academies:[],tracks:[],specializations:[],lessons:[],skills:[],departments:[],stages:[],sectors:[],simulations:[],studies:[],lead:[],units:[]};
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
  for(const key of ["academies","tracks","specializations","lessons","skills","departments","stages","sectors","simulations","studies","lead","units"])maps[key]=new Map((catalog[key]||[]).map(item=>[item.id,item]));
  catalog.modules=new Map(catalog.academies.flatMap((a,ai)=>a.modules.map((m,mi)=>[`${a.id}.${m.id}`,{...m,academy:a,key:`${a.id}.${m.id}`,number:mi+1,order:ai}])));
}
async function readCatalog(){
  Object.assign(catalog,await loadFile("catalog.json"));for(const lesson of catalog.lessons)lesson.file=`${lesson.academy}.${lesson.module}.json`;
  index();return catalog;
}
let reading=null;
export const loadCatalog=()=>reading??=readCatalog().catch(error=>{reading=null;throw error;});
export async function loadDetails(){
  if(details)return details;
  const file=await loadFile("details.json");
  for(const [kind,rows] of [["lessons",file.lessons],["skills",file.skills],["departments",file.departments],["sectors",file.sectors],["simulations",file.simulations],["specializations",file.specializations]])for(const [id,row] of Object.entries(rows)){const item=maps[kind].get(id);if(item&&!item.team)Object.assign(item,row);}
  for(const row of file.studies||[])Object.assign(maps.studies.get(row.id)||{},row);
  details=file;return details;
}
export const academy=id=>maps.academies?.get(id);
export const track=id=>maps.tracks?.get(id);
export const specialization=id=>maps.specializations?.get(id);
export const lessonCard=id=>maps.lessons?.get(id);
export const skill=id=>maps.skills?.get(id);
export const department=id=>maps.departments?.get(id);
export const stage=id=>maps.stages?.get(id);
export const sector=id=>maps.sectors?.get(id);
export const studyCard=id=>maps.studies?.get(id);
export const leadLevel=id=>maps.lead?.get(id);
export const leadUnit=id=>maps.units?.get(id);
export const simulationCard=id=>maps.simulations?.get(id);
export const moduleOf=lesson=>catalog.modules.get(`${lesson.academy}.${lesson.module}`);
export const academyLessons=a=>a.modules.flatMap(m=>m.lessons).map(lessonCard).filter(Boolean);
// Academies and lessons that an organization published in the content studio. They live on the team server only.
let extraLesson=null;
export function addTeamContent(items,loader,academies=[]){
  extraLesson=loader;
  for(const own of academies){
    const old=academy(own.id);if(!old){catalog.academies.push({...own,team:true});continue;}
    Object.assign(old,{title:own.title,summary:own.summary,audience:own.audience,outcomes:own.outcomes,code:own.code,icon:own.icon,modules:own.modules});
  }
  index();
  for(const item of items){
    const target=academy(item.academy),module=target?.modules.find(m=>m.id===item.module);if(!module)continue;
    for(const a of catalog.academies)for(const m of a.modules)if(m!==module&&m.lessons.includes(item.id))m.lessons=m.lessons.filter(x=>x!==item.id);
    if(!module.lessons.includes(item.id))module.lessons.push(item.id);
    if(!maps.lessons.has(item.id))catalog.lessons.push({...item,team:true});else Object.assign(maps.lessons.get(item.id),{...item,team:true});
  }
  index();
}
// Department names, paths and additions that the company set in Administration.
let applied="";const originals=new Map(),stageNames=new Map(),PATH=["skills","technical","digital","ai"];
export const originalPath=id=>originals.get(id)?.path||null;
export const originalStage=id=>stageNames.get(id)||null;
export function applyDepartments(config){
  if(!config||JSON.stringify(config)===applied)return;applied=JSON.stringify(config);
  if(!originals.size)for(const d of catalog.departments)originals.set(d.id,{title:d.title,status:d.status,path:Object.fromEntries(PATH.map(k=>[k,d[k]]))});
  catalog.departments=catalog.departments.filter(d=>originals.has(d.id));
  for(const d of catalog.departments){const c=config.changes?.[d.id]||{},o=originals.get(d.id);d.title=c.title||o.title;d.hidden=Boolean(c.hidden);d.status=c.confirmed?"company":o.status;for(const k of PATH)d[k]=c[k]||o.path[k];}
  if(!stageNames.size)for(const s of catalog.stages)stageNames.set(s.id,{title:s.title,lessons:s.lessons});
  for(const s of catalog.stages){const c=config.stages?.[s.id]||{},o=stageNames.get(s.id);s.title=c.title||o.title;s.lessons=c.lessons||o.lessons;s.hidden=Boolean(c.hidden);}
  for(const d of config.added||[])catalog.departments.push({icon:"briefcase",family:"support",habits:[],interfaces:{en:"",ar:""},lens:null,...d,status:"company"});
  index();
}
export async function loadLesson(id){
  const card=lessonCard(id);if(!card)return null;
  if(card.team&&extraLesson)return extraLesson(id);
  const file=await loadFile(`lessons/${card.file}`);
  return file.lessons.find(l=>l.id===id)||null;
}
// Answer keys. Personal mode grades on the device and loads them only when answers are submitted.
export async function loadKeys(ids){
  const names=[...new Set(ids.map(id=>lessonCard(id)?.file).filter(Boolean))];
  return Object.assign({},...await Promise.all(names.map(name=>loadFile(`keys/${name}`))));
}
