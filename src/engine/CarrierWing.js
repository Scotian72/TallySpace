import { DECK_RULES, smallCraftOf } from '../data/smallCraft.js';
import { laneDays, systemById } from '../data/systems.js';
import { isGateLane } from './Regions.js';
import { openNeighbours } from './Reach.js';
import { supportsPoweredEquipment } from './ShipPower.js';
import { serviceBlocker } from './HullLifecycle.js';
import { dropLostRack, sortieReadiness } from './Hangar.js';
import { collectWingPods, wingPodCount } from './CrewDisasters.js';
import { canMeasure, recordSurveyJob } from './SurveyCharts.js';
import { lanePlaces, placeName } from './Course.js';

const posts = { chief: { name: 'Deck chief', skill: 52 }, technician: { name: 'Deck technician', skill: 42 } };
const labels = { screen: 'Flint screen', scout: 'Gull scout', rescue: 'Gull rescue' };
const burn = 5;
const landingFuel = 1;
const reserve = 5;
const rescueCapacity = 2;
const maxLeg = 2;
const intelDays = 7;
const short = (port) => systemById[port]?.short ?? 'Unknown berth';
const known = (port) => Object.hasOwn(systemById, port);
const isBetween = (a, b, from, to) => (a === from && b === to) || (b === from && a === to);
const isCapital = (ship) => ship?.design?.frame === 'carrier' && ship.hangar;
const home = (s) => s.deckOwner ?? s;
const rack = (ship, id) => ship.hangar?.craft?.find((item) => item.id === id);
const flights = (ship) => isCapital(ship) ? ship.hangar.craft.filter((item) => item.wing) : [];
const member = (s, name) => s.company.crew.find((person) => person.name === name);
const wingCrew = (s, item) => Object.values(item.roles).map((name) => member(s, name)).filter(Boolean);
const away = (ship) => new Set(flights(ship).flatMap(({ roles }) => Object.values(roles)));
const ready = (person) => person?.isFit && person.fatigue < 90;
const hasPost = (ship, name) => Boolean(name && Object.values(ship.hangar?.deck ?? {}).includes(name));

export const wingDepartureBlocker = (ship) => flights(ship).length ? 'Recover the local wing before moving the carrier.' : null;
export const isAirborne = (ship, name) => flights(ship).some(({ roles }) => Object.values(roles).includes(name));
export const wingPostingBlocker = (ship, name) => isAirborne(ship, name) || (flights(ship).length && hasPost(ship, name))
  ? 'Recover the wing before changing that crew member’s posting.' : null;
export const hasDeckPost = hasPost;

function crewBlocker(s, role, name) {
  const person = member(s, name);
  if (!ready(person) || person.isFounder || person.isPartner || person === s.ship.captain) return 'Needs a fit, rested crew member off command duty.';
  if (person.attributes.engineering < posts[role].skill) return `Needs ${posts[role].skill} engineering.`;
  if (Object.entries(s.ship.hangar.deck ?? {}).some(([key, assigned]) => key !== role && assigned === name)) return 'Already on the other deck post.';
  if (s.ship.hangar.craft.some((item) => Object.values(item.roles).includes(name))) return 'Already assigned to a flight seat.';
  return null;
}

export function staffFlightDeck(s, role, name) {
  if (!isCapital(s.ship) || !Object.hasOwn(posts, role)) return s.say('Choose a capital carrier deck post.', false);
  if (!name && flights(s.ship).length) return s.say('Keep a crew member on each deck post until the wing has landed.', false);
  const blocker = name && crewBlocker(s, role, name);
  if (blocker) return s.say(blocker, false);
  s.ship.hangar.deck ??= {};
  s.ship.hangar.deck[role] = name || null;
  return s.say(`${posts[role].name}: ${name || 'post cleared'}.`);
}

