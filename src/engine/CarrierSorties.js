import { DECK_RULES as RULES, smallCraftOf } from '../data/smallCraft.js';
import { FRAMES } from '../data/shipyard.js';
import { TASK_FLEET_RULES } from '../data/fleetCommand.js';
import { DIFFICULTIES } from '../data/rules.js';
import { battleRoster, carrierContext } from './BattleFormation.js';
import { COMBAT_RULES } from '../data/combat.js';
import { dropLostRack, sortieReadiness } from './Hangar.js';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const flightSlots = (s) => s.ship.hangar?.craft ?? [];
const sortieRecords = (s) => s.pendingCombat?.sorties ?? [];
const usesTurret = (tactic) => !['hail', 'run'].includes(tactic);
const maxBattleSorties = Math.max(RULES.racks, ...Object.values(FRAMES).map(({ racks }) => racks ?? 0)) * TASK_FLEET_RULES.charterFormationPoints;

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
    const host = carrierContext(s, record.carrier);
    const bay = host && findSlot(host, record.id);
    return host && sortieCanContinue(host, bay, record) ? [{ host, bay, record, spec: smallCraftOf(bay), crew: flightCrew(host, bay) }] : [];
  });
}

export function launchSortie(s, id, mission = 'screen', carrier = 'flagship') {
  const fight = s.pendingCombat;
  if (!fight || fight.over || s.isOver) return { ok: false, message: 'No active combat sortie is available.' };
  const host = carrierContext(s, carrier);
  const bay = host && findSlot(host, id);
  if (!bay) return { ok: false, message: 'That craft is no longer in its rack.' };
  const spec = smallCraftOf(bay);
  if (!['screen', 'intercept'].includes(mission) || (mission === 'intercept' && spec.id !== 'flint')) {
    return { ok: false, message: 'That flight assignment is unavailable for this craft.' };
  }
  if (sortieRecords(s).some((item) => item.id === id && item.carrier === carrier)) return { ok: false, message: 'This craft has already flown in this encounter.' };
  const blocker = carrierBlocker(s, host, bay);
  if (blocker) return { ok: false, message: blocker };
  bay.stored.fuel -= RULES.launchFuel;
  fight.sorties ??= [];
  fight.sorties.push({ id, carrier, name: bay.name, status: 'out', rounds: 0, mission });
  s.stats.wingSorties = (s.stats.wingSorties ?? 0) + 1;
  const duty = spec.id === 'gull' ? 'relay targeting and exit bearings' : mission === 'intercept' ? 'intercept' : 'screen the carrier';
  const message = `${bay.name} launched to ${duty} from ${host.ship.name} with ${flightCrew(host, bay).map((crew) => crew.name).join(' and ')}.`;
  fight.lines = [...fight.lines, message].slice(-8);
  return s.say(message);
}

function carrierBlocker(s, host, bay) {
  if (host.ship.integrity <= COMBAT_RULES.beatenAt) return 'The carrier is disabled.';
  const issue = sortieReadiness(host, bay);
  if (issue || host.ship.hangar.templateId !== 'compact-deck') return issue;
  const aloft = activeSorties(s).filter(({ host: current }) => current.ship === host.ship).reduce((count, sortie) => count + sortie.crew.length, 0);
  return host.activeCrew().length - aloft - smallCraftOf(bay).seats < host.ship.minCrew ? 'Keep the minimum fit crew aboard the carrier.' : null;
}

export function wingSupport(s) {
  const wing = activeSorties(s);
  const sensors = Math.max(0, ...wing.filter(({ spec }) => spec.id === 'gull').map(({ bay, crew }) => {
    const scanner = crew.find((member) => member.name === bay.roles.specialist);
    return Math.round(Math.min(15, 4 + bay.stored.compartments.sensors * 0.065 + ((scanner?.effectiveSkill('engineering') ?? 50) - 50) * 0.19));
  }));
  const coverFor = (id) => Math.max(0, ...wing.filter(({ spec, record }) => spec.id === 'flint' && record.carrier === id)
    .map(({ record }) => record.mission === 'intercept' ? 2 : 7));
  return { wing, sensors, cover: coverFor('flagship'), coverFor, away: new Set(wing.flatMap(({ crew }) => crew)) };
}

function weaponOdds(fight, bay, pilot, tactic, intercept) {
  const inClose = ['close', 'standoff'].includes(tactic) ? tactic === 'close' : fight.range === 'close';
  const tactical = pilot.effectiveSkill('tactical');
  const hit = clamp(Math.round(42 + (tactical - 48) * 0.55 + (pilot.effectiveSkill('navigation') - 50) * 0.16
    + (inClose ? 11 : 0) + (intercept ? 8 : 0) - (tactic === 'evade' ? 10 : 0) - (fight.threat - 50) * 0.18), 16, 88);
  const power = Math.round((intercept ? 18 : 16) * (bay.stored.compartments.weaponsBay / 100) * (inClose ? 1 : 0.75) * (tactic === 'evade' ? 0.75 : 1));
  return { hit, low: Math.max(1, power - 3), high: Math.max(1, power + 3) };
}

