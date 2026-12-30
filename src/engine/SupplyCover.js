// One pickup at a time. The regular captain keeps the agreement and the
// payroll. Owned relief flies normal Fleet legs. Outside cover uses the
// carrier's actual account and the same buyer reservation as manual cargo.
import {ACCORDS,TERMS as T,pickupThrough} from '../data/accords.js';
import {COMPANIES,COMPANY_CARRIERS,COMPANY_BY_ID as firms} from '../data/companies.js';
import {systemById,laneDays} from '../data/systems.js';
import {formatTallies as gt} from '../currency.js';
import {quote,see} from './Trade.js';
import {companyCanPost} from './CompanyMarket.js';
import {standingWith,ownerOf} from './Factions.js';
import {hashString} from './Appearance.js';
import {identifyCrew} from './CrewRelations.js';
import {companyAccounts,creditTransfer} from './CompanyEconomy.js';
import * as Accords from './Accords.js';
import * as Duty from './AccordDuty.js';
import * as Fleet from './Fleet.js';

const valid=(v,max=1e7)=>Number.isSafeInteger(v)&&v>=0&&v<=max;

const bidder=(l,f)=>f&&f.id!==l.id&&f.regions.includes(systemById[l.from].region)&&
  (f.types.includes('Freight')||f.id==='marrow');
export function bids(s,w){
  const l=ACCORDS[w.id],to=firms[w.id].home;
  const days=Math.max(2,laneDays(systemById[l.from],systemById[to]));
  const stock=quote(s,l.from,l.good,l.qty,'buy').total;
  const pay=Accords.contractPay(s,l),list=[];
  for(const f of COMPANIES){
    if(!bidder(l,f)||!companyCanPost(s,f.id,'Freight'))continue;
    const account=companyAccounts(s,f.id);
    if(!account?.units)continue;
    const wear=account.wear;
    const expense=850+days*325+l.qty*29;
    if(account.cash<expense+T.reserve)continue;
    const risk=Math.min(35,Math.round(3+wear/5+(100-s.securityOf(to))/12));
    const fee=expense+Math.round(430+days*80+(f.tier==='local'?0:220)-wear*3);
    list.push({id:f.id,name:f.name,fee,expense,risk,days,stock,margin:pay-stock-fee});
  }
  return list.sort((a,b)=>a.fee-b.fee);
}
export function read(raw,s,w){
  if(!raw||!valid(raw.open,s.day+T.period)||raw.open<s.day-45||typeof raw.entry!=='string'||
    !valid(raw.start,s.day)||!valid(raw.spent)||!valid(raw.income))return null;
  const c={open:raw.open,start:raw.start,entry:raw.entry,spent:raw.spent,income:raw.income,
    resume:raw.resume===true,departed:raw.departed===true,delivered:raw.delivered===true,priorReady:raw.priorReady===true};
  if(raw.firm){
    const f=Object.hasOwn(firms,raw.firm)&&firms[raw.firm];
    if(typeof raw.firm!=='string'||!bidder(ACCORDS[w.id],f)||raw.entry!=='hire-'+raw.firm||!valid(raw.fee,12000)||!raw.fee||
       c.departed&&(!valid(raw.eta,s.day+24)||raw.eta<=s.day))return null;
    return {...c,firm:f.id,name:f.name,fee:raw.fee,eta:c.departed?raw.eta:0,arrival:valid(raw.arrival,s.day+24)?raw.arrival:raw.eta,failed:raw.failed===true};
  }
  const e=s.getFleetShip(c.entry);
  if(!e||e.id===w.entry||!valid(raw.person)||!valid(raw.fuel))return null;
  return {...c,name:e.ship.name,person:raw.person,fuel:raw.fuel};
}
// Earliest collection without cover, including the trip back and a loading watch.
export function pickupDay(s,e,readyDay){
  const d=s.accords.deal,from=ACCORDS[d.id].from,here=e.ship.location;
  if(here!==from&&!Fleet.fleetLaneOpen(s,e.ship,here,from))return null;
  const travel=here===from?0:1+s.fleetView(e).voyageDaysFor(from,laneDays(systemById[here],systemById[from]));
  return Math.max(d.open,Math.max(s.day+1,readyDay)+travel);
}
export function available(s,w){
  const a=s.accords,d=a.deal;
  return !!w&&!w.pair&&!w.cover&&!w.stop&&!a.order&&!w.returning&&d?.id===w.id&&d.open<d.until&&
    s.day<=pickupThrough(d)&&!s.getFleetShip(w.entry)?.ship.travelPlan;
}
export function blocker(s,w,e){
  if(!e||e.id===w.entry)return 'Choose another ship.';
  if(e.ship.location!==ACCORDS[w.id].from)return 'Send to '+systemById[ACCORDS[w.id].from].short+' first.';
  return Duty.blocker(s,e,true);
}
function note(s,w,t){
  w.note=t;w.warning=false;w.blockedSince=0;
  Accords.note(s,t);
}
export function request(s,op,key){
  const a=s.accords,w=a.watch,c=w?.cover;
  const fail=t=>s.say(t,false);
  if(!w)return fail('Assign the regular captain first.');
  if(op==='cancelCover'){
    if(!c||c.entry!==key)return fail('That cover has ended.');
    const ship=s.getFleetShip(c.entry)?.ship;
    if(c.departed&&(c.firm||ship?.travelPlan||a.order))return fail('Let the shipment finish first.');
    finish(s,w,'Released at berth.',false);
    return s.say(w.note);
  }
  if(!available(s,w))return fail('Wait until the current shipment clears.');
  const common={open:a.deal.open,start:s.day,priorReady:w.ready,spent:0,income:0,departed:false,delivered:false};
  if(op==='relief'||op==='reliefWork'){
    const e=s.getFleetShip(key),reason=blocker(s,w,e);
    if(reason)return fail(reason);
    w.cover={...common,resume:op==='reliefWork',entry:e.id,name:e.ship.name,person:identifyCrew(s,e.ship.captain),fuel:e.ship.fuel};
    e.orders.hold=false;e.orders.dispatch=null;delete e.ship.accordHold;e.jobOffers=[];
  }else if(op==='hireCover'){
    const b=bids(s,w).find(x=>x.id+'/'+x.fee+'/'+common.open===key);
    if(!b)return fail('The bid has changed. Review the new terms.');
    if(b.fee+b.stock>w.limit||s.company.cash-b.stock-b.fee<Duty.reserveFor(s,w))
      return fail('Stock and freight exceed the departure budget or cash reserve.');
    w.cover={...common,entry:'hire-'+b.id,firm:b.id,name:b.name,fee:b.fee,eta:0,failed:false};
  }else return fail('Unknown cover order.');
  w.ready=false;
  note(s,w,w.cover.name+' covering one pickup from day '+common.open+'.');
  if(s.day===pickupThrough(a.deal)){
    if(w.cover.firm)reconcile(s,w);
    else {
      const e=s.getFleetShip(w.cover.entry);
      Duty.run(s,e,s.fleetView(e));
    }
  }
  return s.say(w.note);
}
export function finish(s,w,reason,resume=true){
  const c=w.cover,e=s.getFleetShip(c.entry);
  if(ahead(s,c))Accords.abandon(s,'Relief lost.');
  if(w.returning){Duty.refund(s,w,w.returning.fee);delete w.returning;}
  if(e){
    const backToWork=c.resume&&resume&&!e.orders.hold&&e.ship.captain?.personnelId===c.person&&
      e.ship.location===ACCORDS[w.id].from&&!e.ship.travelPlan;
    e.orders.hold=!backToWork;
    if(backToWork){delete e.ship.accordHold;reason+=' Released for independent work.';}
    else e.ship.accordHold=true;
    const replacement=Math.max(0,c.fuel-e.ship.fuel)*s.fuelPriceAt(ACCORDS[w.id].from);
    c.spent+=replacement;w.reliefFuel+=replacement;
  }
  w.ready=c.priorReady;
  w.cover=null;
  w.lastCover=c.name+' · '+reason+' '+gt(c.income-c.spent)+' after cover costs, before regular ship costs.';
  note(s,w,w.lastCover);
}
const ahead=(s,c)=>s.accords.order?.carrier===c.entry;

