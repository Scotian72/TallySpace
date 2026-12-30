// Trade goods (v3.4). Each station has a stock of every good, a slow random
// drift in price, and a sense of what's normal. Buying drains stock and
// raises the price; selling floods it and lowers the price. You only see live
// prices where you're docked; everywhere else you go on what you saw last.
import * as Street from './StreetWar.js';
import * as Rings from './Underworld.js';
import * as Bonded from './BondedTrade.js';
import { formatTallies } from '../currency.js';
import RNG from './RNG.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { GOODS, GOOD_IDS, STATION_TRADE, TRADE_RULES as T } from '../data/trade.js';
import { systems, systemById } from '../data/systems.js';
import { CORE_REGIONS } from '../data/regions.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { conditionsAt, securityOf } from './Reach.js';
import * as Factions from './Factions.js';
import { CONTACTS } from '../data/contact.js';
import { DEMAND_RULES, PIVOT_SUPPLY } from '../data/demand.js';
import { chartKnown } from './Contacts.js';
import { inputMarket, marketRoute, marketAllowance, marketCashflow, receivePlayerInputs } from './Demand.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round2 = (v) => Math.round(v * 1000) / 1000 || 0; // never -0, which a save turns into 0
const coreSystems = systems.filter((system) => CORE_REGIONS.includes(system.region));
const contactRegions = new Set(CONTACTS.map(({ region }) => region));
const contactSystems = systems.filter((system) => contactRegions.has(system.region));
const frontierSystems = systems.filter((system) => !CORE_REGIONS.includes(system.region) && !contactRegions.has(system.region));

// Reach conditions that move prices at a station.
export const CONDITION_PRICES = {
  boom: { luxuries: 1.2, parts: 1.15, food: 1.1 },
  'ore-strike': { ore: T.oreStrikeMult, metals: 0.9, food: 1.15 },
  'pirate-surge': { medicine: 1.2, arms: 1.25, parts: 1.1 },
  'fuel-shortage': { water: 1.15 },
  'customs-crackdown': { luxuries: 1.1 }
};

export const GOODS_NAME = (g) => GOODS[g]?.short.toLowerCase() ?? g;

export const tagOf = (station, good) => {
  const t = STATION_TRADE[station];
  if (!t) return 'none';
  if (t.makes.includes(good)) return 'makes';
  if (t.needs.includes(good)) return 'needs';
  return 'none';
};
const tagMult = (tag) => (tag === 'makes' ? T.makesMult : tag === 'needs' ? T.needsMult : 1);
export const normalStock = (station, good) => {
  const tag = tagOf(station, good);
  return tag === 'makes' ? T.stockMakes : tag === 'needs' ? T.stockNeeds : T.stockTarget;
};

// ------------------------------------------------------------ state

function freshMarket(seed) {
  const stations = Object.fromEntries(systems.map((sys) => [sys.id,
    Object.fromEntries(GOOD_IDS.map((g) => [g, { stock: normalStock(sys.id, g), drift: 0 }]))]));
  return { stations, hold: {}, seen: {}, rng: { seed, state: seed } };
}

export function initMarket(s) {
  const seed = ((s.rng?.seed ?? 1) ^ 0x51ed27a3) >>> 0;
  s.market = freshMarket(seed);
  s.marketRng = new RNG(seed);
  // Start with a little spread so the first week isn't flat.
  for (let i = 0; i < 12; i += 1) driftOnce(s);
  see(s, s.ship?.location);
}

