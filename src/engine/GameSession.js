// GameSession owns the whole simulation: state, rules, player actions, and
// save/load. It never touches the DOM, so the same code runs in the browser,
// in the autoplay bot's sandbox, and in Node (tools/run-bot.mjs).
import RNG, { makeSeed } from './RNG.js';
import Company from './Company.js';
import Ship from './Ship.js';
import CrewMember from './CrewMember.js';
import ContractBoard from './ContractBoard.js';
import CrewGenerator from './CrewGenerator.js';
import { createGameFromSetup } from './GameFactory.js';
import { GAME_VERSION, SAVE_VERSION } from '../constants.js';
import { systems, systemById } from '../data/systems.js';
import { species } from '../data/species.js';
import { crewArchetypes } from '../data/crewArchetypes.js';
import { traits } from '../data/traits.js';

const LEDGER_DAYS_KEPT = 30;
const CRITICAL_SYSTEMS = ['hull', 'engines', 'lifeSupport', 'reactor'];
const REPAIR_SCOPES = {
  HULL: (key) => key === 'hull',
  CRITICAL: (key) => CRITICAL_SYSTEMS.includes(key),
  ALL: () => true
};
export const REPAIR_LABELS = { HULL: 'Hull patch', CRITICAL: 'Critical repairs', ALL: 'Full overhaul' };

function deepCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

function emptyLedgerRow() {
  return { income: 0, wages: 0, fuel: 0, repair: 0, otherExpense: 0 };
}

export default class GameSession {
  constructor({ rng }) {
    this.rng = rng;
    this.crewGenerator = new CrewGenerator({ rng, archetypes: crewArchetypes, traits });
    this.day = 1;
    this.company = null;
    this.ship = null;
    this.contractBoard = null;
    this.setupChoices = null;
    this.selectedContractId = null;
    this.ledger = {};
    this.lastMessage = '';
  }

  // ---------------------------------------------------------------- creation

  static newGame({ rng = new RNG(makeSeed()), setup, companionCandidates }) {
    const session = new GameSession({ rng });
    const result = createGameFromSetup({ rng, systemsById: systemById, day: 1, ...setup, companionCandidates });
    session.company = result.company;
    session.ship = result.starterShip;
    session.contractBoard = result.contractBoard;
    session.setupChoices = result.setupChoices;
    session.ensureLedger(session.day);
    (result.startupLogMessages ?? []).forEach((message) => session.company.logEvent(message, session.day));
    session.generateRecruitmentPool(session.day);
    return session;
  }

  static fromSave(data) {
    if (!data || typeof data !== 'object') throw new Error('Save data is empty or not an object.');
    if (data.saveVersion !== SAVE_VERSION) throw new Error(`Unsupported save version: ${data.saveVersion ?? 'unknown'} (expected ${SAVE_VERSION}).`);
    ['day', 'rng', 'company', 'ships', 'contractBoard'].forEach((field) => {
      if (!(field in data)) throw new Error(`Save is missing required field: ${field}`);
    });

    const rng = new RNG(data.rng.seed);
    rng.setState(data.rng);
    const session = new GameSession({ rng });
    session.day = data.day;
    session.setupChoices = data.setupChoices ?? null;
    session.selectedContractId = data.selectedContractId ?? null;
    session.ledger = deepCopy(data.ledger ?? {});

    const toCrew = (raw) => Object.assign(new CrewMember({ name: raw.name, attributes: {} }), deepCopy(raw));
    const company = new Company({ name: data.company.name, startingCash: data.company.cash });
    company.eventLog = [...(data.company.eventLog ?? [])];
    company.crewEfficiency = data.company.crewEfficiency ?? 1;
    company.crew = (data.company.crew ?? []).map(toCrew);
    company.availableCrew = (data.company.availableCrew ?? []).map(toCrew);

    company.fleet = data.ships.map((raw) => {
      const { captainIndex, ...fields } = deepCopy(raw);
      const ship = Object.assign(new Ship({ name: fields.name }), fields);
      ship.captain = Number.isInteger(captainIndex) ? company.crew[captainIndex] ?? null : null;
      return ship;
    });

    const board = new ContractBoard({ rng, systemsById: systemById });
    board.contracts = deepCopy(data.contractBoard.contracts ?? []);
    board.lastRefreshDay = data.contractBoard.lastRefreshDay ?? 0;
    board.nextId = data.contractBoard.nextId ?? board.contracts.length + 1;

    session.company = company;
    session.ship = company.fleet[0];
    session.contractBoard = board;
    session.ship.crewCount = company.crew.length;
    return session;
  }

