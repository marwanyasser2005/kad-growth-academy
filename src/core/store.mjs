import {academyCompletionStats,completionStats,unitComplete} from "./engine.mjs";
import {deleteSnapshot,readSnapshot,writeSnapshot} from "./idb.mjs";
import {STORAGE_KEY,accountKey,freshState,loadState,recoverStorage,saveState,storageStatus,validateImport} from "./state.mjs";
import {academyTracks,academyUnits,developmentLevels} from "../data/academy.mjs";
import {buildPlan,normalizeDepartment} from "../data/departments.mjs";
import {getSector} from "../data/sectors.mjs";
import {curriculum} from "../data/curriculum.mjs";
import {questionBank} from "../data/questions.mjs";

export let state=freshState();
export let route={path:"/",params:new URLSearchParams()};
export const lessonList=curriculum.lessons;
export const moduleList=curriculum.modules;
export const getTrack=id=>academyTracks.find(track=>track.id===id);
export const getUnit=id=>academyUnits.find(unit=>unit.id===id);
export const unitProgressFor=id=>state.unitProgress?.[id]||{};
export const upsertUnitProgress=id=>(state.unitProgress??={},state.unitProgress[id]??={readConfirmed:false,attempts:[],bestScore:0,application:""});
export const academyProgress=()=>academyCompletionStats(academyUnits,state.unitProgress||{});
export const T=(en,ar)=>state.language==="ar"?ar:en;
export const tr=obj=>typeof obj==="string"?obj:(obj?.[state.language]??obj?.en??"");
export const i18nLang=()=>state.language==="ar"?"ar-EG-u-nu-latn":"en-GB";
export const getLesson=id=>lessonList.find(l=>l.id===id);
export const getModule=id=>moduleList.find(m=>m.id===id);
export const effectiveVideo=l=>state.contentOverrides[l.id]?.youtubeId||l.youtubeId;
export const progressFor=id=>state.progress[id]||{};
export const upsertProgress=id=>(state.progress[id]??={watched:[],attempts:[],bestScore:0,reflection:"",selfConfirmed:false});
export const stats=()=>completionStats(lessonList,state.progress);
export const countQuestions=()=>Object.values(questionBank).reduce((s,q)=>s+q.length,0);
export const localLabel=()=>T("Saved on this device","محفوظ على هذا الجهاز");
export const number=n=>Number(n).toLocaleString(i18nLang());
// Arabic counts: 1, 2, 3–10 and 11 or more take different noun forms.
export const plural=(n,[one,many],[single,two,few,rest])=>state.language!=="ar"?(n===1?one:many):n===1?single:n===2?two:n%100>=3&&n%100<=10?few:rest;
export const emptyDash=()=>T("Not measured","لم يُقَس بعد");
export const langLabel=l=>l==="ar"?T("Arabic","العربية"):T("English","الإنجليزية");
export const difficultyLabel=l=>T({foundation:"Foundation",intermediate:"Intermediate",advanced:"Deep dive"}[l],{foundation:"تأسيسي",intermediate:"متوسط",advanced:"متعمّق"}[l]);

// ---- The open record: personal, or one per signed-in team account ----
const ACTIVE_ACCOUNT="kad-growth.active-account";
export let recordKey=STORAGE_KEY;
export function rememberedAccount(){try{return localStorage.getItem(ACTIVE_ACCOUNT)||"";}catch{return "";}}
function rememberAccount(userId){try{if(userId)localStorage.setItem(ACTIVE_ACCOUNT,userId);else localStorage.removeItem(ACTIVE_ACCOUNT);}catch{}}
let snapshotTimer=null;
export function flushSnapshot(){
  if(!snapshotTimer)return;
  clearTimeout(snapshotTimer);snapshotTimer=null;
  writeSnapshot(recordKey,state).catch(()=>{});
}
export function persist(){
  if(!state.language)return true;
  const ok=saveState(state,null,recordKey);
  document.querySelector("#storage-alert")?.classList.toggle("hidden",ok);
  clearTimeout(snapshotTimer);snapshotTimer=setTimeout(flushSnapshot,400);
  return ok;
}
export function replaceState(next){state=next;persist();}
// Opens a record. When the working copy is missing or damaged, the IndexedDB copy is restored.
export async function openRecord(userId=""){
  flushSnapshot();
  const language=state.language;
  recordKey=userId?accountKey(userId):STORAGE_KEY;rememberAccount(userId);
  state=loadState(null,recordKey);
  const damaged=!storageStatus.available;let restored=false;
  if(damaged||storageStatus.empty){
    try{
      const snapshot=await readSnapshot(recordKey);
      if(snapshot?.language){
        const record=validateImport(snapshot);
        if(damaged){const raw=localStorage.getItem(recordKey);if(raw)localStorage.setItem(`${recordKey}.damaged`,raw);recoverStorage(null,recordKey);}
        state=record;restored=true;persist();
      }
    }catch{}
  }
  if(!state.language&&language){state.language=language;persist();}
  return {restored};
}
export async function resetRecord(){
  const {language}=state;
  clearTimeout(snapshotTimer);snapshotTimer=null;
  recoverStorage(null,recordKey);try{localStorage.removeItem(`${recordKey}.damaged`);}catch{}await deleteSnapshot(recordKey).catch(()=>{});
  state=freshState();state.language=language;persist();
}
export async function forgetAccountRecord(userId){
  const key=accountKey(userId);
  if(key===recordKey){clearTimeout(snapshotTimer);snapshotTimer=null;}
  try{localStorage.removeItem(key);}catch{}
  await deleteSnapshot(key).catch(()=>{});
}
// Another tab saved the same record: adopt it, so an older tab cannot overwrite newer work.
export function adoptExternalChange(event){
  if(event.key!==recordKey||!event.newValue)return false;
  try{state=validateImport(JSON.parse(event.newValue));return true;}catch{return false;}
}
export const setRoute=next=>{route=next;};

// ---- Development plan ----
export const department=()=>normalizeDepartment(state.profile.department);
export const plan=()=>buildPlan(academyUnits,{department:department(),stage:state.profile.role,ratings:state.skillRatings||{},interests:(state.profile.sectors||[]).flatMap(id=>getSector(id)?.units||[])});
export function nextUnit(){
  const open=unit=>unit&&!unitComplete(unitProgressFor(unit.id));
  return plan().ids.map(getUnit).find(open)||academyUnits.find(open)||academyUnits[0];
}
// The level a learner is working on: the first level that still has unfinished units.
export function workingLevel(){
  return developmentLevels.find(level=>academyUnits.some(unit=>unit.level===level.id&&!unitComplete(unitProgressFor(unit.id))))||developmentLevels.at(-1);
}
