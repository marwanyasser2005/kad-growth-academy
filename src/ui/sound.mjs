// Short sounds for a right answer, a finished lesson or a new certificate. They are made in the browser, so there
// is no file to load, they follow something that the person did, and one button switches them off.
import {soundOn} from "../core/device.mjs";
let audio=null,master=null;
function start(){
  if(audio)return audio;const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return null;
  audio=new Audio();master=audio.createGain();master.gain.value=.17;const soft=audio.createBiquadFilter();soft.type="lowpass";soft.frequency.value=5200;master.connect(soft);soft.connect(audio.destination);return audio;
}
function note(freq,at,length,{type="triangle",level=1,glide=0}={}){
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+at;
  o.type=type;o.frequency.setValueAtTime(freq,t);if(glide)o.frequency.exponentialRampToValueAtTime(glide,t+length);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+length);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+length+.03);
}
const PLAY={
  step:()=>note(620,0,.07,{type:"sine",level:.35}),
  flip:()=>note(420,0,.09,{type:"sine",level:.4,glide:640}),
  right:()=>{note(659,0,.16);note(988,.09,.26);},
  wrong:()=>{note(233,0,.2,{type:"sine",level:.9});note(196,.11,.26,{type:"sine",level:.8});},
  build:()=>{note(120,0,.16,{type:"sine",level:1.2,glide:62});note(520,.03,.1,{level:.35});},
  done:()=>[523,659,784,1047].forEach((f,i)=>note(f,i*.09,i===3?.55:.24)),
  award:()=>{[[392,523,659],[440,587,698],[523,659,784,1047]].forEach((chord,i)=>chord.forEach(f=>note(f,i*.24,i===2?1.3:.3,{level:.6})));[1568,2093,2637].forEach((f,i)=>note(f,.62+i*.08,.5,{type:"sine",level:.22}));}
};
export function play(name){
  if(!soundOn()||!PLAY[name])return;
  try{if(!start())return;if(audio.state==="suspended")audio.resume().then(()=>PLAY[name](),()=>{});else PLAY[name]();}catch{}
}
