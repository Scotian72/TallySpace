import { formatTallies } from '../currency.js';
import Company from './Company.js';
import Ship from './Ship.js';
import CrewMember from './CrewMember.js';
import ContractBoard from './ContractBoard.js';
import { createLoan } from './Loan.js';
import { captainArchetypesById } from '../data/captainArchetypes.js';
import { starterShipsById } from '../data/starterShips.js';
import { DIFFICULTIES, ARCHETYPE_PERKS, STARTING_REPUTATION } from '../data/rules.js';
import { ARTICLES, articleKey } from '../data/partnership.js';
import { originKey, background } from '../data/founding.js';
import { DERELICT_RULES, DERELICT_LORE, FRIEND_SPECIALTIES, PRONOUNS, SKIFF } from '../data/derelict.js';
import { species } from '../data/species.js';
import { STARTING_PORTS } from '../data/startingPorts.js';
import { GATE_RULES } from '../data/regions.js';
import { SPECIALIST_CAREERS } from '../data/specialistWork.js';
import { POSTS } from '../data/officers.js';

// What the bank lends you for a given hull and difficulty.
export function loanPrincipalFor(shipTemplate, difficulty = 'normal', startPort = 'new-canaan') {
  const d = DIFFICULTIES[difficulty] ?? DIFFICULTIES.normal;
  const licence = Object.hasOwn(STARTING_PORTS, startPort) && startPort !== 'new-canaan' ? GATE_RULES.licencePrice : 0;
  return Math.round((shipTemplate.shipValue * d.loanFactor) / 1000) * 1000 + licence;
}

export function createGameFromSetup({
  rng, crewGenerator, systemsById, day = 1, captainName, captainArchetypeId, commandStyle,
  selectedCompanionIds, selectedStarterShipId, companionCandidates, difficulty = 'normal', captainSpecies = 'human', startPort = 'new-canaan', specialty
}) {
  const career = Object.hasOwn(SPECIALIST_CAREERS, specialty) ? SPECIALIST_CAREERS[specialty] : null;
  const port = Object.hasOwn(STARTING_PORTS, startPort) ? startPort : 'new-canaan';
  const archetype = captainArchetypesById[captainArchetypeId];
  const shipTemplate = starterShipsById[selectedStarterShipId];
  const diff = DIFFICULTIES[difficulty] ?? DIFFICULTIES.normal;
  const company = new Company({ name: `${captainName.trim().split(/\s+/).pop()} ${career ? { hunter: 'Recovery Service', salvager: 'Salvage', surveyor: 'Survey' }[specialty] : 'Haulage'}`, startingCash: diff.startCash });
  const contractBoard = new ContractBoard({ rng, systemsById });

  const mods = archetype.attributeModifiers;
  const founder = new CrewMember({
    name: captainName.trim(), species: species[captainSpecies] ? captainSpecies : 'human', archetype: archetype.name, traits: [...archetype.traits], rolePreference: 'command',
    attributes: { command: 58 + (mods.command ?? 0), navigation: 52 + (mods.navigation ?? 0), engineering: 52 + (mods.engineering ?? 0), tactical: 48 + (mods.tactical ?? 0) },
    wage: 0, morale: 78, loyalty: 100, fatigue: 10, discipline: 70, personalHistory: archetype.background
  });
  founder.isFounder = true;
  founder.setCaptainStatus(true);
  founder.commandStyle = commandStyle;
  founder.captainArchetypeId = archetype.id;

  const ship = new Ship({ name: shipTemplate.name, fuel: shipTemplate.startingFuel, fuelCapacity: shipTemplate.fuelCapacity, dailyFuelConsumption: shipTemplate.dailyFuel, location: port });
  Object.assign(ship, {
    registry: shipTemplate.registry, hullClass: shipTemplate.hullClass, templateId: shipTemplate.id, role: shipTemplate.role,
    minCrew: shipTemplate.minCrew, maxCrew: shipTemplate.maxCrew, optimalCrew: shipTemplate.optimalCrew,
    cargoCapacity: shipTemplate.cargoCapacity, utilitySlots: shipTemplate.utilitySlots, shipValue: shipTemplate.shipValue, contractScale: shipTemplate.contractScale,
    quirks: [...shipTemplate.quirks]
  });
  ship.compartments = Object.fromEntries(Object.entries(shipTemplate.compartments).map(([k, v]) => [k, v.condition]));
  ship.integrity = ship.compartments.hull;
  ship.assignCaptain(founder);

  company.addShip(ship);
  company.addCrewMember(founder);
  companionCandidates
    .filter((c) => selectedCompanionIds.includes(c.id))
    .forEach((c) => company.addCrewMember(new CrewMember({
      name: c.name, species: c.species, archetype: c.archetype, rolePreference: c.rolePreference, traits: c.traits,
      attributes: { ...c.attributes }, wage: c.wage, personalHistory: c.backstory, loyalty: c.loyalty, morale: c.morale, fatigue: c.fatigue
    })));

  // Fill out the crew to ~70% of optimal with named deckhands.
  const targetCrew = Math.max(shipTemplate.minCrew, Math.round(shipTemplate.optimalCrew * 0.7));
  const taken = new Set(company.crew.map((c) => c.name));
  while (company.crew.length < targetCrew) {
    const hand = crewGenerator.generateCandidate();
    if (taken.has(hand.name)) continue;
    taken.add(hand.name);
    hand.archetype = 'Deckhand';
    hand.wage = rng.int(105, 130);
    hand.baseWage = hand.wage;
    hand.attributes = { command: rng.int(38, 52), navigation: rng.int(40, 55), engineering: rng.int(40, 55) };
    hand.attributes.tactical = Math.round((hand.attributes.command + hand.attributes.navigation) / 2) - 2;
    hand.rolePreference = 'operations';
    company.addCrewMember(hand);
  }
  ship.crewCount = company.crew.length;

  const principal = loanPrincipalFor(shipTemplate, difficulty, port);
  const loan = createLoan({ principal, apr: diff.apr, startDay: day });
  const reputation = Math.max(0, STARTING_REPUTATION + (ARCHETYPE_PERKS[archetype.id]?.startRep ?? 0));
  contractBoard.refreshContracts(day, port, { reputation });

  return {
    company, starterShip: ship, contractBoard, loan, reputation, regionalLicence: port !== 'new-canaan',
    setupChoices: { captainArchetypeId, selectedCompanionIds, selectedStarterShipId, commandStyle, difficulty, ...(port !== 'new-canaan' ? { startPort: port } : {}),
      ...(career ? { specialty } : {}) },
    startupLogMessages: [
      `${company.name} registered at ${systemsById[port].name} with ${formatTallies(company.cash)} in the account.`,
      `The Forge financed the ${ship.name}: ${formatTallies(principal)} at ${(diff.apr * 100).toFixed(0)}% APR, ${formatTallies(loan.weeklyPayment)} due every 7 days from day ${loan.nextDueDay}.`,
      `Captain ${founder.name} took command (${archetype.name}, ${commandStyle}).`,
      ...(career ? [`${career.office} commissions are open at the local Contract Centre.`] : [])
    ]
  };
}

