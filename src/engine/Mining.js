import { formatTallies } from '../currency.js';
import { MINING_RULES as RULES, ORE_FIELDS, ORE_REFINERIES } from '../data/mining.js';
import { laneDays, systemById } from '../data/systems.js';
import { chartKnown } from './Contacts.js';
import { safetyBlocker } from './CrewSafety.js';
import { jobBlocker } from './Characters.js';
import { inDefault } from './DebtRecovery.js';
import { isAdrift } from './Derelict.js';
import { hasEquipment } from './FittingMarket.js';
import { miningDronesReady, useMiningDrones } from './FlightEquipment.js';
import * as Fleet from './Fleet.js';
import * as Reach from './Reach.js';
import { holdFree, receiveStock } from './Trade.js';
import { standingWith, ownerOf } from './Factions.js';

const short = (id) => systemById[id].short;
const own = (table, key) => Object.hasOwn(table, key);
const booked = (value, limit = 1e9) => Number.isSafeInteger(value) && value >= 0 ? Math.min(value, limit) : 0;
const moneyKeys = ['receipts', 'payroll', 'fuel', 'dock', 'repair', 'supplies', 'escort', 'other'];
const costKeys = { wages: 'payroll', fuel: 'fuel', fees: 'dock', repair: 'repair', otherExpense: 'other' };
const account = (raw) => Object.fromEntries(moneyKeys.map((key) => [key, booked(raw?.[key])]));
const job = { type: 'Mining' };

export const newMining = () => ({ claims: {}, kilns: {}, hand: null });

function emptyClaim() {
  return { scan: 0, permit: 0, stock: 0, sold: 0, lost: 0, setup: 0, assignment: null,
    manual: account(), fleet: account(), reports: [] };
}

function emptyKiln(port) {
  const spec = ORE_REFINERIES[port];
  return { feed: 0, cash: spec.cash, orders: spec.orders, output: 0, received: 0 };
}

export function fleetClaim(s, entryId) {
  if (!entryId || entryId === 'flagship') return null;
  return Object.entries(s.mining?.claims ?? {}).find(([, claim]) => claim.assignment?.shipId === entryId)?.[0] ?? null;
}

export const carriedByPlayer = (s) => s.isFleetView ? 0 : s.mining?.hand?.cargo ?? 0;
const carried = (s, id) => s.mining.hand?.id === id ? s.mining.hand.cargo : 0;
const extracted = (s, id, claim) => claim.stock + claim.sold + claim.lost + carried(s, id) + (claim.assignment?.cargo ?? 0);
const remaining = (s, id, claim) => Math.max(0, ORE_FIELDS[id].reserve - extracted(s, id, claim));

function loadLeg(raw, ship) {
  return raw && ship.travelPlan && raw.from === ship.travelPlan.from && raw.to === ship.travelPlan.to
    ? { from: raw.from, to: raw.to, covered: raw.covered === true, checked: raw.checked === true } : null;
}

