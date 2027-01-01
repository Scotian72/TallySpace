import RNG from './RNG.js';
import {oreManifest,oreAmbush} from './SignalRaids.js';
import { businessCycle } from './BusinessCycle.js';
import { creditWork } from './CompanyRecord.js';
import { learn as apprenticeship } from './Apprentice.js';
import { serviceExperience } from './CrewCareer.js';
import { MILL } from '../data/resourcePlan.js';
import { usedOre, readWorks, millAction, finishLot, workProblems, nextCut, onCut } from './ClaimWorks.js';
import { formatTallies } from '../currency.js';
import { MINING_RULES as RULES, ORE_FIELDS, ORE_REFINERIES } from '../data/mining.js';
import { SMALL_CRAFT } from '../data/smallCraft.js';
import { laneDays, systemById } from '../data/systems.js';
import { chartKnown } from './Contacts.js';
import { safetyBlocker } from './CrewSafety.js';
import { jobBlocker } from './Characters.js';
import { inDefault } from './DebtRecovery.js';
import { wingScreen } from './CarrierWing.js';
import { isAdrift } from './Derelict.js';
import { hasEquipment } from './FittingMarket.js';
import { miningDronesReady, useMiningDrones } from './FlightEquipment.js';
import { hitLimit } from './MillDuty.js';
import * as Fleet from './Fleet.js';
import * as Reach from './Reach.js';
import { tollFor } from './Regions.js';
import { oreBid, payOreBid } from './CompanyEconomy.js';
import { freshPlant, loadLine, shift, worksView } from './Industry.js';
import { holdFree, see } from './Trade.js';
import { standingWith, ownerOf } from './Factions.js';
import { combatRating } from './Work.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { reserveBalance } from './CashPlan.js';
import { loadOrders, orderAction, orderStatus, forecast } from './MiningOrders.js';
import * as Patrol from './MiningPatrol.js';

const short = (id) => systemById[id].short;
const own = (table, key) => Object.hasOwn(table, key);
const booked = (value, limit = 1e9) => Number.isSafeInteger(value) && value >= 0 ? Math.min(value, limit) : 0;
const moneyKeys = ['receipts', 'payroll', 'fuel', 'dock', 'repair', 'supplies', 'escort', 'other'];
const costKeys = { wages: 'payroll', fuel: 'fuel', fees: 'dock', repair: 'repair', otherExpense: 'other' };
const account = (raw) => Object.fromEntries(moneyKeys.map((key) => [key, booked(raw?.[key])]));
const job = { type: 'Mining' };

export const newMining = () => ({ claims: {}, kilns: {}, hand: null, patrols: {} });

function emptyClaim() {
  return { orders: loadOrders(), prospects:0, drilling:0, extra:0, scan: 0, permit: 0, stock: 0, sold: 0, lost: 0, setup: 0, assignment: null,
    manual: account(), fleet: account(), companyEscort: account(), reports: [] };
}

const emptyKiln = freshPlant;

export function fleetClaim(s, entryId) {
  if (!entryId || entryId === 'flagship') return null;
  return Object.entries(s.mining?.claims ?? {}).find(([, claim]) =>
    claim.assignment && (claim.assignment.shipId === entryId || claim.assignment.escortId === entryId))?.[0] ?? null;
}

export function isCompanyEscort(s, entryId) {
  const id = fleetClaim(s, entryId);
  return Boolean(id && s.mining.claims[id].assignment.escortId === entryId);
}

export function onMiningConvoy(s, entry) {
  const id = fleetClaim(s, entry.id);
  const convoy = id && s.mining.claims[id].assignment.convoy;
  const plan = entry.ship.travelPlan;
  return Boolean(convoy && plan && plan.from === convoy.from && plan.to === convoy.to);
}

export const carriedByPlayer = (s) => s.isFleetView ? 0 : s.mining?.hand?.cargo ?? 0;
const carried = (s, id) => s.mining.hand?.id === id ? s.mining.hand.cargo : 0;
const extracted = (s, id, claim) => usedOre(claim) + (claim.converted??0) + claim.stock + claim.sold + claim.lost + carried(s, id) + (claim.assignment?.cargo ?? 0);
export const remaining = (s, id, claim) => Math.max(0, ORE_FIELDS[id].reserve + (claim.extra||0) - extracted(s, id, claim));

function loadLeg(raw, ship) {
  return raw && ship.travelPlan && raw.from === ship.travelPlan.from && raw.to === ship.travelPlan.to
    ? { from: raw.from, to: raw.to, covered: raw.covered === true, checked: raw.checked === true,
      ...(raw.quote === undefined ? {} : { quote: booked(raw.quote) }) } : null;
}

