import { cancelLostHaul } from './ShipmentLoss.js';
import { protectedDays } from '../data/fieldEquipment.js';
import { systemById } from '../data/systems.js';
import { SHADOW_PORTS } from '../data/debtRecovery.js';
import * as Fleet from './Fleet.js';
import { detachLostShip } from './FleetCommand.js';
import { clearSoldCraft } from './Hangar.js';
import { clearRecoveryHull } from './DebtRecovery.js';
import { recordWageClaim } from './WageArrears.js';
import { friends, identifyCrew } from './CrewRelations.js';
import { recordPosting } from './CrewCareer.js';
import { noteLossWreck } from './SalvageRegistry.js';
import { holdFree } from './Trade.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { changeStanding, standingOf, travelDelay } from './Reach.js';
import { isGateLane } from './Regions.js';
import { isHostile } from './Factions.js';
import { formatTallies as money } from '../currency.js';
import { advancePursuit, loadPursuit, orderPursuit, pursuitView, searching } from './CrewSearch.js';
import { advanceBoarding, boardingView, cutterAction, disabledCutter, loadBoarding } from './CutterBoarding.js';
import { carrierPodPickup } from './CarrierWing.js';

const reserve = 2;
const states = ['pods', 'aboard', 'carrier', 'ransom', 'missing', 'untraced', 'boarding', 'closed'];
const fates = ['pods', 'aboard', 'carrier', 'captive', 'missing', 'cutter', 'dead', 'released'];
const short = (port) => systemById[port]?.short ?? 'Uncharted berth';
const known = (port) => typeof port === 'string' && Object.hasOwn(systemById, port);
const alive = (row) => row.person !== null;
const unrecovered = (record) => record.people.filter(alive);
export const wingPodCount = (record) => unrecovered(record).length;
const number = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max;
const inhabited = (id) => known(id) && !systemById[id].wild;
const shipId = (id) => typeof id === 'string' && /^FS-[1-9]\d{0,6}$/.test(id);

export const newCrewDisasters = () => ({ next: 1, cases: [] });
export const disasterDuty = (s, id) => s.crewDisasters?.cases.find(({ responder }) => responder?.ship === id) ?? null;
export const disasterCrewNames = (s) => s.crewDisasters.cases.flatMap(({ people }) => people.map(({ name }) => name));
export const crewPodCargo = (s) => (s.crewDisasters?.cases ?? []).filter(({ phase }) => phase === 'aboard')
  .reduce((n, c) => n + c.people.filter(({ fate }) => fate === 'aboard').length * reserve, 0);

function report(s, record, text) {
  record.notes.unshift({ day: s.day, text });
  record.notes.length = Math.min(8, record.notes.length);
  s.log(text);
}

function close(s, record, text) {
  Object.assign(record, { phase: 'closed', due: null, fee: 0, responder: null });
  delete record.boarding;
  if (record.search) Object.assign(record.search, { mission: null, investigator: null, lead: null });
  report(s, record, text);
}

function markDead(s, record, row, why) {
  if (row.fate === 'dead') return;
  const person = row.person;
  if (person) {
    recordWageClaim(s, person);
    for (const other of [...s.company.crew, ...s.fleet.flatMap((e) => e.crew)]) {
      const drop = friends(s, other, person) ? 9 : 2;
      other.morale = Math.max(0, other.morale - drop);
    }
  }
  Object.assign(row, { fate: 'dead', person: null, day: s.day });
  if (person?.characterId && s.characters[person.characterId]) {
    const state = s.characters[person.characterId];
    state.status = 'left';
    state.story.push(`Day ${s.day}: Died after the loss of ${record.name}.`);
  }
  s.stats.crewDeaths = (s.stats.crewDeaths ?? 0) + 1;
  report(s, record, `${row.name} died ${why}.`);
}

import * as Dispatch from './Dispatches.js';
export function destroyTowShip(s, entry, from, to) {
  return loseCompanyHull(s, entry, from, to);
}

