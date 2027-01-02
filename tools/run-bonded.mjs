// Matched one-leg tests. Use a staged corvette or an unmodified day-one skiff.
import { newTestGame, newDerelictGame } from './helpers.mjs';
import { aboard, brokerView } from '../src/engine/BondedTrade.js';
import GameSession from '../src/engine/GameSession.js';
const trials=Number(process.argv[2]??20);
const opening=process.argv.includes('--opening');
const routes=opening?[
 ['clinic','hollow-drift','blackline-expanse','medicine','declare'],
 ['unfiled','hollow-drift','blackline-expanse','medicine','buy'],
 ['premium','hollow-drift','blackline-expanse','arms','buy'],
 ['patrol','hollow-drift','kejik-gate','arms','buy'],
 ['rebuilds','hollow-drift','kejik-gate','salvage','declare']
]:[
 ['clinic','new-canaan','arclight-yard','medicine','declare'],
 ['unfiled','new-canaan','arclight-yard','medicine','buy'],
 ['premium','blackline-expanse','hollow-drift','arms','buy'],
 ['patrol','blackline-expanse','kejik-gate','arms','buy'],
 ['wanted','blackline-expanse','hollow-drift','arms','buy',55]
];
function fly(g,to,contract=null){
  const launch=contract?g.acceptContract(contract):g.travel(to);
  if(!launch.ok)return false;
  for(let n=0;n<40;n++){
    if(g.status==='lost')return false;
    if(g.pendingEvent)g.chooseEventOption(g.getEventOptions().findIndex(o=>!o.disabledReason));
    else if(g.pendingCombat)g.combatRound('run');
    else if(g.pendingFleetCall)g.chooseFleetCallOption(g.pendingFleetCall.recommended);
    else if(g.ship.travelPlan)g.advanceDay();
    else return g.ship.location===to;
  }
  return false;
}
export function trial(seed,[policy,from,to,good,kind,heat=0]){
  let g=opening?newDerelictGame({seed,tiered:true}):newTestGame({seed});
  if(!opening){g.ship.location=from;g.heat=heat;g.company.cash=30000;}
  if(g.ship.location!==from)throw Error('Unexpected origin');
  const prior=g.company.cash;
  const q=brokerView(g,good).routes.find(r=>r.id===to);
  const eta=q.days, risk=kind==='declare'?0:q.chance;
  if(!g.brokerAction(kind,good).ok)throw Error('Cannot load '+policy);
  g=GameSession.fromSave(g.toSave());
  const loaded=aboard(g);
  if(!loaded)throw Error('Missing load');
  const buy=loaded.cost, before=g.stats.fines??0;
  const arrived=fly(g,to);
  const lost=!aboard(g);
  const sale=arrived&&!lost?g.brokerAction('sell',good):null;
  const paid=sale?.ok;
  const fine=(g.stats.fines??0)-before;
  const receipts=paid?g.stats.trade.sold:0;
  const margin=receipts-buy-fine;
  return {policy,seed,risk,eta,arrived,lost,paid:!!paid,receipt:receipts,buy,fine,trip:q.running,
    margin,afterTravel:margin-q.running,cashChange:g.company.cash-prior};
}
// Try six loaded legs on the same low-security corridor. Wait out the source
// cooldown, pay for fuel and keep every inspection, delay and loss in the save.
function shuttle(seed,good,action){
  const g=newDerelictGame({seed,tiered:true});
  const start=g.company.cash;
  let legs=0,paid=0,stop='complete',firstRisk=0,lastRisk=0;
  for(let n=0;n<6;n++){
    const here=g.ship.location;
    const to=n%2?'hollow-drift':'blackline-expanse';
    const ready=(g.market.broker?.sent[here]??-7)+7;
    for(let wait=0;g.day<ready&&wait<7;wait++){
      if(!g.canAdvance())break;
      g.advanceDay();
    }
    if(g.day<ready||g.guard()){stop='interrupted';break;}
    const order=g.brokerAction(action,good);
    if(!order.ok){stop=order.message;break;}
    const r=brokerView(g,good).routes.find(x=>x.id===to);
    if(n===0)firstRisk=r.chance;
    lastRisk=r.chance;
    if(!fly(g,to)){stop='voyage failed';break;}
    legs++;
    if(aboard(g)){
      if(!g.brokerAction('sell',good).ok){stop='unsold';break;}
      paid++;
    }
    g.refuel();
    if(g.ship.fuel<g.getFuelCapacity()){stop='fuel short';break;}
  }
  return {legs,paid,stop,firstRisk,lastRisk,cash:g.company.cash-start,heat:g.heat};
}
function compare(seed){
  const save=newDerelictGame({seed,tiered:true}).toSave();
  const loaded=GameSession.fromSave(save),bare=GameSession.fromSave(save);
  if(!loaded.brokerAction('declare','medicine').ok)return null;
  const offers=brokerView(loaded,'medicine').routes;
  const allowed=loaded.contractBoard.contracts.filter(c=>!loaded.getContractBlocker(c)
    &&offers.some(r=>r.id===c.destination&&!r.reason&&!r.closed));
  const job=allowed.find(c=>c.type==='Freight')??allowed[0];
  if(!job)return null;
  function run(g,hasLot){
    if(!fly(g,job.destination,job.id))return null;
    const paid=hasLot&&g.brokerAction('sell','medicine').ok;
    g.refuel();
    return {cash:g.company.cash,paid,full:g.ship.fuel===g.getFuelCapacity()};
  }
  const a=run(bare,false),b=run(loaded,true);
  if(!a||!b)return {finished:false};
  return {finished:true,paid:b.paid,full:a.full&&b.full,delta:b.cash-a.cash,freight:job.type==='Freight'};
}
if(process.argv.includes('--paired')){
  const rows=Array.from({length:trials},(_,i)=>compare(49100+i)).filter(Boolean);
  const complete=rows.filter(r=>r.finished);
  console.log(JSON.stringify({trials,eligible:rows.length,complete:complete.length,
    freight:complete.filter(r=>r.freight).length,sold:complete.filter(r=>r.paid).length,
    refilled:complete.filter(r=>r.full).length,ahead:complete.filter(r=>r.delta>0).length,
    meanExtraCash:complete.length?Math.round(complete.reduce((n,r)=>n+r.delta,0)/complete.length):null}));
}else if(process.argv.includes('--shuttle')){
  for(const [good,action] of [['medicine','declare'],['medicine','buy'],['arms','buy']]){
    const rows=Array.from({length:trials},(_,i)=>shuttle(49100+i,good,action));
    const total=k=>rows.reduce((n,r)=>n+r[k],0);
    const avg=k=>Math.round(total(k)/trials);
    const stops={};
    for(const r of rows)stops[r.stop]=(stops[r.stop]??0)+1;
    console.log(JSON.stringify({good,action,trials,stops,legs:total('legs'),paid:total('paid'),
      firstRisk:avg('firstRisk'),lastRisk:avg('lastRisk'),averageHeat:avg('heat'),
      averageCashChange:avg('cash'),ahead:rows.filter(r=>r.cash>0).length}));
  }
}else for(const route of routes){
  const rows=Array.from({length:trials},(_,i)=>trial(49100+i,route));
  const avg=k=>Math.round(rows.reduce((n,r)=>n+r[k],0)/trials);
  const count=k=>rows.filter(r=>r[k]).length;
  console.log(JSON.stringify({policy:route[0],trials,arrived:count('arrived'),lost:count('lost'),paid:count('paid'),averageRisk:avg('risk'),
    averageLoadMargin:avg('margin'),averageAfterTravel:avg('afterTravel'),profitable:rows.filter(r=>r.afterTravel>0).length,
    averageWalletChange:avg('cashChange')}));
}