export function loadMining(s, raw) {
  const book = newMining();
  book.patrols = Patrol.loadPatrols(raw?.patrols, s.day);
  const used = new Set();
  for (const [id, field] of Object.entries(ORE_FIELDS)) {
    const saved = raw?.claims?.[id];
    if (!saved) continue;
    const claim = emptyClaim();
    claim.scan = booked(saved.scan, s.day + RULES.scanDays);
    claim.permit = claim.scan <= s.day ? booked(saved.permit, s.day) : 0;
    if (!claim.scan) continue;
    claim.orders = loadOrders(saved.orders);
    claim.setup = booked(saved.setup);
    claim.prospects=claim.permit?booked(saved.prospects,4):0;
    claim.drilling=claim.prospects && saved.drilling>s.day?booked(saved.drilling,s.day+10):0;
    claim.extra=booked(saved.extra,(claim.prospects-Number(!!claim.drilling))*field.reserve);
    const capacity=field.reserve+claim.extra;
    claim.manual = account(saved.manual);
    claim.fleet = account(saved.fleet);
    claim.companyEscort = account(saved.companyEscort);
    claim.reports = Array.isArray(saved.reports) ? saved.reports.filter((r) => typeof r === 'string')
      .slice(0, RULES.maxReceipts).map((r) => r.slice(0, 240)) : [];
    book.claims[id] = claim;
    if (!claim.permit) continue;
    claim.sold = booked(saved.sold, capacity);
    claim.lost = booked(saved.lost, capacity - claim.sold);
    claim.stock = booked(saved.stock, capacity - claim.sold - claim.lost);
    const works=readWorks(saved.works,capacity-claim.sold-claim.lost-claim.stock,s.day);
    if (works) claim.works=works;
    if (MILL.lots.includes(saved.nextMill) && !works?.pending && (works?.stock??0)+saved.nextMill*MILL.metal<=MILL.storage)
      claim.nextMill=saved.nextMill;
    const room=capacity - claim.sold - claim.lost - claim.stock - usedOre(claim);
    if (booked(saved.converted,room)) claim.converted=booked(saved.converted,room);
    const max = room-(claim.converted??0);
    const fleet = saved.assignment;
    const entry = fleet && s.getFleetShip(fleet.shipId);
    if (entry && !used.has(entry.id) && !s.getOtherRegularDuty(entry.id)) {
      used.add(entry.id);
      claim.assignment = {
        shipId: entry.id, side: Boolean(fleet.side === true && entry.ship.activeContract && !fleet.cargo),
        betweenJobs: fleet.betweenJobs === true && !fleet.cargo && !fleet.ready, cargo: booked(fleet.cargo, max), hired: fleet.hired === true,
        destination: fleet.destination === field.port || (own(ORE_REFINERIES, fleet.destination) && systemById[fleet.destination].region === systemById[field.port].region)
          ? fleet.destination : field.refinery,
        ready: !entry.ship.travelPlan && entry.ship.location === field.port ? booked(fleet.ready, s.day + RULES.shiftDays) : 0,
        leg: loadLeg(fleet.leg, entry.ship), escortId: null, convoy: null,
      };
    } else if (fleet) claim.lost += booked(fleet.cargo, max);
    const hand = raw.hand;
    if (hand?.id === id) {
      const cargo = booked(hand.cargo, max - (claim.assignment?.cargo ?? 0));
      const ready = !s.ship.travelPlan && s.ship.location === field.port ? booked(hand.ready, s.day + RULES.shiftDays) : 0;
      if (cargo || ready) book.hand = { id, cargo, ready, hired: hand.hired === true, leg: loadLeg(hand.leg, s.ship) };
    }
  }
  // Give miners precedence over their escorts when repairing older or conflicting saves.
  for (const [id, claim] of Object.entries(book.claims)) {
    const fleet = raw.claims[id].assignment;
    const next=fleet?.next;
    if (claim.assignment && typeof next==='string' && next!==id && Object.hasOwn(ORE_FIELDS,next)
      && book.claims[next]?.permit && systemById[ORE_FIELDS[next].port].region===systemById[ORE_FIELDS[id].port].region)
      claim.assignment.next=next;
    const escort = fleet?.escortId && s.getFleetShip(fleet.escortId);
    if (!claim.assignment || !escort || used.has(escort.id) || s.getOtherRegularDuty(escort.id)) continue;
    const holder = claim.assignment;
    used.add(escort.id);
    holder.escortId = escort.id;
    holder.hired = false;
    const convoy = fleet.convoy;
    const minerPlan = s.getFleetShip(holder.shipId).ship.travelPlan;
    const escortPlan = escort.ship.travelPlan;
    const matches = (plan) => plan?.from === convoy.from && plan?.to === convoy.to && Boolean(plan);
    if (convoy && matches(minerPlan) && matches(escortPlan) && minerPlan.daysRemaining === escortPlan.daysRemaining) {
      holder.convoy = { from: convoy.from, to: convoy.to, arrives: s.day + minerPlan.daysRemaining };
    }
  }
  for (const [port, spec] of Object.entries(ORE_REFINERIES)) {
    const saved = raw?.kilns?.[port];
    if (saved) book.kilns[port] = { feed: booked(saved.feed, spec.bin), cash: booked(saved.cash),
      orders: booked(saved.orders, spec.orders), output: booked(saved.output), received: booked(saved.received),
      line: loadLine(port, saved.line, booked(saved.output), s.day) };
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
  bookFlagshipFinance(s, { otherExpense: amount });
  if (channel) claim[channel][category] += amount;
  else claim.setup += amount;
}

export function recordFleetCost(s, entry, ledgerKey, amount) {
  const id = fleetClaim(s, entry.id);
  const category = costKeys[ledgerKey];
  if (category) Patrol.recordCost(s, entry, category, amount);
  if (!id) return;
  const claim = s.mining.claims[id];
  if (claim.assignment.side && entry.id === claim.assignment.shipId) {
    if (ledgerKey === 'income') claim.orders.income += amount;
    else claim.orders.costs += amount;
    return;
  }
  // Keep berth days between other contracts out of the ore and voyage margins.
  const h=claim.assignment;
  if (entry.id===h.shipId && h.betweenJobs && !h.cargo && !h.ready && !entry.ship.travelPlan) {
    if (ledgerKey!=='income') claim.orders.standby+=amount;
    return;
  }
  if (category || ledgerKey === 'tradeBuy') {
    const ledger = claim.assignment.escortId === entry.id ? claim.companyEscort : claim.fleet;
    ledger[category ?? 'supplies'] += amount;
  }
}

export function recordFlagshipCost(s, key, amount) {
  const hand = s.mining?.hand;
  if (hand && (hand.ready || hand.cargo)) s.mining.claims[hand.id].manual[key] += amount;
}

function kiln(s, port) { return s.mining.kilns[port] ?? emptyKiln(port); }

export function saleQuote(s, id, port, available, ahead = 0, pledged = 0, saleDay = s.day) {
  if (!own(ORE_REFINERIES, port) || systemById[ORE_FIELDS[id].port].region !== systemById[port].region) return null;
  const spec = ORE_REFINERIES[port];
  const current = kiln(s, port);
  // A forecast consumes only its shadow copy. Real bids settle on delivery.
  const state = ahead ? { ...current, feed: Math.min(spec.bin, current.feed + ahead),
    cash: Math.max(0, current.cash - ahead * Math.ceil(75 + ORE_FIELDS[id].grade / 2 + 32 + 10 + 9)) } : current;
  const room = spec.bin - state.feed;
  const goodwill = (s.standingAt(port) - 45) / 10 + (standingWith(s, ownerOf(s, port)) - 50) / 12;
  const cut=businessCycle(s,saleDay).cut;
  // Pay for just-in-time delivery when recent orders exhausted both
  // feed and kits. The premium vanishes as soon as supply catches up.
  const shortage=state.received>=360 && state.line?.tickets>0 &&
    state.line.stock<=2 && state.feed<spec.smelt ? 9 : 0;
  const pressure=Math.round(42*room/spec.bin)-10+shortage;
  const price=Math.round((75+ORE_FIELDS[id].grade/2+pressure+goodwill)*(1-cut/100));
  // Keep enough cash to process the ore already paid for, including this load.
  const spendable = Math.max(0, state.cash - state.feed * RULES.processCost);
  const units = Math.min(available, room, Math.floor(spendable / (price + RULES.processCost)));
  const bid = oreBid(s,port,state);
  if (bid) bid.units = Math.max(0, bid.units - pledged);
  const premium = bid ? Math.min(units,bid.units)*bid.rate : 0;
  return { port, room, price, cut, pressure, shortage, units, bid, premium, total: units * price + premium, ...state, line: worksView(s, port, state), capacity: spec.bin, product: spec.product };
}

function sell(s, id, claim, cargo, port, channel, entry = null) {
  const quote = saleQuote(s, id, port, cargo.cargo);
  if (!quote?.units) return null;
  const state = s.mining.kilns[port] ??= emptyKiln(port);
  state.feed += quote.units;
  state.received += quote.units;
  (state.line ??= loadLine(port)).lastDelivery = s.day;
  state.cash -= quote.total - quote.premium;
  payOreBid(s,quote.bid,quote.units);
  cargo.cargo -= quote.units;
  claim[channel].receipts += quote.total;
  claim.sold += quote.units;
  creditWork(s, 'mining', quote.units);
  // A buyer may take the same consignment in several payments.
  if (!cargo.cargo) serviceExperience(s, entry ? s.fleetView(entry) : s, 'ore');
  if (entry) Fleet.earn(s, entry, quote.total);
  else {
    s.company.cash += quote.total;
    bookFlagshipFinance(s, { tradeSell: quote.total });
  }
  report(s, claim, `${entry?.ship.name ?? s.ship.name} sold ${quote.units} ore to ${short(port)} for ${formatTallies(quote.total)}.${quote.premium ? ` Includes ${formatTallies(quote.premium)} from ${quote.bid.name}.` : ''}`);
  return quote;
}

function refineryDay(s) {
  for (const port of Object.keys(ORE_REFINERIES)) {
    const state = s.mining.kilns[port] ??= freshPlant(port);
    if (shift(s, port, state) && !s.ship.travelPlan && s.ship.location === port) see(s, port);
  }
}

export function rigBlocker(view) {
  const { ship } = view;
  if (!hasEquipment(ship, 'mining-rig') && !miningDronesReady(ship, job)) return 'Fit a mining rig or stock a mining drone bay.';
  if ((ship.compartments.engines ?? 0) < 40 || (ship.compartments.lifeSupport ?? 0) < 45) return 'Needs working engines and life support.';
  return jobBlocker(view.company.crew, job.type) ?? safetyBlocker(view.company.crew, ship, job, view.day);
}

export function holdLimit(s, id, claim, view) {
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
    serviceExperience(s, view, 'cut');
    if(view.isFleetView){
      const miner=s.getFleetShip(view.fleetEntryId);
      const lesson=miner && apprenticeship(s,miner,view,{type:'Mining'},'SUCCESS');
      if(lesson) Fleet.report(s,miner,lesson,false);
    }
    view.ship.applyCompartmentDamage('engineeringBay', 2);
    report(s, claim, `${view.ship.name} cut ${qty} units at ${ORE_FIELDS[id].name}. Ore is in the claim depot.`);
  }
  holder.ready = 0;
  onCut(s,claim,id,line=>report(s,claim,line));
}