// The flagship's evacuees are transferred before the remaining crew roll for pods.
export function loseCompanyHull(s, entry, from, to) {
  const flagship = entry.id === 'flagship';
  if (!flagship && !s.fleet.includes(entry)) return null;
  const ship = entry.ship;
  const day = s.day;
  const record = { id: s.crewDisasters.next++, name: ship.name, registry: ship.registry ?? '', from, to, day,
    phase: 'pods', due: day + 5, sightDay: day + 2, fee: 0, port: null, responder: null, notes: [],
    people: entry.crew.map((person) => ({
      name: person.name, appearance: person.appearance, person, fate: 'pods', day
    })) };
  s.crewDisasters.cases.unshift(record);
  s.crewDisasters.cases = [...s.crewDisasters.cases.filter((row) => row.phase !== 'closed'),
    ...s.crewDisasters.cases.filter((row) => row.phase === 'closed').slice(0, 36)];
  noteLossWreck(s, ship, from, to);
  if (!flagship) clearSoldCraft(s, entry);
  clearRecoveryHull(s, entry.id);
  const group = s.taskFleetFor(entry.id);
  if (group?.run?.job) group.run.job.combatLoss = 2;
  detachLostShip(s, entry.id, { succession: true });
  if (group && !group.members.length) {
    group.run = null;
    group.order = null;
  }
  for (const other of s.fleet) {
    if (other.rescue?.helperId === entry.id) other.rescue.helperId = null;
  }
  cancelLostHaul(s,entry.id);
  s.fleet = s.fleet.filter((other) => other !== entry);
  s.fleetFollowUps = s.fleetFollowUps.filter((row) => row.entryId !== entry.id);
  if (s.pendingFleetCall?.entryId === entry.id) s.pendingFleetCall = null;
  s.stats.destroyedShips = (s.stats.destroyedShips ?? 0) + 1;
  for (const row of record.people) {
    identifyCrew(s, row.person);
    row.person.setCaptainStatus(false);
    row.person.post = null;
    delete row.person.mentorStudent;
    delete row.person.apprentice;
    recordPosting(s, row.person, ship, `Ship lost on the ${short(from)}–${short(to)} lane`);
    if (s.rng.int(1, 100) <= (row.person.isFit ? 19 : 34)) markDead(s, record, row, 'during the breakup');
    else row.person.injuredDays = Math.max(row.person.injuredDays, protectedDays(row.person, s.rng.int(3, 9)));
  }
  const count = unrecovered(record).length;
  if(count&&s.comms?.enabled&&!flagship){
    const message=ship.name+' lost. '+count+' escape pods near '+short(to)+' · air through day '+record.due+'.';
    record.notes.unshift({day:s.day,text:message});
    Dispatch.broadcast(s,'pods-'+record.id,to,message);
    if([from,to].includes(s.ship.location))s.comms.heard['pods-'+record.id+'|flagship']=s.day;
    return record;
  }
  if (count) report(s, record, `${ship.name} was destroyed. ${count} ${count === 1 ? 'pod has' : 'pods have'} a signal through day ${record.due}.`);
  else close(s, record, `${ship.name} was destroyed. No escape pod signalled.`);
  s.say(`${ship.name} was destroyed. Check Crew emergencies.`, false);
  return record;
}

function releaseAt(s, record, row, port) {
  if (!row.person) return;
  const person = row.person;
  person.loyalty = Math.min(100, person.loyalty + 5);
  person.morale = Math.min(75, person.morale);
  s.recordCrewDeparture(person, { name: record.name, location: port }, 'rescued');
  Object.assign(row, { fate: 'released', person: null, day: s.day });
}

function ransomPort(s, record) {
  const port = [record.to, record.from].find((id) => Object.hasOwn(SHADOW_PORTS, id));
  if (port) return port;
  const region = systemById[record.to].region;
  return Object.keys(SHADOW_PORTS).filter((id) => systemById[id].region === region)
    .find((id) => !isHostile(s, id)) ?? record.to;
}

