import { creditWork } from './CompanyRecord.js';
import { recoverEquipment } from './FieldEquipment.js';
import { serviceExperience } from './CrewCareer.js';
import { systemById } from '../data/systems.js';
import { COMPONENTS } from '../data/shipyard.js';
import { chartKnown } from './Contacts.js';
import * as Fleet from './Fleet.js';
import { escortReadiness } from './MiningPatrol.js';
import { supportsPoweredEquipment } from './ShipPower.js';
import { claimPort, prizeFromWreck } from './SalvageRegistry.js';
import { isGateLane } from './Regions.js';
import { isHostile } from './Factions.js';
import { recordRaid } from './RaidResponse.js';
import { addHeat } from './Work.js';
import { escortStrength, fightTow, holdOdds, interceptionOdds } from './TowCombat.js';
import { bookDeskCash, spendBlocker } from './SalvageDesk.js';
import { travelDelay } from './Reach.js';
import { holdFree, recoverCargo } from './Trade.js';
import { formatTallies as money } from '../currency.js';

const yards = {
  arclight: { name: 'Arclight Recovery Desk', to: 'arclight-yard', pickups: ['hollow-drift', 'blackline-expanse'], fund: 142000, base: 15500, remote: 8500 },
  canaan: { name: 'Canaan Dock Mutual', to: 'new-canaan', pickups: ['vesta-ring', 'kejik-gate'], fund: 96000, base: 11300, remote: 1000 },
  hooklight: { name: 'Hooklight Refit', to: 'breakwater-hook', pickups: ['breakwater-bond', 'breakwater-scuttle', 'breakwater-barge'], fund: 155000, base: 16500, remote: 3200 }
};
const windowDays = 12;
const activeLimit = 4;
const receiptLimit = 16;
const towVoices = { tow: 'Hull recovery', strip: 'Strip for materials', paid: 'Paid tow' };
const costFields = ['wages', 'fuel', 'fees', 'repair', 'stores'];
const zeroCosts = () => Object.fromEntries(costFields.map((key) => [key, 0]));
const short = (port) => systemById[port]?.short ?? 'Unknown port';
const known = (port) => typeof port === 'string' && Object.hasOwn(systemById, port);
const count = (n, limit = 1e9) => Number.isSafeInteger(n) && n >= 0 ? Math.min(n, limit) : 0;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

export const newTugBook = () => ({ jobs: [], receipts: [], bins: {}, next: 1,
  desks: Object.fromEntries(Object.entries(yards).map(([key, desk]) => [key, { cash: desk.fund, acceptedCycle: -1 }])) });
export const tugAssignment = (s, id) => s.tugBook?.jobs.find((row) => row.tug === id || row.escort === id) ?? null;
export const wreckReserved = (s, id) => s.tugBook?.jobs.some((row) => row.wreck === id && !row.failure) ?? false;
export const prizeReserved = (s) => s.tugBook?.jobs.some((row) => row.mode === 'tow' && !row.failure) ?? false;

export function towCapacity(design) {
  const gear = COMPONENTS.mission.options[design?.mission]?.effects.towCapacity ?? 0;
  return gear ? gear + Number(['tractor', 'heavy', 'bulk'].includes(design.frame)) : 0;
}

function rigBlocker(s, entry, mass) {
  const { ship } = entry;
  const rating = towCapacity(ship.design);
  return Fleet.workBlocker(s, entry) ?? (rating < mass ? `Needs a tow rating of ${mass}. This fit is rated ${rating}.`
    : (ship.compartments.engines ?? 0) < 45 || (ship.compartments.engineeringBay ?? 0) < 45 || !supportsPoweredEquipment(ship)
      ? 'The rig needs a working drive, engineering bay and enough reactor power.' : null);
}

function freeBlocker(s, entry) {
  if (!entry) return 'Choose a company ship.';
  if (entry.ship.travelPlan || entry.ship.activeContract || entry.rescue) return 'Finish the current passage or relief job first.';
  if (s.getOtherRegularDuty(entry.id) || s.getMiningAssignment(entry.id) || s.getSurveyAssignment(entry.id) || s.taskFleetFor(entry.id))
    return 'Release the ship from its current fleet or assignment first.';
  if (systemById[entry.ship.location].wild || isHostile(s, entry.ship.location)) return 'Begin from a friendly dock.';
  return null;
}

