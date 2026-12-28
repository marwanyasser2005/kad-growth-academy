// Reads the KAD Case Studies (content/cases) and the KAD LEAD program (content/lead). Same rules as the other sources:
// one line is one bilingual field, and a mistake stops the build with its file and line.
import {readdirSync} from "node:fs";
import {resolve} from "node:path";
import {buildQuestion} from "../../src/core/lesson-schema.mjs";
const EFFECTS=["time","quality","scope","people"],MARK={"+":2,"~":1,"-":0},words=value=>value.split(/[,\s]+/).filter(Boolean);
const files=folder=>readdirSync(folder).filter(n=>n.endsWith(".txt")).sort().map(n=>resolve(folder,n));

export function readCases(root,{readItems,parsePair}){
  const list=files(resolve(root,"cases")).flatMap(readItems).map(item=>{
    const c={id:item.id,objectives:[],background:[],facts:[],limits:[],steps:{},sample:[],checks:[]};let step=null,option=null,previous=null;
    const LISTS={objective:"objectives",background:"background",fact:"facts",limit:"limits",check:"checks"};
    for(const {text,where} of item.lines){
      const open=/^@ ([a-z0-9-]+)(!)?(?: \[([a-z-]+)\])?: (.*)$/.exec(text);
      if(open){
        const [,id,end,who,value]=open;if(c.steps[id])throw new Error(`${where}: step "${id}" appears twice`);if(previous&&!end)for(const o of c.steps[previous].choices)o.next??=id;
        step=c.steps[id]={text:parsePair(value,where),...(who?{who}:{}),...(end?{end:true}:{choices:[]})};c.first??=id;previous=end?previous:id;option=null;continue;
      }
      const choice=/^([+~-]) (.*)$/.exec(text);
      if(choice){if(!step?.choices)throw new Error(`${where}: an option needs a decision`);option={text:parsePair(choice[2],where),points:MARK[choice[1]],effects:{}};step.choices.push(option);continue;}
      const jump=/^-> ([a-z0-9-]+)$/.exec(text);if(jump){if(!option)throw new Error(`${where}: "->" belongs to an option`);option.next=jump[1];continue;}
      const field=/^([a-z]+): (.*)$/.exec(text);if(!field)throw new Error(`${where}: cannot read this line`);const [,key,value]=field;
      if(option&&key==="why"){option.feedback=parsePair(value,where);continue;}if(option&&EFFECTS.includes(key)){option.effects[key]=parsePair(value,where);continue;}if(option&&key==="log"){option.log=parsePair(value,where);continue;}
      if(LISTS[key]){c[LISTS[key]].push(parsePair(value,where));continue;}
      if(["title","summary","role","action","tech","money","talk"].includes(key)){c[key]=parsePair(value,where);if(key==="action")option=null;continue;}
      if(key==="sample"){const [en,ar]=value.split("||").map(x=>x.trim().split("|").map(y=>y.trim()));if(en?.length!==2||ar?.length!==2)throw new Error(`${where}: write "label | text || الاسم | النص"`);c.sample.push({label:{en:en[0],ar:ar[0]},text:{en:en[1],ar:ar[1]}});continue;}
      if(["number","minutes","flagship"].includes(key)){c[key]=Number(value);continue;}if(["discipline","stage","skills"].includes(key)){c[key]=words(value);continue;}if(["next","template"].includes(key)){c[key]=value.trim();continue;}
      throw new Error(`${where}: unknown field "${key}"`);
    }
    const bad=reason=>{throw new Error(`${item.where}: ${item.id} ${reason}`);};
    for(const key of ["title","summary","role","action","tech","money","talk","number","minutes","discipline","stage","skills","next","template"])if(!c[key])bad(`needs "${key}"`);
    if(c.objectives.length<2||!c.background.length||c.facts.length<2||!c.limits.length||c.sample.length<4||c.checks.length<4)bad("needs two objectives, a background, two facts, a limit, four sample lines and four checks");
    // A plain case ends after its last decision.
    if(Object.values(c.steps).every(s=>!s.end)){c.steps.end={text:c.action,end:true};for(const o of c.steps[previous].choices)o.next??="end";}
    const best=(id,seen=[])=>{const s=c.steps[id];if(!s)bad(`points to the missing step "${id}"`);if(seen.includes(id))bad(`loops at "${id}"`);if(s.end)return 0;
      if(s.choices.length<3||s.choices.filter(o=>o.points===2).length!==1)bad(`step "${id}" needs three options and exactly one that is recommended`);
      for(const o of s.choices){if(!o.feedback||EFFECTS.some(e=>!o.effects[e]))bad(`step "${id}": every option needs why, ${EFFECTS.join(", ")}`);if(!o.next)bad(`step "${id}" has an option that leads nowhere`);}
      return Math.max(...s.choices.map(o=>o.points+best(o.next,[...seen,id])));};
    c.max=best(c.first);const reached=new Set(),walk=id=>{if(!reached.has(id)){reached.add(id);c.steps[id].choices?.forEach(o=>walk(o.next));}};walk(c.first);for(const id of Object.keys(c.steps))if(!reached.has(id))bad(`never reaches "${id}"`);
    return c;
  });
  return list.sort((a,b)=>a.number-b.number);
}

