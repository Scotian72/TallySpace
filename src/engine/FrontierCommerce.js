import { serviceExperience } from './CrewCareer.js';
import { outputReserve, boxedSurplus, pantryTarget, exportFloor } from './ResourcePlan.js';
import { OUTPOST_SITES } from '../data/frontierOutpost.js';
import { COLONY_RULES } from '../data/frontierColony.js';
import { FRONTIER_COMMERCE as R } from '../data/frontierCommerce.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { systemById } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { formatTallies } from '../currency.js';
import { acceptSpareParts } from './Industry.js';
import { earn } from './Fleet.js';
import { record } from './FrontierAccounts.js';
import { receiveStock, see } from './Trade.js';
import { inboundTender } from './FrontierTenders.js';

const goods = Object.keys(R.lines);
const bounded = (count, cap) => Number.isSafeInteger(count) ? Math.max(0, Math.min(count, cap)) : 0;
const ready = (project) => project.online && project.station?.integrity >= STATION_RULES.minimumIntegrity;
export const deliveryValue = (shipment) => shipment.reduce((sum, { good, units }) => sum + R.lines[good].price * units, 0);
export const shipmentText = (shipment) => shipment.map(({ good, units }) => `${units} ${GOODS[good].short.toLowerCase()}`).join(', ');

export function loadCommerce(project, raw) {
  if (!project.colony?.opened || !raw) return null;
  const sold = Object.fromEntries(goods.map((good) => [good, bounded(raw.sold?.[good], R.lines[good].demand)]));
  const { made, parts, manual } = project.station;
  const produced = Math.max(0, made - parts - manual - project.station.sold - (project.station.dockSales ?? 0) - (project.station.machining?.lots ?? 0));
  const fitted = bounded(raw.fitted, Math.min(produced, bounded(raw.sold?.parts, produced)));
  sold.parts = bounded(raw.sold?.parts, Math.min(produced, R.lines.parts.demand + fitted));
  const stock = Object.fromEntries(['food', 'water'].map((good) => [good, bounded(raw.stock?.[good], R.lines[good].storage)]));
  const remainingValue = fitted * R.lines.parts.price + goods.reduce((sum, good) => sum + (R.lines[good].demand - sold[good]) * R.lines[good].price, 0);
  const cash = Number.isSafeInteger(raw.cash) ? bounded(raw.cash, remainingValue) : remainingValue;
  return { enabled: raw.enabled === true, sold, stock, cash, fitted };
}

export function changeCommerce(s, project, note) {
  if (!project.colony?.opened) return s.say('Land the founding party before opening the regional supply agreement.', false);
  const desk = project.commerce ??= loadCommerce(project, {});
  desk.enabled = !desk.enabled;
  const line = desk.enabled ? 'Regional supply agreement open. Suppliers will reserve return cargo against funded orders.'
    : 'New supply agreement bookings paused. Existing shipments will still deliver.';
  note(line);
  return s.say(line);
}

function reserved(project, good) {
  const booked = Object.values(project.orders).map(({ shipment }) => shipment);
  booked.push(...Object.values(project.freightReturns ?? {}));
  return booked.reduce((sum, shipment) => sum + (shipment?.find((line) => line.good === good)?.units ?? 0), 0);
}

function wanted(project, good) {
  const renewed = good === 'parts' ? project.commerce?.fitted ?? 0 : 0;
  return R.lines[good].demand + renewed - (project.commerce?.sold[good] ?? 0) - reserved(project, good);
}

const spare = (project, good) => good === 'parts' ? Math.max(0, project.station.parts - Math.max(R.factoryReserve,outputReserve(project,good))) : boxedSurplus(project,good);
const lockedCash = (project) => goods.reduce((sum, good) => sum + reserved(project, good) * R.lines[good].price, 0);
export const buyerAvailable = (project) => Math.max(0, (project.commerce?.cash ?? 0) - lockedCash(project));

