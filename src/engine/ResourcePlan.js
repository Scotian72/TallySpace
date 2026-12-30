import { ESSENTIALS, STOCK_POLICIES } from '../data/resourcePlan.js';
import { COLONY_RULES as C } from '../data/frontierColony.js';
import { STATION_RULES as S } from '../data/frontierStation.js';
import { FRONTIER_INDUSTRIES as lines, FRONTIER_INCIDENTS } from '../data/frontierServices.js';

export const stockPolicy = value => typeof value==='string' && Object.hasOwn(STOCK_POLICIES,value) ? value : 'market';
export const batches = p => STOCK_POLICIES[stockPolicy(p.stockPolicy)].batches;
export function activeInputs(p) {
  const count=batches(p);
  const demand={metals:0,water:0,parts:0,ore:0};
  if (!count) return demand;
  if (p.station?.opened && p.station.running) {
    demand.metals+=S.factory.metals*count;
    demand.water+=S.factory.water*count;
  }
  for (const [id,line] of Object.entries(lines)) {
    if (!p.industry?.[id]?.running) continue;
    for (const [good,qty] of Object.entries(line.inputs)) demand[good]+=qty*count;
  }
  return demand;
}
// These floors apply to discretionary exports only. A surface emergency,
// maintenance or the owner's explicit construction order may draw on them.
export const lifeFloor = (p,good) => p.protectStores ? ESSENTIALS[good] ?? 0 : 0;
export function plannedFloor(p,good) {
  const bill=lines[p.industryRequest]?.build;
  return lifeFloor(p,good)+(bill?.[good]??0);
}
export function exportFloor(p,good) {
  return Math.max(plannedFloor(p,good), batchFloor(p,good));
}
function batchFloor(p,good) {
  const n=batches(p);
  if (!n) return 0;
  const base=good==='fuel'?C.shuttle.orbitFuel:C.orbitReserve[good]??0;
  const relief=['aid','local'].reduce((q,key)=>q+(FRONTIER_INCIDENTS.kinds[p.incidents?.[key]?.kind]?.supplies[good]??0),0);
  const life=({food:2,medicine:1,fuel:1})[good]??0;
  return base+relief+life*n+(activeInputs(p)[good]??0);
}
export function outputReserve(p,good) {
  if (good==='ore') return activeInputs(p).ore;
  if (!batches(p)) return S.factory.reserve;
  const repairs=p.station.integrity<100 ? S.repair.parts : 0;
  return S.factory.reserve+repairs+activeInputs(p).parts;
}
export function pantryTarget(p,good) {
  return batches(p)||p.protectStores?Math.max(10,exportFloor(p,good)):10;
}
export function boxedSurplus(p,good) {
  const units=p.commerce.stock[good];
  if (!batches(p) && !p.protectStores) return units;
  return Math.max(0,units-Math.max(0,pantryTarget(p,good)-p.stores[good]));
}
export function choosePolicy(s,port,policy) {
  const p=Object.hasOwn(s.outposts.projects,port) && s.outposts.projects[port];
  if (!p?.station?.opened || stockPolicy(policy)!==policy) return s.say('Choose a running station and a stock policy.',false);
  p.stockPolicy=policy;
  return s.say(STOCK_POLICIES[policy].label+'. Cargo already booked stays committed.');
}
