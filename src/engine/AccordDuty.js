// One exclusive agreement, one captain and one physical ship. All money
// goes through Fleet so the operating book and HQ agree with this ledger.
import {wages as watchPay} from './ShipCompanies.js';
import * as Returns from './ReturnBookings.js';
import * as Fleet from './Fleet.js';
import * as Cover from './SupplyCover.js';
import * as Accords from './Accords.js';
import {ACCORDS,TERMS,pickupThrough} from '../data/accords.js';
import {COMPANY_BY_ID as firms} from '../data/companies.js';
import {GOODS,STATION_TRADE} from '../data/trade.js';
import {systemById,laneDays} from '../data/systems.js';
import {normalStock,quote,receiveStock,see} from './Trade.js';
import * as Funds from './BoardFunds.js';
import {travelDelay} from './Reach.js';
import {fitRepair} from './Industry.js';
import {scheduleRepairs} from './HullLifecycle.js';
import {reserveBalance} from './CashPlan.js';
import {serviceExperience} from './CrewCareer.js';
import {identifyCrew} from './CrewRelations.js';
import {canFlyContract} from '../data/smallCraft.js';
import {focusAccepts} from '../data/companyWork.js';
import {safetyBlocker} from './CrewSafety.js';
import {companyCanPost} from './CompanyMarket.js';
import {standingWith,ownerOf} from './Factions.js';
import {formatTallies as gt} from '../currency.js';

const fields=['fuel','wages','fees','repair','stock','other','outbound','returns','delivered','paid','empty','missed','cycles','extraIncome','extraDone','reliefFuel','coverFees','hireStock','hired','relieved','positionIncome','positions','hires','signing','bookings','pairDone','pairIncome','cancelled','depotLoads','depotUnits','depotIncome'];
const buyer=id=>firms[id].home;
const port=p=>systemById[p].short;
const amount=(n,max=1e10)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const valid=w=>amount(w.limit,100000)&&amount(w.repairs,100000)&&amount(w.floor,10000000)&&
  [40,50,60,70,80].includes(w.threshold)&&typeof w.search==='boolean';