  toSave() {
    const { company } = this;
    return {
      saveVersion: SAVE_VERSION,
      gameVersion: GAME_VERSION,
      savedAt: new Date().toISOString(),
      day: this.day,
      rng: this.rng.getState(),
      setupChoices: this.setupChoices,
      selectedContractId: this.selectedContractId,
      ledger: deepCopy(this.ledger),
      company: {
        name: company.name,
        cash: company.cash,
        crewEfficiency: company.crewEfficiency ?? 1,
        eventLog: company.eventLog.slice(0, 300),
        crew: company.crew.map((c) => deepCopy(c)),
        availableCrew: company.availableCrew.map((c) => deepCopy(c))
      },
      ships: company.fleet.map((ship) => {
        const { captain, ...fields } = ship;
        return { ...deepCopy(fields), captainIndex: captain ? company.crew.indexOf(captain) : null };
      }),
      contractBoard: {
        contracts: deepCopy(this.contractBoard.contracts),
        lastRefreshDay: this.contractBoard.lastRefreshDay,
        nextId: this.contractBoard.nextId
      }
    };
  }

  // Short summary used by the "Continue" screen.
  static describeSave(data) {
    const captain = data?.ships?.[0]?.captainIndex != null ? data.company?.crew?.[data.ships[0].captainIndex] : null;
    return {
      day: data?.day ?? '?',
      cash: data?.company?.cash ?? 0,
      shipName: data?.ships?.[0]?.name ?? 'Unknown ship',
      captainName: captain?.name ?? 'No captain',
      savedAt: data?.savedAt ?? null
    };
  }

  // ------------------------------------------------------------------ helpers

  log(message) {
    this.company.logEvent(message, this.day);
    return message;
  }

  // Player-facing result: logs the message and remembers it for the status bar.
  say(message, ok = true) {
    this.log(message);
    this.lastMessage = message;
    return { ok, message };
  }

  ensureLedger(day) {
    if (!this.ledger[day]) this.ledger[day] = emptyLedgerRow();
    const cutoff = day - LEDGER_DAYS_KEPT;
    Object.keys(this.ledger).forEach((key) => { if (Number(key) < cutoff) delete this.ledger[key]; });
    return this.ledger[day];
  }

  trackFinance(entries) {
    const row = this.ensureLedger(this.day);
    Object.entries(entries).forEach(([key, value]) => { row[key] += value; });
  }

  getRecentSum(key, window = 10) {
    let total = 0;
    for (let d = Math.max(1, this.day - window + 1); d <= this.day; d += 1) total += this.ledger[d]?.[key] ?? 0;
    return total;
  }

  get currentSystem() { return systemById[this.ship.location]; }
  get dailyWages() { return this.company.crew.reduce((sum, c) => sum + c.wage, 0); }

  getBestCrew(attribute) {
    return this.company.crew.reduce((best, c) => (c.attributes[attribute] > (best?.attributes[attribute] ?? -1) ? c : best), null);
  }

  // Fuel needed for one jump: better navigators save fuel, damaged engines waste it.
  getJumpFuelCost() {
    const { ship } = this;
    const navigator = this.getBestCrew('navigation');
    const navSkill = navigator?.attributes.navigation ?? 50;
    const navOfficerBonus = Math.max(0, (navSkill - 55) / 30);
    const damagePenalty = (100 - (ship.compartments.engines ?? 100)) / 20;
    const quirkPenalty = ship.quirks.includes('Fuel Inefficient') ? 1.2 : 1;
    return Math.max(5, Math.round((12 - (navSkill - 50) / 12 + damagePenalty) * quirkPenalty * (1 - navOfficerBonus)));
  }

  // Shared launch checks for both free travel and contract departures.
  getLaunchBlocker(fuelNeeded) {
    const { ship } = this;
    if (ship.travelPlan) return `${ship.name} is already in transit.`;
    if (!ship.captain) return `${ship.name} cannot launch: no captain assigned.`;
    if (this.company.crew.length < (ship.minCrew ?? 1)) return `${ship.name} cannot launch: need ${ship.minCrew} crew.`;
    if (ship.integrity < 20) return `${ship.name} cannot launch: hull too damaged.`;
    if (ship.fuel < fuelNeeded) return `${ship.name} cannot launch: needs ${fuelNeeded} fuel, has ${ship.fuel}.`;
    return null;
  }

