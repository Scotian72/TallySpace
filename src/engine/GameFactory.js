import Company from './Company.js';
import Ship from './Ship.js';
import CrewMember from './CrewMember.js';
import ContractBoard from './ContractBoard.js';
import { createLoan } from './Loan.js';
import { captainArchetypesById } from '../data/captainArchetypes.js';
import { starterShipsById } from '../data/starterShips.js';
import { DIFFICULTIES, ARCHETYPE_PERKS, STARTING_REPUTATION } from '../data/rules.js';

// What the bank lends you for a given hull and difficulty.
export function loanPrincipalFor(shipTemplate, difficulty = 'normal') {
  const d = DIFFICULTIES[difficulty] ?? DIFFICULTIES.normal;
  return Math.round((shipTemplate.shipValue * d.loanFactor) / 1000) * 1000;
}

export function createGameFromSetup({
  rng, crewGenerator, systemsById, day = 1, captainName, captainArchetypeId, commandStyle,
  selectedCompanionIds, selectedStarterShipId, companionCandidates, difficulty = 'normal'
}) {
  const archetype = captainArchetypesById[captainArchetypeId];
  const shipTemplate = starterShipsById[selectedStarterShipId];
  const diff = DIFFICULTIES[difficulty] ?? DIFFICULTIES.normal;
  const company = new Company({ name: `${captainName.trim().split(/\s+/).pop()} Haulage`, startingCash: diff.startCash });
  const contractBoard = new ContractBoard({ rng, systemsById });

  const mods = archetype.attributeModifiers;
  const founder = new CrewMember({
    name: captainName.trim(), archetype: archetype.name, traits: [...archetype.traits], rolePreference: 'command',
    attributes: { command: 58 + (mods.command ?? 0), navigation: 52 + (mods.navigation ?? 0), engineering: 52 + (mods.engineering ?? 0), tactical: 48 + (mods.tactical ?? 0) },
    wage: 0, morale: 78, loyalty: 100, fatigue: 10, discipline: 70, personalHistory: archetype.background
  });
  founder.isFounder = true;
  founder.setCaptainStatus(true);
  founder.commandStyle = commandStyle;
  founder.captainArchetypeId = archetype.id;

  const ship = new Ship({ name: shipTemplate.name, fuel: shipTemplate.startingFuel, fuelCapacity: shipTemplate.fuelCapacity, dailyFuelConsumption: shipTemplate.dailyFuel, location: 'new-canaan' });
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

  const principal = loanPrincipalFor(shipTemplate, difficulty);
  const loan = createLoan({ principal, apr: diff.apr, startDay: day });
  const reputation = Math.max(0, STARTING_REPUTATION + (ARCHETYPE_PERKS[archetype.id]?.startRep ?? 0));
  contractBoard.refreshContracts(day, 'new-canaan', { reputation });

  return {
    company, starterShip: ship, contractBoard, loan, reputation,
    setupChoices: { captainArchetypeId, selectedCompanionIds, selectedStarterShipId, commandStyle, difficulty },
    startupLogMessages: [
      `${company.name} registered at New Canaan Station with $${company.cash.toLocaleString()} in the account.`,
      `Canaan Mutual financed the ${ship.name}: $${principal.toLocaleString()} at ${(diff.apr * 100).toFixed(0)}% APR, $${loan.weeklyPayment.toLocaleString()} due every 7 days from day ${loan.nextDueDay}.`,
      `Captain ${founder.name} took command (${archetype.name}, ${commandStyle}).`
    ]
  };
}
