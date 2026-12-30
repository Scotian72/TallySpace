// Normal Derelict openings. First available event choice, break off fights and
// attempt the same return crossing after each handover. No changes to save funds.
import {newDerelictGame} from './helpers.mjs';
import Game from '../src/engine/GameSession.js';
import {load as loadRing} from '../src/engine/Underworld.js';
import {view} from '../src/engine/StreetWar.js';
const count=Number(process.argv[2]??60);
function sail(s,to,stats){
 if(!s.travel(to).ok)return false;
 for(let i=0;i<65;i++){
   if(s.pendingCombat){
     if(s.rackets.fight)stats.intercepted=true;
     s.combatRound('run');
   }else if(s.pendingEvent)s.chooseEventOption(s.getEventOptions().findIndex(o=>!o.disabledReason));
   else if(s.pendingFleetCall)s.chooseFleetCallOption(s.pendingFleetCall.recommended);
   else if(s.ship.travelPlan)s.advanceDay();
   else break;
 }
 return s.ship.location===to&&!s.ship.travelPlan;
}
function play(seed,choice,trust=0){
 let s=newDerelictGame({tiered:true,seed});
 if(trust)s.market.underworld=loadRing({trust:{splice:trust}},s.day);
 const initial=s.company.cash;
 const stats={out:false,paid:false,home:false,intercepted:false};
 const job=view(s).offer;
 if(!s.streetAction('accept',job.to).ok)throw Error('Missing offer');
 s=Game.fromSave(s.toSave());
 stats.out=sail(s,job.to,stats);
 if(stats.out){
   if(s.rackets.job)stats.paid=s.streetAction(choice).ok;
   s=Game.fromSave(s.toSave());
   stats.home=sail(s,job.from,stats);
   if(stats.home)s.refuel();
 }
 return {...stats,heat:s.heat,cash:s.company.cash-initial,hull:s.ship.integrity};
}
for(const [choice,trust] of [['deliver',0],['leak',0],['deliver',2],['deliver',4]]){
 const rows=Array.from({length:count},(_,i)=>play(50100+i,choice,trust));
 const sum=k=>rows.reduce((v,row)=>v+Number(row[k]),0);
 const avg=k=>Math.round(sum(k)/count);
 console.log(JSON.stringify({choice,trust,count,out:sum('out'),paid:sum('paid'),intercepted:sum('intercepted'),home:sum('home'),meanCashChange:avg('cash'),meanHeat:avg('heat'),meanHull:avg('hull')}));
}
