import { formatTallies } from '../currency.js';
import { BID_TERMS, SERVICE_ROUTE as ROUTE, isCorridorTrial } from '../data/serviceRoutes.js';
import { systemById, laneDays } from '../data/systems.js';
import { CONTRACT_PAY } from '../data/rules.js';
import { RIVAL } from '../data/reach.js';
import * as Reach from './Reach.js';
import { onOreRoute } from './SupplyChain.js';
import { fleetAssignment } from './Demand.js';
import { canFlyContract } from '../data/smallCraft.js';
import { inDefault } from './DebtRecovery.js';
import { isAdrift } from './Derelict.js';
import { DAYS_PER_YEAR } from './Campaign.js';

const counts = ['onTime', 'late', 'partial', 'missed', 'covered'];
const stages = ['renewable', 'lost', 'withdrawn'];
const operatingCosts = ['payroll', 'fuel', 'dockFees', 'repairs', 'upkeep', 'serviceFees'];
const financeKeys = ['freight', 'positioningIncome', 'bonus', 'repositioning', ...operatingCosts];
const fleetCostCategory = { wages: 'payroll', fuel: 'fuel', fees: 'dockFees', repair: 'repairs', otherExpense: 'upkeep' };
const hasTerms = (key) => typeof key === 'string' && Object.hasOwn(BID_TERMS, key);
const number = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) ? Math.max(0, Math.min(value, max)) : 0;
const routePort = (id) => ROUTE.ports.includes(id);
const contractType = (term) => BID_TERMS[term].type ?? 'Freight';
const cargoFor = (term) => BID_TERMS[term].cargoUnits ?? 60;

export const operatingEligible = (s) => !s.isOver && !isAdrift(s) && !inDefault(s);

export function newServiceBook() {
  return { active: null, lastBid: null, lastTerm: null, bidsWon: 0, bidsLost: 0, termsProven: 0, firstProvenDay: null, nextBidDay: 1, trials: [], nextTrialDay: 1,
    renewal: null, renewalReport: null };
}

function readTerm(raw) {
  const totals = Object.fromEntries(counts.map((key) => [key, number(raw[key], ROUTE.sailings)]));
  return { ...totals, gross: number(raw.gross), credits: number(raw.credits) };
}

function newAccounts(day, complete = true) {
  return { fromDay: day, complete, ...Object.fromEntries(financeKeys.map((key) => [key, 0])) };
}

function loadAccounts(raw, day, gross, advance = 0) {
  if (!raw || typeof raw !== 'object' || !Number.isSafeInteger(raw.fromDay) || raw.fromDay < 1 || raw.fromDay > day) return null;
  const accounts = newAccounts(raw.fromDay, raw.complete === true);
  financeKeys.forEach((key) => { accounts[key] = number(raw[key]); });
  // v3.7.23–24 mixed paid repositioning cargo into scheduled freight.
  // Keep the advance on a sailing still in progress, and never change cash.
  if (accounts.complete && !Object.hasOwn(raw, 'positioningIncome')) {
    accounts.positioningIncome = Math.max(0, accounts.freight - number(gross) - number(advance));
    accounts.freight -= accounts.positioningIncome;
  }
  accounts.repositioning = Math.min(accounts.repositioning, operatingCosts.reduce((sum, key) => sum + accounts[key], 0) - accounts.serviceFees);
  return accounts;
}

export function serviceAccounts(term) {
  const accounts = term?.accounts;
  if (!accounts) return null;
  const costs = operatingCosts.reduce((sum, key) => sum + accounts[key], 0);
  return { ...accounts, costs, margin: accounts.freight + (accounts.positioningIncome ?? 0) - costs };
}

const sailingId = (award, slot) => 'SR-' + award + '-' + slot;
const departureDate = (active) => active.startDay + active.slot * ROUTE.interval;
const hasRivalCover = (s) => s.reach?.rival?.status !== 'gone' && s.reach?.rival?.ships > 0;
const healthyIncumbent = (s) => hasRivalCover(s) && s.reach.rival.status === 'active';

export function trialDeparture(s, contract, days) {
  if (isCorridorTrial(contract)) contract.serviceTrialDue = s.day + days + (contract.trialDesk ? 1 : 0);
}