// Saves from before v3.4 get a fresh market and an empty hold.
export function loadMarket(s, raw) {
  if (!raw || typeof raw !== 'object') { initMarket(s); return; }
  const base = freshMarket(raw.rng?.seed ?? 1);
  const stations = Object.fromEntries(systems.map((sys) => [sys.id, Object.fromEntries(GOOD_IDS.map((g) => {
    const r = raw.stations?.[sys.id]?.[g];
    const stock = Number.isFinite(r?.stock) ? clamp(Math.round(r.stock), 0, 2000) : base.stations[sys.id][g].stock;
    const drift = Number.isFinite(r?.drift) ? clamp(r.drift, -T.driftMax, T.driftMax) : 0;
    return [g, { stock, drift }];
  }))]));
  const hold = {};
  Object.entries(raw.hold ?? {}).forEach(([g, h]) => {
    const qty = Math.floor(Number(h?.qty));
    if (!GOODS[g] || !Number.isFinite(qty) || qty <= 0) return;
    const cost = Number.isFinite(h?.cost) && h.cost >= 0 ? Math.round(h.cost) : qty * GOODS[g].base;
    hold[g] = { qty, cost, since: Number.isFinite(h?.since) ? h.since : (s.day ?? 1) };
  });
  const seen = {};
  Object.entries(raw.seen ?? {}).forEach(([id, v]) => {
    if (!systemById[id] || !v || typeof v !== 'object') return;
    const prices = Object.fromEntries(GOOD_IDS.filter((g) => Number.isFinite(v.prices?.[g])).map((g) => [g, Math.round(v.prices[g])]));
    seen[id] = { day: Number.isFinite(v.day) ? v.day : 1, prices };
  });
  s.market = { stations, hold, seen, rng: raw.rng ?? base.rng };
  if(raw.underworld)s.market.underworld=Rings.load(raw.underworld,s.day);
  if(raw.broker)s.market.broker=Bonded.loadBroker(raw.broker,s.day);
  s.marketRng = new RNG(s.market.rng.seed ?? 1);
  if (raw.rng) s.marketRng.setState(raw.rng);
}

export function serializeMarket(s) {
  if (!s.market) return null;
  // The station table dominates autosaves. Copy each mutable record once
  // without serializing all the prices twice. Callers may edit a snapshot.
  const stations = {}, hold = {}, seen = {};
  for (const sys of systems) {
    const port = s.market.stations[sys.id], copy = stations[sys.id] = {};
    for (const id of GOOD_IDS) copy[id] = { ...port[id] };
  }
  for (const [id, row] of Object.entries(s.market.hold)) hold[id] = { ...row };
  for (const [port, row] of Object.entries(s.market.seen)) seen[port] = { day: row.day, prices: { ...row.prices } };
  return { stations, hold, seen, rng: s.marketRng.getState(), ...(s.market.underworld?{underworld:Rings.load(s.market.underworld,s.day)}:{}), ...(s.market.broker?{broker:Bonded.loadBroker(s.market.broker,s.day)}:{}) };
}

// ------------------------------------------------------------ prices

export function canTradeHere(s, station, good) {
  if (!GOODS[good]?.illegal) return true;
  return securityOf(s, station) <= T.illegalMaxSecurity;
}

function conditionMult(s, station, good) {
  return conditionsAt(s, station).reduce((m, c) => m * (CONDITION_PRICES[c.type]?.[good] ?? 1), 1);
}

// The going rate for one unit at a given stock level.
function midAt(s, station, good, stock) {
  const st = s.market.stations[station]?.[good];
  if (!st) return GOODS[good].base;
  const normal = normalStock(station, good);
  const stockFactor = clamp(1 + T.stockImpact * (normal - stock) / normal, 1 - T.stockImpact, 1 + T.stockImpact);
  return GOODS[good].base * tagMult(tagOf(station, good)) * (1 + st.drift) * stockFactor * conditionMult(s, station, good);
}

export function midPrice(s, station, good) {
  return Math.round(midAt(s, station, good, s.market.stations[station]?.[good]?.stock ?? normalStock(station, good)));
}
export const buyPrice = (s, station, good) => Math.max(1, Math.round(midPrice(s, station, good) * (1 + T.spread / 2 - Factions.tradeEdge(s, station))));
export const sellPrice = (s, station, good) => Math.max(1, Math.round(midPrice(s, station, good) * (1 - T.spread / 2 + Factions.tradeEdge(s, station))));

// What anyone reading a trade guide would expect: no drift, normal stock.
export const usualPrice = (station, good) => Math.round(GOODS[good].base * tagMult(tagOf(station, good)));

