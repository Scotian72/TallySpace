import { crate, lift, wreckPart } from './Underworld.js';
import { MODULES } from '../data/rules.js';
import { creditWork } from './CompanyRecord.js';
import { recoverEquipment } from './FieldEquipment.js';
import { systemById } from '../data/systems.js';
import { chartKnown } from './Contacts.js';
import { holdFree, recoverCargo } from './Trade.js';
import { addHeat } from './Work.js';
import { noteJobMoment } from './CrewJobMemory.js';
import { crewArchetypes } from '../data/crewArchetypes.js';
import { traits } from '../data/traits.js';
import { SHADOW_PORTS } from '../data/debtRecovery.js';
import { operatorHullLimit } from '../data/fleetCommand.js';
import { formatTallies as money } from '../currency.js';
import CrewGenerator from './CrewGenerator.js';
import RNG from './RNG.js';
import { hashString } from './Appearance.js';
import { buildShip } from './ShipBuilder.js';
import { addPrizeShip } from './Fleet.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { isHostile } from './Factions.js';
import { changeStanding, laneOpen } from './Reach.js';
import { recordRaid } from './RaidResponse.js';
import { characterNames } from './Characters.js';
import { gateBetween } from './Regions.js';
import { cutterKind, cutterYardAction, cutterYardView, loadCutterYard, newCutterYard, settleCutterRefit } from './CutterPrize.js';

const timeToDrift = 24;
const recent = 24;
const securedLimit = 12;
const validDay = (n, current) => Number.isSafeInteger(n) && n > 0 && n <= current;
const knownPort = (key) => typeof key === 'string' && Object.hasOwn(systemById, key);
const securedSpace = 2;
const holdingLimit = 3;
const safeCustodyDays = 12;
const labels = { transport:'Commandeered transport', raiders: 'Raider hull', bounty: 'Wanted cutter', convoy: 'Convoy escort', 'orthean-picket': 'Directorate picket',
  'trade-patrol': 'Patrol cutter', 'trade-frigate': 'Navy frigate', derelict: 'Abandoned workboat', freighter: 'Abandoned freighter',
  [cutterKind]: 'Captured cutter' };
const lawful = (kind) => ['raiders', 'bounty', 'derelict', 'freighter', cutterKind].includes(kind);
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const short = (port) => systemById[port].short;

export const newSalvageRegistry = () => ({ next: 1, sites: [], custody: [], prize: null });
export const custodySpace = (s) => (s.salvageRegistry?.custody.length ?? 0) * securedSpace;

function fileBearing(s, record) {
  const { sites } = s.salvageRegistry;
  const secured = record.kind === cutterKind;
  const samePool = ({ kind }) => (kind === cutterKind) === secured;
  const limit = secured ? securedLimit : recent;
  if (sites.filter(samePool).length >= limit) {
    const discard = sites.findLastIndex((site) => samePool(site) && !s.tugHasWreck?.(site.id) && (site.recovered || site.expires < s.day));
    if (discard < 0) return null;
    sites.splice(discard, 1);
  }
  const id = s.salvageRegistry.next++;
  const site = { ...record, id, day: s.day, expires: s.day + timeToDrift, recovered: null };
  sites.unshift(site);
  return site;
}

export function secureCutterHull(s, incident, cutter) {
  const existing = s.salvageRegistry.sites.find((site) => site.capture === incident);
  if (existing) return existing;
  return fileBearing(s, { name: `${labels[cutterKind]} ${7300 + s.salvageRegistry.next}`,
    kind: cutterKind, capture: incident, registered: false, from: cutter.port, to: cutter.port, people: 0,
    seed: hashString(`${s.rng.seed}|rescue|${incident}`) || 1, hull: Math.max(1, cutter.hull), drive: cutter.drive, weapons: cutter.weapons,
    parts: Math.round(5 + cutter.hull * 0.12), metal: Math.round(8 + cutter.hull * 0.13) });
}

export function prizeFromWreck(s, wreck, port, { from = null, due = null } = {}) {
  return { id: wreck.id, name: wreck.name, kind: wreck.kind, port, from, due, hull: wreck.hull, drive: wreck.drive, taken: s.day,
    ...(wreck.kind === cutterKind ? { cutter: newCutterYard(wreck.weapons) } : {}) };
}