export function recordTrial(s, contract, result) {
  if (!isCorridorTrial(contract) || !Number.isSafeInteger(contract.serviceTrialDue)) return;
  const onTime = result === 'SUCCESS' && s.day <= contract.serviceTrialDue;
  s.serviceBook.trials = [...s.serviceBook.trials, onTime].slice(-ROUTE.trialWindow);
}

function trialView(s) {
  const { trials, termsProven } = s.serviceBook;
  const full = trials.filter(Boolean).length;
  const percentage = trials.length ? Math.round(100 * full / trials.length) : 0;
  const required = healthyIncumbent(s) ? ROUTE.trialsAgainstIncumbent : ROUTE.trialsOnOpenRoute;
  return { full, total: trials.length, percentage, required,
    qualified: Boolean(termsProven || (full >= required && percentage >= ROUTE.trialReliability)),
    packetQualified: Boolean(termsProven || (full >= ROUTE.packetTrials && percentage >= ROUTE.packetReliability)),
  };
}

export function trialRequest(s) {
  const here = s.ship.location;
  if (s.ship.travelPlan || !routePort(here) || s.serviceBook.active || s.serviceBook.termsProven) return null;
  const to = ROUTE.ports.find((port) => port !== here);
  const jobs = s.contractBoard.contracts.filter((contract) => contract.origin === here && contract.expiryDay >= s.day);
  const replacement = jobs.filter(({ type }) => ['Freight', 'Emergency Delivery', 'Passenger'].includes(type)).sort((a, b) => a.payout - b.payout)[0] ?? jobs[0];
  const posted = jobs.filter(isCorridorTrial);
  const blocker = posted.some((job) => job.durationDays <= ROUTE.trialRequestDays) ? 'A qualifying job is already on this board.'
    : s.day < s.serviceBook.nextTrialDay ? `The broker can arrange another trial on day ${s.serviceBook.nextTrialDay}.`
      : !s.laneOpen(here, to) ? 'The Arclight lane is closed.' : !replacement ? 'The broker has no current work to reassign.' : null;
  return { to, replacement, blocker, posted };
}

export function requestTrial(s) {
  const request = trialRequest(s);
  if (!request || request.blocker) return s.say(request?.blocker ?? 'Dock at New Canaan or Arclight to request trial freight.', false);
  const board = s.contractBoard;
  const index = board.contracts.indexOf(request.replacement);
  const job = board.generateContract(s.day, s.currentSystem, s.reputation, Reach.contractWorld(s), { to: request.to, kind: 'Freight' });
  const days = Math.max(laneDays(s.currentSystem, systemById[request.to]), ROUTE.trialRequestDays);
  const base = CONTRACT_PAY.base;
  job.payout = Math.max(base, Math.round(base + (job.payout - base) * days / job.durationDays));
  job.durationDays = days;
  job.risk = Math.min(job.risk, 10);
  job.trialDesk = true;
  job.notes.push('Reserved departure window and a sealed manifest from the Cooperative', 'One day allowed for inspections or transit delays');
  board.contracts[index] = job;
  s.serviceBook.nextTrialDay = s.day + ROUTE.trialRequestDays;
  return s.say('The Cooperative reassigned one listing to qualifying Arclight trial freight.');
}

function standbyBlocker(s, active) {
  if (!active || active.slot >= ROUTE.sailings) return 'There are no more departures to cover.';
  if (active.standby === active.slot) return 'Marrow Line is already on standby for the next departure.';
  if (!hasRivalCover(s)) return 'Marrow Line has no ship to put on standby.';
  if (s.day < departureDate(active) - ROUTE.interval) return 'Reserve cover up to ' + ROUTE.interval + ' days before the scheduled departure.';
  if (s.company.cash < ROUTE.standbyBooking + ROUTE.standbySailing) return 'Keep enough cash on hand to pay Marrow if they sail.';
  return null;
}