export function loadMining(s, raw) {
  const book = newMining();
  const used = new Set();
  for (const [id, field] of Object.entries(ORE_FIELDS)) {
    const saved = raw?.claims?.[id];
    if (!saved) continue;
    const claim = emptyClaim();
    claim.scan = booked(saved.scan, s.day + RULES.scanDays);
    claim.permit = claim.scan <= s.day ? booked(saved.permit, s.day) : 0;
    if (!claim.scan) continue;
    claim.setup = booked(saved.setup);
    claim.manual = account(saved.manual);
    claim.fleet = account(saved.fleet);
    claim.reports = Array.isArray(saved.reports) ? saved.reports.filter((r) => typeof r === 'string')
      .slice(0, RULES.maxReceipts).map((r) => r.slice(0, 240)) : [];
    book.claims[id] = claim;
    if (!claim.permit) continue;
    claim.sold = booked(saved.sold, field.reserve);
    claim.lost = booked(saved.lost, field.reserve - claim.sold);
    claim.stock = booked(saved.stock, field.reserve - claim.sold - claim.lost);
    const max = field.reserve - claim.sold - claim.lost - claim.stock;
    const fleet = saved.assignment;
    const entry = fleet && s.getFleetShip(fleet.shipId);
    if (entry && !used.has(entry.id) && !s.getOtherRegularDuty(entry.id)) {
      used.add(entry.id);
      claim.assignment = {
        shipId: entry.id, cargo: booked(fleet.cargo, max), hired: fleet.hired === true,
        destination: fleet.destination === field.port || (own(ORE_REFINERIES, fleet.destination) && systemById[fleet.destination].region === systemById[field.port].region)
          ? fleet.destination : field.refinery,
        ready: !entry.ship.travelPlan && entry.ship.location === field.port ? booked(fleet.ready, s.day + RULES.shiftDays) : 0,
        leg: loadLeg(fleet.leg, entry.ship),
      };
    } else if (fleet) claim.lost += booked(fleet.cargo, max);
    const hand = raw.hand;
    if (hand?.id === id) {
      const cargo = booked(hand.cargo, field.reserve - claim.sold - claim.lost - claim.stock - (claim.assignment?.cargo ?? 0));
      const ready = !s.ship.travelPlan && s.ship.location === field.port ? booked(hand.ready, s.day + RULES.shiftDays) : 0;
      if (cargo || ready) book.hand = { id, cargo, ready, hired: hand.hired === true, leg: loadLeg(hand.leg, s.ship) };
    }
  }
  for (const [port, spec] of Object.entries(ORE_REFINERIES)) {
    const saved = raw?.kilns?.[port];
    if (saved) book.kilns[port] = { feed: booked(saved.feed, spec.bin), cash: booked(saved.cash),
      orders: booked(saved.orders, spec.orders), output: booked(saved.output), received: booked(saved.received) };
  }
  return book;
}

function report(s, claim, message) {
  claim.reports.unshift(`Day ${s.day}: ${message}`);
  claim.reports = claim.reports.slice(0, RULES.maxReceipts);
  s.log(message);
}

function pay(s, claim, channel, category, amount) {
  s.company.cash -= amount;
  s.trackFinance({ otherExpense: amount });
  if (channel) claim[channel][category] += amount;
  else claim.setup += amount;
}

export function recordFleetCost(s, entry, ledgerKey, amount) {
  const id = fleetClaim(s, entry.id);
  const category = costKeys[ledgerKey];
  if (id && category) s.mining.claims[id].fleet[category] += amount;
}

export function recordFlagshipCost(s, key, amount) {
  const hand = s.mining?.hand;
  if (hand && (hand.ready || hand.cargo)) s.mining.claims[hand.id].manual[key] += amount;
}

function kiln(s, port) { return s.mining.kilns[port] ?? emptyKiln(port); }

export function saleQuote(s, id, port, available) {
  if (!own(ORE_REFINERIES, port) || systemById[ORE_FIELDS[id].port].region !== systemById[port].region) return null;
  const spec = ORE_REFINERIES[port];
  const state = kiln(s, port);
  const room = spec.bin - state.feed;
  const goodwill = (s.standingAt(port) - 45) / 10 + (standingWith(s, ownerOf(s, port)) - 50) / 12;
  const price = Math.round(75 + ORE_FIELDS[id].grade / 2 + 22 * room / spec.bin + goodwill);
  const units = Math.min(available, room, Math.floor(state.cash / price));
  return { port, room, price, units, total: units * price, ...state, capacity: spec.bin, product: spec.product };
}

function sell(s, id, claim, cargo, port, channel, entry = null) {
  const quote = saleQuote(s, id, port, cargo.cargo);
  if (!quote?.units) return null;
  const state = s.mining.kilns[port] ??= emptyKiln(port);
  state.feed += quote.units;
  state.received += quote.units;
  state.cash -= quote.total;
  cargo.cargo -= quote.units;
  claim[channel].receipts += quote.total;
  claim.sold += quote.units;
  if (entry) Fleet.earn(s, entry, quote.total);
  else {
    s.company.cash += quote.total;
    s.trackFinance({ tradeSell: quote.total });
  }
  report(s, claim, `${entry?.ship.name ?? s.ship.name} sold ${quote.units} ore to ${short(port)} for ${formatTallies(quote.total)}.`);
  return quote;
}

