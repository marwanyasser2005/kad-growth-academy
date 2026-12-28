// Optional messages outside the academy: email, and a Microsoft Teams channel for company news. Everything is off
// until the server has an address for them AND an administrator switches them on. The notice inside the academy
// stays the original. A message only says that there is one, and private details stay out of it.
import {bothNames} from "./language.mjs";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {now} from "../db.mjs";
const IMPORTANT=["assignment","workshop","mentoring","feedback"],WITH_DETAILS=["assignment","workshop","content"],MAX_ATTEMPTS=6;
const local=url=>["127.0.0.1","localhost","[::1]"].includes(url.hostname);
export function deliveryConfig(env=process.env){
  const mail=(env.KAD_MAIL||"").trim(),teams=(env.KAD_TEAMS_WEBHOOK||"").trim(),origin=(env.KAD_ORIGIN||"").replace(/\/+$/,"");
  if(!["","outbox","smtp"].includes(mail))throw new Error('KAD_MAIL must be "outbox" or "smtp"');
  if(mail==="smtp"&&(!env.KAD_SMTP_URL||!env.KAD_MAIL_FROM))throw new Error("Set KAD_SMTP_URL and KAD_MAIL_FROM to send email");
  if((mail||teams)&&!origin)throw new Error("Set KAD_ORIGIN, the public address of the academy, for links in messages");
  if(teams){let url;try{url=new URL(teams);}catch{throw new Error("KAD_TEAMS_WEBHOOK is not a valid address");}if(url.protocol!=="https:"&&!local(url))throw new Error("KAD_TEAMS_WEBHOOK must start with https://");}
  return {mail,smtp:env.KAD_SMTP_URL||"",from:env.KAD_MAIL_FROM||"",teams,origin};
}
// Channels. Each takes a finished message and fails loudly, so that the queue can try again.
function outbox(folder){
  return async message=>{mkdirSync(folder,{recursive:true,mode:0o700});writeFileSync(resolve(folder,`${now().replace(/[:.]/g,"-")}-${Math.random().toString(36).slice(2,8)}.json`),JSON.stringify(message,null,1),{mode:0o600});};
}
async function smtp(config){
  let nodemailer;try{({default:nodemailer}=await import("nodemailer"));}catch{throw new Error("The package nodemailer is not installed. Run: npm install --include=optional");}
  const transport=nodemailer.createTransport(config.smtp,{from:config.from});return message=>transport.sendMail(message);
}
async function postToTeams(config,data){
  const card={type:"AdaptiveCard",$schema:"http://adaptivecards.io/schemas/adaptive-card.json",version:"1.4",body:[{type:"TextBlock",text:data.ar,weight:"bolder",wrap:true,horizontalAlignment:"right"},{type:"TextBlock",text:data.en,wrap:true}],actions:[{type:"Action.OpenUrl",title:"KAD ELEVATE",url:`${config.origin}/#${data.link||"/"}`}]};
  const response=await fetch(config.teams,{method:"POST",signal:AbortSignal.timeout(15000),headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"message",attachments:[{contentType:"application/vnd.microsoft.card.adaptive",content:card}]})});if(!response.ok)throw new Error(`Teams answered ${response.status}`);
}
export function createDelivery({one,all,run,settings,dataDir,config=deliveryConfig({}),log=()=>{},delay=5*60000}){
  let send=null,busy=false;const mailOn=()=>Boolean(config.mail)&&settings.feature("mail"),teamsOn=()=>Boolean(config.teams)&&settings.feature("teams"),later=ms=>new Date(Date.now()+ms).toISOString();
  const queue=(channel,userId,notificationId,data,wait)=>run("INSERT INTO deliveries(channel,user_id,notification_id,data,next_at,created_at) VALUES(?,?,?,?,?,?)",channel,userId,notificationId,JSON.stringify(data),later(wait),now());
  const wants=(userId,kind)=>{const choice=one("SELECT mail FROM preferences WHERE user_id=?",userId)?.mail||"important";return choice==="all"||(choice==="important"&&IMPORTANT.includes(kind));};
  const mailer=async()=>send??=config.mail==="outbox"?outbox(resolve(dataDir,"outbox")):await smtp(config);
  function compose(user,{titleEn,titleAr,bodyEn="",bodyAr="",link="/",always=false}){
    const arabic=(one("SELECT language FROM preferences WHERE user_id=?",user.id)?.language||"ar")==="ar",title=arabic?titleAr:titleEn,body=arabic?bodyAr:bodyEn,url=`${config.origin}/#${link}`;
    const lines=arabic?[`مرحبًا ${bothNames(user).ar}،`,"",title,...(body?[body]:[]),"",`افتح الأكاديمية: ${url}`,"",`هذه رسالة آلية من KAD ELEVATE Academy.${always?"":" يمكنك إيقاف البريد من صفحة الإشعارات، تبويب الإعدادات."}`]:[`Hello ${bothNames(user).en},`,"",title,...(body?[body]:[]),"",`Open the academy: ${url}`,"",`This is an automatic message from KAD ELEVATE Academy.${always?"":" You can switch email off on the page Notifications, tab Settings."}`];
    // A line break in a name or title must never start a new header.
    return {from:config.from||"academy@localhost",to:user.email,subject:title.replace(/[\r\n]+/g," ").slice(0,200),text:lines.join("\n")};
  }
  async function deliver(row){
    const data=JSON.parse(row.data);if(row.channel==="teams")return teamsOn()?postToTeams(config,data):"off";
    const user=one("SELECT id,name,name_ar,name_en,email FROM users WHERE id=? AND active=1",row.user_id);if(!user||!mailOn())return "off";let content=data;
    if(row.notification_id){
      const n=one("SELECT * FROM notifications WHERE id=?",row.notification_id);if(!n||n.read_at)return "read";const details=WITH_DETAILS.includes(n.kind);
      content={titleEn:n.title_en,titleAr:n.title_ar,bodyEn:details?n.body_en:"",bodyAr:details?n.body_ar:"",link:n.link};
    }
    await (await mailer())(compose(user,content));
  }
  return {
    // Called for every notice. Somebody who reads it inside the academy within five minutes gets no email.
    notice(userId,kind,notificationId){if(mailOn()&&wants(userId,kind))queue("mail",userId,notificationId,{},delay);},
    announce(en,ar,link){if(teamsOn())queue("teams",null,null,{en,ar,link},0);},
    // Once a day: assignments that are due in two days or were due yesterday.
    remind(titleOf){
      if(!mailOn())return;const day=n=>later(n*86400000).slice(0,10);
      for(const a of all("SELECT a.id,a.user_id,a.unit_id,a.due_at FROM assignments a JOIN users u ON u.id=a.user_id WHERE u.active=1 AND a.status='assigned' AND a.released_at IS NOT NULL AND a.due_at IN (?,?)",day(2),day(-1))){
        const title=titleOf(a.unit_id),late=a.due_at<day(0);if(wants(a.user_id,"assignment"))queue("mail",a.user_id,null,{titleEn:late?"A due date has passed":"A due date is close",titleAr:late?"مر موعد محدد":"اقترب موعد محدد",bodyEn:`${title.en}: ${a.due_at}`,bodyAr:`${title.ar}: ${a.due_at}`,link:a.unit_id.includes(":")?"/learning?tab=assigned":`/lesson/${a.unit_id}`},0);
      }
    },
    async flush(){
      if(busy)return;busy=true;
      try{for(const row of all("SELECT * FROM deliveries WHERE status='waiting' AND next_at<=? ORDER BY id LIMIT 25",now())){
        try{const skipped=await deliver(row);run("UPDATE deliveries SET status='sent',attempts=attempts+1,sent_at=?,error=? WHERE id=?",now(),skipped||"",row.id);}
        catch(error){const attempts=row.attempts+1,reason=String(error.code||error.message||"error").slice(0,120);log(Object.assign(new Error(`Message ${row.id} was not delivered (${row.channel}): ${reason}`),{delivery:true}));run("UPDATE deliveries SET attempts=?,error=?,status=?,next_at=? WHERE id=?",attempts,reason,attempts>=MAX_ATTEMPTS?"failed":"waiting",later(60000*2**attempts),row.id);}
      }}finally{busy=false;}
    },
    ready:()=>mailOn(),
    // For links that must not be stored: goes out at once and never enters the queue.
    async direct(userId,content){const user=one("SELECT id,name,name_ar,name_en,email FROM users WHERE id=? AND active=1",userId);if(user&&mailOn())await (await mailer())(compose(user,content));},
    async test(userId){const user=one("SELECT id,name,name_ar,name_en,email FROM users WHERE id=?",userId);await (await mailer())(compose(user,{titleEn:"Test message",titleAr:"رسالة اختبار",bodyEn:"Email from the academy works.",bodyAr:"البريد من الأكاديمية يعمل.",link:"/admin/features"}));},
    tidy(){run("DELETE FROM deliveries WHERE status<>'waiting' AND created_at<?",later(-30*86400000));},
    status(){const count=s=>one("SELECT COUNT(*) n FROM deliveries WHERE status=?",s).n;return {mail:config.mail,teams:Boolean(config.teams),mailOn:mailOn(),teamsOn:teamsOn(),waiting:count("waiting"),failed:count("failed"),lastSent:one("SELECT MAX(sent_at) at FROM deliveries WHERE status='sent' AND error=''").at};}
  };
}
