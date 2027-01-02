import {sanitizeShipName} from './ShipBuilder.js';
// The Derelict (v3.1): the story start's goal. A Petrel-class ship in a
// decaying orbit near Hollow Drift. Buy parts, put a work party aboard,
// repair the systems she needs to fly, crew her and bring her home before the
// orbit decays. Rescue her and she's your flagship, with the skiff in her
// hangar. Run out of time (or give up) and she's scrap.
import { formatTallies } from '../currency.js';
import Ship from './Ship.js';
import { DERELICT_RULES as R, DERELICT_SYSTEMS, SYSTEM_ORDER, DERELICT_SALVAGE, PETREL, SKIFF, LOG_FRAGMENTS, DERELICT_LORE } from '../data/derelict.js';
import { systemById } from '../data/systems.js';
import { POSTS } from '../data/officers.js';
import { initialBay } from './Hangar.js';
import { recordWageClaim } from './WageArrears.js';
import { recordDeparture } from './CrewDepartures.js';
import {COMPANY_SITE} from '../data/companyDevelopment.js';
import { serviceBlocker } from './HullLifecycle.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const STATUSES = ['adrift', 'rescued', 'lost', 'scrapped'];

export function createDerelict({ difficulty = 'normal', day = 1, skiffName = SKIFF.defaultName }) {
  return {
    status: 'adrift',
    deorbitDay: day + (R.timer[difficulty] ?? R.timer.normal),
    boosted: false,
    warned: [],
    systems: Object.fromEntries(Object.keys(DERELICT_SYSTEMS).map((k) => [k, { parts: false, work: 0 }])),
    salvage: Object.fromEntries(Object.keys(DERELICT_SALVAGE).map((k) => [k, 'aboard'])),
    crew: [],
    fragments: [],
    nextFragmentDay: null,
    partsSpent: 0,
    skiffName,
    endedDay: null
  };
}

export const isAdrift = (s) => s.derelict?.status === 'adrift';
export const daysLeft = (s) => (isAdrift(s) ? Math.max(0, s.derelict.deorbitDay - s.day) : 0);
const atSite = (s) => !s.ship.travelPlan && s.ship.location === R.station;
const siteName = () => systemById[R.station].short;
export const systemDone = (s, key) => (s.derelict?.systems?.[key]?.work ?? 0) >= DERELICT_SYSTEMS[key].work;
export const requiredLeft = (s) => Object.keys(DERELICT_SYSTEMS).filter((k) => DERELICT_SYSTEMS[k].required && !systemDone(s, k));
export const totalCrew = (s) => s.company.crew.length + (s.derelict?.crew?.length ?? 0);
export const partyWages = (s) => (isAdrift(s) ? s.derelict.crew.reduce((a, c) => a + c.wage, 0) : 0);

// ------------------------------------------------------------ parts

// Parts sell at Hollow Drift (full price) and at any shipyard (cheaper,
// shipped out on the next tug). Nowhere else.
export function partsPrice(s, key) {
  const sys = DERELICT_SYSTEMS[key];
  if (!sys) return null;
  const yard = !s.ship.travelPlan && systemById[s.ship.location]?.yard;
  const recovery = sys.required && s.setupChoices?.tiered ? R.recoveryPartsRate[s.difficulty] ?? R.recoveryPartsRate.normal : 1;
  return Math.round(sys.parts * recovery * (yard ? R.yardPartsDiscount : 1));
}

export function recoveryForecast(s) {
  const needed = requiredLeft(s);
  const parts = needed.filter((key) => !s.derelict.systems[key].parts)
    .reduce((total, key) => total + partsPrice(s, key), 0);
  const work = needed.reduce((total, key) => total + DERELICT_SYSTEMS[key].work - s.derelict.systems[key].work, 0);
  const rate = workforce(s);
  const days = !work ? 0 : rate ? Math.ceil(work / rate) : null;
  const wages = s.dailyWages + s.derelict.crew.reduce((sum, c) => sum + (c.shipWage ?? c.wage), 0);
  const cash = atSite(s) && days !== null ? s.company.cash - parts - s.getMetrics().dailyBurn * days : null;
  return { parts, work, rate, days, cash, wages, missing: Math.max(0, R.crewToFly - totalCrew(s)) };
}

