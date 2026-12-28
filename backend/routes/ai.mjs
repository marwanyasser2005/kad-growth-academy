import {AI_TOOLS,systemPrompt} from "../lib/ai-prompts.mjs";
import {mask} from "../../src/core/prompt-check.mjs";
import {clean,oneOf,reject,whileOpen} from "../lib/http.mjs";
export default function aiRoutes({ai,settings,library}){
  const lines=(title,list,l)=>list?.length?`${title}:\n${list.map(x=>`- ${x[l]}`).join("\n")}`:"";
  const lessonText=(id,l)=>{const x=library.lesson(id);return x?[x.title[l],x.summary[l],x.why[l],lines("Ideas",[...(x.learn||[]),...(x.ideas||[])],l),lines("Steps",x.steps,l),`Weak example: ${x.weak[l]}`,`Better example: ${x.strong[l]}`,`Difference: ${x.diff[l]}`,`Task at work: ${x.apply[l]}`].filter(Boolean).join("\n").slice(0,8000):"";};
  const situation=(id,l)=>{const s=library.base.simulations.find(x=>x.id===id);return s?[s.title[l],s.background[l],`The employee's goal: ${s.objective[l]}`,lines("Facts",s.info,l),lines("Limits",s.constraints,l)].filter(Boolean).join("\n"):"";};
  return [
    ["GET","/api/ai",({session})=>({body:{enabled:ai.enabled(),label:ai.label,tools:AI_TOOLS,limit:ai.limit(),used:ai.used(session.userId),notice:settings.read("ai").notice}})],
    ["POST","/api/ai/:tool",async({session,params,data,req})=>{
      const tool=oneOf(params.tool,AI_TOOLS),language=data.language==="ar"?"ar":"en",messages=(Array.isArray(data.messages)?data.messages:[]).slice(-20).map(m=>({role:m?.role==="assistant"?"assistant":"user",content:clean(m?.text,12000)})).filter(m=>m.content);while(messages[0]?.role==="assistant")messages.shift();
      if(messages.at(-1)?.role!=="user")reject(400,"INVALID_TEXT","Write a message first","اكتب رسالة أولًا");if(messages.reduce((n,m)=>n+m.content.length,0)>48000)reject(413,"AI_TOO_LONG","The conversation is too long. Start a new one","المحادثة طويلة جدًا. ابدأ محادثة جديدة");
      const masked=messages.some(m=>m.role==="user"&&mask(m.content).found.length),result=await whileOpen(req,signal=>ai.complete({userId:session.userId,signal,tool,system:systemPrompt(tool,{lesson:tool==="coach"?lessonText(clean(data.lesson,80),language):"",situation:tool==="roleplay"?situation(clean(data.simulation,80),language):""}),messages}));
      return {body:{text:result.cut?`${result.text}\n\n[…]`:result.text,masked,used:ai.used(session.userId)}};
    }]
  ];
}
