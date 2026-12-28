import { PROJECTS, SITES, CUSTOM_SLOTS, VARIANTS, drawing } from '../data/blueprints.js';
import { HULL_LAYOUTS } from '../data/hullTiers.js';
import { COMPANY_SITE } from '../data/companyDevelopment.js';
import { systemById } from '../data/systems.js';
import { operatorHullLimit } from '../data/fleetCommand.js';
import { buildShip, designOptions, designStats, normalizeDesign, sanitizeShipName } from './ShipBuilder.js';
import { designFitBlocker, clearanceBlocker, hullClearance } from './Shipyard.js';
import { addToFleet } from './Fleet.js';
import { shipRoute } from './FrontierOutpost.js';
import { record } from './FrontierAccounts.js';
import { quote } from './Trade.js';
import { marketCashflow, marketRoute } from './Demand.js';
import { formatTallies } from '../currency.js';

const kiln = COMPANY_SITE.port;
const known = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
const bounded = (v, upper) => Number.isSafeInteger(v) && v >= 0 && v <= upper;
const slots = ['hull', ...CUSTOM_SLOTS];
export const newOffice = () => ({ tech: [], drawings: [], yards: {} });
const fresh = type => ({ type, built: type === 'private', work: null, launched: 0 });

function locations(s) {
  const ports = Object.keys(s.outposts.projects).filter(port => s.outposts.projects[port].station?.opened);
  if (s.development.stage === COMPANY_SITE.work.length) ports.unshift(kiln);
  return ports;
}

function permitted(office, plan) {
  if (!plan || !office.tech.includes('loft')) return false;
  if (plan.kind === 'hull') return HULL_LAYOUTS[plan.frame].tier <= 3 || office.tech.includes('capital');
  return office.tech.includes(VARIANTS[plan.kind].tech) && (plan.rating < 3 || office.tech.includes('test'));
}

function find(office, name) {
  return office.drawings.find(p => p.name === name);
}

function designFrom(office, input) {
  const hull = find(office, input?.hull);
  if (hull?.kind !== 'hull') return null;
  const d = normalizeDesign({ ...input.base, frame: hull.frame });
  d.pattern = { hull };
  for (const slot of CUSTOM_SLOTS) {
    if (!input[slot]) continue;
    const p = find(office, input[slot]);
    if (VARIANTS[p?.kind]?.slot !== slot) return null;
    d.pattern[slot] = p;
    d[slot] = 'standard';
  }
  return normalizeDesign(d);
}

function existsInLibrary(office, design) {
  if (!design.pattern) return false;
  return slots.every(slot => {
    const p = design.pattern[slot];
    return !p || JSON.stringify(find(office, p.name)) === JSON.stringify(p);
  });
}

function operating(s, port, type) {
  if (port === kiln) return s.ownShipyardOnline(port) ? null : 'Restore the Kiln yard staff and clear arrears.';
  const p = s.outposts.projects[port];
  if (!p.online || p.station.integrity < 55) return 'Restore orbital supplies, upkeep and station integrity to 55%.';
  if (p.station.staff < 36) return 'At least 36 orbital workers are needed.';
  if (type === 'surface') {
    const c = p.colony;
    if (!c?.opened || c.population < 20) return 'Settle at least 20 residents for surface construction.';
    if (c.health < 65 || c.habitat < 70 || c.approval < 40 || c.shortages.length)
      return 'Restore surface supplies, 65% health, 70% habitat and 40% approval.';
  }
  return null;
}

function hullJob(site, design, name) {
  const stats = designStats(design), tier = stats.fit.tier;
  return { kind: 'ship', design, name, label: name + ' · ' + design.pattern.hull.name + ' class',
    cash: Math.round(stats.price * (site.type === 'surface' ? .76 : .84)),
    days: stats.buildDays + (site.type === 'surface' ? 8 : 0) + (site.type === 'private' ? 0 : 5),
    metals: (site.type === 'surface' ? 4 : 8) + 2*tier, parts: 3 + tier };
}