function refineryDay(s) {
  for (const [port, state] of Object.entries(s.mining.kilns)) {
    const spec = ORE_REFINERIES[port];
    const room = 2000 - s.market.stations[port][spec.product].stock;
    const output = Math.min(room, Math.floor(Math.min(state.feed, spec.smelt) / RULES.orePerProduct),
      Math.floor(state.cash / (RULES.processCost * RULES.orePerProduct)));
    if (output < 1) continue;
    const value = Math.min(state.orders, output * RULES.orderValue);
    state.cash += value - output * RULES.orePerProduct * RULES.processCost;
    state.orders -= value;
    state.feed -= output * RULES.orePerProduct;
    state.output += output;
    receiveStock(s, port, spec.product, output);
  }
}

function rigBlocker(view) {
  const { ship } = view;
  if (!hasEquipment(ship, 'mining-rig') && !miningDronesReady(ship, job)) return 'Fit a mining rig or stock a mining drone bay.';
  if ((ship.compartments.engines ?? 0) < 40 || (ship.compartments.lifeSupport ?? 0) < 45) return 'Needs working engines and life support.';
  return jobBlocker(view.company.crew, job.type) ?? safetyBlocker(view.company.crew, ship, job, view.day);
}

function holdLimit(s, id, claim, view) {
  return Math.min(remaining(s, id, claim), RULES.yardLimit - claim.stock,
    view.getCargoCapacity(), Math.round(30 + ORE_FIELDS[id].grade / 4
      + (view.getBestCrew('engineering')?.effectiveSkill('engineering') ?? 30) / 4
      + view.mod('success_Mining') / 2));
}

function beginShift(s, id, claim, holder, view, entry = null) {
  const blocker = rigBlocker(view)
    ?? (!holdLimit(s, id, claim, view) ? 'The deposit is exhausted or its ore bins are full.' : null)
    ?? (s.company.cash < RULES.shiftCost || (entry && Fleet.fundsToday(s, entry) < RULES.shiftCost) ? 'The captain cannot fund cutting supplies.' : null);
  if (blocker) return blocker;
  if (!hasEquipment(view.ship, 'mining-rig')) useMiningDrones(view.ship, job);
  if (entry) Fleet.operatingSpend(s, entry, RULES.shiftCost, 'otherExpense');
  else pay(s, claim, 'manual', 'supplies', RULES.shiftCost);
  if (entry) {
    claim.fleet.other -= RULES.shiftCost;
    claim.fleet.supplies += RULES.shiftCost;
  }
  holder.ready = s.day + RULES.shiftDays;
  return null;
}

function finishShift(s, id, claim, holder, view) {
  const qty = holdLimit(s, id, claim, view);
  if (qty > 0) {
    claim.stock += qty;
    view.ship.applyCompartmentDamage('engineeringBay', 2);
    report(s, claim, `${view.ship.name} cut ${qty} units at ${ORE_FIELDS[id].name}. Ore is in the claim depot.`);
  }
  holder.ready = 0;
}

function siteBlocker(s, field) {
  if (s.ship.travelPlan || s.ship.location !== field.port) return `Dock at ${short(field.port)} to work this site.`;
  if (s.ship.activeContract || s.taskFleetFor('flagship')?.run) return 'Finish the current assignment first.';
  if (isAdrift(s)) return 'Finish the derelict operation before taking a mining claim.';
  return s.getImpoundBlocker('flagship', s.ship);
}

export function manualLaunchBlocker(s) {
  if (s.isFleetView) return null;
  const hand = s.mining?.hand;
  if (hand?.ready) return 'Finish the extraction shift or cancel it before departure.';
  if (hand?.cargo && hand.hired && s.company.cash < RULES.escortPrice) return 'The account cannot pay the mining escort. Change the escort order or add funds.';
  return null;
}

export function coverManualLaunch(s) {
  const hand = s.mining.hand;
  if (!hand?.cargo) return;
  const { from, to } = s.ship.travelPlan;
  const covered = hand.hired && s.company.cash >= RULES.escortPrice;
  hand.leg = { from, to, checked: false, covered };
  const claim = s.mining.claims[hand.id];
  if (covered) pay(s, claim, 'manual', 'escort', RULES.escortPrice);
  else if (hand.hired) report(s, claim, 'The fare left too little cash for an escort. The ship departed unprotected.');
}

