// Public depots prepay goods and freight. The lot waits at the far port
// until collected, with no advance to the player or speculative stock sale.
import {STATION_TRADE,GOODS} from '../data/trade.js';
import {systemById} from '../data/systems.js';
import {ACCORDS} from '../data/accords.js';
import {COMPANY_BY_ID} from '../data/companies.js';
import {normalStock,quote,receiveStock,see} from './Trade.js';
import * as Funds from './BoardFunds.js';
import {focusAccepts} from '../data/companyWork.js';
import {canFlyContract} from '../data/smallCraft.js';
import {safetyBlocker} from './CrewSafety.js';
import {concern} from './CrewRequests.js';
import {jobBlocker} from './Characters.js';

// Preserve rates on existing reservations. Deep deficits can pay for a
// larger shipment, with a lower marginal rate beyond the standard lot.
export const fee=qty=>900+130*Math.min(24,qty)+65*Math.max(0,qty-24);
const depot=p=>({id:'FG-return-'+p.to,origin:p.to,type:'Freight',payout:p.goods+p.fee});
const valid=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
function goodsFor(w,from,to){
  if(!w.recovery){
    const l=ACCORDS[w.id];
    if(l.from!==to||COMPANY_BY_ID[w.id].home!==from)return [];
    return STATION_TRADE[to].needs.includes(l.returnGood)?[l.returnGood]:[];
  }
  return STATION_TRADE[from].makes.filter(g=>g!=='arms'&&STATION_TRADE[to].needs.includes(g));
}
export function restore(raw,w,e,day){
  if(!raw||!e||w.cover||w.returning)return null;
  const {from,to,good,qty,goods,due,loaded}=raw,plan=e.ship.travelPlan;
  if(typeof from!=='string'||typeof to!=='string'||!Object.hasOwn(STATION_TRADE,from)||!Object.hasOwn(STATION_TRADE,to)||
     !systemById[from].connectedSystems.includes(to)||!goodsFor(w,from,to).includes(good)||
     !valid(qty,48)||qty<8||raw.fee!==fee(qty)||!valid(goods,qty*GOODS[good].base*6)||!goods||
     !valid(due,day+60)||typeof loaded!=='boolean')return null;
  if(loaded?(!plan||plan.from!==from||plan.to!==to||e.ship.activeContract):
    plan?(plan.from!==to||plan.to!==from):e.ship.location!==from)return null;
  return {from,to,good,qty,goods,fee:fee(qty),due,loaded};
}
export function allowed(s,e,from,to){
  const o=e.orders,c={type:'Freight',risk:30,origin:from,destination:to};
  return o.backload!=='off'&&(o.backload==='allow'||focusAccepts(o.focus,'Freight'))&&
    canFlyContract(e.ship,'Freight')&&!jobBlocker(e.crew,'Freight')&&
    !safetyBlocker(e.crew,e.ship,c,s.day)&&!concern(s,e,c)&&
    (o.authority!=='sector'||!o.workRegion||o.workRegion===systemById[to].region);
}
export function find(s,e,w,plan,back,contract=null){
  const from=plan.to,to=e.ship.location,view=s.fleetView(e);
  if(!allowed(s,e,from,to)||!s.laneOpen(from,to)||back.fuel>view.getFuelCapacity()||
    !STATION_TRADE[from]||!STATION_TRADE[to])return null;
  const arrival=s.day+plan.days+1+back.back;
  if(w.recovery&&arrival>w.recovery.until)return null;
  const remaining=Math.max(0,e.ship.fuel+plan.units-view.getVoyageFuel(plan.days));
  const cash=Math.max(0,back.fuel-remaining)*s.fuelPriceAt(from)+back.costs;
  if(cash>Math.min(w.limit,e.orders.spendLimit??Infinity))return null;
  const outbound=contract&&Funds.quote(s,contract,view);
  const lots=[];
  for(const good of goodsFor(w,from,to)){
    const available=s.market.stations[from][good].stock;
    const need=normalStock(to,good)+18-s.market.stations[to][good].stock;
    const qty=Math.floor(Math.min(48,view.getCargoCapacity(),available,need));
    if(qty<8)continue;
    const goods=quote(s,from,good,qty,'buy').total;
    const p={from,to,good,qty,goods,fee:fee(qty),loaded:false,due:arrival+6};
    const fund=Funds.quote(s,depot(p));
    // Anonymous outward and homeward jobs can draw the same port fund.
    if(fund.cash<fund.reserved+(outbound?.key===fund.key?outbound.reserved+(contract.depot?.cost??0):0))continue;
    lots.push(p);
  }
  return lots.sort((a,b)=>b.fee-a.fee)[0]??null;
}
export function reserve(s,w,p){
  const fund=Funds.quote(s,depot(p)),lot=s.market.stations[p.from][p.good];
  if(w.pair||lot.stock<p.qty||fund.blocked)return false;
  fund.change(-fund.reserved);
  lot.stock-=p.qty;
  if(s.ship.location===p.from&&!s.ship.travelPlan)see(s,p.from);
  w.pair=p;w.bookings++;
  return true;
}
export function collect(s,w){
  const p=w.pair;
  if(!w.recovery){
    const firm=s.firmBooks[w.id];
    firm.cash+=p.goods;firm.sales+=p.goods;
  }
  p.loaded=true;
}
export function cancel(s,w){
  const p=w.pair;
  if(!p)return;
  if(!p.loaded)receiveStock(s,p.from,p.good,p.qty);
  Funds.quote(s,depot(p)).change(p.fee+(p.loaded?0:p.goods));
  w.cancelled++;delete w.pair;
}
export function deliver(s,w){
  const p=w.pair;
  receiveStock(s,p.to,p.good,p.qty);
  if(s.day>p.due){cancel(s,w);return 0;}
  w.pairIncome+=p.fee;w.pairDone++;
  delete w.pair;
  return p.fee;
}
