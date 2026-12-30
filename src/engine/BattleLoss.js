// Battle damage is settled after the volley and the formation's after-action
// report. A disabled ship may survive. A breached hull cannot be repaired.
import { lose as loseDispatch } from './StreetWar.js';
import { lose as loseCrate } from './Underworld.js';
import { loseLot } from './BondedTrade.js';
import { smallCraftOf } from '../data/smallCraft.js';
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
  return s.fleet.find(e => !smallCraftOf(e.ship) && (!s.comeback.ashore || (e.ship.location === s.ship.location &&
    e.ship.maxCrew >= e.crew.length + s.company.crew.length)) && !e.ship.travelPlan && !e.ship.activeContract && !e.ship.yardWork &&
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
  loseDispatch(s);
  loseCrate(s);
  if(s.market.underworld)s.market.underworld.tip=null;
  if(s.market.broker?.lot)loseLot(s,1);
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
    const ashore = s.goAshore('destroyed',from,to);
    const prefix = old.name + ' was destroyed. ';
    return record.notes[0].text + ' ' + (ashore.startsWith(prefix) ? ashore.slice(prefix.length) : ashore);
  }
  s.comeback.lease = null;
  takeCommand(s, next, evac, 'Escaped the loss of ' + old.name);
  const text = record.notes[0].text + ' ' + (next.skiff ? 'Escaped in ' : 'Rescued and transferred to ') +
    s.ship.name + ' at ' + systemById[s.ship.location].short + '. Cargo lost.';
  s.log(text);
  return text;
}

export function resumeCommand(s) {
  const next = commandReserve(s);
  if (!s.comeback.ashore || s.comeback.job || !next || next.skiff || next.ship.location !== s.ship.location ||
    next.ship.maxCrew < next.crew.length + s.company.crew.length) return s.say('An available company ship must be alongside with room for the survivors.',false);
  s.comeback.ashore = false;
  for (const c of s.company.crew) c.setCaptainStatus(false);
  takeCommand(s,next,s.company.crew,'Returned to command from shore');
  s.generateRecruitmentPool();
  s.contractBoard.refreshContracts(s.day,s.ship.location,{reputation:s.reputation});
  return s.say('Resumed command aboard ' + s.ship.name + '.');
}

function takeCommand(s, next, evac, reason) {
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
  for (const person of evac) recordPosting(s,person,s.ship,reason);
  s.reconcileCharacters();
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