export function quoteShipment(project, capacity) {
  if (!project.commerce?.enabled || !ready(project)) return [];
  const shipment = [];
  let cash = buyerAvailable(project);
  // Start with a share of each food and water order. Fill the rest by value.
  const sequence = [
    ['food', Math.floor(capacity / 6)], ['water', Math.floor(capacity / 6)],
    ...['parts', 'food', 'water'].map((good) => [good, capacity])
  ];
  for (const [good, maximum] of sequence) {
    const line = shipment.find((item) => item.good === good);
    const used = line?.units ?? 0;
    const units = Math.min(capacity, maximum, wanted(project, good) - used, spare(project, good) - used,
      Math.floor(cash / R.lines[good].price));
    if (units <= 0) continue;
    if (line) line.units += units;
    else shipment.push({ good, units });
    capacity -= units;
    cash -= units * R.lines[good].price;
  }
  return shipment;
}

export function reserveShipment(project, shipment) {
  for (const { good, units } of shipment) {
    const stock = good === 'parts' ? project.station : project.commerce.stock;
    stock[good] -= units;
  }
}

export function fillReturnHold(project, order, capacity) {
  const manifest = order.shipment ?? [];
  const room = capacity - manifest.reduce((sum, { units }) => sum + units, 0);
  const extra = quoteShipment(project, room);
  reserveShipment(project, extra);
  for (const line of extra) {
    const reservedLine = manifest.find(({ good }) => good === line.good);
    if (reservedLine) reservedLine.units += line.units;
    else manifest.push(line);
  }
  order.shipment = manifest.length ? manifest : null;
}

export function loadShipment(raw, project, capacity) {
  const shipment = project.commerce && readShipment(raw, capacity);
  if (!shipment || deliveryValue(shipment) > buyerAvailable(project) || shipment.some(({ good, units }) => units > wanted(project, good))) return null;
  const station = project.station;
  const parts = shipment.find(({ good }) => good === 'parts')?.units ?? 0;
  const marketOrders = Object.values(project.orders).reduce((sum, { sale }) => sum + (sale && (sale.good ?? 'parts') === 'parts' ? sale.units : 0), 0);
  if (parts + marketOrders + commerceParts(project) + station.parts + station.manual + station.sold + (station.dockSales ?? 0) > station.made) return null;
  return shipment;
}

export function readShipment(raw, limit) {
  if (!Array.isArray(raw) || !raw.length || raw.length > goods.length || raw.some((line, i) =>
    !goods.includes(line?.good) || raw.findIndex((item) => item?.good === line.good) !== i
    || !Number.isSafeInteger(line.units) || line.units < 1 || line.units > limit)) return null;
  if (raw.reduce((sum, { units }) => sum + units, 0) > limit) return null;
  return raw.map(({ good, units }) => ({ good, units }));
}

export function releaseShipment(project, shipment, pickedUp) {
  if (pickedUp) return;
  for (const { good, units } of shipment) {
    const box = good === 'parts' ? project.station : project.commerce.stock;
    const cap = good === 'parts' ? STATION_RULES.factory.output : R.lines[good].storage;
    box[good] = Math.min(cap, box[good] + units);
  }
}

export function settleShipment(s, project, entry, shipment, depot) {
  for (const { good, units } of shipment) {
    project.commerce.sold[good] += units;
    receiveStock(s, depot, good, units);
  }
  const value = deliveryValue(shipment);
  project.commerce.cash -= value;
  if (entry) earn(s, entry, value);
  else {
    s.company.cash += value;
    s.trackFinance({ income: value });
  }
  record(project, s.day, 'sales', value);
  return value;
}

export function finishShipment(s, project, entry, order, depot, note) {
  const shipment = order.shipment;
  const value = settleShipment(s, project, entry, shipment, depot);
  if (value) serviceExperience(s, s.fleetView(entry), 'returns');
  note(`${entry.ship.name} delivered ${shipmentText(shipment)} at ${systemById[depot].short}. ${formatTallies(value)} paid under the supply agreement.`);
  order.shipment = null;
}

