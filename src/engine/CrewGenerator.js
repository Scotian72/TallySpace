import { PORT_RECRUITMENT } from '../data/crewArchetypes.js';
import { species } from '../data/species.js';
import CrewMember from './CrewMember.js';
import { FIRST_NAMES, LAST_NAMES, HISTORIES } from '../data/names.js';
import { systemById } from '../data/systems.js';
import { hashString } from './Appearance.js';

import { localPeople, localName } from '../data/peoples.js';

const speciesRollTable = [
  { key: 'human', weight: 68 },
  { key: 'insectoid', weight: 12 },
  { key: 'reptilian', weight: 8 },
  { key: 'avian', weight: 7 },
  { key: 'rock', weight: 5 }
];
const opposite = { Reckless: 'Cautious', Cautious: 'Reckless', Cynical: 'Idealist', Idealist: 'Cynical' };
const jobSkills = ['navigation', 'engineering', 'command', 'tactical'];
const pronouns = ['she', 'he', 'they'];
const pastJobs = [
  'Took an independent berth after their employer sold the ship.',
  'Earned a reference from the crew after staying to finish an understaffed rotation.',
  'Moved on when a promised promotion went to someone else.',
  'Signed off a long contract and is looking for a crew with shorter rotations.'
];
const workHistory = {
  'Rookie Spacer': 'Took their first station watch at',
  'Veteran Pilot': 'Flew the relief watch out of',
  'Dockside Mechanic': 'Kept pressure seals and yard tugs running at',
  'Ex-Navy Officer': 'Took their last navy posting near',
  'Salvage Rat': 'Stripped drives and reactor housings at',
  'Corporate Clerk': 'Handled tenders and demurrage claims in',
  'Frontier Medic': 'Pulled clinic and transport watches at',
  'Black Market Runner': 'Learned the small-berth trade around',
  'Gate Technician': 'Serviced the approach beacons at',
  'Security Contractor': 'Screened convoys and wrote incident reports out of',
  'Relief Coordinator': 'Moved patients and short supplies through',
  'Pressure Technician': 'Signed off pressure tests and worked loss-of-air calls at',
  'Convoy Gunnery Chief': 'Ran the escort watch and trained replacements at',
  'Expedition Quartermaster': 'Packed survey crews for the return from',
  'Circuit Dispatcher': 'Booked return loads and found replacement carriers at',
  'Hull Rigger': 'Learned to shore up unstable wrecks around'
};
const cleanTraits = (drawn, pool) => {
  const usable = (name, result) => !result.includes(name) && !result.includes(opposite[name]);
  const result = drawn.filter((name, index) => usable(name, drawn.slice(0, index)));
  for (const name of pool) {
    if (result.length >= drawn.length) break;
    if (usable(name, result)) result.push(name);
  }
  return result;
};
export default class CrewGenerator {
  constructor({ rng, archetypes, traits }) {
    this.rng = rng;
    this.archetypes = archetypes;
    this.generalArchetypes = archetypes.filter((archetype) => !archetype.localOnly);
    this.traits = [...new Set(traits)];
  }

  pickSpecies() {
    const total = speciesRollTable.reduce((sum, item) => sum + item.weight, 0);
    let roll = this.rng.int(1, total);
    for (const item of speciesRollTable) {
      roll -= item.weight;
      if (roll <= 0) return item.key;
    }
    return 'human';
  }

  generateCandidate(professions = null, port = null) {
    const draw = this.rng.state;
    const local = professions && this.archetypes.filter(({ name }) => professions.includes(name));
    const archetype = this.rng.pick(local?.length ? local : this.generalArchetypes.length ? this.generalArchetypes : this.archetypes);
    const fallback = `${this.rng.pick(FIRST_NAMES)} ${this.rng.pick(LAST_NAMES)}`;
    const attributes = Object.fromEntries(
      Object.entries(archetype.baseAttributes).map(([key, base]) => [key, Math.max(1, Math.min(100, base + this.rng.int(-10, 10)))])
    );

    const traitCount = Math.min(this.traits.length, this.rng.int(2, 3));
    const picked = new Set();
    while (picked.size < traitCount) picked.add(this.rng.pick(this.traits));
    const traits = cleanTraits([...picked], this.traits);

    const rolePreference = archetype.role ?? jobSkills.reduce((best, skill) => attributes[skill] > attributes[best] ? skill : best);

    const wageVariance = this.rng.int(-20, 30);
    const wage = Math.max(90, archetype.wage + wageVariance);

    const localKey=localPeople(systemById[port]?.region);
    const pick=this.pickSpecies();
    const seed=hashString(`${this.rng.seed}|${draw}|${fallback}`);
    const visitor=port && pick==='human' && (seed>>>10)%10===0 ? ['proti','tendu','mubb'][(seed>>>15)%3] : pick;
    const speciesKey=localKey && localKey!=='human' && seed%100<55 ? localKey : visitor;
    const name=localName(speciesKey,seed,fallback);
    const morale = this.rng.int(55, 85);
    const fatigue = this.rng.int(5, 25);
    const loyalty = this.rng.int(45, 85);
    const history = this.rng.pick(HISTORIES);
    const station = systemById[port];
    const person = new CrewMember({
      name,
      attributes,
      morale,
      fatigue,
      loyalty,
      wage,
      traits,
      archetype: archetype.name,
      personalHistory: station && workHistory[archetype.name] ? `${workHistory[archetype.name]} ${station.short}.` : history,
      rolePreference,
      riskTolerance: this.rng.int(20, 90),
      discipline: this.rng.int(30, 90),
      greed: this.rng.int(15, 90),
      hiddenPotential: this.rng.int(20, 95),
      species: speciesKey,
      speciesModifiers: species[speciesKey]?.modifiers ?? {}
    });
    const identity = hashString(`${this.rng.seed}|${draw}|${name}|${speciesKey}`);
    person.appearance.seed = identity;
    person.pronouns = pronouns[(identity >>> 5) % pronouns.length];
    if (station && workHistory[archetype.name]) person.personalHistory += ' ' + pastJobs[(identity >>> 12) % pastJobs.length];
    if (station) person.recruitmentPort = station.id;
    return person;
  }

  generateBatch(count) {
    return Array.from({ length: count }, () => this.generateCandidate());
  }

  generateUniqueBatch(count, existingNames = new Set(), port = null) {
    const uniqueNames = new Set(existingNames);
    const candidates = [];
    let attempts = 0;
    while (candidates.length < count && attempts < count * 20) {
      attempts += 1;
      const candidate = this.generateCandidate(candidates.length < 2 ? PORT_RECRUITMENT[port] : null, port);
      if (uniqueNames.has(candidate.name)) continue;
      uniqueNames.add(candidate.name);
      candidates.push(candidate);
    }
    return candidates;
  }
}