export function partsBlocker(s, key) {
  if (!isAdrift(s)) return 'She is not adrift any more.';
  const sys = DERELICT_SYSTEMS[key];
  if (!sys) return 'Unknown system.';
  if (s.derelict.systems[key].parts) return 'Parts already aboard.';
  if (s.ship.travelPlan) return 'Dock first.';
  if (!atSite(s) && !systemById[s.ship.location]?.yard) return `Parts sell at ${siteName()} and at shipyards.`;
  const price = partsPrice(s, key);
  if (s.company.cash < price) return `Needs ${formatTallies(price)}.`;
  return null;
}

export function buyParts(s, key) {
  const blocker = partsBlocker(s, key);
  if (blocker) return { ok: false, message: blocker };
  const price = partsPrice(s, key);
  s.company.cash -= price;
  s.trackFinance({ repair: price });
  s.derelict.systems[key].parts = true;
  s.derelict.partsSpent += price;
  const where = atSite(s) ? 'ferried across from the Drift' : `shipped out from ${systemById[s.ship.location].short}`;
  return { ok: true, message: `${DERELICT_SYSTEMS[key].name} parts bought for ${formatTallies(price)}, ${where}.` };
}

// ------------------------------------------------------------ the work party

export function partyBlocker(s) {
  if (!isAdrift(s)) return 'She is not adrift any more.';
  if (!atSite(s)) return `The work party signs on at ${siteName()}.`;
  if (s.derelict.crew.length >= R.partyMax) return `Only ${R.partyMax} emergency bunks aboard her.`;
  return null;
}

// Hire a recruit straight onto the work party, for a little less than
// ship's pay: they're working a wreck in orbit, not flying contracts.
export function hireToParty(s, index) {
  const blocker = partyBlocker(s);
  if (blocker) return { ok: false, message: blocker };
  const c = s.company.availableCrew[index];
  if (!c) return { ok: false, message: 'Candidate no longer available.' };
  if (c.characterId || c.rescueMemory) return { ok: false, message: `${c.name} wants to fly with you, not sit on a wreck. Hire them onto the skiff.` };
  const wage = Math.max(55, Math.round(c.wage * R.partyWageShare));
  if (s.company.cash < wage) return { ok: false, message: `Can't cover ${c.name}'s ${formatTallies(wage)} signing bonus.` };
  s.company.availableCrew.splice(index, 1);
  c.shipWage = c.wage;
  c.wage = wage;
  c.baseWage = wage;
  c.joinedDay = s.day;
  s.company.cash -= wage;
  s.trackFinance({ otherExpense: wage });
  s.derelict.crew.push(c);
  s.stats.hires += 1;
  return { ok: true, message: `${c.name} signs on to the work party at ${formatTallies(wage)}/day and takes the shuttle over.` };
}

export function sendBlocker(s, c) {
  if (!isAdrift(s)) return 'She is not adrift any more.';
  if (!atSite(s)) return `Dock at ${siteName()} first.`;
  if (!c) return 'Crew member not found.';
  if (c.isFounder) return 'You stay with the skiff: someone has to earn the money.';
  if (s.ship.captain === c) return 'The captain stays aboard.';
  if (s.derelict.crew.length >= R.partyMax) return `Only ${R.partyMax} emergency bunks aboard her.`;
  if (s.company.crew.length - 1 < (s.ship.minCrew ?? 1)) return `The skiff needs ${s.ship.minCrew} aboard to fly.`;
  return null;
}

