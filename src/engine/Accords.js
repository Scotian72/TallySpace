import {bargain,practice} from './Professions.js';
import {schedule,SCHEDULES,pickupThrough} from '../data/accords.js';
import * as Duty from './AccordDuty.js';
import {SUPPLY_LINES, ACCORDS, TERMS as T} from '../data/accords.js';
import {GOODS} from '../data/trade.js';
import {COMPANY_BY_ID as firms} from '../data/companies.js';
import {FACTIONS, FACTION_IDS} from '../data/factions.js';
import {systemById, laneDays} from '../data/systems.js';
import {formatTallies as gt} from '../currency.js';
import {standingWith,ownerOf,changeFaction} from './Factions.js';
import {companyCanPost} from './CompanyMarket.js';
import {buyBlocker,buy,quote,settleCargoSale,receiveStock,see} from './Trade.js';
import {landingCosts} from './BondedTrade.js';
import {hashString} from './Appearance.js';
import {coverBids,industrialAction} from './PowerIndustry.js';
import {addHeat} from './Work.js';

const label=id=>firms[id].name;
const home=id=>firms[id].home;
const port=id=>systemById[id].short;
const owner=(s,id)=>ownerOf(s,home(id));
const valid=id=>typeof id==='string'&&Object.hasOwn(ACCORDS,id);
const nat=(x,max=1e12)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
const pick=(s,key)=>hashString(s.market.rng.seed+'|accords|'+key)%100;
const qtyOut=l=>Math.max(1,Math.floor(l.qty/4));
const opponents=new Set(SUPPLY_LINES.map(l=>l.rival));
const clear=(s,id)=>companyCanPost(s,id,'Freight');
export function initial(){
  return {watch:null,lastWatch:null,lines:{},influence:{},order:null,rival:null,deal:null,defence:null,sanction:null,
    accepted:0,refused:0,lost:0,supplements:0,sabotage:0,receipts:0,cost:0,fees:0,reports:[]};
}
export function load(raw,s){
  const a=initial(),day=s.day;
  if(!raw)return a;
  const future=(x,n)=>nat(x,day+n)&&x>day;
  for(const {id} of SUPPLY_LINES){
    const b=raw.lines?.[id];
    if(b)a.lines[id]={won:nat(b.won,day)?b.won:0,missed:nat(b.missed,day)?b.missed:0,
      next:nat(b.next,day+T.period)?b.next:0,trust:nat(b.trust,8)?b.trust:0};
    if(future(b?.award,T.duration+T.period)&&a.lines[id].next<=b.award)a.lines[id].award=b.award;
    if(a.lines[id]?.award&&/^CD-[1-9]\d*$/.test(b.operator)&&/^FS-[1-9]\d*$/.test(b.vessel))
      Object.assign(a.lines[id],{operator:b.operator,vessel:b.vessel});
  }
  for(const id of FACTION_IDS)if(nat(raw.influence?.[id],12))a.influence[id]=raw.influence[id];
  for(const field of ['receipts','fees','cost','accepted','refused','lost','supplements'])if(nat(raw[field]))a[field]=raw[field];
  const d=raw.deal,o=raw.order,r=raw.rival,b=raw.defence,x=raw.sanction;
  if(valid(d?.id)&&future(d.until,T.duration+T.period)&&nat(d.open,d.until)&&d.open>day-schedule(d).window&&nat(d.strikes,1)&&!a.lines[d.id]?.award){
    a.deal={id:d.id,until:d.until,open:d.open,strikes:d.strikes};
    if(d.plan===schedule(d).key)a.deal.plan=d.plan;
    if(d.asked===d.open)a.deal.asked=d.asked;
  }
  if(validTicket(o)&&!a.lines[o.id]?.award&&nat(o.due,day+24)&&o.due>=day&&(!a.deal||a.deal.id===o.id))
    a.order={id:o.id,pay:o.pay,cost:o.cost,due:o.due,delay:nat(o.delay,o.due+3)?o.delay:0};
  if(a.order&&o.plan){a.order.plan=o.plan;a.order.index=o.index;}
  a.watch=Duty.read(raw.watch,s,true);
  a.lastWatch=Duty.read(raw.lastWatch,s,false);
  if(a.watch&&a.deal&&(a.watch.id!==a.deal.id||a.watch.recovery||a.watch.takeover))a.watch=null;
  if(a.watch?.takeover&&a.lines[a.watch.id]?.award!==a.watch.takeover)delete a.watch.takeover;
  if(a.watch?.recovery&&a.watch.recovery.until>day&&a.lines[a.watch.id]?.award!==a.watch.recovery.until)a.watch=null;
  const c=a.watch?.cover;
  if(c&&(!c.departed&&(!a.deal||a.deal.open!==c.open)||c.firm&&c.departed&&
    (a.order?.id!==a.watch.id||o?.carrier!==c.entry||c.spent!==a.order.cost+c.fee||c.eta>a.order.due))){
    a.watch.ready=c.priorReady;a.watch.cover=null;
  }
  if(a.order&&o.carrier){
    if(!a.watch?.recovery&&(a.watch?.cover?.entry??a.watch?.entry)===o.carrier&&a.watch.id===o.id)a.order.carrier=o.carrier;
    else a.order=null;
  }
  if(validTicket(r)&&!r.plan&&r.pay===price(ACCORDS[r.id],false)&&future(r.due,24)&&r.id!==a.order?.id)
    a.rival={id:r.id,pay:r.pay,cost:r.cost,due:r.due};
  if(FACTION_IDS.includes(x?.sponsor)&&opponents.has(x.target)&&future(x.until,28))
    a.sanction={sponsor:x.sponsor,target:x.target,until:x.until};
  if(future(raw.sabotage,28))a.sabotage=raw.sabotage;
  if(FACTION_IDS.includes(b?.id)&&s.powers.pact?.id===b.id&&future(b.until,T.defence)&&nat(b.cap,5200)&&[0,2600,5200].includes(b.cap)
     &&nat(b.spent,5200)&&nat(b.next,b.until)&&nat(b.due,day+7))
    a.defence={id:b.id,until:b.until,cap:b.cap,spent:b.spent,next:b.next,due:b.due};
  if(Array.isArray(raw.reports))a.reports=raw.reports.filter(t=>typeof t==='string').slice(0,10).map(t=>t.slice(0,300));
  return a;
}
export function note(s,message){
  const list=s.accords.reports;
  list.unshift('Day '+s.day+' · '+message);
  list.length=Math.min(10,list.length);
  s.log(message);
  return message;
}
function charge(s,n){
  s.company.cash-=n;s.accords.fees+=n;s.trackFinance({otherExpense:n});
}
const empty=()=>({won:0,missed:0,next:0,trust:0});
const record=(s,id)=>s.accords.lines[id]??=empty();
function grant(s,f,n){
  const a=s.accords;
  a.influence[f]=Math.max(0,Math.min(12,(a.influence[f]??0)+n));
}
export function price(l,premium){
  return Math.round((2250+l.qty*GOODS[l.good].base*1.38)*(premium?1.28:1));
}
// Index the allowance to a standard two units per lane day, independent
// of the ship, its tank and any detours. Freeze the index only at loading.
function payout(l,p,index){
  const base=price(l,true);
  const days=Math.max(2,laneDays(systemById[l.from],systemById[home(l.id)]));
  const fuel=p.fuel?Math.min(Math.floor(base*.12),2*days*index):0;
  return {pay:base+Math.round(base*p.rate/100)+fuel,fuel};
}
const indexAt=(s,l)=>Math.min(200,s.fuelPriceAt(l.from));
export function contractPay(s,l){
  const d=s.accords.deal;
  return payout(l,schedule(d?.id===l.id?d:null),indexAt(s,l)).pay;
}
function validTicket(o){
  if(!valid(o?.id)||!nat(o.cost,18000)||!o.cost)return false;
  if(!o.plan)return [true,false].some(p=>o.pay===price(ACCORDS[o.id],p));
  const p=schedule(o);
  return p.key===o.plan&&nat(o.index,200)&&o.pay===payout(ACCORDS[o.id],p,o.index).pay;
}