// The total for `qty` units, walking the price as stock moves.
export function quote(s, station, good, qty, side, startingStock) {
  const st = s.market.stations[station]?.[good];
  if (!st || qty <= 0) return { total: 0, avg: 0 };
  let stock = startingStock ?? st.stock;
  let total = 0;
  // Friends of the station's owners get a little better prices.
  const edge = Factions.tradeEdge(s, station);
  for (let i = 0; i < qty; i += 1) {
    const mid = midAt(s, station, good, stock);
    total += side === 'buy' ? mid * (1 + T.spread / 2 - edge) : mid * (1 - T.spread / 2 + edge);
    stock += side === 'buy' ? -1 : 1;
  }
  total = Math.round(total);
  return { total, avg: Math.round(total / qty) };
}

// ------------------------------------------------------------ the hold

export const holdUsed = (s) => Object.values(s.market?.hold ?? {}).reduce((a, h) => a + h.qty, 0)
  + (Street.carrying(s)?1:0) + Rings.space(s) + (Bonded.aboard(s)?.qty??0) + (s.getMiningCargo?.() ?? 0) + (s.getExpeditionFuelCargo?.() ?? 0) + (s.getCustodyCargo?.() ?? 0) + (s.getCrewPodCargo?.() ?? 0);
export const holdValueAtCost = (s) => Object.values(s.market?.hold ?? {}).reduce((a, h) => a + h.cost, (Bonded.aboard(s)?.cost??0)+(Rings.crate(s)?.cost??0));
export const usesCargo = (contract) => !!CONTRACT_TYPES[contract?.type]?.usesCargo ||
  !!(contract?.type==='Emergency Delivery' && contract.id?.startsWith('FG-') && contract.cargoUnits>0);
// A cargo job takes part of the hold.
export function reservedFor(s, contract) {
  if (!usesCargo(contract)) return 0;
  const units = contract.cargoUnits;
  return Number.isSafeInteger(units) && units > 0 ? units : Math.ceil(s.getCargoCapacity() * T.freightNeedsFree);
}
export const holdFree = (s) => Math.max(0, s.getCargoCapacity() - reservedFor(s, s.ship.activeContract) - holdUsed(s));
export const isIllegal = (g) => !!GOODS[g]?.illegal;
export const hasIllegal = (s) => Street.carrying(s) || !!Rings.crate(s) || Bonded.illicit(s) || looseArms(s);
const looseArms = (s) => Object.keys(s.market?.hold ?? {}).some((g) => GOODS[g]?.illegal);

export function contractHoldBlocker(s, contract) {
  const cold = coldCargoBlocker(s.ship, contract);
  if (cold) return cold;
  if (!usesCargo(contract)) return null;
  const need = reservedFor(s, contract);
  const free = s.getCargoCapacity() - holdUsed(s);
  return free < need ? `This job needs ${need} units of free hold; trade goods fill ${holdUsed(s)}. Sell some first.` : null;
}

export function coldCargoBlocker(ship, contract) {
  if (!contract.temperatureControlled) return null;
  const fitted = ['coldchain', 'reliefCages'].includes(ship.design?.hold)
    || ship.modules?.some((id) => id === 'graft-cold-lock' || id === 'truce-medical-rack');
  return fitted && ship.compartments.cargoBay >= 50 ? null : 'Needs a working refrigerated hold or medical cargo cabinet.';
}

export function heldValue(s, station) {
  return Object.entries(s.market?.hold ?? {}).reduce((a, [g, h]) => a + (canTradeHere(s, station, g) ? quote(s, station, g, h.qty, 'sell').total : 0), 0);
}

// ------------------------------------------------------------ actions

const frontierBuyer = (s, station, good = PIVOT_SUPPLY.good) => {
  const route = marketRoute(s, station, good);
  return route?.frontier && route.to === station ? route : null;
};
const frontierRoom = (s, route) => route.frontier.reorder + route.qty - s.market.stations[route.to][route.good].stock;

function docked(s, good, side = 'sell') {
  if (s.ship.travelPlan) return 'Trade happens in port. Dock first.';
  const station = s.ship.location;
  if ((systemById[station]?.wild && !(side === 'sell' && frontierBuyer(s, station, good))) || !STATION_TRADE[station]) return 'Nobody trades these goods here.';
  return null;
}

