// Written characters: placing them in a station's recruit pool, starting
// their story beats while they serve aboard your ship, and applying what
// happens to them. State lives in s.characters[id]:
//   { stage, joinedDay, lastBeatDay, flags{}, story[], status }
// status: 'aboard' (on any company ship) | 'left'.
import CrewMember from './CrewMember.js';
import { CHARACTERS, CHARACTER_BY_ID, PERKS, RESCUE_RECRUIT } from '../data/characters.js';
import { species } from '../data/species.js';
import { systemById } from '../data/systems.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { crewArchetypes, SURVIVOR_BERTH_DAYS, SURVIVOR_PROFILES, SURVIVOR_TERMS } from '../data/crewArchetypes.js';
import { traits } from '../data/traits.js';
import { PLACES } from '../data/sectors.js';
import CrewGenerator from './CrewGenerator.js';
import RNG from './RNG.js';
import { enrollCareer } from './Campaign.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const short = (id) => systemById[id]?.short ?? id;

export const characterNames = () => CHARACTERS.map((c) => c.name);
export const crewOf = (s, id) => s.company.crew.find((c) => c.characterId === id) ?? null;
export const stateOf = (s, id) => s.characters?.[id] ?? null;

export function loadRescueRecruit(raw, day) {
  if (!raw || !['rescued', 'relayed'].includes(raw.result) || !RESCUE_RECRUIT.ports.includes(raw.port)
    || !Number.isSafeInteger(raw.day) || raw.day < RESCUE_RECRUIT.opens || raw.day > Math.min(day, RESCUE_RECRUIT.closes)) return null;
  return { result: raw.result, port: raw.port, day: raw.day };
}

export function rescueNotice(s) {
  return !s.rescueRecruit && s.day >= RESCUE_RECRUIT.opens && s.day <= RESCUE_RECRUIT.closes;
}

export function rescueContact(s) {
  const plan = s.ship.travelPlan;
  return rescueNotice(s) && plan && RESCUE_RECRUIT.ports.includes(plan.from) && RESCUE_RECRUIT.ports.includes(plan.to);
}

export function recordRescue(s, result) {
  if (!rescueContact(s)) return false;
  s.rescueRecruit = { result, port: s.ship.travelPlan.to, day: s.day };
  return true;
}

function boundaryOf(person) {
  return person?.characterId === RESCUE_RECRUIT.id ? 'civilian'
    : CHARACTER_BY_ID[person?.characterId]?.terms || SURVIVOR_PROFILES[person?.rescueMemory?.profile]?.boundary
      || (person?.prizeMemory?.legalWork ? 'legal' : null);
}

export const jobBoundary = (person) => SURVIVOR_TERMS[boundaryOf(person)] ?? null;

export function jobBlocker(crew, type) {
  const illegal = CONTRACT_TYPES[type]?.illegal;
  if (!illegal && type !== 'Escort' && type !== 'Bounty Hunt') return null;
  const person = crew.find((c) => {
    const boundary = boundaryOf(c);
    return boundary && (boundary === 'civilian' || illegal);
  });
  if (!person) return null;
  return `${person.name} refuses this work under ${person.characterId === RESCUE_RECRUIT.id ? 'her' : 'their'} ${boundaryOf(person) === 'legal' ? 'licensed work' : 'civilian berth'} agreement.`;
}

export function loadRescueMemory(raw, day) {
  if (!raw || !Object.hasOwn(SURVIVOR_PROFILES, raw.profile) || !Object.hasOwn(systemById, raw.from) || !Object.hasOwn(systemById, raw.to)
    || !systemById[raw.from].connectedSystems.includes(raw.to) || typeof raw.place !== 'string' || !raw.place
    || !Number.isSafeInteger(raw.day) || raw.day < 1 || raw.day > day) return null;
  return { day: raw.day, from: raw.from, to: raw.to, profile: raw.profile, place: raw.place.slice(0, 80) };
}

export function loadWaypointSurvivors(raw, day, travelPlan) {
  if (!Array.isArray(raw)) return [];
  const saved = raw.map((entry) => loadWaypointSurvivor(entry, day)).filter((entry) => entry
    && (entry.landed !== null || (travelPlan?.from === entry.memory.from && travelPlan?.to === entry.memory.to)));
  const unique = new Map(saved.map((rescue) => [rescue.seed, rescue]));
  return [...unique.values()];
}