// Move one of the skiff's crew over to the work party.
export function sendToParty(s, index) {
  const c = s.company.crew[index];
  const blocker = sendBlocker(s, c);
  if (blocker) return { ok: false, message: blocker };
  s.company.crew.splice(index, 1);
  c.post = null;
  s.derelict.crew.push(c);
  s.ship.crewCount = s.company.crew.length;
  return { ok: true, message: `${c.name} crosses to the derelict with a tool roll and a week of rations.` };
}

export function reservesLastBunk(s) {
  return isAdrift(s) && s.company.crew.length >= s.ship.maxCrew - 1 && s.derelict.crew.some((c) => c.isPartner);
}

export function bringBlocker(s, c) {
  if (!isAdrift(s)) return 'She is not adrift any more.';
  if (!atSite(s)) return `Dock at ${siteName()} first.`;
  if (!c) return 'Not found.';
  if (s.company.crew.length >= s.ship.maxCrew) return 'Every bunk on the skiff is taken.';
  if (!c.isPartner && reservesLastBunk(s)) return 'The last bunk is reserved for your co-owner.';
  return null;
}

function restoreShipWage(person) {
  if (Number.isSafeInteger(person.shipWage) && person.shipWage > 0) {
    person.baseWage = person.wage = person.shipWage;
    delete person.shipWage;
  }
}

function leaveParty(s, person, reason) {
  recordWageClaim(s, person);
  restoreShipWage(person);
  recordDeparture(s, person, { name: 'Wreck work party', location: R.station }, reason);
}

function joinShip(s, person) {
  restoreShipWage(person);
  s.company.crew.push(person);
}

export function bringAboard(s, index) {
  const c = s.derelict?.crew?.[index];
  const blocker = bringBlocker(s, c);
  if (blocker) return { ok: false, message: blocker };
  s.derelict.crew.splice(index, 1);
  joinShip(s, c);
  s.ship.crewCount = s.company.crew.length;
  return { ok: true, message: `${c.name} comes back aboard the ${s.ship.name}.` };
}

// Pay a hand off: two days' wages and they go back to the Drift.
export function releaseFromParty(s, index) {
  const c = s.derelict?.crew?.[index];
  if (!isAdrift(s) || !c) return { ok: false, message: 'Not found.' };
  if (!atSite(s)) return { ok: false, message: `Dock at ${siteName()} first.` };
  if (c.isPartner) return { ok: false, message: 'Your co-owner can come back aboard or stay with the work party.' };
  const pay = c.wage * 2;
  s.derelict.crew.splice(index, 1);
  leaveParty(s, c, 'released');
  s.company.cash -= pay;
  s.trackFinance({ wages: pay });
  return { ok: true, message: `${c.name} takes two days' pay (${formatTallies(pay)}) and goes back to the Drift.` };
}

// ------------------------------------------------------------ daily work

const handPoints = (c) => (c.isFit ? Math.max(0.3, c.effectiveSkill('engineering') / 50) * R.workPerHand : 0);

// Compare one extra worker using the posted signing price, day rate and current skill.
export function partyEstimate(s, c) {
  if (partyBlocker(s) || c.characterId || c.rescueMemory || !c.isFit) return null;
  const { work, parts } = recoveryForecast(s);
  if (!work) return null;
  const wage = Math.max(55, Math.round(c.wage * R.partyWageShare));
  const days = Math.ceil(work / workforce(s, c));
  const cash = s.company.cash - wage - parts - (s.getMetrics().dailyBurn + wage) * days;
  return { days, cash, wage };
}

// Work points a day: the party, plus your own crew while you're docked at the Drift.
export function workforce(s, extra = null) {
  if (!isAdrift(s)) return 0;
  const party = s.derelict.crew.reduce((a, c) => a + handPoints(c), extra ? handPoints(extra) : 0);
  const skiff = atSite(s) ? s.company.crew.reduce((a, c) => a + handPoints(c), 0) * R.skiffCrewShare : 0;
  return Math.round((party + skiff) * 10) / 10;
}

