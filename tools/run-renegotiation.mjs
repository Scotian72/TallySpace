import {newDerelictGame} from './helpers.mjs';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import {net,replacement} from '../src/engine/AccordDuty.js';
import {negotiation} from '../src/engine/Accords.js';
import Game from '../src/engine/GameSession.js';
const home='hollow-drift',yard='arclight-yard',buyer='arclight-refit';
function opening(seed,days=80){
 const g=newDerelictGame({seed,tiered:true});
 const bot=new AutoplayBot({seed,snapshot:g.toSave(),trade:false});
 const report=bot.run(days);
 if(report.invariantFailures.length)throw Error(report.invariantFailures[0]);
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

function test(s,e,seed,plan){
 const g=Game.fromSave(s.toSave()),{until,open}=g.accords.deal;
 check(g.accordDuty('assign',e.id,{limit:5000,repairs:3000,floor:5000,threshold:60,search:true}));
 const bid=negotiation(g).options.find(p=>p.key===plan);
 if(plan!=='keep')check(g.accordAction('ask',buyer,plan,String(open)));
 const outcome=g.accords.lost?'lost':g.accords.accepted?'accepted':g.accords.refused?'refused':'keep';
 const bot=new AutoplayBot({seed,snapshot:g.toSave(),trade:false});
 // Keep the same hull on payroll even if the buyer walks away.
 bot.manageFleet=()=>{};bot.manageService=()=>{};
 const report=bot.run(until-g.day+5);
 if(report.invariantFailures.length)throw Error(JSON.stringify(report.invariantFailures[0]));
 const x=bot.session,w=x.accords.lastWatch??x.accords.watch,z=x.getFleetShip(e.id);
 const result={seed,plan,outcome,funded:bid?.funded??negotiation(s).funded,accept:bid?.accept,lose:bid?.lose,extra:x.accords.supplements,
  delivered:w.delivered,returns:w.returns,repair:w.repair,start:s.day,end:x.day,target:until+5};
 if(!z||x.day<until+5)return {...result,stop:report.stopReason};
 const income=z.totals.income-e.totals.income,cost=z.totals.costs-e.totals.costs;
 const fuel=Math.max(0,e.ship.fuel-z.ship.fuel)*x.fuelPriceAt(home);
 return {...result,income,cost,fuel,net:income-cost-fuel};
}
function lateCollection(s,e,seed,flex){
 const g=Game.fromSave(s.toSave()),{open}=g.accords.deal;
 if(flex)check(g.accordAction('ask',buyer,'r0w',String(open)));
 const bot=new AutoplayBot({seed,snapshot:g.toSave(),trade:false});
 bot.manageFleet=()=>{};bot.manageService=()=>{};
 const report=bot.run(open+6-g.day);
 if(report.invariantFailures.length)throw Error(JSON.stringify(report.invariantFailures[0]));
 const x=bot.session;
 if(x.day!==open+6)throw Error('Could not reach day seven');
 check(x.accordDuty('assign',e.id,{limit:5000,repairs:3000,floor:5000,threshold:60,search:true}));
 until(x,open+13);
 const w=x.accords.watch;
 return {seed,flex,day:x.day,delivered:w.delivered,missed:w.missed,outbound:w.outbound,returns:w.returns,net:net(w)-replacement(w)};
}
const results=[],skipped=[],late=[];
for(let seed=50100;seed<50130;seed++){
 let s,e;
 try{({s,e}=qualify(seed));}
 catch(error){
  if(!(error instanceof Error)||error.message.startsWith('[')||error.name!=='Error')throw error;
  skipped.push({seed,reason:error.message});continue;
 }
 if(seed===50100||seed===50119)for(const flex of [false,true])late.push(lateCollection(s,e,seed,flex));
 for(const plan of ['keep','r0w','r0f','r10','r20','r20fw'])results.push(test(s,e,seed,plan));
}
// Evaluate a selective policy on paired outcomes without replaying identical decisions.
const selective=results.filter(x=>x.plan==='r10').map(x=>{
 const keep=results.find(b=>b.seed===x.seed&&b.plan==='keep');
 return x.accept>0&&x.funded>=3&&x.funded===keep.funded&&x.lose<=5?x:keep;
});
console.log(JSON.stringify({skipped,results,selective,late},null,2));