function projectSpec(office, site, input) {
  if (!site.built) {
    if (input.kind !== 'construct' || !known(SITES, site.type)) return null;
    return { kind: 'construct', ...SITES[site.type] };
  }
  if (input.kind === 'study' && known(PROJECTS, input.key)) {
    const spec = PROJECTS[input.key];
    if (office.tech.includes(input.key) || (spec.needs && !office.tech.includes(spec.needs))) return null;
    return { kind: 'study', key: input.key, ...spec };
  }
  if (input.kind !== 'ship') return null;
  const d = designFrom(office, input);
  if (!d || designFitBlocker(d)) return null;
  return hullJob(site, d, sanitizeShipName(input.name, d.pattern.hull.name));
}

function pending(office, key) {
  return Object.values(office.yards).some(y => y.work?.kind === 'study' && y.work.key === key);
}

function price(s, port, site, spec) {
  const p = s.outposts.projects[port];
  const stock = site.type === 'surface' ? p?.colony?.stock : p?.stores;
  let total = spec.cash;
  let blocker = operating(s, port, site.type);
  const lines = ['metals','parts'].map(good => {
    const units = spec[good];
    const have = port === kiln ? s.market.stations[port][good].stock : stock?.[good] ?? 0;
    const cost = port === kiln ? quote(s, port, good, units, 'buy').total : 0;
    if (have < units) blocker ??= 'Supply ' + (units - have) + ' more ' + good + ' to the yard.';
    total += cost;
    return { good, units, have, cost };
  });
  if (total > s.company.cash) blocker ??= 'The company cannot cover this order.';
  return { spec, total, lines, blocker };
}

function quoteJob(s, port, site, input) {
  const office = s.designOffice;
  if (site.work) return { blocker: 'Finish the current order first.' };
  if (input.kind === 'study' && pending(office,input.key)) return { blocker: 'Already in research at another yard.' };
  if (input.kind === 'ship') {
    const d = designFrom(office, input);
    if (!d) return { blocker: 'Select a saved class and compatible components.' };
    const stats = designStats(d);
    const parts = designOptions(d);
    const special = parts.find(o => o.yard && o.yard !== port);
    const blocker = designFitBlocker(d) ?? hullClearance(s, d)
      ?? parts.map(o => clearanceBlocker(s,o)).find(Boolean)
      ?? (special ? special.name + ' is exclusive to ' + systemById[special.yard].short + '.' : null);
    const result = price(s, port, site, hullJob(site, d, sanitizeShipName(input.name, d.pattern.hull.name)));
    return { ...result, stats, blocker: blocker ?? result.blocker };
  }
  const spec = projectSpec(office, site, input);
  return spec ? price(s, port, site, spec) : { blocker: 'Check the research prerequisites.' };
}

function debit(s, port, site, order) {
  const p = s.outposts.projects[port];
  s.company.cash -= order.total;
  s.trackFinance({ otherExpense: order.total });
  if (port === kiln) s.development.spent += order.total;
  else {
    p.spending += order.total;
    record(p, s.day, 'capital', order.total);
  }
  for (const { good, units, cost } of order.lines) {
    if (port === kiln) {
      s.market.stations[port][good].stock -= units;
      const route = marketRoute(s, port, good);
      if (route) marketCashflow(s, route, port, cost);
    } else (site.type === 'surface' ? p.colony.stock : p.stores)[good] -= units;
  }
}

const delivery = port => port === kiln ? port : shipRoute(port)[0];
function releaseBlocker(s) {
  const limit = operatorHullLimit(s.fleetCommand.chartered);
  return s.fleet.length + 1 >= limit ? 'Your licence covers ' + limit + ' hulls. Free a slot before commissioning.' : null;
}

