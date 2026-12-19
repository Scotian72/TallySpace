// Usage: node tools/run-fleet-growth.mjs [first=3] [last=10] [days=35] [seeds=2] [profile=all]
import AutoplayBot from '../src/testing/AutoplayBot.js';
import { formatTallies } from '../src/currency.js';
import { SHIP_CLASSES } from '../src/data/shipyard.js';
import { newFleetCommandGame } from './helpers.mjs';

const home = 'cinder-anchorage';
const names = ['solo', 'pairs', 'convoy', 'mixed', 'regional', 'desk'];
const destinations = [home, 'penny-ferry', 'refraction', 'anchor-commons', 'kejik-gate'];
const hulls = [
  'mule', 'warden', 'wayfarer', 'pathfinder', 'mule', 'baseline', 'warden', 'wayfarer',
  'pathfinder', 'mule', 'warden', 'wayfarer', 'baseline', 'mule', 'warden', 'pathfinder',
  'mule', 'wayfarer', 'baseline', 'warden', 'mule', 'pathfinder', 'wayfarer', 'warden'
];
const first = Number(process.argv[2] ?? 3);
const last = Number(process.argv[3] ?? 10);
const days = Number(process.argv[4] ?? 35);
const seeds = Number(process.argv[5] ?? 2);
const choice = process.argv[6] ?? 'all';
if (![first, last, days, seeds].every(Number.isSafeInteger) || first < 2 || first > last || last > 25
  || days < 1 || seeds < 1 || (choice !== 'all' && !names.includes(choice))) {
  throw new Error('Choose 2–25 hulls, positive days and seeds, and solo, pairs, convoy, mixed, regional, desk or all.');
}
const profiles = choice === 'all' ? names : [choice];
const requireOrder = (result) => {
  if (!result.ok) throw new Error(result.message);
};

function form(s, pool, duty, requirements, width, addFlagship = false) {
  if (s.fleetCommand.groups.length >= s.getFleetCommandView().groupLimit) return false;
  const assigned = addFlagship ? [{ id: 'flagship', role: 'escort' }] : [];
  for (const [role, needle, count] of requirements) {
    const ready = pool.filter(({ id, skill }) => skill === needle && !assigned.some((item) => item.id === id)).slice(0, count);
    if (ready.length < count) return false;
    assigned.push(...ready.map(({ id }) => ({ id, role })));
  }
  if (assigned.length < 2) return false;
  const rest = pool.filter(({ id }) => !assigned.some((item) => item.id === id)).slice(0, width - assigned.length);
  assigned.push(...rest.map(({ id, skill }) => ({ id, role: skill === 'screen' ? 'escort' : skill === 'scan' ? 'survey' : 'cargo' })));
  requireOrder(s.fleetCommandAction('create', 'Division ' + (s.fleetCommand.groups.length + 1)));
  const group = s.fleetCommand.groups.at(-1);
  for (const { id, role } of assigned) {
    requireOrder(s.fleetCommandAction('assign', id, group.id));
    requireOrder(s.fleetCommandAction('order', group.id, 'role', role, id));
    const index = pool.findIndex((item) => item.id === id);
    if (index >= 0) pool.splice(index, 1);
  }
  requireOrder(s.fleetCommandAction('order', group.id, 'duty', duty));
  requireOrder(s.fleetCommandAction('group-dispatch', group.id, home, 'sector'));
  return true;
}

function staging(size, seed, profile) {
  const s = newFleetCommandGame({ seed, shipCount: size, hulls });
  s.ship.location = home;
  s.generateRecruitmentPool();
  for (const { ship } of s.fleet) ship.location = home;
  requireOrder(s.setCashReserveDays(7));
  const pool = s.fleet.map(({ id, ship }) => {
    const design = SHIP_CLASSES[ship.templateId]?.design ?? ship.design;
    const skill = design.hardpoints === 'heavy' ? 'screen' : design.sensors === 'array' ? 'scan' : 'freight';
    return { id, skill };
  });
  const convoy = [['cargo', 'freight', 1], ['escort', 'screen', 1]];
  const survey = [['survey', 'scan', 2]];
  const patrol = [['escort', 'screen', 2]];
  if (profile === 'convoy') {
    form(s, pool, 'convoy', [['cargo', 'freight', 1]], Math.min(5, size), true);
    while (form(s, pool, 'convoy', convoy, 5)) { /* fill complete formations */ }
  }
  if (['pairs', 'mixed', 'regional', 'desk'].includes(profile)) {
    const width = profile === 'pairs' ? 2 : 3;
    while (form(s, pool, 'convoy', convoy, width)) { /* use the next suitable pair */ }
    while (form(s, pool, 'survey', survey, width)) { /* use the next suitable pair */ }
    while (form(s, pool, 'patrol', patrol, width)) { /* use the next suitable pair */ }
  }
  if (profile === 'regional') {
    s.fleetCommand.groups.forEach((group, index) => requireOrder(s.fleetCommandAction('group-dispatch', group.id, destinations[index], 'sector')));
  }
  if (profile === 'desk') {
    requireOrder(s.leaseCompanyOffice(home));
    let applicants = [];
    for (let i = 0; i < 5; i++) {
      applicants = s.company.availableCrew.filter((person) => person.effectiveSkill('command') >= 50);
      if (applicants.length) break;
      s.generateRecruitmentPool();
    }
    if (!applicants.length) throw new Error('No qualified dispatcher at test market.');
    for (const [i, person] of applicants.slice(0, 2).entries()) {
      const index = s.company.availableCrew.indexOf(person);
      requireOrder(s.hireOfficeStaff(index));
      requireOrder(s.officeDeskAction('post', i ? 'deputy' : 'dispatch', person.name));
    }
    requireOrder(s.officeDeskAction('chance', '65'));
    requireOrder(s.officeDeskAction('margin', '0'));
    for (const group of s.fleetCommand.groups) {
      requireOrder(s.setFleetOrder(group.commander, 'authority', 'approval'));
      requireOrder(s.officeDeskAction('target', 'fleet:' + group.id));
    }
  }
  for (const [index, { id, skill }] of pool.entries()) {
    const target = profile === 'regional' ? destinations[index % destinations.length] : home;
    const order = profile === 'desk' ? 'approval' : 'sector';
    requireOrder(s.fleetCommandAction('ship-dispatch', id, target, 'sector'));
    requireOrder(s.setFleetOrder(id, 'authority', order));
    if (profile === 'desk') requireOrder(s.officeDeskAction('target', 'ship:' + id));
    if (profile === 'mixed') requireOrder(s.setFleetOrder(id, 'focus', skill === 'scan' ? 'Survey' : skill === 'screen' ? 'Escort' : 'Freight'));
  }
  // Every profile starts with an equal operating float after hulls have been bought and staffed.
  s.company.cash = 28000 + size * 20000;
  return s;
}