export function surveyBearing(s, { from, to, scout, seed, cost, hull, drive, large, name }) {
  return fileBearing(s, { from, to, name, kind: large ? 'freighter' : 'derelict', seed, hull, drive, people: 0,
    registered: false, parts: large ? 22 : 12, metal: large ? 25 : 16, survey: { scout, cost } });
}

export function noteLossWreck(s, ship, from, to) {
  return fileBearing(s, { name: ship.name + ' wreckage', kind: 'derelict', seed: hashString(ship.registry ?? ship.name) || 1,
    hull: 4, drive: 0, people: 0, registered: false, parts: 8, metal: 12, from, to });
}

// A truce alone leaves each ship with its crew and property. A disabled crew
// has a limited window while rescue beacons and recovery tugs converge.
export function noteDisabledHull(s, fight) {
  if (fight.enemyHull > 24 && fight.enemyDrive >= 40) return null;
  const from = s.ship.travelPlan?.from ?? s.ship.location;
  const to = s.ship.travelPlan?.to ?? from;
  const kind = Object.hasOwn(labels, fight.enemy) ? fight.enemy : 'raiders';
  const registered = !lawful(kind);
  const type = labels[kind];
  const id = s.salvageRegistry.next;
  const name = type + ' ' + (7300 + id);
  const seed = hashString(`${s.rng.seed}|${id}|${s.day}|${from}|${kind}`) || 1;
  const site = fileBearing(s, { name, from, to, registered, kind, seed,
    hull: clamp(Math.round(fight.enemyHull), 1, 100), drive: clamp(Math.round(fight.enemyDrive), 0, 100),
    people: 1 + Number(fight.enemyHull > 30 && seed % 3 === 0),
    parts: fight.enemyHull > 50 ? 14 : 8, metal: fight.enemyHull > 50 ? 17 : 11 });
  if (!site) return null;
  s.ship.historyLog.unshift(`Day ${s.day}: Disabled ${name} on the ${systemById[from].short} approach.`);
  s.ship.historyLog.length = Math.min(100, s.ship.historyLog.length);
  return name;
}

function inReach(s, wreck) {
  const plan = s.ship.travelPlan;
  return wreck.from === wreck.to ? !plan && s.ship.location === wreck.from
    : Boolean(plan && ((plan.from === wreck.from && plan.to === wreck.to) || (plan.from === wreck.to && plan.to === wreck.from)));
}

function cuts(s, wreck) {
  const engineer = s.getBestCrew('engineering');
  const skill = engineer?.effectiveSkill('engineering') ?? 35;
  const condition = s.ship.compartments.engines ?? 60;
  const odds = Math.max(20, Math.min(94, Math.round(35 + skill * 0.68 + (condition - 70) / 4)));
  return [
    { id: 'lockers', label: 'Clear the equipment lockers', chance: Math.min(96, odds + 16), delay: 0, parts: Math.max(4, Math.floor(wreck.parts * 0.55)), metal: 0 },
    { id: 'machinery', label: 'Recover machinery and plate', chance: odds, delay: 1, parts: wreck.parts, metal: wreck.metal },
    ...(wreck.registered ? [{ id:'serial',label:'Lift stolen '+MODULES[wreckPart(wreck)].name,chance:odds,delay:1,parts:0,metal:0 }] : [])
  ];
}

function siteBlocker(s, wreck) {
  if (s.tugHasWreck?.(wreck.id)) return 'A company tug has this wreck reserved.';
  if (wreck.recovered) return 'The site has already been worked.';
  if (s.day > wreck.expires) return 'The wreck has drifted off the recorded bearing.';
  if (!inReach(s, wreck)) return wreck.from === wreck.to ? 'Return to this approach to work the hull.' : 'Travel the recorded lane to reach the hull.';
  if (!s.activeCrew().length) return 'A fit hand needs to go out with the recovery rig.';
  return null;
}

function moreFuel(s, delay) {
  const plan = s.ship.travelPlan;
  return delay && plan && s.ship.fuel < s.getDailyFuelBurn() * (plan.daysRemaining + delay)
    ? 'Carry enough fuel for the extra day before attempting this recovery.' : null;
}

