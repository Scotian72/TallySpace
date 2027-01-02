// Fresh Derelict skiffs. Use the game clock, normal trade stock, loaded fuel,
// travel events and real cash. Run the lanes alone, with empty returns and with return cargo.
import {newDerelictGame} from './helpers.mjs';
import {terms} from '../src/engine/Accords.js';
import Game from '../src/engine/GameSession.js';
const id='arclight-refit',start='hollow-drift',end='arclight-yard';
function settle(s){
 for(let n=0;n<50;n++){
  if(s.pendingCombat)s.combatRound('run');
  else if(s.pendingEvent)s.chooseEventOption(s.getEventOptions().findIndex(o=>!o.disabledReason));
  else if(s.pendingFleetCall)s.chooseFleetCallOption(s.pendingFleetCall.recommended);
  else if(s.pendingReport)s.dismissReport();
  else if(s.ship.travelPlan&&s.canAdvance())s.advanceDay();
  else return;
 }
}
function trip(s,port){
 if(!s.travel(port).ok)return false;
 settle(s);
 return s.ship.location===port&&!s.ship.travelPlan;
}
function wait(s,day){
 while(s.day<day&&s.canAdvance()){
  const old=s.day;s.advanceDay();settle(s);
  if(s.day===old)break;
 }
 return s.day>=day;
}
function play(seed,policy){
 let s=newDerelictGame({tiered:true,seed}),trouble=0;
 const initial=s.company.cash,initialFuel=s.ship.fuel;
 let parts=0,repairs=0;
 let reason='completed',first=null,returns=0;
 for(let i=0;i<8;i++){
  if(!wait(s,Math.max(1+14*i,s.accords.lines[id]?.next??0))){reason='clock';break;}
  if(!s.accordAction('load',id).ok){reason=terms(s,id).block||s.lastMessage;break;}
  s=Game.fromSave(s.toSave());
  if(!trip(s,end)){reason='Outbound · '+s.lastMessage;break;}
  if(s.accords.order?.delay>s.day){
   trouble++;
   if(policy==='wait')wait(s,s.accords.order.delay);
   else s.accordAction('appeal',id);
  }
  if(!s.accordAction('deliver',id).ok){reason='delivery';break;}
  if(i===1&&policy!=='spot'&&!s.accordAction('sign',id).ok){reason='ineligible';break;}
  if(policy==='maintain'&&s.ship.integrity<40&&s.company.cash>6000){
   const before=s.company.cash;
   if(s.repairShip('HULL',Math.min(3600,before-5000)).ok){
    repairs+=before-s.company.cash;
    for(let n=0;n<7&&s.ship.yardWork;n++)wait(s,s.day+1);
   }
  }
  const backhaul=policy==='return' || policy==='maintain';
  if(backhaul&&s.company.cash>5000&&s.buyGoods('parts',12).ok)parts+=12;
  if(!trip(s,start)){reason='Return · '+s.lastMessage;break;}
  if(backhaul&&s.market.hold.parts)s.sellGoods('parts','max');
  if(initialFuel>s.ship.fuel&&!s.refuel(initialFuel-s.ship.fuel).ok){reason='fuel';break;}
  if(!i)first=s.company.cash-initial;
  returns++;
 }
 return {reason,first,returns,trouble,repairs,parts,cash:s.company.cash-initial,won:s.accords.lines[id]?.won??0};
}
const count=Number(process.argv[2]??12);
for(const policy of process.argv.slice(3).length?process.argv.slice(3):['spot','wait','appeal','return','maintain']){
 const runs=Array.from({length:count},(_,i)=>play(50100+i,policy));
 const average=(list,key)=>list.length?Math.round(list.reduce((v,x)=>v+x[key],0)/list.length):null;
 const complete=runs.filter(r=>r.returns===8);
 console.log(JSON.stringify({policy,count,results:runs.reduce((t,r)=>{t[r.reason]=(t[r.reason]??0)+1;return t;},{}),
    meanRepairs:average(runs,'repairs'),meanParts:average(runs,'parts'),disputes:runs.reduce((n,r)=>n+r.trouble,0),
    first:average(runs.filter(r=>r.first!==null),'first'),complete:complete.length,
    changeOnCompletion:average(complete,'cash'),positive:complete.filter(r=>r.cash>0).length}));
}
