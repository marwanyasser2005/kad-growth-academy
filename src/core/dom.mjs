// Small helpers without application knowledge.
export function esc(value){
  return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
export const cls=(...names)=>names.filter(Boolean).join(" ");
export function debounce(fn,wait){let timer;const run=(...args)=>{clearTimeout(timer);timer=setTimeout(()=>fn(...args),wait);};run.cancel=()=>clearTimeout(timer);return run;}
export function downloadFile(name,data,mime="text/plain;charset=utf-8"){
  const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:mime})),a=document.createElement("a");
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export function safeFilename(s){return String(s).replace(/[^a-zA-Z0-9_-]/g,"-").replace(/-+/g,"-").slice(0,60)||"export";}
export const today=()=>localDay(new Date());
// Calendar day in the learner's own time zone: 2026-05-14.
export function localDay(value){const d=value instanceof Date?value:new Date(value);return Number.isNaN(d.getTime())?"":`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
export const addDays=(value,days)=>{const d=/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(`${value}T12:00:00`):new Date(value);d.setDate(d.getDate()+days);return d;};
export const daysBetween=(from,to)=>Math.round((Date.parse(`${localDay(to)}T00:00:00Z`)-Date.parse(`${localDay(from)}T00:00:00Z`))/86400000);
export const uid=prefix=>`${prefix}-${globalThis.crypto?.randomUUID?.()||`${Date.now().toString(36)}-${Math.random().toString(16).slice(2,10)}`}`;
