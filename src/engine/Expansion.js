// A market survey is a quote. Never draw an offer, advance time or buy
// stock while the player is comparing ships.
import * as Fleet from './Fleet.js';
import * as Mill from './MillDuty.js';
import * as Watches from './ShipCompanies.js';
import { hasLicence } from './Regions.js';
import { projectedBalance, dailyGrant } from './BoardFunds.js';
import { dispatchBook } from './DispatchBook.js';
import { demandRoom, recipeAt } from './Processing.js';
import { RECIPES } from '../data/processing.js';
import { focusAccepts } from '../data/companyWork.js';
import { systemById as ports, systems, laneDays } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';

export function blocker(s,e){
  const {mill:m,ship,orders:o}=e;
  if(ship.travelPlan || ship.activeContract || m?.away || m?.batch || m?.move && !m.move.arrived
    || o.sendTo || o.dispatch && !o.dispatch.arrived || e.holdUntil>s.day) return 'Finish the current order first.';
  const issue=Fleet.workBlocker(s,e)||Fleet.yardDutyBlocker(s,{...e,mill:null});
  if(issue)return issue;
  if((!m && s.getOtherRegularDuty(e.id)) || s.getCrewRescueDuty(e.id) ||
    s.getFrontierFreightAssignment(e.id) || s.getOutpostAssignment(e.id))return 'Release this ship from duty first.';
  if(o.authority==='approval'||!focusAccepts(o.focus,'Freight'))return 'Allow independent or sector freight first.';
  if(Fleet.fleetView(s,e).activeCrew().length<3)return 'Processing needs three fit crew.';
  if(Fleet.fleetView(s,e).getCargoCapacity()<10)return 'Needs space for at least ten units.';
  return null;
}

const at=(e,home,fuel=e.ship.fuel)=>({...e,
  ship:Object.assign(Object.create(Object.getPrototypeOf(e.ship)),e.ship,{location:home,fuel,travelPlan:null,activeContract:null}),
  mill:{home,kind:e.mill?.kind??'best'},
  orders:{...e.orders,hold:false,dispatch:null,workRegion:ports[home].region}
});

// Give existing processors first call, including paid batches, other
// relocations and ships due home. Count each inbound consignment only once.
function competition(s,selected){
  const book=dispatchBook(s);
  const market={...s.market,stations:{...s.market.stations}};
  const sim=Object.assign(Object.create(s),{market});
  const assigned=s.fleet.filter(e=>e!==selected && e.mill && !e.mill.stop && !e.orders.hold && e.orders.authority!=='approval');
  assigned.sort((a,b)=>Number(!!b.mill.batch)-Number(!!a.mill.batch));
  for(const e of assigned){
    const home=e.mill.home, peer=at(e,home);
    peer.mill.batch=e.mill.batch;
    const {job,r,p}=Mill.best(sim,peer,Fleet.fleetView(sim,peer),book);
    if(!job)continue;
    book.count(job,r,false);
    if(!peer.mill.batch){
      const row=market.stations[home], cell=row[p.kind];
      market.stations[home]={...row,[p.kind]:{...cell,stock:cell.stock-r.input}};
    }
  }
  return {sim,book};
}

// Carry the virtual locker and expiring packs forward between gates.
// Never mutate the ship's live stores or buy anything during a scan.
function advanceLocker(ship,plan,start){
  const p=plan.stores, rate=p?.rate??1;
  const pack=ship.pantry;
  let eaten=0;
  if(pack){
    eaten=Math.min(pack.units,rate*Math.max(0,Math.min(plan.days,pack.until-start)));
    ship.pantry=pack.until>start+plan.days && pack.units>eaten?{...pack,units:pack.units-eaten}:null;
  }
  if(!p)return;
  const stores={food:0,water:0,...ship.stores,returnTo:p.stayPort};
  for(const line of p.lines)stores[line.good]+=line.units;
  stores.food=Math.max(0,stores.food+eaten-rate*plan.days);
  stores.water=Math.max(0,stores.water-rate*plan.days);
  ship.stores=stores;
}

function transfer(s,e,path){
  let days=0,cost=0,ship=e;
  for(const dest of path){
    const from=ship.ship.location;
    const plan=Fleet.planFleetLeg(s,ship,dest,laneDays(ports[from],ports[dest]),null,{reserveFloor:Mill.available(s)});
    if(plan.blocker || plan.cost>Fleet.fundsToday(s,ship))return null;
    const v=Fleet.fleetView(s,ship), burn=v.getVoyageFuel(plan.days);
    days+=1+plan.days;
    // Charge the value consumed even when departure fuel is already aboard.
    cost+=plan.toll+(plan.stores?.cost??0)+burn*v.fuelPriceAt(from)+Mill.due(s,ship)
      +Fleet.crewPay(s,ship)*plan.days+Watches.wages(ship.ship)*(1+plan.days)
      +Watches.rationEstimate(s,ship.ship,plan.days);
    if(s.company.cash-cost<Mill.available(s))return null;
    ship=at(ship,dest,Math.max(0,ship.ship.fuel+plan.units-burn));
    advanceLocker(ship.ship,plan,s.day+days-plan.days);
  }
  return {cost,days,ship};
}