function paidOffer(s, key) {
  if (!Object.hasOwn(yards, key)) return null;
  const desk = yards[key];
  if (!chartKnown(s, systemById[desk.to].region)) return null;
  const cycle = Math.floor((s.day - 1) / windowDays);
  const i = (cycle + (s.rng.seed % desk.pickups.length)) % desk.pickups.length;
  const mass = 2 + Number((cycle + i) % 3 === 2);
  const fee = desk.base + (mass - 2) * 1800 + (i ? desk.remote : 0);
  const till = s.tugBook.desks[key];
  return { key: `paid|${key}|${cycle}`, source: key, cycle, name: desk.name, mode: 'paid', pickup: desk.pickups[i], to: desk.to,
    via: null, mass, fee, expires: (cycle + 1) * windowDays, cash: till.cash,
    blocker: till.acceptedCycle >= cycle ? 'This tow has been booked. Check the next posting.' : till.cash < fee ? 'The recovery desk cannot fund this tow.' : null };
}

function openLane(s, from, to) {
  return !isGateLane(from, to) && !isHostile(s, to) && chartKnown(s, systemById[to].region) && Fleet.fleetLaneOpen(s, null, from, to);
}

function route(s, from, to) {
  return Fleet.fleetCourse(from, to, (a, b) => openLane(s, a, b));
}

function prizePort(s, wreck, mode) {
  if (mode === 'strip' && !systemById[wreck.to].wild) return wreck.to;
  const valid = (port) => mode === 'strip' ? !systemById[port].wild && !isHostile(s, port) : claimPort(s, wreck, port);
  const seen = new Set([wreck.to]);
  const queue = [wreck.to];
  for (const port of queue) {
    if (valid(port)) return port;
    for (const next of systemById[port].connectedSystems) {
      if (!seen.has(next) && openLane(s, port, next)) { seen.add(next); queue.push(next); }
    }
  }
  return null;
}

function wreckOffer(s, mode, id) {
  const wreck = s.salvageRegistry.sites.find((row) => row.id === id);
  if (!wreck || !chartKnown(s, systemById[wreck.from].region) || !chartKnown(s, systemById[wreck.to].region)) return null;
  const to = !wreck.recovered && s.day <= wreck.expires ? prizePort(s, wreck, mode) : null;
  const blocker = wreck.recovered || s.day > wreck.expires ? 'This hull is gone.' : wreckReserved(s, id) ? 'A company tug already has the bearing.'
    : !to ? 'No open local lane to a suitable berth.' : mode === 'tow' && (!wreck.kind || !(wreck.hull >= 18) || wreck.towFailed) ? 'Only strip work is possible on this hull.'
    : mode === 'tow' && (s.salvageRegistry.prize || prizeReserved(s)) ? 'Settle the current prize first.' : null;
  const big = wreck.kind === 'trade-frigate';
  const mass = mode === 'strip' ? 2 : big ? 4 : ['orthean-picket', 'trade-patrol', 'freighter'].includes(wreck.kind) ? 3 : 2;
  return { key: `${mode}|${id}`, mode, name: wreck.name, wreck: id, mass, pickup: wreck.from, via: wreck.to === wreck.from ? null : wreck.to,
    to, expires: wreck.expires, fee: 0, blocker };
}

function offer(s, key) {
  const [mode, id, cycle] = String(key).split('|');
  if (mode === 'paid') {
    const current = paidOffer(s, id);
    return current?.cycle === Number(cycle) ? current : null;
  }
  return ['tow', 'strip'].includes(mode) ? wreckOffer(s, mode, Number(id)) : null;
}

function risks(s, from, to, mass) {
  return clamp(Math.round((100 - Math.min(s.securityOf(from), s.securityOf(to))) * 0.64 + mass * 4 - 9), 3, 78);
}