  launch({ to, baseDays, contractId = null }) {
    const fuelCost = this.getJumpFuelCost();
    const speed = this.ship.getOperationModeModifiers().speedMultiplier;
    const days = Math.max(1, Math.ceil(baseDays / speed));
    this.ship.fuel = Math.max(0, this.ship.fuel - fuelCost);
    this.ship.travelPlan = { from: this.ship.location, to, daysRemaining: days, totalDays: days, contractId };
    return { days, fuelCost };
  }

  // ------------------------------------------------------------ player actions

  hireCrew(index) {
    const candidate = this.company.availableCrew[index];
    if (!candidate) return { ok: false, message: 'Candidate no longer available.' };
    if (this.company.crew.length >= this.ship.maxCrew) return this.say('Cannot hire: crew capacity reached.', false);
    if (this.company.cash < candidate.wage) return this.say(`Cannot hire ${candidate.name}: insufficient cash.`, false);
    const hired = this.company.hireCandidate(index);
    this.ship.crewCount = this.company.crew.length;
    this.trackFinance({ otherExpense: hired.wage });
    return this.say(`Hired ${hired.name} (${hired.archetype}, ${species[hired.species]?.name ?? 'Human'}) — signing bonus $${hired.wage}.`);
  }

  assignCaptain(index) {
    const crewMember = this.company.crew[index];
    if (!crewMember) return { ok: false, message: 'Crew member not found.' };
    this.company.crew.forEach((member) => member.setCaptainStatus(false));
    crewMember.setCaptainStatus(true);
    this.ship.assignCaptain(crewMember);
    return this.say(`${crewMember.name} assigned as captain.`);
  }

  restCrew() {
    if (!this.company.crew.length) return { ok: false, message: 'No crew to rest.' };
    const restCost = Math.round(this.dailyWages * 0.65);
    if (this.company.cash < restCost) return this.say(`Cannot rest crew: need $${restCost}, have $${this.company.cash}.`, false);
    this.company.cash -= restCost;
    this.trackFinance({ otherExpense: restCost });
    let mammalianBoost = false;
    this.company.crew.forEach((c) => { c.rest(this.rng); if (c.species === 'mammalian') mammalianBoost = true; });
    if (mammalianBoost) this.log('Mammalian crew morale improved after rest.');
    return this.say(`Crew rested. Cost $${restCost}.`);
  }

  refuel() {
    const system = this.currentSystem;
    const missing = this.ship.fuelCapacity - this.ship.fuel;
    if (this.ship.travelPlan) return this.say('Cannot refuel while in transit.', false);
    if (missing <= 0) return this.say(`${this.ship.name} fuel tanks already full.`, false);
    const fuelToBuy = Math.min(missing, Math.floor(Math.max(0, this.company.cash) / system.fuelPrice));
    if (fuelToBuy <= 0) return this.say(`Cannot refuel: fuel is $${system.fuelPrice}/unit and cash is $${this.company.cash}.`, false);
    const spend = fuelToBuy * system.fuelPrice;
    this.company.cash -= spend;
    this.ship.refuel(fuelToBuy);
    this.trackFinance({ fuel: spend });
    return this.say(`Refueled ${fuelToBuy} units at ${system.name} for $${spend}.`);
  }

  // Repair scopes: HULL (hull only), CRITICAL (hull, engines, life support,
  // reactor) or ALL. A good engineer makes each point cheaper, and spending
  // is capped at available cash so repairs never push the company into debt.
  getRepairQuote(scope = 'CRITICAL') {
    const keys = Object.keys(this.ship.compartments).filter((k) => REPAIR_SCOPES[scope]?.(k) ?? true);
    const damage = keys.reduce((a, k) => a + (100 - this.ship.compartments[k]), 0);
    const engineer = this.getBestCrew('engineering');
    const efficiency = Math.max(0.7, Math.min(1.5, ((engineer?.attributes.engineering ?? 45) / 70) * (this.company.crewEfficiency ?? 1)));
    const costPerPoint = Math.round((140 * this.currentSystem.repairCostModifier) / efficiency);
    const affordablePoints = Math.floor(Math.max(0, this.company.cash) / costPerPoint);
    return { scope, keys, damage, costPerPoint, points: Math.min(damage, affordablePoints), fullCost: damage * costPerPoint, engineer };
  }