export function capitalDeckBlocker(s) {
  if (!isCapital(s.ship)) return null;
  if ((s.ship.compartments.reactor ?? 0) < 35 || !supportsPoweredEquipment(s.ship) || (s.ship.compartments.engineeringBay ?? 0) < DECK_RULES.minBayCondition) {
    return 'Flight deck needs reactor power and a working engineering bay.';
  }
  for (const [role, { name }] of Object.entries(posts)) {
    if (crewBlocker(s, role, s.ship.hangar.deck?.[role])) return `Assign a qualified, fit ${name.toLowerCase()} to run launches and recoveries.`;
  }
  return null;
}

function hosts(s) {
  return [s, ...s.fleet.filter(({ ship }) => isCapital(ship)).map((entry) => {
    const view = s.fleetView(entry);
    view.deckOwner = s;
    return view;
  })];
}

function report(s, line) {
  home(s).log(`${s.ship.name} flight deck · ${line}`);
}

function lanes(s) {
  const from = s.ship.location;
  return openNeighbours(s, from).filter((to) => !isGateLane(from, to))
    .map((to) => ({ to, leg: Math.max(1, Math.ceil(laneDays(systemById[from], systemById[to]) / 2)) }))
    .filter(({ leg }) => leg <= maxLeg);
}

function podEnRoute(s, id) {
  return hosts(s).map(({ ship }) => flights(ship).find(({ wing }) => wing.caseId === id)).find(Boolean);
}

export const carrierPodPickup = (s, id) => podEnRoute(s, id)?.wing.picked ?? 0;

function targets(s, item) {
  const options = lanes(s);
  if (item.templateId === 'flint') return options.map((lane) => ({ ...lane, mission: 'screen', id: lane.to, target: 'Local approach from '+short(lane.to) }));
  return [
    ...options.map((lane) => ({ ...lane, mission: 'scout', id: lane.to, target: 'Local approach from '+short(lane.to) })),
    ...options.flatMap((lane) => s.crewDisasters.cases.filter((row) => row.phase === 'pods'
      && isBetween(s.ship.location, lane.to, row.from, row.to) && wingPodCount(row)).map((row) => ({
      ...lane, mission: 'rescue', id: String(row.id), caseId: row.id, target: `${row.name} pods · ${short(lane.to)}`, deadline: row.due,
      occupied: Boolean(row.responder || podEnRoute(home(s), row.id))
    })))
  ];
}

function localBlocker(s, item) {
  if (s.ship.travelPlan || s.ship.activeContract || (s.isFleetView && (home(s).taskFleetFor(s.fleetEntryId)?.run
    || home(s).getOtherRegularDuty(s.fleetEntryId) || home(s).getMiningAssignment(s.fleetEntryId)
    || home(s).getSurveyAssignment(s.fleetEntryId)))) return 'Finish the carrier’s current orders before holding a local recovery orbit.';
  if (s.ship.integrity < 20 || s.ship.salvageDisabled) return 'The carrier cannot hold a recovery orbit.';
  const unavailable = away(s.ship);
  const flightCrew = new Set(Object.values(item.roles));
  const fit = s.company.crew.filter((person) => person.isFit && !unavailable.has(person.name) && !flightCrew.has(person.name)).length;
  return serviceBlocker(s.ship) ?? s.getImpoundBlocker(s.fleetEntryId ?? 'flagship', s.ship)
    ?? (fit < s.ship.minCrew ? `Keep ${s.ship.minCrew} fit crew aboard with the wing out.` : null);
}

function quote(s, item, target) {
  const work = target.mission === 'screen' ? 1 : 0;
  const fuel = DECK_RULES.launchFuel + (target.leg * 2 + work) * burn + landingFuel;
  const blocker = sortieReadiness(s, item) ?? localBlocker(s, item)
    ?? (target.mission === 'screen' && item.stored.compartments.weaponsBay < 40 ? 'Repair the Flint’s weapons before assigning protection.' : null)
    ?? (target.mission === 'scout' && item.stored.compartments.sensors < 50 ? 'Repair the Gull’s sensors before scouting.' : null)
    ?? (target.occupied ? 'Another ship has already been sent to these pods.' : null)
    ?? (target.deadline < s.day + target.leg ? 'The pods will run out of air before arrival.' : null)
    ?? (item.stored.fuel < fuel + reserve ? `Needs ${fuel + reserve} fuel including recovery reserve.` : null);
  return { ...target, fuel, reserve, work, arrival: s.day + target.leg, recovery: s.day + target.leg * 2 + work, blocker };
}