function quoteLeg(s, entry, from, to, towingDays) {
  const view = Fleet.fleetView(s, entry);
  const days = view.getVoyageDays(s.laneDays(systemById[from], systemById[to])) + travelDelay(s, from, to) + towingDays;
  const fuel = view.getVoyageFuel(days);
  return { from, to, days, fuel, price: s.fuelPriceAt(from), berth: s.getFleetDockFee(from) };
}

const steps = (from, stops) => stops.map((to, i) => [i ? stops[i - 1] : from, to]);
const cumulative = (items, map) => items.reduce((a, item) => a + map(item), 0);

export function towQuote(s, key, id, cover) {
  const spec = offer(s, key);
  if (!spec || spec.blocker) return { blocker: spec?.blocker ?? 'This tow is no longer available.' };
  if (s.tugBook.jobs.length >= activeLimit) return { blocker: `Coordinate up to ${activeLimit} tug jobs at once.` };
  const tug = Fleet.getFleetShip(s, id);
  const blocked = freeBlocker(s, tug) ?? rigBlocker(s, tug, spec.mass);
  if (blocked) return { blocker: blocked };
  const view = Fleet.fleetView(s, tug);
  const wreck = s.salvageRegistry.sites.find((row) => row.id === spec.wreck);
  if (spec.mode === 'strip' && view.getCargoCapacity() < wreck.parts + wreck.metal) return { blocker: 'The tug’s hold is too small for the recovered machinery.' };
  const escort = cover && !['none', 'hire'].includes(cover) ? Fleet.getFleetShip(s, cover) : null;
  if (cover && !['none', 'hire'].includes(cover) && (!escort || escort.id === id)) return { blocker: 'Choose a separate company escort.' };
  if (escort) {
    const why = freeBlocker(s, escort) ?? escortReadiness(s, escort);
    if (why) return { blocker: why };
    if (escort.ship.location !== tug.ship.location) return { blocker: 'Dock the escort alongside the tug before dispatch.' };
  }
  const outbound = route(s, tug.ship.location, spec.pickup);
  const loadedStart = spec.via ?? spec.pickup;
  const home = route(s, loadedStart, spec.to);
  if (!outbound || !home || spec.via && !openLane(s, spec.pickup, spec.via)) return { blocker: 'No charted local route for this assignment. Reposition the tug first.' };
  const inbound = steps(spec.pickup, [...(spec.via ? [spec.via] : []), ...home]);
  const empty = steps(tug.ship.location, outbound);
  const units = escort ? [tug, escort] : [tug];
  const shared = ([from, to], loaded) => {
    const legs = units.map((unit) => quoteLeg(s, unit, from, to, loaded && spec.mode !== 'strip' && unit === tug ? 1 : 0));
    const days = Math.max(...legs.map((leg) => leg.days));
    for (let i = 0; i < units.length; i++) legs[i].fuel = Fleet.fleetView(s, units[i]).getVoyageFuel(days);
    return { days, legs };
  };
  const out = empty.map((step) => shared(step, false));
  const back = inbound.map((step) => shared(step, true));
  const legs = [...out, ...back];
  if (legs.some((leg) => leg.legs.some(({ fuel }, i) => fuel > Fleet.fleetView(s, units[i]).getFuelCapacity())))
    return { blocker: 'A ship’s tank is too small for a leg at tow speed.' };
  const daysOut = cumulative(out, (leg) => leg.days);
  if (s.day + daysOut + 1 > spec.expires) return { blocker: 'The tug cannot reach the casualty before the pickup window closes.' };
  const days = daysOut + cumulative(back, (leg) => leg.days) + 2;
  const risk = back.length ? Math.max(...inbound.map(([from, to]) => risks(s, from, to, spec.mass))) : risks(s, spec.pickup, spec.pickup, spec.mass);
  const hireFee = cover === 'hire' ? Math.round(850 + cumulative(back, (leg) => leg.days) * 225 + risk * 16) : 0;
  const fuel = cumulative(legs, ({ legs: parts }) => cumulative(parts, (leg) => leg.fuel * leg.price));
  const fees = cumulative(legs, ({ legs: parts }) => cumulative(parts, (leg) => leg.berth)) + units.length * s.getFleetDockFee(spec.pickup) * 2 + hireFee;
  const wages = days * cumulative(units, (unit) => Fleet.crewPay(s, unit));
  if (s.company.cash < hireFee) return { blocker: `Contracted cover requires ${money(hireFee)} up front.` };
  const protection = cover === 'hire' ? 'hire' : escort ? 'company' : 'none';
  const strength = escortStrength(s, escort, protection);
  return { ...spec, tug: id, escort: escort?.id ?? null, protection, holdOdds: holdOdds(s, tug, strength, risk),
    days, daysOut, rate: spec.fee, risk: interceptionOdds(risk, strength), hireFee, estimate: { fuel, fees, wages, net: spec.fee - fuel - fees - wages },
    yard: short(spec.to), tugName: tug.ship.name, escortName: escort?.ship.name ?? null };
}