  repairShip(scope = 'CRITICAL', budget = Infinity) {
    if (this.ship.travelPlan) return this.say('Cannot use yard repairs while in transit.', false);
    const quote = this.getRepairQuote(scope);
    const label = REPAIR_LABELS[scope] ?? scope;
    if (quote.damage <= 0) return this.say(`${label}: nothing to repair.`, false);
    const points = Math.min(quote.points, Math.floor(budget / quote.costPerPoint));
    if (points <= 0) return this.say(`Cannot repair: yard rate is $${quote.costPerPoint}/point.`, false);
    const restored = this.ship.repairCompartments(points, quote.keys);
    const cost = restored * quote.costPerPoint;
    this.company.cash -= cost;
    this.trackFinance({ repair: cost });
    return this.say(`${label} at ${this.currentSystem.name}: restored ${restored} points for $${cost.toLocaleString()} ($${quote.costPerPoint}/pt).`);
  }

  setShipMode(mode) {
    if (!this.ship.setOperationMode(mode)) return { ok: false, message: `Unknown mode ${mode}.` };
    return this.say(`${this.ship.name} operation mode set to ${mode}.`);
  }

  travel(destinationId) {
    const from = this.currentSystem;
    const to = systemById[destinationId];
    if (this.ship.activeContract) return this.say('Cannot travel freely: finish the active contract first.', false);
    if (!to || !from.connectedSystems.includes(destinationId)) return this.say('Travel denied: destination is not connected.', false);
    const blocker = this.getLaunchBlocker(this.getJumpFuelCost());
    if (blocker) return this.say(blocker, false);
    const { days, fuelCost } = this.launch({ to: destinationId, baseDays: this.rng.int(1, 3) });
    return this.say(`${this.ship.name} departed ${from.name} for ${to.name}. ETA ${days} day(s), ${fuelCost} fuel burned.`);
  }

  selectContract(contractId) {
    this.selectedContractId = contractId;
    const contract = this.contractBoard.contracts.find((c) => c.id === contractId);
    if (!contract) return { ok: false, message: 'Contract no longer available.' };
    this.lastMessage = `Mission selected: ${contract.type} to ${systemById[contract.destination].name}.`;
    return { ok: true, message: this.lastMessage };
  }

  getContractBlocker(contract) {
    if (!contract) return 'Contract no longer available.';
    if (this.ship.activeContract) return 'Ship already has an active contract.';
    if (this.ship.location !== contract.origin) return `Ship is not at ${systemById[contract.origin].name}.`;
    if (this.company.crew.length < contract.requiredCrewMinimum) return `Need ${contract.requiredCrewMinimum} crew.`;
    const fuelNeeded = Math.max(contract.requiredFuelMinimum, this.getJumpFuelCost());
    return this.getLaunchBlocker(fuelNeeded);
  }

  // Accepting a contract launches the ship immediately. The voyage lasts the
  // contract's durationDays (shortened in HIGH mode, lengthened in LOW mode)
  // and resolves on arrival.
  acceptContract(contractId) {
    const contract = this.contractBoard.contracts.find((c) => c.id === contractId);
    const blocker = this.getContractBlocker(contract);
    if (blocker) return this.say(`Contract blocked: ${blocker}`, false);
    this.ship.activeContract = this.contractBoard.acceptContract(contractId);
    this.selectedContractId = null;
    const { days, fuelCost } = this.launch({ to: contract.destination, baseDays: contract.durationDays, contractId });
    return this.say(`Contract accepted: ${contract.type} to ${systemById[contract.destination].name}. Departing now — ${days} day(s), ${fuelCost} fuel burned.`);
  }

  // --------------------------------------------------------- daily simulation

  advanceDays(count = 1) {
    for (let i = 0; i < count; i += 1) this.advanceDay();
    return this.day;
  }

  advanceDay() {
    this.day += 1;
    this.runDailySimulation();
    return this.day;
  }

  generateRecruitmentPool(day = this.day) {
    const existingNames = new Set(this.company.crew.map((c) => c.name));
    this.company.availableCrew = this.crewGenerator.generateUniqueBatch(5, existingNames).slice(0, 5);
    this.company.logEvent(`Recruitment pool refreshed with ${this.company.availableCrew.length} candidates.`, day);
  }

