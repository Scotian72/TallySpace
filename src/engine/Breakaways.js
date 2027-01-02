// A breakaway has one cash book and a separate duty register for each title.
// Personnel live in CrewDepartures. Only their stable case IDs travel here.
import { marketRoute,marketAllowance,marketCashflow } from './Demand.js';
import { DEMAND_RULES } from '../data/demand.js';
import { GOODS,STATION_TRADE } from '../data/trade.js';
import { ACCORDS } from '../data/accords.js';
import { bidPay } from './Accords.js';
import { FORGE as R } from '../data/forge.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { SHIP_CLASSES } from '../data/shipyard.js';
import { systemById,laneDays } from '../data/systems.js';
import { openNeighbours,securityOf,fuelPriceOf } from './Reach.js';
import { hashString } from './Appearance.js';
import RNG from './RNG.js';
import CrewGenerator from './CrewGenerator.js';
import { effective,practice } from './Professions.js';
import { enrollCareer,careerAge } from './Campaign.js';
import { recordPosting } from './CrewCareer.js';
import { refreshShipMarket } from './Shipyard.js';
import { buildShip,designStats,tradeInValue } from './ShipBuilder.js';
import { newEntry,serializeFleet } from './Fleet.js';
import { wages as watchPay } from './ShipCompanies.js';
import * as Trade from './Trade.js';
import * as Funds from './BoardFunds.js';

export const boats=f=>f.spin?.boats??[f];
export const atSea=f=>boats(f).some(b=>b.run||b.back||b.charter);
const crewCase=(s,id)=>s.crewDepartures.cases.find(c=>c.id===id);
export const personnel=(s,b)=>b.team.map(id=>crewCase(s,id)?.person).filter(Boolean);
const hull=(f,b)=>f.spin.hulls.find(h=>h.id===b.id).ship;
const cap=(n,low,high)=>Math.min(high,Math.max(low,Math.round(n)));
const skills={Freight:'logistics',Survey:'research',Escort:'gunnery',Passenger:'hospitality',
  'Emergency Delivery':'piloting','Salvage Lead':'salvage'};
export const jobTypes=Object.keys(skills);
const labels={Survey:'Survey beacons',Escort:'Civilian convoy',Passenger:'Shift transfer','Salvage Lead':'Wreck recovery'};
const duties=(s,f,e)=>({
  id:e.id,team:[],pay:0,condition:e.ship.integrity,next:Math.max(s.day+1,f.next),
  run:null,offer:null,won:0,lost:0,beaten:0,revenue:0,expenses:0,repairs:0,
  jobs:{},last:null,reason:'Organizing watch'
});

export function recruit(s,firm,id,port,names){
  const rng=new RNG(hashString([s.rng.seed,'appointment',firm,id,s.day].join('|')));
  const generator=new CrewGenerator({...s.crewGenerator,rng});
  const pool=generator.generateUniqueBatch(4,names,port);
  const rank=c=>effective(c,'command')+effective(c,'navigation')*.4+Math.max(...Object.values(skills).map(k=>effective(c,k)))*.5-c.wage*.2;
  return pool.sort((x,y)=>rank(y)-rank(x))[0];
}

function employ(s,f,b){
  const ship=hull(f,b);
  const c=recruit(s,f.id,b.id,f.home,s.reservedCrewNames());
  enrollCareer(c,s.day);
  s.recordCrewDeparture(c,ship,'division');
  const r=s.crewDepartures.cases.find(r=>r.person===c);
  Object.assign(r,{outcome:'seconded',willing:false,settled:s.day,nextSearch:null});
  f.spin.workers.push(r.id);b.team.push(r.id);
  recordPosting(s,c,ship,'Hired to captain '+ship.name+' for '+f.name);
}
function payroll(s,f){
  let total=0;
  for(const b of boats(f)){
    const ship=hull(f,b);
    const named=b.team.reduce((sum,id)=>sum+(id===f.id?0:crewCase(s,id).person.wage),0);
    b.pay=named+R.wage*Math.max(0,ship.minCrew-b.team.length)+45+watchPay(ship);
    total+=b.pay;
  }
  f.spin.pay=total;
}

