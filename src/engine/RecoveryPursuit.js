import { formatTallies } from '../currency.js';
import { RECOVERY_PORTS, RECOVERY_TERMS } from '../data/debtRecovery.js';
import { laneDays, systemById } from '../data/systems.js';
import { impoundBlocker, inDefault } from './DebtRecovery.js';
import { laneOpen, openNeighbours, standingOf, travelDelay } from './Reach.js';
import { tradeInValue } from './ShipBuilder.js';

const BUDGET = 36000;
const RETAINER = 2400;
const REWARD = 7200;
const SIGHTING_DAYS = 6;
const SEARCH_DAYS = 12;
const MOBILIZE_DAYS = 2;
const COOLDOWN_DAYS = 6;
const REPORT_LIMIT = 6;
const validInt = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const validPort = (port) => Object.hasOwn(systemById, port);
const short = (port) => systemById[port].short;
const atBerth = (s, port) => !s.ship.travelPlan && s.ship.location === port;

export const newPursuit = () => ({ caseId: 0, checked: 0, sighting: null, spent: 0, nextHire: 0, hunt: null, reports: [] });

function readSighting(s, item) {
  if (!item || !Object.hasOwn(RECOVERY_PORTS, item.port) || item.registry !== s.ship.registry
    || !validInt(item.day, s.debtRecovery.opened, s.day) || !validInt(item.value, 1, 100000000)) return null;
  const { day, port, registry, value } = item;
  return { day, port, registry, value };
}

export function loadPursuit(s, raw) {
  const book = newPursuit();
  if (!raw) return book;
  if (validInt(raw.spent, 0, BUDGET)) book.spent = raw.spent;
  if (validInt(raw.nextHire, 0, s.day + COOLDOWN_DAYS)) book.nextHire = raw.nextHire;
  if (Array.isArray(raw.reports)) book.reports = raw.reports.filter((report) =>
    typeof report === 'string').slice(0, REPORT_LIMIT).map((report) => report.slice(0, 240));
  if (!inDefault(s) || raw.caseId !== s.debtRecovery.cases) return book;
  book.caseId = raw.caseId;
  book.sighting = readSighting(s, raw.sighting);
  if (validInt(raw.checked, 0, s.day)) book.checked = raw.checked;
  const h = raw.hunt;
  const lead = readSighting(s, h?.lead);
  if (!lead || !validPort(h.port) || systemById[h.port].region !== systemById[lead.port].region
    || !validInt(h.hired, s.debtRecovery.opened, s.day) || h.expires !== h.hired + SEARCH_DAYS
    || h.expires < s.day || book.spent < RETAINER || book.spent + REWARD > BUDGET) return book;
  const leg = h.leg;
  book.hunt = {
    lead, port: h.port, hired: h.hired, expires: h.expires,
    ready: validInt(h.ready, h.hired, h.expires + MOBILIZE_DAYS) ? h.ready : s.day + 1,
    leg: leg && systemById[h.port].connectedSystems.includes(leg.to)
      && systemById[leg.to].region === systemById[h.port].region && validInt(leg.eta, s.day, s.day + 20)
      ? { to: leg.to, eta: leg.eta } : null,
    visited: Array.isArray(h.visited) ? [...new Set(h.visited.filter(validPort))].slice(0, 32) : [],
    clamped: h.clamped === true && !leg && atBerth(s, h.port),
  };
  return book;
}

function report(s, message) {
  s.recoveryPursuit.reports.unshift(`Day ${s.day}: ${message}`);
  s.recoveryPursuit.reports.length = Math.min(s.recoveryPursuit.reports.length, REPORT_LIMIT);
  s.log(message);
}

function finish(s, message, collected = false) {
  const book = s.recoveryPursuit;
  if (!book.hunt) return;
  if (collected) book.spent += REWARD;
  book.checked = Math.max(book.checked, book.hunt.lead.day);
  book.nextHire = s.day + COOLDOWN_DAYS;
  book.hunt = null;
  report(s, message);
}

export function syncCase(s) {
  const book = s.recoveryPursuit;
  const caseId = inDefault(s) ? s.debtRecovery.cases : 0;
  if (caseId === book.caseId) return false;
  finish(s, 'The lender withdrew its cutter and released the reserved reward.');
  Object.assign(book, { caseId, checked: 0, sighting: null });
  return Boolean(caseId);
}

