import { CHARACTERS } from '../data/characters.js';
import { RIVAL } from '../data/reach.js';
import { SPECIALISTS } from '../data/robotics.js';
import { waypointSurvivorNames } from './Characters.js';
import { applicantNames } from './CrewHiringBoard.js';
import { portraitIdentity } from './Appearance.js';

const canonicalNames = [...CHARACTERS.map(({ name }) => name), ...SPECIALISTS.map(({ name }) => name), RIVAL.owner];
const nameKey = (name) => name.normalize('NFC').toLowerCase();

export const crewNameLocked = (person) => Boolean(person?.uniqueName || person?.characterId || person?.specialistId || person?.name === RIVAL.owner);

function crewForRename(s, roster) {
  if (roster === 'flagship') return s.company.crew;
  if (roster === 'derelict') return s.derelict?.crew ?? [];
  if (roster === 'office') return s.officeRoster()?.crew ?? [];
  return s.getFleetShip(roster)?.crew ?? [];
}

// Historical text records the name people used at the time. Only references
// that still select an actual person need to follow a change on the manifest.
function updateLiveNames(s, oldName, newName) {
  const rename = (name) => name === oldName ? newName : name;
  for (const ship of [s.ship, ...s.fleet.map((entry) => entry.ship)]) {
    for (const bay of ship.hangar?.craft ?? []) {
      for (const role of Object.keys(bay.roles ?? {})) bay.roles[role] = rename(bay.roles[role]);
    }
    const active = ship.activeContract;
    if (!active) continue;
    if (active.jobLead === oldName) active.jobLead = newName;
    if (Array.isArray(active.crewAtRisk)) active.crewAtRisk = active.crewAtRisk.map(rename);
    for (const moment of Array.isArray(active.crewMoments) ? active.crewMoments : []) {
      if (Array.isArray(moment?.witnesses)) moment.witnesses = moment.witnesses.map(rename);
    }
  }
  for (const group of s.fleetCommand.groups) {
    for (const manifest of group.run?.job?.witnesses ?? []) {
      manifest.names = manifest.names.map(rename);
      if (manifest.lead) manifest.lead = rename(manifest.lead);
      if (manifest.supervisor) manifest.supervisor = rename(manifest.supervisor);
    }
  }
  for (const entry of s.fleet) {
    if (entry.successor === oldName) entry.successor = newName;
    if (entry.orders.trainee === oldName) entry.orders.trainee = newName;
    if (entry.authorityReview?.captain === oldName) entry.authorityReview.captain = newName;
  }
  if (s.companyHq.active?.instructor === oldName) s.companyHq.active.instructor = newName;
  const desk = s.companyHq.active?.desk;
  if (desk?.dispatch === oldName) desk.dispatch = newName;
  if (desk?.deputy === oldName) desk.deputy = newName;
  if (desk?.logistics === oldName) desk.logistics = newName;
  if (desk?.agent === oldName) desk.agent = newName;
  const roster = [...s.company.crew, ...s.fleet.flatMap(({ crew }) => crew), ...(s.officeRoster()?.crew ?? []),...(s.planetaryStaff?.()??[])];
  for (const person of roster) {
    if (person.mentorStudent === oldName) person.mentorStudent = newName;
    if (person.apprentice === oldName) person.apprentice = newName;
  }
  const ctx = s.pendingEvent?.ctx;
  for (const key of ['captain', 'crewA', 'crewB', 'engineer', 'navigator', 'survivor']) {
    if (ctx?.[key] === oldName) ctx[key] = newName;
  }
  for (const option of s.pendingEvent?.options ?? []) {
    if (option.check?.who === oldName) option.check.who = newName;
  }
}

export function renameCrew(s, roster, index, rawName) {
  const guard = s.guard();
  if (guard) return guard;
  const crew = crewForRename(s, roster);
  const person = Number.isSafeInteger(index) && crew[index];
  if (!person) return s.say('Crew member not found.', false);
  if (crewNameLocked(person)) return s.say(`${person.name} is a named story character.`, false);
  const name = typeof rawName === 'string' ? rawName.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
  if (!name || Array.from(name).length > 48 || /[\p{Cc}\p{Cf}]/u.test(name)) {
    return s.say('Enter a crew name of 1–48 printable characters.', false);
  }
  if (person.name === name) return { ok: true, message: '' };
  const others = [...s.company.crew, ...s.company.availableCrew, ...s.fleet.flatMap((entry) => entry.crew), ...(s.derelict?.crew ?? []), ...(s.officeRoster()?.crew ?? []),...(s.planetaryStaff?.()??[])]
    .filter((member) => member !== person).map((member) => member.name);
  const taken = new Set([...others, ...canonicalNames, ...waypointSurvivorNames(s), ...applicantNames(s), ...s.formerCrewNames()].map(nameKey));
  if (taken.has(nameKey(name))) return s.say('That name already belongs to another person.', false);
  const oldName = person.name;
  person.appearance = portraitIdentity(person);
  updateLiveNames(s, oldName, name);
  person.name = name;
  if (person.isFounder && s.setupChoices) s.setupChoices.captainName = name;
  return s.say(`${oldName} is now listed as ${name}.`);
}