export function checkRaid(s, entry = null) {
  const id = entry ? fleetClaim(s, entry.id) : s.mining.hand?.id;
  if (!id) return;
  const claim = s.mining.claims[id];
  const holder = entry ? claim.assignment : s.mining.hand;
  const ship = entry?.ship ?? s.ship;
  const leg = holder.leg;
  if (!holder.cargo || !leg || leg.checked || ship.travelPlan.daysRemaining > Math.ceil(ship.travelPlan.totalDays / 2)) return;
  leg.checked = true;
  const field = ORE_FIELDS[id];
  const security = (s.securityOf(leg.from) + s.securityOf(leg.to)) / 2;
  const boosted = Reach.conditionsAt(s, leg.from).some(({ type }) => type === 'pirate-surge');
  const chance = Math.max(10, Math.min(78, Math.round(20 + field.hazard / 2 - security / 3 + (boosted ? 15 : 0))));
  const roll = s.rng.int(1, 100);
  if (roll > chance) return;
  if (leg.covered && roll > 5) {
    report(s, claim, `A hired escort drove off ore raiders on the ${short(leg.from)}–${short(leg.to)} lane. All ${holder.cargo} units stayed aboard.`);
    return;
  }
  const stolen = Math.ceil(holder.cargo * (leg.covered ? 0.14 : 0.38));
  holder.cargo -= stolen;
  claim.lost += stolen;
  const damage = ship.applyDamage(leg.covered ? 4 : 9);
  report(s, claim, `Raiders caught ${ship.name} under load, took ${stolen} ore and damaged the hull by ${damage} points.`);
  if (!holder.cargo && !entry) s.mining.hand = null;
}

function assignmentBlocker(s, id, entry) {
  if (!entry) return 'Choose an owned fleet ship.';
  if (fleetClaim(s, entry.id) || s.taskFleetFor(entry.id) || s.getOtherRegularDuty(entry.id)
    || entry.rescue || entry.ship.travelPlan || entry.ship.activeContract) return 'Release the ship from its current work and dock first.';
  if (systemById[entry.ship.location].region !== systemById[ORE_FIELDS[id].port].region) return 'Dispatch the ship into this region first.';
  if (!entry.ship.captain?.isFit) return 'Appoint a fit captain in Fleet.';
  const view = s.fleetView(entry);
  if (view.getCargoCapacity() < 24) return 'The mine needs at least 24 units of cargo space.';
  return s.getImpoundBlocker(entry.id, entry.ship) ?? rigBlocker(view);
}

function hopWithin(s, entry, port) {
  const { ship } = entry;
  const sector = systemById[ship.location].region;
  return Fleet.fleetCourse(ship.location, port, (a, b) =>
    systemById[b].region === sector && Fleet.fleetLaneOpen(s, ship, a, b))?.[0] ?? null;
}

function launch(s, id, entry, holder, to, qty = 0) {
  const ship = entry.ship;
  const hop = hopWithin(s, entry, to);
  if (!hop) return;
  const laden = Boolean(qty || holder.cargo);
  const escort = laden && holder.hired ? RULES.escortPrice : 0;
  const days = laneDays(systemById[ship.location], systemById[hop]) + (laden ? RULES.loadedDelay : 0);
  const plan = Fleet.planFleetLeg(s, entry, hop, days, null, { extraCost: escort, reserveDays: 1 });
  if (plan.blocker || plan.cost + escort > s.company.cash) return;
  const field = ORE_FIELDS[id];
  const claim = s.mining.claims[id];
  if (qty) {
    claim.stock -= qty;
    holder.cargo += qty;
  }
  Fleet.launchFleetLeg(s, entry, plan);
  if (escort) {
    Fleet.operatingSpend(s, entry, escort, 'otherExpense');
    claim.fleet.other -= escort;
    claim.fleet.escort += escort;
  }
  holder.leg = laden ? { from: ship.location, to: hop, checked: false, covered: Boolean(escort) } : null;
  if (laden) report(s, claim, `${ship.name} is hauling ${holder.cargo} ore toward ${short(to)}. ${escort ? 'Hired escort aboard the lane.' : 'Running without escort.'}`);
  else if (!holder.ready) Fleet.report(s, entry, `Heading to ${field.name} to work the claim.`, false);
}