export function organize(s,f){
  if(!f.spin||f.spin.boats||f.closed)return;
  const list=f.spin.boats=f.spin.hulls.map(e=>duties(s,f,e));
  const workers=f.spin.workers.slice().sort((a,b)=>effective(crewCase(s,b).person,'command')-effective(crewCase(s,a).person,'command'));
  list[0].team.push(f.id);
  for(const b of list.slice(1)){
    if(workers.length)b.team.push(workers.shift());
    else employ(s,f,b);
  }
  for(const id of workers){
    const berth=[...list].filter(b=>b.team.length<hull(f,b).maxCrew).sort((a,b)=>a.team.length/hull(f,a).minCrew-b.team.length/hull(f,b).minCrew)[0];
    // Only old convoy saves may have more followers than berths.
    if(berth)berth.team.push(id);
    else{
      const r=crewCase(s,id);
      Object.assign(r,{outcome:'moved',nextSearch:s.day+21,willing:true,settled:s.day});
      f.spin.workers=f.spin.workers.filter(x=>x!==id);
    }
  }
  for(const b of list)for(const c of personnel(s,b))recordPosting(s,c,hull(f,b),
    (c===crewCase(s,b.team[0]).person?'Captain':'Watch')+' · '+f.name);
  f.spin.capex=0;
  f.spin.review=s.day+182;
  f.spin.baseline=f.revenue-f.expenses;
  f.spin.growth=0;
  // A loaded v3.7.69 convoy finishes its prepaid trip exactly once.
  if(f.run){list[0].run=f.run;list[0].next=f.next;}
  f.offer=null;f.run=null;
  payroll(s,f);
}

export function watch(s,b){
  const team=personnel(s,b);
  const best=k=>Math.max(0,...team.map(c=>effective(c,k)));
  const command=effective(team[0],'command');
  const marks=Object.fromEntries(jobTypes.map(type=>[type,best(skills[type])]));
  return {command,marks,engineer:best('engineering'),navigation:best('navigation'),negotiation:best('negotiation')};
}
function eligible(h,b,type){
  return Object.entries(CONTRACT_TYPES[type].requires??{}).every(([k,min])=>
    Math.min(b.condition,h.compartments?.[k]??0)>=min);
}

export function odds(s,f,b,q,w=watch(s,b)){
  return cap(40+w.command*.16+w.marks[q.type]*.33+w.navigation*.10+b.condition*.21
    +(f.alliedUntil>=s.day?5:0)-q.risk*.32,25,97);
}
export function claimed(s,origin,dest,type,good){
  return s.forge.firms.some(f=>!f.closed&&boats(f).some(b=>{
    const q=b.offer??b.run;
    return q&&q.origin===origin&&q.destination===dest&&(good?q.good===good:q.type===type);
  }));
}