  getCrewEfficiency() {
    const { crew } = this.company;
    if (!crew.length) return 0.3;
    const optimal = Math.max(this.ship.minCrew ?? 1, 1);
    const levelVsOptimal = Math.min(1.2, crew.length / optimal);
    const moraleFactor = crew.reduce((a, c) => a + c.morale, 0) / (crew.length * 100);
    const fatigueFactor = 1 - crew.reduce((a, c) => a + c.fatigue, 0) / (crew.length * 130);
    const speciesFactor = crew.reduce((a, c) => a + (1 + ((c.speciesModifiers.performanceConsistency ?? 0) + (c.speciesModifiers.damageControl ?? 0)) / 4), 0) / crew.length;
    return Math.max(0.3, Number((levelVsOptimal * moraleFactor * fatigueFactor * speciesFactor).toFixed(2)));
  }

  processSpeciesFriction() {
    const { rng, company, ship } = this;
    const present = new Set(company.crew.map((c) => c.species));
    if (present.has('mammalian') && present.has('reptilian') && rng.int(1, 100) <= 10) {
      company.crew.forEach((c) => { c.morale = Math.max(0, c.morale - 1); });
      this.log('Minor crew friction: mammalian and reptilian teams clashed.');
    }
    if (present.has('reptilian') && present.has('avian') && rng.int(1, 100) <= 8) {
      company.crew.forEach((c) => { c.morale = Math.max(0, c.morale - 1); });
      this.log('Minor distrust reported between reptilian and avian crew.');
    }
    if (present.has('amphibian') && ship.integrity < 70 && rng.int(1, 100) <= 18) {
      company.crew.filter((c) => c.species === 'amphibian').forEach((c) => { c.morale = Math.max(0, c.morale - 2); });
      this.log('Amphibian crew morale dipped due to poor ship condition.');
    }
  }

  runDailySimulation() {
    const { rng, company, ship, day } = this;
    this.ensureLedger(day);
    if (day % 5 === 0) this.generateRecruitmentPool(day);
    this.contractBoard.refreshContracts(day, ship.location);

    const wagesToday = this.dailyWages;
    company.cash -= wagesToday;
    this.trackFinance({ wages: wagesToday });
    this.log(`Paid crew wages: $${wagesToday}.`);

    const shipCanOperate = ship.fuel > 0 && Boolean(ship.captain);
    company.crew = company.crew.filter((c) => {
      c.updateDaily(rng, {
        fatigueRange: [2, 6],
        fatigueMultiplier: ship.getOperationModeModifiers().fatigueMultiplier,
        isOperating: shipCanOperate,
        moralePenaltyMultiplier: ship.fuel > 0 ? 1 : 1.8,
        shipIntegrity: ship.integrity,
        role: c.rolePreference
      });
      if (c.species === 'reptilian' && c.fatigue >= 70 && rng.int(1, 100) <= 8) this.log('Reptilian crew maintained stable performance under stress.');
      if (c.species === 'avian' && c.rolePreference === 'navigation' && rng.int(1, 100) <= 8) this.log('Avian navigator improved route efficiency.');
      if (c.species === 'rock' && ship.integrity < 60 && rng.int(1, 100) <= 10) this.log('Rock-based crew contained structural damage effectively.');
      if (c.shouldQuit(rng)) {
        if (ship.captain === c) ship.assignCaptain(null);
        this.log(`${c.name} quit due to low morale and pay pressure.`);
        return false;
      }
      return true;
    });
    ship.crewCount = company.crew.length;

    company.crewEfficiency = this.getCrewEfficiency();
    if (company.crewEfficiency < 0.7) this.log('Crew efficiency reduced by fatigue/morale pressure.');
    if (company.crew.some((c) => c.fatigue >= 90)) this.log('Crew fatigue critical warning.');
    if (company.crew.some((c) => c.morale <= 12)) this.log('Desertion warning: morale collapse risk detected.');
    if (rng.int(1, 100) <= 18) {
      const part = rng.pick(['engines', 'lifeSupport', 'sensors']);
      const wear = ship.applyCompartmentDamage(part, rng.int(1, 3));
      this.log(`Daily wear: ${part} degraded by ${wear}.`);
    }
    this.processSpeciesFriction();
    this.processTravelDay();
  }