export function dispatchTug(s, key, id, cover, { desk = false } = {}) {
  const quote = towQuote(s, key, id, cover);
  if (quote.blocker) return s.say(quote.blocker, false);
  const budget = desk ? spendBlocker(s, quote.hireFee) : null;
  if (budget) return s.say(budget, false);
  const { mode, name, source, tug, escort, protection, fee, pickup, via, to, wreck, expires, mass } = quote;
  const entries = [tug, escort].filter(Boolean).map((unit) => Fleet.getFleetShip(s, unit));
  const openingFuel = entries.map((unit) => ({ id: unit.id, units: unit.ship.fuel, price: s.fuelPriceAt(unit.ship.location) }));
  const job = { id: s.tugBook.next++, mode, name, tug, escort, protection, pickup, via, to, mass, fee, wreck: wreck ?? null, source: source ?? null,
    coverName: quote.escortName ?? (protection === 'hire' ? 'Hired cover' : 'Unescorted'),
    expires, started: s.day, deadline: Math.max(expires + 3, s.day + quote.days + 6), eta: s.day + quote.days, ready: s.day + 1,
    phase: 'pickup', atBearing: !via, costs: zeroCosts(), openingFuel, attacks: 0, repelled: 0, deterred: 0, damage: 0, ammo: 0, disabled: null,
    failure: null, paused: null, ...(desk ? { desk: true } : {}) };
  if (source) {
    const desk = s.tugBook.desks[source];
    desk.cash -= fee;
    desk.acceptedCycle = quote.cycle;
  }
  s.tugBook.jobs.push(job);
  for (const entry of entries) {
    Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
    entry.jobOffers = [];
  }
  if (quote.hireFee) Fleet.spend(s, entries[0], quote.hireFee, 'fees');
  if (desk) bookDeskCash(s, quote.hireFee);
  Fleet.report(s, entries[0], `${towVoices[mode]} assigned. Delivery to ${short(to)} expected by day ${job.eta}.`);
  return s.say(`${quote.tugName} assigned to ${name}. Delivery ETA day ${job.eta}.`);
}

export function recordTugCost(s, entry, key, amount) {
  const job = tugAssignment(s, entry.id);
  if (!job) return;
  const field = key === 'tradeBuy' ? 'stores' : Object.hasOwn(job.costs, key) ? key : 'fees';
  job.costs[field] += amount;
}

