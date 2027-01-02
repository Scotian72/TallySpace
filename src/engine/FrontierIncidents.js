import { FRONTIER_INCIDENTS as R } from '../data/frontierServices.js';
import { GOODS } from '../data/trade.js';

const kinds = R.kinds;
const localKinds = ['pump', 'habitat'];
const aidKinds = ['surge', 'evacuation'];
const integer = (n, cap) => Number.isSafeInteger(n) && n >= 0 ? Math.min(n, cap) : 0;

function initial(project) {
  return { aid: null, local: null, nextAid: project.colony.opened + R.aidDelay, nextRepair: project.colony.opened,
    seenBreaches: project.station.breaches, supported: 0, missed: 0, history: [] };
}

function restore(raw, allowed, today) {
  if (!allowed.includes(raw?.kind) || !Number.isSafeInteger(raw.started) || raw.started <= 0 || raw.started > today) return null;
  return { kind: raw.kind, started: raw.started, due: raw.started + kinds[raw.kind].days, overdue: raw.overdue === true };
}

export function loadIncidents(project, raw, today) {
  if (!project.colony?.opened) return null;
  const book = initial(project);
  if (!raw) return book;
  book.aid = restore(raw.aid, aidKinds, today);
  book.local = restore(raw.local, localKinds, today);
  book.nextAid = integer(raw.nextAid, today + R.aidDelay) || book.nextAid;
  book.nextRepair = integer(raw.nextRepair, today + R.repairCooldown) || book.nextRepair;
  book.seenBreaches = integer(raw.seenBreaches, project.station.breaches);
  book.supported = integer(raw.supported, today);
  book.missed = integer(raw.missed, today);
  book.history = Array.isArray(raw.history) ? raw.history.filter((line) => typeof line === 'string').slice(0, R.history).map((line) => line.slice(0, 190)) : [];
  return book;
}

function report(s, project, line, note) {
  const history = project.incidents.history;
  history.unshift(`Day ${s.day} · ${line}`);
  history.length = Math.min(R.history, history.length);
  note(line);
}

function open(s, book, slot, kind, note) {
  book[slot] = { kind, started: s.day, due: s.day + kinds[kind].days, overdue: false };
  note(`${kinds[kind].label} reported on the colony desk. Response due day ${book[slot].due}.`);
}

export function advanceIncidents(s, project, note) {
  if (!project.colony?.opened) return;
  const colony = project.colony;
  const book = project.incidents ??= initial(project);
  if (!book.aid && s.day >= book.nextAid && project.online) {
    open(s, book, 'aid', aidKinds[(book.supported + book.missed) % aidKinds.length], note);
  }
  if (book.aid && s.day > book.aid.due) {
    report(s, project, `${kinds[book.aid.kind].label} closed without colony support. The relief crew withdrew.`, note);
    book.aid = null;
    book.missed++;
    book.nextAid = s.day + R.cooldown;
  }
  const orbitalDamage = project.station.integrity <= 55 && project.station.breaches > book.seenBreaches;
  if (!book.local && s.day >= book.nextRepair && (colony.habitat <= 64 || orbitalDamage)) {
    const pumpWorks = Object.values(colony.districts).some(({ type }) => type === 'water' || type === 'recycler');
    open(s, book, 'local', pumpWorks && colony.habitat > 64 ? 'pump' : 'habitat', note);
  }
  book.seenBreaches = project.station.breaches;
  if (book.local && !book.local.overdue && s.day > book.local.due) {
    book.local.overdue = true;
    colony.habitat = Math.max(30, colony.habitat - 12);
    colony.health = Math.max(0, colony.health - 8);
    report(s, project, 'The repair deadline passed. The breakdown damaged habitat and resident health. Crews can still make repairs.', note);
  }
}

function protectedStock(colony, slot) {
  const rations = Math.ceil(colony.population / 9) * 2;
  return slot === 'aid' ? { food: rations, water: rations, medicine: 3 } : {};
}

function blocker(project, item, slot) {
  const colony = project.colony;
  if (slot === 'aid' && !project.online) return 'The orbital dock needs to operate before aid can depart.';
  const limits = protectedStock(colony, slot);
  const lacking = Object.entries(kinds[item.kind].supplies).filter(([good, units]) => colony.stock[good] < units + (limits[good] ?? 0));
  if (lacking.length) return 'Need more surface ' + lacking.map(([good]) => GOODS[good].short.toLowerCase()).join(', ') + '.';
  return null;
}

export function incidentAction(s, project, slot, note) {
  const item = (slot === 'aid' || slot === 'local') && project.incidents?.[slot];
  if (!item) return s.say('No such request is open at this colony.', false);
  const reason = blocker(project, item, slot);
  if (reason) return s.say(reason, false);
  const book = project.incidents;
  const colony = project.colony;
  for (const [good, units] of Object.entries(kinds[item.kind].supplies)) colony.stock[good] -= units;
  if (slot === 'aid') {
    book.supported++;
    book.nextAid = s.day + R.cooldown;
    s.changeReputation(1);
  } else {
    colony.habitat = Math.min(100, colony.habitat + (item.overdue ? 8 : 15));
    book.nextRepair = s.day + R.repairCooldown;
  }
  book[slot] = null;
  const outcome = slot === 'aid' ? 'Supplies dispatched to the relief crew.' : 'Repair teams restored the failed system.';
  report(s, project, outcome, note);
  return s.say(outcome);
}

export function emergencyGood(project) {
  const kind = project.incidents?.local?.kind ?? project.incidents?.aid?.kind;
  return kinds[kind]?.tender ?? null;
}

export function reliefDemand(project, good) {
  const local = kinds[project.incidents?.local?.kind]?.supplies[good] ?? 0;
  const aid = kinds[project.incidents?.aid?.kind]?.supplies[good] ?? 0;
  return Math.max(local, aid ? aid + (protectedStock(project.colony, 'aid')[good] ?? 0) : 0);
}

export function incidentView(project) {
  if (!project.colony?.opened) return null;
  const book = project.incidents ?? initial(project);
  return { supported: book.supported, missed: book.missed, history: book.history,
    active: ['local', 'aid'].flatMap((slot) => {
      const item = book[slot];
      return item ? [{ ...item, ...kinds[item.kind], slot, reason: blocker(project, item, slot),
        resumeImports: Boolean(project.colony.isolation) }] : [];
    }) };
}
