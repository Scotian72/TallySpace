import { MILL } from '../data/resourcePlan.js';
import { STATION_RULES as S } from '../data/frontierStation.js';
import { ORE_FIELDS, ORE_REFINERIES } from '../data/mining.js';
import { lifeFloor, stockPolicy, exportFloor, outputReserve, batches } from './ResourcePlan.js';
import { freeMetal, lotBlocker, usedOre } from './ClaimWorks.js';
import { saleQuote, transferBlocker, remaining } from './Mining.js';
import { forecast } from './MiningOrders.js';
import { holdFree, quote } from './Trade.js';
import { crewPay } from './Fleet.js';
import { inboundTender } from './FrontierTenders.js';
import { millCapacity, scheduledFreight } from './FrontierFreight.js';
import { warehouseCapacity } from './FrontierOutpost.js';
import { depotNeeds } from './FrontierColony.js';
import { factoryBlocker } from './FrontierStation.js';
import { industryView } from './FrontierIndustry.js';
import { incidentView } from './FrontierIncidents.js';

const keys=['food','water','medicine','fuel','metals','parts'];
const cost=a=>Object.entries(a).reduce((sum,[key,n])=>sum+(key==='receipts'?0:n),0);
const stores=(p,good)=>good==='ore'?p.colony.ore:p.stores[good];
function sitePlan(s,p) {
  const arrivals=scheduledFreight(s,p);
  const caps=Object.fromEntries(keys.map(k=>[k,warehouseCapacity(p,k)]));
  const lines=keys.map(good=>{
    const have=p.stores[good], floor=exportFloor(p,good);
    const inbound=Object.values(p.orders).reduce((a,o)=>a+o.manifest[good],inboundTender(p,good));
    const next=arrivals.filter(a=>a.good===good).sort((a,b)=>a.day-b.day)[0];
    return {good,have,floor,inbound,cap:caps[good],next,gap:Math.max(0,floor-have-inbound)};
  });
  const machines=[];
  const station=p.station;
  if (station?.opened) {
    const f=S.factory;
    machines.push({label:'Machine shop',next:station.nextBatch,blocker:factoryBlocker(p),
      inputs:{metals:f.metals,water:f.water},reserve:{water:f.waterFloor},good:'parts',
      units:f.parts,room:f.output-station.parts,running:station.running,cycle:f.days});
    for (const line of industryView(s,p,caps)) {
      if (!line.machine) continue;
      const out=lines.find(x=>x.good===line.good);
      machines.push({...line,blocker:line.blocker??line.production,next:line.machine.next,
        running:line.machine.running,room:out.cap-out.have-out.inbound});
    }
    for (const m of machines) {
      m.reserve=Object.fromEntries(Object.keys(m.inputs).map(k=>[k,Math.max(m.reserve[k]??0,lifeFloor(p,k))]));
      m.available=Math.max(0,Math.min(Math.floor(m.room/m.units),...Object.entries(m.inputs)
        .map(([k,n])=>Math.floor((stores(p,k)-(m.reserve[k]??0))/n))));
      m.short=Object.entries(m.inputs).flatMap(([k,n])=>{
        const gap=n+(m.reserve[k]??0)-stores(p,k);
        return gap>0?[{good:k,units:gap}]:[];
      });
    }
  }
  const incidents=p.colony?.opened?incidentView(p).active:[];
  const parts=station?.opened?Math.max(0,station.parts-outputReserve(p,'parts')):0;
  const ore=p.colony?.opened?Math.max(0,p.colony.ore-outputReserve(p,'ore')):0;
  const gaps=lines.filter(l=>l.gap>0);
  return {port:p.port,opened:!!station?.opened,online:p.online,policy:stockPolicy(p.stockPolicy),lines,machines,
    gaps,incidents,parts,ore,arrears:p.arrears,protectedOre:outputReserve(p,'ore'),protectedParts:outputReserve(p,'parts'),
    foundryShort:Math.max(0,outputReserve(p,'ore')-(p.colony?.ore??0)),
    count:batches(p),settlers:p.colony?.population??0,integrity:station?.integrity};
}