export function loadServiceBook(s, raw) {
  const book = newServiceBook();
  if (!raw || typeof raw !== 'object') return book;
  if (Array.isArray(raw.trials)) book.trials = raw.trials.filter((value) => typeof value === 'boolean').slice(-ROUTE.trialWindow);
  book.nextTrialDay = number(raw.nextTrialDay, s.day + ROUTE.trialRequestDays) || 1;
  book.bidsWon = number(raw.bidsWon);
  book.bidsLost = number(raw.bidsLost);
  book.termsProven = number(raw.termsProven, book.bidsWon);
  book.firstProvenDay = book.termsProven ? number(raw.firstProvenDay, s.day) || s.day : null;
  book.nextBidDay = number(raw.nextBidDay, s.day + ROUTE.retryDays) || 1;
  const until = number(raw.renewal?.until, s.day + DAYS_PER_YEAR);
  if (until && hasTerms(raw.renewal.terms) && s.getFleetShip(raw.renewal.entryId)) {
    book.renewal = { entryId: raw.renewal.entryId, terms: raw.renewal.terms, until };
  }
  if (typeof raw.renewalReport?.text === 'string' && number(raw.renewalReport.day, s.day)) {
    book.renewalReport = { day: raw.renewalReport.day, text: raw.renewalReport.text.slice(0, 260) };
  }
  const last = raw.lastBid;
  if (last && hasTerms(last.terms) && typeof last.won === 'boolean') {
    book.lastBid = { day: number(last.day, s.day), terms: last.terms, won: last.won, score: number(last.score, 200), target: number(last.target, 200), rival: last.rival === true };
  }
  if (raw.lastTerm && stages.includes(raw.lastTerm.outcome)) {
    const day = number(raw.lastTerm.day, s.day);
    const ship = typeof raw.lastTerm.ship === 'string' ? raw.lastTerm.ship.slice(0, 60) : null;
    const captain = typeof raw.lastTerm.captain === 'string' ? raw.lastTerm.captain.slice(0, 80) : null;
    book.lastTerm = { day, ship, captain, outcome: raw.lastTerm.outcome, ...readTerm(raw.lastTerm), accounts: loadAccounts(raw.lastTerm.accounts, day, raw.lastTerm.gross) };
  }
  const saved = raw.active;
  if (!saved) return book;

  const entry = s.fleet.find((ship) => ship.id === saved.entryId);
  const slot = number(saved.slot, ROUTE.sailings);
  const startDay = number(saved.startDay, s.day + ROUTE.mobilisationDays);
  const sums = readTerm(saved);
  const finished = counts.reduce((total, key) => total + sums[key], 0);
  if (entry && book.bidsWon && hasTerms(saved.terms) && startDay > 0 && (finished === slot || (slot > 0 && finished === slot - 1))) {
    const candidate = sailingId(book.bidsWon, slot - 1);
    const expected = startDay + (slot - 1) * ROUTE.interval + BID_TERMS[saved.terms].transit;
    const ship = entry.ship;
    const validRun = finished < slot && saved.run?.id === candidate && ship.activeContract?.id === candidate && ship.activeContract.type === contractType(saved.terms)
      && ship.travelPlan?.contractId === candidate && routePort(ship.travelPlan.from) && routePort(ship.travelPlan.to)
      && ship.travelPlan.to !== ship.travelPlan.from && ship.activeContract.destination === ship.travelPlan.to
      && ship.activeContract.origin === ship.travelPlan.from;
    const run = validRun ? { id: candidate, dueDay: expected } : null;
    if (finished < slot && !run) {
      sums.missed += 1;
      s.saveRepairs.push('unmatched scheduled sailing recorded as missed');
    }
    const standby = slot < ROUTE.sailings && saved.standby === slot ? slot : null;
    // Earlier saves know completed freight and service fees. Begin the cash
    // ledger today since past fuel, wages and repairs cannot be attributed.
    const accounts = loadAccounts(saved.accounts, s.day, sums.gross, run ? ship.activeContract.advance : 0) ?? newAccounts(s.day, false);
    book.active = { entryId: entry.id, terms: saved.terms, startDay, slot, run, standby, withdrawAfterRun: Boolean(run && saved.withdrawAfterRun === true), ...sums, accounts };
  } else {
    s.saveRepairs.push('invalid supply run assignment cleared');
  }
  return book;
}

export function serializeServiceBook(s) {
  const book = s.serviceBook;
  return {
    ...book,
    trials: [...book.trials],
    active: book.active ? { ...book.active, run: book.active.run ? { ...book.active.run } : null, accounts: { ...book.active.accounts } } : null,
    lastBid: book.lastBid ? { ...book.lastBid } : null,
    lastTerm: book.lastTerm ? { ...book.lastTerm, accounts: book.lastTerm.accounts ? { ...book.lastTerm.accounts } : null } : null
  };
}

