// The shipyard: a used-ship market at each yard station, custom builds, trade-ins and
// ship financing. Rules (The Forge's terms):
//   - You trade your current ship in. Its value first pays off what you still
//     owe on it; whatever is left over (equity) counts toward the new ship.
//   - The bank wants 10% of the price up front, in cash or equity, and won't
//     lend to a company with more than one missed payment on its record.
//   - A new loan starts on the usual two-year schedule. Missed-payment strikes
//     follow you: it's the same bank.
//   - Custom builds take a 10% deposit when ordered and are delivered at the
//     yard that built them; take delivery while docked there.
import { formatTallies } from '../currency.js';
import { inDefault } from './DebtRecovery.js';
import { serviceBlocker } from './HullLifecycle.js';
import { createLoan } from './Loan.js';
import { buildShip, designOptions, designPrice, designRacks, designStats, normalizeDesign, sanitizeShipName, tradeInValue } from './ShipBuilder.js';
import * as Trade from './Trade.js';
import { yardPlan, fitHull } from './Industry.js';
import { loadStores } from './FlightEquipment.js';
import { COMPONENTS, FRAMES, SHIP_CLASSES, SHIPYARD_RULES as R, USED_QUIRKS_BAD, USED_QUIRKS_GOOD, SHIP_NAME_PARTS } from '../data/shipyard.js';
import { DIFFICULTIES } from '../data/rules.js';
import { systemById } from '../data/systems.js';
import { offloadForTrade, tradeInFlightDeckBlocker } from './Hangar.js';
import { standingWith } from './Factions.js';
import { FACTIONS } from '../data/factions.js';
import { compactHangar } from '../data/smallCraft.js';

const CLASS_IDS = Object.keys(SHIP_CLASSES).filter((id) => !SHIP_CLASSES[id].yard && !SHIP_CLASSES[id].customOnly);

const smallTraders = CLASS_IDS.filter(id => FRAMES[SHIP_CLASSES[id].design.frame].minCrew <= 3);

// Keep one small commercial berth even in a naval yard. Capital designs
// remain orderable between used auctions. No additional random draws.
export function yardSlot(systemId, day, index) {
  const local = Object.keys(SHIP_CLASSES).filter(id => SHIP_CLASSES[id].yard === systemId);
  const month = Math.floor((day-1)/R.marketRefreshDays);
  const specialty = local[index];
  if (specialty && systemId === 'arclight-yard' && index !== month % local.length)
    return [smallTraders[(month + index) % smallTraders.length]];
  if (specialty) return [specialty];
  return index === R.listingsPerYard-1 ? smallTraders : CLASS_IDS;
}

function registryNumber(rng) { return `NC-${rng.int(1000, 9999)}`; }

function usedListing(s, systemId, index) {
  const { rng } = s;
  const pool = yardSlot(systemId,s.day,index);
  const classId = pool.length === 1 ? pool[0] : rng.pick(pool);
  const cls = SHIP_CLASSES[classId];
  const ageYears = rng.int(4, 26);
  const condition = Math.max(48, Math.min(94, Math.round(94 - ageYears * 1.4 + rng.int(-6, 6))));
  const quirks = [];
  if (ageYears > 10 && rng.next() < 0.4 + ageYears / 60) quirks.push(rng.pick(USED_QUIRKS_BAD));
  if (rng.next() < 0.3) quirks.push(rng.pick(USED_QUIRKS_GOOD.filter((q) => !quirks.includes(q))));
  const newPrice = designPrice(cls.design);
  const price = Math.round((newPrice * Math.max(0.38, 1 - 0.032 * ageYears) * (0.55 + 0.45 * condition / 100)) / 500) * 500;
  const name = `${rng.pick(SHIP_NAME_PARTS.first)} ${rng.pick(SHIP_NAME_PARTS.second)}`;
  return { id: `U-${systemId}-${s.day}-${index}`, classId, name, ageYears, condition, quirks, price, registry: registryNumber(rng) };
}

// Restocks the yard you're docked at every 30 days. Called by the daily tick
// (never by the UI), so looking at the market never changes the game.
export function refreshShipMarket(s) {
  const here = s.ship.location;
  if (s.ship.travelPlan || !systemById[here]?.yard) return;
  s.shipMarket = s.shipMarket ?? {};
  const market = s.shipMarket[here];
  if (!market || s.day - market.day >= R.marketRefreshDays) {
    s.shipMarket[here] = { day: s.day, listings: Array.from({ length: R.listingsPerYard }, (_, i) => usedListing(s, here, i)) };
  }
}