function offeredStock(s, good) {
  const station = s.ship.location;
  const keep = marketRoute(s, station, good)?.to === station ? DEMAND_RULES.reorder : 0;
  return Math.max(0, s.market.stations[station][good].stock - keep);
}

export function buyBlocker(s, good, qty) {
  const d = docked(s, good, 'buy');
  if (d) return d;
  if (!GOODS[good]) return 'Unknown goods.';
  if (!canTradeHere(s, s.ship.location, good)) return `Nobody here will sell ${GOODS[good].short.toLowerCase()} openly. Security is too tight.`;
  if (!Number.isInteger(qty) || qty <= 0) return 'Pick an amount.';
  const available = offeredStock(s, good);
  if (qty > available) return `They only have ${available} units available to sell.`;
  if (qty > holdFree(s)) return holdFree(s) ? `Only ${holdFree(s)} units of hold free.` : 'The hold is full.';
  const { total } = quote(s, s.ship.location, good, qty, 'buy');
  if (total > s.company.cash) return `That's ${formatTallies(total)}; you have ${formatTallies(Math.max(0, Math.round(s.company.cash)))}.`;
  return null;
}

export function sellBlocker(s, good, qty) {
  const d = docked(s, good);
  if (d) return d;
  const h = s.market.hold[good];
  if (!h) return 'None aboard.';
  if (!canTradeHere(s, s.ship.location, good)) return `Nobody here will touch ${GOODS[good].short.toLowerCase()}. Security is too tight.`;
  if (!Number.isInteger(qty) || qty <= 0) return 'Pick an amount.';
  if (qty > h.qty) return `You only have ${h.qty}.`;
  const route = marketRoute(s, s.ship.location, good);
  const input = inputMarket(s, s.ship.location, good);
  const buyer = frontierBuyer(s, s.ship.location, good);
  if (buyer && qty > frontierRoom(s, buyer)) return `The lab has room for ${Math.max(0, frontierRoom(s, buyer))} more units.`;
  if (input && qty > input.room) return `The works can accept ${input.room} more units for production.`;
  const budget = input?.cash ?? (route ? marketAllowance(s, route, s.ship.location) : Infinity);
  if (budget !== Infinity && quote(s, s.ship.location, good, qty, 'sell').total > budget) {
    const amount = maxSell(s, good);
    return amount ? `The buyer can pay for up to ${amount} units today.` : 'The buyer cannot afford even one unit today.';
  }
  return null;
}

// The most you could buy now: stock, hold, cash.
export function maxBuy(s, good) {
  if (docked(s, good, 'buy') || !GOODS[good] || !canTradeHere(s, s.ship.location, good)) return 0;
  let hi = Math.min(offeredStock(s, good), holdFree(s));
  let lo = 0;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (quote(s, s.ship.location, good, mid, 'buy').total <= s.company.cash) lo = mid; else hi = mid - 1;
  }
  return lo;
}

export function maxSell(s, good) {
  const station = s.ship.location;
  if (docked(s, good) || !canTradeHere(s, station, good)) return 0;
  let hi = s.market.hold[good]?.qty ?? 0;
  const route = marketRoute(s, station, good);
  const input = inputMarket(s, station, good);
  if (!route && !input) return hi;
  const cash = input?.cash ?? marketAllowance(s, route, station);
  if (input) hi = Math.min(hi, input.room);
  const buyer = frontierBuyer(s, station, good);
  if (buyer) hi = Math.max(0, Math.min(hi, frontierRoom(s, buyer)));
  let lo = 0;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (quote(s, station, good, mid, 'sell').total <= cash) lo = mid; else hi = mid - 1;
  }
  return lo;
}

export function buy(s, good, qty) {
  const station = s.ship.location;
  const { total, avg } = quote(s, station, good, qty, 'buy');
  s.market.stations[station][good].stock -= qty;
  const h = s.market.hold[good] ?? { qty: 0, cost: 0, since: s.day };
  h.qty += qty;
  h.cost += total;
  s.market.hold[good] = h;
  s.company.cash -= total;
  const route = marketRoute(s, station, good);
  if (route) marketCashflow(s, route, station, total);
  bookFlagshipFinance(s, { tradeBuy: total });
  s.stats.trade = { ...(s.stats.trade ?? {}), bought: (s.stats.trade?.bought ?? 0) + total };
  see(s, station);
  return { total, avg };
}