// ------------------------------------------------------------ the derelict start
// You and your best friend, a five-berth skiff, no loan, very little money,
// docked at Hollow Drift with a derelict in orbit nearby. See Derelict.js.
import { creationFace } from './Appearance.js';
export function createDerelictGameFromSetup({
  rng, systemsById, day = 1, captainName, captainArchetypeId, commandStyle = 'Measured', captainSpecies = 'human', captainPronouns = 'they', captainFace = 0, tiered = false,
  difficulty = 'normal', skiffName = '', friend = {}
}) {
  const archetype = captainArchetypesById[captainArchetypeId] ?? Object.values(captainArchetypesById)[0];
  const charter=articleKey(friend.articles);
  const startCash = (DERELICT_RULES.startCash[difficulty] ?? DERELICT_RULES.startCash.normal)+ARTICLES[charter].cash;
  const friendName = (friend.name ?? '').trim() || 'Sam Okafor';
  const company = new Company({ name: `${captainName.trim().split(/\s+/).pop()} & ${friendName.split(/\s+/).pop()}`, startingCash: startCash });
  const contractBoard = new ContractBoard({ rng, systemsById });
  const station = DERELICT_RULES.station;

  const mods = archetype.attributeModifiers;
  const founder = new CrewMember({
    name: captainName.trim(), species: species[captainSpecies] ? captainSpecies : 'human', archetype: archetype.name, traits: [...archetype.traits], rolePreference: 'command',
    attributes: { command: 58 + (mods.command ?? 0), navigation: 52 + (mods.navigation ?? 0), engineering: 52 + (mods.engineering ?? 0), tactical: 48 + (mods.tactical ?? 0) },
    wage: 0, morale: 80, loyalty: 100, fatigue: 10, discipline: 70, personalHistory: archetype.background
  });
  founder.isFounder = true;
  founder.setCaptainStatus(true);
  founder.commandStyle = commandStyle;
  founder.captainArchetypeId = archetype.id;

  founder.pronouns = Object.hasOwn(PRONOUNS, captainPronouns) ? captainPronouns : 'they';
  const spec = FRIEND_SPECIALTIES[friend.specialty] ?? FRIEND_SPECIALTIES.engineer;
  const origin=originKey(friend.origin);
  const history=background(origin);
  const attributes={...spec.attributes};
  for(const [skill,n] of Object.entries(history.stats))attributes[skill]+=n;
  const mate = new CrewMember({
    name: friendName, species: species[friend.species] ? friend.species : 'human', archetype: `${origin==='childhood'?'Best friend':history.label} · ${spec.label}`, traits: [history.loyalty>=90?'Loyal':origin==='venture'?'Greedy':'Disciplined'],
    rolePreference: POSTS[spec.post].skill,
    attributes, wage: 0, morale: 80, loyalty: history.loyalty, fatigue: 10, discipline: 65,
    personalHistory: `Helped finance the ${skiffName.trim() || SKIFF.defaultName}. ${history.story}`
  });
  founder.appearance=creationFace(founder.name,founder.species,'captain',captainFace);
  mate.appearance=creationFace(mate.name,mate.species,'friend',friend.face);
  mate.isPartner = true;
  mate.bornDay=day-365*history.age;
  mate.pronouns = PRONOUNS[friend.pronouns] ? friend.pronouns : 'they';
  mate.baseWage = 0;
  mate.hiddenPotential = Math.max(mate.hiddenPotential ?? 60, 78);
  mate.joinedDay = day;

  const t = SKIFF;
  const ship = new Ship({ name: skiffName.trim() || t.defaultName, fuel: t.startingFuel, fuelCapacity: t.fuelCapacity, dailyFuelConsumption: t.dailyFuel, location: station });
  Object.assign(ship, {
    registry: t.registry, hullClass: t.hullClass, templateId: t.id, role: t.role,
    minCrew: t.minCrew, maxCrew: t.maxCrew, optimalCrew: t.optimalCrew,
    cargoCapacity: t.cargoCapacity, utilitySlots: t.utilitySlots, shipValue: t.shipValue, contractScale: t.contractScale,
    quirks: [...t.quirks], acquiredDay: day
  });
  ship.compartments = { ...t.compartments };
  ship.integrity = ship.compartments.hull;
  ship.assignCaptain(founder);

  company.addShip(ship);
  company.addCrewMember(founder);
  company.addCrewMember(mate);
  if (spec.post) { mate.post = spec.post; mate.postDays = { [spec.post]: 0 }; }
  ship.crewCount = company.crew.length;

  // No loan: everything you had went into the skiff.
  const loan = { ...createLoan({ principal: 0, apr: 0, startDay: day }), lender: 'nobody', nextDueDay: Number.MAX_SAFE_INTEGER };
  const reputation = Math.max(0, STARTING_REPUTATION + (ARCHETYPE_PERKS[archetype.id]?.startRep ?? 0));
  contractBoard.refreshContracts(day, station, { reputation });
  const L = DERELICT_LORE;
  const first = captainName.trim().split(/\s+/)[0];
  const p = PRONOUNS[mate.pronouns];

  return {
    company, starterShip: ship, contractBoard, loan, reputation,
    setupChoices: { scenario: 'derelict', captainArchetypeId: archetype.id, commandStyle, difficulty, captainSpecies, captainPronouns: founder.pronouns,
      ...(tiered === true ? { tiered: true } : {}),
      skiffName: ship.name, friend: { articles:charter, origin, name: friendName, species: mate.species, pronouns: mate.pronouns, specialty: friend.specialty ?? 'engineer' } },
    startupLogMessages: [
      `${first} and ${friendName.split(/\s+/)[0]} put every Galactic Tally they had into the ${ship.name}, a five-berth skiff that barely flies, and went out to see what was out there. ${formatTallies(startCash)} left in the account.`,
      `Sensors pick up a hull in orbit round ${L.moon}, a moon of the gas giant ${L.gasGiant}, a day out from ${systemsById[station].name}.`,
      `Whalom keel marks. Their people fled 317 years ago. The Free Fleet rebuilt her as a ${L.shipClass} ship before ${L.war} ended. Two hundred years adrift. 18 berths, heavy armour, a hangar bay, and a survey suite still bolted to her spine. The hull plate reads "${L.plate}". Her crew abandoned her and scrubbed every log.`,
      `Her orbit is decaying. ${friendName.split(/\s+/)[0]} works it out: about ${DERELICT_RULES.timer[difficulty] ?? DERELICT_RULES.timer.normal} days. Salvage law is simple: get her flying and she's yours. ${p.Subj} ${p.is === 'are' ? 'are' : 'is'} already making a list of parts.`
    ]
  };
}
