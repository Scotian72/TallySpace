// Battle damage is settled after the volley and the formation's after-action
// report. A disabled ship may survive. A breached hull cannot be repaired.
import { SKIFF } from '../data/derelict.js';
import { loseCompanyHull } from './CrewDisasters.js';
import { makeCraft, clearSoldCraft } from './Hangar.js';
import { detachLostShip } from './FleetCommand.js';
import { yardDutyBlocker } from './Fleet.js';
import { identifyCrew } from './CrewRelations.js';
import { recordPosting } from './CrewCareer.js';
import { systemById } from '../data/systems.js';

export const BREAKUP_HULL = 12;

export function commandReserve(s) {
  const bay = s.ship.hangar;
  if (bay?.templateId === SKIFF.id && bay.state === 'berthed' && bay.stored?.compartments.hull >= 20) {
    return { ship: bay.stored, crew: [], skiff: true };
  }
  // Never teleport a ship away from a contract or abandon its crew.
  return s.fleet.find(e => !e.ship.travelPlan && !e.ship.activeContract && !e.ship.yardWork &&
    !e.ship.salvageDisabled && !systemById[e.ship.location].wild && e.ship.integrity >= 20 &&
    e.ship.maxCrew > e.crew.length && !s.debtRecovery.holds[e.id] && !yardDutyBlocker(s, e, false, true) &&
    !s.getOtherRegularDuty(e.id) && !s.getCrewRescueDuty(e.id) && !e.ship.laidUp && !e.laidUp);
}

function loseFlagship(s, from, to) {
  const old = s.ship;
  s.stats.flagshipsLost = (s.stats.flagshipsLost ?? 0) + 1;
  s.flagshipDeputy = null;
  const founder = s.founder;
  const next = commandReserve(s);
  const evac = [founder];
  if (next?.skiff) {
    next.ship = makeCraft(s, next.ship, SKIFF);
    next.ship.location = systemById[to].wild ? from : to;
    const friend = s.company.crew.find(person => !person.isFounder && person.isPartner);
    if (friend && next.ship.maxCrew > 1) evac.push(friend);
  }
  const people = s.company.crew.filter(person => !evac.includes(person));
  if (old.activeContract) {
    s.stats.missionsFailed++;
    s.changeReputation(-3);
    s.finishContract(old.activeContract, 'FAILURE');
  }
  old.travelPlan = null;
  s.market.hold = {};
  s.mining.hand = null;
  s.course = null;
  s.selectedContractId = null;
  s.pendingEvent = null;
  for (const person of evac) {
    person.post = null;
    delete person.mentorStudent;
    delete person.apprentice;
    person.setCaptainStatus(false);
  }
  s.company.crew = evac;
  const record = loseCompanyHull(s, { ship: old, id: 'flagship', crew: people }, from, to);
  old.hangar = null;
  if (!next) {
    founder.setCaptainStatus(true);
    old.assignCaptain(founder);
    old.crewCount = 1;
    const message = old.name + ' was destroyed. No flightworthy berthed skiff or available reserve ship with a free berth could take command.';
    s.endGame('destroyed', message);
    return message;
  }
  if (!next.skiff) {
    detachLostShip(s, next.id, { succession: true });
    clearSoldCraft(s, next);
    s.fleet = s.fleet.filter(e => e !== next);
    s.fleetFollowUps = s.fleetFollowUps.filter(f => f.entryId !== next.id);
    if (s.pendingFleetCall?.entryId === next.id) s.pendingFleetCall = null;
  }
  s.ship = s.company.fleet[0] = next.ship;
  // A deployed hull has its own service record. Count only jobs completed
  // since the change of command against the owner's mission totals.
  const st = s.stats;
  st.missionsOnEarlierShips = st.missionsSucceeded + st.missionsPartial + st.missionsFailed - s.ship.totalMissionsCompleted;
  s.company.crew = [...evac, ...next.crew];
  // A promoted hull keeps its existing captain and its nominated deputy.
  // Anyone left in a pod on the lost hull is outside this chain of command.
  const deputy = next.crew.find(p => p.name === next.successor && p !== s.ship.captain);
  if (deputy) s.flagshipDeputy = identifyCrew(s, deputy);
  if (!s.ship.captain) s.takeFlagshipCommand();
  s.ship.crewCount = s.company.crew.length;
  for (const person of evac) recordPosting(s, person, s.ship, 'Escaped the loss of ' + old.name);
  s.reconcileCharacters();
  const text = record.notes[0].text + ' ' + (next.skiff ? 'Escaped in ' : 'Rescued and transferred to ') +
    s.ship.name + ' at ' + systemById[s.ship.location].short + '. Cargo lost.';
  s.log(text);
  return text;
}

export function settleBattleLosses(s, ids, from, to) {
  const news = [];
  for (const id of new Set(ids)) {
    if (id === 'flagship') continue;
    const entry = s.getFleetShip(id);
    if (!entry || entry.ship.integrity > 0) continue;
    const record = loseCompanyHull(s, entry, from, to);
    news.push(record.notes[0].text);
  }
  if (ids.includes('flagship') && s.ship.integrity === 0 && !s.isOver) news.push(loseFlagship(s, from, to));
  return news;
}