export function wingTactic(fight, tactic, support, projection) {
  return support.wing.filter(({ spec, bay }) => spec.id === 'flint' && bay.stored.compartments.weaponsBay >= 40 && usesTurret(tactic))
    .map(({ bay, crew, record, host }) => ({ name: host.isFleetView ? host.ship.name + ' / ' + bay.name : bay.name, ...weaponOdds(projection ? { ...fight, range: projection.ships.find(r => r.id === record.carrier)?.range ?? fight.range } : fight,
      bay, crew[0], projection && ['close','standoff'].includes(tactic) ? 'guns' : tactic, record.mission === 'intercept') }));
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
  const host = carrierContext(s, record.carrier);
  const bay = host && findSlot(host, record.id);
  record.status = 'landed';
  if (!bay?.stored) return;
  bay.stored.fuel = Math.max(0, bay.stored.fuel - 1);
  const crew = flightCrew(host, bay);
  crew.forEach((member, index) => host.grantXp(member, 8 + record.rounds * 6, index === 0 ? 'navigation' : 'engineering'));
  lines.push(`${bay.name} recovered with ${bay.stored.compartments.hull}% hull and ${bay.stored.fuel} fuel.`);
}

export function recallSortie(s, id, carrier = 'flagship') {
  const record = sortieRecords(s).find((item) => item.id === id && item.carrier === carrier && item.status === 'out');
  if (!record) return s.say('That craft is already aboard or has been lost.', false);
  const lines = [];
  recoverSortie(s, record, lines);
  s.pendingCombat.lines = [...s.pendingCombat.lines, ...lines].slice(-8);
  return s.say(lines.join(' '));
}

export function wingExposure(s, fight, support, lines) {
  const severity = DIFFICULTIES[s.difficulty].eventSeverity;
  for (const { host, bay, crew, record, spec } of support.wing) {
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
        dropLostRack(host, bay);
        lines.push(`${record.name} is lost. The carrier picks up the crew’s pods.`);
      }
    }
    if (!sortieCanContinue(host, bay, record)) recoverSortie(s, record, lines);
  }
}

export function finishSorties(s, lines) {
  for (const record of sortieRecords(s)) recoverSortie(s, record, lines);
}

export function sortieView(s) {
  const records = sortieRecords(s);
  const rows = battleRoster(s).flatMap(({ id, view }) => flightSlots(view).filter((bay) => bay.state === 'berthed').map((bay) => {
    const record = records.find((entry) => entry.id === bay.id && entry.carrier === id);
    const spec = smallCraftOf(bay);
    return {
      id: bay.id, carrier: id, host: view.ship.name, name: bay.name, type: spec.name, airframe: spec.id, mission: record?.mission,
      status: record?.status ?? 'ready',
      fuel: bay.stored.fuel, hull: bay.stored.compartments.hull, crew: flightCrew(view, bay).map((member) => member.name),
      blocker: record ? 'Already flew in this encounter.' : carrierBlocker(s, view, bay)
    };
  }));
  for (const item of records.filter((record) => record.status === 'lost')) rows.push({
    id: item.id, carrier: item.carrier, name: item.name, crew: [], status: 'lost', blocker: 'The craft was lost.'
  });
  return rows;
}

export function cleanSorties(raw) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : []).slice(0, maxBattleSorties).filter((item) => {
    if (!item || typeof item.id !== 'string' || !/^RC-[1-9]\d{0,6}$/.test(item.id) || seen.has((item.carrier ?? 'flagship') + '/' + item.id)
      || !['out', 'landed', 'lost'].includes(item.status) || !Number.isInteger(item.rounds) || item.rounds < 0 || item.rounds > RULES.sortieLimit) return false;
    if (item.carrier != null && item.carrier !== 'flagship' && (typeof item.carrier !== 'string' || !/^FS-[1-9]\d{0,6}$/.test(item.carrier))) return false;
    seen.add((item.carrier ?? 'flagship') + '/' + item.id);
    return true;
  }).map(({ id, carrier, name, status, rounds, mission }) => ({
    id, carrier: carrier ?? 'flagship', name: typeof name === 'string' ? name.slice(0, 28) : 'Small craft', status, rounds,
    mission: mission === 'intercept' ? 'intercept' : 'screen'
  }));
}

export function reconcileSorties(s) {
  const fight = s.pendingCombat;
  if (!fight?.sorties?.length) return;
  fight.sorties = fight.sorties.filter(({ id, carrier, status }) => {
    const host = carrierContext(s, carrier);
    return host && (status === 'lost' || findSlot(host, id)?.state === 'berthed');
  });
  for (const item of fight.sorties) {
    const host = carrierContext(s, item.carrier);
    if (smallCraftOf(findSlot(host, item.id))?.id === 'gull') item.mission = 'screen';
  }
}