function addDelay(s) {
  const plan = s.ship.travelPlan;
  if (plan) {
    plan.daysRemaining++;
    plan.totalDays++;
  }
}

function blocker(s, wreck, cut) {
  const blocked = siteBlocker(s, wreck);
  if (blocked) return blocked;
  if(cut.id==='serial'&&(crate(s)||holdFree(s)<4))return 'Needs four free cargo units and no other stolen module.';
  if (holdFree(s) < cut.parts + cut.metal) return `Free ${cut.parts + cut.metal} hold units first.`;
  return moreFuel(s, cut.delay);
}

export function recoverWreck(s, id, kind) {
  const guard = s.guard();
  if (guard) return guard;
  const wreck = s.salvageRegistry.sites.find((site) => site.id === id);
  const cut = wreck && cuts(s, wreck).find((option) => option.id === kind);
  if (!cut) return s.say('Choose a recorded wreck and recovery method.', false);
  const why = blocker(s, wreck, cut);
  if (why) return s.say(why, false);
  const saved = s.rng.int(1, 100) <= cut.chance;
  wreck.recovered = { day: s.day, saved, kind };
  if (wreck.registered) addHeat(s, cut.delay ? 13 : 7, 'stripping a registered hull');
  if (cut.delay) addDelay(s);
  if (wreck.people) {
    s.log(`${wreck.name} put its remaining crew in lifeboats before cutting began.`);
    wreck.people = 0;
  }
  let message;
  if (saved) {
    creditWork(s, 'salvage');
    recoverCargo(s, 'parts', cut.parts);
    if (cut.metal) recoverCargo(s, 'metals', cut.metal);
    const engineer = s.getBestCrew('engineering');
    if (engineer) s.grantXp(engineer, cut.delay ? 25 : 12, 'engineering', 'Wreck recovery');
    message = `${wreck.name} yielded ${cut.parts} parts${cut.metal ? ` and ${cut.metal} metals` : ''}.`;
    if(kind==='serial')message=lift(s,wreck);
    else message += recoverEquipment(s, wreck, kind);
  } else {
    const damage = s.ship.applyDamage(cut.delay ? 5 : 2);
    message = `Recovery aboard ${wreck.name} failed. The tow released after ${damage} hull damage.`;
  }
  noteJobMoment(s.ship.activeContract, s.day, message, s.activeCrew(), !saved);
  s.ship.historyLog.unshift(`Day ${s.day}: ${message}`);
  s.ship.historyLog.length = Math.min(100, s.ship.historyLog.length);
  if (cut.delay && !s.ship.travelPlan) s.advanceDay();
  return s.say(message, saved);
}

export function salvageRegistryView(s, region) {
  return s.salvageRegistry.sites.filter(({ from, to }) => (!region || [from, to].some((port) => systemById[port].region === region))
    && chartKnown(s, systemById[from].region) && chartKnown(s, systemById[to].region)).map((wreck) => ({
    ...wreck, nearby: inReach(s, wreck), cuts: cuts(s, wreck).map((cut) => ({ ...cut, blocker: blocker(s, wreck, cut) })),
    boarding: wreck.people ? boardingBlocker(s, wreck) : null, tow: towQuote(s, wreck)
  }));
}

function boardingBlocker(s, wreck) {
  return siteBlocker(s, wreck) ?? (s.day > wreck.day + 3 ? 'Their lifeboats have already cleared the site.'
    : s.salvageRegistry.custody.length >= holdingLimit ? 'All secure berths are occupied.'
    : holdFree(s) < securedSpace ? `Free ${securedSpace} hold units for a secure berth and provisions.` : null);
}

function formerCrew(record) {
  const rng = new RNG(record.seed);
  const generator = new CrewGenerator({ rng, archetypes: crewArchetypes, traits });
  const roles = lawful(record.kind) ? ['Black Market Runner', 'Salvage Rat', 'Veteran Pilot', 'Security Contractor']
    : ['Convoy Gunnery Chief', 'Pressure Technician', 'Veteran Pilot', 'Rookie Spacer'];
  const person = generator.generateCandidate(roles);
  person.loyalty = lawful(record.kind) ? Math.min(59, person.loyalty) : Math.min(71, person.loyalty);
  person.personalHistory = `Came aboard from ${record.name} after its surrender near ${short(record.from)}.`;
  person.prizeMemory = { day: record.taken, name: record.name, from: record.from, legalWork: !lawful(record.kind) };
  return person;
}

