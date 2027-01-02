import { FREIGHT_CIRCUITS, freightSeason } from '../data/freightCircuits.js';
import { GOODS } from '../data/trade.js';
import { canFlyContract } from '../data/smallCraft.js';
import { laneDays, systemById } from '../data/systems.js';
import { chartKnown, destinationAccess } from './Contacts.js';
import { reserveBalance } from './CashPlan.js';
import { jobBlocker } from './Characters.js';
import { safetyBlocker } from './CrewSafety.js';
import * as Fleet from './Fleet.js';
import { receiveStock } from './Trade.js';
import { travelDelay } from './Reach.js';
import { formatTallies } from '../currency.js';

const byId = Object.fromEntries(FREIGHT_CIRCUITS.map((circuit) => [circuit.id, circuit]));
const short = (port) => systemById[port].short;
const count = (value, maximum = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) ? Math.min(maximum, Math.max(0, value)) : 0;
const manifestId = (id, run) => `CF:${id}:${run.started}:${run.step}`;
const historyLimit = 6;
const releaseDays = 4;
const routeRisk = (s, to) => Math.max(8, Math.round((100 - s.securityOf(to)) * 0.83));

export const newFreightCircuits = () => Object.fromEntries(FREIGHT_CIRCUITS.map(({ id, budget, ports }) =>
  [id, { cash: budget, retry: 0, serviceStock: ports.map(() => 0), active: null, history: [] }]));

function available(s, spec) {
  const first = systemById[spec.ports[0]];
  return first && chartKnown(s, first.region) && spec.ports.every((port, index) => !destinationAccess(s, port, spec.ports[(index + 1) % spec.ports.length]));
}

const canCarry = (s, entry, units) => canFlyContract(entry.ship, 'Freight') && Fleet.fleetView(s, entry).getCargoCapacity() >= units;

function lots(spec, day) {
  const season = freightSeason(day, spec.offset);
  return spec.cargo.map(([good, base, price], index) => ({
    from: spec.ports[index], to: spec.ports[(index + 1) % spec.ports.length], good,
    units: Math.round(base * season.quantity), fee: Math.round(price * season.fee)
  }));
}

function quote(s, entry, legs) {
  const view = Fleet.fleetView(s, entry);
  let days = 0;
  let operating = 0;
  let expected = 0;
  for (const { from, to, fee } of legs) {
    const leg = view.getVoyageDays(laneDays(systemById[from], systemById[to])) + travelDelay(s, from, to);
    days += leg + 1;
    operating += view.getVoyageFuel(leg) * s.fuelPriceAt(from) + s.getFleetDockFee(from);
    const odds = view.getSuccessChance({ type: 'Freight', origin: from, destination: to, risk: routeRisk(s, to), requires: { engines: 45, lifeSupport: 45 } });
    expected += fee * (odds + 0.55 * Math.min(20, 100 - odds)) / 100;
  }
  operating += days * Fleet.crewPay(s, entry);
  return { days, operating, margin: Math.round(expected - operating), gross: legs.reduce((sum, { fee }) => sum + fee, 0) };
}

function blocker(s, spec, board, entry, legs) {
  const { from, good, units } = legs[0];
  if (!available(s, spec)) return 'This circuit needs an open chart and trading access.';
  if (board.active) return 'A ship already holds this round of freight.';
  if (s.day < board.retry) return `The next round opens on day ${board.retry}.`;
  if (!entry || entry.ship.location !== from || entry.ship.travelPlan || entry.orders.sendTo || entry.ship.activeContract) {
    return `Dock an available fleet ship at ${short(from)}.`;
  }
  if (s.getOtherRegularDuty(entry.id) || s.taskFleetFor(entry.id) || s.getMiningAssignment(entry.id) || s.getSurveyAssignment(entry.id)) {
    return 'Release this ship from its current orders first.';
  }
  const why = Fleet.workBlocker(s, entry);
  if (why) return why;
  if (legs.some(({ from, to }) => !Fleet.fleetLaneOpen(s, entry.ship, from, to))) return 'A scheduled lane is closed.';
  const volume = Math.max(...legs.map(({ units: quantity }) => quantity));
  if (!canCarry(s, entry, volume)) return `Needs a freighter with room for ${volume} units.`;
  if (s.market.stations[from][good].stock < units) return `${short(from)} has too little ${GOODS[good].short.toLowerCase()} to load.`;
  const receipt = quote(s, entry, legs);
  if (receipt.gross > board.cash) return 'The buyers cannot reserve the full round of freight fees.';
  if (s.company.cash < reserveBalance(s) + Math.ceil(receipt.operating / legs.length)) return 'Keep enough cash above the operating reserve for the first leg.';
  return null;
}

