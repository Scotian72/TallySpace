// Gate desks and customs quotes. No imports from the session or UI.
import {governments,authority,agreements,disputes,states} from '../data/sovereigns.js';
import {GATES} from '../data/regions.js';
import {systemById as ports} from '../data/systems.js';
export const jurisdiction=port=>authority[ports[port]?.region]??null;
export const peer=(t,id)=>t.a===id?t.b:t.a;
export const bilateral=(a,b)=>agreements.find(t=>t.a===a&&t.b===b||t.a===b&&t.b===a);
export const byTreaty=Object.fromEntries(agreements.map(t=>[t.id,t]));
export const crossings=new Map();
for(const gate of GATES){
  if(gate.survey||gate.wild)continue;
  const treaty=bilateral(jurisdiction(gate.a),jurisdiction(gate.b));
  if(treaty)for(const [a,b] of [[gate.a,gate.b],[gate.b,gate.a]])crossings.set(a+'|'+b,treaty);
}
export const links=Object.fromEntries(governments.map(g=>[g.id,agreements.filter(t=>[t.a,t.b].includes(g.id))]));
export const routes=Object.fromEntries(agreements.map(t=>[t.id,GATES.filter(g=>crossings.get(g.a+'|'+g.b)===t)]));
export function relation(a,b){
  if(a===b||!states[a]||!states[b])return null;
  const treaty=bilateral(a,b);
  const issue=disputes.find(([x,y])=>a===x&&b===y||b===x&&a===y)?.[2];
  return {treaty,issue,need:states[a].need===states[b].output?states[a].need:null};
}
export const guardPlan={cost:240,days:84,cut:15};
export function relief(s,from,to){
  const t=crossings.get(from+'|'+to);
  const deal=s.atlas?.deals[t?.id];
  return deal&&deal.until>s.day&&deal.hold<=s.day?t.cut+(deal.cover>s.day?guardPlan.cut:0):0;
}