export function getShipMarket(s) {
  if (s.ship.travelPlan || !s.currentSystem.yard) return [];
  return s.shipMarket?.[s.ship.location]?.listings ?? [];
}

export function getYardBlocker(s, { keepsShip = false } = {}) {
  if (s.isOver) return 'The company is closed.';
  if (s.hasBlockingEvent) return 'Deal with the current situation first.';
  if (s.ship.travelPlan) return 'Dock at a shipyard first.';
  if (!s.hasShipyard()) return 'No shipyard here. The Bridge chart shows which ports have yards.';
  if (s.ship.activeContract) return 'Finish your contract first.';
  if (s.comeback?.ashore || (!keepsShip && s.comeback?.lease)) return 'Only an owned ship can be traded in.';
  if (!keepsShip && serviceBlocker(s.ship)) return serviceBlocker(s.ship);
  if (!keepsShip && s.ship.prizeTitle === 'off-book') return 'A licensed yard cannot accept an off-book hull as a trade-in.';
  if (!keepsShip && Trade.holdUsed(s)) return 'Sell the trade goods in the hold first.';
  return null;
}

// The deal for a ship at `price`, of which `paid` is already paid (a deposit).
export function quoteShip(s, { price, paid = 0, maxCrew = Infinity }) {
  const tradeIn = s.comeback?.lease || s.comeback?.ashore ? 0 : tradeInValue(s.ship, s.day);
  const owed = Math.max(0, Math.ceil(s.loan.balance));
  const equity = tradeIn - owed;
  const due = price - paid;
  const cashOutright = Math.max(0, due - equity);
  const cashBack = Math.max(0, equity - due); // a trade-in worth more than the new ship
  const downPayment = Math.max(0, Math.round(price * R.downPayment) - paid - Math.max(0, equity)) + Math.max(0, -equity);
  const principal = Math.max(0, due - equity - downPayment);
  const loan = principal > 0 ? createLoan({ principal, apr: DIFFICULTIES[s.difficulty].apr, startDay: s.day }) : null;
  let blocker = getYardBlocker(s);
  blocker ??= tradeInFlightDeckBlocker(s);
  if (!blocker && s.company.crew.length > maxCrew) blocker = `Your ${s.company.crew.length} crew won't fit in ${maxCrew} bunks.`;
  const financeBlocker = blocker
    ?? (inDefault(s) ? 'The lender has suspended new financing during default.' : null)
    ?? (s.loan.strikes > R.maxStrikesToFinance ? `${s.loan.lender} won't lend with ${s.loan.strikes} missed payments on your record.` : null)
    ?? (s.company.cash < downPayment ? `Needs ${formatTallies(downPayment)} down (you have ${formatTallies(Math.max(0, s.company.cash))}).` : null);
  const outrightBlocker = blocker ?? (s.company.cash < cashOutright ? `Needs ${formatTallies(cashOutright)} in cash.` : null);
  return {
    price, paid, tradeIn, owed, equity, due, cashOutright, cashBack, downPayment, principal,
    weeklyPayment: loan?.weeklyPayment ?? 0, blocker, financeBlocker, outrightBlocker
  };
}

// Swaps the company onto a new ship and settles the money.
function completePurchase(s, newShip, quote, financed, label) {
  const old = s.ship;
  if (old.boardingKit) newShip.boardingKit = { ...old.boardingKit };
  offloadForTrade(s);
  const cashSpent = financed ? quote.downPayment : quote.cashOutright;
  s.company.cash -= cashSpent;
  s.trackFinance({ otherExpense: Math.max(0, cashSpent) });
  if (quote.cashBack > 0) { s.company.cash += quote.cashBack; s.trackFinance({ income: quote.cashBack }); }
  // The trade-in clears what was owed on the old ship.
  const prior = s.loan;
  const strikes = prior.strikes;
  const missed = prior.missedPayments;
  if (financed && quote.principal > 0) {
    s.loan = { ...createLoan({ principal: quote.principal, apr: DIFFICULTIES[s.difficulty].apr, startDay: s.day }), strikes, missedPayments: missed,
      onTimeStreak: prior.onTimeStreak, ...(prior.deferral ? { deferral: prior.deferral } : {}) };
  } else {
    // Owned outright. If this clears the original loan, checkLoanPaidOff below
    // records the payoff (and wins the game if it was still running).
    s.loan = { ...prior, balance: 0 };
  }
  newShip.captain = old.captain;
  newShip.location = old.location;
  newShip.jumps = 0;
  newShip.historyLog = [`Day ${s.day}: ${label}. Traded in the ${old.name}.`];
  s.company.fleet[0] = newShip;
  s.ship = newShip;
  s.ship.crewCount = s.company.crew.length;
  s.stats.shipsOwned = (s.stats.shipsOwned ?? 1) + 1;
  s.stats.missionsOnEarlierShips = s.stats.missionsSucceeded + s.stats.missionsPartial + s.stats.missionsFailed;
  s.say(`${label}: the ${newShip.name} (${newShip.hullClass}) is yours. The ${old.name} went in trade for ${formatTallies(quote.tradeIn)}.${quote.principal > 0 && financed ? ` New loan ${formatTallies(quote.principal)} at ${formatTallies(s.loan.weeklyPayment)} a week, first payment day ${s.loan.nextDueDay}.` : ' Paid in full.'}`);
  s.checkLoanPaidOff();
  return { ok: true, message: s.lastMessage };
}

