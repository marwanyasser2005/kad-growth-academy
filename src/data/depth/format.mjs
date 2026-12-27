// Compact bilingual authoring helpers. Every pair is [English, Arabic].
export const pair=([en,ar])=>({en,ar});
// q: prompt, correct answer, three distractors, explanation. Each argument is a pair.
export const q=(prompt,correct,w1,w2,w3,why)=>({prompt,correct,wrong:[w1,w2,w3],why});

// Stable text hash: gives every question its own fixed option order, so the correct answer is not
// tied to one position or one option ID.
export function stableHash(text){
  let hash=0x811c9dc5;
  for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,0x01000193);}
  hash^=hash>>>15;hash=Math.imul(hash,0x2c1b3c6d);hash^=hash>>>12;
  return hash>>>0;
}
export function buildQuestion(id,item){
  const texts=[item.correct,...item.wrong];
  const order=[0,1,2,3].sort((x,y)=>stableHash(`${id}:${x}:${texts[x][0]}`)-stableHash(`${id}:${y}:${texts[y][0]}`));
  return {id,prompt:pair(item.prompt),options:order.map((source,position)=>({id:`o${position}`,text:pair(texts[source])})),correctId:`o${order.indexOf(0)}`,explanation:pair(item.why),type:"scenario"};
}