export function circuitAssignment(s, shipId) {
  if (!shipId) return null;
  return FREIGHT_CIRCUITS.find(({ id }) => s.freightCircuits?.[id]?.active?.ship === shipId) ?? null;
}

export function circuitAction(s, id, target) {
  const guarded = s.guard();
  if (guarded) return guarded;
  if (!Object.hasOwn(byId, id)) return s.say('Choose a published freight circuit.', false);
  const spec = byId[id];
  const board = s.freightCircuits[id];
  if (target === 'cancel') {
    if (!board.active) return s.say('This circuit has no current assignment.', false);
    board.active.stop = true;
    if (!s.getFleetShip(board.active.ship)?.ship.travelPlan) close(s, spec, board, 'Recalled');
    return s.say('The ship will hold at its current or next berth. Unused fees return to the buyers.');
  }
  const entry = s.getFleetShip(target);
  const legs = lots(spec, s.day);
  const why = blocker(s, spec, board, entry, legs);
  if (why) return s.say(why, false);
  const receipt = quote(s, entry, legs);
  const season = freightSeason(s.day, spec.offset).name;
  board.cash -= receipt.gross;
  board.active = { ship: entry.id, name: entry.ship.name, started: s.day, due: s.day + receipt.days + 8, step: 0,
    loaded: false, stop: false, paid: 0, costs: 0, fuel: entry.ship.fuel, fuelPrice: s.fuelPriceAt(legs[0].from), legs, season, results: [] };
  Object.assign(entry.orders, { hold: false, sendTo: null, dispatch: null });
  entry.jobOffers = [];
  runCircuitShip(s, entry);
  return s.say(`${entry.ship.name} signed ${spec.name}. Pay is reserved at each stop, including the return to ${short(legs[0].from)}.`);
}

function held(run) {
  return run?.legs.slice(run.step).reduce((sum, { fee }) => sum + fee, 0) ?? 0;
}

function operatingCost(s, run) {
  const onboard = s.getFleetShip(run.ship)?.ship.fuel ?? 0;
  return Math.max(0, run.costs + Math.round((run.fuel - onboard) * run.fuelPrice));
}

function close(s, spec, board, outcome) {
  const { active: run } = board;
  board.cash += held(run);
  const operating = operatingCost(s, run);
  board.history.unshift({ day: s.day, name: s.getFleetShip(run.ship)?.ship.name ?? run.name, season: run.season,
    paid: run.paid, costs: run.costs, operating, outcome, results: [...run.results] });
  board.history.length = Math.min(historyLimit, board.history.length);
  board.active = null;
  board.retry = s.day + releaseDays;
  const entry = s.getFleetShip(run.ship);
  if (entry) entry.orders.hold = true;
  s.log(`${spec.name} · ${outcome}. ${formatTallies(run.paid)} earned against ${formatTallies(operating)} in ship operating costs.`);
}