export function sell(s, good, qty) {
  const station = s.ship.location;
  const { total } = quote(s, station, good, qty, 'sell');
  const route = marketRoute(s, station, good);
  if (route) marketCashflow(s, route, station, -total);
  const receipt = deliverGoods(s, good, qty, total);
  if (inputMarket(s, station, good)) {
    receivePlayerInputs(s, station, good, qty, total);
    see(s, station);
  }
  return receipt;
}

// Settle a sale at the spot quote or at a posted tender price.
export function deliverGoods(s, good, qty, total) {
  const station = s.ship.location;
  s.market.stations[station][good].stock += qty;
  const sale=settleCargoSale(s,good,qty,total);
  if (tagOf(station, good) === 'needs') Factions.onRelief(s, station, qty);
  see(s, station);
  return sale;
}

// Caller validates the load and credits exactly one receiving inventory.
export function settleCargoSale(s,good,qty,total) {
  const h = s.market.hold[good];
  const basis = Math.round(h.cost * qty / h.qty);
  h.qty -= qty;
  h.cost -= basis;
  if (h.qty <= 0) delete s.market.hold[good];
  s.company.cash += total;
  bookFlagshipFinance(s, { tradeSell: total });
  const tr = s.stats.trade ?? {};
  s.stats.trade = { ...tr, sold: (tr.sold ?? 0) + total, profit: (tr.profit ?? 0) + total - basis, best: Math.max(tr.best ?? 0, total - basis) };
  return { total, avg: Math.round(total / qty), profit: total - basis };
}

export function consumeCargo(s, good, qty) {
  const row = s.market.hold[good];
  const used = Math.min(qty, row?.qty ?? 0);
  if (used <= 0) return 0;
  row.cost -= Math.round(row.cost * used / row.qty);
  row.qty -= used;
  if (row.qty <= 0) delete s.market.hold[good];
  return used;
}

export function recoverCargo(s, good, qty, cost = 0) {
  const recovered = Math.min(qty, holdFree(s));
  if (recovered <= 0) return 0;
  const row = s.market.hold[good] ??= { qty: 0, cost: 0, since: s.day };
  row.qty += recovered;
  row.cost += Math.round(cost * recovered / qty);
  return recovered;
}

// Lose a share of everything aboard (raiders, a jettison, a seizure).
export function loseGoods(s, share, onlyIllegal = false, looseOnly = false) {
  const lost = [];
  if(!looseOnly&&share>=1&&Street.carrying(s))lost.push(Street.lose(s));
  if(!looseOnly&&share>=1&&Rings.crate(s))lost.push(Rings.lose(s));
  const sealed=!looseOnly&&Bonded.loseLot(s,share,onlyIllegal);
  if(sealed)lost.push(sealed);
  Object.entries(s.market?.hold ?? {}).forEach(([g, h]) => {
    if (onlyIllegal && !GOODS[g].illegal) return;
    const n = share >= 1 ? h.qty : Math.floor(h.qty * share);
    if (n <= 0) return;
    consumeCargo(s, g, n);
    lost.push(`${n} ${GOODS[g].short.toLowerCase()}`);
  });
  return lost;
}

// ------------------------------------------------------------ the days

function driftOnce(s, stations = coreSystems, rng = s.marketRng) {
  stations.forEach((sys) => GOOD_IDS.forEach((g) => {
    const st = s.market.stations[sys.id][g];
    const normal = normalStock(sys.id, g);
    const noise = (rng.next() - 0.5) * normal * 0.04;
    if (!marketRoute(s, sys.id, g)) st.stock = Math.max(0, Math.round(st.stock + (normal - st.stock) * T.restockRate + noise));
    st.drift = round2(clamp(st.drift * (1 - T.driftRevert) + (rng.next() * 2 - 1) * T.driftStep, -T.driftMax, T.driftMax));
  }));
}