// A separate stress case, not a reservation. Repeat the quoted mix at
// 85% utilization. Divide funding across regional processors, charge
// wages and berth for the entire unused part of the 90-day window.
function outlook(s,e,row,averageBill,idle){
  const region=ports[row.home].region;
  const peers=s.fleet.filter(x=>x!==e && x.mill && !x.orders.hold && !x.mill.stop &&
    x.orders.authority!=='approval' && ports[x.mill.home].region===region).length;
  const left=Math.max(0,90-row.moveDays);
  const fund=projectedBalance(row.free,row.moveDays)+dailyGrant*left;
  const cycle=(row.elapsed-row.moveDays)/row.count;
  const runs=Math.min(0.85*left/cycle,fund/(peers+1)/averageBill);
  const balance=Math.round((row.total+row.cost)*runs/row.count-row.cost-idle*(left-runs*cycle));
  return {balance,peers,runs};
}

export function scan(s,e){
  const reason=blocker(s,e);
  if(reason)return {reason,options:[]};
  const {sim,book}=competition(s,e);
  const origin=e.ship.location;
  const idle=Mill.due(s,e)+Watches.wages(e.ship);
  const options=[];
  let stay=null;
  for(const port of systems){
    const home=port.id;
    if(port.region!==ports[origin].region && !hasLicence(s))continue;
    if(port.wild || !sim.market.stations[home] || !Object.keys(RECIPES).some(k=>recipeAt(home,k)))continue;
    const path=Fleet.fleetCourse(origin,home,(a,b)=>Fleet.fleetLaneOpen(s,e.ship,a,b));
    if(!path)continue;
    const trip=transfer(s,at(e,origin),path);
    if(!trip)continue;
    const local=Object.assign(Object.create(sim),{company:Object.assign(Object.create(sim.company),{cash:s.company.cash-trip.cost})});
    const bid=Mill.best(local,trip.ship,Fleet.fleetView(local,trip.ship),book);
    if(!bid.job)continue;
    const {job,r,net,days}=bid;
    const {incoming,free}=book.forecast(job,r);
    const buyer=job.destination;
    const room=demandRoom(sim,buyer,r.good).room-incoming;
    // Test up to three real orders against today's finite stock and cash.
    // No assumed replenishment, speculative return freight or future grants.
    const queue=book.fork();
    const stock={...sim.market.stations[home]};
    local.market={...sim.market,stations:{...sim.market.stations,[home]:stock}};
    let bills=0,next=bid,elapsed=trip.days,total=-trip.cost,count=0;
    while(next.job){
      total+=next.net;
      bills+=next.job.payout;
      elapsed+=next.days;
      if(++count===3)break;
      const cell=stock[next.p.kind];
      stock[next.p.kind]={...cell,stock:cell.stock-next.r.input};
      queue.count(next.job,next.r,false);
      next=Mill.best(local,trip.ship,Fleet.fleetView(local,trip.ship),queue);
    }
    const row={home,buyer,room,free,incoming,path,days,net,first:net-trip.cost,elapsed,total,count,rate:total/elapsed,
      moveDays:trip.days,cost:trip.cost,units:job.cargoUnits,product:r.name};
    Object.assign(row,outlook(s,e,row,bills/count,idle));
    if(home===origin)stay=row;
    else options.push(row);
  }
  const baseline=stay?.balance??-90*idle;
  for(const r of options)r.edge=r.balance-baseline;
  options.sort((a,b)=>b.balance-a.balance || b.rate-a.rate);
  const pick=options.find(r=>r.edge>0 && r.balance>0);
  return {stay,idle,options,pick,baseline};
}

export function order(s,e,home){
  const result=scan(s,e);
  const row=result.options.find(r=>r.home===home);
  if(!row)return s.say(result.reason||'That market no longer has a feasible bid. Scan again.',false);
  const kind=e.mill?.kind??'best';
  if(e.mill)Mill.set(s,e,'mill','off');
  const move={from:e.ship.location,start:s.day,cost:row.cost,arrived:0,fuel:e.ship.fuel,price:s.fuelPriceAt(e.ship.location),income:e.totals.income,costs:e.totals.costs,expected:row.balance,days:90};
  e.mill={home,kind,away:false,batch:null,stop:false,move,
    note:'Moving to '+ports[home].short+' · '+money(row.cost)+' forecast.',income:e.totals.income,costs:e.totals.costs};
  e.jobOffers=[];
  delete e.idleBill;
  Object.assign(e.orders,{hold:false,dispatch:null,workRegion:ports[home].region});
  return s.say(e.ship.name+' will relocate to '+ports[home].short+' and check live bids on arrival.');
}