export function withdrawRegistry(s) {
  finish(s, 'The lender recalled its cutter. The named hull is no longer in service.');
  s.recoveryPursuit.sighting = null;
}

export function recordSighting(s) {
  if (s.comeback?.lease || s.comeback?.ashore) return;
  syncCase(s);
  const port = s.ship.location;
  if (!inDefault(s) || !atBerth(s, port) || !Object.hasOwn(RECOVERY_PORTS, port)) return;
  const value = tradeInValue(s.ship, s.day);
  if (value <= 0) return;
  s.recoveryPursuit.sighting = { day: s.day, port, registry: s.ship.registry, value };
}

function orderSearch(s, hunt) {
  const region = systemById[hunt.lead.port].region;
  const exits = openNeighbours(s, hunt.lead.port)
    .filter((port) => systemById[port].region === region)
    .sort((a, b) => Number(Object.hasOwn(RECOVERY_PORTS, a)) - Number(Object.hasOwn(RECOVERY_PORTS, b)));
  const ports = [hunt.lead.port, ...exits].filter((port) => !hunt.visited.includes(port));
  // The warrant names the lead's exits. Intervening hops obey live lane closures.
  const routes = new Map([[hunt.port, []]]);
  for (const [from, path] of routes) {
    for (const port of openNeighbours(s, from)) {
      if (!routes.has(port) && systemById[port].region === region) routes.set(port, [...path, port]);
    }
  }
  const next = ports.map((port) => routes.get(port)).find((path) => path?.length)?.[0];
  if (!next) return;
  const days = laneDays(systemById[hunt.port], systemById[next]) + travelDelay(s, hunt.port, next);
  hunt.leg = { to: next, eta: s.day + days };
  report(s, `The recovery cutter left ${short(hunt.port)} for ${short(next)}. Reported ETA day ${hunt.leg.eta}.`);
}

function advanceHunt(s, hunt, sighting) {
  if (s.isOver) return finish(s, 'The lender closed the cutter’s warrant when the company ceased operating.');
  if (hunt.lead.registry !== s.ship.registry) {
    return finish(s, 'The warrant was recalled when the named registry left flagship service.');
  }
  if (hunt.expires < s.day) {
    return finish(s, 'The hired cutter came up empty. The lender let the warrant expire and released the reserved reward.');
  }
  if (s.day < hunt.hired + MOBILIZE_DAYS) return;
  if (hunt.leg) {
    if (s.day < hunt.leg.eta) return;
    hunt.port = hunt.leg.to;
    hunt.leg = null;
    hunt.ready = s.day + 2;
    hunt.visited.push(hunt.port);
    report(s, `The cutter reached ${short(hunt.port)} and began a berth check.`);
  }
  if (sighting?.day > hunt.lead.day && systemById[sighting.port].region === systemById[hunt.port].region) {
    hunt.lead = sighting;
    hunt.visited = [hunt.port];
    report(s, `The cutter received a newer registry report from ${short(sighting.port)}.`);
  }
  if (atBerth(s, hunt.port)) {
    if (s.debtRecovery.holds.flagship?.port === hunt.port) {
      finish(s, `The recovery cutter confirmed custody at ${short(hunt.port)} and collected its reward.`, true);
    }
    return;
  }
  hunt.clamped = false;
  if (s.day >= hunt.ready) orderSearch(s, hunt);
}

export function pursuitDay(s) {
  if (syncCase(s)) recordSighting(s);
  const book = s.recoveryPursuit;
  const { sighting, hunt } = book;
  if (hunt) return advanceHunt(s, hunt, sighting);
  if (!inDefault(s) || s.isOver || !sighting || sighting.registry !== s.ship.registry || sighting.day <= book.checked
    || s.day < Math.max(book.nextHire, s.debtRecovery.opened + RECOVERY_TERMS.noticeDays)
    || s.day > sighting.day + SIGHTING_DAYS || book.spent + RETAINER + REWARD > BUDGET) return;
  // A yard bid is the recovery ceiling. Discount it for the chance the search fails.
  const collectible = Math.min(s.loan.balance, sighting.value * RECOVERY_TERMS.surrenderShare);
  if (collectible * 0.40 <= RETAINER + REWARD) return;
  if (atBerth(s, sighting.port) && impoundBlocker(s, 'flagship', s.ship)) return;
  book.spent += RETAINER;
  book.hunt = {
    lead: sighting, port: sighting.port, hired: s.day, expires: s.day + SEARCH_DAYS,
    ready: s.day + MOBILIZE_DAYS, leg: null, visited: [sighting.port], clamped: false,
  };
  report(s, `${s.loan.lender} hired a recovery cutter on registry ${sighting.registry}. Its search starts at ${short(sighting.port)}.`);
}