function siteBlocker(s, field) {
  if (s.ship.travelPlan || s.ship.location !== field.port) return `Dock at ${short(field.port)} to work this site.`;
  if (s.ship.activeContract || s.taskFleetFor('flagship')?.run) return 'Finish the current assignment first.';
  if (isAdrift(s)) return 'Finish the derelict operation before taking a mining claim.';
  return s.getImpoundBlocker('flagship', s.ship);
}

function raidPressure(s, id, from, to) {
  const security = (s.securityOf(from) + s.securityOf(to)) / 2;
  const boosted = [from, to].some((port) => Reach.conditionsAt(s, port).some(({ type }) => type === 'pirate-surge'));
  const chance = Math.max(10, Math.min(78, Math.round(20 + ORE_FIELDS[id].hazard / 2 - security / 3 + (boosted ? 15 : 0))));
  return { security, chance };
}

export function hiredQuote(s, id, from, to, days) {
  const { chance } = raidPressure(s, id, from, to);
  const cost = RULES.escortDispatch + days * (RULES.escortCrewPerDay + RULES.escortFuelPerDay * s.fuelPriceAt(from))
    + RULES.escortRiskRate * chance + tollFor(s, from, to, SMALL_CRAFT.flint);
  const fee = Math.ceil(cost * (1 + RULES.escortMargin) / RULES.escortQuoteStep) * RULES.escortQuoteStep;
  return { to, fee, days, chance };
}

export function manualEscortQuote(s, to, days) {
  const hand = s.mining?.hand;
  if (s.isFleetView || !hand?.cargo || !systemById[to] || !Number.isFinite(days)) return null;
  return hiredQuote(s, hand.id, s.ship.location, to, days);
}

export function manualLaunchBlocker(s, to, days) {
  if (s.isFleetView) return null;
  const hand = s.mining?.hand;
  if (hand?.ready) return 'Finish the extraction shift or cancel it before departure.';
  const quote = hand?.hired ? manualEscortQuote(s, to, days) : null;
  if (quote && s.company.cash < quote.fee + tollFor(s, s.ship.location, to)) {
    return `Cannot pay the ${formatTallies(quote.fee)} mining escort and any gate toll. Add funds or cancel the escort order.`;
  }
  return null;
}

