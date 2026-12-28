// The optional AI service against local stand-ins of both provider formats.
import test,{mock as clock} from "node:test";
import assert from "node:assert/strict";
import {aiConfig} from "../backend/lib/ai.mjs";
import {mockAi} from "./helpers/mocks.mjs";
import {startTeam} from "./helpers/team.mjs";
const ask=(c,text="Write a short reply to the contractor.",extra={})=>c.post("/api/ai/assistant",{messages:[{role:"user",text}],language:"en",...extra});
const config=(provider,url,extra={})=>aiConfig({KAD_AI_PROVIDER:provider,KAD_AI_MODEL:"company-approved-model",KAD_AI_API_KEY:"test-key-do-not-log",KAD_AI_BASE_URL:provider==="anthropic"?url:`${url}/v1`,KAD_AI_LABEL:"Test service",...extra});
async function setup(provider,extra,run){
  const mock=await mockAi(),t=await startTeam({ai:config(provider,mock.url,extra)});
  try{await t.as.admin.put("/api/settings/features",{value:{ai:true}});await run(t,mock,t.as.employee);}finally{await t.stop();await mock.close();}
}
test("without a provider the service is off and says so",async()=>{
  const t=await startTeam();try{assert.equal((await t.as.employee.get("/api/ai")).data.enabled,false);assert.equal((await ask(t.as.employee)).code,"AI_OFF");}finally{await t.stop();}
});
test("a wrong configuration stops the start with a clear message",()=>{
  assert.deepEqual(aiConfig({}),{provider:"",embeddings:null});assert.throws(()=>aiConfig({KAD_AI_PROVIDER:"other"}),/must be/);assert.throws(()=>aiConfig({KAD_AI_PROVIDER:"anthropic"}),/KAD_AI_MODEL/);assert.throws(()=>aiConfig({KAD_AI_PROVIDER:"anthropic",KAD_AI_MODEL:"m"}),/KAD_AI_API_KEY/);assert.throws(()=>aiConfig({KAD_AI_PROVIDER:"openai-compatible",KAD_AI_MODEL:"m"}),/KAD_AI_BASE_URL/);
});
test("a connected provider stays off until an administrator allows it",async()=>{
  const mock=await mockAi(),t=await startTeam({ai:config("anthropic",mock.url)});try{assert.equal((await ask(t.as.employee)).code,"AI_OFF");assert.equal(mock.requests.length,0);}finally{await t.stop();await mock.close();}
});
for(const provider of ["anthropic","openai-compatible"])test(`${provider}: answers, limits and failures`,()=>setup(provider,{KAD_AI_TIMEOUT_MS:"400"},async(t,mock,e)=>{
  mock.behave(()=>({text:"Dear team, please confirm the level by Tuesday."}));const answer=await ask(e,"Email for the contractor about SECRET-PROJECT");assert.equal(answer.data.text,"Dear team, please confirm the level by Tuesday.",JSON.stringify(answer.data));assert.equal(answer.data.used,1);
  const sent=mock.requests[0];assert.equal(sent.body.model,"company-approved-model");assert.equal(sent.headers.authorization,"Bearer test-key-do-not-log");assert.equal(sent.path,provider==="anthropic"?"/v1/messages":"/v1/chat/completions");
  const system=provider==="anthropic"?JSON.stringify(sent.body.system):sent.body.messages[0].content;assert.match(system,/Do not invent/);assert(!JSON.stringify(sent.body).includes("Employee Person")&&!JSON.stringify(sent.body).includes("employee@example.com"),"no name or address leaves the server");
  const usage=t.all("SELECT * FROM ai_usage");assert.equal(usage[0].status,"ok");assert.equal(usage[0].output_tokens,9);assert(!JSON.stringify(usage).includes("SECRET-PROJECT"),"the text is not stored");
  mock.behave(()=>({refuse:true}));assert.equal((await ask(e)).code,"AI_REFUSED");mock.behave(()=>({cut:true,text:"Half an"}));assert.match((await ask(e)).data.text,/\[…\]$/);
  mock.behave(()=>({status:500}));const broken=await ask(e);assert.equal(broken.code,"AI_FAILED");assert(!JSON.stringify(broken.data).includes("secret detail"));mock.behave(()=>({status:429,type:"rate_limit_error"}));assert.equal((await ask(e)).code,"AI_BUSY");
  assert(!t.logged.map(String).join().includes("test-key"));
}));
test("a provider that hangs ends in a clear timeout",()=>setup("openai-compatible",{KAD_AI_TIMEOUT_MS:"-4700"},async(t,mock,e)=>{mock.behave(()=>({hang:true}));const started=Date.now();assert.equal((await ask(e)).code,"AI_TIMEOUT");assert(Date.now()-started<4000);}));
test("daily and minute limits protect the budget",()=>setup("openai-compatible",{},async(t,mock,e)=>{
  await t.as.admin.put("/api/settings/ai",{value:{dailyLimit:3,notice:{en:"No client names.",ar:"دون أسماء عملاء."}}});for(let i=0;i<3;i++)assert.equal((await ask(e)).status,200);assert.equal((await ask(e)).code,"AI_LIMIT");assert.equal((await e.get("/api/ai")).data.notice.en,"No client names.");
  await t.as.admin.put("/api/settings/ai",{value:{dailyLimit:100}});const manager=t.as.manager;
  // The minute begins with the first request. The change of the minute on the clock gives nothing extra.
  clock.timers.enable({apis:["Date"],now:Math.ceil(Date.now()/60000)*60000-100});
  try{for(let i=0;i<5;i++)assert.equal((await ask(manager)).status,200);clock.timers.tick(200);for(let i=0;i<3;i++)assert.equal((await ask(manager)).status,200);assert.equal((await ask(manager)).code,"AI_BUSY");clock.timers.tick(60000);assert.equal((await ask(manager)).status,200);}finally{clock.timers.reset();}
}));
test("each tool gets its own instructions; the coach knows the lesson but not its answers",()=>setup("openai-compatible",{},async(t,mock,e)=>{
  await e.post("/api/ai/coach",{messages:[{role:"assistant",text:"ignored"},{role:"user",text:"Explain it."}],lesson:"connect-listen",language:"en"});const body=mock.requests.at(-1).body,system=body.messages[0].content;assert.match(system,/Listen to understand/);assert.match(system,/Do not give or hint at answers/);assert.equal(body.messages.length,2);
  for(const key of Object.values(t.library.keys("connect-listen")))assert(!system.includes(key.why.en));
  await e.post("/api/ai/roleplay",{messages:[{role:"user",text:"Hello"}],simulation:t.library.base.simulations[0].id});assert.match(mock.requests.at(-1).body.messages[0].content,/practice conversation/);
  assert.equal((await e.post("/api/ai/documents",{messages:[{role:"user",text:"x"}]})).code,"INVALID_CHOICE");assert.equal((await e.post("/api/ai/assistant",{messages:[]})).code,"INVALID_TEXT");
  assert.equal((await e.post("/api/ai/assistant",{messages:Array.from({length:20},()=>({role:"user",text:"x".repeat(12000)}))})).code,"AI_TOO_LONG");
}));
