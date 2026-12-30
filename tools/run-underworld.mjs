// Matched skiff crossings from the opening port. Only the stated history is staged.
import { newDerelictGame } from './helpers.mjs';
import GameSession from '../src/engine/GameSession.js';
import { desk, load, crate } from '../src/engine/Underworld.js';
const trials=Number(process.argv[2]??60);
const to='blackline-expanse';
function trip(seed,trust,heat,pay){
  let g=newDerelictGame({tiered:true,seed});
  if(trust)g.market.underworld=load({trust:{splice:trust}},g.day);
  if(heat)g.heat=heat;
  const start=g.company.cash;
  if(!g.ringAction('buy','sensor-suite').ok)throw Error('No stock');
  if(pay&&!g.ringAction('tip',to).ok)throw Error('Missing inspector');
  const reported=pay&&!g.market.underworld.tip;
  const leg=desk(g).routes.find(r=>r.to===to);
  const paid=start-g.company.cash;
  const fines=g.stats.fines??0;
  g=GameSession.fromSave(g.toSave());
  if(!g.travel(to).ok)throw Error('Blocked');
  for(let i=0;i<40;i++){
    if(g.pendingEvent)g.chooseEventOption(g.getEventOptions().findIndex(o=>!o.disabledReason));
    else if(g.pendingCombat)g.combatRound('run');
    else if(g.pendingFleetCall)g.chooseFleetCallOption(g.pendingFleetCall.recommended);
    else if(g.ship.travelPlan)g.advanceDay();
    else break;
  }
  const arrived=g.ship.location===to&&!g.ship.travelPlan;
  let sale=0;
  if(arrived&&crate(g)){
    const before=g.company.cash;
    if(g.ringAction('fence','sensor-suite').ok)sale=g.company.cash-before;
  }
  const margin=sale-paid-((g.stats.fines??0)-fines);
  return {arrived,sold:sale>0,reported,risk:leg.risk,margin,net:margin-leg.running,cash:g.company.cash-start};
}
for(const [trust,heat,pay] of [[0,0,false],[4,0,false],[4,0,true],[4,55,false],[4,55,true]]){
  const rows=Array.from({length:trials},(_,n)=>trip(50100+n,trust,heat,pay));
  const sum=k=>rows.reduce((tot,r)=>tot+r[k],0);
  const mean=k=>Math.round(sum(k)/trials);
  console.log(JSON.stringify({trials,trust,heat,pay,arrived:sum('arrived'),sold:sum('sold'),reported:sum('reported'),risk:mean('risk'),
    margin:mean('margin'),afterTravel:mean('net'),cashChange:mean('cash')}));
}