export function coverManualLaunch(s) {
  const hand = s.mining.hand;
  if (!hand?.cargo) return;
  const { from, to, totalDays } = s.ship.travelPlan;
  const quote = manualEscortQuote(s, to, totalDays);
  hand.leg = { from, to, checked: false, covered: hand.hired, quote: quote.fee };
  oreManifest(s,hand.id,hand,null);
  if (hand.hired) {
    const claim = s.mining.claims[hand.id];
    pay(s, claim, 'manual', 'escort', quote.fee);
    report(s, claim, `Hired escort to ${short(to)} for ${formatTallies(quote.fee)}.`);
  }
}

export function checkRaid(s, entry = null) {
  const id = entry ? fleetClaim(s, entry.id) : s.mining.hand?.id;
  if (!id || (entry && isCompanyEscort(s, entry.id))) return;
  const claim = s.mining.claims[id];
  const holder = entry ? claim.assignment : s.mining.hand;
  const ship = entry?.ship ?? s.ship;
  const leg = holder.leg;
  if (!holder.cargo || !leg || leg.checked || ship.travelPlan.daysRemaining > Math.ceil(ship.travelPlan.totalDays / 2)) return;
  leg.checked = true;
  const field = ORE_FIELDS[id];
  const { security, chance } = raidPressure(s, id, leg.from, leg.to);
  const roll = s.rng.int(1, 100);
  const identified=oreAmbush(s,id,holder,entry);
  const raided = identified||roll <= chance;
  if (!leg.covered && !holder.escortId) leg.quote ??= hiredQuote(s, id, leg.from, leg.to, ship.travelPlan.totalDays).fee;
  const patrol = !leg.covered && !holder.escortId ? Patrol.coverCrossing(s, leg, entry?.id ?? 'flagship', raided) : null;
  if (!raided) return;
  const wing = wingScreen(s, leg.from, leg.to);
  if (wing.strength) {
    wing.assist('a threatened ore shipment');
    if (s.rng.int(1, 100) <= Math.min(80, 30 + wing.strength)) {
      report(s, claim, `The carrier’s Flints scattered the ore raiders. All ${holder.cargo} units stayed aboard.`);
      return;
    }
  }
  if (patrol?.blocker) report(s, claim, patrol.blocker);
  const escort = patrol?.entry ?? (entry && convoyEscort(s, holder, leg));
  if (escort) {
    const view = s.fleetView(escort);
    const threat = 33 + field.hazard * 0.35 - security * 0.15 + (patrol?.entry ? 8 : 0);
    const defence = Math.max(24, Math.min(94, Math.round(78 + combatRating(view) - threat)));
    const exchange = s.rng.int(1, 100);
    const success = exchange <= defence;
    const screenDamage = patrol?.entry ? (exchange > defence - 20 ? 4 : 0) : 6;
    const damage = escort.ship.applyDamage(success ? screenDamage : 10);
    serviceExperience(s, view, 'screen', success ? 'SUCCESS' : 'FAILURE');
    if (success) {
      if (patrol?.entry) patrol.watch.repelled += 1;
      const screen = patrol?.entry ? `${escort.ship.name} scrambled from ${short(patrol.watch.base)} and` : escort.ship.name;
      report(s, claim, `${screen} intercepted ore raiders and kept all ${holder.cargo} units aboard ${ship.name}.${damage ? ` The escort took ${damage} hull damage.` : ''}`);
      return;
    }
    report(s, claim, `${escort.ship.name} took ${damage} hull damage as raiders broke through its screen.`);
  }
  if (!escort && leg.covered && roll > 5) {
    report(s, claim, `A hired escort drove off ore raiders on the ${short(leg.from)}–${short(leg.to)} lane. All ${holder.cargo} units stayed aboard.`);
    return;
  }
  const screened = Boolean(escort || leg.covered || wing.strength);
  const stolen = Math.ceil(holder.cargo * (screened ? 0.14 : 0.38));
  holder.cargo -= stolen;
  claim.lost += stolen;
  if(identified)s.fieldOps.stats.oreLost+=stolen;
  const damage = ship.applyDamage(screened ? 4 : 9);
  report(s, claim, `Raiders caught ${ship.name} under load, took ${stolen} ore and damaged the hull by ${damage} points.`);
  if (!holder.cargo && !entry) s.mining.hand = null;
}

function assignmentBlocker(s, id, entry) {
  if (!entry) return 'Choose an owned fleet ship.';
  if (!remaining(s,id,s.mining.claims[id]) && !s.mining.claims[id].stock) return 'No ore left to cut or deliver.';
  if (s.getSurveyAssignment(entry.id)) return 'Recall the survey expedition first.';
  if (fleetClaim(s, entry.id) || s.taskFleetFor(entry.id) || s.getOtherRegularDuty(entry.id)
    || entry.rescue || entry.ship.travelPlan || entry.ship.activeContract) return 'Release the ship from its current work and dock first.';
  if (systemById[entry.ship.location].region !== systemById[ORE_FIELDS[id].port].region) return 'Dispatch the ship into this region first.';
  if (!entry.ship.captain?.isFit) return 'Appoint a fit captain in Fleet.';
  const view = s.fleetView(entry);
  if (view.getCargoCapacity() < 24) return 'The mine needs at least 24 units of cargo space.';
  return Fleet.workBlocker(s,entry) ?? rigBlocker(view);
}

function hopWithin(s, entry, port) {
  const { ship } = entry;
  const sector = systemById[ship.location].region;
  return Fleet.fleetCourse(ship.location, port, (a, b) =>
    systemById[b].region === sector && Fleet.fleetLaneOpen(s, ship, a, b))?.[0] ?? null;
}

function escortBlocker(s, id, entry) {
  if (!entry) return 'Choose an owned fleet ship.';
  if (s.getSurveyAssignment(entry.id)) return 'Recall the survey expedition first.';
  if (fleetClaim(s, entry.id) || s.taskFleetFor(entry.id) || s.getOtherRegularDuty(entry.id)
    || entry.rescue || entry.ship.travelPlan || entry.ship.activeContract) return 'Release the ship from its current work and dock first.';
  if (systemById[entry.ship.location].region !== systemById[ORE_FIELDS[id].port].region) return 'Dispatch the escort into this region first.';
  return Patrol.escortReadiness(s, entry);
}

