import {createHash,randomBytes,randomInt,scrypt,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";

const scryptAsync=promisify(scrypt),MAX_MEMORY=64*1024*1024;
export const token=bytes=>randomBytes(bytes).toString("base64url");
export const sha256=value=>createHash("sha256").update(String(value)).digest("hex");
// Derived from the HttpOnly session token, so every tab of one session shares it and it never needs storage.
export const csrfFor=rawSession=>createHash("sha256").update(`kad-csrf:${rawSession}`).digest("base64url");
export function safeEqual(a,b){const left=Buffer.from(String(a)),right=Buffer.from(String(b));return left.length===right.length&&timingSafeEqual(left,right);}

export async function hashPassword(password){
 const salt=randomBytes(16),derived=await scryptAsync(password,salt,64,{N:32768,r:8,p:1,maxmem:MAX_MEMORY});
 return `scrypt$32768$8$1$${salt.toString("base64")}$${derived.toString("base64")}`;
}
export async function verifyPassword(password,stored){
 try{
  const [kind,n,r,p,salt,hash]=String(stored).split("$");if(kind!=="scrypt")return false;
  const expected=Buffer.from(hash,"base64");
  const actual=await scryptAsync(password,Buffer.from(salt,"base64"),expected.length,{N:Number(n),r:Number(r),p:Number(p),maxmem:MAX_MEMORY});
  return timingSafeEqual(actual,expected);
 }catch{return false;}
}
export function validPassword(value){return typeof value==="string"&&value.length>=12&&value.length<=128&&/\p{L}/u.test(value)&&/\d/.test(value)&&/[^\p{L}\d]/u.test(value);}
// Easy to read aloud: no 0/O or 1/l/I.
export function temporaryPassword(){
 const alphabet="abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
 const block=()=>Array.from({length:4},()=>alphabet[randomInt(alphabet.length)]).join("");
 return `Kad-${block()}-${block()}-${block()}-${randomInt(10)}`;
}
function decodeCookie(value){try{return decodeURIComponent(value);}catch{return value;}}
export function parseCookies(header=""){
 return Object.fromEntries(String(header).split(";").map(part=>part.trim()).filter(Boolean).map(part=>{const i=part.indexOf("=");return [decodeCookie(i<0?part:part.slice(0,i)),decodeCookie(i<0?"":part.slice(i+1))];}));
}
export function safeText(value,max=4000){return typeof value==="string"?value.trim().slice(0,max):"";}
export function validEmail(value){return typeof value==="string"&&value.length<=254&&/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(value);}

// Counts events in a fixed window. Login failures are counted; successful sign-ins are not.
export function createLimiter(){
 const buckets=new Map();
 const read=key=>{const bucket=buckets.get(key);if(bucket&&bucket.reset<=Date.now()){buckets.delete(key);return null;}return bucket||null;};
 return {
  blocked:(key,limit)=>(read(key)?.count||0)>=limit,
  hit(key,windowMs){const bucket=read(key);if(bucket)bucket.count++;else buckets.set(key,{count:1,reset:Date.now()+windowMs});},
  clear:key=>{buckets.delete(key);},
  prune(){for(const key of buckets.keys())read(key);}
 };
}
