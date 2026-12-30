import {newDerelictGame} from './helpers.mjs';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import Game from '../src/engine/GameSession.js';
const home='hollow-drift',yard='arclight-yard',buyer='arclight-refit';
function opening(seed,days=80){
 const g=newDerelictGame({seed,tiered:true});
 const bot=new AutoplayBot({seed,snapshot:g.toSave(),trade:false});
 const report=bot.run(days);
 if(report.invariantFailures.length)throw Error(JSON.stringify(report.invariantFailures[0].reasons));
 return bot.session;
}
function settle(s){
 for(let n=0;n<60;n++){
  if(s.pendingCombat)s.combatRound('run');
  else if(s.pendingEvent)s.chooseEventOption(s.getEventOptions().findIndex(o=>!o.disabledReason));
  else if(s.pendingFleetCall)s.chooseFleetCallOption(s.pendingFleetCall.recommended);
  else if(s.pendingReport)s.dismissReport();
  else if(s.ship.travelPlan&&s.canAdvance())s.advanceDay();
  else return;
 }
}
function check(r){if(!r.ok)throw Error(r.message);}
function sail(s,to){
 if(s.ship.location===to)return;
 if(s.ship.fuel<s.getFuelCapacity()&&s.company.cash>12000)s.refuel();
 check(s.travel(to));settle(s);
 if(s.ship.location!==to)throw Error('Diversion');
}
function until(s,day){
 while(s.day<day){const from=s.day;s.advanceDay();settle(s);if(s.day===from)throw Error(s.lastMessage||'Blocked');}
}
function qualify(seed){
 const s=opening(seed);settle(s);
 if(s.derelict.status!=='rescued'||s.getHangarView()?.state!=='berthed')throw Error('No berthed skiff');
 for(let i=0;i<2;i++){
  sail(s,home);
  if(i)until(s,s.accords.lines[buyer].next);
  check(s.accordAction('load',buyer));sail(s,yard);check(s.accordAction('deliver',buyer));
 }
 sail(s,home);
 check(s.accordAction('sign',buyer));
 check(s.fleetCommandAction('unberth-skiff'));
 const e=s.fleet.find(x=>!x.ship.captain&&x.ship.location===home);
 check(s.appointRouteCaptain(e.id,s.company.crew.find(c=>c.isPartner)?.name));
 const hands=s.company.crew.filter(c=>c!==s.ship.captain&&c.isFit).sort((a,b)=>a.wage-b.wage);
 while(e.crew.length<e.ship.minCrew&&hands.length)s.transferToFleet(e.id,s.company.crew.indexOf(hands.shift()));
 if(e.crew.length<e.ship.minCrew)throw Error('Short crew');
 return {s,e};
}
import {net,replacement} from '../src/engine/AccordDuty.js';
function test(s,e,seed,search,repairs,threshold){
 const g=Game.fromSave(s.toSave());
 check(g.accordDuty('assign',e.id,{limit:5000,repairs,floor:5000,threshold,search}));
 const bot=new AutoplayBot({seed,snapshot:g.toSave(),trade:false});
 const report=bot.run(g.accords.deal.until-g.day+5);
 if(report.invariantFailures.length)throw Error(JSON.stringify(report.invariantFailures[0].reasons));
 const x=bot.session;
 const w=x.accords.lastWatch??x.accords.watch;
 return {seed,search,repairs,threshold,missed:w.missed,ship:w.ship,captain:w.captain,delivered:w.delivered,cycles:w.cycles,paid:w.paid,empty:w.empty,returns:w.returns,out:w.outbound,wages:w.wages,repair:w.repair,stock:w.stock,fees:w.fees,fuel:w.fuel,other:w.other,change:net(w),replacement:replacement(w),net:net(w)-replacement(w),start:w.start,end:w.closed??null,why:w.note,company:x.company.cash};
}
const results=[],skipped=[];
for(let seed=50100;seed<50130;seed++){
 let s,e;
 try{({s,e}=qualify(seed));}
 catch(error){
  if(!(error instanceof Error)||error.message.startsWith('[')||error.name!=='Error')throw error;
  skipped.push({seed,reason:error.message});continue;
 }
 for(const [search,repairs,threshold] of [[false,3000,60],[true,3000,60],[true,1000,50]]){
  results.push(test(s,e,seed,search,repairs,threshold));
 }
}
console.log(JSON.stringify({skipped,results},null,2));
