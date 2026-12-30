// The user id comes only from an authenticated Team session. No names in the cloud.
import {pathway,branches} from '../../src/core/positions.mjs';
import {allowedGrades} from '../../src/core/intake.mjs';
import {reject} from './http.mjs';
export function staffDirectory({db,one,all,run,audit,library},mode=process.env.KAD_STAFF||'off',fetcher=fetch){
 if(!['local','cloud','off'].includes(mode)) throw Error('Unknown KAD_STAFF mode');
 const enabled=mode!=='off',cloud=mode==='cloud';
 const url=process.env.KAD_SUPABASE_URL,key=process.env.KAD_SUPABASE_SECRET;
 if(cloud&&(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!key))throw Error('Missing server-side Supabase configuration');
 if(enabled)db.exec('CREATE TABLE IF NOT EXISTS staff_course_scope(employee_ref TEXT PRIMARY KEY REFERENCES users(id),courses TEXT NOT NULL)');
 if(enabled&&!cloud)db.exec('CREATE TABLE IF NOT EXISTS staff_path(employee_ref TEXT PRIMARY KEY REFERENCES users(id),position_id TEXT NOT NULL, grade TEXT NOT NULL,branch TEXT NOT NULL)');
 async function remote(path,body){
  let response;
  try{response=await fetcher(url+'/rest/v1/'+path,{method:body?'POST':'GET',signal:AbortSignal.timeout(7000),redirect:'error',headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{}),'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:body?JSON.stringify(body):undefined});}catch{}
  if(!response?.ok)reject(503,'STAFF_CLOUD','Directory unavailable. Contact IT.','تعذر الاتصال بدليل الوظائف. راجع الدعم.');
  return body?null:response.json();
 }
 const read=async id=>!enabled?null:cloud?(await remote('kad_staff?employee_ref=eq.'+encodeURIComponent(id)))[0]:one('SELECT * FROM staff_path WHERE employee_ref=?',id);
 const scope=id=>{const r=one('SELECT courses FROM staff_course_scope WHERE employee_ref=?',id);return r?JSON.parse(r.courses):null;};
 const known=new Set(library.catalog.academies.map(a=>a.id)),mandatory=['soft','security'];
 const effective=(p,custom)=>p?(custom===null?p.courses:[...new Set([...mandatory,...custom])].filter(id=>known.has(id))):[];
 async function info(session){
  if(!enabled||!session)return null;
  const r=await read(session.userId),p=pathway(r?.position_id,r?.grade);
  const custom=scope(session.userId);return {mode,job:p?.job||'',lead:p?.lead||'',grade:p?.grade||'',branch:r?.branch||'',courses:effective(p,custom),custom};
 }
 const permitted=(profile,lesson)=>!enabled||profile?.courses.includes(library.catalog.lessons.find(l=>l.id===lesson)?.academy);
 const guard=(s,ids)=>{if(enabled&&ids.some(id=>!permitted(s.pathway,id)))reject(403,'OUT_OF_PATH','Ask HR to review your training path.','اطلب مراجعة مسارك الوظيفي من الموارد البشرية.');};
 const routes=[
 ['GET','/api/staff-paths',async()=>{
 const people=all('SELECT id,shown_name(name,name_ar,name_en) name,department,stage FROM users WHERE active=1 ORDER BY name');
 const rows=cloud?await remote('kad_staff?select=*'):all('SELECT * FROM staff_path');
 return {body:{people:people.map(p=>({...p,path:rows.find(r=>r.employee_ref===p.id)||null,custom:scope(p.id)}))}};
 },['people','admin']],
 ['PUT','/api/staff-paths/:id',async({session,params,data})=>{
 const p=pathway(data.job,data.grade);
 if(!p||!allowedGrades('employee',data.job).includes(data.grade)||!branches.includes(data.branch)||!one('SELECT id FROM users WHERE active=1 AND id=?',params.id))reject(400,'BAD_PATH','Invalid employee, position or branch','تحقق من الموظف والوظيفة والفرع');
 const custom=data.custom;
 if(custom!==undefined&&custom!==null&&(!Array.isArray(custom)||custom.length>known.size||custom.some(id=>typeof id!=='string'||!known.has(id))))reject(400,'BAD_SCOPE','Choose valid courses','اختر دورات صالحة');
 if(cloud)await remote('kad_staff',{employee_ref:params.id,position_id:p.job,grade:p.grade,branch:data.branch,changed_at:new Date().toISOString()});
 else run('INSERT INTO staff_path VALUES(?,?,?,?) ON CONFLICT(employee_ref) DO UPDATE SET position_id=excluded.position_id,grade=excluded.grade,branch=excluded.branch',params.id,p.job,p.grade,data.branch);
 if(custom===null)run('DELETE FROM staff_course_scope WHERE employee_ref=?',params.id);else if(custom!==undefined)run('INSERT INTO staff_course_scope VALUES(?,?) ON CONFLICT(employee_ref) DO UPDATE SET courses=excluded.courses',params.id,JSON.stringify([...new Set(custom)]));
 audit(session.userId,'staff.path','user',params.id,{position:p.job,grade:p.grade,custom:custom!==undefined?custom:'unchanged'});
 return {body:{ok:true}};
 },['people','admin']],
 ['POST','/api/staff-sync',async({session})=>{
 if(!cloud)reject(400,'LOCAL_ONLY','Cloud mode required','يتطلب وضع السحابة');
 const items=all('SELECT user_id employee_ref, unit_id lesson_id, completed_at FROM unit_progress WHERE completed_at IS NOT NULL AND completed_at<>?','');
 const members=new Set((await remote('kad_staff?select=employee_ref')).map(p=>p.employee_ref));
 const rows=items.filter(r=>members.has(r.employee_ref));
 for(let i=0;i<rows.length;i+=250)await remote('kad_learning',rows.slice(i,i+250));
 audit(session.userId,'staff.sync','staff',null,{count:rows.length});return {body:{count:rows.length}};
 },['people','admin']]];
 return {enabled,info,guard,routes:enabled?routes:[]};
}