export function read(raw,s,active){
  if(!raw||typeof raw.id!=='string'||!valid(raw)||!Object.hasOwn(ACCORDS,raw.id)||typeof raw.entry!=='string'||
    !amount(raw.start,s.day)||!amount(raw.person)||!amount(raw.window,s.day)||!amount(raw.used,100000))return null;
  const w={};
  for(const key of ['id','entry','start','person','window','used','limit','repairs','floor','threshold','search'])w[key]=raw[key];
  for(const key of fields)w[key]=amount(raw[key])?raw[key]:0;
  for(const key of ['note','ship','captain','lastCover','lastHire'])w[key]=typeof raw[key]==='string'?raw[key].slice(0,240):'';
  w.startFuel=amount(raw.startFuel,1e6)?raw.startFuel:0;
  w.endFuel=amount(raw.endFuel,1e6)?raw.endFuel:0;
  w.rate=amount(raw.rate,100000)?raw.rate:0;
  w.hireOnJob=raw.hireOnJob===true;
  w.hiring=amount(raw.hiring,100000)?raw.hiring:0;
  w.hireUsed=amount(raw.hireUsed,100000)?raw.hireUsed:w.hiring;
  w.pairMode=['prefer','require','best'].includes(raw.pairMode)?raw.pairMode:'off';
  w.secure=raw.secure===true;
  w.flexReturn=raw.flexReturn===true&&w.secure;
  w.depots=raw.depots===true;
  w.topUp=raw.topUp===true;
  w.moveAfter=[3,7,14].includes(raw.moveAfter)?raw.moveAfter:0;
  w.moveCap=amount(raw.moveCap,100000)?raw.moveCap:0;
  w.dayFloor=amount(raw.dayFloor,100000)?raw.dayFloor:0;
  w.payback=[7,14,28].includes(raw.payback)?raw.payback:0;
  w.extra=raw.extra===true;
  w.extraLeg=raw.extraLeg===true;
  w.reviewDay=amount(raw.reviewDay,s.day)?raw.reviewDay:0;
  w.snooze=amount(raw.snooze,s.day+7)?raw.snooze:0;
  w.blockedSince=amount(raw.blockedSince,s.day)?raw.blockedSince:0;
  w.ready=!!raw.ready;w.stop=!!raw.stop;w.warning=!!raw.warning;
  w.fallback=['auto','review','hold'].includes(raw.fallback)?raw.fallback:'review';
  w.odds=amount(raw.odds,100)?raw.odds:65;
  w.minimum=amount(raw.minimum,100000)?raw.minimum:0;
  w.emptySafe=raw.emptySafe===true;w.civilian=raw.civilian===true;
  if(amount(raw.takeover,s.day+TERMS.duration+TERMS.period)&&raw.takeover>s.day)w.takeover=raw.takeover;
  const job=raw.recovery;
  if(job&&amount(job.start,s.day)&&amount(job.until,job.start+TERMS.duration+TERMS.period)&&job.until>job.start&&
     amount(job.spent,expenses(w))&&amount(job.fuel,1e6)&&amount(job.income)&&
     ['success','partial','failed'].every(k=>amount(job[k],s.day))){
    w.recovery={idle:amount(job.idle,1000)?job.idle:0,moves:amount(job.moves,1000)?job.moves:0,
      moveSpent:amount(job.moveSpent,100000)?job.moveSpent:w.moveCap,start:job.start,until:job.until,spent:job.spent,fuel:job.fuel,income:job.income,
      success:job.success,partial:job.partial,failed:job.failed,last:typeof job.last==='string'?job.last.slice(0,200):''};
    delete w.takeover;
  }
  if(w.recovery&&(raw.cover||raw.returning))return null;
  if(!active){w.closed=amount(raw.closed,s.day)?raw.closed:s.day;return w;}
  w.cover=Cover.read(raw.cover,s,w);
  const e=s.getFleetShip(w.cover&&!w.cover.firm?w.cover.entry:w.entry),r=raw.returning,l=ACCORDS[w.id];
  if(!e&&!w.cover)return null;
  w.pair=Returns.restore(raw.pair,w,e,s.day);
  w.bookings=w.pairDone+w.cancelled+(w.pair?1:0);
  if(r&&e&&amount(r.qty,24)&&r.qty>0&&amount(r.goods,100000)&&r.fee===fee(r.qty)&&
     amount(r.due,s.day+30)&&e.ship.travelPlan?.from===buyer(w.id)&&e.ship.travelPlan.to===l.from&&!e.ship.activeContract)
    w.returning={qty:r.qty,goods:r.goods,fee:r.fee,due:r.due};
  return w;
}
export const assigned=(s,e)=>!!e&&(s.accords?.watch?.entry===e.id||s.accords?.watch?.cover?.entry===e.id);
export const expenses=w=>w.stock+w.wages+w.fuel+w.fees+w.repair+w.other+w.coverFees;
export const net=w=>w.outbound+w.returns+w.extraIncome+w.positionIncome+(w.recovery?.income??0)-expenses(w);
export const replacement=w=>Math.max(0,w.startFuel-w.endFuel)*w.rate+w.reliefFuel;
// Price both tanks at their departure ports. Waiting between windows
// is working time too. Leave uncertain return income out of this quote.
export function forecast(s,e,l,relief=false){
  const view=s.fleetView(e),from=l.from,to=buyer(l.id);
  const days=(a,b)=>view.getVoyageDays(laneDays(systemById[a],systemById[b]))+travelDelay(s,a,b);
  const out=days(from,to),back=days(to,from);
  // Departure days incur pay and berth. A relief round trip ends on
  // arrival, without charging for the days until the following pickup.
  const cycle=relief?out+back+2+Math.max(0,s.accords.deal.open-s.day-1):Math.max(TERMS.period,out+back+2);
  const wages=(Fleet.crewPay(s,e)+watchPay(e.ship))*cycle;
  const berth=(cycle-out-back-1)*s.getFleetDockFee(from)+s.getFleetDockFee(to);
  const fuel=view.getVoyageFuel(out)*s.fuelPriceAt(from)+view.getVoyageFuel(back)*s.fuelPriceAt(to);
  const stock=quote(s,from,l.good,l.qty,'buy').total;
  return {cycle,wages,fuel,stock,berth,margin:Accords.contractPay(s,l)-wages-stock-fuel-berth};
}
export function snapshot(s,w,e){
  if(!e)return;
  w.endFuel=e.ship.fuel;w.rate=s.fuelPriceAt(w.recovery?e.ship.location:ACCORDS[w.id].from);
}
export function cost(s,e,n,key){
  if(!assigned(s,e))return;
  const w=s.accords.watch;
  const field=key==='tradeBuy'&&!w.recovery&&!s.accords.order&&e.ship.location===ACCORDS[w.id].from?'stock':['fuel','repair','fees','wages'].includes(key)?key:'other';
  w[field]+=n;
  const bulk=key==='wages'?watchPay(e.ship):0;
  w.wages+=bulk;
  if(w.cover?.entry===e.id)w.cover.spent+=n+bulk;
}
function status(s,w,msg,warning=false){
  w.blockedSince=warning?(w.blockedSince||s.day):0;
  if(w.note===msg&&w.warning===warning)return;
  w.note=msg;w.warning=warning;
  if(warning)s.log((w.cover?.name??w.ship)+' · '+msg);
}
function close(s,w,reason){
  const a=s.accords;
  const e=s.getFleetShip(w.entry);
  if(w.pair)Returns.cancel(s,w);
  if(w.cover)Cover.finish(s,w,'Assignment ended.');
  if(a.order?.carrier===w.entry)Accords.abandon(s,'Carrier released.');
  if(w.returning){
    refund(s,w,w.returning.fee);
    delete w.returning;
  }
  snapshot(s,w,e);
  if(e){e.orders.hold=true;e.ship.accordHold=true;}
  w.closed=s.day;w.warning=false;w.note=reason;
  a.lastWatch=w;a.watch=null;
  Accords.note(s,w.ship+' · '+reason+' After fuel replacement '+gt(net(w)-replacement(w))+'.');
}
const captainFor=(w,e)=>w.cover?.entry===e.id?w.cover.person:w.person;
function bound(s,w,e){
  return e?.ship.captain?.personnelId===captainFor(w,e)&&s.accords.deal?.id===w.id&&!w.stop;
}
export function reconcile(s){
  const w=s.accords?.watch;
  if(!w)return;
  const e=s.getFleetShip(w.entry);
  Cover.reconcile(s,w);
  if(!e&&!w.cover)return close(s,w,'Ship unavailable.');
  snapshot(s,w,e);
  if(s.day>=(w.reviewDay||-7)+7&&review(s)?.alert)w.reviewDay=s.day;
  if(s.day>=w.window+28){w.window+=28*Math.floor((s.day-w.window)/28);w.used=0;w.hireUsed=0;}
  if(w.pair&&!w.pair.loaded&&s.day>w.pair.due){
    Returns.cancel(s,w);Accords.note(s,w.ship+' · uncollected return expired. Stock and funds released.');
  }
  if(w.cover)return;
  if(e.ship.captain?.personnelId!==w.person){
    w.stop=true;
    if(!e.ship.travelPlan)return close(s,w,'Command changed.');
  }
  if(w.takeover&&!w.pair&&!e.ship.travelPlan&&!w.stop&&!w.ready&&!w.returning&&s.day<w.takeover){
    beginRecovery(s,w,e);
    snapshot(s,w,e);
  }
  if(w.recovery){
    if(!e.ship.travelPlan&&(w.stop||s.day>=w.recovery.until))close(s,w,w.stop?'Released at berth.':'Replacement search ended.');
    return;
  }
  if(!s.accords.deal&&!s.accords.order&&!e.ship.travelPlan&&e.ship.location!==ACCORDS[w.id].from&&w.warning)
    return close(s,w,'Term ended at '+port(e.ship.location)+'. '+w.note);
  if(!bound(s,w,e)&&!e.ship.travelPlan&&!s.accords.order&&e.ship.location===ACCORDS[w.id].from)
    close(s,w,w.stop?'Captain released.':w.missed>=2?'Two missed orders ended the agreement.':'Supply term ended.');
}
export const reserveFor=(s,w)=>Math.max(5000,w.floor,reserveBalance(s))+s.getWageArrears().total;