export function reconcile(s,w){
  const c=w.cover,a=s.accords;
  if(!c)return;
  if(!c.departed&&(!a.deal||a.deal.open!==c.open))return finish(s,w,'Pickup window closed.');
  if(!c.firm){
    const e=s.getFleetShip(c.entry);
    if(!e||(!e.ship.travelPlan&&e.ship.captain?.personnelId!==c.person))
      finish(s,w,'Relief ship or captain unavailable.');
    return;
  }
  if(c.departed){
    if(!ahead(s,c))return finish(s,w,'Order lost.');
    c.eta=Math.max(c.arrival,a.order.delay);
    if(s.day<c.eta)return;
    if(c.failed){
      Accords.abandon(s,'Contractor failed to deliver.');
      return finish(s,w,'Cargo lost.');
    }
    const o=a.order;
    Accords.finishOrder(s,o);
    s.company.cash+=o.pay;s.trackFinance({income:o.pay});
    w.outbound+=o.pay;w.delivered++;w.hired++;c.income=o.pay;
    return finish(s,w,'Delivered to '+firms[w.id].name+'.');
  }
  if(s.day<c.open||a.order)return;
  const l=ACCORDS[w.id],to=firms[w.id].home;
  const b=bids(s,w).find(x=>x.id===c.firm);
  const wait=t=>{w.note=c.name+' · '+t;w.warning=true;};
  if(!b)return wait('Carrier unavailable. Change cover or wait.');
  if(!s.laneOpen(l.from,to)||a.rival?.id===w.id||!companyCanPost(s,w.id,'Freight')||
     standingWith(s,ownerOf(s,to))<25||s.firmBooks[w.id].cash<Accords.contractPay(s,l)+T.reserve||
     s.market.stations[l.from][l.good].stock<l.qty)return wait('Waiting for lane, goods or buyer funds.');
  const total=c.fee+b.stock;
  if(total>w.limit||s.company.cash-total<Duty.reserveFor(s,w))return wait('Needs '+gt(total)+' above reserves and within the departure limit.');
  s.company.cash-=total;s.trackFinance({tradeBuy:b.stock,otherExpense:c.fee});
  s.market.stations[l.from][l.good].stock-=l.qty;
  if(s.ship.location===l.from&&!s.ship.travelPlan)see(s,l.from);
  w.stock+=b.stock;w.hireStock+=b.stock;w.coverFees+=c.fee;c.spent=total;
  if(Object.hasOwn(COMPANY_CARRIERS,c.firm))creditTransfer(s,c.firm,c.fee-b.expense);
  else s.firmBooks[c.firm].cash+=c.fee-b.expense;
  const book=s.firmBooks[c.firm];
  if(book){book.sales+=c.fee;book.overhead+=b.expense;book.wear=Math.min(100,book.wear+3);}
  const o=Accords.issue(s,l.id,b.stock,b.days,c.entry);
  c.departed=true;c.arrival=s.day+b.days;c.eta=Math.max(o.delay,c.arrival);
  c.failed=hashString(s.market.rng.seed+'|cover|'+w.id+'|'+c.open+'|'+c.firm)%100<b.risk;
  note(s,w,c.name+' loaded for '+gt(total)+' · ETA day '+c.eta+'.');
}
