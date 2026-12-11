// Written characters: placing them in a station's recruit pool, starting
// their story beats while they serve aboard your ship, and applying what
// happens to them. State lives in s.characters[id]:
//   { stage, joinedDay, lastBeatDay, flags{}, story[], status }
// status: 'aboard' (on any company ship) | 'left'.
import CrewMember from './CrewMember.js';
import { CHARACTERS, CHARACTER_BY_ID, PERKS } from '../data/characters.js';
import { species } from '../data/species.js';
import { systemById } from '../data/systems.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const short = (id) => systemById[id]?.short ?? id;

export const characterNames = () => CHARACTERS.map((c) => c.name);
export const crewOf = (s, id) => s.company.crew.find((c) => c.characterId === id) ?? null;
export const stateOf = (s, id) => s.characters?.[id] ?? null;

// Everyone at this station who hasn't been hired yet.
export function availableAt(s, stationId) {
  return CHARACTERS.filter((d) => d.station === stationId && s.day >= (d.from ?? 1) && !stateOf(s, d.id));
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
  c.pitch = def.pitch;
  return c;
}

// Put this station's characters at the top of the recruit list.
export function addToPool(s) {
  const pool = s.company.availableCrew;
  availableAt(s, s.ship.location).forEach((def) => {
    if (!pool.some((c) => c.characterId === def.id)) pool.unshift(makeCandidate(def));
  });
  while (pool.length > 5 && pool.some((c) => !c.characterId)) pool.splice(pool.map((c) => !c.characterId).lastIndexOf(true), 1);
}

export function onHired(s, c) {
  c.joinedDay = s.day;
  if (!c.characterId) return;
  delete c.pitch;
  s.characters = s.characters ?? {};
  s.characters[c.characterId] = { stage: 0, joinedDay: s.day, lastBeatDay: s.day, flags: {}, story: [`Day ${s.day}: Signed on at ${short(s.ship.location)}.`], status: 'aboard' };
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
  if (fx.xp) s.grantXp(c, fx.xp);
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