export function wingOrder(s, id, mission, targetId) {
  const item = rack(s.ship, id);
  if (!isCapital(s.ship) || !item?.stored || item.wing) return s.say('Choose an available capital carrier craft.', false);
  const target = targets(s, item).find((row) => row.mission === mission && row.id === targetId);
  if (!target) return s.say('Choose a reachable local target.', false);
  const plan = quote(s, item, target);
  if (plan.blocker) return s.say(plan.blocker, false);
  item.stored.fuel -= DECK_RULES.launchFuel;
  item.wing = { mission, from: s.ship.location, to: plan.to, phase: 'outbound', remaining: plan.leg, leg: plan.leg,
    work: plan.work, caseId: plan.caseId ?? null, picked: 0, aided: 0 };
  home(s).stats.wingSorties = (home(s).stats.wingSorties ?? 0) + 1;
  const line = `${item.name} launched for ${plan.target}. Recovery due day ${plan.recovery}.`;
  report(s, line);
  return s.say(line);
}

const returnDays=wing=>Math.max(1,wing.phase==='outbound'?wing.leg-wing.remaining:wing.leg);
function returnToDeck(wing) {
  const distance = returnDays(wing);
  wing.phase = 'returning';
  wing.remaining = distance;
}

function appendReport(s, item, result) {
  const { mission, from, to } = item.wing;
  const deck = s.ship.hangar;
  deck.flightReports = [{ day: s.day, mission, from, to, name: item.name, ...result }, ...(deck.flightReports ?? [])].slice(0, 8);
  report(s, `${item.name} · ${result.text}`);
}

export function recoverWingOrder(s, id, order) {
  const item = rack(s.ship, id);
  const wing = item?.wing;
  if (!wing) return s.say('That craft is already aboard or has been lost.', false);
  if (order === 'extend' && wing.phase === 'on station') {
    if (wing.remaining >= 6) return s.say('This watch already has six days on order.', false);
    wing.remaining += 1;
    const after = item.stored.fuel - ((wing.remaining + wing.leg) * burn + landingFuel);
    return s.say(`${item.name} will hold another day. ${after < 0 ? 'Its fuel budget is short for the return.' : `Projected fuel at landing: ${after}.`}`);
  }
  if (order !== 'recall' || !['outbound', 'on station'].includes(wing.phase)) return s.say('This craft is already returning to the carrier.', false);
  returnToDeck(wing);
  return s.say(`${item.name} recalled. Recovery due day ${s.day + wing.remaining}.`);
}

function finishScout(s, item) {
  const owner = home(s);
  const ship = { name: item.name, compartments: item.stored.compartments };
  const crew = wingCrew(s, item);
  const view = {
    ship, activeCrew: () => crew.filter((person) => person.isFit),
    getBestCrew: () => crew.find((person) => person.name === item.roles.pilot && person.isFit),
    grantXp: (...args) => s.grantXp(...args)
  };
  const { from, to } = item.wing;
  const sites = lanePlaces(from, to);
  if (!canMeasure(view)) return 'Survey gear or crew unavailable. No usable bearings.';
  const count = () => Object.values(owner.surveyCharts.records).reduce((total, row) => total + row.fixes.length, 0);
  const before = count();
  recordSurveyJob(owner, view, { type: 'Scouting' }, 'SUCCESS', sites);
  owner.stats.wingScouts = (owner.stats.wingScouts ?? 0) + 1;
  const fixes = count() - before;
  return `Lane report filed for ${short(to)} via ${placeName(sites[0])}.${fixes ? ` Survey fixes logged: ${fixes}.` : ''} Advance contact reading available for ${intelDays} days.`;
}