export function captiveNames(s) {
  return s.salvageRegistry.custody.map((row) => formerCrew(row).name);
}

function custodyNames(s) {
  return new Set([...characterNames(), ...captiveNames(s), ...s.company.crew.map(({ name }) => name),
    ...s.fleet.flatMap(({ crew }) => crew.map(({ name }) => name)), ...s.formerCrewNames(), ...s.officeCrewNames(),
    ...(s.crewDisasters?.cases ?? []).flatMap(({ people }) => people.map(({ name }) => name))]);
}

function generateDetainee(s, { id, seed, from, name, kind }, names) {
  const roll = new RNG(hashString(`${seed}|${id}`));
  for (let i = 0; i < 20; i++) {
    const record = { id, seed: roll.int(1, 0x7fffffff), from, name, kind, taken: s.day, refused: false };
    const person = formerCrew(record);
    if (names.has(person.name)) continue;
    names.add(person.name);
    return { record, name: person.name };
  }
  return null;
}

export function custodyCapacityBlocker(s, count) {
  if (s.salvageRegistry.custody.length + count > holdingLimit) return 'There are not enough secure berths.';
  if (holdFree(s) < count * securedSpace) return `Free ${count * securedSpace} hold units for prisoner berths and provisions.`;
  return null;
}

export function takeCutterPrisoners(s, caseId, port, count) {
  const blocker = custodyCapacityBlocker(s, count);
  if (blocker) return { blocker };
  const names = custodyNames(s);
  const prisoners = Array.from({ length: count }, (_, index) => generateDetainee(s, {
    id: `CR-${caseId}-${index + 1}`, seed: hashString(`cutter|${s.rng.seed}|${caseId}`),
    from: port, name: 'Captors’ cutter', kind: 'raiders'
  }, names));
  if (prisoners.some((row) => !row)) return { blocker: 'The boarding team could not complete a custody manifest.' };
  s.salvageRegistry.custody.push(...prisoners.map(({ record }) => record));
  return { names: prisoners.map(({ name }) => name) };
}

function board(s, wreck) {
  if (!wreck?.people) return s.say('There is no one else to take aboard here.', false);
  const blocked = boardingBlocker(s, wreck);
  if (blocked) return s.say(blocked, false);
  const id = `${wreck.id}-${wreck.people}`;
  const detainee = generateDetainee(s, { ...wreck, id }, custodyNames(s));
  if (!detainee) return s.say('The boarding team could not identify someone to bring aboard.', false);
  s.salvageRegistry.custody.push(detainee.record);
  wreck.people--;
  if (wreck.registered) {
    addHeat(s, 10, 'detaining crew from a registered ship');
    recordRaid(s, wreck.to);
  }
  return s.say(`${detainee.name} came aboard in custody. Decide on their release, handover or berth when docked.`);
}

function custodyView(s, row) {
  const person = formerCrew(row);
  const docked = !s.ship.travelPlan && !s.currentSystem.wild;
  const official = docked && officialPort(s, s.ship.location);
  const chance = clamp(Math.round(31 + (person.greed - person.discipline) / 3 + (s.reputation - 35) / 4
    + (lawful(row.kind) ? -5 : -12)), 9, 76);
  const bonus = s.crewDailyPay(person);
  const offerBlocker = !docked ? 'Dock before offering a berth.' : row.refused ? 'They refused a berth.'
    : s.day >= row.taken + safeCustodyDays ? 'Their time aboard is up.'
    : s.company.crew.length >= s.ship.maxCrew ? 'Every crew bunk is taken.'
    : s.company.cash < bonus ? 'There is not enough cash for the signing bonus.' : null;
  return { ...row, person, docked, official, chance, bonus, offerBlocker, due: row.taken + safeCustodyDays };
}