export function runMineShip(s, entry, view) {
  const id = fleetClaim(s, entry.id);
  if (!id) return false;
  const field = ORE_FIELDS[id];
  const claim = s.mining.claims[id];
  const holder = claim.assignment;
  const { ship } = entry;
  if (holder.cargo) {
    if (ship.location === holder.destination) {
      if (holder.destination === field.port) {
        claim.stock += holder.cargo;
        claim.assignment = null;
        entry.orders.hold = true;
        report(s, claim, `${ship.name} returned ${holder.cargo} ore to the claim and is holding.`);
        return true;
      }
      sell(s, id, claim, holder, ship.location, 'fleet', entry);
      if (!holder.cargo) holder.leg = null;
    } else launch(s, id, entry, holder, holder.destination);
    return true;
  }
  if (!holder.ready && !remaining(s, id, claim) && !claim.stock) {
    claim.assignment = null;
    entry.orders.hold = true;
    report(s, claim, `${entry.ship.name} finished the exhausted claim and is holding for new work.`);
    return true;
  }
  if (holder.ready) {
    if (s.day >= holder.ready) finishShift(s, id, claim, holder, view);
    return true;
  }
  if (ship.location !== field.port) {
    if (remaining(s, id, claim) || claim.stock) launch(s, id, entry, holder, field.port);
    return true;
  }
  const room = view.getCargoCapacity();
  const lot = Math.min(claim.stock, room, 144);
  const offer = saleQuote(s, id, holder.destination, lot);
  // A heavier ship waits to combine shifts instead of paying the fuel, wages
  // and escort on a long round trip for every small cut of ore.
  const target = Math.min(120, Math.max(24, Math.ceil(room * 0.80)));
  if (offer.units >= target || (offer.units > 0 && !remaining(s, id, claim))) {
    launch(s, id, entry, holder, holder.destination, offer.units);
  } else if (remaining(s, id, claim) && claim.stock < RULES.yardLimit) beginShift(s, id, claim, holder, view, entry);
  return true;
}

export function miningDay(s) {
  refineryDay(s);
  const { hand } = s.mining;
  if (hand?.ready && hand.ready <= s.day) {
    finishShift(s, hand.id, s.mining.claims[hand.id], hand, s);
    if (!hand.cargo) s.mining.hand = null;
  }
  for (const claim of Object.values(s.mining.claims)) {
    const holder = claim.assignment;
    if (holder && !s.getFleetShip(holder.shipId)) {
      claim.lost += holder.cargo;
      claim.assignment = null;
      report(s, claim, 'The mining ship left the roster. Its remaining ore was written off.');
    }
  }
}

const fail = (s, reason) => s.say(reason, false);

