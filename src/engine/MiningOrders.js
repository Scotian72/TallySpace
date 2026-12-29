import { renewal, serviceCycle } from './Solvency.js';
import { MILL } from '../data/resourcePlan.js';
import { MINE_POLICIES, MINE_MARGINS, MINE_EXPOSURE, ORE_FIELDS, ORE_REFINERIES, MINING_RULES as R } from '../data/mining.js';
import { systemById, laneDays } from '../data/systems.js';
import { reserveBalance } from './CashPlan.js';
import { provisionQuote } from './VoyageStores.js';
import { tollFor } from './Regions.js';
import { travelDelay } from './Reach.js';
import { hiredQuote, remaining, holdLimit, saleQuote, rigBlocker } from './Mining.js';
import * as Fleet from './Fleet.js';

const safe = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
export function loadOrders(raw) {
  return {
    policy: typeof raw?.policy === 'string' && Object.hasOwn(MINE_POLICIES, raw.policy) ? raw.policy : 'fixed',
    margin: MINE_MARGINS.includes(raw?.margin) ? raw.margin : 0,
    exposure: MINE_EXPOSURE.includes(raw?.exposure) ? raw.exposure : 100,
    holds: safe(raw?.holds), switches: safe(raw?.switches), jobs: safe(raw?.jobs),
    income: safe(raw?.income), costs: safe(raw?.costs), standby: safe(raw?.standby),
    waitSince: safe(raw?.waitSince),
    waiting: typeof raw?.waiting === 'string' ? raw.waiting.slice(0,180) : '',
    last: typeof raw?.last === 'string' ? raw.last.slice(0,180) : '',
  };
}

export function orderAction(s, claim, action, value) {
  const h=claim.assignment, r=claim.orders;
  if (!h) return s.say('Assign a miner first.',false);
  if (action === 'policy' && typeof value === 'string' && Object.hasOwn(MINE_POLICIES,value)) r.policy=value;
  else if (action === 'margin' && MINE_MARGINS.some(n=>n===value || String(n)===value)) r.margin=Number(value);
  else if (action === 'exposure' && MINE_EXPOSURE.some(n=>n===value || String(n)===value)) r.exposure=Number(value);
  else return s.say('Choose an available mining order.',false);
  r.waiting='';
  return s.say('Mining orders updated. Current crossings and contracts will finish first.');
}

// Earlier loaded ships have first call on the bin. The same underwriter may
// cover two works. Never count its remaining weekly quota twice in a forecast.
function inbound(s,id,port) {
  const sponsor=saleQuote(s,id,port,1).bid?.id;
  let ahead=0, pledged=0;
  for (const [other,c] of Object.entries(s.mining.claims)) {
    const h=c.assignment;
    if (id===other || !h?.cargo || !ORE_REFINERIES[h.destination]) continue;
    if (h.destination===port) ahead+=h.cargo;
    if (sponsor && saleQuote(s,other,h.destination,h.cargo)?.bid?.id===sponsor) pledged+=h.cargo;
  }
  return {ahead,pledged};
}

function passage(s,id,entry,h,from,to,loaded) {
  const escort=s.getFleetShip(h.escortId);
  const members=escort?[entry,escort]:[entry];
  const region=systemById[from].region;
  const legs=Fleet.fleetCourse(from,to,(a,b)=>systemById[b].region===region &&
    members.every(e=>Fleet.fleetLaneOpen(s,e.ship,a,b)));
  const trip={days:0,fuel:0,fees:0,provisions:0,cover:0,raid:0,damage:0};
  if (!legs) return {...trip,blocker:'No open regional route.'};
  for (const stop of legs) {
    const base=laneDays(systemById[from],systemById[stop]);
    const views=members.map(e=>s.fleetView(e));
    const days=Math.max(...views.map((v,i)=>v.getVoyageDays(base+(loaded&&!i?R.loadedDelay:0))))+travelDelay(s,from,stop);
    trip.days+=days;
    for (const v of views) {
      v.ship=Object.assign(Object.create(v.ship),{location:from});
      const stores=provisionQuote(s,v,stop,days);
      if (stores?.blocker || v.getVoyageFuel(days)>v.getFuelCapacity()) trip.blocker=stores?.blocker ?? 'Insufficient tank range.';
      trip.provisions+=stores?.cost??0;
      trip.fees+=tollFor(s,from,stop,v.ship)+s.getFleetDockFee(from);
      trip.fuel+=v.getVoyageFuel(days)*s.fuelPriceAt(from);
    }
    if (loaded) {
      const q=hiredQuote(s,id,from,stop,days);
      trip.raid=Math.max(trip.raid,q.chance);
      if (h.hired) trip.cover+=q.fee;
      // Hired protection intercepts rolls above five. A company screen can
      // still take damage. Do not assume a shared patrol will be available.
      const risk=(h.hired?5:q.chance)/100;
      trip.damage+=risk*(escort||h.hired?4:9);
    }
    from=stop;
  }
  return trip;
}

