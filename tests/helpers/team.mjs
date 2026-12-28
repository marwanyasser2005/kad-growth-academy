// A team server on a temporary database, with one invented person for every role.
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createTeamServer} from "../../backend/server.mjs";
import {hashPassword,sha256,csrfFor,token} from "../../backend/security.mjs";
import {splitRef} from "../../backend/lib/items.mjs";
import {answerAll} from "./answers.mjs";
export const PASSWORD="Correct-horse-battery-9!";
let sharedHash=null;
export const PEOPLE={
  admin:{roles:["admin"]},hr:{roles:["hr"]},head:{roles:["head"],department:"architecture",stage:"department-manager"},manager:{roles:["manager"],department:"architecture",stage:"team-leader",manager:"head"},
  mentor:{roles:["mentor"],department:"mep"},author:{roles:["author"]},reviewer:{roles:["reviewer"]},
  employee:{roles:[],department:"architecture",stage:"intermediate",manager:"manager"},outsider:{roles:[],department:"mep",stage:"junior"}
};
export class Client{
  constructor(base){this.base=base;this.cookie="";this.csrf="";this.language="en";}
  async call(method,path,body,headers={}){
    const response=await fetch(this.base+path,{method,redirect:"manual",headers:{"accept-language":this.language,...(this.cookie?{cookie:this.cookie}:{}),...(this.csrf?{"x-csrf-token":this.csrf}:{}),...(body===undefined?{}:{"content-type":"application/json"}),...headers},body:body===undefined?undefined:typeof body==="string"?body:JSON.stringify(body)});
    const raw=Buffer.from(await response.arrayBuffer());let data=null;try{data=JSON.parse(raw.toString("utf8"));}catch{}
    return {status:response.status,headers:response.headers,data,raw,code:data?.error?.code};
  }
  get(path,headers){return this.call("GET",path,undefined,headers);}post(path,body={},headers){return this.call("POST",path,body,headers);}put(path,body={}){return this.call("PUT",path,body);}patch(path,body={}){return this.call("PATCH",path,body);}delete(path){return this.call("DELETE",path);}
  async login(email,password=PASSWORD){
    const result=await this.post("/api/auth/login",{email,password});
    if(result.status===200){this.cookie=result.headers.get("set-cookie").split(";")[0];this.csrf=result.data.csrfToken;this.user=result.data.user;}return result;
  }
}
export async function startTeam(options={}){
  const dataDir=mkdtempSync(join(tmpdir(),"kad-test-")),logged=[],accessLog=[];
  const team=createTeamServer({dataDir,log:error=>logged.push(error),access:entry=>accessLog.push(entry),...options}),{run,one,all,transaction}=team.database;
  sharedHash??=await hashPassword(PASSWORD);const at="2026-01-01T08:00:00.000Z",names=Object.keys(PEOPLE);
  transaction(()=>{for(const [key,p] of Object.entries(PEOPLE)){
    run("INSERT INTO users(id,email,name,role,password_hash,must_change_password,active,department,stage,created_at,updated_at) VALUES(?,?,?,'learner',?,0,1,?,?,?,?)",key,`${key}@example.com`,`${key[0].toUpperCase()}${key.slice(1)} Person`,sharedHash,p.department||"",p.stage||"",at,at);
    for(const role of p.roles)run("INSERT INTO user_roles(user_id,role) VALUES(?,?)",key,role);
  }for(const [key,p] of Object.entries(PEOPLE))if(p.manager)run("UPDATE users SET manager_id=? WHERE id=?",p.manager,key);});
  await new Promise(done=>team.server.listen(options.port||0,"127.0.0.1",done));const base=`http://127.0.0.1:${team.server.address().port}`;
  // A session without the slow password check. Signing in itself is tested in api-auth.test.mjs.
  function session(userId){const raw=token(32),now=new Date().toISOString(),client=new Client(base);run("INSERT INTO sessions(id_hash,user_id,csrf_hash,created_at,last_seen_at,expires_at,user_agent,ip) VALUES(?,?,'',?,?,?,'test','127.0.0.1')",sha256(raw),userId,now,now,new Date(Date.now()+3600000).toISOString());client.cookie=`kad_session=${raw}`;client.csrf=csrfFor(raw);client.id=userId;return client;}
  const as=Object.fromEntries(names.map(name=>[name,session(name)])),library=team.api.context.library;
  return {team,base,as,one,all,run,logged,accessLog,session,library,dataDir,guest:()=>new Client(base),
    answers:(lesson,right)=>answerAll(library.lesson(lesson).check,library.keys(lesson),right),
    answersTo:(ids,right)=>{const found=ids.map(library.question);return answerAll(found.map(f=>f.question),Object.fromEntries(found.map(f=>[f.question.id,f.key])),right);},
    // A person finishes a lesson the honest way: reading, application, check.
    async finish(client,lesson){await client.put(`/api/progress/${lesson}`,{readConfirmed:true,application:"I tried the idea in the Tuesday coordination meeting and wrote down the decision, the owner and the date."});return client.post(`/api/quizzes/${lesson}/attempts`,{answers:answerAll(library.lesson(lesson).check,library.keys(lesson))});},
    // The honest way to an approval: three different people.
    async approve(...units){
      const items=units.map(u=>{const {kind,ref}=splitRef(u),i=team.api.context.items.get(kind,kind==="lead"?ref.split(".")[0]:ref);return {kind,ref:i.ref,revision:i.revision};}),day=new Date(Date.now()+180*86400000).toISOString().slice(0,10),run=async(who,to,extra)=>{const r=await as[who].post("/api/approvals",{items,to,...extra});if(r.status!==201||r.data.errors.length)throw new Error(`${to}: ${JSON.stringify(r.data)}`);};
      await run("author","review",{scope:"Whole text in both languages"});await run("reviewer","technical",{});await run("hr","approved",{nextReview:day});
    },
    async stop(){await team.close(500);rmSync(dataDir,{recursive:true,force:true});}};
}