  processTravelDay() {
    const { rng, company, ship } = this;
    if (!ship.travelPlan) return;
    this.log(`${rng.pick(['Routine transit', 'Minor system fluctuation', 'Crew tension rising'])}.`);

    if (rng.int(1, 100) <= 22) {
      const eventRoll = rng.int(1, 3);
      if (eventRoll === 1) {
        const shift = rng.int(-4, 3);
        company.crew.forEach((c) => { c.morale = Math.max(0, Math.min(100, c.morale + shift)); });
        this.log(`Minor event: morale shift ${shift >= 0 ? '+' : ''}${shift}.`);
      } else if (eventRoll === 2) {
        const spike = rng.int(4, 10);
        company.crew.forEach((c) => { c.fatigue = Math.min(100, c.fatigue + spike); });
        this.log(`Minor event: fatigue spike +${spike}.`);
      } else {
        const wear = ship.applyDamage(rng.int(1, 4));
        this.log(`Minor event: systems wear, hull integrity -${wear}.`);
      }
    }

    ship.travelPlan.daysRemaining -= 1;
    if (ship.travelPlan.daysRemaining > 0) return;

    const destination = systemById[ship.travelPlan.to];
    ship.location = ship.travelPlan.to;
    const capCommand = ship.captain?.attributes.command ?? 50;
    const hasTrait = (t) => company.crew.some((c) => c.traits.includes(t));
    const risk = Math.max(3,
      Math.max(5, 100 - destination.security)
      + Math.max(0, (80 - ship.integrity) * 0.6)
      + (hasTrait('Reckless') ? 8 : 0)
      + (hasTrait('Cautious') ? -8 : 0)
      + (ship.getOperationModeModifiers().riskMultiplier - 1) * 15
      - (capCommand - 50) / 3);

    if (rng.int(1, 100) <= risk) {
      const damage = ship.applyDamage(rng.int(2, 10));
      this.log(`Travel incident en route to ${destination.name}: hull integrity -${damage}.`);
    }

    this.log(`${ship.name} arrived at ${destination.name}.`);
    if (ship.activeContract && ship.activeContract.destination === destination.id) {
      const successChance = Math.max(20, 90 - ship.activeContract.risk + Math.round(capCommand / 5));
      const roll = rng.int(1, 100);
      this.resolveContract(roll <= successChance ? 'SUCCESS' : roll <= successChance + 20 ? 'PARTIAL' : 'FAILURE');
    }
    ship.travelPlan = null;
    this.contractBoard.refreshContracts(this.day, ship.location);
  }

  resolveContract(result) {
    const { rng, company, ship } = this;
    const contract = ship.activeContract;
    if (!contract) return;
    if (result === 'SUCCESS') {
      const hasTrait = (t) => company.crew.some((c) => c.traits.includes(t));
      const payout = Math.round(contract.payout * ship.getOperationModeModifiers().payoutMultiplier * (hasTrait('Reckless') ? 1.05 : 1) * (hasTrait('Cautious') ? 0.97 : 1));
      company.cash += payout;
      this.trackFinance({ income: payout });
      company.crew.forEach((c) => {
        const levelUps = c.gainExperience(rng.int(25, 45), rng);
        c.morale = Math.min(100, c.morale + rng.int(2, 6));
        levelUps.forEach((e) => this.log(`${c.name} reached level ${e.level}; ${e.stat} +${e.gain}.`));
      });
      this.say(`Contract complete: ${contract.type}. Earned $${payout}.`);
    } else if (result === 'PARTIAL') {
      const payout = Math.round(contract.payout * 0.55);
      company.cash += payout;
      this.trackFinance({ income: payout });
      company.crew.forEach((c) => { c.fatigue = Math.min(100, c.fatigue + rng.int(4, 10)); });
      if (rng.int(1, 100) <= 35) ship.applyCompartmentDamage('engines', rng.int(1, 4));
      this.say(`Contract partial: ${contract.type}. Earned $${payout}. Crew fatigue increased.`);
    } else {
      // One damage roll applied once to the hull (it was previously applied 1.5×).
      const damage = ship.applyDamage(rng.int(4, 14));
      company.crew.forEach((c) => {
        c.morale = Math.max(0, c.morale - Math.max(1, rng.int(3, 9) - Math.round(c.resolve / 30)));
      });
      this.say(`Contract failed: ${contract.type}. Hull integrity -${damage}. Crew morale shaken.`, false);
    }
    ship.totalMissionsCompleted += 1;
    ship.historyLog.unshift(`Day ${this.day}: ${contract.type} resolved as ${result}.`);
    ship.activeContract = null;
  }