function custodyAction(s, action, id) {
  const custody = s.salvageRegistry.custody;
  const row = custody.find((item) => item.id === id);
  if (!row) return s.say('That person is no longer in custody.', false);
  const v = custodyView(s, row);
  const depart = () => custody.splice(custody.indexOf(row), 1);
  if (!v.docked) return s.say('Reach an inhabited port before settling custody.', false);
  if (action === 'offer') {
    if (v.offerBlocker) return s.say(v.offerBlocker, false);
    if (new RNG(row.seed).int(1, 100) > v.chance) {
      row.refused = true;
      return s.say(`${v.person.name} refuses the berth. They can still go ashore or be handed over.`, false);
    }
    const result = s.signCrew(v.person, null, v.bonus);
    if (result.ok) depart();
    return result;
  }
  if (action === 'handover' && !v.official) return s.say('The local authorities cannot accept custody here.', false);
  if (action === 'handover' && lawful(row.kind)) changeStanding(s, s.ship.location, 2);
  depart();
  return s.say(`${v.person.name} ${action === 'handover' ? 'was handed over to port authorities' : 'was released ashore'} at ${s.currentSystem.short}.`);
}

function towQuote(s, wreck) {
  if (!wreck.hull) return null;
  const skill = s.getBestCrew('engineering')?.effectiveSkill('engineering') ?? 30;
  const chance = clamp(Math.round(28 + skill * 0.52 + wreck.hull / 4), 20, 91);
  const blocker = siteBlocker(s, wreck) ?? (wreck.hull < 18 ? 'The hull would break up under tow.'
    : wreck.towFailed ? 'The failed tow tore the hardpoints off.' : s.salvageRegistry.prize || s.tugHasPendingPrize?.() ? 'Settle the current prize first.'
    : moreFuel(s, 1));
  if (wreck.kind !== cutterKind) return { chance, blocker };
  const yard = claimPort(s, wreck, wreck.from) ? { port: wreck.from, days: 1, fee: 1200 }
    : recoveryYard(s, { ...wreck, port: wreck.from });
  const why = blocker ?? (!yard ? 'No open local lane to a licensed yard.'
    : s.company.cash < yard.fee ? `A yard tow requires ${money(yard.fee)} up front.` : null);
  return { yard, blocker: why };
}

function takeTow(s, wreck) {
  const quote = wreck && towQuote(s, wreck);
  if (!quote || quote.blocker) return s.say(quote?.blocker ?? 'There is no intact hull to take in tow.', false);
  if (wreck.kind === cutterKind) {
    const { port, days, fee } = quote.yard;
    s.company.cash -= fee;
    bookFlagshipFinance(s, { otherExpense: fee });
    wreck.recovered = { day: s.day, saved: true, kind: 'tow' };
    s.salvageRegistry.prize = { ...prizeFromWreck(s, wreck, port, { due: s.day + days }), recovery: { scout: '', survey: 0, tow: fee } };
    return s.say(`Yard tow booked for ${wreck.name}. Delivery to ${short(port)} on day ${s.day + days} for ${money(fee)}.`);
  }
  const plan = s.ship.travelPlan;
  const saved = s.rng.int(1, 100) <= quote.chance;
  addDelay(s);
  if (wreck.registered) {
    addHeat(s, 18, 'taking a registered hull');
    recordRaid(s, wreck.to, 'flagship', 2);
  }
  if (!saved) {
    wreck.towFailed = true;
    s.ship.applyDamage(4);
    if (!plan) s.advanceDay();
    return s.say(`The tow broke away from ${wreck.name}. The hull may still yield parts.`, false);
  }
  if (wreck.people) s.log(`${wreck.name} evacuated its remaining crew in lifeboats before the tow.`);
  wreck.people = 0;
  wreck.recovered = { day: s.day, saved: true, kind: 'tow' };
  s.salvageRegistry.prize = prizeFromWreck(s, wreck, plan?.to ?? s.ship.location, { from: plan?.from ?? null });
  if (!plan) s.advanceDay();
  return s.say(`${wreck.name} is in tow to ${short(s.salvageRegistry.prize.port)}. Clear the title before adding it to your fleet.`);
}

function officialPort(s, port) {
  return !systemById[port].wild && !Object.hasOwn(SHADOW_PORTS, port) && s.securityOf(port) >= 45 && !isHostile(s, port);
}