export function routeAssignment(s, entry) {
  const active = s.serviceBook?.active;
  return active?.entryId === entry.id ? active : null;
}

export function recordFleetCost(s, entry, ledgerKey, amount) {
  const active = routeAssignment(s, entry);
  const category = fleetCostCategory[ledgerKey];
  if (!active || !category || amount <= 0) return;
  active.accounts[category] += amount;
  if (!routePort(entry.ship.location)) active.accounts.repositioning += amount;
}

export function recordPositioningReceipt(s, entry, amount) {
  const active = routeAssignment(s, entry);
  if (active) active.accounts.positioningIncome += amount;
}

export function recordFreightReceipt(s, entry, amount) {
  const active = routeAssignment(s, entry);
  if (active) active.accounts.freight += amount;
}

export function routeLoadBlocker(s, entry, key) {
  const slots = cargoFor(key);
  const view = s.fleetView(entry);
  if (!canFlyContract(entry.ship, contractType(key))) return 'This craft is not fitted for that type of work.';
  if (view.getCargoCapacity() < slots) return 'Needs ' + slots + ' free cargo space.';
  return null;
}

function eligibleShip(s, entry) {
  if(entry&&[s.accords?.watch?.entry,s.accords?.watch?.cover?.entry].includes(entry.id))return 'Release the exclusive supply assignment first.';
  if (!entry) return 'Add a second ship at a shipyard first.';
  if (s.taskFleetFor(entry.id)) return 'Remove this ship from its fleet before assigning it to Arclight.';
  if (s.getSurveyAssignment(entry.id)) return 'Recall its survey expedition first.';
  if (s.getDevelopmentAssignment(entry.id)) return 'Release the project supplier first.';
  if (s.getMiningAssignment(entry.id)) return 'Release its mining assignment first.';
  if (onOreRoute(s, entry)) return 'This ship is assigned to the Cinder Ore Run.';
  if (fleetAssignment(s, entry)) return 'This ship is assigned to an earned supply lane.';
  if (s.getFreightCircuit(entry.id)) return 'Finish or recall the ship’s freight circuit first.';
  if (entry.ship.travelPlan) return 'Wait until the fleet ship is docked.';
  const port = systemById[entry.ship.location];
  if (!port || port.region !== systemById[ROUTE.ports[0]].region) return 'Bring the ship into the Tally Reach first.';
  if (!entry.ship.captain?.isFit) return 'Appoint a fit captain in the Fleet tab.';
  if (entry.ship.integrity < 50) return 'Repair the hull to at least 50% before offering this ship.';
  if (entry.ship.compartments.lifeSupport < 45 || entry.ship.compartments.engines < 45) return 'Repair life support and engines to at least 45%.';
  if (entry.orders.staffing === 'manual' && entry.crew.filter((crew) => crew.isFit).length < Math.max(2, entry.ship.minCrew)) {
    return 'Hire enough fit crew or authorise the captain to hire.';
  }
  return null;
}

function tenderBlocker(s, key = null) {
  if (isAdrift(s)) return 'Resolve the derelict recovery before bidding.';
  if (inDefault(s)) return 'Bring the company loan current before bidding.';
  if (s.isOver) return 'The company is closed.';
  if (s.serviceBook.active) return 'The cooperative already has a ship under contract.';
  if (s.reputation < ROUTE.minimumReputation) return 'Build company reputation to ' + ROUTE.minimumReputation + ' to bid.';
  if (s.day < s.serviceBook.nextBidDay) return 'The client takes bids again on day ' + s.serviceBook.nextBidDay + '.';
  const trial = trialView(s);
  if (key === 'packet' && !trial.packetQualified) return `Medical packets need ${ROUTE.packetTrials} on-time trials at ${ROUTE.packetReliability}% reliability.`;
  if (key !== 'packet' && !trial.qualified && (key || !trial.packetQualified)) return `Prove the lane first. Complete ${trial.required} on-time jobs with ${ROUTE.trialReliability}% reliability for bulk freight, or ${ROUTE.packetTrials} at ${ROUTE.packetReliability}% for medical packets.`;
  return null;
}