function loadWaypointSurvivor(raw, day) {
  const memory = loadRescueMemory(raw?.memory, day);
  if (!memory || !Number.isSafeInteger(raw.seed) || raw.seed < 1 || raw.seed > 0x7fffffff) return null;
  const landed = raw.landed;
  if (landed !== null && (!Number.isSafeInteger(landed) || landed < memory.day || landed > day)) return null;
  if (landed !== null && day > landed + SURVIVOR_BERTH_DAYS) return null;
  return { seed: raw.seed, memory, landed };
}

function survivorCandidate(rescue) {
  const profile = SURVIVOR_PROFILES[rescue.memory.profile];
  const generator = new CrewGenerator({ rng: new RNG(rescue.seed), archetypes: crewArchetypes, traits });
  const candidate = generator.generateCandidate(profile.professions);
  candidate.loyalty = Math.max(72, candidate.loyalty);
  candidate.rescueMemory = { ...rescue.memory };
  candidate.rescueSeed = rescue.seed;
  if (rescue.memory.profile === 'raid' && rescue.seed % 3 === 0) {
    candidate.archetype = 'Rookie Spacer';
    candidate.rolePreference = 'generalist';
    candidate.wage = 90;
    candidate.baseWage = 90;
    for (const skill of ['command', 'navigation', 'engineering', 'tactical']) {
      candidate.attributes[skill] = Math.max(18, Math.round(candidate.attributes[skill] * 0.58));
    }
    candidate.pitch = 'I was a passenger. I can take a watch if someone shows me what to look for.';
  }
  candidate.personalHistory = `Rescued from a ${profile.vessel} at ${rescue.memory.place} and taken to ${short(rescue.memory.to)}.`;
  return candidate;
}

export function waypointRescueBlocker(s) {
  if (!s.ship.travelPlan) return 'The distress call is out on the lane.';
  const passengers = s.waypointSurvivors.filter(({ landed }) => landed === null).length;
  if (s.company.crew.length + passengers >= s.ship.maxCrew) return 'One free bunk is needed for the survivor.';
  if (s.ship.fuel < 5) return 'The rescue approach needs five units of fuel.';
  return null;
}

export function recordWaypointRescue(s, ctx, profileOverride = null) {
  const plan = s.ship.travelPlan;
  if (!plan || waypointRescueBlocker(s)) return null;
  const kind = PLACES[plan.points?.[plan.activePoint]?.place]?.kind;
  const profile = Object.hasOwn(SURVIVOR_PROFILES, profileOverride) ? profileOverride : Object.hasOwn(SURVIVOR_PROFILES, kind) ? kind : 'deep';
  const memory = { day: s.day, from: plan.from, to: plan.to, profile, place: ctx.point };
  const names = new Set([...characterNames(), ...s.company.crew.map((c) => c.name),
    ...s.fleet.flatMap((entry) => entry.crew.map((c) => c.name)), ...(s.derelict?.crew ?? []).map((c) => c.name),
    ...waypointSurvivorNames(s)]);
  for (let attempt = 0; attempt < 20; attempt++) {
    const rescue = { seed: s.rng.int(1, 0x7fffffff), landed: null, memory };
    const candidate = survivorCandidate(rescue);
    if (names.has(candidate.name)) continue;
    s.waypointSurvivors.push(rescue);
    return candidate;
  }
  return null;
}

export function expireWaypointBerths(s) {
  const expired = s.waypointSurvivors.filter(({ landed }) => landed !== null && s.day > landed + SURVIVOR_BERTH_DAYS);
  if (!expired.length) return;
  const seeds = new Set(expired.map(({ seed }) => seed));
  s.waypointSurvivors = s.waypointSurvivors.filter(({ seed }) => !seeds.has(seed));
  s.company.availableCrew = s.company.availableCrew.filter((candidate) => !seeds.has(candidate.rescueSeed));
  expired.forEach((rescue) => s.log(`${survivorCandidate(rescue).name} took another berth at ${short(rescue.memory.to)}.`));
}