export function buyUsedShip(s, listingId, financed = true) {
  const g = s.guard(); if (g) return g;
  const listing = getShipMarket(s).find((l) => l.id === listingId);
  const cls = listing ? SHIP_CLASSES[listing.classId] : null;
  if (!listing || !cls) return s.say('That ship has already been sold.', false);
  const clearance = hullClearance(s, cls.design);
  if (clearance) return s.say(clearance, false);
  const stats = designStats(cls.design);
  const quote = quoteShip(s, { price: listing.price, maxCrew: stats.maxCrew });
  const blocker = financed ? quote.financeBlocker : quote.outrightBlocker;
  if (blocker) return s.say(`Can't buy the ${listing.name}: ${blocker}`, false);
  const ship = buildShip({
    design: cls.design, name: listing.name, registry: listing.registry, condition: listing.condition, quirks: listing.quirks,
    location: s.ship.location, classId: listing.classId, value: listing.price, ageYears: listing.ageYears, day: s.day, rng: s.rng
  });
  s.shipMarket[s.ship.location].listings = s.shipMarket[s.ship.location].listings.filter((l) => l.id !== listingId);
  return completePurchase(s, ship, quote, financed, `Bought the used ${cls.name}`);
}

export function designFitBlocker(normalized) {
  if (normalized.frame === 'light' && ['missiles', 'rail'].includes(normalized.hardpoints)) return 'This mount needs a larger hull than the light frame.';
  if (normalized.frame === 'ferry' && ['missiles', 'rail'].includes(normalized.hardpoints)) return 'The packet ferry has no mount rated for this weapon.';
  const { power, fit, cargoTotal } = designStats(normalized);
  const oversized = designOptions(normalized).find(({ fit: part }) => part.tier > fit.tier + 1);
  if (oversized) return `${oversized.name} is too large for this tier ${fit.tier} frame.`;
  if (normalized.mission === 'deck' && FRAMES[normalized.frame].flightDeck) return 'This hull already has a flight deck. Choose another mission bay to keep your cargo space.';
  if (normalized.mission === 'deck' && fit.tier < 3) return 'A compact craft deck needs at least a tier 3 hull.';
  if (power.margin < 0) return `The design draws ${power.demand} power. The plant supplies ${power.capacity}.`;
  if (fit.used > fit.capacity) return `This design uses ${fit.used} fitting points. The hull has ${fit.capacity}.`;
  if (cargoTotal < 0) return 'The fittings take more cargo space than this hull has.';
  return null;
}

export function clearanceBlocker(s, option) {
  if (!s || !option.clearance) return null;
  const { faction, standing, reputation } = option.clearance;
  if (s.reputation >= reputation && standingWith(s, faction) >= standing) return null;
  return `${option.name} needs reputation ${reputation} and ${FACTIONS[faction].label} standing ${standing}.`;
}

export const hullClearance = (s, design) => clearanceBlocker(s, FRAMES[design.frame]);

function partYardBlocker(option, station, s) {
  return (option.yard && option.yard !== station ? `${option.name} is built at ${systemById[option.yard].short}.` : null)
    ?? clearanceBlocker(s, option);
}

