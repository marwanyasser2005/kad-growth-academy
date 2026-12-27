// Tiny validators for stored and imported records. Each one returns true only for data it fully understands.
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
export const str=(max=200)=>v=>typeof v==="string"&&v.length<=max;
export const id=str(140);
export const bool=v=>typeof v==="boolean";
export const num=(min,max)=>v=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
export const int=(min,max)=>v=>Number.isInteger(v)&&v>=min&&v<=max;
export const one=(...values)=>v=>values.includes(v);
export const maybe=check=>v=>v===undefined||v===null||check(v);
export const list=(check,max=500)=>v=>Array.isArray(v)&&v.length<=max&&v.every(check);
export const map=(check,max=2000)=>v=>plain(v)&&Object.keys(v).length<=max&&Object.entries(v).every(([k,x])=>k.length<=140&&check(x));
// Known fields are checked. "loose" keeps fields from older releases that are no longer read.
export const object=(fields,{loose=false}={})=>v=>plain(v)&&(loose||Object.keys(v).every(k=>Object.hasOwn(fields,k)))&&Object.entries(fields).every(([k,check])=>v[k]===undefined||check(v[k]));
export const anything=v=>v===undefined||JSON.stringify(v).length<200000;
export const isObject=plain;