function interceptPods(s, record) {
  const security = Math.min(s.securityOf(record.from), s.securityOf(record.to));
  const roll = s.rng.int(1, 100);
  const crew = unrecovered(record);
  if (roll <= Math.max(13, Math.floor(security * 0.62))) {
    Object.assign(record, { phase: 'carrier', due: s.day + 7, port: record.to, responder: null, fee: 900 + crew.length * 640 });
    for (const row of crew) row.fate = 'carrier';
    report(s, record, `An independent carrier recovered ${crew.length} from ${record.name}. It requests ${money(record.fee)} for transport and treatment at ${short(record.port)}.`);
  } else if (roll >= 100 - Math.max(9, Math.floor((100 - security) * 0.5))) {
    Object.assign(record, { phase: 'ransom', due: s.day + 8, port: ransomPort(s, record), responder: null, fee: 2400 + crew.length * 1600 });
    for (const row of crew) row.fate = 'captive';
    report(s, record, `Pirates hold ${crew.length} from ${record.name}. Ransom is ${money(record.fee)} through day ${record.due}.`);
  } else record.sightDay = null;
}

function refuseRansom(s, record) {
  Object.assign(record, { phase: 'missing', due: s.day + 7, searchSince: s.day, fee: 0, responder: null });
  for (const row of unrecovered(record)) row.fate = 'missing';
  const text = `Ransom window closed for ${record.name}. The captors stopped responding. Expect a follow-up report around day ${record.due}.`;
  report(s, record, text);
  return text;
}

function settleMissing(s, record) {
  for (const row of unrecovered(record)) {
    const outcome = s.rng.int(1, 100);
    if (outcome <= 34) markDead(s, record, row, 'in captivity');
    else if (outcome <= 69) {
      releaseAt(s, record, row, record.port);
      report(s, record, `${row.name} made it ashore at ${short(record.port)} and can be contacted there.`);
    } else report(s, record, `There is no confirmed sighting of ${row.name}.`);
  }
  if (unrecovered(record).length) {
    Object.assign(record, { phase: 'untraced', due: null });
    report(s, record, `Follow-up report filed for ${record.name}. The unresolved names remain open for investigation.`);
  } else close(s, record, `Follow-up report filed for ${record.name}.`);
}

function inLane(plan, record) {
  return Boolean(plan && (plan.from === record.from && plan.to === record.to || plan.from === record.to && plan.to === record.from));
}

function flagshipBlocker(s, record) {
  const local = record.from === record.to && !s.ship.travelPlan && s.ship.location === record.from;
  if (record.phase !== 'pods' || (!local && !inLane(s.ship.travelPlan, record))) return 'Fly the marked lane while the pods still have air.';
  if (carrierPodPickup(s, record.id)) return 'A Gull has reached these pods and is returning to its carrier.';
  const slots = unrecovered(record).length * reserve;
  if (holdFree(s) < slots) return `Free ${slots} hold units for the pod passengers.`;
  if (s.ship.fuel < s.getDailyFuelBurn() * ((s.ship.travelPlan?.daysRemaining ?? 0) + 1)) return 'Leave enough fuel for the extra rescue day.';
  return null;
}

import { suitability } from './Professions.js';
function responderQuote(s, record, entry) {
  if (!entry || record.phase !== 'pods' || record.responder || entry.ship.travelPlan || entry.ship.activeContract || entry.rescue
    || s.getOtherRegularDuty(entry.id) || s.getMiningAssignment(entry.id) || s.getSurveyAssignment(entry.id) || s.taskFleetFor(entry.id)) return null;
  if (carrierPodPickup(s, record.id)) return null;
  const from = entry.ship.location;
  if (record.from === record.to || ![record.from, record.to].includes(from)) return null;
  const to = from === record.from ? record.to : record.from;
  if (isGateLane(from, to) || !inhabited(to) || isHostile(s, to)) return null;
  const view = Fleet.fleetView(s, entry);
  if (view.getCargoCapacity() < unrecovered(record).length * reserve) return null;
  const lead=view.activeCrew().find(c=>c.post==='rescue');
  const recoveryDay=lead && suitability(lead,'rescue')>=65?0:1;
  const days = view.getVoyageDays(s.laneDays(systemById[from], systemById[to])) + travelDelay(s, from, to) + recoveryDay;
  const plan = Fleet.planFleetLeg(s, entry, to, s.laneDays(systemById[from], systemById[to]), days, { reserveDays: 1 });
  return { id: entry.id, name: entry.ship.name, plan, due: s.day + days,
    blocker: plan.blocker ?? (s.day + days > record.due ? 'Would arrive after the pods run out of air.' : null) };
}

