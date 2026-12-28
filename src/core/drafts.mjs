// Structured work that lives in the record as text, so that every earlier release can still open and back up the record.
import {persist,persistSoon,state} from "./store.mjs";
export function readDraft(key,fallback={}){try{const value=JSON.parse(state.drafts[key]||"null");return value&&typeof value==="object"?{...fallback,...value}:{...fallback};}catch{return {...fallback};}}
export function writeDraft(key,value,{soon=false}={}){state.drafts[key]=JSON.stringify(value).slice(0,200000);if(soon)persistSoon();else persist();}
export const dropDraft=key=>{delete state.drafts[key];persist();};