export function negotiation(s){
  const a=s.accords,d=a.deal;
  if(!d)return null;
  const {id}=d,l=ACCORDS[id],book=s.firmBooks[id],line=a.lines[id]??empty();
  const current=schedule(d),index=indexAt(s,l),now=payout(l,current,index);
  const crew=s.activeCrew(),{speaker,bonus}=bargain(crew,crew.includes(s.ship.captain)?s.ship.captain:null);
  const standing=standingWith(s,owner(s,id));
  const blocker=d.open>=d.until?'All pickups are booked.':
    a.order||a.watch?.cover?'Clear the shipment or relief booking first.':
    d.asked===d.open?'Already negotiated this pickup. Try again after collection.':
    !clear(s,id)||standing<25?'Freight suspended or standing below 25.':null;
  const competition=!!canReplace(s,l);
  const left=Math.ceil((d.until-d.open)/T.period);
  const funded=pay=>Math.min(left,Math.max(0,Math.floor((book.cash-T.reserve)/pay)));
  const options=[];
  for(const p of SCHEDULES){
    if(p.rate<current.rate||p.window<current.window||!p.fuel&&current.fuel||p===current)continue;
    const raise=p.rate-current.rate,fuel=p.fuel&&!current.fuel,flex=p.window>current.window;
    // Single concessions and a full package. Further rounds can add individual clauses.
    if(Number(!!raise)+Number(fuel)+Number(flex)>1&&!(p.fuel&&p.window>T.window&&p.rate))continue;
    const offer=payout(l,p,index),extra=offer.pay-now.pay;
    const pressure=Math.round(100*extra/price(l,true))+(flex?7:0);
    const thin=book.cash<T.reserve+offer.pay*3;
    const leverage=(line.trust-2)*4+Math.floor((standing-35)/3)+bonus*2-d.strikes*15;
    const short=book.cash<T.reserve+offer.pay;
    const accept=short?0:Math.min(95,Math.max(5,84+leverage-2*pressure-(thin?18:0)-(competition?6:0)));
    const lose=competition?Math.min(100-accept,Math.max(2,Math.round(pressure*1.35)-6-Math.floor(leverage/2)+(thin?10:0))):0;
    options.push({...p,...offer,funded:funded(offer.pay),extra,accept,lose,short,thin});
  }
  return {current,...now,left,funded:funded(now.pay),index,speaker,bonus,blocker,competition,options};
}
function renegotiate(s,id,key,open){
  const a=s.accords,d=a.deal,n=negotiation(s);
  const p=n?.options.find(x=>x.key===key);
  if(!p||d.id!==id||String(d.open)!==open||n.blocker)return s.say(n?.blocker||'Review the current pickup and terms.',false);
  const line=record(s,id);
  // A buyer's disposition is stable across save/load and alternative proposals.
  const roll=pick(s,'terms/'+id+'/'+d.open);
  d.asked=d.open;
  if(n.speaker)practice(n.speaker,'negotiation',4);
  let message;
  if(roll<p.accept){
    d.plan=p.key;a.accepted++;
    message='Accepted · '+gt(p.pay)+(p.fuel?' at today’s fuel price':' per lot')+' · '+p.window+' days to collect. Term unchanged.';
  }else if(roll>=100-p.lose){
    line.award=d.until;line.next=d.open;a.deal=null;a.lost++;
    const l=ACCORDS[id];
    if(a.watch?.id===id&&!a.watch.stop&&a.watch.fallback!=='hold')a.watch.takeover=d.until;
    Duty.reconcile(s);
    const bid=challenger(s,l);
    if(bid)award(s,l,line,bid,d.open,d.until);
    serviceAward(s,l,line);
    message='Refused · '+operatorName(s,l)+' won the remaining pickups through day '+(d.until-1)+'.';
  }else{
    a.refused++;
    message='Refused · your current terms stand. '+(p.short?'The higher price would breach the buyer’s reserve.':'No strike.');
  }
  return s.say(note(s,label(id)+' · '+message));
}
// Price the full positioning loop, including the empty leg home. Only a
// proven ship with a local berth may offer to replace the incumbent.
export const operatorName=(s,l)=>s.forge?.firms.find(f=>f.id===s.accords.lines[l.id]?.operator)?.name??label(l.rival);
export const bidPay=l=>Math.floor(price(l,true)*.94);
function quoteShip(s,l,f,b){
  const to=home(l.id),base=f.home;
  const h=f.spin.hulls.find(e=>e.id===b.id).ship;
  if(f.closed||b.sell||b.condition<60||h.cargoCapacity<l.qty||!s.laneOpen(l.from,to))return null;
  const travel=(x,y)=>laneDays(systemById[x],systemById[y]);
  const stop=base===l.from||base===to?base:[to,l.from].find(p=>systemById[base].connectedSystems.includes(p)&&s.laneOpen(base,p));
  if(!stop)return null;
  const leg=travel(l.from,to),extra=stop===base?0:travel(base,stop);
  const out=extra+(stop===to?leg:0),days=2*(leg+extra);
  const fuel=Math.ceil(days*h.dailyFuelConsumption);
  if(days>T.period||fuel>h.fuelCapacity)return null;
  const cost=quote(s,l.from,l.good,l.qty,'buy').total+fuel*s.fuelPriceAt(base)+240;
  const pay=bidPay(l);
  if(f.cash<cost+T.reserve||cost+days*b.pay>=pay)return null;
  return {f,b,ship:h.name,pay,cost,days,out,delivery:out+leg};
}
function challenger(s,l){
  if(!s.forge?.firms.length||!clear(s,l.id)||s.firmBooks[l.id].cash<bidPay(l)+T.reserve||
    s.market.stations[l.from][l.good].stock<l.qty)return null;
  let best=null;
  for(const f of s.forge.firms){
    if(!f.spin||f.closed||f.alliedUntil>=s.day)continue;
    for(const b of f.spin.boats){
      if(b.charter||b.won<4||b.won<2*b.lost||
        Object.values(s.accords.lines).some(x=>x.operator===f.id&&x.vessel===b.id))continue;
      const q=quoteShip(s,l,f,b);
      if(!q||Math.max(0,b.next-s.day)+q.out>=T.window)continue;
      const score=Math.round(100*b.won/(b.won+b.lost))+Math.min(8,Math.floor(b.won/8));
      if(!best||score>best.score)best={...q,score};
    }
  }
  return best;
}
function renewal(s,d){
  const q=challenger(s,ACCORDS[d.id]);
  if(!q)return null;
  const line=s.accords.lines[d.id],p=schedule(d);
  const target=80+4*line.trust-12*d.strikes-Math.floor(p.rate/2)-(p.fuel?3:0);
  return {...q,target,wins:q.score>target};
}
function award(s,l,line,q,open,until){
  if(open>=until)return false;
  Object.assign(line,{operator:q.f.id,vessel:q.b.id,next:open,award:until});
  q.f.spin.awards=(q.f.spin.awards??0)+1;
  const w=s.accords.watch;
  if(w?.id===l.id&&!w.stop&&w.fallback!=='hold')w.takeover=until;
  note(s,label(l.id)+' chose '+q.f.name+' · '+q.ship+' at '+gt(q.pay)+' per delivery through day '+(until-1)+'.');
  return true;
}
function dispatch(s,l,line){
  const f=s.forge.firms.find(x=>x.id===line.operator);
  const b=f?.spin?.boats.find(x=>x.id===line.vessel);
  if(!b||b.run||b.back||b.charter||b.next>s.day||!clear(s,l.id))return false;
  const q=quoteShip(s,l,f,b);
  if(!q||s.day+q.out>=line.next+T.window||s.firmBooks[l.id].cash<q.pay+T.reserve||
    s.market.stations[l.from][l.good].stock<l.qty)return false;
  reserve(s,l.id,q.pay);
  s.market.stations[l.from][l.good].stock-=l.qty;
  if(s.ship.location===l.from&&!s.ship.travelPlan)see(s,l.from);
  f.cash-=q.cost;f.expenses+=q.cost;b.expenses+=q.cost;
  b.offer=null;b.next=s.day+q.days;b.reason='Returning to '+port(f.home);
  b.charter={id:l.id,due:s.day+q.delivery,cost:q.cost,pay:q.pay};
  note(s,q.ship+' booked '+l.qty+' '+GOODS[l.good].short+' for '+label(l.id)+' · due day '+b.charter.due+'.');
  return true;
}
function settleCharters(s){
  for(const f of s.forge?.firms??[]){
    if(!f.spin||f.closed)continue;
    for(const b of f.spin.boats){
      const q=b.charter;
      if(!q||s.day<q.due)continue;
      const l=ACCORDS[q.id];
      produce(s,l);
      f.revenue+=q.pay;f.cash+=q.pay;f.won++;
      b.revenue+=q.pay;b.won++;b.jobs.Freight=(b.jobs.Freight??0)+1;
      const h=f.spin.hulls.find(e=>e.id===b.id).ship;
      h.integrity=h.compartments.hull=b.condition=Math.max(0,b.condition-2);
      h.jumps+=2;h.totalMissionsCompleted++;
      b.last={day:s.day,type:'Freight',to:home(q.id),success:true,paid:q.pay,cost:q.cost};
      f.spin.supplied=(f.spin.supplied??0)+1;
      note(s,f.name+' supplied '+label(q.id)+' · paid '+gt(q.pay)+'.');
      delete b.charter;
    }
  }
}