export function landWaypointSurvivors(s) {
  const arriving = s.waypointSurvivors.filter((rescue) => rescue.landed === null && rescue.memory.to === s.ship.location);
  arriving.forEach((rescue) => {
    rescue.landed = s.day;
    const candidate = survivorCandidate(rescue);
    s.log(`${candidate.name} goes ashore at ${short(s.ship.location)}. They are open to a berth through day ${s.day + SURVIVOR_BERTH_DAYS}.`);
  });
  return arriving.length > 0;
}

export const waypointSurvivorNames = (s) => s.waypointSurvivors.map((rescue) => survivorCandidate(rescue).name);

export function waypointCandidates(s) {
  return s.waypointSurvivors.filter((rescue) => rescue.landed !== null && rescue.memory.to === s.ship.location && s.day <= rescue.landed + SURVIVOR_BERTH_DAYS)
    .map(survivorCandidate);
}

export function survivorHireBlocker(s, person) {
  if (!person.rescueMemory) return null;
  return waypointCandidates(s).some((candidate) => candidate.rescueSeed === person.rescueSeed && candidate.name === person.name)
    ? null : 'That survivor has already left for another berth.';
}

export function rescueMemoryLine(person) {
  const memory = person.rescueMemory;
  if (!memory) return null;
  return `Day ${memory.day}: the company pulled them off a ${SURVIVOR_PROFILES[memory.profile].vessel} at ${memory.place}. They signed after reaching ${short(memory.to)}.`;
}

// Everyone at this station who hasn't been hired yet.
export function availableAt(s, stationId) {
  return CHARACTERS.filter((d) => !stateOf(s, d.id) && (d.id === RESCUE_RECRUIT.id
    ? s.rescueRecruit?.result === 'rescued' && s.rescueRecruit.port === stationId
    : d.station === stationId && s.day >= (d.from ?? 1)));
}

export function makeCandidate(def) {
  const c = new CrewMember({
    name: def.name,
    attributes: { ...def.attributes },
    morale: 68,
    fatigue: 10,
    loyalty: 55,
    wage: def.wage,
    traits: [...def.traits],
    archetype: def.archetype,
    personalHistory: def.personalHistory,
    rolePreference: def.rolePreference,
    riskTolerance: 50,
    discipline: 55,
    greed: 35,
    hiddenPotential: def.hiddenPotential,
    species: def.species,
    speciesModifiers: species[def.species]?.modifiers ?? {}
  });
  c.characterId = def.id;
  if (def.pronouns) c.pronouns = def.pronouns;
  c.pitch = def.pitch;
  return c;
}

// Put this station's characters at the top of the recruit list.
export function addToPool(s) {
  const pool = s.company.availableCrew;
  pool.unshift(...waypointCandidates(s));
  availableAt(s, s.ship.location).forEach((def) => {
    if (!pool.some((c) => c.characterId === def.id)) pool.unshift(makeCandidate(def));
  });
  while (pool.length > 5) {
    const index = pool.findLastIndex((c) => !c.characterId && !c.rescueMemory);
    if (index < 0) break;
    pool.splice(index, 1);
  }
}

export function onHired(s, c, { returning = false, port = s.ship.location } = {}) {
  if (!returning || c.joinedDay == null) c.joinedDay = s.day;
  if (s.campaignPace === 'long') enrollCareer(c, s.day);
  if (c.rescueMemory) s.waypointSurvivors = s.waypointSurvivors.filter(({ seed }) => seed !== c.rescueSeed);
  if (!c.characterId) return;
  delete c.pitch;
  s.characters = s.characters ?? {};
  const previous = s.characters[c.characterId];
  if (returning && previous) {
    previous.status = 'aboard';
    previous.lastBeatDay = s.day;
    delete previous.leftDay;
    storyNote(s, c.characterId, 'Returned to the company at ' + short(port) + '.');
    return;
  }
  s.characters[c.characterId] = { stage: 0, joinedDay: s.day, lastBeatDay: s.day, flags: {}, story: [`Day ${s.day}: Signed on at ${short(port)}.`], status: 'aboard' };
  if (c.characterId === RESCUE_RECRUIT.id && s.rescueRecruit?.result === 'rescued') {
    c.loyalty = Math.max(c.loyalty, 74);
    s.characters[c.characterId].story.push(`Day ${s.rescueRecruit.day}: The company saved her from a breached relief cutter on the Vesta lane.`);
  }
}