function finishFlight(s, item) {
  const owner = home(s);
  const wing = item.wing;
  let result = '';
  if (wing.mission === 'scout' && wing.work === 1) result = finishScout(s, item);
  if (wing.mission === 'rescue') {
    const saved = wing.picked ? collectWingPods(owner, wing.caseId, wing.picked, wing.from, item.name) : 0;
    result = saved ? `Brought back ${saved} ${saved === 1 ? 'survivor' : 'survivors'}.` : 'Returned without survivors.';
  }
  if (wing.mission === 'screen') result = `Screen complete. Crossings assisted: ${wing.aided}.`;
  item.stored.fuel -= landingFuel;
  item.readyDay = s.day + DECK_RULES.serviceRepairDays;
  for (const person of wingCrew(s, item)) s.grantXp(person, 10, person.name === item.roles.pilot ? 'navigation' : 'engineering');
  appendReport(s, item, { scout: wing.mission === 'scout' && result.startsWith('Lane report'),
    text: `Recovered with ${item.stored.fuel} fuel.${result ? ' ' + result : ''}` });
  delete item.wing;
}

function loseFlight(s, item, reason) {
  const owner = home(s);
  owner.stats.wingLosses = (owner.stats.wingLosses ?? 0) + 1;
  appendReport(s, item, { text: `Craft lost. ${reason} The carrier recovered the flight crew in emergency pods.` });
  for (const person of wingCrew(s, item)) owner.injureCrew(person, 4);
  dropLostRack(s, item);
}

export function advanceWings(s) {
  for (const view of hosts(s)) for (const item of flights(view.ship)) {
    const wing = item.wing;
    if (view.ship.travelPlan || view.ship.location !== wing.from) {
      loseFlight(view, item, 'The carrier left its recovery position.');
      continue;
    }
    if (item.stored.fuel < burn) {
      loseFlight(view, item, 'The craft ran dry before reaching the deck.');
      continue;
    }
    item.stored.fuel -= burn;
    for (const person of wingCrew(view, item)) person.fatigue = Math.min(100, person.fatigue + 5);
    wing.remaining -= 1;
    if (wing.remaining > 0) continue;
    if (wing.phase === 'outbound') {
      if (wing.mission === 'screen') {
        wing.phase = 'on station';
        wing.remaining = wing.work;
      } else {
        if (wing.mission === 'scout') wing.work = 1;
        else {
          const record = s.crewDisasters.cases.find(({ id }) => id === wing.caseId);
          if (record?.phase === 'pods' && s.day <= record.due) wing.picked = Math.min(rescueCapacity, wingPodCount(record));
          if (wing.picked) report(view, `${item.name} picked up ${wing.picked}. The crew will disembark on recovery.`);
        }
        returnToDeck(wing);
      }
    } else if (wing.phase === 'on station') returnToDeck(wing);
    else if (capitalDeckBlocker(view)) {
      wing.phase = 'holding';
      wing.remaining = 1;
      report(view, `${item.name} is holding for a working deck. Fuel: ${item.stored.fuel}.`);
    } else if (item.stored.fuel < landingFuel) loseFlight(view, item, 'The craft ran dry on final approach.');
    else finishFlight(view, item);
  }
}

export function wingScreen(s, from, to) {
  const screens = hosts(s).flatMap((view) => flights(view.ship).filter(({ wing, stored }) => wing.phase === 'on station'
    && view.ship.location === wing.from && !view.ship.travelPlan && isBetween(from, to, wing.from, wing.to)
    && stored.compartments.weaponsBay >= 40).filter((item) => ready(member(view, item.roles.pilot))).map((item) => ({ view, item })));
  return {
    strength: Math.min(48, screens.length * 26),
    assist(activity) {
      for (const { view, item } of screens) {
        item.wing.aided += 1;
        report(view, `${item.name} covered ${activity} on the ${short(from)}–${short(to)} lane.`);
      }
    }
  };
}

export function scoutedLane(s, from, to) {
  return hosts(s).some(({ ship }) => ship.hangar?.flightReports?.some((row) => row.scout
    && row.day + intelDays >= s.day && isBetween(from, to, row.from, row.to)));
}