export function officeAction(s, port, input) {
  if (!locations(s).includes(port) || !input) return s.say('Choose an owned station or colony.', false);
  const office = s.designOffice;
  let site = office.yards[port];
  if (!site && port === kiln) site = fresh('private');
  if (!site && input.kind === 'construct' && known(SITES,input.type)) site = fresh(input.type);
  if (input.kind === 'relief' && port !== kiln) {
    const station = s.outposts.projects[port].station;
    station.reliefWatch = !station.reliefWatch;
    return s.say(station.reliefWatch ? 'Orbital relief watch funded. Added 7 GT per worker to weekly pay.' : 'Returned to regular station staffing.');
  }
  if (input.kind === 'reserve' && port !== kiln) {
    const station = s.outposts.projects[port].station;
    station.yardReserve = !station.yardReserve;
    return s.say(station.yardReserve ? 'Machine shop will leave 24 metals for construction.' : 'Released the machine shop reserve.');
  }
  if (!site) return s.say('Choose a yard to construct first.', false);
  if (input.kind === 'save') {
    if (!site.built) return s.say('Open the yard first.', false);
    const name = sanitizeShipName(input.plan?.name,'');
    const plan = drawing({ ...input.plan, name });
    if (!permitted(office,plan)) return s.say('Check research, name and design limits.', false);
    if (office.drawings.some(p => p.name.toLowerCase() === name.toLowerCase())) return s.say('That drawing name is in use.', false);
    if (office.drawings.length >= 120) return s.say('The company library holds 120 drawings.', false);
    office.drawings.push(plan);
    return s.say(name + ' saved to the company library.');
  }
  if (input.kind === 'launch') {
    const job = site.work;
    if (job?.kind !== 'ship' || job.elapsed !== job.days) return s.say('No ship is ready.', false);
    const block = releaseBlocker(s);
    if (block) return s.say(block, false);
    const location = delivery(port);
    const ship = buildShip({ design: job.design, name: job.name, registry: job.registry, location, day: s.day, value: job.cash });
    ship.hullClass = job.design.pattern.hull.name + ' class';
    site.work = null;
    site.launched++;
    return addToFleet(s, ship, { due: 0 }, false, 'Commissioned at ' + systemById[port].short);
  }
  if (input.kind === 'cancel') {
    const job = site.work;
    if (!job || job.elapsed === job.days) return s.say('Nothing in progress to cancel.', false);
    const refund = cancellation(job);
    s.company.cash += refund;
    s.trackFinance({ income: refund });
    if (port === kiln) s.development.spent -= refund;
    else {
      const p = s.outposts.projects[port];
      p.spending -= refund;
      const row = p.accounts.rows.find(r => r.day === job.started);
      if (row) row.capital = Math.max(0, row.capital - refund);
      p.accounts.totals.capital = Math.max(0,p.accounts.totals.capital - refund);
    }
    if (!site.built) delete office.yards[port];
    else site.work = null;
    return s.say('Order cancelled. Recovered ' + formatTallies(refund) + '. Materials were consumed.');
  }
  if (input.kind === 'construct' && (site.built || site.type !== input.type)) return s.say('This site already has a yard.', false);
  if (input.kind === 'ship' && !site.built) return s.say('Complete the yard first.', false);
  const q = quoteJob(s, port, site, input);
  if (q.blocker) return s.say(q.blocker, false);
  debit(s, port, site, q);
  office.yards[port] = site;
  site.work = { ...q.spec, elapsed: 0, started: s.day, ...(input.kind === 'ship' ? { registry: 'CY-' + s.rng.int(100000,999999) } : {}) };
  return s.say(q.spec.label + ' started at ' + systemById[port].short + ' for ' + formatTallies(q.total) + '.');
}

function cancellation(job) {
  return Math.floor(job.cash * (job.days - job.elapsed) / (2*job.days));
}

export function advanceOffice(s) {
  const office = s.designOffice;
  for (const port in office.yards) {
    const site = office.yards[port], job = site.work;
    if (!job || job.elapsed === job.days || operating(s,port,site.type)) continue;
    if (++job.elapsed !== job.days) continue;
    const place = systemById[port].short;
    if (job.kind === 'ship') {
      s.log(job.name + ' is ready at ' + systemById[delivery(port)].short + '. Commission from Shipyard.');
      continue;
    }
    if (job.kind === 'construct') site.built = true;
    else office.tech.push(job.key);
    s.log(place + ' · ' + job.label + ' completed.');
    site.work = null;
  }
}