export function millView(s,id) {
  const c=s.mining.claims[id], w=c.works;
  const port=ORE_FIELDS[id].port;
  const available=freeMetal(s,id);
  const pickup=!s.ship.travelPlan && !s.ship.activeContract && s.ship.location===port &&
    !s.taskFleetFor('flagship')?.run && !s.getImpoundBlocker('flagship',s.ship) ? Math.min(available,holdFree(s)):0;
  const choices=MILL.lots.map(n=>({lots:n,fee:n*MILL.fee,due:s.day+n*MILL.days,issue:lotBlocker(s,c,n)}));
  const best=Object.keys(ORE_REFINERIES).map(p=>saleQuote(s,id,p,MILL.ore))
    .filter(x=>x?.units===MILL.ore).sort((a,b)=>b.total-a.total)[0];
  const market=s.market.stations[port]?.metals;
  const replacement=market?.stock>=MILL.metal?quote(s,port,'metals',MILL.metal,'buy').total:null;
  const fees=(w?.lots??0)*MILL.fee;
  const expense=c.setup+cost(c.fleet)+cost(c.manual)+cost(c.companyEscort)+fees;
  const direct=c.fleet.receipts+c.manual.receipts-expense;
  const net=direct+c.orders.income-c.orders.costs-c.orders.standby;
  const advantage=best && replacement!=null ? replacement-MILL.fee-best.total:null;
  return {id,port,nextMill:c.nextMill,advantage,uncut:remaining(s,id,c),depot:c.stock,sold:c.sold,lost:c.lost,used:usedOre(c),
    w,fees,net,direct,available,pickup,choices,best,replacement,
    destinations:available?Object.values(s.outposts.projects).map(p=>({to:p.port,units:millCapacity(s,id,p.port)})):[]};
}

// Compare like-for-like delivery times. Count dated cargo, not open postings.
// This is the minimum food requirement for the orbital watch alone.
export function landingFood(s,p,days,food=scheduledFreight(s,p).filter(t=>t.good==='food')) {
  if (!p.opened) return null;
  const perDay=depotNeeds(p).food;
  let stock=p.stores.food,firstGap=null;
  for(let offset=1;offset<=days;offset++) {
    stock+=food.reduce((q,t)=>q+(t.day===s.day+offset?t.units:0),0);
    stock-=perDay;
    if (stock<0) firstGap??=s.day+offset;
  }
  return {day:s.day+days,firstGap,stock};
}

export function resourceDesk(s) {
  const sites=Object.values(s.outposts.projects).map(p=>sitePlan(s,p))
    .sort((a,b)=>b.incidents.length-a.incidents.length || b.gaps.length-a.gaps.length);
  const claims=Object.keys(s.mining.claims).filter(id=>s.mining.claims[id].permit).map(id=>millView(s,id));
  const book=s.frontierFreight.active.some(t=>t.mill)?s.getFrontierFreightView():null;
  const orders=book?.active.filter(t=>t.mill)??[];
  for(const order of orders) {
    if(order.phase!=='open') continue;
    const p=s.outposts.projects[order.to];
    const food=scheduledFreight(s,p).filter(t=>t.good==='food');
    for(const bid of order.bids) bid.landing=landingFood(s,p,bid.days+1,food);
    for(const ship of order.own) if(!ship.blocker) ship.landing=landingFood(s,p,ship.arrivalDays,food);
  }
  const receipts=s.frontierFreight.history.filter(t=>t.mill).slice(0,6);
  return {sites,claims,orders,receipts,funds:book?.funds??[],available:claims.reduce((sum,c)=>sum+c.available,0),
    queued:claims.reduce((sum,c)=>sum+(c.w?.pending??0)*MILL.metal,0)};
}

export function careerOptions(s,id,entry) {
  const c=s.mining.claims[id],h=c.assignment, ship=entry.ship;
  const yard=s.getHullService(entry.id);
  const wages=crewPay(s,entry);
  const idle=wages+yard.berth, stored=wages+yard.storage;
  const savings=idle-stored;
  const clear=!h.ready&&!h.side&&!h.convoy&&!h.cargo&&!ship.travelPlan&&!ship.activeContract;
  const yardHere=s.hasShipyard(ship.location);
  const moves=Object.keys(s.mining.claims).filter(to=>!transferBlocker(s,id,to,false)).map(to=>{
    const blocker=transferBlocker(s,id,to);
    const target=s.mining.claims[to];
    const rows=blocker?[]:forecast(s,to,entry.id,{...h,exposure:c.orders.exposure});
    const best=rows.find(row=>!row.blocker && row.daily>=c.orders.margin && row.net>0);
    return {to,blocker,best,remaining:remaining(s,to,target),stock:target.stock};
  }).sort((a,b)=>(b.best?.daily??-Infinity)-(a.best?.daily??-Infinity));
  const loaded=h.cargo && !ship.travelPlan ? Object.keys(ORE_REFINERIES).map(p=>saleQuote(s,id,p,h.cargo))
    .filter(q=>q?.units>0).sort((a,b)=>b.total-a.total):[];
  return {moves,loaded,idle,stored,clear,yardHere,activation:yard.activation,breakEven:savings>0?Math.ceil(yard.activation/savings):null,
    held:c.orders.waiting&&c.orders.waitSince?Math.max(1,s.day-c.orders.waitSince+1):0};
}