export function miningAction(s, action, id, arg) {
  const field = own(ORE_FIELDS, id) && ORE_FIELDS[id];
  if (!field) return fail(s, 'Choose a prospect on the chart.');
  const claim = s.mining.claims[id];
  const hand = s.mining.hand;
  const atSite = siteBlocker(s, field);
  const permitFee = 700 + field.grade * 5;
  if (action === 'survey') {
    const blocker = atSite ?? (claim?.scan ? 'The deposit is already surveyed or being mapped.' : null)
      ?? (s.ship.compartments.sensors < RULES.sensorFloor || !s.getBestCrew('navigation') ? 'Needs working sensors and a fit navigator.' : null)
      ?? (s.ship.fuel < RULES.scanFuel ? 'The survey needs four units of fuel.' : null)
      ?? (s.company.cash < 180 ? 'The account cannot cover the 180 GT survey fee.' : null);
    if (blocker) return fail(s, blocker);
    const opened = s.mining.claims[id] = emptyClaim();
    opened.scan = s.day + RULES.scanDays;
    s.ship.fuel -= RULES.scanFuel;
    pay(s, opened, null, null, 180);
    return s.say(`Survey of ${field.name} filed. Estimate available on day ${opened.scan}.`);
  }
  if (!claim?.scan || claim.scan > s.day) return fail(s, 'Finish the survey first.');
  if (action === 'claim') {
    const blocker = atSite ?? (claim.permit ? 'You already hold this claim.' : null)
      ?? (inDefault(s) ? 'A current lender account is required to register a new claim.' : null)
      ?? (s.company.cash < permitFee ? 'The account cannot cover the claim fee.' : null);
    if (blocker) return fail(s, blocker);
    pay(s, claim, null, null, permitFee);
    claim.permit = s.day;
    return s.say(`Claim registered at ${field.name} for ${formatTallies(permitFee)}.`);
  }
  if (!claim.permit) return fail(s, 'Register the claim before cutting ore.');
  if (action === 'assign') {
    if (claim.assignment) return fail(s, 'Release the assigned mining ship first.');
    const entry = s.getFleetShip(arg);
    const blocker = assignmentBlocker(s, id, entry);
    if (blocker) return fail(s, blocker);
    claim.assignment = { shipId: entry.id, hired: false, cargo: 0, ready: 0, destination: field.refinery, leg: null };
    Object.assign(entry.orders, { hold: false, sendTo: null, dispatch: null });
    return s.say(`${entry.ship.name} under Captain ${entry.ship.captain.name} will work ${field.name} and deliver to ${short(field.refinery)}.`);
  }
  if (action === 'fleet-cover' && claim.assignment) {
    claim.assignment.hired = !claim.assignment.hired;
    return s.say(claim.assignment.hired ? 'The captain will book a paid escort before each loaded crossing.' : 'The captain will run without a hired escort.');
  }
  if (action === 'buyer' && claim.assignment) {
    const holder = claim.assignment;
    const entry = s.getFleetShip(holder.shipId);
    if (!saleQuote(s, id, arg, 1) || entry?.ship.travelPlan) return fail(s, 'Choose a regional refinery while the mining ship is docked.');
    holder.destination = arg;
    return s.say(`The captain will deliver future loads to ${short(arg)}.`);
  }
  if (action === 'return-load' && claim.assignment?.cargo) {
    const holder = claim.assignment;
    if (s.getFleetShip(holder.shipId)?.ship.travelPlan) return fail(s, 'The ship must dock before diverting the load.');
    holder.destination = field.port;
    return s.say('The captain will return the ore to the claim and hold.');
  }
  if (action === 'release' && claim.assignment) {
    const holder = claim.assignment;
    const entry = s.getFleetShip(holder.shipId);
    if (holder.cargo && entry?.ship.location !== field.port) return fail(s, 'Sell the load or send it back to the claim before releasing the ship.');
    if (entry?.ship.travelPlan) return fail(s, 'The ship must dock before you release it.');
    claim.stock += holder.cargo;
    claim.assignment = null;
    if (entry) entry.orders.hold = true;
    return s.say('The mining ship is holding for new orders.');
  }
  if (action === 'cut') {
    if (atSite || hand?.ready || hand?.cargo) return fail(s, atSite ?? 'Finish the shift or unload your ore first.');
    if (s.company.crew.filter((person) => person.isFit).length < s.ship.minCrew) return fail(s, 'Not enough fit crew for extraction.');
    const holder = { id, cargo: 0, ready: 0, hired: false, leg: null };
    const blocker = beginShift(s, id, claim, holder, s);
    if (blocker) return fail(s, blocker);
    s.mining.hand = holder;
    return s.say(`Extraction started at ${field.name}. Shift ends day ${holder.ready}.`);
  }
  if (action === 'stop' && hand?.id === id && hand.ready) {
    s.mining.hand = null;
    return s.say('The crew stopped cutting. Supplies were already spent.');
  }
  if (action === 'load') {
    if (atSite || hand?.ready || (hand && hand.id !== id)) return fail(s, atSite ?? 'Finish the shift or unload the other claim’s ore first.');
    const units = Math.min(claim.stock, holdFree(s));
    if (!(units > 0)) return fail(s, 'No depot ore or free hold space.');
    const holder = s.mining.hand ??= { id, cargo: 0, ready: 0, hired: false, leg: null };
    claim.stock -= units;
    holder.cargo += units;
    return s.say(`Loaded ${units} units of assayed ore into the hold.`);
  }
  if (action === 'unload' && hand?.id === id && hand.cargo && !atSite) {
    claim.stock += hand.cargo;
    s.mining.hand = null;
    return s.say('Ore returned to the claim depot.');
  }
  if (action === 'cover' && hand?.id === id && hand.cargo && !s.ship.travelPlan) {
    hand.hired = !hand.hired;
    return s.say(hand.hired ? `Book an escort for each loaded leg at ${formatTallies(RULES.escortPrice)}.` : 'The next mining passage will sail without a hired escort.');
  }
  if (action === 'sell' && hand?.id === id && hand.cargo && !s.ship.travelPlan) {
    const impound = s.getImpoundBlocker('flagship', s.ship);
    if (impound) return fail(s, impound);
    const receipt = sell(s, id, claim, hand, s.ship.location, 'manual');
    if (!receipt) return fail(s, 'No refinery here can buy this ore today.');
    if (!hand.cargo) s.mining.hand = null;
    return s.say(`Sold ${receipt.units} ore for ${formatTallies(receipt.total)}.`);
  }
  return fail(s, 'That mining order is unavailable now.');
}