// The system the party is working on: the first in order with parts aboard.
export function currentJob(s) {
  if (!isAdrift(s)) return null;
  return SYSTEM_ORDER.find((k) => s.derelict.systems[k].parts && !systemDone(s, k)) ?? null;
}

export function derelictDay(s) {
  const d = s.derelict;
  if (d?.status === 'rescued') { revealFragments(s); return; }
  if (!isAdrift(s)) return;
  // Day labourers don't work for nothing: while the company is in the red,
  // the best-paid hand in the party walks off, one a day.
  if (s.company.cash < 0 && d.crew.some((c) => !c.isPartner && c.wage > 0)) {
    const i = d.crew.reduce((best, c, k) => !c.isPartner && c.wage > (d.crew[best]?.wage ?? 0) ? k : best, -1);
    const [gone] = d.crew.splice(i, 1);
    leaveParty(s, gone, 'arrears');
    s.log(`${gone.name} hasn't been paid and takes the next shuttle back to ${siteName()}.`);
  }
  // The party gets tired and a bit down working a cold wreck, and rests in between.
  d.crew.forEach((c) => {
    c.fatigue = clamp(c.fatigue + (currentJob(s) ? 2 : -4));
    if (c.fatigue >= 70) c.fatigue = clamp(c.fatigue - 25);
    if (c.injuredDays > 0) c.injuredDays -= 1;
  });
  let points = workforce(s);
  while (points > 0) {
    const key = currentJob(s);
    if (!key) break;
    const sys = d.systems[key];
    const need = DERELICT_SYSTEMS[key].work - sys.work;
    const done = Math.min(need, points);
    sys.work = Math.round((sys.work + done) * 10) / 10;
    points = Math.round((points - done) * 10) / 10;
    if (systemDone(s, key)) finishSystem(s, key);
  }
  revealFragments(s);
  const left = daysLeft(s);
  R.warnDays.forEach((w) => {
    if (left === w && !d.warned.includes(w)) {
      d.warned.push(w);
      s.say(`The derelict: ${w} day${w === 1 ? '' : 's'} until her orbit decays.${requiredLeft(s).length ? ` Still to repair: ${requiredLeft(s).map((k) => DERELICT_SYSTEMS[k].name.toLowerCase()).join(', ')}.` : ' Everything she needs works: fly her home.'}`, false);
    }
  });
  if (left <= 0) deorbit(s);
}

function finishSystem(s, key) {
  const d = s.derelict;
  s.log(`Derelict: ${DERELICT_SYSTEMS[key].name} working again.`);
  if (key === 'drive' && !d.boosted) {
    d.boosted = true;
    d.deorbitDay += R.orbitBoostDays;
    s.log(`One long burn on the old thrusters raises her orbit: ${R.orbitBoostDays} more days.`);
  }
  if (key === 'computer') {
    d.nextFragmentDay = s.day;
    s.log('The main computer boots. Almost everything is scrubbed, but not quite everything.');
  }
}

// One recovered log every few days once the computer runs.
function revealFragments(s) {
  const d = s.derelict;
  if (d.nextFragmentDay == null || s.day < d.nextFragmentDay) return;
  const next = availableFragments(s).find((f) => !d.fragments.includes(f.id));
  if (!next) { d.nextFragmentDay = null; return; }
  d.fragments.push(next.id);
  d.nextFragmentDay = s.day + R.fragmentEveryDays;
  s.log(`Recovered log: ${next.title}. "${next.text}"`);
}

export const availableFragments = (s) => LOG_FRAGMENTS.filter((f) => f.source === 'computer' || (f.source === 'suite' && s.derelict?.salvage?.surveySuite !== 'sold'));
export const recoveredLogs = (s) => (s.derelict?.fragments ?? []).map((id) => LOG_FRAGMENTS.find((f) => f.id === id)).filter(Boolean);