// Only judge closed cargo. A debit for stock in flight is not a loss.
export function review(s){
  const a=s.accords,w=a?.watch,d=a?.deal;
  if(!w||!d||w.cover||w.stop||a.order||w.returning||w.ready||d.open>=d.until)return null;
  const e=s.getFleetShip(w.entry);
  if(!e||e.ship.travelPlan||e.ship.activeContract||e.ship.location!==ACCORDS[w.id].from)return null;
  const daily=Fleet.crewPay(s,e)+watchPay(e.ship)+s.getFleetDockFee(e.ship.location);
  const wait=Math.max(0,d.open-s.day-1);
  const result=net(w)-replacement(w);
  const projected=result-wait*daily;
  const stalled=w.blockedSince?s.day-w.blockedSince+1:0;
  const trouble=stalled>=3||w.missed>0||w.cycles>0&&projected<0;
  if(!trouble)return null;
  const next=forecast(s,e,ACCORDS[w.id]);
  const freight=e.orders.backload!=='off';
  const receipts=freight?((w.search?w.returns:0)+(w.extra?w.extraIncome:0)):0;
  const observed=w.cycles?Math.floor((receipts-w.repair)/w.cycles):0;
  const margin=next.margin+observed;
  const title=stalled>=3?'Stalled for '+stalled+' days':w.missed?'Missed a collection':
    result<0?'Running at a loss':'Waiting could erase our profit';
  const advice=stalled>=3?(w.note.startsWith('Buyer')?'Consider other work while orders are unavailable.':'Clear the delay or release this ship.'):
    margin>=0?"I’d give this lane another pickup.":
    margin<=-daily*next.cycle?'I recommend withdrawing. Another cycle could cost more than staying docked.':
    'This lane is losing money. I’d secure other work before withdrawing.';
  return {title,advice,stalled,wait,daily,result,projected,margin,
    alert:!(w.snooze>s.day),deadline:pickupThrough(d)};
}
export function alternative(s){
  const w=s.accords.watch;
  if(!review(s)||s.ship.travelPlan||s.currentSystem.wild)return null;
  const e=s.getFleetShip(w.entry);
  if(!bound(s,w,e)||s.fleetView(e).captainRepair(35,0,[])||e.ship.integrity<35)return null;
  return Fleet.replacementJob(s,e,w.limit,reserveFor(s,w));
}