export function officeView(s, port, input = {}) {
  const office = s.designOffice;
  const ports = locations(s);
  if (!ports.includes(port)) port = ports[0];
  const sites = ports.map(id => {
    const job = office.yards[id]?.work;
    return { id, name: systemById[id].short, status: job ? job.label + ' · ' + job.elapsed + '/' + job.days : '' };
  });
  if (!port) return { sites };
  const site = office.yards[port] ?? (port === kiln ? fresh('private') : null);
  const base = { sites, port, site, station: s.outposts.projects[port]?.station, reserve: port === kiln ? null : !!s.outposts.projects[port].station.yardReserve, delivery: systemById[delivery(port)].short, tech: office.tech, drawings: office.drawings };
  if (!site) return { ...base, choices: Object.keys(SITES).map(type =>
    ({ type, ...quoteJob(s, port, fresh(type), { kind:'construct', type }) })) };
  const job = site.work;
  const ready = job?.kind === 'ship' && job.elapsed === job.days;
  const options = Object.keys(PROJECTS).filter(key => !office.tech.includes(key)).map(key =>
    ({ key, ...quoteJob(s, port, site, { kind:'study', key }) }));
  const ship = site.built && input.hull ? quoteJob(s,port,{ ...site, work:null },{ ...input, kind:'ship' }) : null;
  return { ...base, options, ready, blocked: ready ? releaseBlocker(s) : operating(s,port,site.type),
    refund: job ? cancellation(job) : 0, ship };
}

export function loadOffice(s, raw) {
  const office = newOffice();
  if (!raw) return office;
  for (const key of Array.isArray(raw.tech) ? raw.tech.slice(0,16) : []) {
    if (!known(PROJECTS,key) || office.tech.includes(key)) continue;
    const need = PROJECTS[key].needs;
    if (!need || office.tech.includes(need)) office.tech.push(key);
  }
  for (const row of Array.isArray(raw.drawings) ? raw.drawings.slice(0,120) : []) {
    const p = drawing(row);
    if (permitted(office,p) && !office.drawings.some(prev => prev.name.toLowerCase() === p.name.toLowerCase())) office.drawings.push(p);
  }
  for (const port of locations(s)) {
    const saved = raw.yards?.[port];
    if (!saved || (port === kiln ? saved.type !== 'private' : !known(SITES,saved.type))) continue;
    if (saved.type === 'surface' && !s.outposts.projects[port]?.colony?.opened) continue;
    const site = fresh(saved.type);
    site.built ||= saved.built === true;
    site.launched = bounded(saved.launched,999999) ? saved.launched : 0;
    const job = saved.work;
    if (job) {
      let spec;
      if (job.kind === 'ship' && site.built && typeof job.registry === 'string' && /^CY-\d{6}$/.test(job.registry)) {
        const d = normalizeDesign(job.design);
        if (existsInLibrary(office,d) && !designFitBlocker(d)) {
          spec = { ...hullJob(site,d,sanitizeShipName(job.name)), registry: job.registry };
        }
      } else if (job.kind !== 'ship' && !pending(office,job.key)) spec = projectSpec(office,site,job);
      if (spec && bounded(job.elapsed, spec.days - Number(spec.kind !== 'ship'))) {
        site.work = { ...spec, elapsed:job.elapsed, started: bounded(job.started,s.day) ? job.started : s.day };
      }
    }
    if (site.built || site.work) office.yards[port] = site;
  }
  return office;
}

export function officeProblems(s) {
  const office = s.designOffice;
  const failures = [];
  for (const [port, site] of Object.entries(office.yards)) {
    const w = site.work;
    if (!locations(s).includes(port) || (!site.built && w?.kind !== 'construct') ||
      (w && (!bounded(w.elapsed,w.days) || w.cash < 0 || (w.kind === 'ship' && !existsInLibrary(office,w.design))))) {
      failures.push('Invalid company yard at ' + port);
    }
  }
  return failures;
}
