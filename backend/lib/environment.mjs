// Three kinds of installation. "production" refuses to start with settings that would expose people or lose their data.
import {appendFileSync,mkdirSync,readdirSync,rmSync} from "node:fs";
import {isAbsolute,relative,resolve} from "node:path";
const NAMES=["development","staging","production"],LOCAL=["127.0.0.1","localhost","::1"],project=resolve(import.meta.dirname,"../..");
export function checkEnvironment(env=process.env){
  const name=(env.KAD_ENVIRONMENT||"").trim(),problems=[],warnings=[],host=env.KAD_TEAM_HOST||"127.0.0.1",https=/^https:\/\//.test(env.KAD_ORIGIN||""),secure=env.KAD_COOKIE_SECURE==="true",folder=env.KAD_DATA_DIR||"";
  if(name&&!NAMES.includes(name))problems.push('KAD_ENVIRONMENT must be "development", "staging" or "production"');
  if(name==="development"&&!LOCAL.includes(host))problems.push("A development installation answers on this computer only. Remove KAD_TEAM_HOST, or use staging or production behind HTTPS");
  if(["staging","production"].includes(name)){
    if(!https)problems.push("Set KAD_ORIGIN to the address with https://");if(!secure)problems.push("Set KAD_COOKIE_SECURE=true");
    const inside=folder?relative(project,resolve(folder)):"";if(!isAbsolute(folder))problems.push("Set KAD_DATA_DIR to a full path");else if(inside===""||(!inside.startsWith("..")&&!isAbsolute(inside)))problems.push("Keep KAD_DATA_DIR outside the program folder, so that an update never touches the data");
  }
  if(name==="staging"&&env.KAD_MAIL==="smtp")problems.push("Staging must not send real email. Use KAD_MAIL=outbox");
  if(name==="production"&&env.KAD_OIDC_ALLOW_HTTP==="true")problems.push("Remove KAD_OIDC_ALLOW_HTTP");
  if(!name&&!LOCAL.includes(host)&&!secure)warnings.push("The service accepts outside connections without secure cookies. Put it behind HTTPS and set KAD_COOKIE_SECURE=true.");
  if(name==="production"&&LOCAL.includes(host)&&env.KAD_TRUST_PROXY!=="true")warnings.push("Behind a proxy on this computer set KAD_TRUST_PROXY=true. Otherwise all people share one address for the sign-in limits.");
  return {name,problems,warnings};
}
// One file a day, for computers without a log service. Old files go by themselves.
export function fileLog(folder,days=30,clock=()=>new Date()){
  const dir=resolve(folder);mkdirSync(dir,{recursive:true,mode:0o700});let last="";
  return line=>{const day=clock().toISOString().slice(0,10);if(day!==last){last=day;const oldest=new Date(clock().getTime()-days*86400000).toISOString().slice(0,10);for(const f of readdirSync(dir)){const m=/^kad-elevate-(\d{4}-\d{2}-\d{2})\.log$/.exec(f);if(m&&m[1]<oldest)rmSync(resolve(dir,f));}}appendFileSync(resolve(dir,`kad-elevate-${day}.log`),`${line}\n`,{mode:0o600});};
}