export function wingView(s) {
  if (!isCapital(s.ship)) return null;
  const craft = Object.fromEntries(s.ship.hangar.craft.filter((item) => item.stored).map((item) => {
    if (!item.wing) return [item.id, { options: targets(s, item).map((target) => quote(s, item, target)) }];
    const { wing, stored } = item;
    const workDays = wing.phase === 'outbound' ? wing.work : 0;
    const until = wing.remaining + workDays + (wing.phase === 'outbound' || wing.phase === 'on station' ? wing.leg : 0);
    const recall=returnDays(wing);
    return [item.id, { ...wing, reserve, burn, recallDay:s.day+recall, recallFuel:stored.fuel-recall*burn-landingFuel,
      until: s.day + until, surplus: stored.fuel - (until * burn + landingFuel),
      extension: stored.fuel - ((until + 1) * burn + landingFuel), canRecall: ['outbound', 'on station'].includes(wing.phase) }];
  }));
  return {
    craft, blocker: capitalDeckBlocker(s), reports: s.ship.hangar.flightReports ?? [], launchLabels: labels,
    staff: Object.entries(posts).map(([id, role]) => ({
      id, name: role.name, assigned: s.ship.hangar.deck?.[id], candidates: s.company.crew.filter((person) =>
        !person.isFounder && !person.isPartner && person !== s.ship.captain).map(({ name }) => ({ name, blocker: crewBlocker(s, id, name) }))
    })), airborne: flights(s.ship).length
  };
}

export function restoreLocalWing(s, bay, raw) {
  if (s.ship.design?.frame !== 'carrier') return;
  const assigned = new Set(bay.craft.flatMap((item) => Object.values(item.roles)));
  bay.deck = {};
  for (const role of Object.keys(posts)) {
    const name = raw.deck?.[role];
    if (!assigned.has(name) && member(s, name)) { bay.deck[role] = name; assigned.add(name); }
  }
  bay.flightReports = (Array.isArray(raw.flightReports) ? raw.flightReports : []).slice(0, 8).filter((row) =>
    row && Object.hasOwn(labels, row.mission) && known(row.from) && known(row.to) && Number.isInteger(row.day)
    && row.day >= 1 && row.day <= s.day && typeof row.name === 'string' && typeof row.text === 'string')
    .map(({ day, mission, from, to, name, text, scout }) => ({ day, mission, from, to, name: name.slice(0, 80), text: text.slice(0, 220), scout: scout === true && mission === 'scout' }));
  for (const item of bay.craft) {
    const wing = Array.isArray(raw.craft) ? raw.craft.find((row) => row?.id === item.id)?.wing : null;
    if (!item.stored || !wing || wing.from !== s.ship.location || !known(wing.to) || isGateLane(wing.from, wing.to)
      || !systemById[wing.from]?.connectedSystems.includes(wing.to)
      || !(item.templateId === 'flint' ? wing.mission === 'screen' : ['scout', 'rescue'].includes(wing.mission))
      || !['outbound', 'on station', 'returning', 'holding'].includes(wing.phase)
      || !Number.isInteger(wing.leg) || wing.leg < 1 || wing.leg > maxLeg
      || !Number.isInteger(wing.remaining) || wing.remaining < 1 || wing.remaining > (wing.phase === 'on station' ? 6 : wing.leg)
      || (wing.mission === 'rescue' && (!Number.isSafeInteger(wing.caseId) || wing.caseId < 1))) continue;
    item.wing = { mission: wing.mission, from: wing.from, to: wing.to, phase: wing.phase, leg: wing.leg, remaining: wing.remaining,
      work: Number(wing.work === 1), caseId: wing.mission === 'rescue' ? wing.caseId : null,
      picked: wing.mission === 'rescue' && Number.isInteger(wing.picked) ? Math.max(0, Math.min(rescueCapacity, wing.picked)) : 0,
      aided: Number.isSafeInteger(wing.aided) && wing.aided > 0 ? wing.aided : 0 };
  }
}