  // ------------------------------------------------------------- read models

  computeStatus() {
    const { ship } = this;
    if (ship.integrity < 35) return 'DAMAGED';
    if (this.company.crew.length < (ship.minCrew ?? 1)) return 'LOW CREW';
    if (ship.fuel <= 0) return 'NO FUEL';
    if (ship.activeContract) return 'ON CONTRACT';
    if (ship.travelPlan) return 'TRAVELING';
    return 'IDLE';
  }

  buildAlerts() {
    const { company, ship } = this;
    const alerts = [];
    const avgMorale = company.crew.length ? Math.round(company.crew.reduce((s, c) => s + c.morale, 0) / company.crew.length) : 0;
    const selected = this.contractBoard.contracts.find((c) => c.id === this.selectedContractId);
    if (company.cash < 0) alerts.push({ level: 'critical', label: '🔴 CRITICAL', message: `Company is in debt ($${company.cash.toLocaleString()})` });
    if (!ship.activeContract && !ship.travelPlan) alerts.push({ level: 'critical', label: '🔴 CRITICAL', message: `No active contract — losing $${this.dailyWages}/day` });
    if (!ship.captain) alerts.push({ level: 'critical', label: '🔴 CRITICAL', message: 'No captain assigned' });
    if (ship.fuel <= 0) alerts.push({ level: 'critical', label: '🔴 CRITICAL', message: 'Fuel depleted — ship stranded' });
    if (company.crew.some((c) => c.fatigue >= 80)) alerts.push({ level: 'warning', label: '🟡 WARNING', message: 'Crew fatigue high' });
    if (avgMorale <= 42) alerts.push({ level: 'warning', label: '🟡 WARNING', message: 'Morale dropping' });
    if (selected && selected.risk >= 70) alerts.push({ level: 'warning', label: '🟡 WARNING', message: 'High risk contract selected' });
    const latest = company.eventLog[0] ?? '';
    if (latest.includes('Contract complete')) alerts.push({ level: 'info', label: '🟢 INFO', message: 'Contract completed successfully' });
    if (latest.includes('reached level')) alerts.push({ level: 'info', label: '🟢 INFO', message: 'Crew leveled up' });
    if (!alerts.length) alerts.push({ level: 'info', label: '🟢 INFO', message: 'Systems stable — ready for next move' });
    return alerts.slice(0, 4);
  }

  getMetrics() {
    const { ship, company } = this;
    const dailyWages = this.dailyWages;
    const maintenance = Math.round((100 - ship.integrity) * 4);
    const dailyBurn = dailyWages + maintenance;
    const netIncome10Days = ['income'].reduce((s, k) => s + this.getRecentSum(k), 0)
      - ['wages', 'fuel', 'repair', 'otherExpense'].reduce((s, k) => s + this.getRecentSum(k), 0);
    const recentFuelCost = this.getRecentSum('fuel');
    const recentRepairCost = this.getRecentSum('repair');
    const selected = this.contractBoard.contracts.find((c) => c.id === this.selectedContractId);

    let progressPercent = 0;
    let travelHeadline = 'Awaiting orders.';
    let travelEta = '';
    if (ship.travelPlan) {
      const plan = ship.travelPlan;
      const destination = systemById[plan.to];
      progressPercent = ((plan.totalDays - plan.daysRemaining) / plan.totalDays) * 100;
      travelHeadline = ship.activeContract ? `MISSION EN ROUTE TO ${destination.name.toUpperCase()}` : `EN ROUTE TO ${destination.name.toUpperCase()}`;
      travelEta = `ETA: ${plan.daysRemaining} day(s)`;
    } else if (selected) {
      travelHeadline = `MISSION PREP: ${this.currentSystem.name} → ${systemById[selected.destination].name}`;
      travelEta = `Estimated: ${selected.durationDays} day(s)`;
    }

    let netProjection = `Idle: losing $${dailyBurn.toLocaleString()}/day`;
    let netProjectionType = 'warn';
    if (ship.activeContract) {
      const daysLeft = ship.travelPlan?.daysRemaining ?? ship.activeContract.durationDays;
      const projected = ship.activeContract.payout - dailyBurn * daysLeft;
      netProjection = projected >= 0 ? `On success this contract nets +$${projected.toLocaleString()}` : `This contract will lose -$${Math.abs(projected).toLocaleString()}`;
      netProjectionType = projected >= 0 ? 'good' : 'warn';
    }

    const dailyNetEstimate = Math.max(1, dailyBurn + Math.round((recentFuelCost + recentRepairCost) / 10));
    const bankruptProjection = company.cash <= 0
      ? 'In debt — take a contract now.'
      : `At current spend: cash runs out in ${Math.floor(company.cash / dailyNetEstimate)} days`;

    return {
      dailyWages, dailyBurn, maintenance, recentFuelCost, recentRepairCost, netIncome10Days, bankruptProjection,
      commandState: this.computeStatus(), progressPercent, travelHeadline, travelEta, netProjection, netProjectionType,
      jumpFuelCost: this.getJumpFuelCost(),
      repairQuotes: { HULL: this.getRepairQuote('HULL'), CRITICAL: this.getRepairQuote('CRITICAL'), ALL: this.getRepairQuote('ALL') }, alerts: this.buildAlerts()
    };
  }