function convoyEscort(s, holder, leg) {
  const escort = s.getFleetShip(holder.escortId);
  const convoy = holder.convoy;
  if (!escort || !convoy || convoy.from !== leg.from || convoy.to !== leg.to || Patrol.escortReadiness(s, escort)) return null;
  const plan = escort.ship.travelPlan;
  return (plan?.from === leg.from && plan?.to === leg.to)
    || (!plan && s.day === convoy.arrives && escort.ship.location === leg.to) ? escort : null;
}

function releaseEscort(s, holder) {
  const escort = s.getFleetShip(holder.escortId);
  if (escort) escort.orders.hold = true;
  holder.escortId = null;
  holder.convoy = null;
}

function pause(s,claim,entry,reason) {
  const h=claim.assignment;
  if (!h.cargo && !h.ready && !h.convoy && !h.side && !h.next && !h.escortId
      && entry.id===h.shipId && hitLimit(s,entry)) {
    claim.assignment=null;
    claim.orders.waiting='';
    delete entry.idleBill;
    entry.orders.hold=false;
    const text='Mining standby limit reached. Released to ordinary captain orders. Payroll continues.';
    Fleet.report(s,entry,text);
    report(s,claim,text);
    return;
  }
  const r=claim.orders;
  claim.assignment.betweenJobs=true;
  if (r.waiting === reason) return;
  if (!r.waiting) { r.holds++; r.waitSince=s.day; }
  r.waiting=reason;
  Fleet.report(s,entry,'Mining held. '+reason);
}

function launch(s, id, entry, holder, to, qty = 0) {
  const ship = entry.ship;
  const hop = hopWithin(s, entry, to);
  const claim = s.mining.claims[id];
  const managed = claim.orders.policy !== 'fixed';
  if (!hop) return managed && pause(s,claim,entry,'No open lane.');
  const laden = Boolean(qty || holder.cargo);
  const escort = s.getFleetShip(holder.escortId);
  if (holder.escortId && (!escort || escort.ship.location !== ship.location || escort.ship.travelPlan || Patrol.escortReadiness(s, escort)))
    return managed && pause(s,claim,entry,'Waiting for a fit escort at the same port.');
  const base = laneDays(systemById[ship.location], systemById[hop]);
  const days = base + (laden ? RULES.loadedDelay : 0);
  const voyage = s.fleetView(entry).voyageDaysFor(hop, days);
  const quote = laden ? hiredQuote(s, id, ship.location, hop, voyage).fee : 0;
  const fee = holder.hired && !escort ? quote : 0;
  const together = escort ? Math.max(voyage, s.fleetView(escort).voyageDaysFor(hop, base)) : null;
  const reserveFloor=managed ? reserveBalance(s) : 0;
  const plan = Fleet.planFleetLeg(s, entry, hop, days, together, { extraCost: fee, reserveDays: 1, reserveFloor });
  const screen = escort && Fleet.planFleetLeg(s, escort, hop, base, together, { reserveDays: 1, reserveFloor });
  const blocker=plan.blocker || screen?.blocker || (plan.cost + (screen?.cost ?? 0) + fee > s.company.cash - reserveFloor && 'Cannot fund crossing above the reserve.');
  if (blocker) return managed && pause(s,claim,entry,blocker);
  claim.orders.waiting='';
  holder.betweenJobs=false;
  const field = ORE_FIELDS[id];
  if (qty) {
    claim.stock -= qty;
    holder.cargo += qty;
  }
  Fleet.launchFleetLeg(s, entry, plan);
  if (screen) {
    Fleet.launchFleetLeg(s, escort, screen);
    holder.convoy = { from: ship.location, to: hop, arrives: s.day + together };
  }
  if (fee) {
    Fleet.operatingSpend(s, entry, fee, 'otherExpense');
    claim.fleet.other -= fee;
    claim.fleet.escort += fee;
  }
  holder.leg = laden ? { from: ship.location, to: hop, checked: false, covered: Boolean(fee), quote } : null;
  if(laden)oreManifest(s,id,holder,entry);
  const protection = escort ? `${escort.ship.name} is screening the load.` : fee ? `Hired escort to ${short(hop)} for ${formatTallies(fee)}.` : 'Running without escort.';
  if (laden) report(s, claim, `${ship.name} is hauling ${holder.cargo} ore toward ${short(to)}. ${protection}`);
  else if (!holder.ready) Fleet.report(s, entry, `Heading to ${field.name} to work the claim.`, false);
}

function joinMiningShip(s, escort, holder) {
  const miner = s.getFleetShip(holder.shipId);
  if (!miner || miner.ship.travelPlan || miner.ship.location === escort.ship.location || Patrol.escortReadiness(s, escort)) return;
  const hop = hopWithin(s, escort, miner.ship.location);
  if (!hop) return;
  const base = laneDays(systemById[escort.ship.location], systemById[hop]);
  const plan = Fleet.planFleetLeg(s, escort, hop, base, null, { reserveDays: 1 });
  const claim=s.mining.claims[fleetClaim(s,escort.id)];
  if (plan.blocker || plan.cost > s.company.cash - (claim.orders.policy==='fixed'?0:reserveBalance(s))) return;
  Fleet.launchFleetLeg(s, escort, plan);
  Fleet.report(s, escort, `Heading to ${short(miner.ship.location)} to rendezvous with ${miner.ship.name}.`);
}

// A planned move is a named destination, never blanket permission to claim land.
export function transferBlocker(s,id,to,immediate=true) {
  const c=s.mining.claims[id], h=c?.assignment;
  const target=typeof to==='string' && Object.hasOwn(ORE_FIELDS,to) && s.mining.claims[to];
  if (!h || !target?.permit || id===to) return 'Choose another registered claim.';
  if (target.assignment) return 'Another miner already works that claim.';
  if (systemById[ORE_FIELDS[id].port].region!==systemById[ORE_FIELDS[to].port].region)
    return 'Select a claim in the same region.';
  if (!remaining(s,to,target) && !target.stock) return 'That deposit is exhausted.';
  if (!immediate) return null;
  const e=s.getFleetShip(h.shipId), escort=s.getFleetShip(h.escortId);
  if (!e || h.ready || h.cargo || h.side || h.convoy || e.ship.travelPlan || e.ship.activeContract)
    return 'Complete the current job, shipment or cutting shift.';
  if (h.escortId && (!escort || escort.ship.travelPlan || escort.ship.location!==e.ship.location))
    return 'Wait for the escort to join the miner.';
  const port=ORE_FIELDS[to].port;
  if (port!==e.ship.location && !hopWithin(s,e,port)) return 'No open regional course to the new claim.';
  return Fleet.workBlocker(s,e) ?? (remaining(s,to,target)?rigBlocker(s.fleetView(e)):null);
}