export function forecast(s,id,candidate=null,carry=null) {
  const c=s.mining.claims[id], field=ORE_FIELDS[id];
  if (!c?.permit || !field) return [];
  const h=c.assignment ?? carry ?? {shipId:candidate, destination:field.refinery};
  const entry=s.getFleetShip(h.shipId);
  if (!entry || (candidate && candidate!==entry.id) || h.cargo || entry.ship.travelPlan || entry.ship.activeContract) return [];
  const v=s.fleetView(entry), escort=s.getFleetShip(h.escortId);
  const avail=remaining(s,id,c);
  if (!avail && !c.stock) return [];
  const capacity=Math.min(144,v.getCargoCapacity());
  const target=Math.min(120,Math.max(24,Math.ceil(v.getCargoCapacity()*.8)));
  const cut=holdLimit(s,id,c,v);
  const wages=Fleet.crewPay(s,entry)+(escort?Fleet.crewPay(s,escort):0);
  const repair=v.getRepairQuote('HULL').costPerPoint;
  const approach=passage(s,id,entry,h,entry.ship.location,field.port,false);
  const sector=systemById[field.port].region;
  const reserve=reserveBalance(s);
  return Object.keys(ORE_REFINERIES).filter(p=>systemById[p].region===sector).map(port=>{
    const {ahead,pledged}=inbound(s,id,port);
    const out=passage(s,id,entry,h,field.port,port,true);
    const back=passage(s,id,entry,h,port,field.port,false);
    let stock=c.stock, ore=avail, incoming=ahead, used=pledged, request=c.nextMill??0;
    const trips=[];
    let start=s.day;
    for (let n=0;n<2 && stock+ore>0;n++) {
      let shifts=0,mill=0;
      const paid=n===0 && h.ready>s.day;
      while (cut && ore && stock<R.yardLimit && (stock<target || (paid && !shifts))) {
        const qty=Math.min(ore,cut,R.yardLimit-stock);
        ore-=qty;
        stock+=qty;
        shifts++;
        if (request) {
          const lots=Math.min(request,Math.floor(stock/MILL.ore));
          stock-=lots*MILL.ore;
          mill=lots*MILL.fee;
          request=0;
        }
      }
      const minimum=Math.min(target,stock+ore);
      const prepaid=paid && shifts ? 1:0;
      const cuttingDays=(shifts-prepaid)*R.shiftDays+(prepaid?h.ready-s.day:0);
      // At the buyer, the empty leg comes first. Count it only once.
      const legs=n || entry.ship.location===port?[out,back]:[approach,out,back];
      const sum=k=>legs.reduce((a,l)=>a+l[k],0);
      const days=sum('days')+cuttingDays+1;
      const returnFirst=!n && entry.ship.location===port;
      const arrival=start+days-(returnFirst?0:back.days);
      const q=saleQuote(s,id,port,Math.min(capacity,stock),incoming,used,arrival);
      let service=0;
      for(let day=start+serviceCycle-start%serviceCycle;day<=start+days;day+=serviceCycle){
        service+=renewal(entry.ship,day)+renewal(escort?.ship,day);
      }
      start+=days;
      const payroll=wages*days;
      const fees=sum('fees')+(cuttingDays*s.getFleetDockFee(field.port)+s.getFleetDockFee(port))*(escort?2:1);
      const supplies=(shifts-prepaid)*R.shiftCost+sum('provisions');
      const fuel=sum('fuel'), cover=sum('cover');
      const wear=Math.ceil((shifts*2+out.damage)*repair);
      const loss=Math.ceil(q.total*(h.hired ? .05 : out.raid/100)*(h.hired||escort ? .14 : .38));
      const costs=service+payroll+fees+fuel+supplies+cover+wear+loss+mill;
      const net=q.total-costs, daily=Math.floor(net/days);
      const blocker=legs.find(l=>l.blocker)?.blocker
        ?? (entry.orders.authority==='sector' && entry.orders.workRegion && entry.orders.workRegion!==sector?'Outside the captain’s sector.':null)
        ?? (q.units<minimum || !q.units?'Buyer lacks funded space for a load.':null)
        ?? (out.raid>(carry?.exposure??c.orders.exposure)?'Crossing exceeds the raid limit.':null)
        ?? (shifts && !h.ready && entry.orders.spendLimit!==null && entry.orders.spendLimit<R.shiftCost?'Daily limit cannot cover cutting supplies.':null)
        ?? (shifts && !h.ready && rigBlocker(v) || null)
        ?? (s.company.cash-reserve<fuel+supplies+fees+cover+mill?'Insufficient cash above HQ reserve.':null);
      trips.push({units:q.units,gross:q.total,premium:q.premium,days,arrival,service,cut:q.cut,payroll,fees,supplies,fuel,cover,wear,loss,mill,net,daily,blocker});
      stock-=q.units;
      incoming+=q.units;
      used+=q.units;
      if (!q.units) break;
    }
    return {...trips[0],port,ahead,raid:out.raid,next:trips[1]??null};
  }).sort((a,b)=>b.daily-a.daily);
}

export function orderStatus(s,id) {
  const claim=s.mining.claims[id], h=claim?.assignment;
  if (!h) return null;
  const entry=s.getFleetShip(h.shipId);
  if (!entry) return null;
  const rows=forecast(s,id);
  const r=claim.orders;
  const approval=entry.orders.authority==='approval';
  const current=rows.find(row=>row.port===h.destination);
  const best=rows.find(row=>!row.blocker && row.daily>=r.margin && row.net>0);
  const canSwitch=!approval && ['switch','flex'].includes(r.policy);
  const selected=canSwitch?best:current;
  const issue=selected?.blocker ?? (!selected ? current?.blocker ?? (rows.length?'No buyer clears the margin.':'No ore left to cut.')
    : selected.daily<r.margin || selected.net<=0?'Below the daily margin.':null);
  return {rows,current,best,selected,issue,approval,orders:r,entry};
}
