// Errors with a text in both languages, request bodies and small input checks.
export class ApiError extends Error{constructor(status,code,en,ar=en,details=null){super(en);this.status=status;this.code=code;this.ar=ar;this.details=details;}}
export const reject=(status,code,en,ar,details)=>{throw new ApiError(status,code,en,ar,details);};
export const notFound=()=>reject(404,"NOT_FOUND","This item is not available","هذا العنصر غير متاح");
export const isObject=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
export async function readBody(req,limit=262144){
  const length=Number(req.headers["content-length"]||0);if(length>limit)reject(413,"TOO_LARGE","The request is too large","الطلب أكبر من المسموح");
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>limit)reject(413,"TOO_LARGE","The request is too large","الطلب أكبر من المسموح");chunks.push(chunk);}
  if(!chunks.length)return {};
  if(!/^application\/json\b/i.test(String(req.headers["content-type"]||"")))reject(415,"CONTENT_TYPE","Send JSON","أرسل البيانات بصيغة JSON");
  let data;try{data=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{reject(400,"INVALID_JSON","The request is not valid JSON","الطلب ليس JSON صالحًا");}
  if(!isObject(data))reject(400,"INVALID_JSON","A JSON object is required","مطلوب كائن JSON");
  return data;
}
// Text without control characters, trimmed and limited.
export const clean=(value,max=4000)=>typeof value==="string"?value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").replace(/\r\n?/g,"\n").trim().slice(0,max):"";
export function text(value,{min=0,max=4000,en="This text",ar="هذا النص"}={}){
  const out=clean(value,max);
  if(out.length<min)reject(400,"INVALID_TEXT",`${en}: write at least ${min} characters`,`${ar}: اكتب ${min} ${min>10?"حرفًا":"أحرف"} على الأقل`);
  return out;
}
export function oneOf(value,allowed,{en="Choose a valid value",ar="اختر قيمة صحيحة"}={}){if(!allowed.includes(value))reject(400,"INVALID_CHOICE",en,ar);return value;}
export function dateOnly(value,{required=false}={}){
  if(value===undefined||value===null||value===""){if(required)reject(400,"INVALID_DATE","Choose a date","اختر تاريخًا");return "";}
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(Date.parse(value))||new Date(`${value}T00:00:00Z`).toISOString().slice(0,10)!==value)reject(400,"INVALID_DATE","Use a real date","استخدم تاريخًا صحيحًا");
  return value;
}
export function moment(value){const time=typeof value==="string"&&value.length<=40?Date.parse(value):NaN;if(Number.isNaN(time))reject(400,"INVALID_DATE","Choose a date and time","اختر التاريخ والوقت");return new Date(time).toISOString();}
export const httpsLink=value=>{const link=clean(value,500);if(!link)return "";let url;try{url=new URL(link);}catch{url=null;}if(url?.protocol!=="https:")reject(400,"INVALID_LINK","Links must start with https://","يجب أن تبدأ الروابط بـ https://");return url.href;};
export const integer=(value,min,max,fallback=min)=>{const n=Math.round(Number(value));return Number.isFinite(n)?Math.min(max,Math.max(min,n)):fallback;};
export const strings=(value,max=100,length=200)=>[...new Set((Array.isArray(value)?value:[]).filter(x=>typeof x==="string").map(x=>clean(x,length)).filter(Boolean))].slice(0,max);
export const pair=(value,max=4000)=>({en:clean(value?.en,max),ar:clean(value?.ar,max)});
export const parse=(json,fallback)=>{try{return JSON.parse(json);}catch{return fallback;}};
// Runs work that should stop when the person closes the page or presses Stop. The connection stays open between requests,
// so the listener goes as soon as the work is over.
export async function whileOpen(req,work){const gone=new AbortController(),end=()=>gone.abort();req.socket.once("close",end);try{return await work(gone.signal);}finally{req.socket.off("close",end);}}
