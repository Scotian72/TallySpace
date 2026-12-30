import {newDerelictGame} from './helpers.mjs';
import AutoplayBot from '../src/testing/AutoplayBot.js';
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
export function qualify(seed){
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

function test(s,e,seed,policy){
 const g=Game.fromSave(s.toSave()),{until,open}=g.accords.deal;
 const rotate=policy.startsWith('rotate');
 const flexible=['local','rotateLocal','adapt','mixed','rotateAdapt','rotateMixed'].includes(policy);
 const daily=['move','move3','depot','best','cover7','cover14','floor'].includes(policy);
 if(rotate){
   const ship=g.getFleetShip(e.id);
   check(g.transferToFlagship(e.id,ship.crew.findIndex(c=>c!==ship.ship.captain)));
 }
 const supply=flexible||rotate||['keep','secure'].includes(policy);
 const fallback=supply||policy==='idle'?'hold':'auto';
 const hiring=daily||rotate||['staff','both','require','flex','wait'].includes(policy)?7500:0;
 const pairMode=daily?'best':policy==='require'?'require':['pair','both','flex','wait'].includes(policy)?'prefer':'off';
 check(g.accordDuty('assign',e.id,{limit:5000,repairs:3000,floor:5000,threshold:60,search:true,
   fallback,hiring,moveAfter:policy==='move'?7:policy==='move3'?3:0,moveCap:7500,depots:['move','move3','depot'].includes(policy),hireOnJob:daily||policy==='wait',pairMode,
   extra:['mixed','rotateMixed','local','rotateLocal'].includes(policy),flexReturn:flexible,
   topUp:['local','rotateLocal'].includes(policy),
   dayFloor:policy==='floor'?100:0,payback:policy==='cover7'?7:policy==='cover14'?14:0,
   secure:flexible||policy==='secure'||policy==='rotateSecure',civilian:!['keep','idle','auto'].includes(policy),
   minimum:policy==='selective'?500:0,odds:policy==='selective'?80:policy==='flex'?55:65,emptySafe:policy==='round'}));
 if(!supply){
   check(g.accordAction('ask',buyer,'r20fw',String(open)));
   if(!g.accords.lost)return null;
 }
 const bot=new AutoplayBot({seed,snapshot:g.toSave(),trade:false});
 bot.manageFleet=()=>{};bot.manageService=()=>{};
 const counts={},idleReasons={};
 const x=bot.session,advance=x.advanceDay.bind(x);
 x.advanceDay=(...args)=>{
   const day=x.day,out=advance(...args);
   const w=x.accords.watch,ship=x.getFleetShip(e.id)?.ship;
   if(day!==x.day&&w?.recovery&&ship){
     const job=ship.activeContract;
     if(job&&ship.travelPlan?.daysRemaining===ship.travelPlan?.totalDays)counts[job.type]=(counts[job.type]??0)+1;
     if(!ship.travelPlan&&w.warning)idleReasons[w.note]=(idleReasons[w.note]??0)+1;
   }
   return out;
 };
 const report=bot.run(until-g.day+5);
 if(report.invariantFailures.length)throw Error(JSON.stringify(report.invariantFailures[0]));
 const w=x.accords.lastWatch??x.accords.watch,z=x.getFleetShip(e.id);
 const result={seed,policy,moves:w.recovery?.moves??0,moveSpent:w.recovery?.moveSpent??0,depotUnits:w.depotUnits,depotLoads:w.depotLoads,depotPay:w.depotIncome,hires:w.hires,signing:w.signing,lastHire:w.lastHire,bookings:w.bookings,paid:w.pairDone,cancelled:w.cancelled,returnGT:w.pairIncome,counts,idleReasons,jobIncome:w.recovery?.income??0,success:w.recovery?.success??0,partial:w.recovery?.partial??0,failed:w.recovery?.failed??0,
   delivered:w.delivered,repair:w.repair,start:s.day,end:x.day,target:until+5};
 if(!z||x.day<until+5)return {...result,stop:report.stopReason};
 const income=z.totals.income-e.totals.income,cost=z.totals.costs-e.totals.costs;
 const fuel=Math.max(0,e.ship.fuel-z.ship.fuel)*x.fuelPriceAt(z.ship.location);
 return {...result,port:z.ship.location,income,cost,fuel,net:income-cost-fuel};
}
// Run in small resumable batches. Stream one JSON row per policy and seed.
export function sweep(start,count,emit){
 for(let seed=start;seed<start+count;seed++){
   let s,e;
   try{({s,e}=qualify(seed));}
   catch(err){
     if(err.name!=='Error'||err.message.startsWith('['))throw err;
     emit({seed,skipped:err.message});continue;
   }
   for(const p of ['keep','secure','adapt','mixed','rotateSecure','rotateAdapt','rotateMixed','local','rotateLocal']){
     emit(test(s,e,seed,p));
   }
   const idle=test(s,e,seed,'idle');
   if(!idle){emit({seed,retained:true});continue;}
   emit(idle);
   for(const p of ['civil','both','wait','best','cover7','cover14','floor','depot','move','move3'])emit(test(s,e,seed,p));
 }
}
export function compare(paired){
const skipped=[],retained=[],results=[];
for(let seed=50100;seed<50130;seed++){
 let s,e;
 try{({s,e}=qualify(seed));}
 catch(error){
  if(!(error instanceof Error)||error.message.startsWith('[')||error.name!=='Error')throw error;
  skipped.push({seed,reason:error.message});continue;
 }
 if(paired)for(const policy of ['keep','secure','rotate','rotateSecure'])results.push(test(s,e,seed,policy));
 const idle=test(s,e,seed,'idle');
 if(!idle){retained.push(seed);continue;}
 results.push(idle);
 const policies=paired?['civil','staff','pair','both','require','flex','wait']:['keep','auto','civil','flex','selective','round'];
 for(const policy of policies)results.push(test(s,e,seed,policy));
}
return {skipped,retained,results};
}