function collect(s, record, port, reportText) {
  for (const row of unrecovered(record)) releaseAt(s, record, row, port);
  close(s, record, `${reportText} Find them in Former crew.`);
}

export function collectWingPods(s, id, capacity, port, craft) {
  const record = s.crewDisasters.cases.find((row) => row.id === id && row.phase === 'pods');
  if (!record) return 0;
  const rescued = unrecovered(record).slice(0, capacity);
  for (const row of rescued) releaseAt(s, record, row, port);
  const message = `${craft} brought ${rescued.length} from ${record.name} to ${short(port)}. Find them in Former crew.`;
  if (unrecovered(record).length) report(s, record, message);
  else close(s, record, message);
  return rescued.length;
}

function flagshipRescue(s, record) {
  const lead = record.search?.lead;
  if (!lead || lead.until < s.day || record.search.mission || !unrecovered(record).length) return null;
  const target = lead.port;
  const arrived = !s.ship.travelPlan && s.ship.location === target;
  const threat = Math.min(75, Math.max(28, Math.round(70 - s.securityOf(target) * 0.44)));
  const command = s.ship.captain?.effectiveSkill('command') ?? 35;
  const age = Math.max(0, s.day - record.searchSince);
  const chance = Math.round(Math.max(12, Math.min(85, 55 + (command - 50) * 0.85 + (standingOf(s, target) - 50) * 0.18
    - threat * 0.18 - Math.min(14, age * 0.4))));
  const slots = unrecovered(record).length * reserve;
  const blocker = !arrived ? `Fly the flagship to ${short(target)} through day ${lead.until}.`
    : s.ship.activeContract ? 'Complete the flagship’s current contract.'
    : holdFree(s) < slots ? `Free ${slots} hold units for the survivors.` : null;
  const fightBlocker = blocker ?? (s.ship.integrity <= 25 ? 'Repair the flagship’s hull before challenging the cutter.' : null)
    ?? (s.activeCrew().length < (s.ship.minCrew ?? 1) ? 'The flagship needs a fit crew for the fight.' : null);
  return { target, arrived, chance, threat, blocker, fightBlocker, talked: lead.talked === true };
}

export function crewRescueChartMarks(s) {
  return s.crewDisasters.cases.flatMap((record) => {
    const lead = record.search?.lead;
    if (record.boarding?.stage === 'approach' && record.boarding.due >= s.day) return [{ name: record.name, clue: record.boarding.port, rescue: true }];
    return lead?.until >= s.day && !record.search.mission && unrecovered(record).length ? [{ name: record.name, clue: lead.port, rescue: true }] : [];
  });
}

function confrontCaptors(s, record, action) {
  const quote = flagshipRescue(s, record);
  if (!quote) return s.say('A current investigator’s lead is required for a personal rescue.', false);
  if (action === 'fight-rescue') {
    if (quote.fightBlocker) return s.say(quote.fightBlocker, false);
    if (!s.startFlagshipCrewRescue(record.id, quote.threat)) return s.say('The cutter could not be engaged.', false);
    Object.assign(record.search, { flown: true, lead: null });
    const text = `The flagship has engaged the cutter holding ${record.name}’s crew near ${short(quote.target)}.`;
    report(s, record, text);
    return { ok: true, message: text };
  }
  if (quote.blocker) return s.say(quote.blocker, false);
  if (quote.talked) return s.say('The pirates have closed the channel.', false);
  if (s.rng.int(1, 100) <= quote.chance) {
    const text = `The captors accepted safe passage and released ${unrecovered(record).length} crew at ${short(quote.target)}.`;
    collect(s, record, quote.target, text);
    return { ok: true, message: text };
  }
  const lead = record.search.lead;
  Object.assign(lead, { talked: true, until: Math.min(lead.until, s.day + 2) });
  const text = `The captors refused safe passage and closed the channel. Their cutter departs after day ${lead.until}.`;
  report(s, record, text);
  return { ok: true, message: text };
}