// Freight grants cover transport only. On a scheduled industrial lane
// the receiving plant also purchases the goods from the actual supplier.
function purchase(s,q){
  if(!q.good)return null;
  const route=marketRoute(s,q.origin,q.good);
  if(route?.from!==q.origin||route.to!==q.destination)return null;
  const cost=q.cargoUnits*Math.ceil(GOODS[q.good].base*.7);
  return {route,cost,funded:marketAllowance(s,route,q.destination)>=cost+DEMAND_RULES.localPurchasesReserve};
}
export const cargoFunded=(s,q)=>purchase(s,q)?.funded!==false;
export function loadFreight(s,q){
  const order=purchase(s,q);
  if(order){
    marketCashflow(s,order.route,q.destination,-order.cost);
    marketCashflow(s,order.route,q.origin,order.cost);
  }
  s.market.stations[q.origin][q.good].stock-=q.cargoUnits;
}
// Look for complementary flows, never send the outbound commodity straight back.
// The customer owns the goods. Only freight comes out of the regional grant.
const backFee=n=>260+Math.min(24,n)*29+Math.max(0,n-24)*15;
function homeLoad(s,f,b,q){
  if(!s.laneOpen(q.destination,f.home))return null;
  let best=null;
  for(const good of R.cargo){
    if(good===q.good)continue;
    const source=s.market.stations[q.destination][good].stock;
    const sink=s.market.stations[f.home][good].stock;
    const target=Trade.normalStock(f.home,good);
    if(!STATION_TRADE[f.home]?.needs.includes(good))continue;
    const need=target-sink+(STATION_TRADE[q.destination]?.makes.includes(good)?32:0);
    const qty=Math.floor(Math.min(48,hull(f,b).cargoCapacity,source-Trade.normalStock(q.destination,good)*.65,need));
    if(qty<8||qty<=(best?.cargoUnits??0))continue;
    const job={id:q.id+'-home',origin:q.destination,destination:f.home,good,cargoUnits:qty,
      type:'Freight',payout:backFee(qty),arrival:b.next};
    if(cargoFunded(s,job)&&!Funds.quote(s,job).blocked)best=job;
  }
  return best;
}
export function collectReturn(s,f,b,q){
  if(b.back||b.run||b.charter||b.sell||b.condition<45||b.next<=s.day)return;
  const job=homeLoad(s,f,b,q);
  if(!job)return;
  Funds.reserve(s,job);
  loadFreight(s,job);
  b.back={...job,chance:odds(s,f,b,{type:'Freight',risk:q.risk})};
}
export function landReturn(s,f,b){
  const q=b.back;
  if(!q||s.day<q.arrival)return;
  const ok=(hashString(s.rng.seed+'|'+q.id+'|'+f.home)>>>0)%100<q.chance;
  Funds.settle(s,q,ok?q.payout:0);
  if(ok){
    Trade.receiveStock(s,f.home,q.good,q.cargoUnits);
    f.cash+=q.payout;f.revenue+=q.payout;b.revenue+=q.payout;
    f.spin.returnIncome=(f.spin.returnIncome??0)+q.payout;
    f.spin.returns=(f.spin.returns??0)+1;
  }else f.spin.failedReturns=(f.spin.failedReturns??0)+1;
  b.lastReturn={day:s.day,good:q.good,units:q.cargoUnits,paid:ok?q.payout:0};
  delete b.back;
}
function validReturn(s,f,b,sum){
  const q=b.back;
  return !q||(!f.closed&&!b.offer&&!b.run&&!b.charter&&q.type==='Freight'&&
    typeof q.id==='string'&&q.id.startsWith('FG-'+f.id+'-'+b.id+'-')&&q.id.endsWith('-home')&&
    systemById[f.home].connectedSystems.includes(q.origin)&&q.destination===f.home&&!q.companyId&&
    R.cargo.includes(q.good)&&sum(q.cargoUnits,Math.min(48,hull(f,b).cargoCapacity))&&q.cargoUnits>=8&&
    q.boardHold===q.payout&&q.payout===backFee(q.cargoUnits)&&sum(q.chance,97)&&
    q.arrival===b.next&&q.arrival>s.day&&sum(q.arrival,s.day+60));
}

