// Choices that belong to this device and not to the learning record: sound, reading speed and voices.
// They have their own small entry, so a record can move to another release or device without them.
const KEY="kad-growth.device",START={sound:true,rate:1,voices:{}};
let own=null;
function read(){
  if(own)return own;
  try{const saved=JSON.parse(localStorage.getItem(KEY)||"{}");own={sound:saved.sound!==false,rate:[.8,1,1.2,1.5].includes(saved.rate)?saved.rate:1,voices:saved.voices&&typeof saved.voices==="object"?saved.voices:{}};}catch{own={...START};}
  return own;
}
export const device=()=>read();
export function setDevice(change){own={...read(),...change};try{localStorage.setItem(KEY,JSON.stringify(own));}catch{}return own;}
export const soundOn=()=>read().sound;