export function finishFlagshipCrewRescue(s, fight, outcome) {
  const record = s.crewDisasters.cases.find(({ id, phase }) => id === fight.rescueCase && ['missing', 'untraced'].includes(phase));
  if (!record || !unrecovered(record).length) return null;
  const won = outcome === 'surrendered';
  const risk = won ? Math.max(0, Math.round((55 - fight.enemyHull) * 0.65))
    : ({ beaten: 44, fled: 18, drawn: 24, won: 22 })[outcome] ?? 0;
  const fallen = [];
  if (risk) {
    for (const row of unrecovered(record)) {
      if (s.rng.int(1, 100) > risk) continue;
      fallen.push(row.name);
      markDead(s, record, row, won ? 'when the cutter’s compartments breached' : 'during the flagship’s failed rescue');
    }
  }
  let text;
  let boarding = false;
  if (won) {
    const held = unrecovered(record);
    boarding = held.length > 0;
    if (boarding) {
      for (const row of held) Object.assign(row, { fate: 'cutter', day: s.day });
      Object.assign(record, { phase: 'boarding', due: null, boarding: disabledCutter(s, fight) });
      text = `The cutter cut thrust. ${held.length} ${held.length === 1 ? 'crew member is' : 'crew members are'} still aboard. Choose a boarding team in Crew emergencies.`;
      report(s, record, text);
    } else {
      text = 'The cutter surrendered. None of the missing crew survived.';
      close(s, record, text);
    }
  } else {
    const count = unrecovered(record).length;
    text = count ? `The flagship recovered nobody. ${count} ${count === 1 ? 'crew member remains' : 'crew members remain'} missing.`
      : 'The flagship recovered nobody. The missing crew are confirmed dead.';
    if (count) {
      Object.assign(record, { phase: 'untraced', due: null });
      report(s, record, text);
    } else close(s, record, text);
  }
  return { boarding, changes: fallen.length ? [text, `Confirmed lost: ${fallen.join(', ')}.`] : [text] };
}

function caseActions(s, record) {
  return { report: (text) => report(s, record, text), release: (row, port) => releaseAt(s, record, row, port),
    death: (row, why) => markDead(s, record, row, why), close: (text) => close(s, record, text) };
}