export function readLead(root,{readItems,parsePair}){
  const folder=resolve(root,"lead"),pairs=(value,where,n)=>parsePair(value,where,n*2),keys={};
  const units=readItems(resolve(folder,"units.txt")).map(item=>{
    const u={id:item.id,goals:[],learn:[],mistakes:[],fields:[],rubric:[],follow:[],agenda:[],notes:[],debrief:[],cards:[],check:[]},raw=[];let q=null;
    for(const {text,where} of item.lines){
      const mark=/^([+\-?]) (.*)$/.exec(text);if(mark&&q){const v=parsePair(mark[2],where);if(mark[1]==="?")q.why=v;else q[mark[1]==="+"?"correct":"wrong"].push(v);continue;}
      const field=/^([a-z]+): (.*)$/.exec(text);if(!field)throw new Error(`${where}: cannot read this line`);const [,key,value]=field;q=null;
      if(key==="q"){q={type:"single",prompt:parsePair(value,where),correct:[],wrong:[]};raw.push(q);}
      else if(["title","summary"].includes(key))u[key]=parsePair(value,where);else if(["lesson","exercise"].includes(key))u[key]=Number(value);
      else if(key==="learn"||key==="rubric"){const [title,body]=pairs(value,where,2);u[key].push({title,text:body});}
      else if(key==="field"){const [id,...rest]=value.split("|| "),[label,sample]=pairs(rest.join("|| "),where,2);u.fields.push({id:id.trim(),label,sample});}
      else if(key==="agenda"){const [minutes,...rest]=value.split("|| ");u.agenda.push({minutes:Number(minutes),text:parsePair(rest.join("|| "),where)});}
      else if({goal:1,mistake:1,follow:1,note:1,debrief:1,card:1}[key]){const list={goal:"goals",mistake:"mistakes",follow:"follow",note:"notes",debrief:"debrief",card:"cards"}[key];u[list].push(parsePair(value,where));}
      else throw new Error(`${where}: unknown field "${key}"`);
    }
    raw.forEach((x,i)=>{const built=buildQuestion(`leadunit-${u.id}-q${i+1}`,x);u.check.push(built.question);keys[built.question.id]=built.key;});
    if(!u.title||u.goals.length<3||u.check.length<3||u.learn.length<4||u.fields.length<5||u.rubric.length!==4||u.follow.length!==3||u.agenda.length<4||u.debrief.length<3)throw new Error(`${item.where}: ${u.id} is not complete`);
    return u;
  });
  const levels=files(folder).filter(f=>!f.endsWith("units.txt")).flatMap(readItems).map(item=>{
    const l={id:item.id,outcomes:[],stages:[],departments:[],lessons:[],units:{}};let part=null,option=null;
    for(const {text,where} of item.lines){
      const open=/^-- ([a-z]+)$/.exec(text);if(open){if(!units.some(u=>u.id===open[1]))throw new Error(`${where}: unknown unit ${open[1]}`);part=l.units[open[1]]={};option=null;continue;}
      if(part){
        const ask=/^@ (.*)$/.exec(text);if(ask){part.decision={text:parsePair(ask[1],where),choices:[]};continue;}
        const choice=/^([+~-]) (.*)$/.exec(text);if(choice){option={text:parsePair(choice[2],where),points:MARK[choice[1]]};part.decision.choices.push(option);continue;}
        const field=/^([a-z]+): (.*)$/.exec(text);if(!field)throw new Error(`${where}: cannot read this line`);if(field[1]==="why"){option.feedback=parsePair(field[2],where);continue;}
        if(!["context","weak","strong","task","model","apply"].includes(field[1]))throw new Error(`${where}: unknown field "${field[1]}"`);part[field[1]]=parsePair(field[2],where);continue;
      }
      const field=/^([a-z]+): (.*)$/.exec(text);if(!field)throw new Error(`${where}: cannot read this line`);const [,key,value]=field;
      if(["title","focus","summary","product"].includes(key))l[key]=parsePair(value,where);else if(key==="outcome")l.outcomes.push(parsePair(value,where));else if(["stages","departments","lessons"].includes(key))l[key]=words(value);else if(key==="number")l.number=Number(value);else if(key==="icon")l.icon=value.trim();else throw new Error(`${where}: unknown field "${key}"`);
    }
    for(const u of units){const p=l.units[u.id];if(!p||["context","weak","strong","task","model","apply","decision"].some(k=>!p[k])||p.decision.choices.length<3||p.decision.choices.some(c=>!c.feedback)||p.decision.choices.filter(c=>c.points===2).length!==1)throw new Error(`${item.where}: ${l.id} needs a complete part "${u.id}"`);}
    if(!l.title||!l.focus||!l.summary||!l.product||l.outcomes.length<3||!l.lessons.length||!l.stages.length)throw new Error(`${item.where}: ${l.id} is not complete`);return l;
  }).sort((a,b)=>a.number-b.number);
  return {units,levels,keys};
}
// The conversations of KAD Mentor (content/mentor.txt): what the other person says, which rules look at the answer, and a model.
export function readTalks(root,{readItems,parsePair},rules){
  return readItems(resolve(root,"mentor.txt")).map(item=>{
    const t={id:item.id,turns:[]};
    for(const {text,where} of item.lines){
      const m=/^([a-z]+): (.*)$/.exec(text);if(!m)throw new Error(`${where}: cannot read this line`);const [,key,value]=m;
      if(["title","scene","goal"].includes(key))t[key]=parsePair(value,where);else if(["kind","lesson"].includes(key))t[key]=value.trim();else if(key==="line")t.turns.push({line:parsePair(value,where)});
      else{const turn=t.turns.at(-1);if(!turn)throw new Error(`${where}: "${key}" belongs to a line`);if(key==="want"){turn.want=words(value);for(const w of turn.want)if(!rules[w])throw new Error(`${where}: unknown rule ${w}`);}else if(key==="model")turn.model=parsePair(value,where);else throw new Error(`${where}: unknown field "${key}"`);}
    }
    for(const key of ["title","scene","goal","kind","lesson"])if(!t[key])throw new Error(`${item.where}: ${item.id} needs "${key}"`);if(t.turns.length<3||t.turns.some(x=>!x.want?.length||!x.model))throw new Error(`${item.where}: ${item.id} needs three turns with want and model`);return t;
  });
}
