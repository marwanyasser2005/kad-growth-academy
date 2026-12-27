// Browser side of Team mode. The server is the source of truth for team records; work done while
// the connection is down waits in the account record and is sent later.
import {forgetAccountRecord,openRecord,persist,rememberedAccount,state,upsertUnitProgress} from "./store.mjs";

export const team={available:false,checked:false,user:null,data:null,csrf:"",expired:false};
export class TeamError extends Error{constructor(code,message,status=0){super(message);this.code=code;this.status=status;}}
export async function request(method,path,body){
  let response;
  try{response=await fetch(path,{method,credentials:"same-origin",headers:{Accept:"application/json",...(body===undefined?{}:{"Content-Type":"application/json"}),...(team.csrf?{"X-CSRF-Token":team.csrf}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});}
  catch{throw new TeamError("OFFLINE","The team service cannot be reached");}
  let data=null;try{data=await response.json();}catch{}
  if(!data)throw new TeamError("UNAVAILABLE","The team service is not available here",response.status);
  if(!response.ok)throw new TeamError(data.error?.code||"FAILED",data.error?.message||"Request failed",response.status);
  return data;
}
export const canManage=()=>["manager","admin"].includes(team.user?.role);

function mergeServerProgress(rows){
  // The server copy wins, except for work on this device that is still waiting to be sent.
  const pending=new Set((state.teamQueue||[]).map(item=>item.unitId));
  for(const row of rows){
    if(pending.has(row.unit_id))continue;
    Object.assign(upsertUnitProgress(row.unit_id),{readConfirmed:Boolean(row.read_confirmed),application:row.application,bestScore:row.best_score,completedAt:row.completed_at});
  }
}
export async function refresh(){
  const me=await request("GET","/api/me");
  team.user=me.user;team.csrf=me.csrfToken;team.expired=false;team.data={...team.data,...me};
  if(me.user.mustChangePassword)return;
  if(rememberedAccount()!==me.user.id)await openRecord(me.user.id);
  if(!state.profile.name)state.profile.name=me.user.name;
  if(me.user.department)state.profile.department=me.user.department;
  if(me.user.stage)state.profile.role=me.user.stage;
  mergeServerProgress(me.progress);persist();
  const [evidence,members,shared]=await Promise.all([request("GET","/api/evidence"),canManage()?request("GET","/api/manager/team"):null,canManage()?request("GET","/api/manager/evidence"):null]);
  Object.assign(team.data,{evidence:evidence.evidence,members:members?.members||[],shared:shared?.evidence||[]});
}
// Returns "signed-in", "signed-out", "ended" (a remembered session is over), "offline" or "personal".
export async function connect(){
  try{const health=await request("GET","/api/health");team.available=health.mode==="team";}
  catch(error){team.checked=true;if(error.code==="OFFLINE"&&rememberedAccount()){team.available=true;return "offline";}return "personal";}
  team.checked=true;if(!team.available)return "personal";
  try{await refresh();await flushQueue();return "signed-in";}
  catch(error){
    if(error.status!==401)return "offline";
    team.user=null;team.data=null;team.csrf="";
    if(!rememberedAccount())return "signed-out";
    await openRecord();return "ended";
  }
}
export async function signIn(email,password){
  const result=await request("POST","/api/auth/login",{email,password});
  team.csrf=result.csrfToken;team.user=result.user;await refresh();await flushQueue();
}
export async function signOut(keepCopy){
  const userId=team.user?.id||rememberedAccount();
  await request("POST","/api/auth/logout").catch(error=>{if(error.status!==401)throw error;});
  if(!keepCopy&&userId)await forgetAccountRecord(userId);
  Object.assign(team,{user:null,data:null,csrf:"",expired:false});
  await openRecord();
}
export function enqueue(kind,unitId,payload){
  if(!rememberedAccount())return false;
  const queue=state.teamQueue??=[],existing=kind==="progress"&&queue.find(item=>item.kind==="progress"&&item.unitId===unitId&&!item.sending);
  if(existing)Object.assign(existing.payload,payload);else queue.push({kind,unitId,payload});
  persist();return true;
}
let flushing=null;
export function flushQueue(){return flushing??=drain().finally(()=>{flushing=null;});}
async function drain(){
  if(!team.user||team.user.mustChangePassword)return !state.teamQueue?.length;
  while(state.teamQueue?.length){
    const item=state.teamQueue[0],queue=state.teamQueue;item.sending=true;
    try{
      if(item.kind==="quiz")await request("POST",`/api/quizzes/${encodeURIComponent(item.unitId)}/attempts`,item.payload);
      else await request("PUT",`/api/progress/${encodeURIComponent(item.unitId)}`,item.payload);
    }catch(error){
      delete item.sending;
      if(error.status===401)team.expired=true;
      // Keep the item unless the server says that this exact request can never succeed.
      if(![400,404,413].includes(error.status)){persist();return false;}
    }
    const index=state.teamQueue.indexOf(item);
    if(index>=0)state.teamQueue.splice(index,1);else if(state.teamQueue!==queue)return false;
    persist();
  }
  return true;
}