// Today's quote uses the normal fleet board. The preview never books a job.
// The flagship can keep flying while the local captain carries these orders.
export function recoveryView(s){
  const w=s.accords.watch,r=w?.recovery;
  if(!r)return null;
  const e=s.getFleetShip(w.entry);
  if(!e)return null;
  const {ship,orders}=e;
  const automatic=w.fallback==='auto'&&orders.authority!=='approval';
  const reserve=reserveFor(s,w);
  const issue=w.stop||s.day>=r.until?'Holding after the current job.':
    ship.travelPlan?'Underway to '+port(ship.travelPlan.to)+'.':
    ship.captain?.personnelId!==w.person?'Command changed.':
    orders.hold?'Resume this ship in Fleet.':
    w.fallback==='hold'?'Search paused by HQ.':
    w.pair?(w.warning?w.note:'Return to '+port(w.pair.to)+' reserved.'):
    Fleet.workBlocker(s,e)||(!ship.captain?.isFit?'Captain unfit.':
    ship.integrity<35||s.fleetView(e).captainRepair(35,0,[])?'Needs repairs before departure.':
    s.company.cash<reserve?'Cash below the protected reserve.':null);
  const feedback={};
  const offer=issue?null:Fleet.replacementJob(s,e,w.limit,reserve,w,feedback);
  const relocation=!offer&&!issue?reposition(s,e,w,reserve):null;
  const daily=Fleet.crewPay(s,e)+watchPay(ship)+s.getFleetDockFee(ship.location);
  const hireIssue=w.hiring&&e.crew.length<ship.minCrew&&w.warning&&w.note.startsWith('Hiring')?w.note:null;
  const excluded=Object.entries(feedback.excluded??{}).sort((a,b)=>b[1]-a[1]);
  const main=excluded[0];
  return {offer,relocation,excluded,choices:feedback.choices??[],automatic,reserve,daily,issue:hireIssue||issue||(!offer?feedback.reason||
    (main?'No eligible offer. '+main[0]+' ('+main[1]+').':null)||'No funded local job fits the limits and time left.':null)};
}
// A captain may ask to change ports after consecutive unsuccessful searches.
// Evaluate today's board, never tomorrow's RNG or a guaranteed remote bid.
export function reposition(s,e,w,reserve){
  const r=w.recovery,from=e.ship.location,here=systemById[from];
  if(!r||!w.moveAfter||!w.moveCap||w.pair||w.emptySafe||w.pairMode==='require'||
    r.idle<w.moveAfter||r.moveSpent>=w.moveCap||e.orders.hold||w.stop||e.holdUntil>s.day||
    e.ship.activeContract||e.ship.travelPlan||e.ship.yardWork||!e.ship.captain?.isFit||
    !assigned(s,e)||Fleet.workBlocker(s,e)||e.ship.integrity<35||(e.orders.authority==='sector'&&e.orders.workRegion&&e.orders.workRegion!==here.region)||s.day>=r.until)return null;
  const view=s.fleetView(e),pay=Fleet.crewPay(s,e)+watchPay(e.ship);
  const options=[];
  for(const to of here.connectedSystems){
    const dest=systemById[to];
    if(dest.region!==here.region||dest.wild||s.securityOf(to)<45||!s.laneOpen(to,from))continue;
    const plan=Fleet.planFleetLeg(s,e,to,laneDays(here,dest),null,{reserveFloor:reserve});
    if(plan.blocker||plan.cost>w.limit)continue;
    const fuel=view.getVoyageFuel(plan.days);
    const cost=plan.cost-plan.fuelCost+fuel*s.fuelPriceAt(from)+(plan.days+1)*pay+s.getFleetDockFee(from);
    const charge=Math.max(cost,plan.cost);
    if(charge+r.moveSpent>w.moveCap||s.company.cash<reserve+charge)continue;
    const ship=Object.assign(Object.create(e.ship),{location:to,fuel:e.ship.fuel+plan.units-fuel});
    const trial={...e,ship};
    const bid=Fleet.replacementJob(s,trial,w.limit,reserve+charge,w);
    if(!bid||bid.expected<=cost||s.day+plan.days+bid.busy+1>r.until)continue;
    const net=bid.expected-cost;
    if(net<(plan.days+1+bid.busy)*w.dayFloor)continue;
    options.push({to,plan,charge,cost,bid,net,key:[from,to,cost,plan.cost,bid.key].join('/')});
  }
  return options.sort((a,b)=>b.net-a.net)[0]??null;
}
function move(s,e,w,offer){
  const r=w.recovery;
  Fleet.launchFleetLeg(s,e,offer.plan);
  r.moves++;r.moveSpent+=offer.charge;r.idle=0;
  const msg='Moving empty to '+port(offer.to)+' · '+gt(offer.charge)+' against relocation authority. Recheck the board on arrival.';
  r.last=msg;status(s,w,msg);Fleet.report(s,e,msg,false);
  Accords.note(s,w.ship+' · '+msg);
}

function beginRecovery(s,w,e){
  w.recovery={moves:0,idle:0,moveSpent:0,start:s.day,until:w.takeover,spent:expenses(w),fuel:e.ship.fuel,income:0,
    success:0,partial:0,failed:0,last:''};
  delete w.takeover;
  w.ready=false;w.blockedSince=0;w.snooze=0;w.reviewDay=s.day;
  status(s,w,'Route lost. HQ is checking local freight for '+w.captain+'.');
}
function bookRecovery(s,w,e,offer){
  if(offer.pair&&!Returns.reserve(s,w,offer.pair)){
    status(s,w,'Return freight no longer available.',true);return false;
  }
  Fleet.launchReplacement(s,e,offer);
  w.recovery.idle=0;
  w.recovery.income+=e.ship.activeContract.advance;
  status(s,w,offer.contract.type+' to '+port(offer.plan.to)+' · '+gt(offer.payout)+' full pay.');
  return true;
}
export function settled(s,e,result,paid){
  const w=s.accords.watch,r=w.recovery;
  r.income+=Math.max(0,paid-(e.ship.activeContract.advance??0));
  r[result==='SUCCESS'?'success':result==='PARTIAL'?'partial':'failed']++;
  r.last='Day '+s.day+' · '+port(e.ship.location)+' · '+result.toLowerCase()+' · '+gt(paid)+' gross.';
  status(s,w,r.last);
  Accords.note(s,w.ship+' · replacement job · '+r.last);
}
export function recoveryNet(w){
  const r=w.recovery;
  return r.income-(expenses(w)-r.spent)-Math.max(0,r.fuel-w.endFuel)*w.rate;
}
function seek(s,w,e){
  const q=recoveryView(s);
  if(q.offer&&q.automatic)return bookRecovery(s,w,e,q.offer);
  if(q.relocation&&q.automatic)return move(s,e,w,q.relocation);
  if(!q.offer)w.recovery.idle++;
  else w.recovery.idle=0;
  const msg=q.relocation?'Approval needed · move to '+port(q.relocation.to)+' for '+gt(q.relocation.charge)+' of allowance.':q.issue||'Approval needed · '+q.offer.contract.type+' to '+port(q.offer.plan.to)+' · expected '+gt(q.offer.expected)+'.';
  if(((q.offer||q.relocation)&&!w.note.startsWith('Approval needed'))||s.day>=w.reviewDay+7)w.reviewDay=s.day;
  status(s,w,msg,true);
}

