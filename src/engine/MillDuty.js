// A captain buys local stock for a physical batch. The return is costed
// empty. Freight on the way home is optional upside, never assumed income.
import { dispatchBook } from './DispatchBook.js';
import * as Fleet from './Fleet.js';
import { buyers, recipe, readProcessing, recipeAt, productionCrew } from './Processing.js';
import { RECIPES } from '../data/processing.js';
import { systemById, laneDays } from '../data/systems.js';
import { FLEET_RULES } from '../data/shipyard.js';
import { focusAccepts } from '../data/companyWork.js';
import { quote, see } from './Trade.js';
import { marketRoute, marketCashflow } from './Demand.js';
import { reserveBalance } from './CashPlan.js';
import { fleetBerth } from './HullLifecycle.js';
import * as BoardFunds from './BoardFunds.js';
import * as Watches from './ShipCompanies.js';
import { formatTallies as money } from '../currency.js';

export const FLOORS=[0,1000,3000,6000,10000];
export const CAPS=[0,1000,3000,6000,12000];
export const TRACKS=['command','engineering','navigation','tactical'];
const validKind=k=>k==='best'||Object.hasOwn(RECIPES,k);
const safe=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export const available=s=>Math.max(FLEET_RULES.cashReserve,reserveBalance(s))+s.getWageArrears().total;
export const due=(s,e)=>Fleet.crewPay(s,e)+fleetBerth(s,e.ship);
export function normalize(o) {
  if(!FLOORS.includes(o.millFloor)) delete o.millFloor;
  if(!CAPS.includes(o.standbyLimit)) delete o.standbyLimit;
  if(!TRACKS.includes(o.subject)) delete o.subject;
}

export function load(raw,day,totals) {
  const m=raw.mill, data={};
  if(raw.idleBill?.day<=day && safe(raw.idleBill.day) && safe(raw.idleBill.cost))
    data.idleBill={day:raw.idleBill.day,cost:safe(raw.idleBill.cost)};
  if(!m || !validKind(m.kind) || !Object.hasOwn(systemById,m.home) || systemById[m.home].wild) return data;
  const order=readProcessing({order:m.batch},day).order;
  const away=!!m.away;
  const batch=!away && order?.port===m.home?order:null;
  data.mill={home:m.home,kind:m.kind,away,batch,stop:!!m.stop,
    note:typeof m.note==='string'?m.note.slice(0,220):'',
    income:Math.min(safe(m.income),totals.income),costs:Math.min(safe(m.costs),totals.costs)};
  const t=m.move;
  if(t && Object.hasOwn(systemById,t.from) && t.from!==m.home && safe(t.start) && t.start<=day && safe(t.cost)===t.cost){
    const base={from:t.from,start:t.start,cost:t.cost,fuel:safe(t.fuel),price:safe(t.price),
      costs:Math.min(safe(t.costs),totals.costs),income:Math.min(safe(t.income),totals.income),
      expected:Number.isSafeInteger(t.expected)?t.expected:0,days:safe(t.days)};
    if(safe(t.arrived) && t.arrived>=t.start && t.arrived<=day && Number.isSafeInteger(t.paid))
      data.mill.move={...base,arrived:t.arrived,paid:t.paid};
    else if(!batch && !away && t.arrived===0)
      data.mill.move={...base,arrived:0};
  }
  const i=m.intent;
  if(batch && i?.day===day && systemById[m.home].connectedSystems.includes(i.to)
    && Number.isSafeInteger(i.net) && safe(i.payout)>0)
    data.mill.intent={day,to:i.to,payout:i.payout,net:i.net};
  return data;
}

// Count consecutive idle watches only. Payroll and berth were already charged.
export function hitLimit(s,e) {
  if(e.orders.standbyLimit==null) return false;
  const last=e.idleBill;
  if(last?.day!==s.day) e.idleBill={day:s.day,cost:(last?.day===s.day-1?last.cost:0)+due(s,e)};
  return e.idleBill.cost+due(s,e)>e.orders.standbyLimit;
}

function complete(s,e,message) {
  const m=e.mill;
  const income=e.totals.income-m.income,costs=e.totals.costs-m.costs;
  e.totals.millIncome=(e.totals.millIncome??0)+income;
  e.totals.millCosts=(e.totals.millCosts??0)+costs;
  m.income=e.totals.income;
  m.costs=e.totals.costs;
  Fleet.report(s,e,message+' · '+money(income)+' paid · '+money(costs)+' spent · '+money(income-costs)+' net.');
}

