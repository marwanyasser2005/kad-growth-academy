// Branching practice: simulations, case studies and rehearsals share one engine. A path is the list of chosen options.
export function follow(sim,path=[]){
  const turns=[];let at=sim.first,points=0;
  for(const index of path){const step=sim.steps[at],choice=step?.choices?.[index];if(!choice)break;points+=choice.points;turns.push({step,choice,id:at});at=choice.next;}
  return {turns,at,step:sim.steps[at],points,done:Boolean(sim.steps[at]?.end)};
}
// The best score that was still possible on this path: a case with two endings is judged by the way that was taken.
export function bestOn(sim,turns){return turns.reduce((sum,t)=>sum+Math.max(...t.step.choices.map(c=>c.points)),0);}
export const PASS=.75;