function restriction(s,e,l){
  const o=e.orders,ship=e.ship;
  if(!ship.captain?.isFit)return 'Appoint a fit captain in Fleet.';
  if(o.authority==='approval')return 'Grant sector or independent authority in Fleet.';
  if(!focusAccepts(o.focus,'Freight')||!canFlyContract(ship,'Freight'))return 'Allow freight on a suitable ship.';
  if(o.authority==='sector'&&[l.from,buyer(l.id)].some(p=>systemById[p].region!==(o.workRegion??systemById[ship.location].region)))
    return 'Outside the captain’s sector.';
  if(s.fleetView(e).getCargoCapacity()<l.qty)return 'Needs room for '+l.qty+' units.';
  return safetyBlocker(e.crew,ship,{type:'Freight',risk:30},s.day)||null;
}
export function lostLane(s){
  const a=s.accords;
  if(a.deal||a.watch||a.order)return null;
  return Object.keys(a.lines).filter(id=>a.lines[id].award>s.day)
    .sort((x,y)=>a.lines[y].award-a.lines[x].award)[0]??null;
}
export function blocker(s,e,relief=false,hiring=0){
  const a=s.accords,l=ACCORDS[a.deal?.id??lostLane(s)];
  if(!l||(!relief&&a.watch)||a.order)return 'Finish the current order or assignment first.';
  if(!e)return 'Select a fleet ship.';
  if(s.getOtherRegularDuty(e.id)||s.getFrontierFreightAssignment(e.id)||s.getCrewRescueDuty(e.id)||
     (e.orders.dispatch&&!(e.orders.dispatch.mode==='hold'&&e.orders.dispatch.arrived))||e.orders.sendTo||e.ship.activeContract||e.ship.travelPlan||e.ship.laidUp)
    return 'Release the ship from its current orders first.';
  const staffing=!relief&&hiring>0&&e.orders.authority!=='approval'&&e.orders.staffing!=='manual';
  if(!a.deal)return Fleet.yardDutyBlocker(s,e)||Fleet.workBlocker(s,e,staffing)||
    (s.taskFleetFor(e.id)||s.getMiningAssignment(e.id)||s.getSurveyAssignment(e.id)?'Release current orders first.':
     systemById[e.ship.location].wild?'Dock at a trading port.':!e.ship.captain?.isFit?'Appoint a fit captain.':null);
  if(![l.from,buyer(l.id)].includes(e.ship.location))return 'Send to '+port(l.from)+' or '+port(buyer(l.id))+'.';
  return Fleet.yardDutyBlocker(s,e)||Fleet.workBlocker(s,e,staffing)||restriction(s,e,l);
}
export function action(s,op,entry,settings){
  const guard=s.guard();if(guard)return guard;
  const a=s.accords,w=a.watch,e=s.getFleetShip(entry);
  const fail=t=>s.say(t,false);
  if(!s.isFleetView&&op==='overhaul'&&w?.entry===entry)return s.serviceHull(entry,'overhaul');
  if(!s.isFleetView&&['relief','reliefWork','hireCover','cancelCover'].includes(op))return Cover.request(s,op,entry);
  if(!e||s.isFleetView)return fail('Ship no longer available.');
  if(op==='move'){
    if(!w?.recovery||w.entry!==entry)return fail('The assignment changed.');
    const next=recoveryView(s)?.relocation;
    if(!next||next.key!==settings?.key)return fail('Recheck the market and your relocation limits.');
    move(s,e,w,next);
    return s.say(w.note);
  }
  if(op==='book'){
    if(!w?.recovery||w.entry!==entry)return fail('The assignment changed.');
    const offer=recoveryView(s)?.choices.find(job=>job.key===settings?.key);
    if(!offer)return fail('That quote changed. Review today’s offer.');
    return bookRecovery(s,w,e,offer)?s.say(w.note):fail(w.note);
  }
  if(['stay','switch','withdraw'].includes(op)){
    if(w?.entry!==entry||!review(s))return fail('Recheck this route. The assignment changed.');
    if(op==='stay'){
      w.snooze=s.day+7;
      return s.say(Accords.note(s,w.captain+' will continue. Review again in seven days.'));
    }
    const offer=op==='switch'?alternative(s):null;
    if(op==='switch'&&(!offer||offer.key!==settings?.key))return fail('That job changed or is no longer available. The agreement is intact.');
    const result=Accords.action(s,'exit',w.id);
    if(!result.ok)return result;
    close(s,w,offer?'Left for '+offer.contract.type+' to '+port(offer.plan.to)+'.':'Withdrew at '+port(e.ship.location)+'.');
    if(offer)Fleet.launchReplacement(s,e,offer);
    return s.say(offer?'Left the agreement. '+w.ship+' will hold at '+port(offer.plan.to)+' after this job.':'Left the agreement. '+w.ship+' is on hold.');
  }
  if(op==='release'&&w?.entry===entry){
    if(w.cover)return fail('Finish or cancel cover first.');
    if(e.ship.travelPlan){w.stop=true;return s.say('Releasing on arrival. The ship will hold at that port.');}
    if(a.order&&!w.recovery)return fail('Wait for the reserved cargo to clear.');
    close(s,w,'Released at '+port(e.ship.location)+'.');
    return s.say(w.recovery?'Replacement search stopped. Ship holding at berth.':'Captain released. You retain the supply agreement.');
  }
  if(!settings||!valid(settings))return fail('Use whole Tallies within the displayed limits.');
  const {limit,repairs,threshold,floor,search}=settings;
  const {fallback=w?.fallback??'review',minimum=w?.minimum??0,odds=w?.odds??65,emptySafe=w?.emptySafe??false,civilian=w?.civilian??false}=settings;
  if(!['auto','review','hold'].includes(fallback)||!amount(minimum,100000)||!amount(odds,100)||typeof emptySafe!=='boolean'||typeof civilian!=='boolean')
    return fail('Check replacement orders, minimum net and success percentage.');
  const {hireOnJob=w?.hireOnJob??false,hiring=w?.hiring??0,pairMode=w?.pairMode??'off',secure=w?.secure??false}=settings;
  if(typeof hireOnJob!=='boolean'||!amount(hiring,100000)||!['off','prefer','require','best'].includes(pairMode)||typeof secure!=='boolean')
    return fail('Check the hiring allowance and return freight policy.');
  const {moveAfter=w?.moveAfter??0,moveCap=w?.moveCap??0}=settings;
  if(![0,3,7,14].includes(moveAfter)||!amount(moveCap,100000))return fail('Check relocation days and allowance.');
  const {topUp=w?.topUp??false,depots=w?.depots??false,dayFloor=w?.dayFloor??0,payback=w?.payback??0,flexReturn=w?.flexReturn??false}=settings;
  if(typeof topUp!=='boolean'||typeof depots!=='boolean'||!amount(dayFloor,100000)||![0,7,14,28].includes(payback)||typeof flexReturn!=='boolean')
    return fail('Check the daily target, hiring cover and freight preference.');
  const config={limit,repairs,threshold,floor,search,moveAfter,moveCap,topUp,depots,dayFloor,payback,flexReturn:secure&&flexReturn,extra:settings.extra===true,fallback,minimum,odds,emptySafe,civilian,hiring,hireOnJob,pairMode,secure};
  if(op==='budget'&&w?.entry===entry){
    Object.assign(w,config);
    if(w.recovery)status(s,w,'HQ limits updated. Checking the next departure.');
    return s.say('Budget updated. Previous repairs still count toward this period.');
  }
  const lost=lostLane(s);
  if(op!==(lost?'redeploy':'assign'))return fail('Review the current assignment.');
  const issue=blocker(s,e,false,hiring);if(issue)return fail(issue);
  const captain=e.ship.captain;
  const next=a.watch={id:lost??a.deal.id,entry,ship:e.ship.name,captain:captain.name,person:identifyCrew(s,captain),
    ...config,start:s.day,window:s.day,used:0,hireUsed:0,stop:false,warning:false,note:'Checking the route next watch.'};
  for(const key of fields)next[key]=0;
  next.startFuel=e.ship.fuel;snapshot(s,next,e);
  delete e.ship.accordHold;
  e.orders.hold=false;e.orders.dispatch=null;e.jobOffers=[];
  if(a.lastWatch?.entry===entry&&a.lastWatch.window+28>s.day){
    next.used=a.lastWatch.used;
    next.window=a.lastWatch.window;next.hireUsed=a.lastWatch.hireUsed;
  }
  if(lost){
    next.takeover=a.lines[lost].award;
    beginRecovery(s,next,e);snapshot(s,next,e);
    // Reissuing the same search must not grant a second relocation budget.
    const last=a.lastWatch;
    if(last?.id===lost&&last.entry===entry&&last.recovery?.until===next.recovery.until){
      next.recovery.moves=last.recovery.moves;
      next.recovery.moveSpent=last.recovery.moveSpent;
    }
    return s.say(Accords.note(s,captain.name+' is seeking replacement work aboard '+next.ship+'.'));
  }
  return s.say(Accords.note(s,captain.name+' took the '+firms[next.id].name+' agreement aboard '+next.ship+'.'));
}