class GrowthBot extends AutoplayBot {
  fleetDays = 0;
  workDays = 0;
  observedDay = null;
  takeActions() {
    const s = this.session;
    if (this.observedDay !== s.day) {
      this.observedDay = s.day;
      this.fleetDays += s.fleet.length;
      this.workDays += s.fleet.filter(({ ship, id }) => ship.activeContract || s.taskFleetFor(id)?.run?.job).length;
    }
    const formation = s.taskFleetFor('flagship');
    if (formation) {
      if (!formation.run && !s.ship.travelPlan) {
        const view = s.getFleetCommandView().groups.find(({ id }) => id === formation.id);
        const offer = view.offers.filter(({ blocker, waitingForReserve, net, chance }) => !blocker && !waitingForReserve && net > 0 && chance >= 65)
          .sort((a, b) => b.net / b.days - a.net / a.days)[0];
        if (offer) this.act('LEAD_CONVOY', s.fleetCommandAction('group-job', formation.id, offer.to));
      }
      return;
    }
    super.takeActions();
  }
}

const result = {};
let invalid = 0;
const prior = {};
const avg = (values) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
console.log(`Cinder Belt staged fleets · ${first}–${last} hulls · ${days} days · ${seeds} seed(s) per policy`);
for (let size = first; size <= last; size++) {
  for (const profile of profiles) {
    const rows = [];
    for (let seed = 0; seed < seeds; seed++) {
      const game = staging(size, 2600 + seed, profile);
      const start = game.company.cash;
      const bot = new GrowthBot({ snapshot: game.toSave(), seed: 6000 + seed, style: 'careful', exerciseCareer: false });
      // Hold fleet size fixed during the measurement, including under a surplus.
      bot.manageFleet = () => {};
      bot.manageShipyard = () => {};
      const run = bot.run(days);
      const s = bot.session;
      if (run.invariantFailures.length) {
        invalid++;
        console.log(`Invariant failure at ${size} hulls · ${profile} · day ${s.day} · ${run.invariantFailures.map((item) => item.reasons.join(', ')).join(', ')}`);
      }
      rows.push({ net: s.company.cash - start, days: run.daysCompleted, failed: s.status === 'lost' || run.daysCompleted < days,
        work: bot.fleetDays ? Math.round(bot.workDays * 100 / bot.fleetDays) : 0, groups: s.fleetCommand.groups.length,
        approvals: s.companyHq.active?.desk.reports.length ?? 0, loss: s.endReason });
    }
    const net = avg(rows.map((r) => r.net));
    const delta = Object.hasOwn(prior, profile) ? formatTallies(net - prior[profile]) : '—';
    prior[profile] = net;
    result[profile] ??= [];
    result[profile].push({ size, net, failures: rows.filter((r) => r.failed).length });
    console.log(`${String(size).padStart(2)} hulls · ${profile.padEnd(6)} · cash ${formatTallies(net)} · vs prior size ${delta} · working ${avg(rows.map((r) => r.work))}% of remote ship-days · ${avg(rows.map((r) => r.groups))} fleets · ${rows.filter((r) => r.failed).length}/${seeds} stopped early`);
  }
}
for (const [profile, rows] of Object.entries(result)) {
  const profitable = rows.filter(({ net, failures }) => net > 0 && !failures).map(({ size }) => size);
  console.log(`${profile}: positive cash at hull counts ${profitable.join(', ') || 'none'}`);
}
process.exitCode = invalid ? 1 : 0;