export function disasterAction(s, action, id, target) {
  const record = s.crewDisasters.cases.find((row) => row.id === Number(id));
  if (!record || record.phase === 'closed') return s.say('Choose an active crew emergency.', false);
  if(record.phase==='pods'&&!podKnown(s,record))return s.say('No pod signal received yet.',false);
  if (['board-cutter', 'abandon-cutter', 'detain-pirates', 'release-pirates'].includes(action)) {
    const result = cutterAction(s, record, action, target, caseActions(s, record));
    if (result.blocker) return s.say(result.blocker, false);
    s.lastMessage = result.text;
    return { ok: true, message: result.text };
  }
  if (action === 'parley-rescue' || action === 'fight-rescue') return confrontCaptors(s, record, action);
  if (['hire-tracer', 'send-search', 'abort-search'].includes(action)) {
    const result = orderPursuit(s, record, action, target);
    if (result.blocker) return s.say(result.blocker, false);
    report(s, record, result.text);
    s.lastMessage = result.text;
    return { ok: true, message: result.text };
  }
  if (action === 'rescue') {
    const why = flagshipBlocker(s, record);
    if (why) return s.say(why, false);
    if (!s.ship.travelPlan) {
      s.ship.fuel -= s.getDailyFuelBurn();
      const text = 'You brought the survivors of ' + record.name + ' to ' + short(record.from) + '.';
      collect(s, record, record.from, text);
      return s.say(text);
    }
    s.ship.travelPlan.daysRemaining++;
    s.ship.travelPlan.totalDays++;
    Object.assign(record, { phase: 'aboard', due: null, responder: null });
    for (const row of unrecovered(record)) row.fate = 'aboard';
    const text = `The flagship took the pod survivors from ${record.name} aboard. One extra day added to the passage.`;
    report(s, record, text);
    return s.say(text);
  }
  if (action === 'send') {
    const ship = s.getFleetShip(target);
    const rescue = responderQuote(s, record, ship);
    if (!rescue || rescue.blocker || rescue.plan.cost > s.company.cash)
      return s.say(rescue?.blocker ?? 'No ready company ship can make that rescue.', false);
    Object.assign(ship.orders, { hold: true, sendTo: null, dispatch: null });
    ship.jobOffers = [];
    Fleet.launchFleetLeg(s, ship, rescue.plan);
    record.responder = { ship: ship.id, to: rescue.plan.to };
    const text = `${ship.ship.name} is heading to the pods. ETA day ${rescue.due}.`;
    report(s, record, text);
    return s.say(text);
  }
  if (!['carrier', 'ransom'].includes(record.phase)) return s.say('There is no active payment request.', false);
  if (action === 'decline') {
    if (record.phase === 'ransom') return s.say(refuseRansom(s, record));
    changeStanding(s, record.port, -3);
    collect(s, record, record.port, `The carrier released the survivors at ${short(record.port)} with its fee unpaid.`);
    return s.say('The carrier’s invoice was declined. The survivors went ashore and local standing fell.');
  }
  if (action !== 'pay' || s.company.cash < record.fee) return s.say('Insufficient cash for the current demand.', false);
  s.company.cash -= record.fee;
  bookFlagshipFinance(s, { otherExpense: record.fee });
  const result = record.phase === 'ransom' ? 'The captors released the crew' : 'The rescue carrier signed out the survivors';
  const text = `${result} at ${short(record.port)} after payment of ${money(record.fee)}.`;
  collect(s, record, record.port, text);
  return s.say(text);
}

export function crewDisasterDay(s) {
  for (const record of s.crewDisasters.cases) {
    if (record.phase === 'boarding') {
      advanceBoarding(s, record, caseActions(s, record));
      continue;
    }
    if (['missing', 'untraced'].includes(record.phase)) {
      advancePursuit(s, record, caseActions(s, record));
      if (!unrecovered(record).length) close(s, record, `No one remains missing from ${record.name}.`);
      else if (record.due && s.day > record.due && !searching(record)) settleMissing(s, record);
      continue;
    }
    if (record.phase === 'pods') {
      const aboardWing = carrierPodPickup(s, record.id);
      if (aboardWing) {
        if (s.day > record.due) unrecovered(record).slice(aboardWing).forEach((row) => markDead(s, record, row, 'when the pod’s air ran out'));
        continue;
      }
      const ship = record.responder && s.getFleetShip(record.responder.ship);
      if (ship && !ship.ship.travelPlan && ship.ship.location === record.responder.to && s.day <= record.due) {
        collect(s, record, ship.ship.location, `${ship.ship.name} brought survivors from ${record.name} to ${short(ship.ship.location)}.`);
        continue;
      }
      if (!ship) record.responder = null;
      if (s.day > record.due) {
        unrecovered(record).forEach((row) => markDead(s, record, row, 'when the pod’s air ran out'));
        close(s, record, `The pod signals from ${record.name} fell silent.`);
      } else if (record.sightDay !== null && s.day >= record.sightDay) {
        interceptPods(s, record);
      }
    } else if (record.phase === 'aboard' && !s.ship.travelPlan && inhabited(s.ship.location)) {
      collect(s, record, s.ship.location, `${s.ship.name} brought survivors from ${record.name} to ${short(s.ship.location)}.`);
    } else if (record.due && s.day > record.due) {
      if (record.phase === 'ransom') refuseRansom(s, record);
      else if (record.phase === 'carrier') {
        changeStanding(s, record.port, -3);
        collect(s, record, record.port, `The carrier took the survivors ashore at ${short(record.port)} when its payment deadline passed.`);
      }
    }
  }
}