function moveClaim(s,id,to) {
  const c=s.mining.claims[id], h=c.assignment, target=s.mining.claims[to];
  const entry=s.getFleetShip(h.shipId);
  const msg=entry.ship.name+' moved from '+ORE_FIELDS[id].name+' to '+ORE_FIELDS[to].name+'.';
  Object.assign(target.orders,{policy:c.orders.policy,margin:c.orders.margin,exposure:c.orders.exposure,
    waiting:'',waitSince:0,last:msg});
  target.assignment={...h,destination:ORE_FIELDS[to].refinery,leg:null,betweenJobs:false,next:null};
  c.assignment=null;
  c.orders.waiting='';
  c.orders.waitSince=0;
  report(s,c,msg);
  Fleet.report(s,entry,msg);
  return msg;
}

function changeDuty(s,id,action,arg) {
  const claim=s.mining.claims[id], h=claim.assignment;
  if (!h) return fail(s,'Assign a miner first.');
  if (action==='queue-claim' && arg==='clear') {
    h.next=null;
    return s.say('Follow-up assignment cleared.');
  }
  if (action==='move-claim' || action==='queue-claim') {
    const issue=transferBlocker(s,id,arg,action==='move-claim');
    if (issue) return fail(s,issue);
    if (action==='move-claim') return s.say(moveClaim(s,id,arg));
    h.next=arg;
    return s.say('After the final load, move to '+ORE_FIELDS[arg].name+'.');
  }
  const e=s.getFleetShip(h.shipId);
  if (!e || e.ship.travelPlan || e.ship.activeContract || h.ready || h.side || h.cargo || h.convoy)
    return fail(s,'Finish the current work before changing duty.');
  if (h.escortId && s.getFleetShip(h.escortId)?.ship.travelPlan) return fail(s,'Wait for the escort to dock.');
  // Yard eligibility requires release. Roll back the assignment on refusal.
  claim.assignment=null;
  if (action==='store-miner') {
    const result=s.serviceHull(e.id,'lay-up');
    if (!result.ok) { claim.assignment=h; return result; }
    releaseEscort(s,h);
    return result;
  }
  releaseEscort(s,h);
  e.orders.hold=false;
  return s.say(e.ship.name+' released to ordinary work under existing captain orders.');
}

export function runMineShip(s, entry, view) {
  const id = fleetClaim(s, entry.id);
  if (!id) return false;
  const field = ORE_FIELDS[id];
  const claim = s.mining.claims[id];
  const holder = claim.assignment;
  const { ship } = entry;
  if (holder.escortId === entry.id) {
    joinMiningShip(s, entry, holder);
    return true;
  }
  const r=claim.orders;
  const managed=r.policy!=='fixed';
  if (holder.side && !ship.activeContract) holder.side=false;
  if (holder.cargo) {
    if (ship.location === holder.destination) {
      if (holder.destination === field.port) {
        claim.stock += holder.cargo;
        releaseEscort(s, holder);
        claim.assignment = null;
        entry.orders.hold = true;
        report(s, claim, `${ship.name} returned ${holder.cargo} ore to the claim and is holding.`);
        return true;
      }
      sell(s, id, claim, holder, ship.location, 'fleet', entry);
      if (!holder.cargo) { holder.leg = null; r.waiting=''; }
      else if (managed) pause(s,claim,entry,'Buyer cannot take the remaining ore. Wait, divert or return it.');
    } else launch(s, id, entry, holder, holder.destination);
    return true;
  }
  if (holder.ready > s.day) return true;
  if (holder.ready) finishShift(s, id, claim, holder, view);
  const depleted=!remaining(s,id,claim) && !claim.stock;
  if (depleted && holder.next) {
    const issue=transferBlocker(s,id,holder.next);
    if (issue) pause(s,claim,entry,issue);
    else moveClaim(s,id,holder.next);
    return true;
  }
  if (depleted && !claim.drilling && r.policy!=='flex') {
    releaseEscort(s, holder);
    claim.assignment = null;
    entry.orders.hold = true;
    const daily = Fleet.crewPay(s, entry) + s.getFleetDockFee(ship.location);
    const notice = ORE_FIELDS[id].name + ' exhausted. Holding for new work at ' + formatTallies(daily) + '/day in wages and berth fees. Assign another claim or resume local jobs in Fleet.';
    Fleet.report(s, entry, notice, false);
    report(s, claim, entry.ship.name + ' · ' + notice);
    return true;
  }
  if (managed) {
    const decision=orderStatus(s,id);
    if (decision.issue) {
      const available=r.policy==='flex' && !decision.approval && !holder.escortId && !entry.orders.hold;
      if (available) {
        const offer=Fleet.mineReliefJob(s,entry,view,r.margin);
        if (offer) {
          r.jobs++;
          r.waiting='';
          r.last='Day '+s.day+' · '+offer.contract.type+' to '+short(offer.contract.destination)+' · expected '+formatTallies(offer.net)+' net.';
          Fleet.report(s,entry,'Mining paused. '+r.last);
          return true;
        }
      }
      const extra=available?' No suitable local work.':decision.approval?' Approval required.':holder.escortId?' Escort stays assigned.':'';
      pause(s,claim,entry,decision.issue+extra);
      return true;
    }
    if (decision.selected.port!==holder.destination) {
      const old=holder.destination;
      holder.destination=decision.selected.port;
      r.switches++;
      r.last='Day '+s.day+' · '+short(old)+' → '+short(holder.destination)+' · '+formatTallies(decision.selected.daily)+'/day expected.';
      Fleet.report(s,entry,r.last);
      report(s,claim,ship.name+' changed buyer. '+r.last);
    }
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
  } else if (remaining(s, id, claim) && claim.stock < RULES.yardLimit) {
    holder.betweenJobs=false;
    const issue=managed && s.company.cash-RULES.shiftCost<reserveBalance(s) ? 'Cutting would breach HQ reserve.'
      : beginShift(s, id, claim, holder, view, entry);
    if (managed && issue) pause(s,claim,entry,issue);
    else if (!issue) r.waiting='';
  }
  return true;
}

