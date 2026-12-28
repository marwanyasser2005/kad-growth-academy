// Optional AI service. Two adapters stand behind one small interface, so the company can change its provider
// without touching the rest of the program. Keys come only from the environment of the server.
import {now} from "../db.mjs";
import {reject} from "./http.mjs";

export function aiConfig(env=process.env){
  const provider=(env.KAD_AI_PROVIDER||"").trim();
  const embeddings=env.KAD_EMBEDDINGS_URL?{url:env.KAD_EMBEDDINGS_URL.replace(/\/+$/,""),key:env.KAD_EMBEDDINGS_KEY||"",model:env.KAD_EMBEDDINGS_MODEL||""}:null;
  if(!provider)return {provider:"",embeddings};
  if(!["anthropic","openai-compatible"].includes(provider))throw new Error('KAD_AI_PROVIDER must be "anthropic" or "openai-compatible"');
  if(!env.KAD_AI_MODEL)throw new Error("Set KAD_AI_MODEL to the model that your company approved");
  if(provider==="anthropic"&&!env.KAD_AI_API_KEY)throw new Error("Set KAD_AI_API_KEY for the AI provider");
  if(provider==="openai-compatible"&&!env.KAD_AI_BASE_URL)throw new Error("Set KAD_AI_BASE_URL, for example the address of your own gateway");
  return {provider,model:env.KAD_AI_MODEL,key:env.KAD_AI_API_KEY||"",baseUrl:(env.KAD_AI_BASE_URL||"").replace(/\/+$/,""),label:env.KAD_AI_LABEL||(provider==="anthropic"?"Anthropic Claude":"AI service"),timeout:Number(env.KAD_AI_TIMEOUT_MS)||90000,maxTokens:Number(env.KAD_AI_MAX_TOKENS)||16000,embeddings};
}
// Every adapter ends in one of these errors, so the browser can explain what happened.
const fail={
  limit:()=>reject(429,"AI_LIMIT","You have used today’s AI requests","استخدمت طلبات الذكاء الاصطناعي لليوم"),busy:()=>reject(503,"AI_BUSY","The AI service is busy","خدمة الذكاء الاصطناعي مشغولة"),timeout:()=>reject(504,"AI_TIMEOUT","The AI service took too long","استغرقت خدمة الذكاء الاصطناعي وقتًا طويلًا"),
  refused:()=>reject(422,"AI_REFUSED","The AI service declined this request","رفضت خدمة الذكاء الاصطناعي هذا الطلب"),off:()=>reject(404,"AI_OFF","The AI service is switched off","خدمة الذكاء الاصطناعي متوقفة"),broken:()=>reject(502,"AI_FAILED","The AI service could not answer","تعذر على خدمة الذكاء الاصطناعي الإجابة")
};
async function anthropicAdapter(config){
  let Anthropic;try{({default:Anthropic}=await import("@anthropic-ai/sdk"));}catch{throw new Error("The package @anthropic-ai/sdk is not installed. Run: npm install --include=optional");}
  // Address and key are always given here, so that no other setting of the machine can redirect a request.
  const client=new Anthropic({apiKey:config.key,baseURL:config.baseUrl||"https://api.anthropic.com",timeout:config.timeout,maxRetries:1});
  return async({system,messages,maxTokens,signal})=>{
    try{
      // Streaming keeps long answers clear of idle timeouts; the SDK puts the final message together.
      const message=await client.messages.stream({model:config.model,max_tokens:maxTokens,system,messages},{signal}).finalMessage();
      if(message.stop_reason==="refusal")fail.refused();
      return {text:message.content.filter(b=>b.type==="text").map(b=>b.text).join("\n").trim(),input:message.usage.input_tokens+(message.usage.cache_read_input_tokens||0)+(message.usage.cache_creation_input_tokens||0),output:message.usage.output_tokens,cut:message.stop_reason==="max_tokens"};
    }catch(error){
      if(error.code?.startsWith?.("AI_"))throw error;
      if(signal.aborted||error instanceof Anthropic.APIConnectionTimeoutError||error instanceof Anthropic.APIUserAbortError)fail.timeout();
      if(error instanceof Anthropic.RateLimitError||error.type==="overloaded_error"||error.status===529)fail.busy();
      throw Object.assign(new Error(`AI provider error ${error.status||""} ${error.type||error.name}`.trim()),{provider:true});
    }
  };
}
// The widely used "chat completions" format: Azure OpenAI, local gateways and many other services.
function compatibleAdapter(config){
  return async({system,messages,maxTokens,signal})=>{
    let response;try{response=await fetch(`${config.baseUrl}/chat/completions`,{method:"POST",signal,headers:{"Content-Type":"application/json",...(config.key?{Authorization:`Bearer ${config.key}`,"api-key":config.key}:{})},body:JSON.stringify({model:config.model,max_tokens:maxTokens,messages:[{role:"system",content:system},...messages]})});}
    catch(error){if(signal.aborted)fail.timeout();throw Object.assign(new Error(`AI provider cannot be reached: ${error.cause?.code||error.name}`),{provider:true});}
    if([429,503,529].includes(response.status))fail.busy();if(!response.ok)throw Object.assign(new Error(`AI provider error ${response.status}`),{provider:true});
    const data=await response.json().catch(()=>null),choice=data?.choices?.[0];if(choice?.finish_reason==="content_filter")fail.refused();
    return {text:String(choice?.message?.content||"").trim(),input:data?.usage?.prompt_tokens||0,output:data?.usage?.completion_tokens||0,cut:choice?.finish_reason==="length"};
  };
}
export function createAi({one,run,settings,config=aiConfig(),log=()=>{}}){
  const configured=Boolean(config.provider),perMinute=new Map();let adapter=null,running=0;
  const enabled=()=>configured&&settings.feature("ai"),limit=()=>settings.read("ai").dailyLimit;
  const used=userId=>one("SELECT COUNT(*) n FROM ai_usage WHERE user_id=? AND created_at>=? AND status<>'failed'",userId,`${now().slice(0,10)}T00:00:00.000Z`).n;
  async function complete({userId,tool,system,messages,maxTokens=config.maxTokens}){
    if(!enabled())fail.off();if(used(userId)>=limit())fail.limit();
    // Eight requests in the minute that begins with the first one.
    const time=Date.now(),last=perMinute.get(userId),open=last&&time<last.end;if(open&&last.count>=8)fail.busy();perMinute.set(userId,open?{end:last.end,count:last.count+1}:{end:time+60000,count:1});if(perMinute.size>5000)perMinute.clear();
    if(running>=6)fail.busy();running++;const started=Date.now(),stop=AbortSignal.timeout(config.timeout+5000);let status="failed",result={input:0,output:0};
    try{
      adapter??=config.adapter||(config.provider==="anthropic"?await anthropicAdapter(config):compatibleAdapter(config));
      result=await adapter({system,messages,maxTokens,signal:stop});if(!result.text)fail.broken();status="ok";return result;
    }catch(error){if(error.code==="AI_REFUSED")status="refused";if(error.status&&error.code?.startsWith("AI_"))throw error;log(error.provider?error.message:error);fail.broken();}
    finally{running--;run("INSERT INTO ai_usage(user_id,tool,provider,model,input_tokens,output_tokens,milliseconds,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)",userId,tool,config.provider,config.model,result.input||0,result.output||0,Date.now()-started,status,now());}
  }
  // Optional vectors for the document search, in the common "embeddings" format.
  async function embed(texts){
    const e=config.embeddings;if(!e||!enabled())return null;const out=[];
    for(let i=0;i<texts.length;i+=64){
      const response=await fetch(`${e.url}/embeddings`,{method:"POST",signal:AbortSignal.timeout(60000),headers:{"Content-Type":"application/json",...(e.key?{Authorization:`Bearer ${e.key}`}:{})},body:JSON.stringify({model:e.model,input:texts.slice(i,i+64)})});if(!response.ok)throw new Error(`Embedding service error ${response.status}`);
      for(const row of (await response.json()).data.sort((a,b)=>a.index-b.index)){const v=Float32Array.from(row.embedding),size=Math.hypot(...v)||1;out.push(v.map(x=>x/size));}
    }
    return out;
  }
  return {configured,enabled,complete,embed,hasEmbeddings:()=>Boolean(config.embeddings)&&enabled(),used,limit,label:config.label||"",status:()=>({configured,enabled:enabled(),label:config.label||"",provider:config.provider||"",embeddings:Boolean(config.embeddings)})};
}