  getCrewPoolData() {
    const pools = { engineering: [], navigation: [], command: [] };
    this.company.crew.forEach((c) => {
      const a = c.attributes;
      const best = a.engineering >= a.navigation && a.engineering >= a.command ? 'engineering' : a.navigation >= a.command ? 'navigation' : 'command';
      pools[best].push(c);
    });
    return Object.entries(pools).map(([name, members]) => {
      const speciesBreakdown = members.reduce((acc, m) => { acc[m.species ?? 'human'] = (acc[m.species ?? 'human'] ?? 0) + 1; return acc; }, {});
      const weightedModifiers = {};
      members.forEach((m) => Object.entries(m.speciesModifiers ?? {}).forEach(([k, v]) => { weightedModifiers[k] = (weightedModifiers[k] ?? 0) + v / Math.max(1, members.length); }));
      return { name, count: members.length, speciesBreakdown, weightedModifiers };
    });
  }

  // Human-readable export (for sharing/debugging). Not the save format.
  exportReport() {
    const { company, ship } = this;
    const captain = ship?.captain;
    return {
      version: GAME_VERSION,
      seed: this.rng.seed,
      day: this.day,
      playerCharacter: captain ? { name: captain.name, archetype: captain.archetype, commandStyle: captain.commandStyle ?? this.setupChoices?.commandStyle ?? 'Measured', attributes: { ...captain.attributes }, traits: [...captain.traits], background: captain.personalHistory ?? '' } : null,
      selectedStarterShipId: this.setupChoices?.selectedStarterShipId ?? null,
      setupChoices: this.setupChoices,
      currentSystem: ship.location,
      systems,
      currentContracts: this.contractBoard.contracts,
      activeContracts: company.fleet.map((s) => ({ ship: s.name, contract: s.activeContract })),
      company: { cash: company.cash, ships: company.fleet.length, crew: company.crew.length, crewPools: this.getCrewPoolData(), crewEfficiency: company.crewEfficiency ?? 0 },
      crew: company.crew.map((c) => ({
        name: c.name, archetype: c.archetype, traits: c.traits, experience: c.experience, level: c.level, personalHistory: c.personalHistory,
        rolePreference: c.rolePreference, attributes: { ...c.attributes }, morale: c.morale, fatigue: c.fatigue, loyalty: c.loyalty,
        wage: c.wage, isCaptain: c.isCaptain, species: c.species, speciesModifiers: c.speciesModifiers
      })),
      ships: company.fleet.map((s) => ({
        name: s.name, location: s.location, fuel: s.fuel, fuelCapacity: s.fuelCapacity, integrity: s.integrity,
        captainAssignment: s.captain?.name ?? null, operationMode: s.operationMode, activeContract: s.activeContract, travelPlan: s.travelPlan,
        readiness: s.getReadiness(), historyLog: s.historyLog, quirks: s.quirks, compartments: s.compartments,
        totalMissionsCompleted: s.totalMissionsCompleted, totalDamageTaken: s.totalDamageTaken, repairsPerformed: s.repairsPerformed, crewDeaths: s.crewDeaths
      })),
      eventLog: company.eventLog.slice(0, 300)
    };
  }
}
