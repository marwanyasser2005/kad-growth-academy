// Browser side of Team mode. The server is the source of truth for team records; work done while
// the connection is down waits in the account record and is sent later.
import {localDay} from "./dom.mjs";
import {addTeamContent,applyDepartments,lessonCard} from "./content.mjs";
import {addActivity,forgetAccountRecord,isDone,openRecord,passMark,persist,rememberedAccount,setRules,state,teamFacts,upsertProgress} from "./store.mjs";
import {serverNotices} from "./notices.mjs";

export const team={available:false,checked:false,user:null,permissions:[],data:null,csrf:"",expired:false,offline:false,features:{},company:null};
export class TeamError extends Error{constructor(code,message,status=0,details=null){super(message);this.code=code;this.status=status;this.details=details;}}
// Tells the frame that the connection or the session changed.
const watchers=new Set();
export const onTeamChange=fn=>watchers.add(fn);
export function mark(flag,value){if(team[flag]===value)return;team[flag]=value;for(const fn of watchers)fn();}
export async function request(method,path,body,{signal}={}){
  let response;
  try{response=await fetch(path.startsWith("api/")?path:`api${path}`,{method,credentials:"same-origin",signal,headers:{Accept:"application/json","Accept-Language":state.language||"ar",...(body===undefined?{}:{"Content-Type":"application/json"}),...(team.csrf?{"X-CSRF-Token":team.csrf}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});}
  catch(error){if(error.name==="AbortError")throw new TeamError("STOPPED","Stopped");throw new TeamError("OFFLINE","The team service cannot be reached");}
  let data=null;try{data=await response.json();}catch{}
  if(!data)throw new TeamError("UNAVAILABLE","The team service is not available here",response.status);
  if(!response.ok){if(response.status===401&&data.error?.code==="AUTH_REQUIRED"&&team.user)mark("expired",true);throw new TeamError(data.error?.code||"FAILED",data.error?.message||"Request failed",response.status,data.error?.details||null);}
  return data;
}
export const can=permission=>Boolean(team.user&&!team.user.mustChangePassword&&team.permissions.includes(permission));
export const signedIn=()=>Boolean(team.user&&!team.user.mustChangePassword);
export const feature=name=>Boolean(team.features?.[name]);
// In personal mode every part is visible and explains itself. In Team mode the company decides.
export const available=name=>!name||!signedIn()||feature(name);
export function saveLanguage(){if(signedIn())request("PUT","/preferences",{language:state.language}).catch(()=>{});}

function mergeServerProgress(rows){
  // The server copy wins, except for work on this device that is still waiting to be sent.
  const pending=new Set((state.teamQueue||[]).map(item=>item.unitId));
  for(const row of rows){
    if(pending.has(row.unit_id))continue;
    // A lesson that was finished on another device counts here on the day it was finished, once.
    if(row.completed_at&&lessonCard(row.unit_id)&&!state.unitProgress[row.unit_id]?.completedAt&&!isDone(row.unit_id)){const day=localDay(new Date(row.completed_at));addActivity("read",0,day);addActivity("application",0,day);addActivity("lesson",lessonCard(row.unit_id).minutes,day);}
    Object.assign(upsertProgress(row.unit_id),{readConfirmed:Boolean(row.read_confirmed),application:row.application,bestScore:row.best_score,completedAt:row.completed_at});
    if(row.best_score>=passMark(row.unit_id))state.reviews[row.unit_id]??={at:row.completed_at||row.updated_at};
  }
}
function applyMe(me){
  team.user=me.user;team.csrf=me.csrfToken;team.permissions=me.permissions||[];team.features=me.features||{};team.company=me.company||null;team.expired=false;team.offline=false;team.data={...team.data,...me};
  teamFacts.pathway=me.user?.pathway||null;teamFacts.active=true;teamFacts.environment=me.environment||"";teamFacts.company=me.company||null;teamFacts.companyTargets=me.skillTargets||null;teamFacts.records=me.skillRecords||[];teamFacts.highlights=me.highlights||{workshops:[],articles:[]};teamFacts.mail=me.preferences?.mail||"important";
  teamFacts.assignments=(me.assignments||[]).map(a=>({id:a.id,lesson:lessonCard(a.unit_id)?a.unit_id:"",due:a.due_at||"",by:a.assigned_by,status:a.status,at:a.created_at,kind:a.kind||"mandatory",hold:Boolean(a.hold),reason:a.reason||"",...(a.title?{title:a.title,path:a.path}:{})}));teamFacts.approvals=me.approvals||{};teamFacts.agreed=me.agreedTargets||[];
  serverNotices.items=(me.notifications||[]).map(n=>({id:n.id,type:n.kind,title:n.title,text:n.body,path:n.link||"/",at:n.created_at,read:Boolean(n.read_at)}));
  applyDepartments(me.departments);setRules(me.testRules);
  if(me.content?.length||me.academies?.length)addTeamContent(me.content,async id=>(await request("GET",`/content/lessons/${encodeURIComponent(id)}`)).lesson,me.academies);
}
export async function refreshTeam(){
  const me=await request("GET","/me");
  if(!me.user){if(team.user)mark("expired",true);throw new TeamError("AUTH_REQUIRED","Sign in first",401);}
  if(!me.user.mustChangePassword&&rememberedAccount()!==me.user.id)await openRecord(me.user.id);
  applyMe(me);if(me.user.mustChangePassword)return;
  // The record on this device keeps both spellings, so that a certificate made without a connection shows them, too.
  state.profile.name=me.user.name;for(const l of ["ar","en"])if(me.user.names?.[l])state.drafts[`name:${l}`]=me.user.names[l];
  if(me.user.department)state.profile.department=me.user.department;
  if(me.user.stage)state.profile.role=me.user.stage;
  if(me.preferences?.language&&!state.language)state.language=me.preferences.language;
  mergeServerProgress(me.progress||[]);
  for(const [id,test] of Object.entries(me.tests||{})){const own=state.tests[id]??={attempts:[],best:0,passedAt:null};own.best=Math.max(own.best||0,test.best||0);own.passedAt=own.passedAt||test.passedAt||null;if(test.last)own.attempts=[...own.attempts.filter(a=>a.at!==test.last.at),test.last].slice(-100);}
  // Cases that were finished on another device. Written answers never leave the device they were written on.
  for(const run of [...(me.practice||[])].reverse()){if(!run.ref.startsWith("case:"))continue;const own=state.simulations[run.ref]??={runs:[],draft:[],reflection:""};if(!own.runs.some(r=>r.at===run.at||(r.points===run.points&&JSON.stringify(r.path)===JSON.stringify(run.path))))own.runs=[...own.runs,{at:run.at,points:run.points,end:"end",path:run.path}].slice(-50);}
  persist();
}
// Returns "signed-in", "signed-out", "ended" (a remembered session is over), "offline" or "personal".
export async function connect(){
  // Only the team server marks its page, so a static copy of the site never calls an API that is not there.
  team.checked=true;team.available=document.querySelector('meta[name="kad-mode"]')?.content==="team";if(!team.available)return "personal";
  try{await refreshTeam();await flushQueue();return "signed-in";}
  catch(error){
    if(error.status!==401){team.offline=error.code==="OFFLINE";return "offline";}
    clearTeam();if(!rememberedAccount())return "signed-out";
    await openRecord();return "ended";
  }
}
function clearTeam(){
  Object.assign(team,{user:null,permissions:[],data:null,csrf:"",expired:false,features:{},company:null});serverNotices.items=[];setRules();
  Object.assign(teamFacts,{pathway:null,active:false,environment:"",assignments:[],approvals:{},agreed:[],records:[],companyTargets:null,company:null,highlights:{workshops:[],articles:[]}});
}
export async function signIn(email,password){
  const result=await request("POST","/auth/login",{email,password});team.csrf=result.csrfToken;team.user=result.user;await refreshTeam();await flushQueue();
}
export async function signOut(keepCopy){
  const userId=team.user?.id||rememberedAccount();
  await request("POST","/auth/logout",{}).catch(error=>{if(error.status!==401)throw error;});
  if(!keepCopy&&userId)await forgetAccountRecord(userId);
  clearTeam();await openRecord();
}
// kind: "progress" | "quiz" | "practice". The queue survives a restart, so nothing is lost offline.
export function enqueue(kind,unitId,payload){
  if(!rememberedAccount())return false;
  const queue=state.teamQueue??=[],existing=kind==="progress"&&queue.find(item=>item.kind==="progress"&&item.unitId===unitId&&!item.sending);
  if(existing)Object.assign(existing.payload,payload);else queue.push({kind,unitId,payload,id:globalThis.crypto?.randomUUID?.()||String(Date.now())});
  persist();return true;
}
let flushing=null;
export function flushQueue(){return flushing??=drain().finally(()=>{flushing=null;});}
async function drain(){
  if(!signedIn())return !state.teamQueue?.length;
  while(state.teamQueue?.length){
    const item=state.teamQueue[0],queue=state.teamQueue;item.sending=true;
    try{
      if(item.kind==="quiz")await request("POST",`/quizzes/${encodeURIComponent(item.unitId)}/attempts`,{...item.payload,requestId:item.id});
      else if(item.kind==="practice")await request("POST","/practice",{...item.payload,ref:item.unitId,requestId:item.id});
      else await request("PUT",`/progress/${encodeURIComponent(item.unitId)}`,item.payload);
      mark("offline",false);
    }catch(error){
      delete item.sending;if(error.status===401)mark("expired",true);if(error.code==="OFFLINE")mark("offline",true);
      // Keep the item unless the server says that this exact request can never succeed.
      if(![400,404,409,413].includes(error.status)){persist();return false;}
    }
    const index=state.teamQueue.indexOf(item);if(index>=0)state.teamQueue.splice(index,1);else if(state.teamQueue!==queue)return false;
    persist();
  }
  return true;
}