// Use only delivered, still available stock. Neither bookings nor lost
// return cargo can replenish the buyer. Never pay the player twice.
export function supplyYards(s, project, depot) {
  const desk = project.commerce;
  const stock = s.market.stations[depot]?.parts;
  if (!desk || !stock || !stock.stock) return;
  const available = Math.min(stock.stock, desk.sold.parts - desk.fitted);
  if (available <= 0) return;
  const used = acceptSpareParts(s, depot, available);
  stock.stock -= used;
  if (used && !s.ship.travelPlan && s.ship.location === depot) see(s, depot);
  desk.fitted += used;
  desk.cash += used * R.lines.parts.price;
}

export function commerceView(project, depot) {
  if (!project.colony?.opened) return null;
  const desk = project.commerce;
  const lines = goods.map((good) => ({
    good, price: R.lines[good].price, sold: desk?.sold[good] ?? 0, packed: desk ? spare(project, good) : 0,
    booked: reserved(project, good), available: wanted(project, good),
    protected: good === 'parts' ? Math.min(project.station.parts, Math.max(R.factoryReserve,outputReserve(project,good))) : project.colony.stock[good]
  }));
  const valueOf = (field) => lines.reduce((sum, line) => sum + line[field] * line.price, 0);
  return {
    opened: Boolean(desk), enabled: desk?.enabled ?? false, buyer: systemById[depot].short + ' Supply Cooperative',
    lines, fitted: desk?.fitted ?? 0, paid: valueOf('sold'), locked: valueOf('booked'), uncommitted: valueOf('available'),
    cash: desk?.cash ?? 0, availableCash: buyerAvailable(project)
  };
}

export function commerceParts(project) {
  return (project.commerce?.sold.parts ?? 0) + reserved(project, 'parts');
}

// Fill the ordinary freight warehouse before selling surplus locally. The
// actual trip still needs a ship, an award and the destination's budget.
export function stageExchange(s,p,caps){
  if(!s.companyHq.active||!p.colony?.opened||!p.commerce?.enabled||!p.online)return;
  const wet=!!OUTPOST_SITES[p.port].water;
  for(const route of s.colonySupply.routes){
    const {good,from,to,lot}=route;
    if(route.paused||from!==p.port||!s.outposts.projects[to]?.colony?.opened||
        wet===!!OUTPOST_SITES[to].water||!(wet?['food','water']:['parts']).includes(good))continue;
    const incoming=Object.values(p.orders).reduce((n,o)=>n+o.manifest[good],inboundTender(p,good));
    const floor=Math.max(exportFloor(p,good),COLONY_RULES.orbitReserve[good]??0);
    const stock=wet?p.commerce.stock:p.station;
    const available=wet?boxedSurplus(p,good):stock.parts-Math.max(R.factoryReserve,outputReserve(p,good));
    const units=Math.min(available,Math.min(caps[good]-incoming,floor+lot)-p.stores[good]);
    if(units>0){stock[good]-=units;p.stores[good]+=units;}
  }
}

export function feedStationReserve(project, caps) {
  if (!project.commerce) return;
  for (const good of ['food', 'water']) {
    const inbound = Object.values(project.orders).reduce((sum, { manifest }) => sum + manifest[good], inboundTender(project, good));
    const amount = Math.min(project.commerce.stock[good], Math.max(0, Math.min(pantryTarget(project,good), caps[good] - inbound) - project.stores[good]));
    project.commerce.stock[good] -= amount;
    project.stores[good] += amount;
  }
}

export function commerceProblems(project) {
  if (!project.commerce) return [];
  if (bounded(project.commerce.fitted, project.commerce.sold.parts) !== project.commerce.fitted
    || !Number.isSafeInteger(project.commerce.cash) || project.commerce.cash < lockedCash(project)
    || goods.some((good) => wanted(project, good) < 0)
    || ['food', 'water'].some((good) => bounded(project.commerce.stock[good], R.lines[good].storage) !== project.commerce.stock[good])
    || Object.values(project.orders).some((order) => order.shipment && (order.duty !== 'supply' || order.phase === 'load' || order.sale))) {
    return ['Invalid regional supply stock, allocation or shipment'];
  }
  return [];
}