export function prospectQuote(s,id,c=s.mining.claims[id]){
  if(!c?.permit || c.prospects>=4 || c.drilling || remaining(s,id,c)>ORE_FIELDS[id].reserve/4)return null;
  const fee=2400+900*c.prospects;
  const blocker=inDefault(s) || s.getWageArrears().total?'Clear default and wages first.':
    s.company.cash-fee<reserveBalance(s)?'Protect the cash reserve.':null;
  return {fee,blocker};
}

export function miningDay(s) {
  refineryDay(s);
  const { hand } = s.mining;
  if (hand?.ready && hand.ready <= s.day) {
    finishShift(s, hand.id, s.mining.claims[hand.id], hand, s);
    if (!hand.cargo) s.mining.hand = null;
  }
  for (const [id,claim] of Object.entries(s.mining.claims)) {
    if(claim.drilling && s.day>=claim.drilling){
      claim.drilling=0;
      const field=ORE_FIELDS[id];
      const roll=new RNG([...id].reduce((n,ch)=>Math.imul(n^ch.charCodeAt(0),16777619),s.rng.seed^claim.prospects)>>>0);
      const ore=roll.int(1,5)===1?0:Math.floor(field.reserve*roll.int(50,90)/100);
      claim.extra+=ore;
      report(s,claim,field.name+' core '+claim.prospects+'/4 · '+(ore?ore+' more units licensed.':'Dry hole. Fee spent.'));
    }
    finishLot(s,claim,line=>report(s,claim,line));
    const holder = claim.assignment;
    if (holder && !s.getFleetShip(holder.shipId)) {
      claim.lost += holder.cargo;
      releaseEscort(s, holder);
      claim.assignment = null;
      report(s, claim, 'The mining ship left the roster. Its remaining ore was written off.');
    } else if (holder?.escortId && !s.getFleetShip(holder.escortId)) {
      releaseEscort(s, holder);
      report(s, claim, 'The company escort left the roster. Select replacement coverage for the next crossing.');
    } else if (holder?.convoy && holder.convoy.arrives <= s.day) holder.convoy = null;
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
  if(action==='prospect'){
    const q=prospectQuote(s,id,claim);
    if(!q || q.blocker)return fail(s,q?.blocker || 'No core survey available.');
    pay(s,claim,null,null,q.fee);
    claim.prospects++;
    claim.drilling=s.day+10;
    return s.say('Core survey commissioned. Results on day '+claim.drilling+'.');
  }
  if (['queue-claim','move-claim','store-miner','resume-work'].includes(action)) return changeDuty(s,id,action,arg);
  if (action==='next-mill') {
    if (arg!=='clear' && !remaining(s,id,claim)) return fail(s,'No future cut available.');
    return nextCut(s,claim,arg);
  }
  if (action==='mill' || action==='metal-pickup') return millAction(s,claim,id,action,arg,line=>report(s,claim,line));
  if (['policy','margin','exposure'].includes(action)) return orderAction(s,claim,action,arg);
  if (action === 'assign') {
    if (claim.assignment) return fail(s, 'Release the assigned mining ship first.');
    if (!remaining(s,id,claim) && !claim.stock) return fail(s,'No ore left to cut or deliver.');
    const entry = s.getFleetShip(arg);
    const blocker = assignmentBlocker(s, id, entry);
    if (blocker) return fail(s, blocker);
    Object.assign(claim.orders,{policy:'fixed',margin:0,exposure:100,waiting:''});
    entry.jobOffers=[];
    claim.assignment = { shipId: entry.id, side:false, betweenJobs:false, hired: false, cargo: 0, ready: 0, destination: field.refinery, leg: null, escortId: null, convoy: null };
    Object.assign(entry.orders, { hold: false, sendTo: null, dispatch: null });
    return s.say(`${entry.ship.name} under Captain ${entry.ship.captain.name} will work ${field.name} and deliver to ${short(field.refinery)}.`);
  }
  if (action === 'assign-escort' && claim.assignment) {
    const holder = claim.assignment;
    if (holder.side || holder.escortId || s.getFleetShip(holder.shipId)?.ship.travelPlan) return fail(s, 'Dock the mining ship and release any assigned company escort first.');
    const escort = s.getFleetShip(arg);
    const blocker = escortBlocker(s, id, escort);
    if (blocker) return fail(s, blocker);
    holder.escortId = escort.id;
    holder.hired = false;
    Object.assign(escort.orders, { hold: true, sendTo: null, dispatch: null });
    return s.say(`${escort.ship.name} under Captain ${escort.ship.captain.name} will rendezvous with the miner and screen its crossings.`);
  }
  if (action === 'release-escort' && claim.assignment?.escortId) {
    const holder = claim.assignment;
    if (holder.convoy || s.getFleetShip(holder.escortId)?.ship.travelPlan) return fail(s, 'Wait for both ships to finish this crossing.');
    releaseEscort(s, holder);
    return s.say('Company escort released. The miner will run without an escort unless you book coverage.');
  }
  if (action === 'fleet-cover' && claim.assignment) {
    if (claim.assignment.escortId) return fail(s, 'Release the company escort before booking hired coverage.');
    claim.assignment.hired = !claim.assignment.hired;
    return s.say(claim.assignment.hired ? 'The captain will book a paid escort before each loaded crossing.' : 'The captain will run without a hired escort.');
  }
  if (action === 'buyer' && claim.assignment) {
    const holder = claim.assignment;
    const entry = s.getFleetShip(holder.shipId);
    if (typeof arg!=='string' || !saleQuote(s, id, arg, 1) || entry?.ship.travelPlan || holder.side) return fail(s, 'Choose a regional refinery while the mining ship is docked.');
    holder.destination = arg;
    claim.orders.waiting='';
    return s.say(`The captain will deliver future loads to ${short(arg)}.`);
  }
  if (action === 'return-load' && claim.assignment?.cargo) {
    const holder = claim.assignment;
    if (s.getFleetShip(holder.shipId)?.ship.travelPlan) return fail(s, 'The ship must dock before diverting the load.');
    holder.destination = field.port;
    claim.orders.waiting='';
    return s.say('The captain will return the ore to the claim and hold.');
  }
  if (action === 'release' && claim.assignment) {
    const holder = claim.assignment;
    const entry = s.getFleetShip(holder.shipId);
    if (holder.cargo && entry?.ship.location !== field.port) return fail(s, 'Sell the load or send it back to the claim before releasing the ship.');
    if (s.getFleetShip(holder.escortId)?.ship.travelPlan) return fail(s,'Wait for the escort to dock.');
    if (entry?.ship.travelPlan || holder.side || entry?.ship.activeContract) return fail(s, 'Finish the current voyage before releasing the miner.');
    if (holder.ready) return fail(s, 'Finish the paid cutting shift first.');
    claim.stock += holder.cargo;
    releaseEscort(s, holder);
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
    return s.say(hand.hired ? 'Book paid protection on each loaded passage. The chart shows the current quote for each lane.' : 'The next mining passage will sail without a hired escort.');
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

function fleetEscortQuote(s, id, entry, holder) {
  if (!entry) return null;
  const field = ORE_FIELDS[id];
  const from = entry.ship.travelPlan?.to ?? entry.ship.location;
  const origin = holder.cargo && from !== holder.destination ? from : field.port;
  const hop = Fleet.fleetCourse(origin, holder.destination, (a, b) =>
    systemById[b].region === systemById[origin].region && Fleet.fleetLaneOpen(s, entry.ship, a, b))?.[0];
  if (!hop) return null;
  const days = laneDays(systemById[origin], systemById[hop]) + RULES.loadedDelay;
  const view = s.fleetView(entry);
  const voyage = view.getVoyageDays(days) + Reach.travelDelay(s, origin, hop);
  return hiredQuote(s, id, origin, hop, voyage);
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
      permitFee: 700 + field.grade * 5, atSite: !siteBlocker(s, field), stock: claim.stock, converted:claim.converted??0, sold: claim.sold, lost: claim.lost,
      prospect:prospectQuote(s,id,claim), drilling:claim.drilling, prospects:claim.prospects, extra:claim.extra,
      setup: claim.setup, millFees:(claim.works?.lots??0)*MILL.fee, manual: totals(claim.manual), fleet: totals(claim.fleet), companyEscort: totals(claim.companyEscort), hand,
      docked, hasOtherLoad: Boolean(s.mining.hand && !hand), capacity: holdFree(s), rig: rigBlocker(s),
      buyerHere: docked && hand?.cargo ? saleQuote(s, id, here, hand.cargo) : null,
      outlets: regional.map((port) => saleQuote(s, id, port, hand?.cargo || holder?.cargo || 96)),
      reports: claim.reports, orders:claim.orders, forecasts:holder?forecast(s,id):[], assignment: holder && { ...holder, ship: entry?.ship.name, captain: entry?.ship.captain?.name,
        eta: entry?.ship.travelPlan ? s.day + entry.ship.travelPlan.daysRemaining : null,
        canRelease: !holder.ready && !holder.side && !entry?.ship.activeContract && !entry?.ship.travelPlan && (!holder.cargo || entry?.ship.location === field.port),
        escort: holder.escortId ? escortView(s, holder) : null, hiredQuote: fleetEscortQuote(s, id, entry, holder) },
      escorts: holder && !holder.escortId ? s.fleet.filter((unit) => unit.id !== holder.shipId).map((unit) => ({
        id: unit.id, name: unit.ship.name, captain: unit.ship.captain?.name, blocker: escortBlocker(s, id, unit),
        wages: Fleet.crewPay(s, unit),
      })) : [],
      candidates: claim.permit && !holder ? s.fleet.map(ship=>{
        const blocker=assignmentBlocker(s,id,ship);
        return {id:ship.id,name:ship.ship.name,captain:ship.ship.captain?.name,blocker,
          forecasts:blocker?[]:forecast(s,id,ship.id)};
      }) : [],
    };
  });
}