export function claimPort(s, prize, port) {
  return lawful(prize.kind) ? officialPort(s, port) && s.hasShipyard(port) : Object.hasOwn(SHADOW_PORTS, port) && !isHostile(s, port);
}

function recoveryYard(s, prize) {
  const visited = new Set([prize.port]);
  const queue = [{ port: prize.port, days: 0 }];
  for (const leg of queue) {
    if (claimPort(s, prize, leg.port)) return leg.days ? { ...leg, fee: 1200 + leg.days * 360 } : null;
    for (const port of systemById[leg.port].connectedSystems) {
      if (visited.has(port) || gateBetween(leg.port, port) || !laneOpen(s, leg.port, port) || !chartKnown(s, systemById[port].region)) continue;
      visited.add(port);
      queue.push({ port, days: leg.days + s.laneDays(systemById[leg.port], systemById[port]) });
    }
  }
  return null;
}

export function prizeView(s) {
  const prize = s.salvageRegistry.prize;
  const custody = s.salvageRegistry.custody.map((row) => custodyView(s, row));
  if (!prize) return { custody, prize: null };
  const berthed = !prize.from && prize.due === null;
  const at = berthed && !s.ship.travelPlan && s.ship.location === prize.port;
  const licensed = lawful(prize.kind);
  const fee = (licensed ? 8200 : 11600) + prize.hull * 40;
  const cap = operatorHullLimit(s.fleetCommand.chartered);
  const suitable = claimPort(s, prize, prize.port);
  const transfer = at && !suitable ? recoveryYard(s, prize) : null;
  const titleBlocker = !berthed ? 'Wait for the hull to reach its berth.' : !suitable ? licensed ? 'A lawful shipyard must register this claim.'
    : 'This is stolen property. Only an off-book berth will commission it.'
    : s.fleet.length + 1 >= cap ? `Your operator licence covers ${cap} ships.`
    : s.company.cash < fee ? `The title requires ${money(fee)} in cash.` : null;
  const blocker = !at ? 'Meet the hull at its berth first.' : titleBlocker;
  return { custody, prize: { ...prize, berthed, at, licensed, suitable, fee, transfer, blocker, titleBlocker,
    ...(prize.cutter ? { yard: cutterYardView(s, prize, { at, suitable, fee }) } : {}) } };
}

export function settlePrizes(s) {
  const prize = s.salvageRegistry.prize;
  settleCutterRefit(s, prize);
  if (prize?.from && !s.ship.travelPlan) {
    if (s.ship.location !== prize.port) prize.port = prize.from;
    prize.from = null;
    s.log(`${prize.name} is secured at ${short(prize.port)} pending a title decision.`);
  }
  if (prize?.due != null && s.day >= prize.due) {
    if(prize.delivery){
      const {units,good}=prize.delivery;
      if(units>0){
        const locker=s.fieldOps.prizes.find(p=>p.port===prize.port&&p.good===good);
        if(locker)locker.units+=units;
        else s.fieldOps.prizes.push({port:prize.port,good,units});
        s.fieldOps.stats.units+=units;
      }
      delete prize.delivery;
    }
    prize.from = null;
    prize.due = null;
    s.log(`${prize.name} is secured at ${short(prize.port)} pending a title decision.`);
  }
  if (s.ship.travelPlan || s.currentSystem.wild) return;
  const custody = s.salvageRegistry.custody;
  for (const row of [...custody]) {
    if (s.day < row.taken + safeCustodyDays) continue;
    s.log(`${formerCrew(row).name} was released at ${s.currentSystem.short} when the temporary custody period ended.`);
    custody.splice(custody.indexOf(row), 1);
  }
}

export function loadPrizeMemory(raw, day) {
  if (!validDay(raw?.day, day) || !knownPort(raw.from) || typeof raw.name !== 'string' || !raw.name) return null;
  return { day: raw.day, from: raw.from, name: raw.name.slice(0, 70), legalWork: raw.legalWork === true };
}

