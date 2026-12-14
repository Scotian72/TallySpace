import { DECK_RULES as RULES, smallCraftOf } from '../data/smallCraft.js';
import { DIFFICULTIES } from '../data/rules.js';
import { dropLostRack, sortieReadiness } from './Hangar.js';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const flightSlots = (s) => s.ship.hangar?.craft ?? [];
const sortieRecords = (s) => s.pendingCombat?.sorties ?? [];
const usesTurret = (tactic) => !['hail', 'run'].includes(tactic);

function findSlot(s, id) {
  return flightSlots(s).find((bay) => bay.id === id);
}

function flightCrew(s, bay) {
  return Object.values(bay.roles).map((name) => s.company.crew.find((crew) => crew.name === name)).filter(Boolean);
}

function sortieCanContinue(s, bay, record) {
  if (!bay?.stored || bay.state !== 'berthed' || record.status !== 'out') return false;
  const spec = smallCraftOf(bay);
  const crew = flightCrew(s, bay);
  return Boolean(spec && record.rounds < RULES.sortieLimit && bay.stored.fuel >= spec.combatFuel + 1
    && bay.stored.compartments.hull >= RULES.minHull && crew.length === spec.seats
    && crew.every((member) => member.isFit && member.fatigue < 90));
}

function activeSorties(s) {
  return sortieRecords(s).flatMap((record) => {
    const bay = findSlot(s, record.id);
    return sortieCanContinue(s, bay, record) ? [{ bay, record, spec: smallCraftOf(bay), crew: flightCrew(s, bay) }] : [];
  });
}

export function launchSortie(s, id, mission = 'screen') {
  const fight = s.pendingCombat;
  if (!fight || fight.over || s.isOver) return { ok: false, message: 'No active combat sortie is available.' };
  const bay = findSlot(s, id);
  if (!bay) return { ok: false, message: 'That craft is no longer in its rack.' };
  const spec = smallCraftOf(bay);
  if (!['screen', 'intercept'].includes(mission) || (mission === 'intercept' && spec.id !== 'flint')) {
    return { ok: false, message: 'That flight assignment is unavailable for this craft.' };
  }
  if (sortieRecords(s).some((item) => item.id === id)) return { ok: false, message: 'This craft has already flown in this encounter.' };
  const blocker = sortieReadiness(s, bay);
  if (blocker) return { ok: false, message: blocker };
  bay.stored.fuel -= RULES.launchFuel;
  fight.sorties ??= [];
  fight.sorties.push({ id, name: bay.name, status: 'out', rounds: 0, mission });
  s.stats.wingSorties = (s.stats.wingSorties ?? 0) + 1;
  const duty = spec.id === 'gull' ? 'relay targeting and exit bearings' : mission === 'intercept' ? 'intercept' : 'screen the carrier';
  const message = `${bay.name} launched to ${duty} with ${flightCrew(s, bay).map((crew) => crew.name).join(' and ')}.`;
  fight.lines = [...fight.lines, message].slice(-8);
  return s.say(message);
}

export function wingSupport(s) {
  const wing = activeSorties(s);
  const sensors = Math.max(0, ...wing.filter(({ spec }) => spec.id === 'gull').map(({ bay, crew }) => {
    const scanner = crew.find((member) => member.name === bay.roles.specialist);
    return Math.round(Math.min(15, 4 + bay.stored.compartments.sensors * 0.065 + ((scanner?.effectiveSkill('engineering') ?? 50) - 50) * 0.19));
  }));
  const cover = Math.max(0, ...wing.filter(({ spec }) => spec.id === 'flint')
    .map(({ record }) => record.mission === 'intercept' ? 2 : 7));
  return { wing, sensors, cover, away: new Set(wing.flatMap(({ crew }) => crew)) };
}

function weaponOdds(fight, bay, pilot, tactic, intercept) {
  const inClose = ['close', 'standoff'].includes(tactic) ? tactic === 'close' : fight.range === 'close';
  const tactical = pilot.effectiveSkill('tactical');
  const hit = clamp(Math.round(42 + (tactical - 48) * 0.55 + (pilot.effectiveSkill('navigation') - 50) * 0.16
    + (inClose ? 11 : 0) + (intercept ? 8 : 0) - (tactic === 'evade' ? 10 : 0) - (fight.threat - 50) * 0.18), 16, 88);
  const power = Math.round((intercept ? 18 : 16) * (bay.stored.compartments.weaponsBay / 100) * (inClose ? 1 : 0.75) * (tactic === 'evade' ? 0.75 : 1));
  return { hit, low: Math.max(1, power - 3), high: Math.max(1, power + 3) };
}

export function wingTactic(fight, tactic, support) {
  return support.wing.filter(({ spec, bay }) => spec.id === 'flint' && bay.stored.compartments.weaponsBay >= 40 && usesTurret(tactic))
    .map(({ bay, crew, record }) => ({ name: bay.name, ...weaponOdds(fight, bay, crew[0], tactic, record.mission === 'intercept') }));
}

export function spendSortieRound(support, lines) {
  for (const { bay, record, spec, crew } of support.wing) {
    bay.stored.fuel -= spec.combatFuel;
    record.rounds += 1;
    for (const member of crew) {
      member.fatigue = Math.min(100, member.fatigue + RULES.pilotFatigue);
    }
    if (spec.id === 'gull' && record.rounds === 1) lines.push(`${bay.name} relays the contact’s position and a clear exit heading.`);
  }
}