function release(s,e,message) {
  complete(s,e,message);
  delete e.mill;
  delete e.idleBill;
}

export function set(s,e,key,value) {
  const o=e.orders;
  if(key==='subject'){
    if(!value) delete o.subject;
    else if(o.trainee && TRACKS.includes(value)) o.subject=value;
    else return s.say('Select a trainee and a trade.',false);
    return s.say(o.subject?'Apprenticeship · '+o.subject:'Usual lead training resumed.');
  }
  if(key==='millFloor'||key==='standbyLimit'){
    if(value==='') delete o[key];
    else if((key==='millFloor'?FLOORS:CAPS).includes(Number(value))) o[key]=Number(value);
    else return s.say('Choose a listed amount.',false);
    return s.say('Captain’s cost limits updated.');
  }
  if(!value || value==='off' || value==='discard'){
    if(!e.mill) return s.say('No processing order.',false);
    if(e.mill.away){
      e.mill.stop=true;
      return s.say('Stop processing after returning home.');
    }
    if(e.mill.batch && value!=='discard') return s.say('Paid materials are at the processor. Deliver them or choose Forfeit.',false);
    release(s,e,e.mill.batch?'Batch forfeited':'Processing ended');
    o.hold=true;
    return s.say('Processing ended. Holding here.');
  }
  if(!validKind(value)||e.mill) return s.say('End the current assignment first.',false);
  const issue=Fleet.workBlocker(s,e)||Fleet.yardDutyBlocker(s,e);
  if(issue || e.ship.travelPlan || e.ship.activeContract || (o.dispatch && !o.dispatch.arrived) || o.sendTo || s.getOtherRegularDuty(e.id)
    || s.getCrewRescueDuty(e.id)||s.getFrontierFreightAssignment(e.id)||s.getOutpostAssignment(e.id))
    return s.say(issue||'Release this ship from its current duty first.',false);
  if(o.authority==='approval'||!focusAccepts(o.focus,'Freight')) return s.say('Allow independent or sector freight first.',false);
  const home=e.ship.location;
  if(systemById[home].wild || !Object.keys(RECIPES).some(k=>(value==='best'||k===value)&&recipeAt(home,k)))
    return s.say('Send this ship to a matching processor first. Shipyards handle all recipes.',false);
  if(e.ship.maxCrew<3)return s.say('Processing freight needs three berths.',false);
  if(Fleet.fleetView(s,e).getCargoCapacity()<(value==='ore'||value==='food'?20:10)) return s.say('Needs room for the materials.',false);
  e.mill={home,kind:value,away:false,batch:null,stop:false,note:'Checking local bids next watch.',income:e.totals.income,costs:e.totals.costs};
  delete e.idleBill;
  o.hold=false;
  o.dispatch=null;
  e.jobOffers=[];
  return s.say('Processing based at '+systemById[home].short+'. The captain budgets for an empty return.');
}

function pause(s,e,reason){
  const m=e.mill;
  if(m.note!==reason) Fleet.report(s,e,reason,false);
  m.note=reason;
  if(hitLimit(s,e)){
    if(!m.batch && !m.away){
      release(s,e,'Standby limit reached. Returning to ordinary orders');
      return;
    }
    e.orders.hold=true;
    Fleet.report(s,e,'Standby limit reached. Review the paid load or return trip. Wages continue.');
  }
}