export function storyNote(s, id, text) {
  const st = stateOf(s, id);
  if (!st) return;
  st.story.unshift(`Day ${s.day}: ${text}`);
  if (st.story.length > 12) st.story.length = 12;
}

// The next story beat due for someone aboard your own ship, if any. Beats
// whose flag isn't set are skipped. Starting a beat advances the story.
export function dueBeat(s, context) {
  if (!s.characters) return null;
  for (const c of s.company.crew) {
    const def = CHARACTER_BY_ID[c.characterId];
    const st = def && stateOf(s, def.id);
    if (!st || st.status !== 'aboard' || !c.isFit) continue;
    while (st.stage < def.beats.length && def.beats[st.stage].onlyIf && !st.flags[def.beats[st.stage].onlyIf]) st.stage += 1;
    const beat = def.beats[st.stage];
    if (!beat) continue;
    if (beat.context !== 'any' && beat.context !== context) continue;
    if (s.day - st.lastBeatDay < beat.after) continue;
    if (beat.when && !beat.when(s, c, st)) continue;
    st.stage += 1;
    st.lastBeatDay = s.day;
    return beat.event;
  }
  return null;
}

// What happens to a character in an event outcome. Returns change labels.
export function applyCharacterEffect(s, fx, changes) {
  const c = crewOf(s, fx.id);
  const st = stateOf(s, fx.id);
  if (!c || !st) return;
  if (fx.flag) st.flags[fx.flag] = true;
  if (fx.story) storyNote(s, fx.id, fx.story);
  if (fx.repeat) st.stage = Math.max(0, st.stage - 1);
  if (fx.morale) { c.morale = clamp(c.morale + fx.morale); changes.push(`${c.name} morale ${fx.morale > 0 ? '+' : ''}${fx.morale}`); }
  if (fx.loyalty) { c.loyalty = clamp(c.loyalty + fx.loyalty); changes.push(`${c.name} loyalty ${fx.loyalty > 0 ? '+' : ''}${fx.loyalty}`); }
  Object.entries(fx.attrs ?? {}).forEach(([k, v]) => {
    c.attributes[k] = clamp((c.attributes[k] ?? 40) + v, 1, 100);
    changes.push(`${c.name} ${k} +${v}`);
  });
  if (fx.removeTrait && c.traits.includes(fx.removeTrait)) { c.traits = c.traits.filter((t) => t !== fx.removeTrait); changes.push(`${c.name}: no longer ${fx.removeTrait}`); }
  if (fx.addTrait && !c.traits.includes(fx.addTrait)) { c.traits = [...c.traits, fx.addTrait]; changes.push(`${c.name}: ${fx.addTrait}`); }
  if (fx.rolePreference) c.rolePreference = fx.rolePreference;
  if (fx.wageMult) {
    c.baseWage = Math.round((c.baseWage ?? c.wage) * fx.wageMult);
    c.wage = Math.round(c.wage * fx.wageMult);
    changes.push(`${c.name} wage ${c.wage}/day`);
  }
  if (fx.xp) s.grantXp(c, fx.xp, null, 'Personal service debrief');
  if (fx.offDuty) {
    c.injuredDays = Math.max(c.injuredDays, fx.offDuty);
    c.offDutyReason = fx.offDutyReason ?? null;
    changes.push(`${c.name} off duty ${fx.offDuty} days`);
  }
  if (fx.leaves) {
    s.removeCrewMember(c);
    st.status = 'left';
    st.leftDay = s.day;
    changes.push(`${c.name} leaves the ship`);
  }
}

// A story is finished when every beat has run (or been skipped) or the
// character has left.
export function storyFinished(s, id) {
  const st = stateOf(s, id);
  if (!st) return false;
  const def = CHARACTER_BY_ID[id];
  return st.status === 'left' || st.stage >= def.beats.length;
}

export const perkEffects = (s) => (s.perks ?? []).map((p) => PERKS[p]).filter(Boolean);

export { CHARACTERS, CHARACTER_BY_ID, PERKS };
