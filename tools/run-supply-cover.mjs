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
import * as C from '../src/engine/SupplyCover.js';
import * as D from '../src/engine/AccordDuty.js';
const limits={limit:8000,repairs:95000,floor:5000,threshold:50,search:true};
function prepare(s,delay=0){
 settle(s);const [e,r]=s.fleet;
 if(!e||!r)throw Error('No relief ship');
 if(s.serviceBook.active)check(s.withdrawService());
 check(s.fleetCommandAction('ship-dispatch',r.id,home,'hold'));
 if(s.ship.location!=='hollow-drift'&&!s.currentSystem.connectedSystems.includes(home))sail(s,'kejik-gate');
 for(let i=0;i<2;i++){
  sail(s,home);
  if(i)until(s,s.accords.lines[buyer].next);
  check(s.accordAction('load',buyer));sail(s,yard);check(s.accordAction('deliver',buyer));
  if(i===0&&e.ship.location!==yard)check(s.fleetCommandAction('ship-dispatch',e.id,yard,'hold'));
 }
 check(s.accordAction('sign',buyer));
 if(e.ship.location!==yard||e.ship.travelPlan)check(s.fleetCommandAction('ship-dispatch',e.id,yard,'hold'));
 until(s,s.accords.deal.open+delay);
 check(s.accordDuty('assign',e.id,limits));
 return s;
}
const cases=[50100,50102,50105,50108,50112,50113,50119,50121,50122,50126,...Array.from({length:14},(_,i)=>50200+i)];
import * as A from '../src/engine/Accords.js';
import {ACCORDS} from '../src/data/accords.js';
function run(s,seed,mode){
 const g=Game.fromSave(s.toSave()),[e,r]=g.fleet;
 const base=[e,r].map(x=>({net:x.totals.income-x.totals.costs,fuel:x.ship.fuel}));
 const due=g.accords.deal.until;
 const w=g.accords.watch,b=C.bids(g,w)[0];
 check(g.accordDuty('overhaul',e.id));
 const bill=w.repair,repairDays=e.ship.yardWork.readyDay-g.day;
 if(mode==='leave'||mode==='work'){
  check(g.accordDuty('release',e.id));check(g.accordAction('exit',buyer));
  if(mode==='work')check(g.setFleetOrder(e.id,'hold',false));
 }else if(mode==='own')check(g.accordDuty('reliefWork',r.id));
 else if(mode==='hire')check(g.accordDuty('hireCover',b.id+'/'+b.fee+'/'+g.accords.deal.open));
 if(mode!=='own')check(g.setFleetOrder(r.id,'hold',false));
 const bot=new AutoplayBot({seed,snapshot:g.toSave(),trade:false});
 // Let the flagship work. Do not let the bot reassign these ships to
 // unrelated scheduled services during this controlled comparison.
 bot.manageService=()=>{};
 bot.manageFleet=()=>{};
 const session=bot.session,advance=session.advanceDay.bind(session);
 const recalled=new Set();
 session.advanceDay=(...args)=>{
  if(session.day>=due&&!session.guard()){
   for(const h of session.fleet){
    if(h.orders.hold||recalled.has(h.id)||D.assigned(session,h))continue;
    if(session.setFleetOrder(h.id,'hold',true).ok)recalled.add(h.id);
   }
  }
  return advance(...args);
 };
 const report=bot.run(due-g.day+18);
 if(report.invariantFailures.length)throw Error(JSON.stringify(report.invariantFailures[0].reasons));
 const x=bot.session,v=x.accords.lastWatch??x.accords.watch;
 const ships=[e,r].map((h,i)=>{
  const z=x.getFleetShip(h.id);
  if(!z)throw Error('Lost ship '+h.id);
  return Math.round(z.totals.income-z.totals.costs-base[i].net-Math.max(0,base[i].fuel-z.ship.fuel)*x.fuelPriceAt(home));
 });
 const outside=v.hired*A.price(ACCORDS[buyer],true)-v.coverFees-v.hireStock;
 return {mode,seed,start:g.day,end:x.day,due,bill,repairDays,ships,outside,combined:ships[0]+ships[1]+outside,route:D.net(v)-D.replacement(v),delivered:v.delivered,cycles:v.cycles,missed:v.missed,fees:v.coverFees,relieved:v.relieved,hired:v.hired,cover:v.lastCover,why:v.note,status:x.status,open:!!x.accords.order,active:!!x.accords.watch,travel:x.fleet.slice(0,2).map(h=>h.ship.travelPlan?.daysRemaining??0)};
}
function qualifyBoth(g){
 const snapshots=[];
 for(const delay of [0,2]){
  const s=prepare(Game.fromSave(g.toSave()),delay);
  const issue=C.blocker(s,s.accords.watch,s.fleet[1]);
  if(issue)throw Error(issue);
  if(!C.bids(s,s.accords.watch).length)throw Error('No carrier');
  snapshots.push(s);
 }
 return snapshots;
}
const comparisons=[],skipped=[];
for(const seed of cases){
 const original=opening(seed,seed>=50200?300:380);
 settle(original);
 const g=Game.fromSave(JSON.parse(JSON.stringify(original.toSave())));
 let snapshots;
 try{snapshots=qualifyBoth(g);}
 catch(error){
  if(error.name!=='Error')throw error;
  skipped.push({seed,reason:error.message});
  continue;
 }
 for(const s of snapshots){
  comparisons.push(['leave','work','wait','own','hire'].map(op=>run(s,seed,op)));
 }
}
console.log(JSON.stringify({skipped,comparisons},null,2));