function scheduledCosts(s, entry, view, days) {
  const crewTarget = Math.max(2, entry.orders.staffing === 'full' ? entry.ship.optimalCrew : entry.ship.minCrew);
  const roster = entry.crew.filter((person) => person.isFit).length;
  const slots = Math.min(entry.ship.maxCrew, crewTarget);
  const handsMissing = Math.max(0, slots - roster);
  const fee = ROUTE.ports.reduce((sum, id) => sum + systemById[id].dockFee, 0) / ROUTE.ports.length;
  const fuelPrice = ROUTE.ports.reduce((sum, id) => sum + s.fuelPriceAt(id), 0) / ROUTE.ports.length;
  const regularCosts = Math.round(view.dailyWages * ROUTE.interval + view.getVoyageFuel(days) * fuelPrice
    + fee * Math.max(1, ROUTE.interval - days));
  return { regularCosts, handsMissing };
}

function offer(s, entry, key) {
  const terms = BID_TERMS[key];
  const rival = s.reach?.rival;
  const competing = Boolean(rival && rival.status !== 'gone');
  const reliability = Math.min(12, s.serviceBook.termsProven * 6);
  const standing = ROUTE.ports.reduce((sum, port) => sum + s.standingAt(port), 0) / ROUTE.ports.length;
  const cap = entry?.ship.captain?.effectiveSkill('command') ?? 0;
  const score = Math.round(s.reputation * 0.42 + standing * 0.20 + (entry?.ship.integrity ?? 0) * 0.14 + cap * 0.18) + reliability + terms.edge;
  const incumbent = s.serviceBook.lastBid?.rival && !s.serviceBook.lastBid.won ? 3 : 0;
  const target = competing ? Math.round(53 + rival.strength * 0.23) + incumbent : 54;
  const [a, b] = ROUTE.ports;
  const view = entry && s.fleetView(entry);
  const estimatedTransit = view ? view.getVoyageDays(laneDays(systemById[a], systemById[b])) : null;
  const costs = view ? scheduledCosts(s, entry, view, estimatedTransit) : null;
  const renewing = s.serviceBook.lastTerm?.outcome === 'renewable';
  const load = entry && routeLoadBlocker(s, entry, key);
  const trial = trialView(s);
  const unproven = key === 'packet' ? !trial.packetQualified : !trial.qualified;
  const blocker = load ?? (estimatedTransit > terms.transit ? 'This hull’s typical transit misses the promised schedule.'
    : key === 'standard' && healthyIncumbent(s) && !renewing
      ? 'Marrow Line is meeting the standard agreement. Offer a lower price or a faster schedule.' : null);
  return { ...terms, key, score, target, competing, estimatedTransit, costs, cargoUnits: cargoFor(key),
    blocker: blocker ?? (unproven && !s.serviceBook.active ? tenderBlocker(s, key) : null) };
}

export function serviceView(s) {
  return {
    ...serializeServiceBook(s),
    trial: trialView(s),
    blocker: tenderBlocker(s),
    nextDeparture: s.serviceBook.active?.slot < ROUTE.sailings ? departureDate(s.serviceBook.active) : null,
    standbyBlocker: standbyBlocker(s, s.serviceBook.active),
    replacements: s.serviceBook.active ? s.fleet.filter((entry) => entry.id !== s.serviceBook.active.entryId
      && !eligibleShip(s, entry) && !routeLoadBlocker(s, entry, s.serviceBook.active.terms)
      && offer(s, entry, s.serviceBook.active.terms).estimatedTransit <= BID_TERMS[s.serviceBook.active.terms].transit)
      .map((entry) => ({ id: entry.id, ship: entry.ship.name })) : [],
    candidates: s.fleet.map((entry) => ({
      id: entry.id, ship: entry.ship.name, captain: entry.ship.captain?.name ?? null, blocker: eligibleShip(s, entry),
      terms: Object.keys(BID_TERMS).map((key) => offer(s, entry, key))
    }))
  };
}

function outcome(text, ok = true) { return { ok, message: text }; }

