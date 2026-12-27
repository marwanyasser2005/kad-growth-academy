// Right and wrong answers for every type of question, taken from the answer keys.
export function answerFor(question,key,right=true){
  if(question.type==="single")return right?key.answer:question.options.find(o=>o.id!==key.answer).id;
  if(question.type==="multi")return right?[...key.answer].reverse():[question.options.find(o=>!key.answer.includes(o.id)).id];
  if(question.type==="order")return right?key.answer:[...key.answer].reverse();
  const rights=question.left.map(l=>key.answer[l.id]);
  return Object.fromEntries(question.left.map((l,i)=>[l.id,right?key.answer[l.id]:rights[(i+1)%rights.length]]));
}
// The first "right" questions are answered correctly, the others wrongly.
export const answerAll=(questions,keys,right=questions.length)=>Object.fromEntries(questions.map((q,i)=>[q.id,answerFor(q,keys[q.id],i<right)]));