function closeTow(s, job, entries) {
  const tug = entries[0];
  const site = s.salvageRegistry.sites.find((row) => row.id === job.wreck);
  if (!job.failure && job.mode === 'tow') {
    if (!site || s.salvageRegistry.prize) job.failure = 'There is no free berth for the recovered prize.';
    else s.salvageRegistry.prize = prizeFromWreck(s, site, job.to);
  }
  if (!job.failure && job.mode === 'strip') {
    if (!site) job.failure = 'The salvage manifest was lost.';
    else {
      const bin = s.tugBook.bins[job.to] ??= { parts: 0, metals: 0 };
      bin.parts += site.parts;
      bin.metals += site.metal;
    }
  }
  // Expired pickups and cancellations are not recovery attempts.
  if (!job.failure || job.phase === 'loaded') {
    for (const unit of entries) {
      if (unit) serviceExperience(s, s.fleetView(unit), unit === tug ? 'tug' : 'cover', job.failure ? 'FAILURE' : 'SUCCESS');
    }
  }
  const paid = job.failure ? 0 : job.fee;
  if (paid) Fleet.earn(s, tug, paid);
  else if (job.source) s.tugBook.desks[job.source].cash += job.fee;
  const closingFuel = cumulative(job.openingFuel, ({ id, price }) => (entries.find((unit) => unit?.id === id)?.ship.fuel ?? 0) * price);
  const fuelUsed = Math.max(0, job.costs.fuel + cumulative(job.openingFuel, (unit) => unit.units * unit.price) - closingFuel);
  const costs = Object.values(job.costs).reduce((sum, amount) => sum + amount, 0) - job.costs.fuel + fuelUsed;
  const net = paid - costs - job.damage - job.ammo;
  if (!job.failure && job.mode === 'tow') {
    s.salvageRegistry.prize.recovery = { scout: site.survey?.scout ?? '', survey: site.survey?.cost ?? 0, tow: -net, ...(job.desk ? { desk: true } : {}) };
  }
  if (!job.failure) creditWork(s, 'salvage');
  const found = !job.failure && job.mode === 'strip' ? recoverEquipment(s, site, 'machinery', job.to) : '';
  const result = job.failure ?? (job.mode === 'paid' ? `Tow delivered. Sponsor paid ${money(paid)}.`
    : job.mode === 'tow' ? `Hull secured at ${short(job.to)} pending title.` : `Recovered ${site.parts} parts and ${site.metal} metals stored at ${short(job.to)}.` + found);
  if (tug) Fleet.report(s, tug, `${result} Net after operating costs and damage allowance ${money(net)}.`);
  s.tugBook.receipts.unshift({ ...job, tugName: tug?.ship.name ?? 'Unavailable tug', ended: s.day, paid, fuelUsed, closingFuel, net, result });
  s.tugBook.receipts.length = Math.min(receiptLimit, s.tugBook.receipts.length);
  s.tugBook.jobs = s.tugBook.jobs.filter((row) => row !== job);
}

function pickUp(s, job, tug) {
  if (job.mode !== 'paid') {
    const site = s.salvageRegistry.sites.find((row) => row.id === job.wreck);
    if (!site || site.recovered) { job.failure = 'The recovery crew found the bearing empty.'; return; }
    site.recovered = { day: s.day, saved: true, kind: job.mode === 'tow' ? 'tow' : 'machinery' };
    if (site.people) s.log(`${site.name}’s survivors took to the lifeboats before the tug began work.`);
    site.people = 0;
    if (site.registered) { addHeat(s, 13, 'recovering a registered hull'); recordRaid(s, job.to, tug.id, 2); }
  }
  job.phase = 'loaded';
  job.ready = s.day + 1;
  Fleet.report(s, tug, `Secured ${job.name} near ${short(job.pickup)}. Ready to leave at tow speed tomorrow.`, false);
}

export function advanceTugs(s) {
  for (const job of [...s.tugBook.jobs]) {
    const tug = Fleet.getFleetShip(s, job.tug);
    const entries = job.escort ? [tug, Fleet.getFleetShip(s, job.escort)] : [tug];
    if (entries.some((unit) => !unit)) job.failure ??= 'A ship left the recovery team.';
    if (job.phase === 'pickup' && s.day > job.expires) job.failure ??= 'The casualty’s pickup window closed.';
    if (s.day > job.deadline) job.failure ??= 'The recovery deadline passed.';
    if (entries.some((unit) => unit?.ship.salvageDisabled)) job.failure ??= 'A recovery ship was disabled.';
    if (entries.some((unit) => unit?.ship.travelPlan && !unit.ship.salvageDisabled)) continue;
    if (job.failure) { closeTow(s, job, entries); continue; }
    if (s.day < job.ready) continue;
    const from = tug.ship.location;
    if (entries.some(({ ship }) => ship.location !== from)) { job.failure = 'The recovery ships became separated.'; closeTow(s, job, entries); continue; }
    if (job.phase === 'pickup' && from === job.pickup) { pickUp(s, job, tug); continue; }
    if (from === job.via && job.phase === 'loaded') job.atBearing = true;
    const target = job.phase === 'pickup' ? job.pickup : job.atBearing ? job.to : job.via;
    if (from === target) { closeTow(s, job, entries); continue; }
    const next = route(s, from, target)?.[0];
    const work = rigBlocker(s, tug, job.mass) ?? (entries[1] ? escortReadiness(s, entries[1]) : null);
    if (work || !next) { job.paused = work ?? 'The local route is closed.'; continue; }
    const loaded = job.phase === 'loaded';
    const days = Math.max(...entries.map((unit) => quoteLeg(s, unit, from, next, loaded && unit === tug && job.mode !== 'strip' ? 1 : 0).days));
    const plans = entries.map((unit) => Fleet.planFleetLeg(s, unit, next, s.laneDays(systemById[from], systemById[next]), days, { reserveDays: 1 }));
    const blocked = plans.find((plan) => plan.blocker);
    const cash = cumulative(plans, (plan) => plan.cost ?? 0);
    const budget = job.desk ? spendBlocker(s, cash) : null;
    if (blocked || budget || cash > Math.max(0, s.company.cash)) { job.paused = blocked?.blocker ?? budget ?? 'The company cannot fund both departures.'; continue; }
    job.paused = null;
    entries.forEach((unit, i) => Fleet.launchFleetLeg(s, unit, plans[i]));
    if (job.desk) bookDeskCash(s, cash);
    if (loaded) fightTow(s, job, entries, from, next, risks(s, from, next, job.mass));
  }
}

