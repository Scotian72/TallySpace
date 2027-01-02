import { PROJECTS, SITES, CUSTOM_SLOTS, VARIANTS, drawing } from '../data/blueprints.js';
import { HULL_LAYOUTS } from '../data/hullTiers.js';
import { rackStock, issueMaterials } from './PowerIndustry.js';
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

import { SLIPS } from '../data/yardTrade.js';
import { offers, sellHull, collectSales, salesView, loadSales, tradeProblems } from './YardTrade.js';

const kiln = COMPANY_SITE.port;
const known = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
const bounded = (v, upper) => Number.isSafeInteger(v) && v >= 0 && v <= upper;
const slots = ['hull', ...CUSTOM_SLOTS];
export const newOffice = () => ({ tech: [], drawings: [], yards: {}, sales: {} });
const fresh = type => ({ type, built: type === 'private', work: null, launched: 0, extra:[], sold:0, soldCost:0, collected:0, lost:0 });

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

function lineBlocker(s,port,line,index) {
  const block = operating(s, port, line.type);
  if (block || !index || port === kiln) return block;
  const project = s.outposts.projects[port], rule = SLIPS[index];
  if (project.station.staff < rule.staff) return 'Restore orbital staffing to ' + rule.staff + ' for this line.';
  if (rule.residents && project.colony.population < rule.residents)
    return 'Build housing and settle ' + rule.residents + ' residents to staff the colony works.';
  return null;
}

function expansion(s,port,site) {
  const index = site.extra.length+1;
  if (!site.built || !SLIPS[index] || (port === kiln && index > 1) || site.extra.some(l=>!l.built)) return null;
  const type = index === 2 ? 'surface' : site.type;
  const q = price(s,port,{type},{kind:'expand',...SLIPS[index]});
  q.blocker = lineBlocker(s,port,{type},index) ?? q.blocker;
  return { ...q, index, type };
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
    const allied = rackStock(s,port,good);
    const have = allied + (port === kiln ? s.market.stations[port][good].stock : stock?.[good] ?? 0);
    const cost = port === kiln && units > allied ? quote(s, port, good, units-allied, 'buy').total : 0;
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
  for (const { good, units: required, cost } of order.lines) {
    const units = issueMaterials(s,port,good,required);
    if (!units) continue;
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
  if (input.kind === 'expand') {
    const q = expansion(s,port,site);
    if (!q || q.index !== input.index || q.blocker) return s.say(q?.blocker ?? 'Choose the next available expansion.',false);
    debit(s,port,{type:q.type},q);
    site.extra.push({ type:q.type, built:false, work:{...q.spec,started:s.day,elapsed:0} });
    office.yards[port] = site;
    return s.say(q.spec.label + ' under construction. Existing slipways remain open.');
  }
  const index = input.line ?? 0;
  const line = index === 0 ? site : bounded(index,SLIPS.length-1) && site.extra[index-1];
  if (!line || (index && !['ship','launch','cancel','sell'].includes(input.kind))) return s.say('Choose a valid slipway.',false);
  if (input.kind === 'sell') return sellHull(s,port,line,input);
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
    const job = line.work;
    if (job?.kind !== 'ship' || job.elapsed !== job.days) return s.say('No ship is ready.', false);
    const block = releaseBlocker(s);
    if (block) return s.say(block, false);
    const location = delivery(port);
    const ship = buildShip({ design: job.design, name: job.name, registry: job.registry, location, day: s.day, value: job.cash });
    ship.hullClass = job.design.pattern.hull.name + ' class';
    line.work = null;
    site.launched++;
    return addToFleet(s, ship, { due: 0 }, false, 'Commissioned at ' + systemById[port].short);
  }
  if (input.kind === 'cancel') {
    const job = line.work;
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
    else if (!line.built) site.extra.pop();
    else line.work = null;
    return s.say('Order cancelled. Recovered ' + formatTallies(refund) + '. Materials were consumed.');
  }
  if (input.kind === 'construct' && (site.built || site.type !== input.type)) return s.say('This site already has a yard.', false);
  if (input.kind === 'ship' && !line.built) return s.say('Complete the yard first.', false);
  const q = quoteJob(s, port, line, input);
  q.blocker ??= lineBlocker(s,port,line,index);
  if (q.blocker) return s.say(q.blocker, false);
  debit(s, port, line, q);
  office.yards[port] = site;
  line.work = { ...q.spec, total:q.total, elapsed: 0, started: s.day, ...(input.kind === 'ship' ? { registry: 'CY-' + s.rng.int(100000,999999) } : {}) };
  return s.say(q.spec.label + ' started at ' + systemById[port].short + ' for ' + formatTallies(q.total) + '.');
}

function cancellation(job) {
  return Math.floor(job.cash * (job.days - job.elapsed) / (2*job.days));
}

export function advanceOffice(s) {
  const office = s.designOffice;
  collectSales(s);
  for (const [port,site] of Object.entries(office.yards)) {
    for (const [index,line] of [site,...site.extra].entries()) {
      const job = line.work;
      if (!job || job.elapsed === job.days || lineBlocker(s,port,line,index)) continue;
      if (++job.elapsed !== job.days) continue;
      if (job.kind === 'ship') {
        s.log(job.name + ' is ready at ' + systemById[delivery(port)].short + '. Sell or commission from Shipyard.');
        continue;
      }
      if (job.kind === 'study') office.tech.push(job.key);
      else line.built = true;
      s.log(systemById[port].short + ' · ' + job.label + ' completed.');
      line.work = null;
    }
  }
}