// A regional buyer pays the plant for its product and escrows the
// captain's delivery fee. The ship cannot use that fee to fund departure.
const fee=n=>900+n*130;
function tender(l){
  return {id:'FG-accord-'+l.id,origin:l.from,type:'Freight',payout:0};
}
export function refund(s,w,n){
  Funds.quote(s,tender(ACCORDS[w.id])).change(n);
}
function returnLoad(s,e,w,days){
  const l=ACCORDS[w.id],from=buyer(w.id),good=l.returnGood;
  if(!STATION_TRADE[l.from].needs.includes(good)||!w.ready)return false;
  const origin=s.market.stations[from][good],dest=s.market.stations[l.from][good];
  const qty=Math.floor(Math.min(24,s.fleetView(e).getCargoCapacity(),origin.stock,
    normalStock(l.from,good)+18-dest.stock));
  if(qty<8)return false;
  const goods=quote(s,from,good,qty,'buy').total;
  const c=tender(l);c.payout=goods+fee(qty);
  const q=Funds.quote(s,c);
  if(q.blocked)return false;
  q.change(-c.payout);
  origin.stock-=qty;
  const firm=s.firmBooks[w.id];firm.cash+=goods;firm.sales+=goods;
  if(s.ship.location===from&&!s.ship.travelPlan)see(s,from);
  w.returning={qty,goods,fee:fee(qty),due:s.day+days+2};
  return true;
}
function complete(s,e,w){
  const a=s.accords,o=a.order;
  if(!o||o.carrier!==e.id||e.ship.location!==buyer(w.id))return;
  if(s.day>o.due){Accords.abandon(s,'Delivery late.');return;}
  if(o.delay>s.day){
    return status(s,w,'Manifest held to day '+o.delay+'. Appeal in Market or wait.');
  }
  Accords.finishOrder(s,o);
  Fleet.earn(s,e,o.pay);
  w.outbound+=o.pay;w.delivered++;w.ready=true;
  if(w.cover?.entry===e.id){w.cover.delivered=true;w.cover.income+=o.pay;w.relieved++;}
  serviceExperience(s,s.fleetView(e),'supplies');
  status(s,w,'Delivered for '+gt(o.pay)+'. Preparing to return.');
  Fleet.report(s,e,w.note,false);
}
function loadReserved(s,w,e,view){
  const p=w.pair;
  if(p.loaded||e.ship.location!==p.from)return status(s,w,'Awaiting reserved return.',true);
  const wait=t=>status(s,w,'Return due day '+p.due+' · '+t,true);
  if(!Returns.allowed(s,e,p.from,p.to)||view.getCargoCapacity()<p.qty)return wait('Check cargo space, crew and freight orders.');
  const plan=Fleet.planFleetLeg(s,e,p.to,laneDays(systemById[p.from],systemById[p.to]),null,
    {reserveFloor:reserveFor(s,w)});
  if(plan.blocker)return wait(plan.blocker);
  if(plan.cost>w.limit||s.company.cash-plan.cost<reserveFor(s,w))return wait('Departure above limits.');
  if(s.day+plan.days>p.due){
    Returns.cancel(s,w);
    return status(s,w,'Cannot meet return deadline. Stock released and buyer refunded.',true);
  }
  Returns.collect(s,w);
  Fleet.launchFleetLeg(s,e,plan);
  status(s,w,'Carrying '+p.qty+' '+GOODS[p.good].short+' back to '+port(p.to)+' for '+gt(p.fee)+'.');
}
function finishReserved(s,w,e){
  const p=w.pair;
  const pay=Returns.deliver(s,w);
  if(pay){
    Fleet.earn(s,e,pay);
    if(w.recovery)w.recovery.income+=pay;
    else {w.returns+=pay;w.paid++;}
    serviceExperience(s,s.fleetView(e),'returns');
  }
  const msg=pay?'Delivered '+p.qty+' '+GOODS[p.good].short+' to '+port(p.to)+' · '+gt(pay)+' on return.':
    'Late return. Freight fee refunded.';
  if(w.recovery)w.recovery.last='Day '+s.day+' · '+msg;
  status(s,w,msg);
  Accords.note(s,e.ship.name+' · '+msg);
}
export function arrived(s,e){
  if(!assigned(s,e))return;
  const a=s.accords,w=a.watch,l=ACCORDS[w.id];
  if(w.pair?.loaded&&e.ship.location===w.pair.to)finishReserved(s,w,e);
  if(w.recovery){snapshot(s,w,e);return reconcile(s);}
  if(e.ship.location===buyer(w.id))complete(s,e,w);
  if(e.ship.location===l.from){
    const job=w.returning;
    if(job){
      receiveStock(s,l.from,l.returnGood,job.qty);
      if(s.day<=job.due){
        if(w.cover?.entry===e.id)w.cover.income+=job.fee;
        Fleet.earn(s,e,job.fee);w.returns+=job.fee;w.paid++;
        serviceExperience(s,s.fleetView(e),'returns');
        Accords.note(s,e.ship.name+' · delivered '+job.qty+' '+GOODS[l.returnGood].short+' to '+port(l.from)+' · '+gt(job.fee)+'.');
      }else{
        refund(s,w,job.fee);
        Accords.note(s,e.ship.name+' · late return. Freight fee refunded.');
      }
      delete w.returning;
    }
    if(w.ready)w.cycles++;
    w.ready=false;
    if(w.cover?.entry===e.id)return Cover.finish(s,w,w.cover.delivered?'Delivered and returned.':'Returned without payment.');
    status(s,w,'At '+port(l.from)+' · '+gt(net(w))+' net to date.');
  }
  if(w.stop&&!a.order)close(s,w,'Released on arrival.');
  else reconcile(s);
}
export function run(s,e,view){
  const a=s.accords,w=a.watch,l=ACCORDS[w.id],ship=e.ship;
  const hold=t=>status(s,w,t,true);
  const standby=w.cover&&e.id===w.entry;
  if(ship.yardWork)return;
  if(w.recovery&&w.fallback==='hold')return hold('Replacement search paused by HQ.');
  if(e.orders.hold&&standby)return;
  if(e.orders.hold)return hold('Holding on your orders. Resume in Fleet.');
  if(!ship.captain?.isFit||ship.captain.personnelId!==captainFor(w,e)){
    if(standby)return;
    return hold('Waiting for the assigned captain.');
  }
  if(a.order?.carrier===e.id){
    complete(s,e,w);
    if(a.order)return;
    if(w.stop)return close(s,w,'Released after delivery.');
  }
  const here=ship.location,loading=here===l.from;
  if(!w.recovery&&!loading&&here!==buyer(w.id))return close(s,w,'Outside the supply lane.');
  if(!w.recovery&&!standby&&loading&&!bound(s,w,e))return close(s,w,'Supply duty ended.');
  const reserve=reserveFor(s,w);
  if(!standby&&!w.cover&&w.hiring&&!view.captainRepair(35,0,[])){
    const reason=Fleet.reliefHire(s,e,w,reserve);
    if(reason)return hold(reason);
  }
  const spare=Math.max(0,Math.min(s.company.cash-reserve,Fleet.fundsToday(s,e)));
  const allowance=Math.min(spare,Math.max(0,w.repairs-w.used));
  const fix=view.captainRepair(w.threshold,allowance,[]);
  if(fix){
    const points=Math.min(fix.points,w.threshold-fix.condition);
    if(points){
      const bill=points*fix.rate;
      scheduleRepairs(ship,s.day,points,[fix.system]);
      Fleet.operatingSpend(s,e,bill,'repair');
      fitRepair(s,here,bill);s.recordCaptainRepair(bill);w.used+=bill;
      if(standby)return;
      return status(s,w,'Repairing '+fix.system+' · '+gt(bill)+'.');
    }
    if(!standby&&(fix.condition<35||ship.integrity<35))return hold('Unsafe to depart. Raise the repair budget or restore cash above reserve.');
  }
  if(standby)return;
  if(w.pair)return loadReserved(s,w,e,view);
  if(w.recovery)return seek(s,w,e);
  const issue=restriction(s,e,l)||Fleet.workBlocker(s,e);
  if(issue)return hold(issue);
  const to=loading?buyer(w.id):l.from;
  if(loading){
    if(s.day<a.deal.open)return status(s,w,'Waiting for pickup day '+a.deal.open+'.'+(fix?' Repairs deferred within limits.':''));
    if(a.rival?.id===w.id)return hold('Waiting for the replacement shipment to arrive.');
    if(!companyCanPost(s,w.id,'Freight'))return hold('Buyer has suspended freight orders.');
    if(standingWith(s,ownerOf(s,to))<25)return hold('We need 25 faction standing to collect.');
    const short=Accords.contractPay(s,l)+TERMS.reserve-s.firmBooks[w.id].cash;
    if(short>0)return hold('Buyer needs '+gt(short)+' more to fund the lot and keep its reserve.');
    if(s.market.stations[here][l.good].stock<l.qty)return hold('Source short of '+GOODS[l.good].short+'.');
  }
  const stock=loading?quote(s,here,l.good,l.qty,'buy').total:0;
  const cap=Math.min(spare,w.limit);
  if(stock>cap)return hold('Stock needs '+gt(stock)+' above reserves. Review departure and daily limits.');
  const plan=Fleet.planFleetLeg(s,e,to,laneDays(systemById[here],systemById[to]),null,
    {extraCost:stock,reserveFloor:reserve});
  if(plan.blocker)return hold(plan.blocker);
  if(plan.days>19)return hold('Voyage too long for the supply window.');
  if(stock+plan.cost>cap)return hold('Departure needs '+gt(stock+plan.cost)+' above reserves. Review limits.');
  if(loading&&w.secure&&!w.cover){
    const back=view.returnLeg({origin:here,destination:to});
    const pair=Returns.find(s,e,w,plan,back);
    if((!pair||!Returns.reserve(s,w,pair))&&!w.flexReturn)return hold('Waiting for funded return freight before collection.');
  }
  if(loading){
    s.market.stations[here][l.good].stock-=l.qty;
    if(s.ship.location===here&&!s.ship.travelPlan)see(s,here);
    Fleet.operatingSpend(s,e,stock,'tradeBuy');
    if(w.cover)w.cover.departed=true;
    const job=Accords.issue(s,w.id,stock,plan.days,e.id);
    status(s,w,'Carrying '+l.qty+' '+GOODS[l.good].short+' to '+port(to)+' by day '+job.due+'.');
  }
  Fleet.launchFleetLeg(s,e,plan);
  if(loading&&w.extra&&Fleet.bookOnWay(s,e,l.qty)){
    w.extraLeg=true;
    const c=ship.activeContract;
    w.note+=' Spare hold · '+c.cargoUnits+' units for up to '+gt(c.backload)+'.';
  }
  if(!loading){
    const search=w.search&&e.orders.backload!=='off';
    const civic=search&&returnLoad(s,e,w,plan.days);
    const paid=civic||search&&Fleet.bookOnWay(s,e);
    if(!paid)w.empty++;
    status(s,w,paid?'Return to '+port(to)+' · '+gt(w.returning?.fee??ship.activeContract.backload)+' on delivery.':
      (search?'No eligible load. ':'')+'Returning empty to '+port(to)+'.');
  }
  Fleet.report(s,e,w.note,false);
}
