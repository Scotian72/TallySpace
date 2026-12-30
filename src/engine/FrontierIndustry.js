import { lifeFloor, plannedFloor } from './ResourcePlan.js';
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

export function restoreRequest(p,id){
  return p.colony?.opened && types.includes(id) && !p.industry?.[id] ? id : null;
}

export function request(s,p,id,note){
  if(!p.colony?.opened)return s.say('Open the colony before requesting materials.',false);
  if(id==='cancel'){
    p.industryRequest=null;
    return s.say('Request withdrawn. Freight already booked will still arrive.');
  }
  if(!restoreRequest(p,id))return s.say('Choose an unbuilt orbital facility.',false);
  p.industryRequest=id;
  const message=R[id].label+' materials requested. Suppliers and authorized contractors can deliver. Construction remains manual.';
  note(message);
  return s.say(message);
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
  if(project.industryRequest===id)project.industryRequest=null;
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
  if (Object.entries(rule.inputs).some(([good, qty]) => stock[good] < qty + Math.max(rule.reserve[good] ?? 0, plannedFloor(project,good))))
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
    const requested=project.industryRequest===id;
    const remaining=Object.fromEntries(Object.keys(R[id].build).map(g=>[g,Math.max(0,R[id].build[g]+lifeFloor(project,g)-project.stores[g])]));
    return { id, ...R[id], machine, ready,requested,remaining,
      blocker: machine ? s.day < ready ? 'Still under construction.' : null : buildBlocker(s, project, id),
      production: machine && s.day >= ready ? productionBlocker(project, id, caps) : null };
  });
}