// ------------------------------------------------------------ salvage

export function sellBlocker(s, key) {
  if (!isAdrift(s)) return 'She is not adrift any more.';
  if (!DERELICT_SALVAGE[key]) return 'Unknown item.';
  if (s.derelict.salvage[key] !== 'aboard') return 'Already sold.';
  if (!atSite(s)) return `Buyers come out from ${siteName()}: dock there.`;
  return null;
}

export function sellSalvage(s, key) {
  const blocker = sellBlocker(s, key);
  if (blocker) return { ok: false, message: blocker };
  const item = DERELICT_SALVAGE[key];
  s.derelict.salvage[key] = 'sold';
  s.company.cash += item.value;
  s.trackFinance({ income: item.value });
  return { ok: true, message: `Sold the ${item.name.toLowerCase()} to a Drift dealer for ${formatTallies(item.value)}.` };
}

// ------------------------------------------------------------ the end of it

export function rescueBlocker(s) {
  if (!isAdrift(s)) return 'She is not adrift.';
  if (s.comeback?.lease) return 'Buy the rental before stowing it in the hangar.';
  if (!atSite(s)) return `Dock at ${siteName()} first.`;
  if (s.ship.activeContract) return 'Finish your contract first.';
  if (serviceBlocker(s.ship)) return serviceBlocker(s.ship);
  const left = requiredLeft(s);
  if (left.length) return `Still to repair: ${left.map((k) => DERELICT_SYSTEMS[k].name.toLowerCase()).join(', ')}.`;
  if (totalCrew(s) < R.crewToFly) return `It takes ${R.crewToFly} people to fly her: you have ${totalCrew(s)} between the skiff and the work party.`;
  return null;
}

// Fly her home: she becomes the flagship and the skiff goes in her hangar.
export function rescue(s, name = '') {
  const blocker = rescueBlocker(s);
  if (blocker) return { ok: false, message: blocker };
  const d = s.derelict;
  const skiff = s.ship;
  const chosen = sanitizeShipName(String(name), '');
  if (String(name).trim() && !chosen) return {ok:false,message:'Use letters or numbers for your ship’s name.'};
  const ship = buildPetrel(s, skiff);
  if (chosen) {
    ship.name = chosen;
    ship.historyLog.unshift('Day '+s.day+' · First registered by this crew as '+chosen+'.');
  }
  s.company.fleet[0] = ship;
  s.ship = ship;
  d.registry = ship.registry;
  d.crew.forEach((c) => joinShip(s, c));
  d.crew = [];
  ship.crewCount = s.company.crew.length;
  d.status = 'rescued';
  d.endedDay = s.day;
  s.stats.shipsOwned = (s.stats.shipsOwned ?? 1) + 1;
  s.stats.missionsOnEarlierShips = s.stats.missionsSucceeded + s.stats.missionsPartial + s.stats.missionsFailed;
  s.log(`${s.company.crew.length} of you take her out of Tessel's orbit. The ${skiff.name} rides home in her hangar.`);
  return { ok: true, message: `She flies. ${chosen ? chosen + " is yours." : "Register a name in Ship whenever you’re ready."}` };
}