export function designYardBlocker(design, station, s = null) {
  const normalized = normalizeDesign(design);
  if (normalized.pattern) return 'Commission company drawings at your own slipway.';
  const hull = FRAMES[normalized.frame];
  if (hull.salvageOnly) return 'The Petrel frame is available as recovered salvage.';
  if (hull.privateOnly && !s?.ownShipyardOnline(station)) return 'This frame needs your own operating shipyard.';
  return designFitBlocker(normalized)
    ?? [hull, ...designOptions(normalized)].map((part) => partYardBlocker(part, station, s)).find(Boolean)
    ?? null;
}

export function quoteYardRefit(s, slot, part) {
  const options = Object.hasOwn(COMPONENTS, slot) ? COMPONENTS[slot].options : {};
  const old = s.ship.design ? normalizeDesign(s.ship.design) : null;
  if (!old || !Object.hasOwn(options, part) || (old[slot] === part && !old.pattern?.[slot])) return { blocker: 'Select a different component for this hull.' };
  const selected = options[part];
  const previous = options[old[slot]];
  const design = normalizeDesign({ ...old, [slot]: part });
  if (design.pattern) delete design.pattern[slot];
  const stats = designStats(design);
  const cargo = Math.max(0, s.getCargoCapacity() + stats.cargoTotal - designStats(old).cargoTotal);
  const price = 2500 + Math.max(0, selected.price - Math.round(previous.price * 0.35));
  const blocker = getYardBlocker(s, { keepsShip: true })
    ?? serviceBlocker(s.ship)
    ?? (s.taskFleetFor('flagship') ? 'Remove the ship from its fleet before refitting.' : null)
    ?? partYardBlocker(selected, s.ship.location, s)
    ?? designFitBlocker(design)
    ?? (!designRacks(design) && (s.ship.hangar?.orders?.length || s.ship.hangar?.craft?.length) ? 'Clear the deck before removing it.' : null)
    ?? (s.company.crew.length > stats.maxCrew ? 'The crew needs more bunks.' : null)
    ?? (Trade.holdUsed(s) > cargo ? 'Unload the excess cargo before changing this component.' : null)
    ?? (s.company.cash < price ? 'The company cannot cover this refit.' : null);
  const days = Math.min(8, 1 + Math.ceil(selected.price / 16000) + Number(stats.fit.tier >= 4));
  return { blocker, price, stats, cargo, days, name: selected.name };
}

const refitCompartment = { bridge: 'bridge', reactor: 'reactor', drive: 'engines', sensors: 'sensors', hardpoints: 'weaponsBay' };

export function refitShip(s, slot, part) {
  const g = s.guard(); if (g) return g;
  const quote = quoteYardRefit(s, slot, part);
  if (quote.blocker) return s.say(quote.blocker, false);
  s.company.cash -= quote.price;
  s.trackFinance({ otherExpense: quote.price });
  s.ship.yardWork = { kind: 'component-refit', port: s.ship.location, readyDay: s.day + quote.days, slot, part };
  return s.say(`Booked ${quote.name} for ${formatTallies(quote.price)}. Ready on day ${s.ship.yardWork.readyDay}.`);
}

export function completeComponentRefit(s, ship, work) {
  const old = normalizeDesign(ship.design);
  const design = normalizeDesign({ ...old, [work.slot]: work.part });
  if (design.pattern) delete design.pattern[work.slot];
  const stats = designStats(design);
  const cargo = s.getCargoCapacity() + stats.cargoTotal - designStats(old).cargoTotal;
  if (Trade.holdUsed(s) > Math.max(0, cargo) || s.company.crew.length > stats.maxCrew
    || (!designRacks(design) && (ship.hangar?.orders?.length || ship.hangar?.craft?.length))) {
    if (work.readyDay === s.day) s.log('The yard needs the excess cargo, crew or embarked craft removed before completing the refit.');
    return false;
  }
  const options = COMPONENTS[work.slot].options;
  const change = stats.price - designStats(old).price;
  Object.assign(ship, {
    design, minCrew: stats.minCrew, optimalCrew: stats.optimalCrew, maxCrew: stats.maxCrew,
    cargoCapacity: stats.cargoCapacity, fuelCapacity: stats.fuelCapacity,
    dailyFuelConsumption: stats.dailyFuel,
    shipValue: Math.max(0, ship.shipValue + change)
  });
  if (ship.templateId === 'petrel' && ship.hangar) ship.hangar.refit = designRacks(design) > 0;
  else if (designRacks(design)) ship.hangar ??= compactHangar();
  else if (ship.templateId !== 'petrel') delete ship.hangar;
  ship.fuel = Math.min(ship.fuel, s.getFuelCapacity());
  const compartment = refitCompartment[work.slot];
  if (work.slot === 'hardpoints' && !stats.hasWeapons) delete ship.compartments.weaponsBay;
  else if (compartment) ship.compartments[compartment] = 100;
  loadStores(ship);
  const message = `Installed ${options[work.part].name} on ${ship.name}.`;
  ship.historyLog.unshift(`Day ${s.day}: ${message}`);
  s.log(message);
  return true;
}