export function lineViews(s,port,site) {
  return [site,...site.extra].map((line,index)=>{
    const job = line.work;
    const ready = job?.kind === 'ship' && job.elapsed === job.days;
    return { index, label:SLIPS[index].label, line, ready,
      blocked:ready ? releaseBlocker(s) : lineBlocker(s,port,line,index) };
  });
}

export function officeView(s, port, input = {}) {
  const office = s.designOffice;
  const ports = locations(s);
  if (!ports.includes(port)) port = ports[0];
  const sites = ports.map(id => {
    const yard = office.yards[id];
    const busy = yard ? [yard,...yard.extra].filter(l=>l.work) : [];
    const ready = busy.filter(l=>l.work.elapsed === l.work.days);
    const status = ready.length ? ready.length+' ready' : busy.length ? busy.length+' working' : '';
    return { id, name: systemById[id].short, status };
  });
  if (!port) return { sites };
  const site = office.yards[port] ?? (port === kiln ? fresh('private') : null);
  const base = { sites, port, site, station: s.outposts.projects[port]?.station, reserve: port === kiln ? null : !!s.outposts.projects[port].station.yardReserve, delivery: systemById[delivery(port)].short, tech: office.tech, drawings: office.drawings };
  if (!site) return { ...base, choices: Object.keys(SITES).map(type =>
    ({ type, ...quoteJob(s, port, fresh(type), { kind:'construct', type }) })) };
  const slips = lineViews(s,port,site);
  const selected = slips.find(l=>l.index === input.line) ?? slips[0];
  const {line,index,ready,blocked} = selected;
  const job = line.work;
  const options = Object.keys(PROJECTS).filter(key => !office.tech.includes(key)).map(key =>
    ({ key, ...quoteJob(s, port, site, { kind:'study', key }) }));
  const ship = line.built && input.hull ? quoteJob(s,port,{ ...line, work:null },{ ...input, kind:'ship' }) : null;
  if (ship) ship.blocker ??= lineBlocker(s,port,line,index);
  const design = ready ? job.design : ship?.spec?.design;
  const bids = design && (ready || !job) ? offers(s,design) : [];
  return { ...base, options, ready, blocked, line, index, slips, expansion:expansion(s,port,site),
    bids, sales:salesView(s,port), refund: job ? cancellation(job) : 0, ship };
}

function restoreWork(office,line,job,day,index) {
  if (!job) return null;
  let spec;
  if (job.kind === 'ship' && line.built && typeof job.registry === 'string' && /^CY-\d{6}$/.test(job.registry)) {
    const d = normalizeDesign(job.design ?? {});
    if (existsInLibrary(office,d) && !designFitBlocker(d)) {
      spec = { ...hullJob(line,d,sanitizeShipName(job.name)), registry: job.registry };
    }
  } else if (!index && job.kind !== 'ship' && !pending(office,job.key)) spec = projectSpec(office,line,job);
  else if (index && !line.built && job.kind === 'expand') spec = {kind:'expand',...SLIPS[index]};
  if (!spec || !bounded(job.elapsed,spec.days-Number(spec.kind !== 'ship'))) return null;
  const total = line.type === 'private' && bounded(job.total,spec.cash+100000) && job.total>=spec.cash ? job.total : spec.cash;
  return { ...spec, total, elapsed:job.elapsed, started:bounded(job.started,day) ? job.started : day };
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
    for (const key of ['sold','soldCost','collected','lost']) if (bounded(saved[key],1e12)) site[key]=saved[key];
    site.work = restoreWork(office,site,saved.work,s.day,0);
    if (site.built && Array.isArray(saved.extra)) {
      for (const rawLine of saved.extra.slice(0,port === kiln ? 1 : SLIPS.length-1)) {
        const index = site.extra.length+1;
        if (!rawLine || (index === 2 && !s.outposts.projects[port]?.colony?.opened)) break;
        const line = { type:index===2 ? 'surface' : site.type, built:rawLine.built===true };
        line.work=restoreWork(office,line,rawLine.work,s.day,index);
        if (line.built || line.work) site.extra.push(line);
        if (!line.built) break;
      }
    }
    if (site.built || site.work) office.yards[port] = site;
  }
  loadSales(office,raw.sales,s.day);
  return office;
}

export function officeProblems(s) {
  const office = s.designOffice;
  const failures = Object.keys(office.sales).length ? tradeProblems(s) : [];
  for (const [port,site] of Object.entries(office.yards)) {
    if (!locations(s).includes(port) || site.extra.length > (port === kiln ? 1 : SLIPS.length-1))
      failures.push('Invalid company yard at ' + port);
    for (const [index,line] of [site,...site.extra].entries()) {
      const w = line.work;
      if ((!line.built && w?.kind !== (index?'expand':'construct')) ||
        (w && (!bounded(w.elapsed,w.days) || w.cash < 0 || (w.kind === 'ship' && !existsInLibrary(office,w.design)))))
        failures.push('Invalid slipway at '+port+' '+index);
    }
  }
  return failures;
}