export function recoverPrize(s, action, id) {
  const blocked = s.guard();
  if (blocked) return blocked;
  if (['offer', 'release', 'handover'].includes(action)) return custodyAction(s, action, id);
  if (action === 'board' || action === 'tow') {
    const wreck = s.salvageRegistry.sites.find((site) => site.id === Number(id));
    return action === 'board' ? board(s, wreck) : takeTow(s, wreck);
  }
  const { prize } = prizeView(s);
  if (['register-cutter', 'refit-cutter', 'sell-cutter', 'commission-cutter'].includes(action)) {
    if (!prize?.yard || prize.id !== Number(id)) return s.say('Choose the captured cutter at its yard.', false);
    return cutterYardAction(s, prize, action);
  }
  const remote = action === 'claim-company' && prize?.licensed && prize?.recovery;
  if (!prize || (!prize.at && !remote)) return s.say('Meet the prize at its berth first.', false);
  if (action === 'abandon') {
    if (prize.cutter?.refitDue) return s.say('Let the booked refit finish before relinquishing the cutter.', false);
    s.salvageRegistry.prize = null;
    return s.say(`${prize.name} was released to the harbor master.`);
  }
  if (prize.cutter) return s.say('Register, refit, sell or commission the cutter from its yard card.', false);
  if (action === 'transfer' && prize.transfer && s.company.cash >= prize.transfer.fee) {
    s.company.cash -= prize.transfer.fee;
    bookFlagshipFinance(s, { otherExpense: prize.transfer.fee });
    const due = s.day + prize.transfer.days;
    Object.assign(s.salvageRegistry.prize, { port: prize.transfer.port, due });
    return s.say(`Recovery tug booked for ${short(prize.transfer.port)} by day ${due}.`);
  }
  const unavailable = remote ? prize.titleBlocker : prize.blocker;
  if ((!remote && action !== 'claim') || unavailable) return s.say(unavailable ?? 'Choose an available prize action.', false);
  const frame = ['freighter','transport'].includes(prize.kind) ? 'heavy' : ['trade-frigate', 'orthean-picket'].includes(prize.kind) ? 'medium' : 'light';
  const ship = buildShip({ design: { frame }, name: prize.name, registry: `${prize.licensed ? 'SR' : 'OFF'}-${prize.id}`,
    condition: clamp(Math.round((prize.hull + prize.drive) / 2), 30, 64), location: prize.port,
    ageYears: 14 + prize.id % 16, day: s.day });
  ship.integrity = ship.compartments.hull = clamp(prize.hull, 22, 75);
  ship.compartments.engines = clamp(prize.drive, 14, 64);
  if(prize.kind==='transport'){
    ship.integrity=ship.compartments.hull=prize.hull;
    ship.compartments.engines=prize.drive;
  }
  ship.fuel = Math.min(ship.fuel, 12);
  ship.prizeTitle = prize.licensed ? 'registered-salvage' : 'off-book';
  ship.shipValue = Math.round(ship.shipValue * (prize.licensed ? 0.57 : 0.39));
  if (prize.licensed && prize.recovery) ship.salvageAccount = { wreck: prize.id, scout: prize.recovery.scout, survey: prize.recovery.survey,
    tow: prize.recovery.tow, title: prize.fee, repair: 0, upkeep: 0, ...(prize.recovery.desk ? { desk: true } : {}) };
  const entry = addPrizeShip(s, ship, prize.fee, prize.licensed);
  if (!prize.licensed) recordRaid(s, prize.port, entry.id, 3);
  s.salvageRegistry.prize = null;
  const next = remote ? 'The yard can refit the hull for work or resale.' : 'Assign a crew and repair the drive.';
  return s.say(`${ship.name} joined your fleet for ${money(prize.fee)} under ${prize.licensed ? 'a lawful salvage title' : 'an off-book title'}. ${next}`);
}