export function wingAttack(s, fight, tactic, shots, lines) {
  for (const shot of shots) {
    if (s.rng.int(1, 100) > shot.hit) {
      lines.push(`${shot.name} misses its firing pass.`);
      continue;
    }
    const damage = s.rng.int(shot.low, shot.high);
    if (tactic === 'guns') fight.enemyGuns = Math.max(0, fight.enemyGuns - Math.ceil(damage * 0.45));
    if (tactic === 'drive') fight.enemyDrive = Math.max(0, fight.enemyDrive - Math.ceil(damage * 0.6));
    const hull = ['guns', 'drive'].includes(tactic) ? Math.ceil(damage * 0.5) : damage;
    fight.enemyHull = Math.max(0, fight.enemyHull - hull);
    lines.push(`${shot.name} hits for ${hull}${tactic === 'guns' ? ' and suppresses their guns' : tactic === 'drive' ? ' and damages their drive' : ''}.`);
  }
}

export function recoverSortie(s, record, lines) {
  if (record.status !== 'out') return;
  const bay = findSlot(s, record.id);
  record.status = 'landed';
  if (!bay?.stored) return;
  bay.stored.fuel = Math.max(0, bay.stored.fuel - 1);
  const crew = flightCrew(s, bay);
  crew.forEach((member, index) => s.grantXp(member, 8 + record.rounds * 6, index === 0 ? 'navigation' : 'engineering'));
  lines.push(`${bay.name} recovered with ${bay.stored.compartments.hull}% hull and ${bay.stored.fuel} fuel.`);
}

export function recallSortie(s, id) {
  const record = sortieRecords(s).find((item) => item.id === id && item.status === 'out');
  if (!record) return s.say('That craft is already aboard or has been lost.', false);
  const lines = [];
  recoverSortie(s, record, lines);
  s.pendingCombat.lines = [...s.pendingCombat.lines, ...lines].slice(-8);
  return s.say(lines.join(' '));
}

export function wingExposure(s, fight, support, lines) {
  const severity = DIFFICULTIES[s.difficulty].eventSeverity;
  for (const { bay, crew, record, spec } of support.wing) {
    const chance = clamp(Math.round(17 + fight.threat * 0.23 + (fight.range === 'close' ? 9 : 0)
      - (crew[0].effectiveSkill('navigation') - 50) * 0.35 - (spec.id === 'gull' ? 8 : 0)
      + (record.mission === 'intercept' ? 10 : 0)), 6, 59);
    if (fight.enemyGuns > 0 && s.rng.int(1, 100) <= chance) {
      const damage = Math.max(1, Math.round((fight.enemyGuns * 0.18 + s.rng.int(2, 9)) * severity));
      const lost = Math.min(bay.stored.compartments.hull, damage);
      bay.stored.compartments.hull -= lost;
      bay.stored.totalDamageTaken += lost;
      lines.push(`${bay.name} takes fire: hull -${lost}.`);
      if (bay.stored.compartments.hull === 0) {
        record.status = 'lost';
        s.stats.wingLosses = (s.stats.wingLosses ?? 0) + 1;
        crew.forEach((member) => s.injureCrew(member, s.rng.int(3, 6)));
        dropLostRack(s, bay);
        lines.push(`${record.name} is lost. The carrier picks up the crew’s pods.`);
      }
    }
    if (!sortieCanContinue(s, bay, record)) recoverSortie(s, record, lines);
  }
}

export function finishSorties(s, lines) {
  for (const record of sortieRecords(s)) recoverSortie(s, record, lines);
}

export function sortieView(s) {
  const records = sortieRecords(s);
  const rows = flightSlots(s).filter((bay) => bay.state === 'berthed').map((bay) => {
    const record = records.find((entry) => entry.id === bay.id);
    const spec = smallCraftOf(bay);
    return {
      id: bay.id, name: bay.name, type: spec.name, airframe: spec.id, mission: record?.mission,
      status: record?.status ?? 'ready',
      fuel: bay.stored.fuel, hull: bay.stored.compartments.hull, crew: flightCrew(s, bay).map((member) => member.name),
      blocker: record ? 'Already flew in this encounter.' : sortieReadiness(s, bay)
    };
  });
  for (const item of records.filter((record) => record.status === 'lost')) rows.push({
    id: item.id, name: item.name, crew: [], status: 'lost', blocker: 'The craft was lost.'
  });
  return rows;
}

export function cleanSorties(raw) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : []).slice(0, RULES.racks).filter((item) => {
    if (!item || typeof item.id !== 'string' || !/^RC-[1-9]\d{0,6}$/.test(item.id) || seen.has(item.id)
      || !['out', 'landed', 'lost'].includes(item.status) || !Number.isInteger(item.rounds) || item.rounds < 0 || item.rounds > RULES.sortieLimit) return false;
    seen.add(item.id);
    return true;
  }).map(({ id, name, status, rounds, mission }) => ({
    id, name: typeof name === 'string' ? name.slice(0, 28) : 'Small craft', status, rounds,
    mission: mission === 'intercept' ? 'intercept' : 'screen'
  }));
}

export function reconcileSorties(s) {
  const fight = s.pendingCombat;
  if (!fight?.sorties?.length) return;
  fight.sorties = fight.sorties.filter(({ id, status }) => status === 'lost' || findSlot(s, id)?.state === 'berthed');
  for (const item of fight.sorties) {
    if (smallCraftOf(findSlot(s, item.id))?.id === 'gull') item.mission = 'screen';
  }
}