export function runCircuitShip(s, entry) {
  const spec = circuitAssignment(s, entry.id);
  if (!spec) return false;
  const board = s.freightCircuits[spec.id];
  const { active: run } = board;
  if (entry.ship.travelPlan) return true;
  if (run.stop || s.day > run.due) {
    close(s, spec, board, run.stop ? 'Recalled' : 'Missed freight deadline');
    return true;
  }
  const { from, to, good, units, fee } = run.legs[run.step];
  const risk = routeRisk(s, to);
  const contract = { id: manifestId(spec.id, run), type: 'Freight', origin: from, destination: to, risk, payout: fee,
    durationDays: laneDays(systemById[from], systemById[to]), expiryDay: run.due, cargoUnits: units, advance: 0, depositRate: 0,
    requiredCrewMinimum: entry.ship.minCrew, requires: { engines: 45, lifeSupport: 45 }, description: spec.name, cargo: GOODS[good].name };
  const reservedStores = { [good]: units };
  const why = entry.ship.location !== from ? `Needs to load at ${short(from)}.`
    : !canCarry(s, entry, units) ? `Needs ${units} cargo spaces.`
      : !entry.ship.captain?.isFit || entry.ship.compartments.engines < 45 || entry.ship.compartments.lifeSupport < 45
        ? 'Needs a fit captain and working engines and life support.'
      : s.market.stations[from][good].stock < units ? `Waiting for ${units} ${GOODS[good].short.toLowerCase()} at ${short(from)}.`
        : jobBlocker(entry.crew, contract.type) ?? safetyBlocker(entry.crew, entry.ship, contract, s.day);
  const plan = !why && Fleet.planFleetLeg(s, entry, to, contract.durationDays, null, { reserveFloor: reserveBalance(s), reservedStores });
  const constraint = why || plan.blocker;
  if (constraint) {
    if (entry.supplyBlocker?.text !== constraint) Fleet.report(s, entry, constraint);
    entry.supplyBlocker = { day: s.day, text: constraint };
    return true;
  }
  s.market.stations[from][good].stock -= units;
  run.loaded = true;
  Fleet.launchConsignedFreight(s, entry, plan, contract);
  return true;
}

export function circuitRate(s, entry, contract) {
  const spec = circuitAssignment(s, entry.id);
  const run = spec && s.freightCircuits[spec.id].active;
  if (!run?.loaded || contract.id !== manifestId(spec.id, run)) return null;
  return s.day > run.due ? 0 : run.legs[run.step].fee;
}

export function settleCircuitLeg(s, entry, contract, result, paid) {
  const spec = circuitAssignment(s, entry.id);
  const board = spec && s.freightCircuits[spec.id];
  if (!board?.active.loaded || contract.id !== manifestId(spec.id, board.active)) return;
  const { active: run } = board;
  const leg = run.legs[run.step];
  const units = result === 'SUCCESS' ? leg.units : result === 'PARTIAL' ? Math.floor(leg.units * 0.55) : 0;
  if (units > 0) {
    receiveStock(s, leg.to, leg.good, units);
    board.serviceStock[run.step] = Math.min(2000, board.serviceStock[run.step] + units);
  }
  board.cash += leg.fee - paid;
  run.paid += paid;
  run.results.push({ day: s.day, units, paid });
  run.loaded = false;
  run.step++;
  if (run.step === run.legs.length || run.stop || s.day > run.due) {
    const complete = run.step === run.legs.length && run.results.every(({ units: delivered }, index) => delivered === run.legs[index].units) && s.day <= run.due;
    close(s, spec, board, run.stop ? 'Recalled' : complete ? 'Completed' : 'Finished with missed or short deliveries');
  }
}

export function recordCircuitCost(s, id, value) {
  const spec = circuitAssignment(s, id);
  if (spec) s.freightCircuits[spec.id].active.costs += value;
}

export function advanceFreightCircuits(s) {
  for (const spec of FREIGHT_CIRCUITS) {
    const board = s.freightCircuits[spec.id];
    if (board.active && !s.getFleetShip(board.active.ship)) close(s, spec, board, 'Assigned ship unavailable');
    if (!board.serviceStock.some(Boolean)) continue;
    for (const [index, [good, base, price]] of spec.cargo.entries()) {
      const to = spec.ports[(index + 1) % spec.ports.length];
      const stock = s.market.stations[to][good];
      const units = Math.min(board.serviceStock[index], stock.stock, 3);
      stock.stock -= units;
      board.serviceStock[index] -= units;
      board.cash = Math.min(spec.budget - held(board.active), board.cash + Math.round(units * price / base * 1.04));
    }
  }
}

export function circuitView(s, id = null) {
  return FREIGHT_CIRCUITS.filter((spec) => (!id || spec.ports.includes(id)) && available(s, spec)).map((spec) => {
    const board = s.freightCircuits[spec.id];
    const { active } = board;
    const legs = active?.legs ?? lots(spec, s.day);
    const season = active?.season ?? freightSeason(s.day, spec.offset).name;
    const crews = s.fleet.filter(({ ship }) => ship.location === spec.ports[0] && !ship.travelPlan)
      .map((entry) => ({ id: entry.id, name: entry.ship.name, ...quote(s, entry, legs), blocker: blocker(s, spec, board, entry, legs) }));
    return { ...spec, legs, season, active: active && { ...active, operating: operatingCost(s, active) }, crews, cash: board.cash, retry: board.retry, history: board.history };
  });
}