export function loadSalvageRegistry(raw, day) {
  const board = newSalvageRegistry();
  const ids = new Set();
  for (const row of (Array.isArray(raw?.sites) ? raw.sites : []).slice(0, recent + securedLimit)) {
    if (!row || !validDay(row.id, 100000000) || ids.has(row.id) || !knownPort(row.from) || !knownPort(row.to)
      || typeof row.name !== 'string' || !validDay(row.day, day) || row.expires !== row.day + timeToDrift
      || row.from !== row.to && !systemById[row.from].connectedSystems.includes(row.to)
      || !validDay(row.parts, 25) || !validDay(row.metal, 25)) continue;
    const recovery = row.recovered;
    const recovered = recovery && validDay(recovery.day, day) && recovery.day >= row.day && recovery.day <= row.expires
      && ['lockers', 'machinery', 'tow', 'serial'].includes(recovery.kind) ? { day: recovery.day, saved: recovery.saved === true, kind: recovery.kind } : null;
    const kind = Object.hasOwn(labels, row.kind) ? row.kind : null;
    board.sites.push({ id: row.id, name: row.name.slice(0, 70), from: row.from, to: row.to, day: row.day, expires: row.expires,
      registered: kind ? !lawful(kind) : row.registered === true, kind, parts: row.parts, metal: row.metal, recovered,
      seed: validDay(row.seed, 0xffffffff) ? row.seed : null, hull: kind && validDay(row.hull, 100) ? row.hull : null,
      drive: Number.isInteger(row.drive) && row.drive >= 0 && row.drive <= 100 ? row.drive : 0,
      people: kind && !recovered && [1, 2].includes(row.people) ? row.people : 0, towFailed: row.towFailed === true,
      ...(kind === cutterKind ? { weapons: validDay(row.weapons, 100) || row.weapons === 0 ? row.weapons : 45,
        capture: validDay(row.capture, 1e9) ? row.capture : null, people: 0 } : {}),
      survey: typeof row.survey?.scout === 'string' && Number.isSafeInteger(row.survey.cost) && row.survey.cost >= 0
        ? { scout: row.survey.scout.slice(0, 80), cost: Math.min(1e8, row.survey.cost) } : null });
    ids.add(row.id);
    board.next = Math.max(board.next, row.id + 1);
  }
  const takenIds = new Set();
  for (const row of (Array.isArray(raw?.custody) ? raw.custody : []).slice(0, holdingLimit)) {
    if (!/^(?:\d+|CR-\d+)-[12]$/.test(row?.id) || takenIds.has(row.id) || !validDay(row.seed, 0x7fffffff) || !validDay(row.taken, day)
      || !knownPort(row.from) || !Object.hasOwn(labels, row.kind) || typeof row.name !== 'string') continue;
    takenIds.add(row.id);
    board.custody.push({ id: row.id, seed: row.seed, from: row.from, name: row.name.slice(0, 70), kind: row.kind, taken: row.taken, refused: row.refused === true });
  }
  const prize = raw?.prize;
  if (validDay(prize?.id, 100000000) && typeof prize.name === 'string' && Object.hasOwn(labels, prize.kind)
    && validDay(prize.taken, day) && knownPort(prize.port) && validDay(prize.hull, 100) && Number.isInteger(prize.drive)
    && prize.drive >= 0 && prize.drive <= 100) {
    const from = knownPort(prize.from) && systemById[prize.from].connectedSystems.includes(prize.port) ? prize.from : null;
    board.prize = { id: prize.id, name: prize.name.slice(0, 70), kind: prize.kind, port: prize.port, from,
      taken: prize.taken, hull: prize.hull, drive: prize.drive, due: !from && validDay(prize.due, day + 365) && prize.due > day ? prize.due : null };
    if (prize.recovery && ['survey', 'tow'].every((key) => Number.isSafeInteger(prize.recovery[key]) && prize.recovery[key] >= 0)) {
      board.prize.recovery = { scout: String(prize.recovery.scout ?? '').slice(0, 80),
        survey: Math.min(1e8, prize.recovery.survey), tow: Math.min(1e8, prize.recovery.tow), ...(prize.recovery.desk ? { desk: true } : {}) };
    }
    const d=prize.delivery;
    if(prize.kind==='transport'&&board.prize.due&&['fly','tow'].includes(d?.mode)
      &&['ore','food','water','medicine','parts'].includes(d.good)&&Number.isInteger(d.units)&&d.units>=0&&d.units<=36)
      board.prize.delivery={mode:d.mode,units:d.units,good:d.good};
    if (prize.kind === cutterKind) board.prize.cutter = loadCutterYard(prize.cutter, day);
    board.next = Math.max(board.next, prize.id + 1);
  }
  if (validDay(raw?.next, 100000000)) board.next = Math.max(board.next, raw.next);
  return board;
}