// Remember today's prices where you are.
export function see(s, station) {
  if (!station || !STATION_TRADE[station] || !s.market) return;
  const tradeGoods = systemById[station].wild ? GOOD_IDS.filter((good) => frontierBuyer(s, station, good)) : GOOD_IDS;
  s.market.seen[station] = { day: s.day ?? 1, prices: Object.fromEntries(tradeGoods.map((g) => [g, midPrice(s, station, g)])) };
}

export function receiveStock(s, station, good, quantity) {
  const stock = s.market.stations[station]?.[good];
  if (!stock) return;
  stock.stock = Math.min(2000, stock.stock + quantity);
  if (!s.ship.travelPlan && s.ship.location === station) see(s, station);
}

export function marketDay(s) {
  if (!s.market) initMarket(s);
  driftOnce(s);
  // Date-seeded frontier markets leave the saved core market stream intact.
  const frontierRng = new RNG((s.marketRng.seed ^ 0xba1c1ada ^ Math.imul(s.day, 0x9e3779b9)) >>> 0);
  driftOnce(s, frontierSystems, frontierRng);
  const surveyed = contactSystems.filter(({ region }) => chartKnown(s, region));
  if (surveyed.length) {
    const contactRng = new RNG((s.marketRng.seed ^ 0x73ec124c ^ Math.imul(s.day, 0x9e3779b9)) >>> 0);
    driftOnce(s, surveyed, contactRng);
  }
  if (!s.ship.travelPlan) see(s, s.ship.location);
}

// Customs at a tight station: arms in the hold get found some of the time.
export function onArrival(s, station) {
  see(s, station);
  const signed=Bonded.arrive(s,station);
  Street.inspect(s,station);
  const sealed=Rings.arrival(s,station)??signed;
  if (!looseArms(s) || securityOf(s, station) < T.customsMinSecurity) return sealed;
  if (s.marketRng.next() >= T.customsChance * Factions.lawMult(s, station)) return sealed;
  const value = Object.entries(s.market.hold).filter(([g]) => GOODS[g].illegal).reduce((a, [g, h]) => a + h.qty * GOODS[g].base, 0);
  const fine = Math.round(value * T.customsFineShare);
  const lost = loseGoods(s, 1, true, true);
  s.company.cash -= fine;
  bookFlagshipFinance(s, { fees: fine });
  s.heat = (s.heat ?? 0) + T.customsHeat;
  s.stats.fines = (s.stats.fines ?? 0) + fine;
  Factions.onCustomsSeized(s, station);
  const msg = `Customs at ${systemById[station].short} searched the hold and seized ${lost.join(', ')}. Fined ${formatTallies(fine)}.`;
  s.log(msg);
  return msg;
}

// ------------------------------------------------------------ the view

export function marketView(s) {
  const here = s.ship.location;
  const open = !docked(s);
  const goods = GOOD_IDS.map((g) => {
    const legal = canTradeHere(s, here, g);
    const h = s.market.hold[g];
    const route = marketRoute(s, here, g);
    const input = inputMarket(s, here, g);
    // Best place you know of to sell it, from what you've seen.
    const known = Object.entries(s.market.seen).filter(([id]) => id !== here && (!systemById[id].wild || frontierBuyer(s, id, g)) && (!GOODS[g].illegal || securityOf(s, id) <= T.illegalMaxSecurity))
      .map(([id, v]) => ({ id, price: Math.round((v.prices[g] ?? 0) * (1 - T.spread / 2)), age: (s.day ?? 1) - v.day }))
      .filter((k) => k.price > 0).sort((a, b) => b.price - a.price)[0] ?? null;
    return {
      id: g, name: GOODS[g].name, short: GOODS[g].short, blurb: GOODS[g].blurb, illegal: !!GOODS[g].illegal,
      tag: tagOf(here, g), legal, stock: s.market.stations[here]?.[g]?.stock ?? 0,
      buy: legal && !docked(s, g, 'buy') ? buyPrice(s, here, g) : null,
      sell: legal && !docked(s, g) ? sellPrice(s, here, g) : null,
      usual: usualPrice(here, g),
      held: h?.qty ?? 0, avgCost: h ? Math.round(h.cost / h.qty) : 0,
      maxBuy: open ? maxBuy(s, g) : 0,
      maxSell: open ? maxSell(s, g) : 0, buyerFunds: open ? input?.cash ?? (route ? marketAllowance(s, route, here) : null) : null,
      factoryOrder: open && input ? input.room : null,
      offered: docked(s, g, 'buy') ? 0 : offeredStock(s, g),
      known
    };
  });
  return {
    open, station: here, goods, spotGood: open && frontierBuyer(s, here)?.good,
    capacity: s.getCargoCapacity(), used: holdUsed(s), reserved: reservedFor(s, s.ship.activeContract), free: holdFree(s),
    makes: STATION_TRADE[here]?.makes ?? [], needs: STATION_TRADE[here]?.needs ?? [],
    stats: s.stats.trade ?? {}
  };
}