export function buildPetrel(s, skiff) {
  const d = s.derelict;
  const t = PETREL;
  const ship = new Ship({ name: 'Unregistered cruiser', fuel: R.recoveryFuel, fuelCapacity: t.fuelCapacity, dailyFuelConsumption: t.dailyFuel, location: skiff.location });
  const quirks = [...t.quirks];
  if (d.salvage.surveySuite !== 'sold') quirks.push(DERELICT_SALVAGE.surveySuite.quirk);
  if (!systemDone(s, 'computer')) quirks.push('Main computer down');
  Object.assign(ship, {
    registry: `HD-R-${s.rng.int(100, 999)}`, hullClass: t.hullClass, templateId: t.templateId, role: t.role,
    minCrew: t.minCrew, maxCrew: t.maxCrew, optimalCrew: t.optimalCrew, cargoCapacity: t.cargoCapacity, utilitySlots: t.utilitySlots,
    shipValue: t.shipValue, contractScale: t.contractScale, quirks, acquiredDay: s.day, jumps: 0,
    hangar: initialBay(skiff, s.day),
    ...(skiff.boardingKit ? { boardingKit: { ...skiff.boardingKit } } : {}),
    historyLog: [`Day ${s.day}: Brought out of orbit round ${DERELICT_LORE.moon} after ${DERELICT_LORE.yearsAgo} years adrift. The ${skiff.name} is in her hangar.`]
  });
  const comps = { ...t.compartments };
  Object.entries(DERELICT_SYSTEMS).forEach(([key, sys]) => {
    if (systemDone(s, key)) comps[sys.compartment] = 70 + s.rng.int(0, 8);
  });
  if (!systemDone(s, 'computer')) comps.bridge = 46;
  ['reactor', 'engines', 'lifeSupport', 'hull'].forEach((k) => { if (!comps[k]) comps[k] = 50; });
  if (d.salvage.surveySuite !== 'sold') comps.sensors = 84;
  if (d.salvage.labStores !== 'sold') comps.medicalBay = 76;
  ship.compartments = comps;
  ship.integrity = comps.hull;
  if (s.setupChoices?.tiered) ship.design = {
    frame: 'petrel', bridge: 'standard', reactor: 'standard', drive: 'standard', hold: 'standard', armor: 'standard',
    sensors: d.salvage.surveySuite === 'sold' ? 'basic' : 'nav', hardpoints: 'light', mission: 'empty', quarters: 'standard'
  };
  ship.assignCaptain(skiff.captain);
  return ship;
}

// After the rescue: restore the main computer at any shipyard.
export function computerBlocker(s) {
  if (s.derelict?.status !== 'rescued' || s.ship.templateId !== 'petrel'
    || (s.derelict.registry && s.derelict.registry !== s.ship.registry)) return 'Only aboard the rescued Petrel.';
  if (serviceBlocker(s.ship)) return serviceBlocker(s.ship);
  if (s.ship.activeContract) return 'Finish your contract first.';
  if (systemDone(s, 'computer')) return 'The main computer is running.';
  if (s.ship.travelPlan || !s.hasShipyard()) return 'A shipyard can do it.';
  const price = DERELICT_SYSTEMS.computer.parts;
  if (s.company.cash < price) return `Needs ${formatTallies(price)}.`;
  return null;
}

export function restoreComputer(s) {
  const blocker = computerBlocker(s);
  if (blocker) return { ok: false, message: blocker };
  const price = DERELICT_SYSTEMS.computer.parts;
  s.company.cash -= price;
  s.trackFinance({ repair: price });
  s.derelict.registry = s.ship.registry;
  s.ship.yardWork = { kind: 'petrel-computer', registry: s.ship.registry, port: s.ship.location, readyDay: s.day + R.computerDays };
  return { ok: true, message: `Main computer booked for ${formatTallies(price)}. Ready day ${s.ship.yardWork.readyDay}.` };
}

export function finishComputer(s, ship) {
  if (ship !== s.ship || ship.templateId !== 'petrel' || s.derelict?.status !== 'rescued'
    || s.derelict.registry !== ship.registry || ship.yardWork.registry !== ship.registry) return;
  s.derelict.systems.computer = { parts: true, work: DERELICT_SYSTEMS.computer.work };
  s.ship.quirks = s.ship.quirks.filter((q) => q !== 'Main computer down');
  s.ship.compartments.bridge = Math.max(s.ship.compartments.bridge, 78);
  s.derelict.nextFragmentDay = s.day;
  s.log('The yard brings her main computer back up. Almost everything is scrubbed, but not quite everything.');
}