export function placeBid(s, entryId, key) {
  if (!hasTerms(key)) return outcome('Choose valid terms for the supply run.', false);
  const entry = s.fleet.find((e) => e.id === entryId);
  const blocker = eligibleShip(s, entry) ?? tenderBlocker(s, key);
  if (blocker) return outcome(blocker, false);
  const quote = offer(s, entry, key);
  if (routeLoadBlocker(s, entry, key)) return outcome(quote.blocker, false);
  const won = !quote.blocker && quote.score > quote.target;
  const book = s.serviceBook;
  book.lastBid = { day: s.day, terms: key, won, score: quote.score, target: quote.target, rival: quote.competing };
  if (!won) {
    book.bidsLost += 1;
    book.nextBidDay = s.day + ROUTE.retryDays;
    if (quote.competing) {
      Reach.helpRival(s, 2);
      Reach.recordRivalService(s, 'Marrow Line kept the Cooperative work. Dessa told the broker she could keep a spare ship on the lane between runs.');
    }
    return outcome(quote.blocker ?? (quote.competing
      ? 'Marrow Line took the supply run. The next tender is on day ' + book.nextBidDay + '.'
      : 'The Cooperative declined the bid. Improve your offer and try again on day ' + book.nextBidDay + '.'));
  }

  book.bidsWon += 1;
  book.active = { entryId, terms: key, startDay: s.day + ROUTE.mobilisationDays, slot: 0, run: null, standby: null, withdrawAfterRun: false, onTime: 0, late: 0, partial: 0, missed: 0, covered: 0, gross: 0, credits: 0, accounts: newAccounts(s.day) };
  Object.assign(entry.orders, { hold: false, sendTo: null, dispatch: null });
  if (quote.competing) {
    Reach.hurtRival(s, 3);
    Reach.changeRelation(s, -2);
    Reach.recordRivalService(s, book.termsProven
      ? 'Dessa kept her regular cutters on the Arclight brokers’ rota. She’ll be there when the Cooperative tenders again.'
      : 'Dessa lost the supply tender. “Show me your sixth delivery,” she said. “Anyone can sell the first one.”');
  }
  return outcome(entry.ship.name + ' won the ' + ROUTE.name + '. First departure on day ' + book.active.startDay + '.');
}

export function setRenewal(s, days) {
  const book = s.serviceBook;
  if (days === 0) {
    book.renewal = null;
    return outcome('Automatic Arclight renewals cancelled. Any awarded term will finish.');
  }
  if (![90, DAYS_PER_YEAR].includes(days) || !book.active) return outcome('Win an Arclight term before authorizing renewals.', false);
  const { entryId, terms } = book.active;
  book.renewal = { entryId, terms, until: s.day + days };
  book.renewalReport = null;
  return outcome(`The captain can rebid successful Arclight terms through day ${book.renewal.until} at the current rate and schedule.`);
}

function reviewRenewal(s) {
  const book = s.serviceBook;
  const order = book.renewal;
  if (!order || book.active) return;
  const finish = (reason) => {
    book.renewal = null;
    book.renewalReport = { day: s.day, text: reason };
    s.log(reason);
  };
  if (s.day > order.until) return finish('Arclight renewal authority expired. Review the sailing terms.');
  if (book.lastTerm?.outcome !== 'renewable') return finish('Arclight renewal stopped after a lost or withdrawn term.');
  if (s.day < book.nextBidDay || s.pendingFleetCall || s.hasBlockingEvent || !s.canAdvance()) return;
  const entry = s.getFleetShip(order.entryId);
  const blocker = eligibleShip(s, entry) ?? tenderBlocker(s, order.terms);
  if (blocker) return finish(`Arclight renewal paused. ${blocker}`);
  const quote = offer(s, entry, order.terms);
  if (s.company.cash <= quote.costs.regularCosts + s.dailyWages * ROUTE.interval) {
    return finish('Arclight renewal paused. The next sailing needs an operating reserve.');
  }
  const margin = quote.rate - quote.costs.regularCosts;
  const last = serviceAccounts(book.lastTerm);
  if (margin <= 0 || (last?.complete && last.margin <= 0)) return finish('Arclight renewal paused after an unprofitable sailing forecast or term.');
  const result = placeBid(s, order.entryId, order.terms);
  if (!book.active) return finish(`Arclight renewal paused. ${result.message}`);
  book.renewalReport = { day: s.day, text: result.message };
  s.log(result.message);
}