function escortView(s, holder) {
  const escort = s.getFleetShip(holder.escortId);
  const ship = escort?.ship;
  const miner = s.getFleetShip(holder.shipId)?.ship;
  if (!ship) return null;
  const plan = ship.travelPlan;
  const status = plan ? `${holder.convoy ? 'In convoy' : 'Rendezvous'} · ${short(plan.to)} · ETA day ${s.day + plan.daysRemaining}`
    : ship.location === miner?.location ? `Alongside at ${short(ship.location)}` : `Waiting at ${short(ship.location)}`;
  return { name: ship.name, captain: ship.captain?.name, status, wages: Fleet.crewPay(s, escort), blocker: Patrol.escortReadiness(s, escort) };
}

export function miningProblems(s) {
  const { claims, kilns, hand } = s.mining;
  const assigned = Object.values(claims).flatMap((claim) => [claim.assignment?.shipId, claim.assignment?.escortId]).filter(Boolean);
  const invalid = new Set(assigned).size !== assigned.length
    || Object.entries(claims).some(([id, claim]) => workProblems(claim)
      || (claim.nextMill!=null && (!MILL.lots.includes(claim.nextMill) || claim.works?.pending))
      || extracted(s, id, claim) > ORE_FIELDS[id].reserve + claim.extra)
    || Object.entries(kilns).some(([port, state]) => state.feed > ORE_REFINERIES[port].bin || state.cash < 0 || state.orders < 0)
    || (hand && !claims[hand.id]?.permit);
  return [
    ...(Object.values(claims).some(c=> {
      const clean=loadOrders(c.orders);
      return Object.keys(clean).some(k=>clean[k]!==c.orders?.[k]) || (c.assignment?.side && c.assignment.cargo);
    }) ? ['Invalid mining captain orders'] : []),
    ...(invalid ? ['Invalid mining reserve, cargo, assignment, or refinery accounts'] : []),
    ...(Patrol.patrolProblems(s) ? ['Invalid mining patrol accounts or crossing totals'] : []),
  ];
}