function totals(row) {
  const costs = Object.entries(row).reduce((sum, [key, amount]) => key === 'receipts' ? sum : sum + amount, 0);
  return { ...row, costs, net: row.receipts - costs };
}

export function miningView(s, region) {
  if (!chartKnown(s, region)) return [];
  return Object.entries(ORE_FIELDS).filter(([, field]) => systemById[field.port].region === region).map(([id, field]) => {
    const claim = s.mining.claims[id] ?? emptyClaim();
    const holder = claim.assignment;
    const entry = holder && s.getFleetShip(holder.shipId);
    const hand = s.mining.hand?.id === id ? s.mining.hand : null;
    const scanReady = claim.scan > 0 && claim.scan <= s.day;
    const docked = !s.ship.travelPlan;
    const here = s.ship.location;
    const regional = Object.keys(ORE_REFINERIES).filter((port) => systemById[port].region === region);
    return { id, name: field.name, port: field.port, refinery: field.refinery, grade: scanReady ? field.grade : null,
      remaining: scanReady ? remaining(s, id, claim) : null, scan: claim.scan, scanReady, permit: claim.permit,
      permitFee: 700 + field.grade * 5, atSite: !siteBlocker(s, field), stock: claim.stock, sold: claim.sold, lost: claim.lost,
      setup: claim.setup, manual: totals(claim.manual), fleet: totals(claim.fleet), hand,
      docked, hasOtherLoad: Boolean(s.mining.hand && !hand), capacity: holdFree(s), rig: rigBlocker(s),
      buyerHere: docked && hand?.cargo ? saleQuote(s, id, here, hand.cargo) : null,
      outlets: regional.map((port) => saleQuote(s, id, port, hand?.cargo || holder?.cargo || 96)),
      reports: claim.reports, assignment: holder && { ...holder, ship: entry?.ship.name, captain: entry?.ship.captain?.name,
        eta: entry?.ship.travelPlan ? s.day + entry.ship.travelPlan.daysRemaining : null,
        canRelease: !entry?.ship.travelPlan && (!holder.cargo || entry?.ship.location === field.port) },
      candidates: claim.permit && !holder ? s.fleet.map((ship) => ({ id: ship.id, name: ship.ship.name,
        captain: ship.ship.captain?.name, blocker: assignmentBlocker(s, id, ship) })) : [],
    };
  });
}

export function miningProblems(s) {
  const { claims, kilns, hand } = s.mining;
  const assigned = Object.values(claims).map((claim) => claim.assignment?.shipId).filter(Boolean);
  const invalid = new Set(assigned).size !== assigned.length
    || Object.entries(claims).some(([id, claim]) => extracted(s, id, claim) > ORE_FIELDS[id].reserve)
    || Object.entries(kilns).some(([port, state]) => state.feed > ORE_REFINERIES[port].bin || state.cash < 0 || state.orders < 0)
    || (hand && !claims[hand.id]?.permit);
  return invalid ? ['Invalid mining reserve, cargo, assignment, or refinery accounts'] : [];
}