export function replaceServiceShip(s, id) {
  const active = s.serviceBook.active;
  if (!active) return outcome('There is no route to reassign.', false);
  if (active.run) return outcome('Wait for the current scheduled sailing to finish.', false);
  if (active.entryId === id) return outcome('That ship is already assigned.', false);
  const entry = s.fleet.find((e) => e.id === id);
  const blocker = eligibleShip(s, entry) ?? routeLoadBlocker(s, entry, active.terms);
  if (blocker) return outcome(blocker, false);
  if (offer(s, entry, active.terms).estimatedTransit > BID_TERMS[active.terms].transit) return outcome('This hull cannot meet the assigned schedule.', false);
  Object.assign(entry.orders, { hold: false, sendTo: null, dispatch: null });
  active.entryId = entry.id;
  return outcome(entry.ship.name + ' takes over the route. The departure dates and rates still apply.');
}

function charge(s, active, amount) {
  s.company.cash -= amount;
  s.trackFinance({ fees: amount });
  active.credits += amount;
  active.accounts.serviceFees += amount;
  const entry = s.fleet.find((e) => e.id === active.entryId);
  if (entry) entry.totals.costs += amount;
}

export function reserveServiceCover(s) {
  const active = s.serviceBook.active;
  const blocker = standbyBlocker(s, active);
  if (blocker) return outcome(blocker, false);
  charge(s, active, ROUTE.standbyBooking);
  active.standby = active.slot;
  return outcome('Marrow Line is on standby for day ' + departureDate(active) + '. The booking is paid and the sailing fee applies if they take the load.');
}

function closeTerm(s, active, reason) {
  const book = s.serviceBook;
  const proved = reason === 'renewable';
  const rival = s.reach?.rival;
  if (proved) {
    const first = !book.termsProven;
    if (first) {
      book.firstProvenDay = s.day;
      s.company.cash += ROUTE.firstTermBonus;
      s.trackFinance({ income: ROUTE.firstTermBonus });
      active.accounts.bonus += ROUTE.firstTermBonus;
      const entry = s.fleet.find((e) => e.id === active.entryId);
      if (entry) entry.totals.income += ROUTE.firstTermBonus;
    }
    book.termsProven += 1;
    Reach.hurtRival(s, 4);
    if (rival && rival.status !== 'gone') {
      Reach.changeRelation(s, 5);
      Reach.recordRivalService(s, first
        ? 'Dessa sent over a dock ledger with your on-time sailings circled. At the bottom: “You ran it. I saw.”'
        : 'The Cooperative renewed the schedule. Dessa’s office requested the next tender date.');
    }
  } else if (rival && rival.status !== 'gone') {
    Reach.helpRival(s, 3);
    Reach.recordRivalService(s, 'Marrow Line offered cover after the Cooperative lost its scheduled carrier.');
  }
  const entry = s.getFleetShip(active.entryId);
  const ship = entry?.ship;
  if (entry) entry.orders.hold = true;
  book.lastTerm = { day: s.day, ship: ship?.name ?? null, captain: ship?.captain?.name ?? null,
    outcome: reason, ...readTerm(active), accounts: { ...active.accounts } };
  book.active = null;
  book.nextBidDay = s.day + (proved ? 1 : ROUTE.retryDays);
  return proved
    ? 'Regular service established: ' + active.onTime + ' on-time deliveries. The ship will hold for your orders. The Cooperative will tender another term.'
    : 'The Cooperative will reopen the supply run on day ' + book.nextBidDay + '.';
}

export function withdrawService(s) {
  const active = s.serviceBook.active;
  if (!active) return outcome('There is no route to withdraw from.', false);
  if (active.run) {
    active.withdrawAfterRun = !active.withdrawAfterRun;
    return outcome(active.withdrawAfterRun
      ? 'Withdrawal queued. The captain will finish the current cargo and the fee is due when that sailing ends.'
      : 'Withdrawal cancelled. The current schedule continues.');
  }
  return outcome(closeWithdrawn(s, active));
}

function closeWithdrawn(s, active) {
  charge(s, active, ROUTE.withdrawalFee);
  return `Withdrew from the supply run and paid ${formatTallies(ROUTE.withdrawalFee)}. ${closeTerm(s, active, 'withdrawn')}`;
}

