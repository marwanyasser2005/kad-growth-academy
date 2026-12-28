// The two spellings of a person's name: asking for them, saving them and showing the right one.
import {firstName,missingNames,nameFor,nameProblem,namesOf,tidyName} from "../core/names.mjs";
import {T,persist,state} from "../core/store.mjs";
import {request,signedIn,team} from "../core/team.mjs";
import {button,field,fieldError,input} from "./components.mjs";

// On this device the two spellings live beside "profile.name", which every earlier release can read.
export const myNames=()=>team.user?namesOf({name:team.user.name,...team.user.names}):namesOf({name:state.profile.name,ar:state.drafts["name:ar"],en:state.drafts["name:en"]});
export const myName=(language=state.language)=>nameFor(myNames(),language);
export const myFirstName=()=>firstName(myName());
export const namesMissing=()=>missingNames(myNames());
const LABEL={ar:()=>T("Your name in Arabic","اسمك بالعربية"),en:()=>T("Your name in English","اسمك بالإنجليزية")},SAMPLE={ar:"مثال: مريم أحمد علي",en:"For example: Mariam Ahmed Ali"};
// The field of the page language comes first. Known spellings of a company account are shown but not open for change.
export function nameFields(prefix,{optional=false}={}){
  const names=myNames(),managed=signedIn(),order=state.language==="ar"?["ar","en"]:["en","ar"];
  return `<div class="form-grid">${order.map(l=>field({id:`${prefix}-${l}`,label:LABEL[l](),optional,control:input({id:`${prefix}-${l}`,value:names[l],attrs:`lang="${l}" dir="${l==="ar"?"rtl":"ltr"}" maxlength="80" autocomplete="${l===state.language?"name":"off"}" placeholder="${SAMPLE[l]}"${optional?"":" required"}${managed&&names[l]?" readonly":""}`})})).join("")}</div>`;
}
const REASON={short:()=>T("Write at least two letters.","اكتب حرفين على الأقل."),ar:()=>T("Use Arabic letters here.","اكتب هنا بحروف عربية."),en:()=>T("Use English letters here.","اكتب هنا بحروف إنجليزية.")};
// Reads and checks both fields. Returns null after showing what is wrong.
export function readNames(prefix,{optional=false}={}){
  const out={};let ok=true;
  for(const l of ["ar","en"]){
    const box=document.getElementById(`${prefix}-${l}`),value=tidyName(box?.value);out[l]=value;if(box?.readOnly||(optional&&!value)){fieldError(`${prefix}-${l}`,"");continue;}
    const why=nameProblem(value,l);if(!fieldError(`${prefix}-${l}`,why==="short"?REASON.short():why?REASON[l]():""))ok=false;
  }
  if(!ok)[...document.querySelectorAll(`[id^="${prefix}-"]`)].find(x=>x.getAttribute("aria-invalid")==="true")?.focus();
  return ok?out:null;
}
export async function saveNames(names){
  if(signedIn()){const r=await request("PUT","/profile/names",names);team.user.names=r.names;return;}
  state.drafts["name:ar"]=names.ar;state.drafts["name:en"]=names.en;state.profile.name=nameFor(names,state.language);persist();
}
export const nameForm=(prefix,title,text)=>`<form class="card form name-card no-print" data-form="names" data-prefix="${prefix}" novalidate><div class="stack s"><h2>${title}</h2><p class="small soft">${text}</p></div>${nameFields(prefix)}<div>${button(T("Save my name","احفظ اسمي"),{type:"submit",variant:"primary",icon:"check"})}</div></form>`;