export function yardSupply(s, stats) {
  const deposit = Math.round(stats.price * R.orderDeposit);
  return yardPlan(s, s.ship.location, stats.buildDays, deposit - Math.round(deposit * R.cancelRefund));
}

export function orderShip(s, design, name) {
  const g = s.guard(); if (g) return g;
  const blocker = getYardBlocker(s, { keepsShip: true }) ?? designYardBlocker(design, s.ship.location, s);
  if (blocker) return s.say(`Can't order a ship: ${blocker}`, false);
  if (s.shipOrder) return s.say(`The yard is already building the ${s.shipOrder.name}.`, false);
  const d = normalizeDesign(design);
  const stats = designStats(d);
  const deposit = Math.round(stats.price * R.orderDeposit);
  if (s.company.cash < deposit) return s.say(`The yard wants a ${formatTallies(deposit)} deposit to start building.`, false);
  s.company.cash -= deposit;
  s.trackFinance({ otherExpense: deposit });
  const supply = yardSupply(s, stats);
  fitHull(s, supply);
  const shipName = sanitizeShipName(name, 'New Venture');
  s.shipOrder = { design: d, name: shipName, price: stats.price, deposit, yard: s.ship.location, orderedDay: s.day, readyDay: s.day + supply.days, localKits: supply.kits, registry: registryNumber(s.rng) };
  return s.say(`Ordered the ${shipName} at ${s.currentSystem.short}: ${formatTallies(stats.price)}, ${formatTallies(deposit)} deposit paid. ${supply.kits ? supply.kits + ' local kits fitted. ' : ''}Ready on day ${s.shipOrder.readyDay}.`);
}

export function cancelShipOrder(s) {
  const g = s.guard(); if (g) return g;
  const order = s.shipOrder;
  if (!order) return { ok: false, message: 'No ship on order.' };
  const refund = Math.round(order.deposit * R.cancelRefund);
  s.company.cash += refund;
  s.trackFinance({ income: refund });
  s.shipOrder = null;
  return s.say(`Cancelled the ${order.name}. The yard kept half the deposit and refunded ${formatTallies(refund)}.`);
}

export function getDeliveryQuote(s) {
  const order = s.shipOrder;
  if (!order) return null;
  const quote = quoteShip(s, { price: order.price, paid: order.deposit, maxCrew: designStats(order.design).maxCrew });
  let blocker = null;
  if (s.day < order.readyDay) blocker = `Still being built: ready on day ${order.readyDay}.`;
  else if (s.ship.location !== order.yard || s.ship.travelPlan) blocker = `Dock at ${systemById[order.yard].short} to take delivery.`;
  return { ...quote, order, blocker: blocker ?? quote.blocker, financeBlocker: blocker ?? quote.financeBlocker, outrightBlocker: blocker ?? quote.outrightBlocker };
}

export function takeDelivery(s, financed = true) {
  const g = s.guard(); if (g) return g;
  const quote = getDeliveryQuote(s);
  if (!quote) return { ok: false, message: 'No ship on order.' };
  const blocker = financed ? quote.financeBlocker : quote.outrightBlocker;
  if (blocker) return s.say(`Can't take delivery: ${blocker}`, false);
  const { order } = quote;
  const ship = buildShip({ design: order.design, name: order.name, registry: order.registry, location: order.yard, value: order.price, day: s.day });
  ship.fuel = ship.fuelCapacity;
  s.shipOrder = null;
  return completePurchase(s, ship, quote, financed, `Took delivery of the ${order.name}`);
}

export function renameShip(s, name) {
  const clean = sanitizeShipName(name, '');
  if (!clean) return s.say('Give the ship a name (letters, numbers, spaces).', false);
  const old = s.ship.name;
  if (clean === old) return { ok: true, message: 'Same name.' };
  s.ship.name = clean;
  s.ship.historyLog.unshift(`Day ${s.day}: Renamed from ${old}.`);
  return s.say(`The ${old} is now the ${clean}. The crew paints the new name on the bow.`);
}