function readResults(raw, day, legs) {
  return (Array.isArray(raw) ? raw : []).slice(0, legs.length).map((row, index) => ({
    day: count(row?.day, day), units: count(row?.units, legs[index].units), paid: count(row?.paid, legs[index].fee)
  }));
}

export function loadFreightCircuits(s, raw) {
  const book = newFreightCircuits();
  const assigned = new Set();
  for (const spec of FREIGHT_CIRCUITS) {
    const saved = raw?.[spec.id];
    if (!saved) continue;
    const board = book[spec.id];
    board.serviceStock = board.serviceStock.map((_, i) => count(saved.serviceStock?.[i], 2000));
    board.retry = count(saved.retry, s.day + releaseDays);
    const sample = lots(spec, s.day);
    board.history = (Array.isArray(saved.history) ? saved.history : []).slice(0, historyLimit).filter((item) =>
      count(item?.day, s.day) && typeof item.name === 'string' && typeof item.outcome === 'string').map((item) => ({
      day: count(item.day, s.day), name: item.name.slice(0, 60), season: String(item.season).slice(0, 35),
      paid: count(item.paid), costs: count(item.costs), operating: count(item.operating ?? item.costs), outcome: item.outcome.slice(0, 80),
      results: readResults(item.results, s.day, sample.map((leg) => ({ ...leg, units: 100, fee: 25000 })))
    }));
    const run = saved.active;
    const started = count(run?.started, s.day);
    const due = count(run?.due, s.day + 90);
    const step = run?.step;
    const entry = typeof run?.ship === 'string' && s.getFleetShip(run.ship);
    const legs = lots(spec, started || s.day);
    board.cash = count(saved.cash, spec.budget);
    if (!started || due < started || !Number.isInteger(step) || step < 0 || step >= legs.length) continue;
    // Old or removed hulls cannot strand the rest of the customers' escrow.
    const valid = entry && !assigned.has(entry.id) && (run.loaded === true
      ? entry.ship.activeContract?.id === manifestId(spec.id, { started, step }) && entry.ship.travelPlan?.to === legs[step].to
      : !entry.ship.activeContract && !entry.ship.travelPlan && entry.ship.location === legs[step].from);
    if (!valid) {
      board.cash = Math.min(spec.budget, board.cash + held({ legs, step }));
      continue;
    }
    const results = readResults(run.results, s.day, legs.slice(0, step));
    if (results.length !== step) {
      board.cash = Math.min(spec.budget, board.cash + held({ legs, step }));
      continue;
    }
    board.active = { ship: entry.id, name: typeof run.name === 'string' ? run.name.slice(0, 60) : entry.ship.name,
      started, due, step, loaded: run.loaded === true, stop: run.stop === true, costs: count(run.costs), paid: results.reduce((sum, row) => sum + row.paid, 0),
      fuel: Number.isFinite(run.fuel) && run.fuel >= 0 ? Math.min(10000, run.fuel) : entry.ship.fuel,
      fuelPrice: count(run.fuelPrice ?? s.fuelPriceAt(legs[0].from), 10000),
      legs, results, season: freightSeason(started, spec.offset).name };
    board.cash = Math.min(board.cash, spec.budget - held(board.active));
    assigned.add(entry.id);
  }
  for (const { id, ship } of s.fleet) {
    if (!ship.activeContract?.id?.startsWith?.('CF:') || assigned.has(id)) continue;
    ship.activeContract = null;
    if (ship.travelPlan) ship.travelPlan.contractId = null;
  }
  return book;
}

export function circuitProblems(s) {
  const assigned = new Set();
  return FREIGHT_CIRCUITS.flatMap((spec) => {
    const board = s.freightCircuits[spec.id];
    if (board.cash < 0 || board.cash + held(board.active) > spec.budget) return [`Unbalanced freight circuit ${spec.id}`];
    const run = board.active;
    if (run) {
      if (assigned.has(run.ship) || run.step !== run.results.length || !s.getFleetShip(run.ship)
        || run.paid !== run.results.reduce((sum, row) => sum + row.paid, 0)) return [`Inconsistent assignment for freight circuit ${spec.id}`];
      assigned.add(run.ship);
    }
    return [];
  });
}