function serviceAward(s,l,line){
  if(s.day>=line.award){
    delete line.award;delete line.operator;delete line.vessel;
    note(s,label(l.id)+' reopened its supply lane.');
  }else if(s.day>=line.next){
    if(s.day>=line.next+T.window){
      line.next+=T.period;
      note(s,operatorName(s,l)+' missed collection for '+label(l.id)+'. No payment.');
    }else if(line.operator?dispatch(s,l,line):rivalLoad(s,l))line.next+=T.period;
  }
}
function produce(s,l){
  // The customer's plant uses the entire lot. Only finished output hits the public market.
  const b=s.firmBooks[l.id];
  b.wear=Math.max(0,b.wear-6);
  receiveStock(s,home(l.id),l.output,qtyOut(l));
}
function reserve(s,id,total){
  const book=s.firmBooks[id];
  book.cash-=total;book.overhead+=total;
}
function missed(s,id,reason){
  const a=s.accords,b=record(s,id);
  if(a.watch?.id===id)a.watch.missed++;
  b.missed++;b.trust=Math.max(0,b.trust-2);
  changeFaction(s,owner(s,id),-3);
  if(a.deal?.id===id&&++a.deal.strikes>=2){
    const until=a.deal.until;
    a.deal=null;
    reason+=' Two strikes ended exclusivity.';
    const l=ACCORDS[id],bid=challenger(s,l);
    if(bid)award(s,l,b,bid,Math.max(s.day,b.next),until);
  }
  note(s,label(id)+' · '+reason+' Lost two trust and faction standing.');
}
export function abandon(s,why){
  const a=s.accords,o=a.order,b=s.firmBooks[o.id];
  b.cash+=o.pay;b.overhead=Math.max(0,b.overhead-o.pay);
  a.order=null;
  missed(s,o.id,why+(o.carrier?' Buyer refunded. Shipment written off.':' Buyer refunded. Keep any remaining cargo.'));
}
function rivalBlock(s,l){
  const f=s.firmBooks[l.rival];
  if(!clear(s,l.rival))return 'Rival suspended or under embargo.';
  if(f.cash<T.reserve+900)return 'Rival lacks operating cash.';
  return null;
}
function canReplace(s,l){
  const a=s.accords,b=s.firmBooks[l.rival],pay=price(l,false);
  if(a.rival||rivalBlock(s,l)||!clear(s,l.id)||!s.laneOpen(l.from,home(l.id))||
     s.market.stations[l.from][l.good].stock<l.qty||s.firmBooks[l.id].cash<pay+T.reserve)return false;
  const cost=quote(s,l.from,l.good,l.qty,'buy').total+900;
  if(cost+T.reserve>b.cash||cost>=pay)return false;
  return {pay,cost};
}
function rivalLoad(s,l){
  const a=s.accords,bid=canReplace(s,l);
  if(!bid)return false;
  const {pay,cost}=bid;
  reserve(s,l.id,pay);reserve(s,l.rival,cost);
  s.market.stations[l.from][l.good].stock-=l.qty;
  if(s.ship.location===l.from&&!s.ship.travelPlan)see(s,l.from);
  const due=s.day+Math.max(2,laneDays(systemById[l.from],systemById[home(l.id)]));
  a.rival={id:l.id,due,pay,cost};
  note(s,label(l.rival)+' took the '+port(home(l.id))+' load. ETA day '+due+'.');
  return true;
}
function defenceDay(s){
  const a=s.accords,b=a.defence;
  if(!b)return;
  const id=b.id;
  if(s.powers.pact?.id!==id||s.day>=b.until||b.due&&s.day>b.due){
    if(b.due&&s.day>b.due)changeFaction(s,id,-6);
    note(s,FACTIONS[id].label+' defence treaty ended.'+(b.due&&s.day>b.due?' Unanswered call · standing lost.':''));
    a.defence=null;
    return;
  }
  if(s.day>=b.next&&!b.due){
    b.due=s.day+6;
    note(s,FACTIONS[id].label+' requests '+gt(T.aid)+' for its patrol fleet by day '+b.due+'.');
  }
  if(b.cap-b.spent<2600)return;
  for(const project of Object.values(s.outposts.projects)){
    if(!project.station?.threat)continue;
    const bid=coverBids(s,project).find(x=>x.id===id);
    if(!bid||bid.blocker||bid.fee>b.cap-b.spent)continue;
    if(industrialAction(s,'cover',id,project.port,bid.receipt).ok){
      b.spent+=bid.fee;
      note(s,FACTIONS[id].label+' sent a guard to '+port(project.port)+' · '+gt(bid.fee)+' · ETA day '+bid.eta+'.');
    }
  }
}
export function tick(s){
  const a=s.accords;
  if(!a||s.isFleetView)return;
  settleCharters(s);
  if(a.sanction?.until<=s.day){note(s,'Embargo lifted on '+label(a.sanction.target)+'.');a.sanction=null;}
  if(a.sabotage<=s.day)a.sabotage=0;
  const r=a.rival;
  if(r&&r.due<=s.day){
    const l=ACCORDS[r.id],b=s.firmBooks[l.rival];
    produce(s,l);b.cash+=r.pay;b.sales+=r.pay;
    note(s,label(l.rival)+' delivered '+l.qty+' '+GOODS[l.good].short+' to '+label(r.id)+' for '+gt(r.pay)+'.');
    a.rival=null;
  }
  for(const [id,line] of Object.entries(a.lines))if(line.award)serviceAward(s,ACCORDS[id],line);
  if(a.order&&s.day>a.order.due)abandon(s,'Deadline missed.');
  const d=a.deal;
  if(d){
    const l=ACCORDS[d.id];
    if(s.day>=d.until){
      note(s,label(d.id)+' · exclusive term completed. Any reserved shipment remains payable.');
      const bid=!a.order&&renewal(s,d);
      if(bid?.wins){
        const line=record(s,d.id);
        award(s,l,line,bid,s.day,s.day+T.duration);
        a.lost++;
        serviceAward(s,l,line);
      }
      a.deal=null;
    }else if(s.day>pickupThrough(d)){
      d.open+=T.period;
      record(s,d.id).next=d.open;
      if(standingWith(s,owner(s,d.id))<25||!clear(s,d.id)||s.firmBooks[d.id].cash<contractPay(s,l)+T.reserve||
        s.market.stations[l.from][l.good].stock<l.qty||!s.laneOpen(l.from,home(l.id))){
        note(s,label(d.id)+' cannot release this lot. Window waived without a strike.');
      }else {
        missed(s,d.id,'Collection window missed.');
        if(!rivalLoad(s,l))note(s,'No funded replacement. The plant received nothing.');
      }
    }
  }
  Duty.reconcile(s);
  defenceDay(s);
}