export function tugAction(s, action, arg) {
  const job = s.tugBook.jobs.find((row) => row.id === Number(arg));
  if (action === 'recall' && job) {
    job.failure ??= 'Recovery recalled on your orders.';
    return s.say('Recovery recalled. Ships will finish their current legs before this job settles.');
  }
  if (action === 'collect' && !s.ship.travelPlan && arg === s.ship.location && Object.hasOwn(s.tugBook.bins, arg)) {
    const bin = s.tugBook.bins[arg];
    const parts = recoverCargo(s, 'parts', Math.min(bin.parts, holdFree(s)));
    const metals = recoverCargo(s, 'metals', Math.min(bin.metals, holdFree(s)));
    bin.parts -= parts;
    bin.metals -= metals;
    if (!bin.parts && !bin.metals) delete s.tugBook.bins[arg];
    return parts || metals ? s.say(`Loaded ${parts} parts and ${metals} metals from the salvage berth.`) : s.say('Free some cargo space first.', false);
  }
  return s.say('Choose a current recovery or collect at its berth.', false);
}

export function tugView(s, region) {
  const inRegion = (port) => !region || region === systemById[port]?.region;
  const paid = Object.keys(yards).map((key) => paidOffer(s, key)).filter((row) => row && inRegion(row.to));
  const wrecks = s.salvageRegistry.sites.filter((row) => inRegion(row.from) || inRegion(row.to))
    .flatMap((row) => ['tow', 'strip'].map((mode) => wreckOffer(s, mode, row.id))).filter((row) => row && !row.blocker);
  const tugs = s.fleet.filter(({ ship }) => towCapacity(ship.design)).map((unit) => ({ id: unit.id, name: unit.ship.name,
    port: short(unit.ship.location), rating: towCapacity(unit.ship.design), blocker: freeBlocker(s, unit) ?? rigBlocker(s, unit, 1) }));
  const escorts = s.fleet.filter((unit) => !freeBlocker(s, unit) && !escortReadiness(s, unit))
    .map((unit) => ({ id: unit.id, name: unit.ship.name, port: short(unit.ship.location) }));
  const bins = Object.entries(s.tugBook.bins).map(([port, bin]) => ({ port, ...bin, here: !s.ship.travelPlan && port === s.ship.location }));
  return { paid, wrecks, tugs, escorts, bins, jobs: s.tugBook.jobs.map((job) => ({ ...job,
    tugName: Fleet.getFleetShip(s, job.tug)?.ship.name ?? 'Unavailable tug', home: short(job.to) })), receipts: s.tugBook.receipts };
}