function podKnown(s,row){
  return !s.comms?.enabled||Dispatch.heard(s,'pods-'+row.id)||[row.from,row.to].includes(s.ship.location)||!s.comms.packets.some(p=>p.token==='pods-'+row.id&&p.target==='flagship');
}
export function disasterView(s) {
  return s.crewDisasters.cases.filter(row=>row.phase!=='pods'||podKnown(s,row)).map((row) => ({ ...row, personal: flagshipRescue(s, row), pursuit: pursuitView(s, row), pay: s.company.cash >= row.fee,
    ...(row.phase === 'boarding' ? { cutter: boardingView(s, row) } : {}),
    ...(row.phase === 'pods' ? { rescueBlocker: flagshipBlocker(s, row), responders: s.fleet.map((entry) => responderQuote(s, row, entry)).filter(Boolean) } : {}) }));
}

export function loadCrewDisasters(raw, day, toCrew) {
  const book = newCrewDisasters();
  const ids = new Set();
  for (const row of (Array.isArray(raw?.cases) ? raw.cases : []).slice(0, 62)) {
    if (!number(row?.id) || row.id === 0 || ids.has(row.id) || !known(row.from) || !known(row.to) || !states.includes(row.phase)
      || !number(row.day, day) || !row.day || typeof row.name !== 'string') continue;
    if (['carrier', 'ransom', 'missing', 'untraced'].includes(row.phase) && !inhabited(row.port)) continue;
    if (['pods', 'carrier', 'ransom', 'missing'].includes(row.phase) && (!number(row.due, day + 8) || row.due < row.day)) continue;
    ids.add(row.id);
    const people = (Array.isArray(row.people) ? row.people : []).slice(0, 100).filter((item) => typeof item?.name === 'string' && fates.includes(item.fate)).map((item) => ({
      name: item.name.slice(0, 80), appearance: item.appearance, day: number(item.day, day) ? item.day : row.day, fate: item.fate,
      person: !['dead', 'released'].includes(item.fate) && item.person?.attributes && item.person?.name === item.name && row.phase !== 'closed'
        ? toCrew(item.person) : null }));
    const responder = row.phase === 'pods' && shipId(row.responder?.ship) && [row.from, row.to].includes(row.responder.to)
      ? { ship: row.responder.ship, to: row.responder.to } : null;
    const searchSince = number(row.searchSince, day) && row.searchSince >= row.day
      ? row.searchSince : Math.max(row.day, (row.due ?? row.day) - 7);
    const boarding = row.phase === 'boarding' ? loadBoarding(row.boarding, day) : null;
    const phase = row.phase === 'boarding' && !boarding ? (people.some(({ person }) => person) ? 'untraced' : 'closed') : row.phase;
    if (phase === 'untraced') for (const person of people) if (person.fate === 'cutter') person.fate = 'missing';
    book.cases.push({ id: row.id, name: row.name.slice(0, 80), registry: String(row.registry ?? '').slice(0, 30),
      from: row.from, to: row.to, day: row.day, phase, due: row.due ?? null, sightDay: number(row.sightDay, day + 2) ? row.sightDay : null,
      fee: number(row.fee, 1e6) ? row.fee : 0, port: known(row.port) ? row.port : null, responder, people,
      ...(['missing', 'untraced', 'boarding'].includes(phase) ? { searchSince, search: loadPursuit(row.search, day) } : {}),
      ...(boarding ? { boarding } : {}),
      notes: (Array.isArray(row.notes) ? row.notes : []).slice(0, 8).filter((n) => number(n?.day, day) && typeof n.text === 'string').map((n) => ({ day: n.day, text: n.text.slice(0, 240) })) });
    book.next = Math.max(book.next, row.id + 1);
  }
  if (number(raw?.next)) book.next = Math.max(book.next, raw.next);
  return book;
}
