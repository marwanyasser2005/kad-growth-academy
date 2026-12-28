// Reads a lesson aloud with the voices of the device or the browser. Nothing is recorded and no key is needed.
// Without a voice for the language, the same text runs as captions at reading speed.
import {device} from "../core/device.mjs";
const synth=globalThis.speechSynthesis;
let list=[],ticket=0,timer=null;
const read=()=>{try{list=synth?.getVoices()||[];}catch{list=[];}return list;};
// Browsers load their voices late. This waits for them once, and not for long.
export function voicesReady(){
  if(!synth||read().length)return Promise.resolve(list);
  return new Promise(done=>{const end=()=>{clearTimeout(limit);synth.removeEventListener?.("voiceschanged",end);done(read());},limit=setTimeout(end,1200);synth.addEventListener?.("voiceschanged",end);});
}
// The most natural voice first: Egyptian neural voices, then other neural ones, then what the device has.
const GOOD={ar:[/natural|neural|online|premium|enhanced|siri/i,/salma|shakir/i,/google|majed|maged|laila|hoda/i],en:[/natural|neural|online|premium|enhanced|siri/i,/sonia|jenny|aria|ryan|samantha|daniel|serena/i,/google/i]};
const rank=(v,language)=>GOOD[language].reduce((sum,test,i)=>sum+(test.test(v.name)?[40,12,8][i]:0),0)+(/-EG/i.test(v.lang)?20:/-(GB|US|SA)/i.test(v.lang)?6:0)+(v.default?1:0);
export function voicesFor(language,{local=false}={}){
  return read().filter(v=>v.lang?.toLowerCase().replace("_","-").startsWith(language)&&(!local||v.localService)).sort((a,b)=>rank(b,language)-rank(a,language));
}
export function voiceFor(language,options){const own=device().voices[language],all=voicesFor(language,options);return all.find(v=>v.voiceURI===own)||all[0]||null;}
// Seconds that a person needs for a text, used for captions and as a limit when a browser never reports the end.
export const seconds=(text,rate=1)=>Math.max(1.4,text.split(/\s+/).filter(Boolean).length/2.3/rate+.5);
export function sentences(text){
  const parts=String(text).match(/[^.!?؟؛\n]+[.!?؟؛\n»"”)]*\s*/g)||[String(text)],out=[];
  // Very short pieces, such as "1." or an abbreviation, stay with the sentence before or after them.
  for(const p of parts){const last=out.at(-1);if(last!==undefined&&(p.trim().length<12||last.trim().length<8))out[out.length-1]=last+p;else out.push(p);}
  return out.filter(p=>p.trim());
}
export function stopSpeaking(){ticket++;clearTimeout(timer);try{synth?.cancel();}catch{}}
// Speaks a list of texts one after the other. onPart(index) runs when each one starts, onEnd after the last one.
export function speak(parts,{language,local=false,onPart,onEnd,onBlocked}={}){
  stopSpeaking();const mine=ticket,voice=synth?voiceFor(language,{local}):null;let next=0;
  const step=()=>{
    if(mine!==ticket)return;if(next>=parts.length)return onEnd?.();
    const index=next++,text=parts[index].trim(),rate=device().rate,length=seconds(text,rate)*1000;onPart?.(index);
    if(!voice){timer=setTimeout(step,length);return;}
    const said=new SpeechSynthesisUtterance(text);said.voice=voice;said.lang=voice.lang;said.rate=rate;
    let over=false;const end=()=>{if(over||mine!==ticket)return;over=true;clearTimeout(timer);step();};
    said.onend=end;said.onerror=e=>{if(e.error==="not-allowed"){over=true;clearTimeout(timer);onBlocked?.();return;}if(!["interrupted","canceled"].includes(e.error))end();};
    timer=setTimeout(()=>{if(over||mine!==ticket)return;try{synth.cancel();}catch{}end();},length*2.5+5000);synth.speak(said);
  };
  step();return {voice};
}
globalThis.addEventListener?.("pagehide",stopSpeaking);