export function seek(s,f,b){
  const w=watch(s,b),h=hull(f,b),home=f.home;
  let best=null;
  const window=2;
  for(const to of openNeighbours(s,home)){
    if(!s.market?.stations[to]||systemById[to].region!==systemById[home].region)continue;
    const days=laneDays(systemById[home],systemById[to]);
    const fuel=Math.ceil(2*days*h.dailyFuelConsumption*(1.09-w.navigation*.0018));
    if(fuel>h.fuelCapacity)continue;
    const danger=cap(108-securityOf(s,to),10,90);
    const cycle=Math.floor((s.day-1)/7);
    const demand=hashString(home+'|'+to+'|'+cycle+'|'+s.rng.seed)>>>0;
    const homeJobs=new Map();
    function consider(type,good=null,units=0,urgent=0){
      if(!eligible(h,b,type)||claimed(s,home,to,type,good))return;
      const mark=w.marks[type];
      const risk=cap(danger+(type==='Escort'?13:type==='Passenger'?-8:0),8,95);
      const cost=fuel*fuelPriceOf(s,home)+100+Math.round((100-b.condition)*5)+
        (type==='Survey'?200:type==='Escort'?320:type==='Salvage Lead'?250:0);
      if(cost>f.cash)return;
      const service=good?units*24+Math.max(0,units-60)*27+urgent*45:({Escort:1450,Survey:1150,Passenger:820,'Salvage Lead':1100})[type];
      const premium=type==='Emergency Delivery'?650:0;
      const payout=Math.round((1450+days*1050+service+premium+risk*18)*(0.95+w.negotiation*.001));
      const q={id:'FG-'+f.id+'-'+b.id+'-'+s.day,type,origin:home,destination:to,cargoUnits:units,
        cargo:good?units+' '+Trade.GOODS_NAME(good):labels[type],good,durationDays:days,risk,expiryDay:s.day+window,
        requiredCrewMinimum:2,requires:{...CONTRACT_TYPES[type].requires},notes:[],payout,cost,fee:Math.floor(payout*.79),
        skill:skills[type],mark};
      const chance=odds(s,f,b,q,w);
      const upkeep=(2+(100-chance)*.12)*repairRate(w);
      if(!homeJobs.has(good))homeJobs.set(good,homeLoad(s,f,b,q)?.payout??0);
      const estimate=homeJobs.get(good);
      const funded=Funds.quote(s,q).cash>=payout+estimate;
      q.margin=Math.round((payout*chance/100+(funded?estimate*.65:0)-cost-upkeep)/(days*2+window)-b.pay);
      if(best&&best.margin>=q.margin||q.margin<=-b.pay||!cargoFunded(s,q)||Funds.quote(s,q).blocked)return;
      best=q;
    }
    for(const good of R.cargo){
      const stock=s.market.stations[home]?.[good]?.stock??0;
      const available=s.market.stations[to][good]?.stock??2000;
      const need=Math.max(0,Trade.normalStock(to,good)-available);
      const bulk=STATION_TRADE[home]?.makes.includes(good)&&STATION_TRADE[to]?.needs.includes(good);
      // Consumer depots can book a full replenishment lot when their
      // buffer runs low. Small carriers compete on the ordinary spot lot.
      const buffer=Trade.normalStock(to,good);
      const lot=bulk&&h.cargoCapacity>=100&&available<=buffer+32&&stock>=220;
      // Let the depot accumulate stock for the next bulk order. Otherwise
      // the same large ship drains every small top-up before a lot can form.
      if(bulk&&h.cargoCapacity>=100&&!lot&&need<20)continue;
      const units=lot?Math.min(140,Math.floor(70+w.marks.Freight*1.5),h.cargoCapacity,stock-120,buffer+140-available):
        Math.min(h.cargoCapacity,Math.floor(stock/4),Math.ceil((stock-available+need)/4),140);
      if(units>=10)consider(!lot&&need>=20&&days<=3?'Emergency Delivery':'Freight',good,units,Math.min(need,units));
    }
    // Rotate local tenders weekly. Operators see the same client pool.
    if(demand%4===0)consider('Passenger');
    if((demand>>>4)%5===0)consider('Survey');
    if((demand>>>8)%5===0&&h.cargoCapacity>=10)consider('Salvage Lead');
    if((demand>>>12)%4===0&&danger>=25)consider('Escort');
  }
  return best;
}

const repairRate=w=>cap(85-w.engineer*.55,30,85);
export function accountTrip(s,f,b,q,success,paid){
  const h=hull(f,b);
  const team=personnel(s,b);
  const specialist=team.sort((a,c)=>effective(c,skills[q.type])-effective(a,skills[q.type]))[0];
  practice(specialist,skills[q.type],success?5:2);
  const damage=success?2:q.type==='Escort'?19:14;
  b.condition=Math.max(0,b.condition-damage);
  b[success?'won':'lost']++;
  b.jobs[q.type]=(b.jobs[q.type]??0)+1;
  if(!q.hire)b.revenue+=paid;
  b.last={day:s.day,type:q.type,to:q.destination,success,paid:q.hire?q.fee:paid,cost:q.cost};
  h.integrity=h.compartments.hull=b.condition;
  h.jumps+=2;
  if(success)h.totalMissionsCompleted++;
}

// A yard buys for breaking. No second copy of a custom design enters the market.
function sellHull(s,f,b,report){
  const a=f.spin,h=hull(f,b);
  const basis=Math.min(b.basis??tradeInValue(h,f.opened),f.price+a.capex-(a.disposed??0)-1);
  const paid=Math.min(basis,tradeInValue(h,s.day));
  if(paid<=0)return;
  const ids=new Set(b.team);
  for(const id of ids){
    const r=crewCase(s,id);
    Object.assign(r,{outcome:'moved',nextSearch:s.day+21,willing:true,settled:s.day,sighting:{port:f.home,day:s.day}});
    recordPosting(s,r.person,h,f.name+' sold '+h.name+' to the breakers');
  }
  a.workers=a.workers.filter(id=>!ids.has(id));
  a.hulls=a.hulls.filter(e=>e.id!==b.id);
  a.boats=a.boats.filter(x=>x!==b);
  payroll(s,f);
  f.cash+=paid;
  a.sales=(a.sales??0)+paid;a.disposed=(a.disposed??0)+basis;a.sold=(a.sold??0)+1;
  a.lastSale={day:s.day,ship:h.name,paid,net:b.revenue-b.expenses,workers:ids.size};
  a.hold='Recovering after selling '+h.name+'.';
  report(s,f.name+' sold '+h.name+' to the breakers for '+paid+' GT after two losing reviews. '+ids.size+' crew left.');
}

