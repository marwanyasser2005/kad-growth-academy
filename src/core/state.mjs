// The learning record of one person on one device: its shape, its checks, loading and saving.
import {checksumString} from "./engine.mjs";
import {anything,bool,id,int,isObject,list,map,maybe,num,object,one,str} from "./shape.mjs";
// Release 4 has a record of its own. A tab that still shows an earlier release cannot overwrite newer work, and going
// back to that release finds its record untouched.
export const STORAGE_KEY="kad-growth.open.v4",OLDER_KEY="kad-growth.open.v1";
export const olderKey=key=>key.replace(STORAGE_KEY,OLDER_KEY);
export const SCHEMA_VERSION=3;
const LONG=20000;
function deviceId(){
  try{if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();}catch{}
  return `device-${Date.now().toString(36)}-${Math.random().toString(16).slice(2,10)}`;
}
export function freshState(){
  return {
    schemaVersion:SCHEMA_VERSION,updatedAt:null,deviceProfileId:deviceId(),migratedFrom:null,migrationAudit:[],
    profile:{name:"",department:"",role:"",weeklyGoal:60,sectors:[]},
    language:null,reducedMotion:false,highContrast:false,theme:"system",
    // Releases 1 to 3. These parts keep their names, so old records and backups stay readable.
    progress:{},quizDrafts:{},notes:[],saved:[],assessments:{},unitProgress:{},practices:{},toolValues:{},capstone:{fields:{},status:"draft"},
    issues:[],contentOverrides:{},questionOverrides:{},lastLesson:null,lessonFlags:{},unitDrafts:{},skillRatings:{},sectorChecks:{},teamQueue:[],
    // Release 4.
    activities:{},reflections:{},tests:{},testDrafts:{},reviews:{},simulations:{},selfSkills:{},skillHistory:[],
    plan:{goals:[],pinned:[],hidden:[],interests:[],targetRole:"",career:"",horizon:"90",reviewAt:"",history:[]},
    prompts:{own:[],values:{}},marks:[],recent:[],onboarding:{journey:"",startedAt:"",done:{}},
    activity:{},notices:{read:[],off:[]},prefs:{sidebar:"open",textSize:"normal",streak:false,setup:false},ideas:[],drafts:{}
  };
}
const answerValue=v=>(typeof v==="string"&&v.length<=60)||list(id,12)(v)||map(id,12)(v);
const attempt=object({percent:num(0,100),at:str(40),correct:int(0,200),total:int(0,200),ids:list(id,60),wrong:list(id,60),seconds:num(0,1e6)},{loose:true});
const SHAPE={
  schemaVersion:one(SCHEMA_VERSION),updatedAt:maybe(str(40)),deviceProfileId:str(80),migratedFrom:maybe(str(80)),migrationAudit:list(anything,50),
  profile:object({name:str(200),department:str(200),role:str(200),weeklyGoal:num(15,600),sectors:list(str(40),20)}),
  language:maybe(one("ar","en")),reducedMotion:bool,highContrast:bool,theme:one("system","light","dark"),
  progress:map(object({duration:maybe(num(0,200000)),watched:list(int(0,200000),200000),bestScore:num(0,100),reflection:str(LONG),selfConfirmed:bool,attempts:list(v=>attempt(v)&&typeof v.at==="string"&&typeof v.percent==="number",200)},{loose:true})),
  quizDrafts:map(object({order:list(str(120),30),answers:map(str(20),40),optionOrder:map(list(str(20),6),40),submitted:bool},{loose:true})),
  notes:list(v=>object({id:str(200),text:str(LONG)},{loose:true})(v)&&typeof v.id==="string"&&typeof v.text==="string",2000),saved:list(str(100),500),
  assessments:map(v=>object({values:map(int(0,5),100),focus:str(4000)},{loose:true})(v)&&isObject(v.values)),
  unitProgress:map(object({bestScore:num(0,100),readConfirmed:bool,application:str(LONG),attempts:list(v=>attempt(v)&&typeof v.percent==="number",200),last:maybe(v=>object({answers:map(answerValue,60),percent:num(0,100)},{loose:true})(v)&&isObject(v.answers)&&typeof v.percent==="number")},{loose:true})),
  practices:map(v=>object({fields:map(str(LONG),60),status:one("draft","submitted"),rubric:list(int(0,20),20)},{loose:true})(v)&&isObject(v.fields)&&typeof v.status==="string"),
  toolValues:map(map(str(LONG),60)),capstone:v=>object({fields:map(str(LONG),60),status:one("draft","submitted")},{loose:true})(v)&&isObject(v.fields)&&typeof v.status==="string",
  issues:list(v=>object({id:str(200),text:str(5000)},{loose:true})(v)&&typeof v.id==="string"&&typeof v.text==="string",500),
  contentOverrides:map(object({youtubeId:v=>typeof v==="string"&&/^[A-Za-z0-9_-]{11}$/.test(v),note:str(2000),reviewedAt:str(40),title:anything})),questionOverrides:map(anything),lastLesson:maybe(str(140)),lessonFlags:map(anything),
  unitDrafts:map(object({answers:map(answerValue,60),application:str(LONG),order:map(list(str(120),12),60)},{loose:true})),skillRatings:map(int(1,5)),sectorChecks:map(v=>object({answers:map(answerValue,20)},{loose:true})(v)&&isObject(v.answers)),teamQueue:list(isObject,1000),
  activities:map(object({done:bool,at:str(40),right:int(0,50),total:int(0,50),text:str(LONG)})),reflections:map(str(LONG)),
  tests:map(object({attempts:list(attempt,100),best:num(0,100),passedAt:maybe(str(40))})),
  testDrafts:map(object({ids:list(id,60),answers:map(answerValue,60),startedAt:str(40),seed:str(120)})),
  reviews:map(object({at:str(40),d7:maybe(object({at:str(40),percent:num(0,100)})),d30:maybe(object({at:str(40),percent:num(0,100)}))})),
  simulations:map(object({runs:list(object({at:str(40),points:int(0,50),end:str(60),path:list(int(0,10),30)}),50),draft:list(int(0,10),30),reflection:str(LONG)})),
  selfSkills:map(object({level:int(1,5),at:str(40)})),skillHistory:list(object({id,level:int(0,5),at:str(40),source:str(30)}),3000),
  plan:object({goals:list(object({id,text:str(2000),skill:str(60),due:str(20),done:bool,evidence:str(LONG)}),60),pinned:list(id,200),hidden:list(id,300),interests:list(id,20),targetRole:str(80),career:str(60),horizon:one("7","30","60","90","quarter","year"),reviewAt:str(20),history:list(object({at:str(40),text:str(500)}),200)}),
  prompts:object({own:list(object({id,title:str(200),text:str(LONG),at:str(40)}),300),values:map(map(str(LONG),30))}),
  marks:list(object({type:str(30),id,at:str(40),title:maybe(str(300))}),1000),recent:list(object({type:str(30),id,at:str(40),title:maybe(str(300))}),60),onboarding:object({journey:str(60),startedAt:str(40),done:map(str(40),200)}),
  activity:map(object({minutes:num(0,1440),points:num(0,5000)}),4000),notices:object({read:list(str(200),2000),off:list(str(40),40)}),
  prefs:object({sidebar:one("open","mini"),textSize:one("normal","large"),streak:bool,setup:bool}),
  ideas:list(object({id,at:str(40),status:str(30),fields:map(str(LONG),20)}),300),drafts:map(str(200000),500)
};
// Release 3 kept a career stage as "emerging" and so on. The names below are the closest new stages.
const STAGES={emerging:"junior",experienced:"senior",leader:"team-leader",manager:"department-manager"};
const DEPARTMENTS={"Architecture":"architecture","Interior Design":"interior","Landscape":"landscape","Urban Planning":"urban","MEP":"mep","Infrastructure":"infrastructure","Project Management":"pm","Site Supervision":"supervision","Business Support":"support"};
export function migrate(data){
  let next={...data};
  if(next.schemaVersion===1){
    let changed=0;const progress={...(next.progress||{})};
    for(const [key,p] of Object.entries(progress))if(isObject(p)&&p.selfConfirmed){progress[key]={...p,selfConfirmed:false};changed++;}
    next={...next,progress,schemaVersion:2,migratedFrom:next.migratedFrom||OLDER_KEY,migrationAudit:[...(Array.isArray(next.migrationAudit)?next.migrationAudit:[]),{at:new Date().toISOString(),from:OLDER_KEY,to:"schema-2",grandfatheredSelfConfirmations:changed}]};
  }
  if(next.schemaVersion===2){
    const profile={...(isObject(next.profile)?next.profile:{})},reviews={};
    if(STAGES[profile.role])profile.role=STAGES[profile.role];
    if(DEPARTMENTS[profile.department])profile.department=DEPARTMENTS[profile.department];
    // Option IDs changed in release 4, so half-finished quiz answers start again. Written applications stay.
    const unitDrafts=Object.fromEntries(Object.entries(isObject(next.unitDrafts)?next.unitDrafts:{}).map(([key,d])=>[key,typeof d?.application==="string"?{application:d.application}:{}]));
    for(const [key,p] of Object.entries(isObject(next.unitProgress)?next.unitProgress:{}))if(p?.bestScore>=80)reviews[key]={at:p.completedAt||p.attempts?.at?.(-1)?.at||next.updatedAt||new Date().toISOString()};
    next={...next,profile,reviews,unitDrafts,schemaVersion:3,marks:(Array.isArray(next.saved)?next.saved:[]).filter(x=>typeof x==="string").map(x=>({type:"video",id:x,at:next.updatedAt||""})),
      // Someone who already used the academy does not need the first-visit questions again.
      prefs:{...freshState().prefs,setup:Boolean(profile.department||profile.role||Object.keys(next.unitProgress||{}).length)},
      migrationAudit:[...(Array.isArray(next.migrationAudit)?next.migrationAudit:[]),{at:new Date().toISOString(),from:"schema-2",to:"schema-3"}].slice(-50)};
  }
  return next;
}
export function validateImport(data){
  const fail=()=>{throw new Error("Invalid or unsupported KAD backup");};
  if(!isObject(data)||![1,2,SCHEMA_VERSION].includes(data.schemaVersion))fail();
  if(data.checksum!==undefined||data.exportedAt!==undefined){
    const {checksum,checksumVersion,exportedAt,...rest}=data;
    if(checksumVersion===2){if(checksumString(rest)!==checksum)fail();}
    else if(checksum!==undefined&&checksumString({schemaVersion:rest.schemaVersion,progress:rest.progress,notes:rest.notes,saved:rest.saved,practices:rest.practices,capstone:rest.capstone,deviceProfileId:rest.deviceProfileId})!==checksum)fail();
    data=rest;
  }
  const encoded=JSON.stringify(data);
  if(encoded.length>6000000||/"(__proto__|prototype|constructor)"\s*:/.test(encoded))fail();
  const base=freshState();
  for(const key of Object.keys(data))if(key!=="achievements"&&!Object.hasOwn(base,key))fail();
  // Empty values from old records count as "not set".
  const {achievements,...record}=migrate(data);
  for(const [key,check] of Object.entries(SHAPE))if(record[key]!==undefined&&!(record[key]===null&&base[key]===null)&&!check(record[key]))fail();
  const output={...base,...record};
  for(const key of ["profile","capstone","plan","prompts","onboarding","notices","prefs"])output[key]={...base[key],...record[key]};
  return output;
}
// ---- Work that was done in a tab of an earlier release after the update ----
const differs=(a,b)=>JSON.stringify(a)!==JSON.stringify(b),nameOf=x=>isObject(x)?x.id||x.at||JSON.stringify(x):x;
// Three sides: here, there, and how it was there the last time. Only what changed there comes over; nothing here gets lost.
function join(mine,theirs,was){
  if(!differs(theirs,was))return mine;
  if(mine===undefined||!differs(mine,was))return theirs;
  if(Array.isArray(mine)&&Array.isArray(theirs)){
    const old=new Map((was||[]).map(x=>[nameOf(x),x])),own=new Set(mine.map(nameOf)),there=new Map(theirs.map(x=>[nameOf(x),x])),same=(x,k)=>old.has(k)&&!differs(x,old.get(k));
    const kept=mine.filter(x=>there.has(nameOf(x))||!same(x,nameOf(x))).map(x=>there.has(nameOf(x))?join(x,there.get(nameOf(x)),old.get(nameOf(x))):x),added=theirs.filter(x=>!own.has(nameOf(x))&&!same(x,nameOf(x)));
    return String(theirs[0]?.at||"")>String(theirs.at(-1)?.at||"")?[...added,...kept]:[...kept,...added];
  }
  if(isObject(mine)&&isObject(theirs)){const out={...mine};for(const k of Object.keys(theirs)){const v=join(mine[k],theirs[k],was?.[k]);if(v!==undefined)out[k]=v;}return out;}
  if(typeof mine==="number"&&typeof theirs==="number")return Math.max(mine,theirs);
  if(typeof mine==="boolean"&&typeof theirs==="boolean")return mine||theirs;
  return typeof theirs==="string"&&theirs.length>=String(mine??"").length?theirs:mine;
}
const PARTS=["progress","quizDrafts","notes","saved","assessments","unitProgress","practices","toolValues","capstone","issues","unitDrafts","skillRatings","sectorChecks"],CHOICES=["language","theme","highContrast","reducedMotion"];
export function mergeOlder(current,older,before=null){
  const was=before||freshState(),next={...current,profile:{...current.profile},reviews:{...current.reviews}};
  for(const key of PARTS)next[key]=join(current[key],older[key],was[key]);
  // A choice such as the language or the department follows the other tab only if it was not changed here.
  for(const key of CHOICES)if(differs(older[key],was[key])&&!differs(current[key],was[key]))next[key]=older[key];
  for(const key of Object.keys(older.profile))if(differs(older.profile[key],was.profile[key])&&!differs(current.profile[key],was.profile[key]))next.profile[key]=older.profile[key];
  for(const id of Object.keys(older.reviews))if(!was.reviews[id])next.reviews[id]??=older.reviews[id];
  const marked=new Set(current.marks.map(m=>`${m.type}:${m.id}`));next.marks=[...older.marks.filter(m=>!was.saved.includes(m.id)&&!marked.has(`${m.type}:${m.id}`)),...current.marks];
  return next;
}
// A backup joined to the present record: nothing here is lost, nothing is doubled.
export function combineRecords(current,other){
  const base=freshState(),next=mergeOlder(current,other);for(const key of ["activities","simulations","drafts","reviews","badges"])if(isObject(current[key])&&isObject(other[key]))next[key]=join(current[key],other[key],base[key]);
  const marked=new Set(current.marks.map(m=>`${m.type}:${m.id}`));next.marks=[...other.marks.filter(m=>!marked.has(`${m.type}:${m.id}`)),...current.marks];return next;
}
export let storageStatus={available:true,empty:false};
// Personal mode uses STORAGE_KEY. Each signed-in team account has its own record on a shared device.
export const accountKey=userId=>`${STORAGE_KEY}.account.${userId}`;
export function loadState(storage=null,key=STORAGE_KEY){
  storageStatus={available:true,empty:false};
  try{
    storage=storage??globalThis.localStorage;if(!storage)throw new Error("Storage is unavailable");
    const raw=storage.getItem(key);if(!raw){storageStatus.empty=true;return freshState();}
    return validateImport(JSON.parse(raw));
  }catch{storageStatus={available:false,empty:false};return freshState();}
}
export function saveState(value,storage=null,key=STORAGE_KEY){
  value.updatedAt=new Date().toISOString();
  try{
    storage=storage??globalThis.localStorage;if(!storage)throw new Error("Storage is unavailable");
    if(!storageStatus.available)return false;
    storage.setItem(key,JSON.stringify(value));return true;
  }catch{storageStatus={available:false,empty:false};return false;}
}
export function backupPayload(state){
  const {teamQueue,...record}=state;
  return {...record,exportedAt:new Date().toISOString(),checksumVersion:2,checksum:checksumString(record)};
}
export function recoverStorage(storage=null,key=STORAGE_KEY){
  storageStatus={available:true,empty:true};
  try{storage=storage??globalThis.localStorage;storage?.removeItem(key);return true;}catch{storageStatus.available=false;return false;}
}