export function scheduledContract(s, entry) {
  const active = routeAssignment(s, entry);
  const here = entry.ship.location;
  if (!active || active.run || !routePort(here) || active.slot >= ROUTE.sailings) return null;
  const departure = departureDate(active);
  if (s.day < departure || s.day > departure + ROUTE.departureGrace) return null;
  if (entry.crew.filter((c) => c.isFit).length < 2 || !entry.ship.captain?.isFit) return null;
  if (entry.ship.compartments.lifeSupport < 45 || entry.ship.compartments.engines < 45 || routeLoadBlocker(s, entry, active.terms)) return null;
  const destination = ROUTE.ports.find((port) => port !== here);
  return {
    id: sailingId(s.serviceBook.bidsWon, active.slot), type: contractType(active.terms), origin: here, destination,
    payout: BID_TERMS[active.terms].rate, durationDays: laneDays(systemById[here], systemById[destination]),
    risk: Math.max(8, Math.round((100 - s.securityOf(destination)) * 0.6)),
    requiredCrewMinimum: 2, requires: { lifeSupport: 45, engines: 45 },
    cargo: active.terms === 'packet' ? 'sealed clinic packets and diagnostics' : ROUTE.cargo[ROUTE.ports.indexOf(here)],
    cargoUnits: cargoFor(active.terms), description: ROUTE.name, expiryDay: departure + ROUTE.departureGrace
  };
}

export function departed(s, entry, contract) {
  const active = routeAssignment(s, entry);
  if (active.standby === active.slot) {
    active.standby = null;
    s.log('The supply ship left on its own. Marrow Line released the standby crew.');
  }
  active.run = { id: contract.id, dueDay: departureDate(active) + BID_TERMS[active.terms].transit };
  active.slot += 1;
}

export function serviceRate(s, entry, contract) {
  const active = routeAssignment(s, entry);
  return active?.run?.id === contract.id ? BID_TERMS[active.terms].rate : null;
}

export function serviceDelivered(s, entry, contract, result) {
  const active = routeAssignment(s, entry);
  if (active?.run?.id !== contract.id) return;
  const rate = BID_TERMS[active.terms].rate;
  if (result === 'SUCCESS') {
    active.gross += rate;
    if (s.day <= active.run.dueDay) active.onTime += 1;
    else { active.late += 1; charge(s, active, ROUTE.lateCredit); }
  } else {
    if (result === 'PARTIAL') {
      active.partial += 1;
      active.gross += Math.round(rate * 0.55);
      charge(s, active, ROUTE.lateCredit);
    } else {
      active.missed += 1;
      active.gross += contract.advance ?? 0;
      charge(s, active, ROUTE.missedCredit);
    }
  }
  active.run = null;
}

export function serviceDay(s) {
  const active = s.serviceBook.active;
  if (s.isOver) return;
  if (!active) return reviewRenewal(s);
  if (active.withdrawAfterRun) {
    if (!active.run) s.say(closeWithdrawn(s, active));
    return;
  }
  while (active.slot < ROUTE.sailings && s.day >= departureDate(active) + ROUTE.departureGrace) {
    const standby = active.standby === active.slot;
    if (standby) active.standby = null;
    if (standby && hasRivalCover(s) && s.company.cash >= ROUTE.standbySailing && Reach.laneOpen(s, ...ROUTE.ports)) {
      active.covered += 1;
      charge(s, active, ROUTE.standbySailing);
      Reach.changeRelation(s, 3);
      Reach.helpRival(s, 1);
      Reach.recordRivalService(s, 'Dessa sent a note with the covered load’s manifest. “Those pumps were due today. We can argue about rates tomorrow.”');
      s.log('Marrow Line covered the day ' + departureDate(active) + ' sailing. It did not count toward your own on-time target.');
    } else {
      s.log(ROUTE.name + ': missed the day ' + departureDate(active) + ' departure. Service credit charged.');
      active.missed += 1;
      charge(s, active, ROUTE.missedCredit);
      ROUTE.ports.forEach((port) => Reach.changeStanding(s, port, ROUTE.missedStanding));
    }
    active.slot += 1;
  }
  if (active.slot === ROUTE.sailings && !active.run) {
    const proved = active.onTime >= ROUTE.onTimeTarget;
    const first = proved && !s.serviceBook.termsProven;
    const message = closeTerm(s, active, proved ? 'renewable' : 'lost');
    s.say((first ? `First regular route proven. ${formatTallies(ROUTE.firstTermBonus)} completion bonus. ` : '') + message);
  }
}