// What the parts and the hull fetch as scrap.
export function scrapValue(s, kind = 'strip') {
  const rule = kind === 'deorbit' ? R.scrapAtDeorbit : R.stripNow;
  return Math.round(rule.base + (s.derelict?.partsSpent ?? 0) * rule.partsShare);
}

export function stripBlocker(s) {
  if (!isAdrift(s)) return 'She is not adrift.';
  if (!atSite(s)) return `Dock at ${siteName()} first.`;
  return null;
}

// Give up on her: strip what's worth taking and sell it at the Drift.
export function strip(s) {
  const blocker = stripBlocker(s);
  if (blocker) return { ok: false, message: blocker };
  const value = scrapValue(s, 'strip');
  endDerelict(s, 'scrapped', value);
  return { ok: true, message: `You strip her and sell what's worth taking: ${formatTallies(value)}. The ${s.ship.name} is the whole company now.` };
}

// Out of time: the party gets off with what they can carry.
function deorbit(s) {
  const value = scrapValue(s, 'deorbit');
  endDerelict(s, 'lost', value);
  s.say(`Her orbit decays. The work party gets off with what they can carry, worth ${formatTallies(value)} as scrap, and watches her burn into ${DERELICT_LORE.gasGiant}. The ${s.ship.name} is the whole company now.`, false);
}

export function evacuationPlan(s) {
  const d = s.derelict;
  let displaced = -1;
  // Reserve a place for the co-owner even if every skiff bunk filled while they worked.
  const party = [...d.crew];
  if (party.some((c) => c.isPartner) && s.company.crew.length >= s.ship.maxCrew) {
    const index = s.company.crew.findLastIndex((c) => !c.isFounder && !c.isPartner && c !== s.ship.captain);
    if (index >= 0) {
      displaced = index;
      party.push(s.company.crew[index]);
    }
  }
  party.sort((a, b) => Number(!!b.isPartner) - Number(!!a.isPartner));
  const spaces = Math.max(0, s.ship.maxCrew - s.company.crew.length + Number(displaced >= 0));
  const released = party.slice(spaces);
  const severance = released.reduce((sum, c) => sum + c.wage * s.severanceDays(c), 0);
  return { displaced, returning: party.slice(0, spaces), released, severance };
}

function endDerelict(s, status, value) {
  const d = s.derelict;
  const { displaced, returning, released, severance } = evacuationPlan(s);
  s.company.cash += value - severance;
  s.trackFinance({ income: value, wages: severance });
  if (displaced >= 0) s.company.crew.splice(displaced, 1);
  returning.forEach((person) => joinShip(s, person));
  released.forEach((person) => leaveParty(s, person, 'released'));
  if (returning.length) s.log(returning.map((c) => c.name).join(', ') + ' came back aboard.');
  if (released.length) s.log(released.map((c) => c.name).join(', ') + " took three days' pay and stayed at the Drift.");
  d.crew = [];
  s.ship.crewCount = s.company.crew.length;
  d.status = status;
  d.endedDay = s.day;
  d.scrapValue = value;
  if (s.status === 'playing') s.status = 'freeplay';
}

// ------------------------------------------------------------ the best friend

export function placeFriend(s, friend, specialty) {
  const post = POSTS[specialty?.post] ? specialty.post : null;
  if (post) { friend.post = post; friend.postDays = { [post]: 0 }; }
}

// ------------------------------------------------------------ save / load

export function serializeDerelict(s) {
  if (!s.derelict) return null;
  return JSON.parse(JSON.stringify(s.derelict));
}

