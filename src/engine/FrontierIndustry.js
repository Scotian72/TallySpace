import { lifeFloor } from './ResourcePlan.js';
import { FRONTIER_INDUSTRIES as R } from '../data/frontierServices.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { reserveBalance } from './CashPlan.js';
import { inboundTender } from './FrontierTenders.js';

const types = Object.keys(R);
export function loadIndustry(project, data, today) {
  if (!project.station?.opened) return {};
  return Object.fromEntries(types.filter((id) => Number.isSafeInteger(data?.[id]?.started) && data[id].started >= project.station.opened
    && data[id].started <= today).map((id) => {
    const saved = data[id];
    const due = Number.isSafeInteger(saved.next) && saved.next <= today + R[id].days + R[id].cycle ? saved.next : today;
    return [id, { started: saved.started, next: Math.max(saved.started + R[id].days, due), running: saved.running !== false,
      made: Number.isSafeInteger(saved.made) && saved.made > 0 ? saved.made : 0 }];
  }));
}

function buildBlocker(s, project, id) {
  const rule = R[id];
  if (!project.colony?.opened) return 'Land settlers to commission this works.';
  if (s.company.cash - rule.cost < reserveBalance(s)) return 'Construction would draw on the company reserve.';
  if (Object.entries(rule.build).some(([good, qty]) => project.stores[good] < qty + lifeFloor(project,good))) return 'Deliver the required construction stock to orbit.';
  return null;
}

export function industryAction(s, project, id, note, pay) {
  if (!types.includes(id) || !project.colony?.opened) return s.say('Choose a surface industry after founding the colony.', false);
  const rule = R[id];
  const industry = project.industry ??= {};
  if (industry[id]) {
    const machine = industry[id];
    if (s.day < machine.started + rule.days) return s.say('The equipment is still being assembled.', false);
    machine.running = !machine.running;
    return s.say(rule.label + (machine.running ? ' resumed.' : ' paused.'));
  }
  const blocker = buildBlocker(s, project, id);
  if (blocker) return s.say(blocker, false);
  pay(rule.cost);
  for (const [good, qty] of Object.entries(rule.build)) project.stores[good] -= qty;
  industry[id] = { started: s.day, next: s.day + rule.days, running: true, made: 0 };
  note(`${rule.label} under construction. Ready day ${s.day + rule.days}.`);
  return s.say(rule.label + ' ordered.');
}

function productionBlocker(project, id, caps) {
  const rule = R[id], out = rule.good;
  if (!project.industry[id].running) return 'Production paused.';
  if (!project.online || project.station.integrity < STATION_RULES.minimumIntegrity) return 'Waiting for an operating station.';
  const incoming = Object.values(project.orders).reduce((sum, order) => sum + order.manifest[out], inboundTender(project, out));
  if (project.stores[out] + incoming + rule.units > caps[out]) return 'Waiting for space in the orbital warehouse.';
  const stock = { ...project.stores, ore: project.colony.ore };
  if (Object.entries(rule.inputs).some(([good, qty]) => stock[good] < qty + Math.max(rule.reserve[good] ?? 0, lifeFloor(project,good))))
    return 'Waiting for factory inputs above station reserves.';
  return null;
}

export function advanceIndustry(s, project, caps, note) {
  if (!project.colony?.opened) return;
  for (const [id, machine] of Object.entries(project.industry ?? {})) {
    const rule = R[id];
    if (s.day === machine.started + rule.days) note(`${rule.label} opened in orbit.`);
    if (s.day < machine.next || productionBlocker(project, id, caps)) continue;
    for (const [good, qty] of Object.entries(rule.inputs)) {
      if (good === 'ore') { project.colony.ore -= qty; project.colony.oreUsed += qty; }
      else project.stores[good] -= qty;
    }
    project.stores[rule.good] += rule.units;
    machine.made += rule.units;
    machine.next = s.day + rule.cycle;
  }
}

export function industryView(s, project, caps) {
  if (!project.colony?.opened) return [];
  return types.map((id) => {
    const machine = project.industry?.[id];
    const ready = machine ? machine.started + R[id].days : null;
    return { id, ...R[id], machine, ready,
      blocker: machine ? s.day < ready ? 'Still under construction.' : null : buildBlocker(s, project, id),
      production: machine && s.day >= ready ? productionBlocker(project, id, caps) : null };
  });
}
