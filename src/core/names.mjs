// A person has one name in two scripts. Pages, greetings and certificates show the one of their own language and
// fall back to the other, so nobody is ever without a name. The browser and the team server share these rules.
const ARABIC=/[\u0621-\u064A]/,LATIN=/[A-Za-z]/;
export const tidyName=value=>String(value??"").normalize("NFC").replace(/[\u0000-\u001F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,"").replace(/\s+/g," ").trim().slice(0,80);
// Accounts and records from before 5.1 hold one name. Its letters say to which language it belongs.
export function namesOf({name="",ar="",en=""}={}){
  const main=tidyName(name),valid=(v,l)=>!nameProblem(v,l)?tidyName(v):"";ar=valid(ar,"ar")||valid(main,"ar");en=valid(en,"en")||valid(main,"en");
  return {ar,en,main:main||en||ar};
}
export const nameFor=(names,language)=>names[language]||names[language==="ar"?"en":"ar"]||names.main||"";
export const missingNames=names=>names.main||names.ar||names.en?["ar","en"].filter(l=>!names[l]):["ar","en"];
// Returns "" when a name can be printed in this language, or the reason why not.
export function nameProblem(value,language){
  const name=tidyName(value);if(name.length<2)return "short";
  if(language==="ar")return LATIN.test(name)||!ARABIC.test(name)?"script":"";
  return ARABIC.test(name)||!LATIN.test(name)?"script":"";
}
// How somebody is greeted. Compound first names stay together: عبد الرحمن, نور الدين, Abd El Rahman, Nour El Din.
export function firstName(full){
  const w=tidyName(full).split(" ").filter(Boolean);if(w.length<2)return w[0]||"";
  const second=w[1].toLowerCase(),first=w[0].toLowerCase();
  if(/^(عبد|أبو|ابو|أم|ام)$/.test(w[0])||/^(الدين|الله|الإسلام|الاسلام|الحق|الرحمن)$/.test(w[1]))return w.slice(0,2).join(" ");
  if(/^(abd|abdel|abdul|abdal|abu|abo|umm|om)$/.test(first))return w.slice(0,/^(el|al|ul)$/.test(second)&&w[2]?3:2).join(" ");
  if(/^(el|al)$/.test(second)&&/^(din|deen|dine|islam|haq|hak)$/i.test(w[2]||""))return w.slice(0,3).join(" ");
  if(/^(eldin|eldeen|aldin|aldeen|el-din|el-deen|al-din|eddin|eddine)$/.test(second))return w.slice(0,2).join(" ");
  return w[0];
}