function commitment(s,f,b){
  return Object.values(s.accords?.lines??{}).find(l=>l.operator===f.id&&l.vessel===b.id&&l.next<l.award);
}
function yardReview(s,f,report){
  const a=f.spin,profit=f.revenue-f.expenses;
  const recent=profit-a.baseline;
  a.review=s.day+182;a.baseline=profit;
  // A profitable lead ship can conceal an unviable expansion. Require
  // every existing ship to cover its own most recent half-year.
  let losing=false;
  for(const b of a.boats){
    const net=b.revenue-b.expenses;
    const delta=net-(b.reviewNet??0);
    if(delta<=0)losing=true;
    b.losses=delta<0?(b.losses??0)+1:0;
    b.reviewNet=net;
  }
  // Retain the founder's command. Sell at most one auxiliary per review.
  const cut=a.boats.slice(1).filter(b=>b.losses>=2&&!commitment(s,f,b)).sort((x,y)=>y.losses-x.losses)[0];
  if(cut&&systemById[f.home]?.yard&&!a.boats.some(b=>b.sell)){
    cut.sell=true;
    cut.offer=null;
    a.hold='Selling '+hull(f,cut).name+' on return to the yard.';
    return;
  }
  a.hold=losing?'A ship failed to cover its last 182 days.':'Building a purchase and payroll reserve.';
  if(a.lastSale&&s.day-a.lastSale.day<730){
    a.hold='Rebuilding reserves until day '+(a.lastSale.day+730)+'.';
    return;
  }
  if(losing||a.boats.length>=5||recent<16000||profit+(a.sales??0)<f.distributions+a.capex+20000||
     f.cash-a.pay*60<R.reserve||!systemById[f.home]?.yard)return;
  const rng=new RNG(hashString(s.rng.seed+'|yard|'+f.home+'|'+s.day));
  refreshShipMarket({ship:{location:f.home},day:s.day,shipMarket:s.shipMarket,rng});
  const market=s.shipMarket[f.home];
  const candidates=market.listings.filter(l=>{
    const d=designStats(SHIP_CLASSES[l.classId].design);
    return l.condition>=60&&d.minCrew<=3&&d.cargoCapacity>=10&&
      profit+(a.sales??0)-f.distributions-a.capex>=l.price&&
      f.cash-l.price>=R.reserve+60*(a.pay+400+R.wage*(d.minCrew-1));
  }).sort((x,y)=>x.price-y.price);
  if(!candidates.length)return;
  const listing=candidates[0];
  a.hold='Fitting out '+listing.name+'.';
  const ship=buildShip({...listing,design:SHIP_CLASSES[listing.classId].design,location:f.home,
    value:listing.price,day:s.day,rng});
  const [entry]=serializeFleet({fleet:[newEntry(s,ship)]});
  market.listings.splice(market.listings.indexOf(listing),1);
  f.cash-=listing.price;
  a.capex+=listing.price;a.growth++;
  const b=duties(s,f,entry);
  b.basis=listing.price;
  b.next=s.day+7;b.reason='Fitting out';
  a.hulls.push(entry);a.boats.push(b);
  employ(s,f,b);payroll(s,f);
  report(s,f.name+' bought '+ship.name+' for '+listing.price+' GT. '+personnel(s,b)[0].name+' takes command on day '+b.next+'.');
}