export function terms(s,id){
  if(!valid(id))return null;
  const a=s.accords,l=ACCORDS[id],b=a.lines[id]??empty(),f=owner(s,id),d=a.deal;
  const local=s.ship.location===l.from&&!s.ship.travelPlan;
  const buyer=s.firmBooks[id],pay=d?.id===id?contractPay(s,l):price(l,false);
  const status=standingWith(s,f),influence=a.influence[f]??0;
  const active=a.order?.id===id,leg=local?landingCosts(s,home(id)):null;
  const cost=local?quote(s,l.from,l.good,l.qty,'buy').total:0;
  const available=Math.max(b.next,d?.id===id?d.open:0);
  const locked=b.award?operatorName(s,l)+' has exclusivity through day '+(b.award-1)+'.':null;
  const block=locked??(a.order?'Finish or release the reserved order first.':
    d&&d.id!==id?'Your exclusive agreement covers a different buyer.':
    !local?'Load at '+port(l.from)+'.':available>s.day?'Next pickup on day '+available+'.':
    a.rival?.id===id?'A replacement is in transit.':
    status<25?'Needs 25 faction standing.':!clear(s,id)?'Buyer is suspended.':
    buyer.cash<pay+T.reserve?'Buyer cannot protect its operating reserve.':
    leg.closed||leg.days>19?'No timely direct route.':buyBlocker(s,l.good,l.qty));
  const offer=locked??(d||a.order?'Only one exclusive agreement and no unfinished orders.':
    b.trust<2?'Make two successful deliveries to earn trust.':
    status<35?'Needs 35 standing.':!clear(s,id)?'Buyer is suspended.':
    ![home(id),l.from].includes(s.ship.location)?'Visit either endpoint to sign.':null);
  const rival=s.firmBooks[l.rival];
  const risk=rivalBlock(s,l)?0:Math.min(60,Math.max(10,40-b.trust*3));
  const fuel=leg?s.getVoyageFuel(leg.days):0;
  return {l,b,f,active,local,pay,cost,leg,fuel,fuelValue:fuel*s.fuelPriceAt(l.from),block,offer,available,risk,influence,status,
    balance:buyer.cash,rivalCash:rival.cash,rivalBlock:rivalBlock(s,l),premium:contractPay(s,l),
    projected:leg?pay-cost-leg.running-leg.patrol-s.getDockFee(home(id)):null,
    challenge:d?.id===id?renewal(s,d):null,
    bonus:d?.id===id,output:qtyOut(l)};
}
export function notices(s){
  const a=s.accords;
  if(!a||s.isFleetView)return [];
  const {order:o,deal:d,defence:b}=a;
  const text=[];
  const check=Duty.review(s);
  const work=a.watch&&s.getFleetShip(a.watch.entry)?.ship.yardWork;
  if(work&&d&&!a.watch.cover&&d.open<d.until)text.push(a.watch.ship+' · yard until day '+work.readyDay+'. Cover pickup by day '+pickupThrough(d)+'.');
  if(a.watch?.recovery&&!a.watch.warning&&!s.getFleetShip(a.watch.entry)?.ship.travelPlan)
    text.push(a.watch.ship+' · '+a.watch.note);
  if(check?.alert)text.push(a.watch.captain+' · '+check.title+'. '+check.advice);
  else if(a.watch?.warning)text.push(a.watch.ship+' · '+a.watch.note);
  if(o&&!o.carrier)text.push(label(o.id)+' → '+port(home(o.id))+' by day '+o.due+(o.delay>s.day?' · paperwork held to day '+o.delay:''));
  if(!a.watch&&d&&s.day>=d.open)text.push(label(d.id)+' · collect at '+port(ACCORDS[d.id].from)+' by day '+pickupThrough(d));
  if(b?.due)text.push(FACTIONS[b.id].label+' · patrol aid due day '+b.due);
  return text;
}
// Both the flagship and the delegated captain reserve exactly one lot.
export function issue(s,id,total,days,carrier=null){
  const a=s.accords,d=a.deal,l=ACCORDS[id],line=record(s,id);
  const pay=d?contractPay(s,l):price(l,false);
  reserve(s,id,pay);a.cost+=total;
  line.next=d?(d.open+=T.period):s.day+T.period;
  const job=a.order={id,due:s.day+days+4,cost:total,pay,delay:0};
  if(d?.plan){job.plan=d.plan;job.index=indexAt(s,l);}
  if(carrier)job.carrier=carrier;
  if(d&&a.watch?.cover?.firm!==l.rival&&!rivalBlock(s,l)&&pick(s,'filing/'+id+'/'+s.day)<Math.min(60,Math.max(10,40-line.trust*3))){
    reserve(s,l.rival,900);
    job.delay=job.due-1;
  }
  return job;
}
export function finishOrder(s,o){
  const a=s.accords,line=record(s,o.id),f=owner(s,o.id);
  if(o.plan)a.supplements+=o.pay-price(ACCORDS[o.id],true);
  a.receipts+=o.pay;a.order=null;
  produce(s,ACCORDS[o.id]);
  line.won++;line.trust=Math.min(8,line.trust+1);
  grant(s,f,1);changeFaction(s,f,3);
}
export function action(s,op,id,key,open){
  const guard=s.guard();if(guard)return guard;
  const fail=t=>s.say(t,false),ok=t=>s.say(note(s,t));
  if(s.isFleetView||s.ship.travelPlan||s.currentSystem.wild)return fail('Dock at a trading port first.');
  const a=s.accords,d=a.deal,o=a.order,b=a.defence;
  if(op==='defend'&&!b&&s.powers.pact?.id===id&&FACTION_IDS.includes(id)){
    if(standingWith(s,id)<55||!s.powers.accounts[id].ships)return fail('Requires 55 standing and a partner fleet.');
    a.defence={id,until:s.day+T.defence,next:s.day+T.call,due:0,cap:0,spent:0};
    return ok(FACTIONS[id].label+' signed for 84 days. Automatic launch budget starts at zero.');
  }
  if(b&&id===b.id&&s.powers.pact?.id===id){
    if(op==='leave'){
      a.defence=null;
      changeFaction(s,id,b.due?-6:-1);
      return ok('Left the defence treaty. Booked guards finish their work.');
    }
    if(['manual','single','double'].includes(op)){
      b.cap={manual:0,single:2600,double:5200}[op];
      return ok('Total automatic guard budget set to '+gt(b.cap)+'. Checked daily.');
    }
    if(op==='aid'&&b.due&&s.company.cash>=T.aid){
      charge(s,T.aid);
      const fleet=s.powers.accounts[id];
      fleet.cash+=T.aid;fleet.sales+=T.aid;
      b.due=0;b.next=Math.min(b.until,b.next+T.call);
      changeFaction(s,id,2);grant(s,id,1);
      return ok('Paid '+gt(T.aid)+' to the patrol fleet. Gained one influence.');
    }
  }
  const q=terms(s,id);
  if(!q)return fail('No such agreement.');
  const {l,f}=q;
  if(a.watch&&!a.watch.recovery&&['load','pass','sign','drop','deliver'].includes(op))return fail('The captain controls this shipment.');
  if(op==='ask')return renegotiate(s,id,key,open);
  if(op==='sign'&&a.watch?.recovery)return fail('Release the replacement assignment before signing another agreement.');
  if(op==='sign'&&!q.offer){
    const open=Math.max(s.day,q.b.next);
    a.deal={id,open,until:open+T.duration,strikes:0};
    return ok('Exclusive supplier to '+label(id)+' · first collection day '+open+'.');
  }
  if(op==='exit'&&d?.id===id){
    if(a.watch?.cover)return fail('Cancel or finish relief cover before ending the agreement.');
    a.deal=null;
    const line=record(s,id);
    line.trust=Math.max(0,line.trust-1);
    changeFaction(s,f,-2);
    return ok('Exclusivity ended early. Any paid order remains due.');
  }
  if(op==='load'&&!q.block){
    const {total}=buy(s,l.good,l.qty);
    const job=issue(s,id,total,q.leg.days);
    return ok(label(id)+' reserved '+gt(job.pay)+'. Deliver by day '+job.due+'.'+
      (job.delay?' '+label(l.rival)+' filed a false claim. Papers clear on day '+job.delay+'.':''));
  }
  if(op==='pass'&&!q.b.award&&q.local&&!a.order&&!a.rival&&q.available<=s.day&&(!d||d.id===id)){
    if(!rivalLoad(s,l))return fail('No funded substitute can carry this lot.');
    const line=record(s,id);
    line.next=d?(d.open+=T.period):s.day+T.period;
    if(d)missed(s,id,'You surrendered the reserved window.');
    return s.say('Replacement booked. Track the delivery in Commercial relations.');
  }
  if(q.active){
    if(op==='drop'){abandon(s,'Order released.');return s.say('Order released. Keep the remaining goods.');}
    if(o.delay>s.day){
      if(op==='appeal'&&q.influence>=1)grant(s,f,-1);
      else if(op==='inspect'&&s.company.cash>=1200)charge(s,1200);
      else return fail('The claim clears on day '+o.delay+'.');
      o.delay=0;
      return ok('False claim dismissed. Delivery cleared.');
    }
    if(op==='deliver'&&s.day<=o.due&&s.ship.location===home(id)&&(s.market.hold[l.good]?.qty??0)>=l.qty){
      const receipt=settleCargoSale(s,l.good,l.qty,o.pay);
      finishOrder(s,o);
      return ok(label(id)+' paid '+gt(o.pay)+' · '+gt(receipt.profit)+' over cargo cost before travel. Produced '+
        q.output+' '+GOODS[l.output].short+' at '+port(home(id))+'.');
    }
  }
  if(d?.id===id){
    if(op==='embargo'&&owner(s,l.rival)&&!a.sanction&&q.influence>=T.hearings&&q.status>=50){
      grant(s,f,-T.hearings);
      a.sanction={target:l.rival,sponsor:f,until:s.day+28};
      changeFaction(s,owner(s,l.rival),-4);
      return ok(FACTIONS[f].label+' barred '+label(l.rival)+' from new work through day '+(a.sanction.until-1)+'. Existing shipments continue.');
    }
    if(op==='sabotage'&&!q.rivalBlock&&s.day>=a.sabotage&&s.company.cash>=1800){
      charge(s,1800);
      a.sabotage=s.day+28;
      if(pick(s,'sabotage/'+id+'/'+s.day)<35){
        changeFaction(s,f,-8);addHeat(s,12,'industrial sabotage');grant(s,f,-2);
        return ok('The inquiry traced the attempt to you. Lost standing and two influence. Heat rose by 12.');
      }
      s.firmBooks[l.rival].wear=100;
      return ok(label(l.rival)+' suspended until it pays for repairs. Existing contracts remain due.');
    }
  }
  return fail('Check the berth, funds, stock and current agreement.');
}
