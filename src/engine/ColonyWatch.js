import { COLONY_DISTRICTS as districts } from '../data/frontierColony.js';
import { plannedFloor, orbitalUse } from './ResourcePlan.js';
import { ESSENTIALS } from '../data/resourcePlan.js';
import { FRONTIER_TENDERS } from '../data/frontierTenders.js';

// Rank the next delivery by depletion, not the size of the warehouse. Only
// confirmed cargo offsets a gap. This conservative watch doesn't assume that
// tomorrow's production, a new bid or a future harvest will succeed.
export function supplyWatch(p, inbound, lead=6) {
  const c=p.colony;
  if(!c?.opened)return [];
  const mouths=c.population+(c.landing?.people??0);
  const daily=Math.ceil(mouths/9);
  const upkeep=Math.ceil(mouths/18);
  const {food,water,weeklyParts}=orbitalUse(p);
  const bills={food:[food,daily],water:[water,daily],medicine:[1/7,upkeep/3],parts:[weeklyParts/7,1/7],metals:[0,1/7]};
  const kit=districts[c.kit];
  const rows=FRONTIER_TENDERS.goods.map(good=>{
    const [orbit,surface]=bills[good];
    const local=c.stock[good], stock=p.stores[good], incoming=inbound(good);
    const home=surface?Math.floor(local/surface):null;
    const dock=orbit?Math.floor(stock/orbit):null;
    const gap=kit && ['metals','parts'].includes(good)?Math.max(0,kit[good]+2-local):0;
    const emergency=!!c.shortages.includes(good) && !c.isolation;
    const ground=c.isolation?0:Math.max(gap,Math.max(0,Math.ceil(lead*surface)-local));
    // Boxed, unbooked food and water can replenish the orbital pantry.
    // Do not count these towards emergency floors or a surface building kit.
    const floor=Math.max(ESSENTIALS[good],plannedFloor(p,good));
    const target=Math.max(floor,lead>6?Math.ceil(lead*orbit):0)+ground;
    const boxed=c.localFirst && (good==='food'||good==='water')
      ? Math.min(p.commerce?.stock[good]??0,target-floor) : 0;
    const units=Math.max(0,target-stock-incoming-boxed);
    const shortage=emergency||!!(orbit&&stock<Math.ceil(orbit));
    const days=Math.min(dock??Infinity,c.isolation?Infinity:home??Infinity);
    const rank=shortage?0:days<=3?1:days<=7?2:gap?3:4;
    return {good,local,stock,incoming,boxed,home,dock,gap,units,shortage,rank};
  });
  return rows.sort((a,b)=>a.rank-b.rank||b.units-a.units);
}

// Bids use the same lots the player can request. If a small shortfall
// requires a full market lot, the price still has to fit the authorization.
export function reliefOrder(p,room,inbound,lots,lead=6) {
  for(const row of supplyWatch(p,inbound,lead)) {
    const good=row.good;
    if(!row.units || p.tenders.active.some(t=>t.good===good))continue;
    const sizes=lots(room(good)).filter(n=>n>0).sort((a,b)=>a-b);
    if(sizes.length)return {good,units:sizes.find(n=>n>=row.units)??sizes.at(-1),urgent:row.rank<=1};
  }
  return null;
}