// The core stays with the original hull. A yard can read its data
// while the ship is away. Benefits start only after the review date.
export const whalomStages=[
  {name:'Recover the phase governor',price:9600,days:28,effect:'Save 1 unit of cruise fuel per day.'},
  {name:'Translate the drive tables',price:48000,days:180,effect:'Increase cruise speed by 8%.'},
  {name:'Restore the mass balancer',price:165000,days:365,effect:'Save a second unit of cruise fuel per day.'}
];
export function whalomLevel(s){
  const d=s.derelict;
  if(!d?.core || d.status!=='rescued' || !d.registry || d.registry!==s.ship.registry ||
    s.ship.templateId!=='petrel' || !systemDone(s,'computer'))return 0;
  return d.core.stage-Number(d.core.due>s.day);
}
const witnessPort='iron-choir-keel';
export const account='“We cut every running light. Then those ships turned around for the last four lifeboats. I remember the drive pulses. Here, you have the timing marks upside down.” — Drom Toruk, Tikah dockworker';
export function hearWitness(s){
  const stop=s.guard();
  if(stop)return stop;
  const view=coreView(s);
  if(!view?.canListen)return s.say('Meet Drom at Bent Keel Yard aboard the recovered cruiser.',false);
  s.derelict.witnessDay=s.day;
  s.log(account);
  return s.say(account);
}
export function coreView(s){
  const d=s.derelict;
  if(d?.status!=='rescued' || !d.registry || d.registry!==s.ship.registry || s.ship.templateId!=='petrel')return null;
  const level=whalomLevel(s);
  const canListen=d.witnessDay==null && !s.ship.travelPlan && s.ship.location===witnessPort;
  const steps=whalomStages.map((row,i)=>i===1&&d.witnessDay!=null&&!(d.core?.stage>=2)
    ? {...row,price:row.price-12000} : row);
  const step=steps[level];
  const blocker=!systemDone(s,'computer')?'Restore the main computer.':
    !step?'Research complete.':d.core?.due>s.day?'Research due day '+d.core.due:
    serviceBlocker(s.ship) || (s.ship.travelPlan || !s.hasShipyard() || s.ship.activeContract?'Dock free of contracts at a shipyard.':
    level>0&&!s.activeCrew().some(c=>c.attributes.engineering>=55)?'Requires an active engineer with 55 skill.':
    level===2&&!Object.values(s.outposts.projects).some(p=>p.station?.opened&&p.online)&&!s.ownShipyardOnline(COMPANY_SITE.port)?
      'Bring a frontier station or the Kiln yard online.':s.company.cash<step.price?'Insufficient funds.':null);
  return {level,step,steps,blocker,canListen};
}
export function studyCore(s){
  const stop=s.guard();
  if(stop)return stop;
  const view=coreView(s);
  if(!view||view.blocker)return s.say(view?.blocker??'Return to the rescued ship.',false);
  const {level,step}=view;
  s.company.cash-=step.price;
  s.trackFinance({otherExpense:step.price});
  s.derelict.core={stage:level+1,due:s.day+step.days};
  return s.say(step.name+' · review due day '+s.derelict.core.due+'. You can keep flying.');
}

export function loadDerelict(s, raw, toCrew) {
  if (!raw) { s.derelict = null; return; }
  s.derelict = { ...raw, crew: (raw.crew ?? []).map(toCrew) };
  if(raw.status!=='rescued'||!Number.isSafeInteger(raw.witnessDay)||raw.witnessDay<(raw.endedDay??0)||raw.witnessDay>s.day)
    delete s.derelict.witnessDay;
  const core=raw.core;
  delete s.derelict.core;
  if(raw.status==='rescued'&&raw.registry&&Number.isSafeInteger(core?.stage)&&core.stage>=1&&core.stage<=3&&
    Number.isSafeInteger(core.due)&&core.due>=(raw.endedDay??1)+whalomStages.slice(0,core.stage).reduce((a,r)=>a+r.days,0)&&
    core.due<=s.day+whalomStages[core.stage-1].days)s.derelict.core={stage:core.stage,due:core.due};
  for (const person of s.derelict.crew) {
    if (!Number.isSafeInteger(person.shipWage) || person.shipWage < person.wage || person.shipWage > 100000 || person.isPartner) {
      delete person.shipWage;
    }
  }
}