// Recheck stock, capacity, buyer cash, crew, lane and daily limits at pickup.
export function best(s,e,v,book=null){
  const {mill:m,orders:o,ship}=e;
  const port=m.home, room=v.getCargoCapacity(), floor=available(s);
  const {lead,bonus}=productionCrew(v);
  let conflict=null;
  let best=null,reason='No buyer clears the empty-return margin and risk limits.';
  if(v.activeCrew().length<3)return {reason:'Processing requires three fit crew.'};
  if(!lead)return {reason:'No fit production lead.'};
  for(const kind of (m.batch?[m.batch.kind]:m.kind==='best'?Object.keys(RECIPES):[m.kind])){
    if(!recipeAt(port,kind))continue;
    for(const lots of (m.batch?[m.batch.lots]:[3,1])){
      const r=recipe(kind,lots);
      if(!m.batch && (room<r.input || s.market.stations[port][kind].stock<r.input))continue;
      const p=m.batch||{port,kind,lots,start:s.day,lead:lead.name,bonus,
        basis:quote(s,port,kind,r.input,'buy').total,waitCost:r.days*(due(s,e)+Watches.wages(ship))};
      const upfront=m.batch?0:p.basis+r.fee;
      if(upfront>Fleet.fundsToday(s,e)||s.company.cash<floor+upfront){
        reason='Inputs and fee exceed the daily limit or cash reserve.';continue;
      }
      for(const j of buyers(s,p)){
        if(j.cargoUnits>room || v.activeCrew().length<j.requiredCrewMinimum ||
          !systemById[j.destination].connectedSystems.includes(port))continue;
        const offer=Fleet.evaluateOffer(s,e,v,j);
        if(!offer)continue;
        const job=offer.contract;
        const q=v.getContractEconomics(job);
        const plan=Fleet.planFleetLeg(s,e,j.destination,j.durationDays,null,{reserveFloor:floor});
        if(plan.blocker||plan.cost>Fleet.fundsToday(s,e)||s.company.cash-floor<plan.cost+upfront)continue;
        const back=v.returnLeg(job);
        if(back.fuel>v.getFuelCapacity())continue;
        const travel=q.margin-v.emptyReturnCost(job,q)-due(s,e)-Watches.wages(ship);
        const net=travel-p.basis-r.fee-p.waitCost;
        if(net<(o.millFloor??1000))continue;
        const price=book?.forecast(job,r);
        if(price?.issue){conflict=price.issue;continue;}
        // Real escrow always uses the posted rate. Rank competing loads at
        // the lower rate the captain might see after earlier deliveries.
        const adjusted=net-Math.round((job.payout-(price?.price??job.payout))*
          (q.chance+0.55*q.outcomes.partialChance)/100);
        if(adjusted<(o.millFloor??1000)){conflict='Company deliveries push the forecast below your minimum.';continue;}
        const score=adjusted/(r.days+q.days+back.back+1);
        if(!best || score>best.score)best={p,job,plan,net:adjusted,score,r,days:r.days+q.days+back.back+1};
      }
    }
  }
  return best||{reason:conflict?'HQ · '+conflict:reason};
}

// Dock services and arrivals finish first. Ready, paid cargo gets first call,
// then work in progress. Give specialists priority over flexible processors.
// Compare rates within those groups and rotate equal bids by watch.
export function coordinate(s,entries) {
  const book=dispatchBook(s);
  const ranked=entries.flatMap((e,index)=>{
    if(!s.fleet.includes(e)||!e.mill||e.orders.hold||e.ship.travelPlan||e.ship.activeContract)return [];
    const v=Fleet.fleetView(s,e), m=e.mill;
    const due=m.batch?m.batch.start+recipe(m.batch.kind,m.batch.lots).days:Infinity;
    const priority=m.batch?0:m.kind==='best'?2:1;
    const preferred=best(s,e,v);
    return [{e,v,due,priority,score:preferred.score??0,turn:(index+s.day)%entries.length}];
  }).sort((a,b)=>a.priority-b.priority || a.due-b.due || b.score-a.score || a.turn-b.turn);
  for(const {e,v} of ranked)run(s,e,v,book);
}