function loadJob(raw, day) {
  if (!raw || !count(raw.id) || !Object.hasOwn(towVoices, raw.mode) || !/^FS-\d+$/.test(raw.tug)
    || !known(raw.pickup) || !known(raw.to) || raw.via && !known(raw.via) || !count(raw.started, day)
    || raw.started > day || typeof raw.name !== 'string') return null;
  const source = Object.hasOwn(yards, raw.source) && raw.mode === 'paid' ? raw.source : null;
  const escort = /^FS-\d+$/.test(raw.escort) && raw.escort !== raw.tug ? raw.escort : null;
  const openingFuel = (Array.isArray(raw.openingFuel) ? raw.openingFuel : []).filter(({ id }) => id === raw.tug || id === escort)
    .slice(0, 2).map(({ id, units, price }) => ({ id, units: count(units), price: count(price) }));
  return { id: raw.id, mode: raw.mode, name: raw.name.slice(0, 80), source, tug: raw.tug, escort, pickup: raw.pickup, via: raw.via || null,
    to: raw.to, protection: escort ? 'company' : raw.protection === 'hire' ? 'hire' : 'none', mass: clamp(count(raw.mass), 1, 4),
    fee: source ? count(raw.fee, 40000) : 0, wreck: raw.mode === 'paid' ? null : count(raw.wreck), started: raw.started,
    coverName: String(raw.coverName ?? (escort ? 'Company escort' : raw.protection === 'hire' ? 'Hired cover' : 'Unescorted')).slice(0, 80),
    expires: count(raw.expires), deadline: count(raw.deadline), ready: count(raw.ready), eta: count(raw.eta),
    phase: raw.phase === 'loaded' ? 'loaded' : 'pickup', atBearing: raw.atBearing === true, openingFuel,
    costs: Object.fromEntries(costFields.map((field) => [field, count(raw.costs?.[field])])),
    attacks: count(raw.attacks), repelled: count(raw.repelled), deterred: count(raw.deterred), damage: count(raw.damage), ammo: count(raw.ammo),
    ...(raw.carrierScreen === true ? { carrierScreen: true } : {}),
    disabled: /^FS-\d+$/.test(raw.disabled) ? raw.disabled : null,
    ...(typeof raw.destroyed === 'string' && /^FS-\d+$/.test(raw.destroyed) ? { destroyed: raw.destroyed } : {}),
    ...(raw.desk ? { desk: true } : {}),
    failure: typeof raw.failure === 'string' ? raw.failure.slice(0, 200) : null,
    paused: typeof raw.paused === 'string' ? raw.paused.slice(0, 150) : null };
}

export function loadTugs(raw, day) {
  const book = newTugBook();
  for (const [key, desk] of Object.entries(yards)) {
    const saved = raw?.desks?.[key];
    if (saved && Number.isSafeInteger(saved.cash)) book.desks[key] = { cash: count(saved.cash, desk.fund),
      acceptedCycle: clamp(Number.isSafeInteger(saved.acceptedCycle) ? saved.acceptedCycle : -1, -1, Math.floor((day - 1) / windowDays)) };
  }
  const used = new Set();
  for (const row of (Array.isArray(raw?.jobs) ? raw.jobs : []).slice(0, activeLimit)) {
    const job = loadJob(row, day);
    if (!job || used.has(job.id) || used.has(job.tug) || used.has(job.escort)) continue;
    book.jobs.push(job);
    used.add(job.id);
    used.add(job.tug);
    if (job.escort) used.add(job.escort);
  }
  book.receipts = (Array.isArray(raw?.receipts) ? raw.receipts : []).slice(0, receiptLimit).flatMap((row) => {
    const job = loadJob(row, day);
    return job && count(row.ended, day) && row.ended <= day && typeof row.result === 'string'
      ? [{ ...job, ended: row.ended, paid: count(row.paid), fuelUsed: count(row.fuelUsed), net: Number.isSafeInteger(row.net) ? row.net : 0,
        tugName: String(row.tugName ?? 'Tug').slice(0, 80), result: row.result.slice(0, 220) }] : [];
  });
  for (const [key, row] of Object.entries(raw?.bins ?? {})) {
    if (known(key) && (count(row?.parts) || count(row?.metals))) book.bins[key] = { parts: count(row.parts), metals: count(row.metals) };
  }
  book.next = Math.max(1, count(raw?.next), ...[...book.jobs, ...book.receipts].map((job) => job.id + 1));
  return book;
}