export function runShips(s,f,send,report,retiring){
  const a=f.spin;
  for(const b of a.boats){
    b.expenses+=b.pay;
    if(b.run||b.back||b.charter)continue;
    if(b.sell){
      if(b.next<=s.day)sellHull(s,f,b,report);
      continue;
    }
    if(retiring){b.offer=null;continue;}
    const line=commitment(s,f,b);
    if(line&&line.next<=s.day+5&&b.condition>=60){
      b.offer=null;b.reason='Reserved for exclusive pickup day '+line.next;
      continue;
    }
    if(b.offer){
      if(s.day>=b.offer.expiryDay&&!send(s,f,false,b)){
        b.offer=null;b.next=s.day+2;b.reason='Lost funding, cargo or lane access';
      }
      continue;
    }
    if(s.day<Math.max(f.next,b.next))continue;
    const h=hull(f,b);
    const leaving=b.team.filter(id=>{
      if(id===f.id)return false;
      const retirement=careerAge(s,crewCase(s,id).person).retirement;
      return retirement!=null&&retirement<=s.day;
    });
    if(leaving.length){
      for(const id of leaving){
        const record=crewCase(s,id);
        Object.assign(record,{outcome:'retired',settled:s.day,nextSearch:null,willing:false});
        recordPosting(s,record.person,h,'Retired from '+f.name);
      }
      b.team=b.team.filter(id=>!leaving.includes(id));
      a.workers=a.workers.filter(id=>!leaving.includes(id));
      if(!b.team.length)employ(s,f,b);
      payroll(s,f);
    }
    if(b.condition<60){
      const repair=(85-b.condition)*repairRate(watch(s,b));
      if(f.cash<repair){b.reason='Cannot afford repairs';continue;}
      f.cash-=repair;f.expenses+=repair;b.expenses+=repair;b.repairs+=repair;
      b.condition=h.integrity=h.compartments.hull=85;
      b.next=s.day+2;b.reason='Under repair';
      continue;
    }
    b.offer=seek(s,f,b);
    if(!b.offer){b.next=s.day+2;b.reason='No viable funded work';}
  }
  if(!retiring&&s.day>=a.review)yardReview(s,f,report);
  f.condition=Math.round(a.boats.reduce((sum,b)=>sum+b.condition,0)/a.boats.length);
}

export function validShips(s,f,validJob,sum){
  const a=f.spin;
  if(!a.boats)return a.boats===undefined;
  if(!Array.isArray(a.boats)||a.boats.length!==a.hulls.length||f.run||f.offer||
    !sum(a.capex)||!sum(a.growth)||!sum(a.bulk??0)||a.sold&&(!a.lastSale||typeof a.lastSale.ship!=='string'||
       !sum(a.lastSale.day,s.day)||!sum(a.lastSale.paid,a.sales)||!sum(a.lastSale.workers))||!sum(a.sales??0,a.disposed??0)||!sum(a.disposed??0,f.price+a.capex-1)||
    !['sold','returns','failedReturns','returnIncome','awards','supplied'].every(k=>sum(a[k]??0))||!sum(a.review,s.day+182)||!Number.isSafeInteger(a.baseline))return false;
  const people=new Set(),ids=new Set(),orders=new Set();
  let payroll=0;
  for(const b of a.boats){
    if(!b||!a.hulls.some(e=>e.id===b.id)||ids.has(b.id)||!Array.isArray(b.team)||!b.team.length||
       typeof b.reason!=='string'||!sum(b.condition,100)||!b.jobs||typeof b.jobs!=='object'||!['pay','next','won','lost','beaten','revenue','expenses','repairs'].every(k=>sum(b[k])))return false;
    const c=b.charter;
    if(c&&(b.run||b.offer||b.sell||f.closed||!Object.hasOwn(ACCORDS,c.id)||c.pay!==bidPay(ACCORDS[c.id])||
      !sum(c.cost,c.pay)||!c.cost||!sum(c.due,s.day+14)||c.due<=s.day||c.due>b.next))return false;
    if(!validReturn(s,f,b,sum)||!sum(b.losses??0)||!sum(b.basis??0,a.capex)||
       b.sell&&(b.team.includes(f.id)||b.offer)||!Number.isSafeInteger(b.reviewNet??0))return false;
    ids.add(b.id);payroll+=b.pay;
    for(const id of b.team){
      if(people.has(id)||id!==f.id&&!a.workers.includes(id))return false;
      people.add(id);
    }
    const q=b.offer??b.run;
    if(q){
      if(f.closed||b.offer&&b.run||orders.has(q.id)||q.skill&&q.skill!==skills[q.type]||!validJob(f,q,s.day,!!b.run))return false;
      orders.add(q.id);
    }
  }
  return people.size===a.workers.length+1&&payroll===a.pay;
}