export function run(s,e,v,book=null) {
  const {mill:m,ship,orders:o}=e;
  if(o.hold)return;
  if(o.authority==='approval')return pause(s,e,'Captain needs permission to operate.');
  const floor=available(s);
  if(m.move && !m.move.arrived){
    if(ship.location===m.home)return arrived(s,e);
    const to=Fleet.nextHop(ship.location,m.home,(a,b)=>Fleet.fleetLaneOpen(s,ship,a,b));
    if(!to)return pause(s,e,'Transfer paused. No open passage to '+systemById[m.home].short+'.');
    const plan=Fleet.planFleetLeg(s,e,to,laneDays(systemById[ship.location],systemById[to]),null,{reserveFloor:floor});
    if(plan.blocker||plan.cost>Fleet.fundsToday(s,e)||s.company.cash-floor<plan.cost)
      return pause(s,e,plan.blocker||'Waiting for transfer funds.');
    Fleet.launchFleetLeg(s,e,plan);
    const paid=Fleet.bookOnWay(s,e);
    m.note='Moving via '+systemById[to].short+(paid?' with paid freight.':' empty.');
    Fleet.report(s,e,m.note,false);
    delete e.idleBill;
    return;
  }
  if(m.away){
    if(ship.location===m.home)return arrived(s,e);
    if(!systemById[ship.location].connectedSystems.includes(m.home))return pause(s,e,'Home lane unavailable. Review the route.');
    const days=laneDays(systemById[ship.location],systemById[m.home]);
    const plan=Fleet.planFleetLeg(s,e,m.home,days,null,{reserveFloor:floor});
    if(plan.blocker||plan.cost>Fleet.fundsToday(s,e)||s.company.cash-floor<plan.cost)
      return pause(s,e,plan.blocker||'Waiting for return funds.');
    Fleet.launchFleetLeg(s,e,plan);
    const paid=Fleet.bookOnWay(s,e);
    m.note=paid?'Booked return freight · '+money(ship.activeContract.backload)+' on full delivery.':'Returning empty. No eligible return freight.';
    Fleet.report(s,e,m.note,false);
    delete e.idleBill;
    return;
  }
  if(ship.location!==m.home)return pause(s,e,'Return to the home processor first.');
  const working=m.batch && s.day<m.batch.start+recipe(m.batch.kind,m.batch.lots).days;
  if(working && !book)return;
  const {p,job,plan,net,r,reason}=best(s,e,v,book);
  if(!job){
    if(working){
      m.note='Processing through day '+(m.batch.start+recipe(m.batch.kind,m.batch.lots).days)+' · '+reason;
      return;
    }
    if(book && !m.batch && s.processing.divert){
      const side=Fleet.overflowFreight(s,e,v,book,floor);
      if(side){
        delete e.idleBill;
        m.away=true;
        m.note='HQ · local freight to '+systemById[side.to].short+' · '+money(side.margin)+' estimated back empty.';
        Fleet.report(s,e,m.note,false);
        return;
      }
    }
    return pause(s,e,reason);
  }
  if(book){
    const launch=!!m.batch && !working;
    book.count(job,r,launch);
    if(!launch)m.intent={day:s.day,to:job.destination,payout:job.payout,net};
    if(working){
      m.note=r.name+' · ready day '+(p.start+r.days)+' · HQ expects '+systemById[job.destination].short+'.';
      return;
    }
  }
  delete e.idleBill;
  if(!m.batch){
    s.market.stations[m.home][p.kind].stock-=r.input;
    const route=marketRoute(s,m.home,p.kind);
    if(route)marketCashflow(s,route,m.home,p.basis);
    Fleet.operatingSpend(s,e,p.basis,'tradeBuy');
    Fleet.operatingSpend(s,e,r.fee,'otherExpense');
    if(s.ship.location===m.home)see(s,m.home);
    m.batch=p;
    m.note=(book?'HQ · '+systemById[job.destination].short+' · ':'')+p.lead+' · '+r.name+' · ready day '+(p.start+r.days)+' · '+money(net)+' estimated after empty return.';
  }else{
    BoardFunds.reserve(s,job,v);
    job.advance=0;
    job.production={...p,launch:s.day};
    Fleet.launchConsignedFreight(s,e,plan,job);
    delete m.intent;
    m.away=true;
    m.batch=null;
    m.note=r.name+' to '+systemById[job.destination].short+' · '+money(net)+' planned net.';
  }
  Fleet.report(s,e,m.note,false);
}

export function arrived(s,e) {
  const m=e.mill;
  if(!m || e.ship.location!==m.home)return;
  if(m.move && !m.move.arrived){
    m.move.arrived=s.day;
    m.move.paid=(e.totals.costs-m.costs)-(e.totals.income-m.income);
    m.note='New base. Reviewing live bids.';
    complete(s,e,'Relocated to '+systemById[m.home].short+' in '+(s.day-m.move.start)+' days');
    return;
  }
  if(!m.away)return;
  if(e.mill.stop){
    release(s,e,'Final processing trip home');
    e.orders.hold=true;
  }else{
    complete(s,e,'Processing round trip');
    e.mill.away=false;
    e.mill.note='Home. Reviewing the next batch.';
  }
}