// For the bot and the UI hint: the best known run from here, per unit.
export function bestRun(s, from, to) {
  return GOOD_IDS.filter((g) => canTradeHere(s, from, g) && canTradeHere(s, to, g)).map((g) => {
    const seen = s.market.seen[to];
    const fresh = seen && (s.day - seen.day) <= T.intelDays;
    const sellThere = Math.round((fresh ? seen.prices[g] : usualPrice(to, g)) * (1 - T.spread / 2));
    return { good: g, margin: sellThere - buyPrice(s, from, g), buy: buyPrice(s, from, g), sell: sellThere };
  }).sort((a, b) => b.margin / b.buy - a.margin / a.buy)[0] ?? null;
}

// ------------------------------------------------------------ convoys

// A convoy met at an action point: it buys your legal cargo at a fair flat
// price, or, if your hold is empty of it, sells you some of what it carries.
export function convoyOffer(s) {
  const legal = Object.entries(s.market?.hold ?? {}).filter(([g]) => !GOODS[g].illegal);
  if (legal.length) {
    const qty = legal.reduce((a, [, h]) => a + h.qty, 0);
    const total = Math.round(legal.reduce((a, [g, h]) => a + h.qty * GOODS[g].base * T.convoyBuys, 0));
    const basis = legal.reduce((a, [, h]) => a + h.cost, 0);
    return { mode: 'sell', qty, total, basis, goods: legal.map(([g]) => g) };
  }
  const options = GOOD_IDS.filter((g) => !GOODS[g].illegal);
  const good = options[((s.day ?? 1) * 7 + (s.ship.travelPlan?.activePoint ?? 0) * 3) % options.length];
  const price = Math.round(GOODS[good].base * T.convoySells);
  const free = s.ship.travelPlan ? Math.max(0, s.getCargoCapacity() - reservedFor(s, s.ship.activeContract) - holdUsed(s)) : 0;
  const qty = Math.max(0, Math.min(T.convoyLot, free, Math.floor(Math.max(0, s.company.cash) / price)));
  return { mode: 'buy', good, qty, price, total: qty * price };
}

export function convoyTrade(s) {
  const o = convoyOffer(s);
  if (o.mode === 'sell') {
    o.goods.forEach((g) => delete s.market.hold[g]);
    s.company.cash += o.total;
    bookFlagshipFinance(s, { tradeSell: o.total });
    const tr = s.stats.trade ?? {};
    s.stats.trade = { ...tr, sold: (tr.sold ?? 0) + o.total, profit: (tr.profit ?? 0) + o.total - o.basis };
    return `sold ${o.qty} units to the convoy, +${formatTallies(o.total)}`;
  }
  if (!o.qty) return null;
  const h = s.market.hold[o.good] ?? { qty: 0, cost: 0, since: s.day };
  h.qty += o.qty;
  h.cost += o.total;
  s.market.hold[o.good] = h;
  s.company.cash -= o.total;
  bookFlagshipFinance(s, { tradeBuy: o.total });
  s.stats.trade = { ...(s.stats.trade ?? {}), bought: (s.stats.trade?.bought ?? 0) + o.total };
  return `bought ${o.qty} ${GOODS_NAME(o.good)}, -${formatTallies(o.total)}`;
}
