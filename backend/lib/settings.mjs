// Company configuration. Administrators and HR edit it in the browser; no code change is needed.
import {clean,httpsLink,integer,isObject,oneOf,pair,parse,reject,strings} from "./http.mjs";
import {now} from "../db.mjs";
const FEATURES={mentoring:true,workshops:true,ideas:true,directory:true,documents:true,ai:false};
const DEFAULTS={company:{profile:{},onboarding:{},privacy:{},policies:[]},features:FEATURES,skillTargets:{},departments:{changes:{},added:[]},ai:{dailyLimit:40,notice:{en:"",ar:""}}};
export function createSettings({one,run,audit},library){
  const base=library.base,departments=new Set(base.departments.map(d=>d.id)),stages=new Set(base.stages.map(s=>s.id)),skills=new Set(base.skills.map(s=>s.id)),cache=new Map();
  const read=key=>{if(!cache.has(key))cache.set(key,{...DEFAULTS[key],...parse(one("SELECT value FROM settings WHERE key=?",key)?.value,{})});return cache.get(key);};
  const clean_={
    company(v){
      const profile={},onboarding={},privacy={};
      for(const k of ["name","about","vision"])profile[k]=pair(v.profile?.[k],1500);
      for(const k of ["welcome","contacts","hours","systems"])onboarding[k]=pair(v.onboarding?.[k],3000);
      for(const k of ["contact","text"])privacy[k]=pair(v.privacy?.[k],6000);
      return {profile,onboarding,privacy,policies:(Array.isArray(v.policies)?v.policies:[]).slice(0,30).map(p=>({title:pair(p?.title,200),url:httpsLink(p?.url)})).filter(p=>p.title.en||p.title.ar)};
    },
    features:v=>Object.fromEntries(Object.keys(FEATURES).map(k=>[k,typeof v[k]==="boolean"?v[k]:read("features")[k]])),
    skillTargets:v=>Object.fromEntries(Object.entries(v).filter(([k,n])=>stages.has(k)&&isObject(n)).map(([k,n])=>[k,Object.fromEntries(Object.entries(n).filter(([s,l])=>skills.has(s)&&Number.isInteger(l)&&l>=0&&l<=5))])),
    departments(v){
      const path=c=>Object.fromEntries([["skills",8,id=>skills.has(id)],["technical",12,id=>library.has(id)],["digital",8,id=>library.has(id)],["ai",8,id=>library.has(id)]].filter(([k])=>Array.isArray(c[k])).map(([k,max,known])=>[k,strings(c[k],max).filter(known)])),changes={};for(const [k,c] of Object.entries(isObject(v.changes)?v.changes:{}))if(departments.has(k)&&isObject(c))changes[k]={...(clean(c.title?.en)&&clean(c.title?.ar)?{title:pair(c.title,80)}:{}),hidden:c.hidden===true,confirmed:c.confirmed===true,...path(c)};
      const added=(Array.isArray(v.added)?v.added:[]).slice(0,40).map(d=>{
        const key=clean(d?.id,40);if(!/^[a-z][a-z0-9-]{1,38}$/.test(key)||departments.has(key))reject(400,"INVALID_DEPARTMENT","Use a new short name with small letters for the department","استخدم رمزًا جديدًا قصيرًا بحروف إنجليزية صغيرة للقسم");
        const title=pair(d.title,80);if(!title.en||!title.ar)reject(400,"INVALID_DEPARTMENT","A department needs a name in both languages","يحتاج القسم إلى اسم باللغتين");
        return {id:key,title,focus:pair(d.focus,300),skills:[],technical:[],digital:[],ai:[],...path(isObject(d)?d:{})};
      });
      if(new Set(added.map(d=>d.id)).size!==added.length)reject(400,"INVALID_DEPARTMENT","Two departments use the same short name","قسمان يستخدمان الرمز نفسه");
      return {changes,added};
    },
    ai:v=>({dailyLimit:integer(v.dailyLimit,1,1000,40),notice:pair(v.notice,600)})
  };
  return {
    read,keys:Object.keys(DEFAULTS),feature:name=>Boolean(read("features")[name]),
    write(key,value,actorId){oneOf(key,Object.keys(DEFAULTS));if(!isObject(value))reject(400,"INVALID_SETTING","Send an object","أرسل كائنًا");const next=clean_[key](value);run("INSERT INTO settings(key,value,updated_by,updated_at) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=excluded.updated_by,updated_at=excluded.updated_at",key,JSON.stringify(next),actorId,now());cache.delete(key);audit(actorId,"setting_changed","setting",key);return read(key);},
    departmentIds:()=>new Set([...departments,...read("departments").added.map(d=>d.id)]),stageIds:stages,skillIds:skills,
    targetsFor:stage=>read("skillTargets")[stage]||null
  };
}