function meeting(s) {
  const hunt = s.recoveryPursuit.hunt;
  return inDefault(s) && hunt && hunt.lead.registry === s.ship.registry && hunt.expires >= s.day
    && s.day >= hunt.hired + MOBILIZE_DAYS && !hunt.leg && atBerth(s, hunt.port) ? hunt : null;
}

export const pursuitBlocker = (s) => meeting(s)
  ? 'The recovery cutter is challenging your departure. Open Lender pursuit on the Bridge.' : null;

function paymentAt(s, port) {
  const discount = Math.min(0.30, Math.max(0, standingOf(s, port) + s.reputation - 30) / 250);
  return Math.min(Math.ceil(s.loan.balance), Math.ceil(s.loan.weeklyPayment * (0.9 - discount)));
}

function breakChance(s) {
  const pilot = s.getBestCrew('navigation')?.effectiveSkill('navigation') ?? 30;
  return Math.round(Math.max(15, Math.min(85, pilot + ((s.ship.compartments.engines ?? 55) - 100) / 2 - 5)));
}

export function pursuitView(s) {
  const book = s.recoveryPursuit;
  const active = inDefault(s) && book.hunt?.lead.registry === s.ship.registry ? book.hunt : null;
  const sighting = inDefault(s) && book.sighting?.registry === s.ship.registry ? book.sighting : null;
  const contact = meeting(s);
  return {
    sighting, hunt: active && { port: active.port, leg: active.leg, expires: active.expires, registry: active.lead.registry,
      mobilizes: s.day < active.hired + MOBILIZE_DAYS ? active.hired + MOBILIZE_DAYS : null },
    offer: contact && { payment: paymentAt(s, contact.port), chance: breakChance(s), clamped: contact.clamped },
    reports: book.reports,
  };
}

export function pursuitAction(s, action) {
  const hunt = meeting(s);
  if (!hunt) return s.say('The recovery cutter is out of hail range.', false);
  if (action === 'negotiate') {
    const payment = paymentAt(s, hunt.port);
    if (s.company.cash < payment) return s.say(`The lender wants ${formatTallies(payment)} toward principal before recalling the cutter.`, false);
    const result = s.payLoanExtra(payment);
    if (!result.ok) return result;
    finish(s, `The lender accepted ${formatTallies(payment)} toward principal and recalled its cutter.`);
    return s.say(inDefault(s) ? 'Stand-down negotiated. The loan remains in default and bonded port rules still apply.' : 'Stand-down negotiated. The loan is paid off.');
  }
  if (action !== 'evade') return s.say('Choose a response to the recovery cutter.', false);
  if (hunt.clamped) return s.say('The cutter has blocked your berth. Negotiate, settle the loan, or wait out the warrant.', false);
  if (impoundBlocker(s, 'flagship', s.ship)) return s.say('Clear the port impound before breaking contact.', false);
  if (s.rng.int(1, 100) <= breakChance(s)) {
    finish(s, `The crew broke the cutter’s lock at ${short(hunt.port)}. The lender released the reserved reward.`);
    return s.say('Cutter lock broken. You can plot a departure from the Bridge.');
  }
  hunt.clamped = true;
  const damage = s.ship.applyDamage(5);
  report(s, `The cutter blocked the maneuver at ${short(hunt.port)}. Hull lost ${damage} points.`);
  return s.say('Breakaway failed. Negotiate, settle the loan, or wait out the warrant.', false);
}

export function pursuitProblems(s) {
  const { spent, hunt } = s.recoveryPursuit;
  return !validInt(spent, 0, BUDGET - (hunt ? REWARD : 0))
    || (hunt?.leg && !systemById[hunt.port].connectedSystems.includes(hunt.leg.to))
    ? ['Recovery pursuit has an invalid budget or lane'] : [];
}
