import { specialistPlans, buySpecialist } from './SpecialistExpansion.js';
import {supportsPoweredEquipment as habitatPower} from './ShipPower.js';
import {restoreOutfit} from './Provisioning.js';
import { validColours } from '../data/shipColours.js';
import { readWatch, changeWatch } from './WatchPolicy.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { handlingRate, supportCost, quartermaster } from './Quartermaster.js';
import * as Solvency from './Solvency.js';
import { loadOrders } from '../data/commandOrders.js';
import { plotOrder } from './TacticalPlot.js';
import * as Command from './CombatCommand.js';
import * as Watches from './ShipCompanies.js';
import { loadRecord } from './CompanyRecord.js';
import { protectedDays } from '../data/fieldEquipment.js';
import { fieldAction, loadStores, restoreEquipment } from './FieldEquipment.js';
// GameSession owns the whole simulation: state, rules, player actions, the
// daily tick, win/lose conditions, and save/load. It never touches the DOM,
// so the same code runs in the browser, the bot's sandbox, and Node tests.
import { companyCanPost } from './CompanyMarket.js';
import { formatTallies, updateSavedCurrency } from '../currency.js';
import RNG, { makeSeed } from './RNG.js';
import Company, { LOG_LIMIT } from './Company.js';
import Ship, { OPERATION_MODES } from './Ship.js';
import CrewMember, { MAX_LEVEL, XP_PER_LEVEL, xpToNextLevel } from './CrewMember.js';
import ContractBoard from './ContractBoard.js';
import CrewGenerator from './CrewGenerator.js';
import { createGameFromSetup, createDerelictGameFromSetup } from './GameFactory.js';
import { createLoan, loanDeferralQuote, weeklyLoanBill, weeksRemaining } from './Loan.js';
import { computeShipModifiers, modValue, personalEffects } from './Modifiers.js';
import { maybeTriggerEvent, resolveEvent, startEvent, opportunity, eventOptions, letOpportunityPass } from './EventDirector.js';
import { computeCareer } from './Career.js';
import { validateSave } from './SaveValidator.js';
import * as Yard from './Shipyard.js';
import * as Fleet from './Fleet.js';
import * as Comeback from './Comeback.js';
import { commandReserve, resumeCommand } from './BattleLoss.js';
import * as FleetCommand from './FleetCommand.js';
import * as RemoteFleetCombat from './RemoteFleetCombat.js';
import { coordinatePatrolRelief, watchAssistance } from './CombatRelief.js';
import * as PublicDistress from './PublicDistress.js';
import * as PatrolContracts from './PatrolContracts.js';
import { answerAuthorityRequest, authorityRequest } from './CaptainAuthority.js';
import * as Payroll from './Payroll.js';
import * as Debt from './DebtRecovery.js';
import * as Pursuit from './RecoveryPursuit.js';
import * as Warrants from './PirateWarrants.js';
import * as Fittings from './FittingMarket.js';
import * as Mining from './Mining.js';
import * as MiningPatrol from './MiningPatrol.js';
import { MINING_RULES } from '../data/mining.js';
import * as Wages from './WageArrears.js';
import * as FleetRelief from './FleetRelief.js';
import * as ShipRecovery from './ShipRecovery.js';
import * as Powers from './PowerIndustry.js';
import * as DesignOffice from './DesignOffice.js';
import * as Hangar from './Hangar.js';
import * as Wing from './CarrierWing.js';
import * as Specialist from './SpecialistWork.js';
import { radioBlocker } from './FleetAuthority.js';
import { reconcileFormation, setBattleOrder } from './BattleFormation.js';
import * as CarrierSorties from './CarrierSorties.js';
import * as Robotics from './Robotics.js';
import * as Contacts from './Contacts.js';
import * as Intelligence from './Intelligence.js';
import { portraitIdentity } from './Appearance.js';
import * as Distress from './Distress.js';
import * as Demand from './Demand.js';
import { specialistOf } from '../data/robotics.js';
import * as ServiceRoutes from './ServiceRoutes.js';
import * as SupplyChain from './SupplyChain.js';
import { distressFuel, resolveFleetCall } from './FleetCalls.js';
import * as Reach from './Reach.js';
import * as Regions from './Regions.js';
import { profession, bargain, captainPlan } from './Professions.js';
import * as Academy from './Academy.js';
import * as Officers from './Officers.js';
import { renameCrew } from './CrewNames.js';
import { answerCrewReview, safetyBlocker, safetyUpdate, safetyUpdateLines } from './CrewSafety.js';
import { loadCrewJobs, noteJobMoment, rememberJob } from './CrewJobMemory.js';
import * as CrewCareer from './CrewCareer.js';
import { credentialOdds } from './CrewCredentials.js';
import * as Dispatch from './Dispatches.js';
import * as Postal from './PostOffice.js';
import * as Field from './FieldOps.js';
import {transportView,takeTransport} from './TransportPrize.js';
import {aim as aimContact} from './ConvoyEscort.js';
import { newOps } from '../data/fieldOps.js';
import * as Raids from './SignalRaids.js';
import { newWatch } from '../data/signalRaids.js';
import { newCabin, restoreCabin, archive } from '../data/wardroom.js';
import { cabinAction, sendBriefings } from './Wardroom.js';
import { newDispatches } from '../data/dispatches.js';
import * as Board from './Partnership.js';
import { restoreBoard } from './Equity.js';
import * as Forge from './Forge.js';
import { newForge, restoreAccount } from '../data/forge.js';
import * as Requests from './CrewRequests.js';
import { advanceLegacy, restoreLegacy, familyAction } from './Legacies.js';
import { startLife, restoreLife, hireRelative } from './CrewLife.js';
import * as Employment from './Employment.js';
import * as Hiring from './CrewHiringBoard.js';
import * as Departures from './CrewDepartures.js';
import { crewRelationships, identifyCrew, loadCrewRelations, newRelations, recordCrewRelations } from './CrewRelations.js';
import * as Campaign from './Campaign.js';
import * as Circuits from './FreightCircuits.js';
import * as Wrecks from './SalvageRegistry.js';
import * as Tugs from './TugOperations.js';
import * as Salvage from './SalvageCompany.js';
import * as SalvageDesk from './SalvageDesk.js';
import * as CrewDisasters from './CrewDisasters.js';
import { boardingQuote } from './CutterBoarding.js';
import { searchAssignment } from './CrewSearch.js';
import * as TowCombat from './TowCombat.js';
import * as Hq from './CompanyHq.js';
import * as OfficeDesk from './OfficeDesk.js';
import * as Development from './CompanyDevelopment.js';
import { staffOf } from './PlanetaryOffice.js';
import * as Deep from './DeepSurveys.js';
import * as Bodies from './BodySurveys.js';
import * as Outpost from './FrontierOutpost.js';
import * as FrontierFreight from './FrontierFreight.js';
import * as ColonySupply from './ColonySupplyRoutes.js';
import { drivePowerFactor, shipPower } from './ShipPower.js';
import { CASH_RESERVE_DAYS, cashProjection } from './CashPlan.js';
import { buyPortCare } from './PortCare.js';
import * as FrontierWork from './FrontierWork.js';
import * as SurveyCharts from './SurveyCharts.js';
import * as SurveyExpeditions from './SurveyExpeditions.js';
import * as Uncharted from './Uncharted.js';
import * as LongRoad from './LongRoad.js';
import { dueSurvivorScene, loadSurvivorBond } from './SurvivorBonds.js';
import * as Characters from './Characters.js';
import { RESCUE_RECRUIT } from '../data/characters.js';
import { INTRODUCTIONS } from '../data/introductions.js';
import * as Growth from './Growth.js';
import * as Work from './Work.js';
import * as Derelict from './Derelict.js';
import * as Course from './Course.js';
import * as Combat from './Combat.js';
import * as RaidResponse from './RaidResponse.js';
import { loadBooks, reviewCompanies, companyAccounts, oreBid } from './CompanyEconomy.js';
import * as BoardFunds from './BoardFunds.js';
import * as Post from './OutlawPost.js';
import * as PirateProtection from './PirateProtection.js';
import * as Apprentice from './Apprentice.js';
import * as Processing from './Processing.js';
import * as AccordDuty from './AccordDuty.js';
import * as Council from './ClusterCouncil.js';
import * as Accords from './Accords.js';
import * as Diplomacy from './Diplomacy.js';
import * as Street from './StreetWar.js';
import * as Rings from './Underworld.js';
import * as Bonded from './BondedTrade.js';
import * as Trade from './Trade.js';
import { fitRepair, recordWork, regionalWorks } from './Industry.js';
import { bookFlagshipFinance, bookWorkSettlement, loadOperations, loadWorkAccounts, recordOperations } from './OperatingAccounts.js';
import { boardingKit, buyBoardingGear } from './BoardingArmory.js';
import { beginWatches, finishWatches, loadUtilization } from './FleetUtilization.js';
import { consumeVoyageStores, loadProvisionOrder, provisionNote, provisionQuote, restoreVoyageStores } from './VoyageStores.js';
import { advanceYardWork, hullService, repairDays, restoreHullService, scheduleRepairs, serviceBlocker, serviceHull } from './HullLifecycle.js';
import * as Factions from './Factions.js';
import { REACH_RULES } from '../data/reach.js';
import * as FlightEquipment from './FlightEquipment.js';
import { ageWearMultiplier, loadDockDrafts, normalizeDesign, sanitizeShipName, specialistScale } from './ShipBuilder.js';
import { GAME_VERSION, SAVE_VERSION } from '../constants.js';
import { systems, systemById, laneDays } from '../data/systems.js';
import { species } from '../data/species.js';
import { crewArchetypes } from '../data/crewArchetypes.js';
import { traits } from '../data/traits.js';
import { starterShips } from '../data/starterShips.js';
import {
  DIFFICULTIES, CONTRACT_TYPES, MODULES, BANKRUPTCY_GRACE_DAYS, STARTING_REPUTATION, CONTRACT_ADVANCE_SHARE as ADVANCE_SHARE, reputationTier
} from '../data/rules.js';

const LEDGER_DAYS_KEPT = 30;
const HISTORY_KEPT = 100; // ship history lines kept
const QUARTER_DAYS = 90;
const CRITICAL_SYSTEMS = ['hull', 'engines', 'lifeSupport', 'reactor'];
const REPAIR_SCOPES = {
  SUPPORT: (key) => ['bridge', 'medicalBay', 'crewQuarters'].includes(key),
  INDUSTRIAL: (key) => key === 'engineeringBay' || key === 'cargoBay',
  WEAPONS: (key) => key === 'weaponsBay',
  SENSORS: (key) => key === 'sensors',
  HULL: (key) => key === 'hull',
  CRITICAL: (key) => CRITICAL_SYSTEMS.includes(key),
  ALL: () => true
};
export const REPAIR_LABELS = { SUPPORT: 'Bridge, medical bay and quarters', INDUSTRIAL: 'Cargo and engineering bays', WEAPONS: 'Weapons bay', SENSORS: 'Calibrate sensors', HULL: 'Hull patch', CRITICAL: 'Critical repairs', ALL: 'Repair all systems' };
const LEDGER_KEYS = ['income', 'wages', 'fuel', 'repair', 'loan', 'fees', 'otherExpense', 'tradeBuy', 'tradeSell'];
const ABANDON_REPUTATION = 4;

const deepCopy = (value) => JSON.parse(JSON.stringify(value));
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const emptyLedgerRow = () => Object.fromEntries(LEDGER_KEYS.map((k) => [k, 0]));

function emptyStats() {
  return {
    captainRepairs: 0, captainRepairCost: 0,
    missionsSucceeded: 0, missionsPartial: 0, missionsFailed: 0, missionsAbandoned: 0, eventsResolved: 0, opportunitiesPassed: 0, injuries: 0, crewQuit: 0,
    hires: 0, crewRetired: 0, jumps: 0, modulesBought: 0, peakCash: 0, daysInDebt: 0, firstContractDay: null,
    lifetime: Object.fromEntries(LEDGER_KEYS.map((k) => [k, 0])),
    quarterStart: null,
    workAccounts: {}, distinctions: {},
    payoffCareer: null
  };
}

// Ordinary employee dismissal. Ownership settlements use the board ledger.
function finishSeparation(s,c,amount) {
  s.company.cash -= amount;
  bookFlagshipFinance(s, { otherExpense: amount });
  s.company.crew.splice(s.company.crew.indexOf(c), 1);
  s.recordCrewDeparture(c, s.ship, 'released');
  if (s.ship.captain === c) s.ship.assignCaptain(s.founder);
  if (s.founder && s.ship.captain === s.founder) s.founder.setCaptainStatus(true);
  s.company.crew.forEach((m) => { m.morale = clamp(m.morale - 2); });
  s.ship.crewCount = s.company.crew.length;
  s.reconcileCharacters();
}

export default class GameSession {
  constructor({ rng }) {
    this.rng = rng;
    this.crewGenerator = new CrewGenerator({ rng, archetypes: crewArchetypes, traits });
    this.day = 1;
    this.comeback = Comeback.loadCareer(null,1);
    this.campaignPace = 'compact';
    this.flagshipDeputy = null;
    this.scheduleReview = null;
    this.watchOrders = readWatch();
    this.difficulty = 'normal';
    this.status = 'playing'; // playing | won | freeplay | lost
    this.endReason = null;
    this.company = null;
    this.ship = null;
    this.contractBoard = null;
    this.specialistWork = Specialist.newSpecialistWork();
    this.setupChoices = null;
    this.selectedContractId = null;
    this.loan = null;
    this.reputation = STARTING_REPUTATION;
    this.ledger = {};
    this.stats = emptyStats();
    this.robotics = Robotics.emptyRobotics();
    this.contacts = Contacts.newContacts();
    this.intelligence = Intelligence.newIntelligence();
    this.surveyCharts = SurveyCharts.newSurveyCharts();
    this.uncharted = Uncharted.newUncharted();
    this.bodySurveys = {};
    this.atlas = Council.restore(this);
    this.exploration = Deep.fresh();
    this.outposts = Outpost.newOutposts();
    this.designOffice = DesignOffice.newOffice();
    this.powers = Powers.newPowers();
    this.freightCircuits = Circuits.newFreightCircuits();
    this.fieldStores = loadStores(null, 1);
    this.salvageRegistry = Wrecks.newSalvageRegistry();
    this.tugBook = Tugs.newTugBook();
    this.salvageCompany = Salvage.newSalvageCompany();
    this.salvageDesk = SalvageDesk.newSalvageDesk();
    this.crewDisasters = CrewDisasters.newCrewDisasters();
    this.raidResponse = [];
    this.accords = Accords.initial();
    this.rackets = Street.initial();
    this.outlawPost = null;
    this.processing = Processing.readProcessing(null,1);
    this.boardFunds = {};
    this.firmBooks = loadBooks(null, this.day);
    this.pirateProtection = PirateProtection.newPirateProtection();
    this.frontierFreight = FrontierFreight.newFreight();
    this.colonySupply = ColonySupply.newSupplyRoutes();
    this.longRoad = LongRoad.newLongRoad();
    this.navigationPins = [];
    this.demand = Demand.newDemand();
    this.patrolContracts = PatrolContracts.newPatrolContracts();
    this.hiringBoard = Hiring.newHiringBoard();
    this.staffDesks = {};
    this.crewDepartures = Departures.newDepartures();
    this.forge=newForge();
    this.comms=newDispatches();
    this.cabin=newCabin();
    this.crewRelations = newRelations();
    this.shoreLeave = [];
    this.companyHq = Hq.newCompanyHq();
    this.development = Development.newDevelopment();
    this.cashReserveDays = 0;
    this.debtRecovery = Debt.newDebtRecovery();
    this.recoveryPursuit = Pursuit.newPursuit();
    this.pirateWarrants = {};
    this.shadowFittings = {};
    this.wageClaims = [];
    this.wageNotice = null;
    this.rescueRecruit = null;
    this.introductions = [];
    this.waypointSurvivors = [];
    this.distressRelays = [];
    this.pendingEvent = null;
    this.pendingFleetCall = null;
    this.fleetFollowUps = [];
    this.reach = null;
    this.reachRng = null;
    this.gateLicence = null;
    this.characters = {};
    this.perks = [];
    this.heat = 0;
    this.course = null;
    this.echoes = [];
    this.pendingCombat = null;
    this.commandOrders = loadOrders();
    this.market = null;
    this.factions = null;
    this.factionRng = null;
    this.marketRng = null;
    this.scenario = 'classic'; // classic (the Forge loan) | derelict (the story start)
    this.derelict = null;
    this.pendingReport = null;
    this.lastEventResult = null;
    this.eventHistory = [];
    this.overdraftDays = 0;
    this.portHoldUntil = 0;
    this.lastMessage = '';
    this.lastRestDay = 0;
    this.recruitSystem = null;
    this.saveRepairs = [];
    this.shipMarket = {};
    this.shipOrder = null;
    this.dockDrafts = [];
    this.wearLog = {};
    this.fleet = []; // ships run by hired captains (see Fleet.js); this.ship is yours
    this.fleetCommand = FleetCommand.newFleetCommand();
    this.publicDistress = PublicDistress.newPublicDistress();
    this.payScales = Payroll.loadPayScales();
    this.shipRecovery = [];
    this.serviceBook = ServiceRoutes.newServiceBook();
    this.supplyChain = SupplyChain.newSupplyChain(this.day);
    this.mining = Mining.newMining();
    this.fleetNextId = 1;
  }

  // ------------------------------------------------------------- creation

  static newGame({ rng = new RNG(makeSeed()), setup, companionCandidates, pacing = 'long' }) {
    const s = new GameSession({ rng });
    const derelict = setup?.scenario === 'derelict';
    const r = derelict
      ? createDerelictGameFromSetup({ rng, systemsById: systemById, day: 1, ...setup })
      : createGameFromSetup({ rng, crewGenerator: s.crewGenerator, systemsById: systemById, day: 1, ...setup, companionCandidates });
    if (derelict) {
      s.scenario = 'derelict';
      s.derelict = Derelict.createDerelict({ difficulty: r.setupChoices.difficulty, day: 1, skiffName: r.starterShip.name });
    }
    s.company = r.company;
    s.campaignPace = pacing === 'long' ? 'long' : 'compact';
    if (s.campaignPace === 'long') for (const person of s.company.crew) Campaign.enrollCareer(person, s.day);
    s.ship = r.starterShip;
    s.contractBoard = r.contractBoard;
    s.setupChoices = r.setupChoices;
    s.difficulty = r.setupChoices.difficulty ?? 'normal';
    s.loan = r.loan;
    s.reputation = r.reputation;
    if (r.regionalLicence) s.gateLicence = { day: s.day };
    s.ensureLedger(s.day);
    Reach.initReach(s);
    Trade.initMarket(s);
    Factions.initFactions(s);
    r.startupLogMessages.forEach((m) => s.company.logEvent(m, s.day));
    for(const c of s.company.crew)startLife(s,c,s.ship.location);
    s.legacy=restoreLegacy(s);
    s.board=restoreBoard(s);
    s.generateRecruitmentPool();
    Yard.refreshShipMarket(s);
    if (s.setupChoices.tiered && s.ship.location === 'hollow-drift') {
      const chart = s.rng.seed % 2 === 0;
      s.contractBoard.contracts.unshift({
        id: 'CT-' + s.contractBoard.nextId++, type: chart ? 'Scouting' : 'Scrapping',
        origin: s.ship.location, destination: 'arclight-yard', payout: 6350, durationDays: 2,
        premium: false, requiredCrewMinimum: 2, risk: 22, expiryDay: 5,
        requires: chart ? { sensors: 50 } : { cargoBay: 50 },
        cargo: chart ? 'an unlit approach' : 'a discarded beacon', notes: ['Yard call · closes day 5'],
        description: chart ? 'Chart a blind approach for the yard tugs.' : 'Bring a derelict beacon back to Arclight for recycling.'
      });
    }
    s.comms.enabled=derelict;
    s.watch=newWatch(s.ship.location);
    s.fieldOps=newOps();
    s.stats.peakCash = s.company.cash;
    s.stats.quarterStart = s.quarterSnapshot();
    return s;
  }

  static fromSave(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Save data is empty or not an object.');
    const migrated = migrateSave(raw);
    ['day', 'rng', 'company', 'ships', 'contractBoard', 'loan'].forEach((field) => {
      if (!(field in migrated)) throw new Error(`Save is missing required field: ${field}`);
    });
    const { data, repairs } = validateSave(migrated);

    const rng = new RNG(data.rng.seed);
    rng.setState(data.rng);
    const s = new GameSession({ rng });
    Object.assign(s, {
      day: data.day,
      comeback: Comeback.loadCareer(data.comeback, data.day),
      campaignPace: data.campaignPace === 'long' ? 'long' : 'compact',
      watchOrders: readWatch(data.watchOrders),
      scheduleReview: Campaign.loadScheduleReview(data.scheduleReview, data.day),
      difficulty: data.difficulty,
      status: data.status,
      endReason: data.endReason ?? null,
      setupChoices: data.setupChoices ?? null,
      selectedContractId: data.selectedContractId ?? null,
      ledger: deepCopy(data.ledger ?? {}),
      loan: deepCopy(data.loan),
      reputation: data.reputation,
      stats: { ...emptyStats(), ...deepCopy(data.stats ?? {}) },
      pendingEvent: deepCopy(data.pendingEvent ?? null),
      pendingFleetCall: deepCopy(data.pendingFleetCall ?? null),
      fleetFollowUps: deepCopy(data.fleetFollowUps ?? []),
      pendingReport: deepCopy(data.pendingReport ?? null),
      eventHistory: [...(data.eventHistory ?? [])],
      overdraftDays: data.overdraftDays ?? 0,
      portHoldUntil: data.portHoldUntil ?? 0,
      gateLicence: data.gateLicence ?? null,
      characters: deepCopy(data.characters ?? {}),
      rescueRecruit: Characters.loadRescueRecruit(data.rescueRecruit, data.day),
      introductions: Array.isArray(data.introductions) ? [...new Set(data.introductions.filter((id) => INTRODUCTIONS.some((entry) => entry.id === id)))] : [],
      waypointSurvivors: Characters.loadWaypointSurvivors(data.waypointSurvivors, data.day, data.ships[0].travelPlan),
      distressRelays: Distress.loadRelays(data.distressRelays, data.day),
      heat: data.heat ?? 0,
      course: data.course ?? null,
      pendingCombat: data.pendingCombat ?? null,
      commandOrders: loadOrders(data.commandOrders),
      echoes: data.echoes ?? [],
      scenario: data.scenario === 'derelict' ? 'derelict' : 'classic',
      perks: [...(data.perks ?? [])],
      lastRestDay: data.lastRestDay ?? 0,
      recruitSystem: data.recruitSystem ?? null,
      lastEventResult: deepCopy(data.lastEventResult ?? null),
      shipMarket: deepCopy(data.shipMarket ?? {}),
      dockDrafts: loadDockDrafts(data.dockDrafts),
      shipOrder: data.shipOrder ? { ...deepCopy(data.shipOrder), design: normalizeDesign(data.shipOrder.design) } : null,
      wearLog: deepCopy(data.wearLog ?? {}),
      fleetNextId: data.fleetNextId ?? 1,
      saveRepairs: repairs
    });
    const goodCount = (count) => Number.isSafeInteger(count) && count >= 0 ? count : 0;
    s.stats.opportunitiesPassed = goodCount(s.stats.opportunitiesPassed);
    s.stats.distinctions = loadRecord(s.stats.distinctions, s.day);
    for (const key of ['captainRepairs', 'captainRepairCost']) {
      if (!Number.isSafeInteger(s.stats[key]) || s.stats[key] < 0) s.stats[key] = 0;
    }
    s.stats.workAccounts = loadWorkAccounts(s.stats.workAccounts, s.day);
    s.stats.missionsAbandoned = Math.min(goodCount(s.stats.missionsAbandoned), goodCount(s.stats.missionsFailed));

    const toCrew = (r) => {
      const c = Object.assign(new CrewMember({ name: r.name, attributes: {} }), deepCopy(r));
      // Retire legacy species perks on import. Keep specialist hardware modifiers.
      if(!c.specialistId&&!c.robot&&Object.hasOwn(species,c.species))c.speciesModifiers={...species[c.species].modifiers};
      c.appearance = portraitIdentity({ name: c.name, species: c.species, appearance: r.appearance });
      restoreOutfit(c);
      c.profession = profession(c,r.profession);
      Academy.restore(c,s.day);
      restoreLife(c,s.day);
      Requests.restoreRequests(c,s.day);
      restoreAccount(c);
      Employment.restoreTerms(c,s.day);
      if (c.prizeMemory) {
        const memory = Wrecks.loadPrizeMemory(c.prizeMemory, s.day);
        if (memory) c.prizeMemory = memory;
        else delete c.prizeMemory;
      }
      if (s.campaignPace === 'long' && c.bornDay != null) Campaign.enrollCareer(c, s.day);
      const retirement = Campaign.careerAge(s, c).retirement;
      if (c.retirementDay !== retirement || retirement === null || retirement > s.day + 90) delete c.retirementDay;
      // v2.0 saves: wages compounded 5% a level and levels had no cap.
      if (c.rescueMemory) {
        const memory = Characters.loadRescueMemory(c.rescueMemory, s.day);
        if (memory) c.rescueMemory = memory;
        else delete c.rescueMemory;
      }
      restoreEquipment(c, s.day);
      c.career = CrewCareer.loadCareer(r.career, c, s.day);
      const wageArrears = Wages.loadWageArrears(r.wageArrears, s.day);
      if (wageArrears) c.wageArrears = wageArrears;
      else delete c.wageArrears;
      if (c.leavingAtPort !== true) delete c.leavingAtPort;
      if (c.dismissAtBerth !== true) delete c.dismissAtBerth;
      if (!Number.isSafeInteger(c.civilDutiesThrough) || c.civilDutiesThrough < 1 || c.civilDutiesThrough > s.day + 14) delete c.civilDutiesThrough;
      if (!Number.isFinite(c.recoveryProgress) || c.recoveryProgress <= 0 || c.recoveryProgress >= 1 || !c.injuredDays) delete c.recoveryProgress;
      if (!Number.isSafeInteger(c.lastClinicDay) || c.lastClinicDay < 1 || c.lastClinicDay > s.day) delete c.lastClinicDay;
      const crewJobs = loadCrewJobs(r.crewJobs, s.day);
      if (crewJobs.length) c.crewJobs = crewJobs;
      else delete c.crewJobs;
      if (!crewJobs.length || !Number.isSafeInteger(c.safetyNoticeDay) || c.safetyNoticeDay < 1 || c.safetyNoticeDay > s.day + 2) delete c.safetyNoticeDay;
      const bond = loadSurvivorBond(r.rescueBond, s.day, Boolean(c.rescueMemory));
      if (bond) c.rescueBond = bond;
      else delete c.rescueBond;
      if (r.baseWage == null) c.baseWage = c.isFounder ? 0 : Math.round(c.wage / 1.05 ** Math.max(0, (r.level ?? 1) - 1));
      if (c.level >= MAX_LEVEL) { c.level = MAX_LEVEL; c.experience = 0; }
      else if (data.gameVersion !== GAME_VERSION && r.career == null && Number.isFinite(c.experience)) {
        c.experience = Math.round(c.experience * xpToNextLevel(c.level) / (c.level * XP_PER_LEVEL));
      }
      if (r.baseWage == null && !c.isFounder) c.wage = Math.round(c.baseWage * (1 + 0.04 * (c.level - 1)));
      return c;
    };
    const company = new Company({ name: data.company.name, startingCash: data.company.cash });
    company.eventLog = (data.company.eventLog ?? []).slice(0, LOG_LIMIT);
    company.crewEfficiency = data.company.crewEfficiency ?? 1;
    company.crew = (data.company.crew ?? []).map(toCrew);
    company.availableCrew = (data.company.availableCrew ?? []).map(toCrew);
    company.fleet = data.ships.map((r) => {
      const { captainIndex, ...fields } = deepCopy(r);
      const ship = Object.assign(new Ship({ name: fields.name }), fields);
      restoreVoyageStores(ship);
      Watches.restoreHands(ship);
      if (ship.design?.pattern) ship.design = normalizeDesign(ship.design);
      restoreHullService(ship, s.day, false);
      if (ship.boardingKit) ship.boardingKit = boardingKit(ship);
      if (fields.operations) ship.operations = loadOperations(fields.operations, s.day);
      if (fields.utilization) ship.utilization = loadUtilization(fields.utilization, s.day);
      ship.captain = Number.isInteger(captainIndex) ? company.crew[captainIndex] ?? null : null;
      return ship;
    });

    const board = new ContractBoard({ rng, systemsById: systemById });
    board.contracts = deepCopy(data.contractBoard.contracts ?? []);
    board.lastRefreshDay = data.contractBoard.lastRefreshDay ?? 0;
    board.nextId = data.contractBoard.nextId ?? board.contracts.length + 1;
    board.loadFrontierCycles(data.contractBoard.frontierCycles, s.day);
    board.frontierWork = FrontierWork.loadFrontierWork(data.contractBoard.frontierWork, s.day);

    s.fleet = Fleet.deserializeFleet(data.fleet, toCrew, s.day);
    s.serviceBook = ServiceRoutes.loadServiceBook(s, data.serviceBook);
    Derelict.loadDerelict(s, data.derelict, toCrew);
    Reach.loadReach(s, data.reach);
    Trade.loadMarket(s, data.market);
    Factions.loadFactions(s, data.factions);
    s.fleetNextId = Math.max(1, Number.isSafeInteger(s.fleetNextId) ? s.fleetNextId : 1, ...s.fleet.map(({ id }) => Number(id.slice(3)) + 1));
    s.company = company;
    s.ship = company.fleet[0];
    if (s.derelict?.status === 'rescued' && s.ship.templateId === 'petrel') {
      s.derelict.registry ??= s.ship.registry;
    }
    s.debtRecovery = Debt.loadDebtRecovery(s, data.debtRecovery);
    s.wageClaims = Wages.loadWageClaims(data.wageClaims, s.day);
    s.wageNotice = Solvency.loadNotice(data.wageNotice,s.day);
    if (s.status === 'lost' && s.endReason === 'repossessed' && s.loan.balance > 0) {
      s.status = s.loan.paidOffDay ? 'freeplay' : 'playing';
      s.endReason = null;
      Debt.openDefault(s);
    }
    s.recoveryPursuit = Pursuit.loadPursuit(s, data.recoveryPursuit);
    s.pirateWarrants = Warrants.loadWarrants(data.pirateWarrants, s.day);
    s.shadowFittings = Fittings.loadFittings(data.shadowFittings, s.day);
    s.robotics = Robotics.loadRobotics(data.robotics, s.day);
    s.contacts = Contacts.loadContacts(s, data.contacts);
    s.cashReserveDays = CASH_RESERVE_DAYS.includes(data.cashReserveDays) ? data.cashReserveDays : 0;
    s.surveyCharts = SurveyCharts.loadSurveyCharts(data.surveyCharts, s.day);
    s.uncharted = Uncharted.loadUncharted(data.uncharted, data.ashfall, s);
    s.longRoad = LongRoad.loadLongRoad(data.longRoad, s.day);
    s.navigationPins = Array.isArray(data.navigationPins) ? [...new Set(data.navigationPins.filter((id) =>
      typeof id === 'string' && Object.hasOwn(systemById, id) && Contacts.chartKnown(s, systemById[id].region)))].slice(0, 32) : [];
    Contacts.applyOccupation(s);
    s.patrolContracts = PatrolContracts.loadPatrolContracts(data.patrolContracts, s.day);
    s.intelligence = Intelligence.loadIntelligence(data.intelligence, s.day);
    s.demand = Demand.loadDemand(s, data.demand);
    s.staffDesks = Employment.restoreDesks(data.staffDesks,s.day);
    s.hiringBoard = Hiring.loadHiringBoard(data.hiringBoard, toCrew, s.day);
    s.crewDepartures = Departures.loadDepartures(data.crewDepartures, s.day, toCrew);
    const signed = [...company.crew, ...s.fleet.flatMap((entry) => entry.crew)].map((crew) => specialistOf(crew)?.id);
    s.robotics.recruited = [...new Set([...s.robotics.recruited, ...signed.filter(Boolean)])];
    s.contractBoard = board;
    s.specialistWork = Specialist.loadSpecialistWork(data.specialistWork, s.day, s.ship.activeContract);
    if (Specialist.isCommission(s.ship.activeContract) && !s.specialistWork.reservation) {
      s.ship.activeContract = null;
      if (s.ship.travelPlan) s.ship.travelPlan.contractId = null;
      repairs.push('commission without sponsor escrow cleared');
    }
    s.supplyChain = SupplyChain.loadSupplyChain(s, data.supplyChain);
    s.mining = Mining.loadMining(s, data.mining);
    s.fleetCommand = FleetCommand.loadFleetCommand(s, data.fleetCommand);
    SurveyExpeditions.restoreExpeditions(s, data.surveyCharts?.expeditions);
    s.development = Development.loadDevelopment(s, data.development);
    s.bodySurveys = Bodies.restore(s,data.bodySurveys);
    s.atlas = Council.restore(s,data.atlas);
    s.exploration = Deep.restore(s,data.exploration);
    s.outposts = Outpost.loadOutposts(s, data.outposts, toCrew);
    s.designOffice = DesignOffice.loadOffice(s, data.designOffice);
    s.powers = Powers.loadPowers(s, data.powers);
    s.freightCircuits = Circuits.loadFreightCircuits(s, data.freightCircuits);
    s.fieldStores = loadStores(data.fieldStores, s.day);
    s.salvageRegistry = Wrecks.loadSalvageRegistry(data.salvageRegistry, s.day);
    s.tugBook = Tugs.loadTugs(data.tugBook, s.day);
    s.salvageCompany = Salvage.loadSalvageCompany(data.salvageCompany, s.day);
    s.salvageDesk = SalvageDesk.loadSalvageDesk(data.salvageDesk, s.day);
    s.crewDisasters = CrewDisasters.loadCrewDisasters(data.crewDisasters, s.day, toCrew);
    s.raidResponse = RaidResponse.loadRaidResponse(data.raidResponse, s.day);
    s.accords = Accords.load(data.accords,s);
    s.rackets = Street.load(data.rackets,s);
    s.outlawPost = Post.loadPost(data.outlawPost);
    s.processing = Processing.readProcessing(data.processing,s.day);
    s.boardFunds = BoardFunds.loadFunds(data.boardFunds, s.day);
    s.firmBooks = loadBooks(data.firmBooks, s.day, s.boardFunds);
    for (const key of Object.keys(s.boardFunds)) if (key.startsWith('firm:') && s.firmBooks[key.slice(5)]) delete s.boardFunds[key];
    s.pirateProtection = PirateProtection.loadProtection(data.pirateProtection, s.day);
    FrontierFreight.loadFreight(s, data.frontierFreight);
    s.companyHq = Hq.loadCompanyHq(data.companyHq, s.day, toCrew,
      [...s.company.crew, ...s.fleet.flatMap(({ crew }) => crew),...staffOf(s)].map(({ name }) => name), Development.ownsStation(s, data.companyHq?.active?.port));
    s.colonySupply = ColonySupply.loadSupplyRoutes(s, data.colonySupply);
    s.publicDistress = PublicDistress.loadPublicDistress(data.publicDistress, s.day);
    s.payScales = Payroll.loadPayScales(data.payScales);
    s.shipRecovery = ShipRecovery.loadRecovery(s, data.shipRecovery);
    s.shoreLeave = Requests.loadLeave(s,data.shoreLeave,toCrew);
    s.crewRelations = loadCrewRelations(s, data.crewRelations);
    Departures.disambiguateFormerCrew(s);
    s.legacy=restoreLegacy(s,data.legacy);
    s.comms=Dispatch.load(deepCopy(data.comms??{}),s.day,s.scenario==='derelict');
    s.cabin=restoreCabin(data.cabin,s.day,s.comms.minute);
    if(!data.cabin)for(const {sent,received,via,message} of [...s.comms.inbox].reverse()){
      if(received<=Dispatch.now(s))archive(s,{sent,received,via,message});
    }
    s.watch=Raids.load(s,data.watch);
    s.fieldOps=Field.load(s,data.fieldOps);
    if(s.pendingCombat?.raid)Field.restorePursuit(s);
    s.forge=Forge.load(s,deepCopy(data.forge??{}));
    s.board=restoreBoard(s,data.board);
    if(s.loan.lender==='Canaan Mutual')s.loan.lender='The Forge';
    // Seed legacy postings once. A current snapshot may contain a brand-new
    // hand who has yet to stand their first watch. Preserve that snapshot.
    if(data.gameVersion!==GAME_VERSION){
      for(const row of [{ship:s.ship,crew:s.company.crew},...s.fleet,s.officeRoster()].filter(Boolean)){
        for(const c of row.crew)if(!c.life)startLife(s,c,row.ship.travelPlan?null:row.ship.location);
      }
    }
    if (s.company.crew.some((person) => person.personnelId && person.personnelId === data.flagshipDeputy && person !== s.ship.captain)) {
      s.flagshipDeputy = data.flagshipDeputy;
    }
    Hangar.restoreDeck(s);
    for (const entry of s.fleet) Hangar.restoreDeck(Fleet.fleetView(s, entry));
    reconcileFormation(s);
    CarrierSorties.reconcileSorties(s);
    s.ship.crewCount = company.crew.length;
    s.ship.historyLog = (s.ship.historyLog ?? []).slice(0, HISTORY_KEPT);
    if (data.gameVersion !== GAME_VERSION) {
      company.eventLog = company.eventLog.map(updateSavedCurrency);
      for (const entry of s.fleet) entry.reports = entry.reports.map(updateSavedCurrency);
      for (const prompt of [s.pendingEvent, s.pendingFleetCall]) {
        if (typeof prompt?.text !== 'string') continue;
        prompt.text = updateSavedCurrency(prompt.text);
        for (const option of Array.isArray(prompt.options) ? prompt.options : []) {
          if (typeof option?.label !== 'string') continue;
          option.label = updateSavedCurrency(option.label);
          option.hint = updateSavedCurrency(option.hint);
          option.disabledReason = updateSavedCurrency(option.disabledReason);
        }
      }
      const result = s.lastEventResult;
      if (typeof result?.text === 'string') {
        result.choice = updateSavedCurrency(result.choice);
        result.text = updateSavedCurrency(result.text);
        if (Array.isArray(result.changes)) result.changes = result.changes.map(updateSavedCurrency);
      }
    }
    const call = s.pendingFleetCall;
    if (call?.id === 'fleet-distress' && call.recommended === 0 && call.options[1] && !call.options[1].disabledReason
        && distressFuel(s, s.getFleetShip(call.entryId))?.margin < 0) {
      call.recommended = 1;
      call.options.forEach((opt, i) => { opt.recommended = i === 1; });
    }
    Comeback.restoreCareer(s);
    if (!s.stats.quarterStart) s.stats.quarterStart = s.quarterSnapshot();
    if (!s.recruitSystem && !s.ship.travelPlan) s.recruitSystem = s.ship.location;
    return s;
  }

  toSave() {
    const { company } = this;
    return {
      saveVersion: SAVE_VERSION,
      gameVersion: GAME_VERSION,
      savedAt: new Date().toISOString(),
      day: this.day,
      campaignPace: this.campaignPace,
      flagshipDeputy: this.flagshipDeputy,
      watchOrders: readWatch(this.watchOrders),
      scheduleReview: deepCopy(this.scheduleReview),
      difficulty: this.difficulty,
      status: this.status,
      endReason: this.endReason,
      comeback: deepCopy(this.comeback),
      rng: this.rng.getState(),
      setupChoices: this.setupChoices,
      selectedContractId: this.selectedContractId,
      ledger: deepCopy(this.ledger),
      loan: deepCopy(this.loan),
      reputation: this.reputation,
      stats: deepCopy({ ...this.stats, workAccounts: loadWorkAccounts(this.stats.workAccounts, this.day) }),
      robotics: deepCopy(this.robotics),
      contacts: deepCopy(this.contacts),
      intelligence: deepCopy(this.intelligence),
      surveyCharts: deepCopy(this.surveyCharts),
      uncharted: deepCopy(this.uncharted),
      bodySurveys: deepCopy(this.bodySurveys),
      atlas: deepCopy(this.atlas),
      exploration: deepCopy(this.exploration),
      outposts: deepCopy(Outpost.saveOutposts(this.outposts)),
      designOffice: deepCopy(this.designOffice),
      powers: deepCopy(this.powers),
      freightCircuits: deepCopy(this.freightCircuits),
      fieldStores: deepCopy(this.fieldStores),
      salvageRegistry: deepCopy(this.salvageRegistry),
      tugBook: deepCopy(this.tugBook),
      salvageCompany: deepCopy(this.salvageCompany),
      salvageDesk: deepCopy(this.salvageDesk),
      crewDisasters: deepCopy(this.crewDisasters),
      raidResponse: deepCopy(this.raidResponse),
      accords: deepCopy(this.accords),
      rackets: deepCopy(this.rackets),
      outlawPost: deepCopy(this.outlawPost),
      processing: deepCopy(this.processing),
      boardFunds: deepCopy(this.boardFunds),
      firmBooks: deepCopy(this.firmBooks),
      pirateProtection: deepCopy(this.pirateProtection),
      frontierFreight: deepCopy(this.frontierFreight),
      colonySupply: deepCopy(this.colonySupply),
      longRoad: deepCopy(this.longRoad),
      navigationPins: [...this.navigationPins],
      demand: deepCopy(this.demand),
      hiringBoard: deepCopy(this.hiringBoard),
      staffDesks: {...this.staffDesks},
      crewDepartures: deepCopy(this.crewDepartures),
      crewRelations: deepCopy(this.crewRelations),
      legacy: deepCopy(this.legacy),
      board: deepCopy(this.board),
      forge:deepCopy(this.forge),
      comms:deepCopy(this.comms),
      cabin:deepCopy(this.cabin),
      watch:deepCopy(this.watch),
      fieldOps:deepCopy(this.fieldOps),
      shoreLeave: deepCopy(this.shoreLeave),
      companyHq: deepCopy(this.companyHq),
      development: deepCopy(this.development),
      cashReserveDays: this.cashReserveDays,
      debtRecovery: deepCopy(this.debtRecovery),
      recoveryPursuit: deepCopy(this.recoveryPursuit),
      pirateWarrants: deepCopy(this.pirateWarrants),
      shadowFittings: { ...this.shadowFittings },
      wageClaims: deepCopy(this.wageClaims),
      wageNotice: deepCopy(this.wageNotice),
      rescueRecruit: deepCopy(this.rescueRecruit),
      introductions: [...this.introductions],
      waypointSurvivors: deepCopy(this.waypointSurvivors),
      distressRelays: deepCopy(this.distressRelays),
      pendingEvent: deepCopy(this.pendingEvent),
      pendingFleetCall: deepCopy(this.pendingFleetCall),
      fleetFollowUps: deepCopy(this.fleetFollowUps),
      pendingReport: deepCopy(this.pendingReport),
      eventHistory: [...this.eventHistory],
      overdraftDays: this.overdraftDays,
      portHoldUntil: this.portHoldUntil,
      gateLicence: this.gateLicence,
      characters: deepCopy(this.characters),
      heat: this.heat,
      course: this.course,
      pendingCombat: this.pendingCombat,
      commandOrders: { ...this.commandOrders },
      echoes: this.echoes,
      scenario: this.scenario,
      derelict: Derelict.serializeDerelict(this),
      perks: [...this.perks],
      lastRestDay: this.lastRestDay,
      recruitSystem: this.recruitSystem,
      lastEventResult: deepCopy(this.lastEventResult),
      shipMarket: deepCopy(this.shipMarket),
      dockDrafts: deepCopy(this.dockDrafts),
      shipOrder: deepCopy(this.shipOrder),
      wearLog: deepCopy(this.wearLog),
      fleet: Fleet.serializeFleet(this),
      fleetCommand: deepCopy(this.fleetCommand),
      publicDistress: deepCopy(this.publicDistress),
      payScales: { ...this.payScales },
      shipRecovery: deepCopy(this.shipRecovery),
      serviceBook: ServiceRoutes.serializeServiceBook(this),
      supplyChain: deepCopy(this.supplyChain),
      mining: deepCopy(this.mining),
      fleetNextId: this.fleetNextId,
      reach: Reach.serializeReach(this),
      patrolContracts: deepCopy(this.patrolContracts),
      market: Trade.serializeMarket(this),
      factions: Factions.serializeFactions(this),
      company: {
        name: company.name,
        cash: company.cash,
        crewEfficiency: company.crewEfficiency ?? 1,
        eventLog: company.eventLog.slice(0, LOG_LIMIT),
        crew: company.crew.map((c) => deepCopy(c)),
        availableCrew: company.availableCrew.map((c) => deepCopy(c))
      },
      ships: company.fleet.map((ship) => {
        const { captain, ...fields } = ship;
        return { ...deepCopy(fields), captainIndex: captain ? company.crew.indexOf(captain) : null };
      }),
      specialistWork: deepCopy(Specialist.saveSpecialistWork(this)),
      contractBoard: {
        contracts: deepCopy(this.contractBoard.contracts),
        lastRefreshDay: this.contractBoard.lastRefreshDay,
        frontierCycles: { ...this.contractBoard.frontierCycles },
        frontierWork: deepCopy(this.contractBoard.frontierWork),
        nextId: this.contractBoard.nextId
      }
    };
  }

  static describeSave(raw) {
    const ship = raw?.ships?.[0];
    const captain = ship?.captainIndex != null ? raw.company?.crew?.[ship.captainIndex] : null;
    return {
      day: raw?.day ?? '?',
      cash: raw?.company?.cash ?? 0,
      companyName: raw?.company?.name ?? 'Your company',
      shipName: raw?.comeback?.ashore ? 'Ashore · ' + (systemById[ship?.location]?.short ?? 'survivor') : ship?.name ?? 'Unknown ship',
      captainName: captain?.name ?? 'No captain',
      loanBalance: raw?.loan?.balance ?? null,
      status: raw?.status ?? 'playing',
      difficulty: raw?.difficulty ?? 'normal',
      scenario: raw?.scenario ?? 'classic',
      derelict: raw?.derelict?.status ?? null,
      fleetSize: Array.isArray(raw?.fleet) ? raw.fleet.length : 0,
      savedAt: raw?.savedAt ?? null
    };
  }

  // ------------------------------------------------------------- helpers

  log(message) {
    if(this.readingDispatch)return message;
    this.company.logEvent(message, this.day);
    return message;
  }

  // Player-facing result: logs it and remembers it for the status bar.
  say(message, ok = true) {
    if(this.readingDispatch)return {ok,message};
    this.log(message);
    this.lastMessage = message;
    return { ok, message };
  }

  ensureLedger(day) {
    if (!this.ledger[day]) this.ledger[day] = emptyLedgerRow();
    const cutoff = day - LEDGER_DAYS_KEPT;
    Object.keys(this.ledger).forEach((k) => { if (Number(k) < cutoff) delete this.ledger[k]; });
    return this.ledger[day];
  }

  trackFinance(entries) {
    const row = this.ensureLedger(this.day);
    Object.entries(entries).forEach(([k, v]) => {
      row[k] = (row[k] ?? 0) + v;
      this.stats.lifetime[k] = (this.stats.lifetime[k] ?? 0) + v;
    });
  }

  getRecentSum(key, window = 10) {
    let total = 0;
    for (let d = Math.max(1, this.day - window + 1); d <= this.day; d += 1) total += this.ledger[d]?.[key] ?? 0;
    return total;
  }

  cashWatch() {
    const days = Math.min(30, this.day);
    const sum = key => this.getRecentSum(key, days);
    const net = sum('income') + sum('tradeSell') - sum('tradeBuy') - sum('wages')
      - sum('repair') - sum('fuel') - sum('fees') - sum('loan') - sum('otherExpense');
    const owing = this.getWageArrears().total;
    const available = this.company.cash - owing;
    const payroll = this.dailyWages + this.fleetWages + this.officeDailyCosts;
    const short = Math.max(0, this.ship.minCrew - this.activeCrew().length);
    return { days, net, owing, short, payroll,
      runway: net < 0 ? Math.floor(Math.max(0, available) * days / -net) : null };
  }

  get currentSystem() { return systemById[this.ship.location]; }
  // Your own ship's payroll. Fleet crews are paid too: see fleetWages.
  get dailyWages() { return this.company.crew.reduce((sum, crew) => sum + this.crewDailyPay(crew), 0); }
  get officeDailyCosts() { return Hq.officeDailyCosts(this); }
  crewDailyPay(crew, entry = null) {
    return Payroll.dailyPay(this, crew, entry?.ship ?? this.ship, entry?.id ?? this.fleetEntryId);
  }
  get fleetWages() { return Fleet.fleetWages(this); }
  get isOver() { return this.status === 'lost'; }
  get founder() { return this.company.crew.find((c) => c.isFounder) ?? null; }

  activeCrew() { return this.company.crew.filter((c) => c.isFit && !Wing.isAirborne(this.ship, c.name)); }
  averageFatigue() {
    const crew = this.company.crew;
    return crew.length ? crew.reduce((s, c) => s + c.fatigue, 0) / crew.length : 0;
  }
  averageMorale() {
    const crew = this.company.crew;
    return crew.length ? crew.reduce((s, c) => s + c.morale, 0) / crew.length : 0;
  }
  travelDestination() { return this.ship.travelPlan ? systemById[this.ship.travelPlan.to] : null; }
  hasModule(id) { return (this.ship.modules ?? []).includes(id); }

  getModifiers() { return computeShipModifiers(this); }
  mod(key) { return modValue(this.getModifiers(), key); }

  // The fit crew member who is best at a skill right now (fatigue and
  // species bonuses included), falling back to anyone if nobody is fit.
  getBestCrew(attribute) {
    const pool = this.activeCrew().length ? this.activeCrew() : this.company.crew;
    let best = null;
    let bestValue = -1;
    pool.forEach((c) => {
      const v = c.effectiveSkill(attribute);
      if (v > bestValue) { best = c; bestValue = v; }
    });
    return best;
  }

  getFuelCapacity() { return this.ship.fuelCapacity + this.mod('fuelCap'); }
  getCargoCapacity() { return (this.ship.cargoCapacity ?? 100) + this.mod('cargo'); }
  getSpeed() { return this.ship.getOperationModeModifiers().speedMultiplier * this.mod('speedMult') * drivePowerFactor(this.ship) * (Derelict.whalomLevel(this)>=2?1.08:1); }
  getShipPower() { return shipPower(this.ship); }

  // Departure burn: better navigators save fuel, damaged engines waste it.
  getJumpFuelCost() {
    const navSkill = this.getBestCrew('navigation')?.effectiveSkill('navigation') ?? 50;
    const navBonus = Math.max(0, (navSkill - 55) / 30);
    const damagePenalty = (100 - (this.ship.compartments.engines ?? 100)) / 20;
    return Math.max(4, Math.round((12 - (navSkill - 50) / 12 + damagePenalty) * (1 - navBonus) * this.mod('fuelUseMult') * this.mod('jumpFuelUseMult')));
  }

  // Cruise burn per day in transit, set by hull, operation mode and modifiers.
  getDailyFuelBurn() {
    const base = this.ship.dailyFuelConsumption ?? 4;
    const core=Derelict.whalomLevel(this);
    return Math.max(1, Math.round(base * this.ship.getOperationModeModifiers().fuelMultiplier * this.mod('fuelUseMult'))-(core>=3?2:core?1:0));
  }

  getVoyageDays(baseDays) { return Math.max(1, Math.ceil(baseDays / this.getSpeed())); }
  // Voyage time to a neighbour including the Reach: storms, inspections.
  voyageDaysFor(to, baseDays) {
    return this.getVoyageDays(baseDays) + Reach.travelDelay(this, this.ship.location, to)
      + (Mining.carriedByPlayer(this) ? MINING_RULES.loadedDelay : 0);
  }

  // The living Reach, as the rest of the game sees it.
  securityOf(id) { return Reach.securityOf(this, id); }
  fuelPriceAt(id) { return Reach.fuelPriceOf(this, id); }
  standingAt(id) { return Reach.standingOf(this, id); }
  rivalShareAt(id) { return Reach.rivalShare(this, id); }
  laneOpen(a, b) { return Reach.laneOpen(this, a, b); }

  // Regions and the gate.
  get region() { return Regions.shipRegion(this); }
  regionOf(id) { return Regions.regionOf(id); }
  hasGateLicence() { return Regions.hasLicence(this); }
  gateTollTo(to) { return Regions.tollFor(this, this.ship.location, to); }
  getLicenceBlocker() { return Regions.licenceBlocker(this); }
  buyGateLicence() { const g = this.guard(); if (g) return g; const r = Regions.buyLicence(this); return this.say(r.message, r.ok); }
  conditionsAt(id) { return Reach.conditionsAt(this, id); }
  conditionsOnLane(a, b) { return Reach.conditionsOnLane(this, a, b); }
  getVoyageFuel(days) { return this.getJumpFuelCost() + days * this.getDailyFuelBurn(); }
  dockedForWork() { return Comeback.dockedForWork(this); }
  flagshipHeld() { return Comeback.heldForRecovery(this); }
  brokerView() { return Comeback.brokerView(this); }
  goAshore(reason, from, to) { return Comeback.goAshore(this, reason, from, to); }
  careerAction(action, id) { return action === 'resume' ? this.guard(true) ?? resumeCommand(this) : Comeback.act(this,action,id); }

  commandReserve() { return commandReserve(this); }

  fuelPurchase(required, aboard = this.ship.fuel, port = this.ship.location) {
    const units = Math.max(0, required - aboard);
    return { units, cost: units * this.fuelPriceAt(port) };
  }

  getProvisionQuote(to, days, reserved) { return provisionQuote(this, this, to, days, reserved); }

  getLaunchBlocker(fuelNeeded, to, days, provision) {
    const { ship } = this;
    if (this.isOver) return 'The company is closed.';
    if (this.hasBlockingEvent || this.pendingCombat) return 'Deal with the current situation first.';
    if (ship.travelPlan) return `${ship.name} is already in transit.`;
    if (!this.isFleetView && this.comeback.job?.registry) return 'Finish your posting before returning to command.';
    if (!this.isFleetView && this.comeback.ashore) return 'You are ashore without a ship.';
    if (!this.isFleetView && this.comeback.lease?.until <= this.day && !ship.activeContract && !this.currentSystem.wild)
      return 'Your rental has expired. Renew, buy or return it before launching.';
    if (smallCraftOf(ship) && to !== ship.location) return 'Tier 1 craft need a carrier to leave this system.';
    const wing = Wing.wingDepartureBlocker(ship);
    if (wing) return wing;
    if (serviceBlocker(ship)) return serviceBlocker(ship);
    const impound = Debt.impoundBlocker(this, this.fleetEntryId ?? 'flagship', ship);
    if (impound) return impound;
    const pursuit = this.isFleetView ? null : Pursuit.pursuitBlocker(this);
    if (pursuit) return pursuit;
    const mining = Mining.manualLaunchBlocker(this, to, days);
    if (mining) return mining;
    if (!this.isFleetView) {
      const expedition = Uncharted.launchBlocker(this, to, days, fuelNeeded);
      if (expedition) return expedition;
    }
    if (this.portHoldUntil > this.day) return `Grounded by the dock strike until day ${this.portHoldUntil}.`;
    if (!ship.captain) return 'No captain assigned.';
    if (this.activeCrew().length < (ship.minCrew ?? 1)) return `Need ${ship.minCrew} fit crew (have ${this.activeCrew().length}).`;
    if (ship.integrity < 20) return 'Hull below 20%: repair before launching.';
    const stores = provision ?? this.getProvisionQuote(to, days);
    if (stores?.blocker) return stores.blocker;
    if (stores) {
      const cost = stores.cost + this.fuelPurchase(stores.fuel).cost;
      const escort = this.mining.hand?.hired ? this.getMiningEscortQuote(to, days)?.fee ?? 0 : 0;
      if (this.company.cash - cost - escort - Regions.tollFor(this, ship.location, to) < -DIFFICULTIES[this.difficulty].creditLimit)
        return `Needs ${formatTallies(cost)} to load provisions and return fuel before departure.`;
    } else if (ship.fuel < fuelNeeded) return `Needs ${fuelNeeded} fuel, have ${ship.fuel}.`;
    return null;
  }

  launch({ to, baseDays, contractId = null, daysOverride = null, provisioning = null }) {
    if (smallCraftOf(this.ship) && to !== this.ship.location) return this.say('Tier 1 craft need a carrier to leave this system.', false);
    const fuelCost = this.getJumpFuelCost();
    const days = daysOverride ?? this.voyageDaysFor(to, baseDays);
    const stores = provisioning ?? this.getProvisionQuote(to, days);
    if (stores) {
      const { units, cost: fuel } = this.fuelPurchase(stores.fuel);
      if (fuel) {
        this.ship.refuel(units, this.getFuelCapacity());
        this.company.cash -= fuel;
        bookFlagshipFinance(this, { fuel });
        this.recordTaskFleetCost(FleetCommand.FLAGSHIP, fuel);
      }
      loadProvisionOrder(this, this.ship, stores, (cost) => {
        this.company.cash -= cost;
        bookFlagshipFinance(this, { tradeBuy: cost });
        this.recordTaskFleetCost(FleetCommand.FLAGSHIP, cost);
      });
    }
    const toll = Regions.tollFor(this, this.ship.location, to);
    if (toll) {
      this.company.cash -= toll;
      bookFlagshipFinance(this, { otherExpense: toll });
      Mining.recordFlagshipCost(this, 'other', toll);
      this.recordTaskFleetCost(FleetCommand.FLAGSHIP, toll);
      this.stats.gateJumps = (this.stats.gateJumps ?? 0) + 1;
    }
    this.ship.fuel = Math.max(0, this.ship.fuel - fuelCost);
    this.ship.travelPlan = { from: this.ship.location, to, daysRemaining: days, totalDays: days, contractId, mode: this.ship.operationMode };
    if (stores) this.ship.travelPlan.rationRate = stores.rate;
    // Action points along the way, and a first look at them.
    this.ship.travelPlan.points = Course.buildPoints(this, this.ship.location, to, days);
    this.ship.travelPlan.activePoint = null;
    Mining.coverManualLaunch(this);
    Course.scanAhead(this);
    this.ship.jumps = (this.ship.jumps ?? 0) + 1;
    this.stats.jumps += 1;
    if (!this.pendingEvent && !this.pendingFleetCall && Characters.rescueContact(this)) startEvent(this, RESCUE_RECRUIT.event);
    return { days, fuelCost, toll, stores };
  }

  // A warning added to launch messages when the tank leaves little room for a delay.
  fuelMarginNote() {
    const plan = this.ship.travelPlan;
    if (!plan) return '';
    const burn = this.getDailyFuelBurn();
    const wildLeg = Uncharted.isWildLeg(plan.from, plan.to);
    const spare = this.ship.fuel + (wildLeg ? this.uncharted.reserve : 0) - plan.daysRemaining * burn;
    if (wildLeg && spare < burn * 2) return ` Fuel is tight: ${Math.max(0, spare)} spare on arrival. A delay can exhaust both tanks.`;
    return spare < burn * 2 ? ` Fuel is tight: ${Math.max(0, Math.floor(spare))} spare on arrival, so a delay could mean an emergency tender at three times the price.` : '';
  }

  // Reputation is easy to lose and harder to build once you're well known:
  // gains are halved from 60 and quartered from 80 (fractions are rolled).
  changeReputation(delta) {
    const before = this.reputation;
    let scaled = Math.round(delta);
    if (delta > 0) {
      const share = this.reputation >= 80 ? 0.25 : this.reputation >= 60 ? 0.5 : 1;
      const exact = delta * share;
      scaled = Math.floor(exact) + (this.rng.next() < exact - Math.floor(exact) ? 1 : 0);
    }
    this.reputation = clamp(this.reputation + scaled);
    return this.reputation - before;
  }

  // Officers grow in their post's skill; `focus` overrides (mentoring).
  grantXp(crewMember, amount, focus = null, source = 'Shipboard experience', { shore = false } = {}) {
    const mult = (shore ? 1 : this.mod('xpMult')) * modValue(personalEffects(crewMember), 'xpMult');
    // Preserve early promotions and formal instruction. Repeating routine
    // work teaches veterans less than taking a specialist course.
    const veteran = !shore && this.campaignPace === 'long' && crewMember.level >= 5;
    const rate = veteran ? 1 / (1 + (crewMember.level - 4) * .7) : 1;
    const xp = Math.max(0, Math.round(amount * mult * rate));
    if (!Number.isFinite(xp) || xp === 0) return;
    CrewCareer.recordXp(this, crewMember, xp, source);
    const skill = CrewCareer.xpFocus(crewMember, this.ship, focus);
    crewMember.gainExperience(xp, this.rng, skill).forEach((e) => {
      this.log(`${crewMember.name} reached level ${e.level}${e.gain ? `; ${e.stat} +${e.gain}` : ''}.`);
      if (e.level === 5 || e.level === 10) Officers.noteMilestone(this, crewMember, `reached level ${e.level}.`, false);
    });
  }

  // Release the shipboard post when a member leaves the flagship.
  removeCrewMember(c) {
    const i = this.company.crew.indexOf(c);
    if (i < 0) return;
    this.company.crew.splice(i, 1);
    if (c.personnelId === this.flagshipDeputy) this.flagshipDeputy = null;
    Wages.recordWageClaim(this, c);
    c.post = null;
    if (this.ship.captain === c) {
      this.takeFlagshipCommand();
    }
    this.ship.crewCount = this.company.crew.length;
  }

  // The law: your standing with the Patrol.
  get legalStatus() { return Work.legalStatus(this); }
  getSettleBlocker() { return Work.settleBlocker(this); }
  getSettleCost() { return Work.settleCost(this); }
  getCombatRating() { return Work.combatRating(this); }
  getCombatParts() { return Work.combatParts(this); }

  // Courses and action points (engine/Course.js).
  getSensorProfile(navigator) { return Course.sensorProfile(this, navigator); }
  // Fights (engine/Combat.js).
  getFlightEquipment(ship = this.ship) { return FlightEquipment.equipmentView(this, ship); }
  restockFlightEquipment(id) {
    const g = this.guard(); if (g) return g;
    if (this.pendingEvent) return this.say('Handle the current opportunity before restocking.', false);
    const entry = id === FleetCommand.FLAGSHIP ? null : this.getFleetShip(id);
    const ship = id === FleetCommand.FLAGSHIP ? this.ship : entry?.ship;
    return FlightEquipment.restock(this, ship, (cost) => {
      if (entry) Fleet.spend(this, entry, cost, 'otherExpense');
      else {
        this.company.cash -= cost;
        bookFlagshipFinance(this, { otherExpense: cost });
      }
    });
  }
  plotBattle(action, value, x, y) { return plotOrder(this, action, value, x, y); }
  getCombatView() { return Combat.combatView(this); }
  startContactCombat(enemy, threat) { return Combat.startCombat(this, enemy, { threat }); }
  startFlagshipCrewRescue(id, threat) { return Combat.startCombat(this, 'crew-captors', { threat, rescueCase: id }); }
  finishFlagshipCrewRescue(fight, outcome) { return CrewDisasters.finishFlagshipCrewRescue(this, fight, outcome); }
  recordContactBattle(enemy, outcome) { return Contacts.recordBattle(this, enemy, outcome); }
  launchCombatSortie(id, mission, carrier) { return CarrierSorties.launchSortie(this, id, mission, carrier); }
  recallCombatSortie(id, carrier) { return CarrierSorties.recallSortie(this, id, carrier); }
  setBattleOrder(id, order, target) { return setBattleOrder(this, id, order, target); }
  setCommandOrder(key, value) { return Command.setOrder(this, key, value); }
  takeCommand(mode, id) { return Command.control(this, mode, id); }
  captainStep(id) { return Command.captainStep(this, id); }
  runInstant() { return Command.runInstant(this); }
  transportView(){return transportView(this);}
  takeTransport(mode,port,crew){return takeTransport(this,mode,port,crew);}
  aimContact(key){return aimContact(this,key);}
  convoyBoardingQuote(team,mode){return Combat.convoyQuote(this,team,mode);}
  boardConvoy(team,mode){return Combat.boardConvoy(this,team,mode);}
  combatRound(tactic) {
    const rescue = this.pendingCombat?.rescueCase;
    const r = Combat.combatRound(this, tactic);
    if (r.ok) this.lastMessage = r.message;
    if (r.over && !rescue) Uncharted.settleAmbush(this, r.outcome);
    return r;
  }
  plotCourse(to) { return Course.plotCourse(this, to); }
  scoutCourse(index) { return Course.gullScout(this, index); }
  surveyPreparation(corridor) {
    const port = systemById[corridor.local];
    const missing = corridor.sites.filter(id => !corridor.fixes.some(f => f.site === id));
    const sectors = port.connectedSystems.filter(id => !systemById[id].wild && this.laneOpen(port.id,id))
      .flatMap(id => Course.lanePlaces(port.id,id).filter(site => missing.includes(site))
        .map(site => port.short + ' → ' + systemById[id].short + ' · ' + Course.placeName(site)));
    return SurveyCharts.preflight(this) + (sectors.length ? ' Sweep on ' + sectors.slice(0,2).join(' or ') + '.' : ' Check survey sites on nearby lanes.');
  }

  getSurveyRegionView(region) { return SurveyCharts.surveyRegionView(this, region).map((corridor) => ({
    ...corridor, expedition: SurveyExpeditions.expeditionView(this, corridor, region)
  })); }
  getSurveyAssignment(shipId) { return SurveyExpeditions.assignment(this, shipId) ?? (Deep.mission(this,shipId)?'deep-survey':null); }
  getLongRoadView() { return LongRoad.longRoadView(this); }
  deepSurvey(op,port,body,id) { return this.guard() ?? Deep.action(this,op,port,body,id); }
  surveyBody(op,port,body) { return this.guard() ?? Bodies.act(this,op,port,body); }
  getTerritoryView() { return Uncharted.territoryView(this); }
  getSiteStatements() { return Outpost.siteStatements(this); }
  getOutpostView() { return Outpost.outpostView(this); }
  getOutpostAssignment(id) { return Outpost.assignment(this, id) ?? Outpost.haulFor(this,id); }
  outpostAction(action, value) { return this.guard() ?? Outpost.outpostAction(this, action, value); }
  getFrontierFreightView() { return FrontierFreight.freightView(this); }
  getFrontierFreightAssignment(id) { return FrontierFreight.assignment(this, id); }
  hasFrontierFreight(port) { return FrontierFreight.touches(this, port); }
  frontierFreightCarrierBusy(id) { return FrontierFreight.carrierBusy(this, id); }
  frontierFreightAction(action, payload) { return this.guard() ?? FrontierFreight.freightAction(this, action, payload); }
  getColonySupplyView() { return ColonySupply.supplyView(this); }
  colonySupplyAction(action, payload) { return this.guard() ?? ColonySupply.supplyAction(this, action, payload); }
  recordStandingSupply(tender) { ColonySupply.recordSupply(this, tender); }
  getExpeditionFuelCargo() { return Uncharted.fuelCargo(this); }
  territoryAction(action) { return this.guard() ?? Uncharted.territoryAction(this, action); }
  longRoadAction(action, value) { return this.guard() ?? LongRoad.longRoadAction(this, action, value); }
  getSurveyOptions() {
    const plan = this.ship.travelPlan;
    return plan ? SurveyCharts.surveyOptions(this, Course.lanePlaces(plan.from, plan.to)) : [];
  }
  sweepSurvey(site, probe = false) {
    const plan = this.ship.travelPlan;
    return this.guard() ?? SurveyCharts.sweepRoute(this, plan ? Course.lanePlaces(plan.from, plan.to) : [], site, probe);
  }
  fileSurveyChart(id) { return this.guard() ?? SurveyCharts.fileSurveyChart(this, id); }

  toggleMapPin(id) {
    const port = Object.hasOwn(systemById, id) ? systemById[id] : null;
    if (!port || !Contacts.chartKnown(this, port.region)) return { ok: false, message: 'That port has no confirmed chart.' };
    const index = this.navigationPins.indexOf(id);
    if (index >= 0) this.navigationPins.splice(index, 1);
    else if (this.navigationPins.length < 32) this.navigationPins.push(id);
    else return { ok: false, message: 'You have 32 pins. Remove a pin to make room.' };
    return { ok: true, message: `${port.name} ${index >= 0 ? 'removed from' : 'added to'} chart pins.` };
  }

  // Trade goods (engine/Trade.js).
  processingAction(action,kind,arg) { return Processing.processingAction(this,action,kind,arg); }
  accordDuty(...args){return AccordDuty.action(this,...args);}
  surveyCharter(owner,key){return this.guard() ?? Council.charter(this,owner,key);}
  inspectEvacuation(key){return this.guard() ?? Council.recoverWreck(this,key);}
  sponsorPatrol(id){return this.guard() ?? Council.patrol(this,id);}
  supplyTreaty(id){return this.guard() ?? Council.supply(this,id);}
  sellSurvey(key,mode){return this.guard() ?? Council.publish(this,key,mode);}
  accordAction(...args){return Accords.action(this,...args);}
  diplomacyAction(...args){return Diplomacy.action(this,...args);}
  streetAction(op,arg){return Street.action(this,op,arg);}
  ringAction(op,arg){return Rings.action(this,op,arg);}
  brokerAction(action,good) { return this.guard() ?? Bonded.brokerAction(this,action,good); }
  getMarketView() { return Trade.marketView(this); }

  // Factions (engine/Factions.js).
  getIndustrialView() { return Powers.industrialView(this); }
  industrialFreight(job = null, quote = null) { return Powers.industrialFreight(this,job,quote); }
  industrialAction(action,id,port,receipt) { return this.guard() ?? Powers.industrialAction(this,action,id,port,receipt); }
  getFactionView() { return Factions.factionView(this); }
  getCrisisView() { return Factions.crisisView(this); }
  getCopperheadAccess() { return Factions.copperheadAccess(this); }

  readCopperheadDispatch() {
    const g = this.guard(); if (g) return g;
    if (this.pendingEvent) return this.say('Review the current opportunity or let it pass first.', false);
    const access = this.getCopperheadAccess();
    if (!access.hasDispatch) return this.say('There is no new Copperhead dispatch to answer here.', false);
    this.factions.crises.copperhead.dispatchRead = true;
    const event = startEvent(this, access.event);
    return this.say(event.title);
  }

  forwardCopperheadAid() {
    const g = this.guard(); if (g) return g;
    const result = Factions.forwardCopperheadAid(this);
    return this.say(result.message, result.ok);
  }

  withdrawCrisisSupport(id) {
    const g = this.guard(); if (g) return g;
    const result = Factions.withdrawSupport(this, id);
    return this.say(result.message, result.ok);
  }
  factionOf(id) { return Factions.ownerOf(this, id); }
  getCustomsMult() { return Factions.lawMult(this); }
  getDockFee(id = this.ship.location) { return this.companyStationOnline(id) ? 0 : Math.round((systemById[id]?.dockFee ?? 0) * Factions.feeMult(this, id)); }
  getFleetDockFee(id) { return this.companyStationOnline(id) ? 0 : systemById[id]?.dockFee ?? 0; }
  hasIllegalGoods() { return Trade.hasIllegal(this); }
  buyGoods(good, qty) {
    const g = this.guard(); if (g) return g;
    const n = qty === 'max' ? Trade.maxBuy(this, good) : Math.floor(Number(qty));
    const why = Trade.buyBlocker(this, good, n);
    if (why) return this.say(why, false);
    const r = Trade.buy(this, good, n);
    const name = Trade.GOODS_NAME(good);
    return this.say(`Bought ${n} ${name} at ${this.currentSystem.short} for ${formatTallies(r.total)} (${formatTallies(r.avg)} a unit).`);
  }
  sellGoods(good, qty) {
    const g = this.guard(); if (g) return g;
    const n = qty === 'max' ? Trade.maxSell(this, good) : qty === 'all' ? (this.market.hold[good]?.qty ?? 0) : Math.floor(Number(qty));
    if (qty === 'max' && !n && this.market.hold[good]?.qty) return this.say(Trade.sellBlocker(this, good, 1), false);
    const why = Trade.sellBlocker(this, good, n);
    if (why) return this.say(why, false);
    const r = Trade.sell(this, good, n);
    const name = Trade.GOODS_NAME(good);
    const pl = r.profit >= 0 ? `${formatTallies(r.profit)} profit` : `${formatTallies(-r.profit)} loss`;
    return this.say(`Sold ${n} ${name} at ${this.currentSystem.short} for ${formatTallies(r.total)}: ${pl}.`);
  }
  setCourse(to, opts) {
    const g = this.guard(); if (g) return g;
    if (this.ship.travelPlan) return this.say('Set a course when docked.', false);
    const r = Course.setCourse(this, to, opts);
    if (!r.ok) return this.say(r.message, false);
    // The first hop leaves now.
    const go = Course.continueCourse(this);
    if (go && !go.ok) return { ok: false, message: go.message };
    return this.say(`${r.message} ${go?.message ?? ''}`.trim());
  }
  cancelCourse() { const r = Course.cancelCourse(this); return this.say(r.message, r.ok); }
  setApproach(index, approach) {
    if (this.isOver) return { ok: false, message: 'The company is closed.' };
    const r = Course.setApproach(this, index, approach);
    this.lastMessage = r.message;
    return r;
  }
  settleWithPatrol() {
    const g = this.guard(); if (g) return g;
    const r = Work.settle(this);
    return this.say(r.message, r.ok);
  }

  // A crew member who asked for a raise gets an answer.
  answerRaise(index, agree) {
    const g = this.guard(); if (g) return g;
    const c = this.company.crew[index];
    if (!c) return this.say('Crew member not found.', false);
    const r = Growth.answerRaise(this, c, Boolean(agree));
    return this.say(r.message, r.ok && agree);
  }

  setCompanyPayScales(rates) {
    const g = this.guard();
    return g ?? Payroll.setPayScales(this, rates);
  }

  crewCare(roster, index) {
    return this.guard() ?? buyPortCare(this, roster, index);
  }

  fillWatch(id) { return this.guard() ?? Officers.fillWatch(this,id); }
  academyAction(...args) { return this.guard() ?? Academy.enroll(this,...args); }

  crewTraining(roster, index, action) {
    return this.guard() ?? CrewCareer.trainingAction(this, roster, index, action);
  }

  setCrewMentor(roster, teacher, student) {
    return this.guard() ?? CrewCareer.mentorAction(this, roster, teacher, student, Officers.setMentorStudent);
  }

  crewPayDecision(entryId, index, decision, amount = null) {
    const g = this.guard();
    if (g) return g;
    const entry = entryId === FleetCommand.FLAGSHIP ? null : Fleet.getFleetShip(this, entryId);
    if (entryId !== FleetCommand.FLAGSHIP && !entry) return this.say('That ship is no longer in the fleet.', false);
    const crew = (entry?.crew ?? this.company.crew)[Number(index)];
    if (!crew || !['accept', 'counter', 'refuse'].includes(decision)) return this.say('Choose a crew member and pay decision.', false);
    const result = Growth.answerRaise(this, crew, decision !== 'refuse', { entry, counter: decision === 'counter' ? Number(amount) : null });
    return this.say(result.message, result.ok);
  }

  // Officer posts on your own ship.
  setPost(index, postId) {
    const g = this.guard(); if (g) return g;
    const c = this.company.crew[index];
    const r = Officers.assignPost(this, this.company.crew, c, postId || null, this.ship);
    if(r.ok&&c.request)Requests.reconcile(this,{id:'flagship',ship:this.ship},c);
    return this.say(r.message, r.ok);
  }

  injureCrew(crewMember, days) {
    const personal = modValue(personalEffects(crewMember), 'injuryMult');
    const durability = 1 - (crewMember.speciesModifiers?.durability ?? 0) * 0.5;
    const scaled = protectedDays(crewMember, days * Math.min(1.5, personal) * durability);
    crewMember.injuredDays = Math.max(crewMember.injuredDays, scaled);
    crewMember.offDutyReason = null;
    Growth.noteInjury(crewMember);
    this.stats.injuries += 1;
    this.log(`${crewMember.name} injured — off duty for ${scaled} day(s).`);
    return scaled;
  }

  // ------------------------------------------------------- player actions

  guard(shore = false) {
    if (!this.isFleetView && this.comeback.job?.registry) return { ok:false, message:'Finish your posting before returning to command.' };
    if (!shore && this.comeback.ashore && !this.isFleetView) return { ok: false, message: 'Take command of a ship first.' };
    if (this.isOver) return { ok: false, message: 'The company is closed. Start a new game.' };
    if (this.hasBlockingEvent) return { ok: false, message: 'Something needs your decision first.' };
    if (this.pendingCombat) return { ok: false, message: 'Finish the fight first.' };
    if (this.pendingFleetCall) return { ok: false, message: `The ${this.pendingFleetCall.ship} is waiting for your answer.` };
    return null;
  }

  reviewCrewJob(shipId, name, jobId, response) { return answerCrewReview(this, shipId, name, jobId, response); }

  hireCrew(index) {
    const g = this.guard(); if (g) return g;
    const candidate = this.company.availableCrew[index];
    if (!candidate) return { ok: false, message: 'Candidate no longer available.' };
    return this.signCrew(candidate, index);
  }

  signCrew(candidate, poolIndex = null, signing = null, { returning = false } = {}) {
    if (this.currentSystem.wild) return this.say('There is no crew office here.', false);
    if (this.ship.travelPlan) return this.say('Recruits sign on at a station: dock first.', false);
    const rescueBlocker = returning ? null : Characters.survivorHireBlocker(this, candidate);
    if (rescueBlocker) return this.say(rescueBlocker, false);
    if (this.company.crew.length >= this.ship.maxCrew) return this.say('Cannot hire: every bunk is taken.', false);
    if (Derelict.reservesLastBunk(this)) return this.say('The last bunk is reserved for your co-owner.', false);
    const bonus = signing ?? this.crewDailyPay(candidate);
    if (this.company.cash < bonus) return this.say(`Cannot hire ${candidate.name}: insufficient cash.`, false);
    if (poolIndex === null) {
      this.company.cash -= bonus;
      this.company.addCrewMember(candidate);
    } else this.company.hireCandidate(poolIndex, bonus);
    const hired = candidate;
    Characters.onHired(this, hired, { returning });
    CrewCareer.recordPosting(this, hired, this.ship, (returning ? 'Signed on again at ' : 'Signed on at ') + this.currentSystem.short);
    this.ship.crewCount = this.company.crew.length;
    bookFlagshipFinance(this, { otherExpense: bonus });
    this.stats.hires += 1;
    const identity = specialistOf(hired)?.identity ?? species[hired.species]?.name ?? 'Human';
    return this.say(`Hired ${hired.name} (${hired.archetype}, ${identity}) — signing bonus ${formatTallies(bonus)}.`);
  }

  // Base severance plus three days per remaining contract year, prorated.
  severanceDays(c,base=3) {
    return base+Math.ceil(3*Math.max(0,(c.employment?.end??0)-this.day)/365);
  }
  dismissCrew(index) {
    const g = this.guard(); if (g) return g;
    const c = this.company.crew[index];
    if (!c) return { ok: false, message: 'Crew member not found.' };
    const flight = Wing.wingPostingBlocker(this.ship, c.name);
    if (flight) return this.say(flight, false);
    if (c.isFounder) return this.say("You can't fire yourself.", false);
    if (c.isPartner) return this.say(`${c.name} holds a stake in the company. Open Ownership in Crew to negotiate a buyout.`, false);
    if (this.ship.travelPlan) return this.say(`You can't put ${c.name} off the ship mid-lane: dock first.`, false);
    const severance = this.crewDailyPay(c) * this.severanceDays(c);
    const limit = DIFFICULTIES[this.difficulty].creditLimit;
    if (this.company.cash - severance < -limit) return this.say(`Can't afford ${c.name}'s ${formatTallies(severance)} severance without passing the overdraft limit.`, false);
    finishSeparation(this,c,severance);
    return this.say(`${c.name} let go with ${formatTallies(severance)} severance. The crew is uneasy.`);
  }

  assignCaptain(index) {
    if(this.board?.veto>this.day&&this.board.stake>50&&this.ship.captain?.isPartner&&this.ship.captain.isFit)
      return this.say('A majority vote protects the captain until day '+this.board.veto+'. Mediate in Ownership.',false);
    const g = this.guard(); if (g) return g;
    const c = this.company.crew[index];
    if (!c) return { ok: false, message: 'Crew member not found.' };
    const flight = Wing.wingPostingBlocker(this.ship, c.name);
    if (flight) return this.say(flight, false);
    if (!c.isFit) return this.say(`${c.name} is injured: they can't take command until they heal.`, false);
    if (this.ship.captain === c) return { ok: true, message: `${c.name} already has the chair.` };
    this.company.crew.forEach((m) => m.setCaptainStatus(false));
    c.setCaptainStatus(true);
    this.ship.assignCaptain(c);
    if (c.personnelId === this.flagshipDeputy) this.flagshipDeputy = null;
    const was = Officers.postOf(c);
    c.post = null;
    CrewCareer.recordPosting(this, c, this.ship, 'Appointed captain of the flagship');
    return this.say(`${c.name} now has the captain's chair.${was ? ` The ${was.name}'s post is open.` : ''}`);
  }

  nameFlagshipDeputy(index) {
    const blocker = this.guard();
    if (blocker) return blocker;
    const person = this.company.crew[index];
    if (!person?.isFit || person === this.ship.captain || Departures.departureReason(person, this.day))
      return this.say('Choose a fit crewmate who can take over the flagship.', false);
    this.flagshipDeputy = identifyCrew(this, person);
    CrewCareer.recordPosting(this, person, this.ship, 'Named deputy for flagship succession');
    return this.say(`${person.name} will take the next vacant flagship command if fit.`);
  }

  takeFlagshipCommand() {
    const deputy = this.company.crew.find((person) => person.personnelId === this.flagshipDeputy && person.isFit
      && !Departures.departureReason(person, this.day));
    const next = deputy ?? this.founder;
    this.ship.assignCaptain(next);
    if (!next) return;
    if (deputy) this.flagshipDeputy = null;
    next.setCaptainStatus(true);
    next.post = null;
    CrewCareer.recordPosting(this, next, this.ship, 'Took over the flagship after a command vacancy');
    this.log(`${next.name} takes the flagship captain’s chair.`);
  }

  restCrew() {
    const g = this.guard(); if (g) return g;
    if (this.currentSystem.wild) return this.say('There is no shore leave at this approach.', false);
    if (this.ship.travelPlan) return this.say('Shore leave needs a station: dock first.', false);
    if (this.lastRestDay === this.day) return this.say('The crew already had shore leave today.', false);
    const cost = this.getRestCost();
    if (this.company.cash < cost) return this.say(`Cannot afford shore leave: need ${formatTallies(cost)}.`, false);
    this.company.cash -= cost;
    this.lastRestDay = this.day;
    bookFlagshipFinance(this, { otherExpense: cost });
    Mining.recordFlagshipCost(this, 'other', cost);
    const restMult = this.mod('restMult');
    this.company.crew.forEach((c) => {
      c.rest(this.rng);
      if (restMult > 1) c.fatigue = Math.max(0, Math.round(c.fatigue / restMult));
    });
    return this.say(`Paid shore leave for the crew: ${formatTallies(cost)}. Fatigue down, morale up.`);
  }

  getRestCost() { return Math.round(this.dailyWages * 0.65) + 150; }

  refuel(requested = null) {
    const g = this.guard(); if (g) return g;
    const system = this.currentSystem;
    const missing = this.getFuelCapacity() - this.ship.fuel;
    if (this.ship.travelPlan) return this.say('Cannot refuel while in transit.', false);
    if (system.wild) return this.say('There is no fuel depot here. Transfer fuel from the sealed reserve or look for a cache.', false);
    if (missing <= 0) return this.say('Fuel tanks already full.', false);
    const price = this.fuelPriceAt(system.id);
    const available = Math.min(missing, Math.floor(Math.max(0, this.company.cash) / price));
    if (requested !== null && (!Number.isSafeInteger(requested) || requested <= 0)) return this.say('Enter a whole number of fuel units above zero.', false);
    if (requested !== null && requested > available) return this.say(`You can buy up to ${Math.floor(available)} fuel units at ${formatTallies(price)}/unit right now.`, false);
    const units = requested ?? available;
    if (units <= 0) return this.say(`Cannot refuel: fuel is ${formatTallies(price)}/unit and cash is ${formatTallies(this.company.cash)}.`, false);
    const spend = units * price;
    this.company.cash -= spend;
    this.ship.refuel(units, this.getFuelCapacity());
    bookFlagshipFinance(this, { fuel: spend });
    Mining.recordFlagshipCost(this, 'fuel', spend);
    return this.say(`Refueled ${units} units at ${system.short ?? system.name} for ${formatTallies(spend)}.`);
  }

  // Treat the worst safety issue first. A short budget patches the most
  // damaged compartment first, just like a manual yard order.
  captainRepair(threshold, budget, scopes = ['WEAPONS', 'SENSORS', 'INDUSTRIAL', 'SUPPORT'], workshop = false) {
    if (this.ship.travelPlan || this.ship.yardWork || this.ship.laidUp || (this.currentSystem.wild && !workshop)) return null;
    for (const scope of ['CRITICAL', ...scopes]) {
      const worn = Object.entries(this.ship.compartments)
        .filter(([key, value]) => REPAIR_SCOPES[scope](key) && value < threshold)
        .sort((a, b) => a[1] - b[1])[0];
      if (!worn) continue;
      const quote = this.getRepairQuote(scope);
      const points = Math.min(quote.points, Math.max(0, Math.floor(budget / quote.costPerPoint)));
      return { scope, label: REPAIR_LABELS[scope], system: worn[0], condition: worn[1],
        points, keys: quote.keys, rate: quote.costPerPoint, cost: points * quote.costPerPoint,
        days: points ? repairDays(points) : 0 };
    }
    return null;
  }

  recordCaptainRepair(cost) {
    this.stats.captainRepairs++;
    this.stats.captainRepairCost += cost;
  }

  getRepairQuote(scope = 'CRITICAL') {
    const keys = Object.keys(this.ship.compartments).filter((k) => REPAIR_SCOPES[scope]?.(k) ?? true);
    const damage = keys.reduce((a, k) => a + (100 - this.ship.compartments[k]), 0);
    const engineer = this.getBestCrew('engineering');
    const efficiency = Math.max(0.7, Math.min(1.5, ((engineer?.effectiveSkill('engineering') ?? 45) / 70) * (this.company.crewEfficiency ?? 1)));
    const costPerPoint = Math.max(20, Math.round((140 * this.currentSystem.repairCostModifier * this.mod('repairCostMult')) / efficiency));
    const points = Math.min(damage, Math.floor(Math.max(0, this.company.cash) / costPerPoint));
    return { scope, keys, damage, costPerPoint, points, fullCost: damage * costPerPoint, engineer, days: repairDays(points) };
  }

  repairShip(scope = 'CRITICAL', budget = Infinity) {
    const g = this.guard(); if (g) return g;
    if (serviceBlocker(this.ship)) return this.say(serviceBlocker(this.ship), false);
    if (this.ship.travelPlan) return this.say('Cannot use yard repairs while in transit.', false);
    if (this.currentSystem.wild) return this.say('There are no repair facilities here. Use field repairs with parts from the hold.', false);
    if (!REPAIR_SCOPES[scope]) return { ok: false, message: `Unknown repair scope ${scope}.` };
    const quote = this.getRepairQuote(scope);
    const label = REPAIR_LABELS[scope] ?? scope;
    if (quote.damage <= 0) return this.say(`${label}: nothing to repair.`, false);
    const points = Math.min(quote.points, Math.floor(budget / quote.costPerPoint));
    if (points <= 0) return this.say(`Cannot repair: yard rate is ${formatTallies(quote.costPerPoint)}/point.`, false);
    scheduleRepairs(this.ship, this.day, points, quote.keys);
    const cost = points * quote.costPerPoint;
    this.company.cash -= cost;
    bookFlagshipFinance(this, { repair: cost });
    Mining.recordFlagshipCost(this, 'repair', cost);
    const kits = fitRepair(this, this.ship.location, cost);
    return this.say(`${label} booked at ${this.currentSystem.short} for ${formatTallies(cost)}. ${kits ? kits + ' local kits fitted. ' : ''}${serviceBlocker(this.ship)}`);
  }

  // The mode is part of the flight plan: it's locked from launch to docking,
  // so it can't be flipped to HIGH on the last day just for the pay bonus.
  setShipMode(mode) {
    if (this.ship.operationMode === mode) return { ok: true, message: `Already in ${mode} mode.` };
    if (this.ship.travelPlan) return this.say(`Mode is locked in for this voyage (${this.ship.operationMode}). Change it when docked.`, false);
    if (!this.ship.setOperationMode(mode)) return { ok: false, message: `Unknown mode ${mode}.` };
    return this.say(`Operation mode set to ${mode}.`);
  }

  getModuleOffer(id, entry = null) { return Fittings.moduleOffer(this, id, entry); }
  getModuleBlocker(id) { return this.getModuleOffer(id).blocker; }
  buyModule(id) { return this.guard() ?? Fittings.installFitting(this, id); }

  fleetModuleAction(action, entryId, id) {
    const blocked = this.guard();
    if (blocked) return blocked;
    const entry = this.getFleetShip(entryId);
    if (!entry) return this.say('Choose a fleet ship.', false);
    if (action === 'install') return Fittings.installFitting(this, id, entry);
    if (action === 'sell') return Fittings.removeFitting(this, id, entry);
    return this.say('Choose a fitting action.', false);
  }

  payLoanExtra(amount) {
    const g = this.guard(true); if (g) return g;
    if (this.loan.balance <= 0) return this.say('The loan is already paid off.', false);
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return this.say('Enter a payment amount above 0 GT.', false);
    const pay = Math.min(Math.round(amount), Math.ceil(this.loan.balance), Math.max(0, Math.floor(this.company.cash)));
    if (pay <= 0) return this.say('No cash available for an extra payment.', false);
    this.company.cash -= pay;
    this.loan.balance = Math.max(0, this.loan.balance - pay);
    this.loan.paidTotal += pay;
    this.trackFinance({ loan: pay });
    this.say(`Paid ${formatTallies(pay)} extra toward the ship loan. Balance: ${formatTallies(Math.round(this.loan.balance))}.`);
    this.checkLoanPaidOff();
    return { ok: true, message: this.lastMessage };
  }

  getLoanDeferral() { return Debt.inDefault(this) ? null : loanDeferralQuote(this.loan, this.day, this.reputation); }

  getDebtRecovery() { return Debt.recoveryView(this); }
  getRecoveryPursuit() { return Pursuit.pursuitView(this); }

  respondToPursuit(action) { return this.guard() ?? Pursuit.pursuitAction(this, action); }
  getFlagshipSurrenderQuote() { return Fleet.flagshipSurrenderQuote(this); }
  getWageArrears() { return Wages.wageArrearsView(this); }
  getImpoundBlocker(id, ship) { return Debt.impoundBlocker(this, id, ship); }
  inspectRecoveryHull(id, ship) { Debt.inspectHull(this, id, ship); }

  debtAction(action, id, replacement) {
    const blocked = this.guard(['wages','settle','extension'].includes(action));
    if (blocked) return blocked;
    if (action === 'settle') {
      const result = Debt.settleDefault(this);
      Pursuit.syncCase(this);
      return result;
    }
    if (action === 'bribe') {
      const result = Debt.bribeRelease(this, id);
      if (result.ok && id === 'flagship') {
        Pursuit.recordSighting(this);
        Pursuit.pursuitDay(this);
      }
      return result;
    }
    if (action === 'surrender') return id === 'flagship' ? Fleet.surrenderFlagship(this, replacement) : Fleet.sellFleetShip(this, id, { surrender: true });
    if (action === 'extension') return Solvency.extendNotice(this);
    if (action === 'wages') {
      const paid = Wages.payBackWages(this, this.company.cash);
      if (!this.getWageArrears().total) this.wageNotice=null;
      return paid ? this.say('Paid ' + formatTallies(paid) + ' toward outstanding wages.') : this.say('No cash or outstanding wages to pay.', false);
    }
    return this.say('Choose a recovery action.', false);
  }

  deferLoanPayment() {
    const blocked = this.guard();
    if (blocked) return blocked;
    if (Debt.inDefault(this)) return this.say('Use debt recovery to reinstate the loan.', false);
    const quote = this.getLoanDeferral();
    if (!quote || quote.blocker) return this.say(quote?.blocker ?? 'The loan has been paid off.', false);
    const { fee, interest, nextDue, resumedOn } = quote;
    const loan = this.loan;
    loan.balance += fee + interest;
    loan.interestTotal += interest;
    loan.nextDueDay = resumedOn;
    loan.deferral = { day: this.day, deferredDay: nextDue, fee, interest };
    return this.say(`${loan.lender} moved your payment to day ${resumedOn}. ${formatTallies(fee + interest)} in fees and interest was added to the balance.`);
  }

  travel(destinationId, { fromCourse = false } = {}) {
    const g = this.guard(); if (g) return g;
    if (this.taskFleetFor(FleetCommand.FLAGSHIP)?.run) return this.say('Wait for the fleet to finish its current passage.', false);
    const from = this.currentSystem;
    const to = systemById[destinationId];
    if (this.ship.activeContract) return this.say('Finish the active contract first.', false);
    if (!to || !from.connectedSystems.includes(destinationId)) return this.say('No lane connects those systems.', false);
    const gate = Regions.gateBlocker(this, from.id, destinationId) ?? Regions.tollBlocker(this, from.id, destinationId);
    if (gate) return this.say(gate, false);
    if (!Reach.laneOpen(this, from.id, destinationId)) return this.say(`The lane to ${to.short} is blockaded until day ${Reach.laneBlockedUntil(this, from.id, destinationId) + 1}.`, false);
    const baseDays = this.laneDays(from, to);
    const blockerForHop = () => {
      const days = this.voyageDaysFor(destinationId, baseDays);
      return this.getLaunchBlocker(this.getVoyageFuel(days), destinationId, days);
    };
    const blocker = blockerForHop();
    if (blocker) return this.say(blocker, false);
    if (letOpportunityPass(this)) {
      const after = blockerForHop();
      if (after) return this.say(after, false);
    }
    if (!fromCourse && this.course) this.course = null;
    const { days, fuelCost, toll, stores } = this.launch({ to: destinationId, baseDays });
    return this.say(`Departed ${from.short} for ${to.short}. ETA ${days} day(s); ${fuelCost} fuel burned on departure.${toll ? ` Gate toll ${formatTallies(toll)}.` : ''}${provisionNote(stores)}${this.fuelMarginNote()}`);
  }

  // Travel time between neighbours scales with map distance (1–3 days).
  laneDays(from, to) { return laneDays(from, to); }

  // ------------------------------------------------------------ shipyard

  getShipMarket() { return Yard.getShipMarket(this); }

  // Fleet (ships run by hired captains).
  quoteFleetShip(args) { return Fleet.quoteFleetShip(this, args); }
  specialistPlans(role) { return specialistPlans(this, role); }
  buySpecialist(token) { return buySpecialist(this, token); }
  buyUsedForFleet(id, financed = true) { return Fleet.buyUsedForFleet(this, id, financed); }
  getFleetDeliveryQuote() { return Fleet.getFleetDeliveryQuote(this); }
  takeDeliveryToFleet(financed = true) { return Fleet.takeDeliveryToFleet(this, financed); }
  getFleetShip(id) { return Fleet.getFleetShip(this, id); }
  fleetStatus(entry) { return Fleet.fleetStatus(this, entry); }
  fleetRepairPlan(entry) { return Fleet.repairPlan(this, entry); }
  fleetView(entry) { return Fleet.fleetView(this, entry); }
  canMeetFleetShip(entry) { return Fleet.canMeet(this, entry); }
  transferToFleet(id, index) { return Fleet.transferToFleet(this, id, Number(index)); }
  transferToFlagship(id, index) { return Fleet.transferToFlagship(this, id, Number(index)); }
  transferCrew(from, to, index) { return Fleet.transferBetweenShips(this, from, to, Number(index)); }
  crewTransferDestinations(from) { return Fleet.transferDestinations(this, from); }
  appointFleetCaptain(id, index) { return Fleet.appointFleetCaptain(this, id, Number(index)); }
  hireToFleet(id, index) { return Fleet.hireToFleet(this, id, Number(index)); }
  offerSalary(id,index,wage,years,release=false) {
    return this.guard() ?? Employment.negotiate(this,id,index,wage,years,release===true);
  }
  forgeAction(choice,key) {
    return this.guard() ?? Forge.action(this,choice,String(key),Fleet.promoteCaptain);
  }
  answerRequest(key,action) {
    return this.guard() ?? Requests.answer(this,key,action,Fleet.releaseShipAssignments);
  }
  collectCrew(personId,id) {
    return this.guard() ?? Requests.collect(this,Number(personId),id);
  }
  employmentAlert() {
    const row=Employment.negotiations(this).find(({c})=>c.outsideOffer&&!c.outsideOffer.accepted&&
      (c.outsideOffer.day===this.day||c.outsideOffer.due===this.day+1));
    return row?row.c.name+' has an outside offer. Review Crew → Pay before day '+row.c.outsideOffer.due+'.':Requests.alert(this)??Forge.notice(this);
  }
  recruitFamily(offer) {
    return this.guard() ?? hireRelative(this,offer??{},(person,entry,signing)=>entry
      ? Fleet.signFleetCrew(this,entry,person,{signing}) : this.signCrew(person,null,signing));
  }
  getRivalStaff() { return Employment.rivals(this); }
  poachStaff(offer) {
    return this.guard() ?? Employment.poach(this,offer??{},(person,entry,signing)=>entry
      ? Fleet.signFleetCrew(this,entry,person,{signing}) : this.signCrew(person,null,signing));
  }
  getHiringBoard() { return Hiring.hiringBoardView(this); }
  boardAction(op,value='') {
    return this.guard() ?? Board.action(this,op,String(value));
  }
  familyAction(action,value) {
    return this.guard() ?? (action==='cut'||action==='bought'?Board.quick(this,action,value):familyAction(this,action,value));
  }
  getCrewDepartures() { return Departures.departuresView(this); }
  getCrewRelationships(person) { return crewRelationships(this, person); }
  getCompanyOffice() { return Hq.officeView(this); }
  getCashProjection(days = 14) { return cashProjection(this, days); }
  setCashReserveDays(value) {
    const guard = this.guard();
    if (guard) return guard;
    const days = Number(value);
    if (!CASH_RESERVE_DAYS.includes(days)) return this.say('Choose seven or fourteen reserve days, or turn the reserve off.', false);
    this.cashReserveDays = days;
    return this.say(days ? 'Autonomous jobs will leave ' + days + ' days of fixed costs in the account.' : 'Autonomous jobs will use the normal spending orders.');
  }
  officeRoster() { return Hq.officeRoster(this); }
  planetaryStaff() { return staffOf(this); }
  officeCrewNames() { return [...Hq.officeCrewNames(this), ...staffOf(this).map(x=>x.name)]; }
  officeTuition(port, fee) { return Hq.officeTuition(this, port, fee); }
  leaseCompanyOffice(port) { return this.guard() ?? Hq.leaseOffice(this, port); }
  closeCompanyOffice() { return this.guard() ?? Hq.closeOffice(this); }
  setOfficeInstructor(name) { return this.guard() ?? Hq.setOfficeInstructor(this, name); }
  detachOfficeInstructor(person) { Hq.detachOfficeInstructor(this, person); }
  hireOfficeStaff(index) { return this.guard() ?? Hq.hireOfficeStaff(this, Number(index)); }
  getOfficeDesk() { return OfficeDesk.officeDeskView(this); }
  getCompanyDevelopment() { return Development.developmentView(this); }
  getDevelopmentAssignment(id) { return Development.developmentAssignment(this, id) ?? this.getOutpostAssignment(id) ?? this.getFrontierFreightAssignment(id); }
  companyStationOnline(port) { return Development.stationOnline(this, port); }
  ownShipyardOnline(port) { return Development.ownsShipyard(this, port); }
  hasShipyard(port = this.ship.location) { return Boolean(systemById[port]?.yard || this.ownShipyardOnline(port)); }
  developmentAction(action, value) { return this.guard() ?? Development.developmentAction(this, action, value); }
  moveOfficeIntoStation() { return this.guard() ?? Hq.moveOfficeIntoStation(this); }
  officeDeskAction(action, key, value) { return this.guard() ?? OfficeDesk.officeDeskAction(this, action, key, value); }
  formerCrewNames() { return [...Departures.formerCrewNames(this),...this.shoreLeave.map(l=>l.person.name)]; }
  recordCrewDeparture(person, ship, reason) {
    const crew = ship === this.ship ? this.company.crew : this.fleet.find((entry) => entry.ship === ship)?.crew ?? [];
    Fleet.releaseShipAssignments(ship, crew, person);
    Wages.recordWageClaim(this, person);
    Departures.recordDeparture(this, person, ship, reason);
  }
  rehireCrew(id, target) {
    return this.guard() ?? Departures.rehireCrew(this, id, target, (person, entry, signing) => entry
      ? Fleet.signFleetCrew(this, entry, person, { signing, returning: true }) : this.signCrew(person, null, signing, { returning: true }));
  }
  hireFromBoard(id, target) {
    return this.guard() ?? Hiring.hireApplicant(this, id, target, (person, entry, signing) => entry
      ? Fleet.signFleetCrew(this, entry, person, { signing }) : this.signCrew(person, null, signing));
  }
  setFleetPost(id, index, postId) { return Fleet.setFleetPost(this, id, Number(index), postId); }
  cabinAction(choice,key){return this.guard()??cabinAction(this,choice,key);}
  dispatchAction(choice,key){
    if(choice?.startsWith('field-'))return this.guard()??Field.action(this,choice.slice(6),key,Combat.startCombat);
    const result=this.guard()??(choice?.startsWith('intel-')?Raids.action(this,choice.slice(6),key):Postal.action(this,choice,key));
    if(result.ok&&choice==='listen')coordinatePatrolRelief(this);
    return result;
  }
  setFleetOrder(id, field, value) {
    return this.guard()??Dispatch.transmit(this,'fleet-order',[id,field,value])??Fleet.setFleetOrder(this,id,field,value);
  }
  renameFleetShip(id, name) { return Fleet.renameFleetShip(this, id, name); }
  getFleetSaleQuote(entry, options) { return Fleet.getFleetSaleQuote(this, entry, options); }
  sellFleetShip(id, options) { return Fleet.sellFleetShip(this, id, options); }
  getHullService(id) { return hullService(this, id); }
  serviceHull(id, action) { return serviceHull(this, id, action); }
  taskFleetFor(id) { return FleetCommand.taskFleetFor(this, id); }
  getFleetCommandView() { return FleetCommand.fleetCommandView(this); }
  getFleetCombatAlerts() {
    return this.fleetCommand.groups.flatMap(group=>{
      const contact=RemoteFleetCombat.contactView(this,group);
      return contact?[{id:group.id,name:group.name,policy:group.battlePolicy,...contact}]:[];
    });
  }
  previewFleetDispatch(id, port) { return FleetCommand.previewDispatch(this, id, port); }
  previewFleetItinerary(id, ports) { return FleetCommand.previewItinerary(this, id, ports); }
  fleetItineraryBlocker(id, ports, mode) { return FleetCommand.itineraryBlocker(this, id, ports, mode); }
  getPublicDistressView() { return PublicDistress.publicDistressView(this); }
  getPatrolSponsor(region) { return PatrolContracts.patrolSponsor(this, region); }
  getCaptainRequests() {
    return this.fleet.flatMap((entry) => {
      const request = authorityRequest(this, entry);
      return request ? [{ ...request, id: entry.id, ship: entry.ship.name }] : [];
    });
  }
  getPatrolSafety(region) { return Reach.patrolSafety(this, region); }
  getFrontierWorkReports(region) { return FrontierWork.frontierWorkView(this, region); }
  getFleetReliefView() { return FleetRelief.reliefView(this); }
  getShipRecoveryView() { return ShipRecovery.recoveryView(this); }
  watchView(id) { return Watches.watchView(this, id); }
  watchAction(id, action) { return this.guard() ?? Watches.watchAction(this, id, action); }
  getHangarView() { return Hangar.hangarView(this); }
  getFlightDeckView(carrier = FleetCommand.FLAGSHIP) {
    if (carrier === FleetCommand.FLAGSHIP) return Hangar.deckView(this);
    const entry = this.getFleetShip(carrier);
    if (!entry) return null;
    const deck = this.fleetView(entry);
    deck.deckOwner = this;
    return Hangar.deckView(deck);
  }
  fleetDeckAction(carrier, action, ...args) {
    const g = this.guard(); if (g) return g;
    const entry = this.getFleetShip(carrier);
    if (!entry?.ship.hangar) return this.say('That carrier has no flight deck.', false);
    if (entry.ship.travelPlan || this.taskFleetFor(carrier)?.run) return this.say('Dock the carrier before managing its flight deck.', false);
    const actions = { 'buy-craft': Hangar.buyCraft, 'craft-seat': Hangar.assignSeat, 'fuel-craft': Hangar.refuelSmallCraft,
      'service-craft': Hangar.serviceSmallCraft, 'sell-craft': Hangar.sellSmallCraft,
      'deck-post': Wing.staffFlightDeck, 'wing-launch': Wing.wingOrder, 'wing-control': Wing.recoverWingOrder };
    if (!Object.hasOwn(actions, action)) return this.say('Invalid flight-deck order.', false);
    const deck = this.fleetView(entry);
    deck.deckOwner = this;
    const result = actions[action](deck, ...args);
    this.lastMessage = result.message;
    return result;
  }
  getRoboticsView() { return Robotics.roboticsView(this); }
  getContactView() { return Contacts.contactView(this); }
  contactAction(action) { return Contacts.contactAction(this, action); }
  investigationView() { return Intelligence.investigationView(this); }
  intelligenceAction(action) { return Intelligence.intelligenceAction(this, action); }
  getDemandView() { return Demand.demandView(this); }
  getVestaBidView() { return Demand.vestaBidView(this); }

  getDirectWorkView() { return Demand.directWorkView(this); }

  negotiateDirect(id, opened, ask) { return Demand.negotiateDirect(this, id, opened, ask); }
  getArclightTrialRequest() { return ServiceRoutes.trialRequest(this); }
  requestArclightTrial() { return this.guard() ?? ServiceRoutes.requestTrial(this); }
  passDemandTender(id, opened = null) { return Demand.passTender(this, id, opened); }
  assignDemandRoute(id, ship) { return Demand.setAssignment(this, id, ship); }
  bidDemandRoute(id, terms) { return Demand.bidDemandRoute(this, id, terms); }
  counterDemandBid(id) { return Demand.counterDemandBid(this, id); }
  getContestedRenewals() { return Demand.contestedRenewals(this); }
  roboticsAction(action, id) { return Robotics.roboticsAction(this, action, id); }
  getRobotAssist(skill) { return this.isFleetView ? 0 : Robotics.robotAssist(this, skill); }
  fleetTheftRisk(entry) { return ShipRecovery.theftRisk(this, entry); }
  recordTaskFleetCost(id, cost) { FleetCommand.recordCost(this, id, cost); }
  getShipJobOffers(id) {
    const entry = Fleet.getFleetShip(this, id);
    return entry ? Fleet.shipJobOffers(this, entry) : [];
  }
  shipDispatchBlocker(id, port, mode) { return Fleet.shipDispatchBlocker(this, Fleet.getFleetShip(this, id), port, mode); }
  groupDispatchBlocker(id, port, mode) {
    const group = this.fleetCommand.groups.find((item) => item.id === id);
    return FleetCommand.groupDispatchBlocker(this, group, port, mode);
  }
  fleetCommandAction(action, ...args) {
    const g = this.guard();
    if (g) return g;
    if(action==='relief-ship'&&!FleetRelief.fuelKnown(this,this.getFleetShip(args[0])))
      return this.say('No fuel signal received yet.',false);
    if(action==='ship-job'&&this.comms.enabled&&!this.readingDispatch&&
        !this.getShipJobOffers(args[0]).some(row=>row.contract.id===args[1]))
      return this.say('No current offer received from that ship.',false);
    const queued=Dispatch.transmit(this,action,args);
    if(queued)return queued;
    const execute = {
      charter: FleetCommand.registerCharter,
      create: FleetCommand.createFleet,
      disband: FleetCommand.disbandFleet,
      assign: FleetCommand.assignMember,
      order: FleetCommand.setGroupOrder,
      'ship-dispatch': Fleet.dispatchShip,
      'ship-job': Fleet.approveShipJob,
      'group-dispatch': FleetCommand.dispatchGroup,
      'itinerary': FleetCommand.dispatchItinerary,
      'stand-down-itinerary': FleetCommand.standDownItinerary,
      'group-sail': FleetCommand.sailWithFlagship,
      'group-job': FleetCommand.launchGroupJob,
      'successor': Fleet.nominateSuccessor,
      'captain-review': Fleet.reviewCaptain,
      'combat-relief': (s, id, choice, responder) => RemoteFleetCombat.answerCall(s, s.fleetCommand.groups.find((group) => group.id === id), choice, responder),
      'radio-order': (s, id, ship, order, target) => RemoteFleetCombat.commandShip(s, s.fleetCommand.groups.find((group) => group.id === id), ship, order, target),
      'radio-flight': (s, id, ship, craft, order) => RemoteFleetCombat.commandFlight(s, s.fleetCommand.groups.find((group) => group.id === id), ship, craft, order),
      'recon-policy': Field.policy,
      'radio-hold': (s, id, value) => {
        const blocker = radioBlocker(s, s.getFleetShip(id)?.ship);
        return blocker ? s.say(blocker, false) : Fleet.setFleetOrder(s, id, 'hold', value);
      },
      'public-distress': PublicDistress.publicDistressAction,
      'patrol-contract': FleetCommand.patrolContractAction,
      'mining-watch': MiningPatrol.patrolAction,
      'survey-expedition': SurveyExpeditions.expeditionAction,
      'captain-authority': answerAuthorityRequest,
      'relief-tender': FleetRelief.bookTender,
      'relief-ship': FleetRelief.sendHelper,
      'relief-flagship': FleetRelief.sendFlagshipFuel,
      'ship-recovery': ShipRecovery.handleRecovery,
      'unberth-skiff': Hangar.unberthSkiff,
      'berth-skiff': Hangar.berthSkiff,
      'refit-deck': Hangar.refitDeck,
      'buy-craft': Hangar.buyCraft,
      'craft-seat': Hangar.assignSeat,
      'launch-craft': Hangar.launchSmallCraft,
      'recover-craft': Hangar.recoverSmallCraft,
      'rendezvous-craft': Hangar.rendezvousSmallCraft,
      'fuel-craft': Hangar.refuelSmallCraft,
      'service-craft': Hangar.serviceSmallCraft,
      'sell-craft': Hangar.sellSmallCraft,
      'deck-post': Wing.staffFlightDeck,
      'wing-launch': Wing.wingOrder,
      'wing-control': Wing.recoverWingOrder
    };
    return Object.hasOwn(execute, action) ? execute[action](this, ...args) : this.say('Unknown fleet command.', false);
  }
  prepareFlagshipFleetLaunch() {
    const g = this.guard();
    if (g) return g.message;
    letOpportunityPass(this);
    const after = this.guard();
    if (after) return after.message;
    this.course = null;
    return null;
  }
  getServiceView() { return ServiceRoutes.serviceView(this); }
  getCompanyAccounts(id) { return companyAccounts(this,id); }
  getIndustryView(region = this.region) {
    return regionalWorks(this, region).map(plant => ({
      ...plant, bid: oreBid(this,plant.port,{feed:plant.feed,line:plant})
    }));
  }
  getMiningView(region = this.region) { return Mining.miningView(this, region); }
  getMiningCargo() { return Mining.carriedByPlayer(this); }
  getMiningPatrol(region) { return MiningPatrol.patrolView(this, region); }
  getMiningEscortQuote(to, days) { return Mining.manualEscortQuote(this, to, days); }
  getMiningAssignment(id) { return Mining.fleetClaim(this, id); }
  isMiningEscort(id) { return Mining.isCompanyEscort(this, id); }
  getOtherRegularDuty(id) {
    if(id&&this.accords?.watch?.cover?.entry===id)return 'Supply relief';
    if(id&&this.accords?.watch?.entry===id)return this.accords.watch.recovery?'Replacement freight':'Exclusive supply';
    if(this.getFleetShip(id)?.mill)return 'Processing run';
    if (CrewDisasters.disasterDuty(this, id)) return 'Escape-pod rescue';
    if (SalvageDesk.salvageSide(this, id)) return 'Paid salvage escort work';
    if (Salvage.salvageSearch(this, id)) return 'Wreck survey';
    if (Tugs.tugAssignment(this, id)) return 'Tug recovery';
    const circuit = this.getFreightCircuit(id);
    if (circuit) return circuit.name;
    const frontier = this.getOutpostAssignment(id);
    if (frontier?.owner) return 'Settlement supply · '+systemById[frontier.port].short;
    if (frontier) return frontier.duty === 'guard' ? 'Frontier station watch' : 'Frontier outpost supply';
    if (this.getDevelopmentAssignment(id)) return 'Company project supply';
    const entry = this.getFleetShip(id);
    return entry && (ServiceRoutes.routeAssignment(this, entry) || SupplyChain.onOreRoute(this, entry) || Demand.fleetAssignment(this, entry));
  }
  getFreightCircuit(id) { return Circuits.circuitAssignment(this, id); }
  getFreightCircuits(port) { return Circuits.circuitView(this, port); }
  bookFreightCircuit(id, target) { return Circuits.circuitAction(this, id, target); }
  getSalvageRegistry(region) { return Wrecks.salvageRegistryView(this, region); }
  recoverWreck(id, kind) { return Wrecks.recoverWreck(this, id, kind); }
  getPrizeRecovery() { return Wrecks.prizeView(this); }
  recoverPrize(action, id) { return Wrecks.recoverPrize(this, action, id); }
  getCustodyCargo() { return Wrecks.custodySpace(this); }
  getTugAssignment(id) { return Tugs.tugAssignment(this, id); }
  getTugView(region) { return Tugs.tugView(this, region); }
  getTowQuote(job, tug, cover) { return Tugs.towQuote(this, job, tug, cover); }
  dispatchTug(job, tug, cover) { return this.guard() ?? Tugs.dispatchTug(this, job, tug, cover); }
  tugAction(action, arg) { return this.guard() ?? Tugs.tugAction(this, action, arg); }
  tugHasWreck(id) { return Tugs.wreckReserved(this, id); }
  tugHasPendingPrize() { return Tugs.prizeReserved(this); }
  getSalvageSearch(id) { return Salvage.salvageSearch(this, id); }
  getSalvageCompany(region) { return Salvage.salvageView(this, region); }
  getSalvageDesk() { return SalvageDesk.salvageDeskView(this); }
  getSalvageSide(id) { return SalvageDesk.salvageSide(this, id); }
  configureSalvageDesk(form) { return this.guard() ?? SalvageDesk.setSalvageDesk(this, form); }
  pauseSalvageDesk() { return this.guard() ?? SalvageDesk.pauseSalvageDesk(this); }
  getCrewDisasters() { return CrewDisasters.disasterView(this); }
  getCutterBoardingQuote(id, team, mode) {
    const record = this.crewDisasters.cases.find((row) => row.id === Number(id) && row.phase === 'boarding');
    return record ? boardingQuote(this, record, team, mode) : { blocker: 'There is no cutter ready to board.', chance: null, injury: null };
  }
  fieldAction(...args) { return this.guard() ?? fieldAction(this, ...args); }
  getBoardingKit() { return boardingKit(this.ship); }
  buyBoardingGear(item) { return this.guard() ?? buyBoardingGear(this, item); }
  getCrewRescueChartMarks() { return CrewDisasters.crewRescueChartMarks(this); }
  getCrewRescueBattleNames(id) {
    return this.crewDisasters.cases.find((record) => record.id === id)?.people.filter(({ person }) => person).map(({ name }) => name) ?? [];
  }
  getMissingCrewFleet(id) { return searchAssignment(this, id); }
  getCrewRescueDuty(id) { return CrewDisasters.disasterDuty(this, id); }
  getCrewPodCargo() { return this.isFleetView ? 0 : CrewDisasters.crewPodCargo(this); }
  crewDisasterAction(action,id,ship){
    return this.guard()??(action==='send'?Dispatch.transmit(this,'pods',[action,id,ship]):null)??CrewDisasters.disasterAction(this,action,id,ship);
  }
  startSalvageSearch(id, region) { return this.guard() ?? Salvage.orderSearch(this, id, region); }
  recallSalvageSearch(id) { return this.guard() ?? Salvage.recallSearch(this, id); }
  getTowSupport(id) { const entry = this.getFleetShip(id); return entry ? TowCombat.towEquipment(this, entry) : null; }
  towSupportAction(action, id) { return this.guard() ?? TowCombat.towSupportAction(this, action, id); }
  getRaidResponse(region) { return RaidResponse.raidResponseView(this, region); }
  payRaidWarrant(region) { return RaidResponse.payWarrant(this, region); }
  getOutlawPost() { return Post.view(this); }
  postOrder(input) { return Post.action(this, input); }
  getPirateProtection(region) { return PirateProtection.protectionView(this, region); }
  setPirateProtection(route, group, policy) { return PirateProtection.protectionAction(this, route, group, policy); }
  getProtectionPatrolOptions(region) { return PirateProtection.protectionPatrolOptions(this, region); }
  startProtectionPatrol(base, group, policy, lanes) { return PirateProtection.startProtectionPatrol(this, base, group, policy, lanes); }
  miningAction(action, id, arg) { return this.guard() ?? Mining.miningAction(this, action, id, arg); }

  getRouteSetup() {
    return this.fleet.filter((entry) => !entry.ship.captain && this.canMeetFleetShip(entry)).map((entry) => ({
      id: entry.id, ship: entry.ship.name,
      candidates: this.company.crew.filter((person) => !person.isFounder && person.isFit).map((person) => ({
        name: person.name, command: Math.round(person.effectiveSkill('command')),
        qualification: CrewCareer.commandReadiness(person).ready ? 'Qualified' : 'Trial command',
        partner: Boolean(person.isPartner), blocker: Fleet.internalCaptainBlocker(this, entry, person),
      })).sort((a, b) => Number(b.partner) - Number(a.partner) || b.command - a.command),
    }));
  }

  appointRouteCaptain(id, name) { return Fleet.appointFromFlagship(this, id, name); }

  bidForService(entryId, terms) {
    const g = this.guard(); if (g) return g;
    const result = ServiceRoutes.placeBid(this, entryId, terms);
    return this.say(result.message, result.ok);
  }

  reassignService(entryId) {
    const g = this.guard(); if (g) return g;
    const result = ServiceRoutes.replaceServiceShip(this, entryId);
    return this.say(result.message, result.ok);
  }

  withdrawService() {
    const g = this.guard(); if (g) return g;
    const result = ServiceRoutes.withdrawService(this);
    return this.say(result.message, result.ok);
  }

  reserveServiceCover() {
    const g = this.guard(); if (g) return g;
    const result = ServiceRoutes.reserveServiceCover(this);
    return this.say(result.message, result.ok);
  }
  setServiceRenewal(days) {
    return this.guard() ?? ServiceRoutes.setRenewal(this, days);
  }
  getYardBlocker(keepsShip = false) { return Yard.getYardBlocker(this, { keepsShip }); }
  quoteShip(args) { return Yard.quoteShip(this, args); }
  buyUsedShip(id, financed = true) { return Yard.buyUsedShip(this, id, financed); }
  quoteYardRefit(slot, part) { return Yard.quoteYardRefit(this, slot, part); }
  refitShip(slot, part) { return Yard.refitShip(this, slot, part); }
  yardSupply(stats) { return Yard.yardSupply(this, stats); }
  designOfficeView(port, input) { return DesignOffice.officeView(this, port, input); }
  designOfficeAction(port, input) { return this.guard() ?? DesignOffice.officeAction(this, port, input); }
  orderShip(design, name) { return Yard.orderShip(this, design, name); }
  cancelShipOrder() { return Yard.cancelShipOrder(this); }
  getDeliveryQuote() { return Yard.getDeliveryQuote(this); }
  takeDelivery(financed = true) { return Yard.takeDelivery(this, financed); }
  sellModule(id) { return this.guard() ?? Fittings.removeFitting(this, id); }
  renameShip(name) { return Yard.renameShip(this, name); }
  editShipRecord(id, { name, note, mark, colour }) {
    const ship = id === 'flagship' ? this.ship : this.getFleetShip(id)?.ship;
    if (!ship || this.isOver) return this.say('This ship record is unavailable.', false);
    const clean = sanitizeShipName(name, '');
    if (!clean) return this.say('Give the ship a name using letters, numbers or spaces.', false);
    if(mark!==undefined) {
      if(mark==='none')delete ship.insignia;
      else if(validColours(mark,colour))ship.insignia={mark,colour};
      else return this.say('Choose a valid ship insignia and colour.',false);
    }
    const ownerNote = typeof note === 'string' ? note.replace(/\s+/g, ' ').trim().slice(0, 160) : '';
    if (ownerNote) ship.ownerNote = ownerNote;
    else delete ship.ownerNote;
    if (clean !== ship.name) {
      const result = id === 'flagship' ? this.renameShip(clean) : this.renameFleetShip(id, clean);
      ship.historyLog.length = Math.min(ship.historyLog.length, 100);
      return result;
    }
    return this.say(`Updated the ship record for ${ship.name}.`);
  }

  renameCrew(roster, index, name) { return renameCrew(this, roster, index, name); }

  // ------------------------------------------------------------ contracts

  getContractSkill(contract) {
    const rules = CONTRACT_TYPES[contract.type] ?? CONTRACT_TYPES.Freight;
    const lead = contract.jobLead ? this.activeCrew().find(({ name }) => name === contract.jobLead) : null;
    const actor = lead ?? (rules.skill === 'command' ? this.ship.captain : this.getBestCrew(rules.skill));
    const value = actor ? Math.min(100, actor.effectiveSkill(rules.skill) + this.getRobotAssist(contract.type==='Mining'?'engineering':rules.skill)) : 30;
    return { skill: rules.skill, actor, value };
  }

  // Chance a contract succeeds: risk against the key skill, captain, reputation,
  // ship condition and every bonus aboard.
  getSuccessChance(contract) {
    const rules = CONTRACT_TYPES[contract.type] ?? CONTRACT_TYPES.Freight;
    const mods = this.getModifiers();
    const { value, actor } = this.getContractSkill(contract);
    const captainCmd = this.ship.captain?.effectiveSkill('command') ?? 40;
    let chance = 80 - Watches.shortage(this.ship) * 18 - contract.risk * 0.55 + (value - 55) * 0.45 + (captainCmd - 55) * 0.2 + (this.reputation - 20) * 0.06;
    const plan=captainPlan(this,contract.type);
    // Split the existing captain weight between command and preparation.
    if(plan)chance+=plan.points-(captainCmd-55)*0.1;
    chance += modValue(mods, 'success') + modValue(mods, `success_${contract.type}`);
    chance += credentialOdds(this.company.crew, contract, actor);
    chance += Work.combatOdds(this, contract) + (contract.successAdj ?? 0) + Demand.protectionBonus(this, contract);
    if (rules.highModeBonus && (this.ship.travelPlan?.mode ?? this.ship.operationMode) === 'HIGH') chance += rules.highModeBonus;
    Object.entries(contract.requires ?? {}).forEach(([key, min]) => {
      const cond = this.ship.compartments[key] ?? 100;
      if (cond < min + 15) chance -= Math.max(0, min + 15 - cond) * 0.5;
    });
    chance -= Math.max(0, 60 - this.averageMorale()) * 0.2;
    return Math.round(clamp(chance, 12, 95));
  }

  // Extra hold space (cargo pods) pays off on cargo jobs.
  getCargoFactor() { return 1 + this.mod('cargo') / 300; }

  // What this ship would actually be paid: the posted rate scaled to the hull
  // class, plus cargo space and every pay bonus aboard.
  getContractPayout(contract) {
    if(contract.depot||contract.id?.startsWith('FG-'))return contract.payout;
    if (Processing.isMillDelivery(contract)) return contract.payout;
    if (Warrants.isWarrant(contract)) return Warrants.rewardFor(contract);
    if (Demand.isDemandContract(contract)) return Demand.payout(this, contract);
    if (SupplyChain.isChainContract(contract)) return Math.round(contract.payout * (contract.bonusMult ?? 1));
    if (Specialist.isCommission(contract)) {
      const scale = this.ship.templateId === 'skiff' ? this.ship.contractScale : 1;
      return Math.min(contract.commission.reserved, Math.round(contract.payout * scale * (contract.bonusMult ?? 1)));
    }
    const rules = CONTRACT_TYPES[contract.type] ?? CONTRACT_TYPES.Freight;
    let pay = contract.payout * (specialistScale(this.ship, contract.type, contract.risk) ?? this.ship.contractScale ?? 1) * this.mod('payoutMult') * (contract.bonusMult ?? 1);
    if (rules.usesCargo) pay *= this.getCargoFactor();
    const rate=contract===this.ship.activeContract && [35,100,106,112,114,120].includes(contract.handlingRate)
      ? contract.handlingRate:handlingRate(this,contract);
    // Only funded fleet board jobs. Firm contracts and processing lots
    // retain their agreed price. The captain's rate locks at escrow.
    const premium=this.isFleetView && this.setupChoices?.tiered && /^CT-\d+$/.test(contract.id) && !rules.illegal
      ? (contract===this.ship.activeContract || contract.boardHold
        ? (Number.isInteger(contract.brokerPremium) && contract.brokerPremium>0 && contract.brokerPremium<=5 ? contract.brokerPremium : 0)
        : bargain(this.activeCrew(),this.ship.captain).bonus) : 0;
    return Math.round(pay*rate/100*(1+premium/100));
  }

  getContractSuccessPayout(contract, base = this.getContractPayout(contract)) {
    if (Processing.isMillDelivery(contract)) return base;
    if (Warrants.isWarrant(contract) || SupplyChain.isChainContract(contract) || Demand.isDemandContract(contract) || Specialist.isCommission(contract)) return base;
    const mode = OPERATION_MODES[this.ship.travelPlan?.mode] ?? this.ship.getOperationModeModifiers();
    return base * mode.payoutMultiplier;
  }

  boardFunding(contract) { return BoardFunds.quote(this, contract); }

  getContractBlocker(contract) {
    if (this.boardFunding(contract)?.blocked) return 'Sponsor cannot cover the bill. Check back after settlement.';
    if (this.taskFleetFor(FleetCommand.FLAGSHIP)?.run) return 'Wait for the fleet to finish its current passage.';
    if (!contract) return 'Contract no longer available.';
    if (Specialist.isCommission(contract) && contract.sponsorIssue) return contract.sponsorIssue;
    if (Specialist.isCommission(contract) && contract.expiryDay < this.day) return 'The commission posting has expired.';
    const warrant = Warrants.warrantBlocker(this, contract);
    if (warrant) return warrant;
    if (!companyCanPost(this, contract.companyId, contract.type)) return 'The company withdrew this offer after changing operations.';
    if (this.ship.activeContract) return 'Already on a contract.';
    if (this.ship.location !== contract.origin) return `Ship is not at ${systemById[contract.origin].short}.`;
    const fit = this.getContractFitBlocker(contract);
    if (fit) return fit;
    const gate = Regions.gateBlocker(this, contract.origin, contract.destination) ?? Regions.tollBlocker(this, contract.origin, contract.destination);
    if (gate) return gate;
    if (!Reach.laneOpen(this, contract.origin, contract.destination)) return `The lane to ${systemById[contract.destination].short} is blockaded until day ${Reach.laneBlockedUntil(this, contract.origin, contract.destination) + 1}.`;
    const days = this.voyageDaysFor(contract.destination, contract.durationDays);
    return this.getLaunchBlocker(this.getVoyageFuel(days), contract.destination, days);
  }

  getContractFitBlocker(contract) {
    // Never ask for more hands than the ship can berth.
    const needed = Math.min(contract.requiredCrewMinimum, this.ship.maxCrew ?? Infinity);
    if (this.activeCrew().length < needed) return `Needs ${needed} fit crew.`;
    const rulesFor = CONTRACT_TYPES[contract.type] ?? {};
    const miningDrones = FlightEquipment.miningDronesReady(this.ship, contract);
    if (rulesFor.requiresModule && !miningDrones && !Fittings.hasEquipment(this.ship, rulesFor.requiresModule)) return `Needs a ${MODULES[rulesFor.requiresModule]?.name.toLowerCase() ?? rulesFor.requiresModule} (sold at shipyards) or a stocked mining drone bay.`;
    const law = Debt.defaultContractBlocker(this, contract) ?? Work.lawBlocker(this, contract) ?? Characters.jobBlocker(this.company.crew, contract.type);
    if (law) return law;
    const refusal = safetyBlocker(this.company.crew, this.ship, contract, this.day);
    if (refusal) return refusal;
    const hold = Trade.contractHoldBlocker(this, contract);
    if (hold) return hold;
    const absent = Object.keys(contract.requires ?? {}).find((key) => typeof this.ship.compartments[key] !== 'number');
    if (absent) return `This ship has no ${absent.replace(/([A-Z])/g, ' $1').toLowerCase()}.`;
    const missing = Object.entries(contract.requires ?? {}).find(([key, min]) => (this.ship.compartments[key] ?? 100) < min);
    if (missing) return `Needs ${missing[0].replace(/([A-Z])/g, ' $1').toLowerCase()} at ${missing[1]}+ (now ${this.ship.compartments[missing[0]]}).`;
    return null;
  }

  // Full success is still earned by the lead. A rested second specialist
  // can save a missed high-risk job from total failure, even for veterans.
  contractRecovery(contract,chance) {
    const miss=100-chance;
    if ((this.campaignPace!=='long' && !Processing.isMillDelivery(contract)) || !(contract.risk>=50))
      return {partialChance:Math.min(20,miss),failureChance:Math.max(0,miss-20)};
    const {actor,skill}=this.getContractSkill(contract);
    const relief=this.activeCrew().filter(p=>p!==actor && p.fatigue<70 && p.effectiveSkill(skill)>=65)
      .sort((a,b)=>b.effectiveSkill(skill)-a.effectiveSkill(skill))[0];
    const partialChance=Math.min(relief?20:15,Math.max(0,miss-(relief?1:4)));
    return {relief:relief?.name??null,partialChance,failureChance:miss-partialChance};
  }

  getContractEconomics(contract) {
    const days = this.voyageDaysFor(contract.destination, contract.durationDays);
    const base = this.getContractPayout(contract);
    const payout = Math.round(this.getContractSuccessPayout(contract, base));
    const chance = this.getSuccessChance(contract);
    const fuel = this.getVoyageFuel(days);
    const fuelCost = fuel * this.fuelPriceAt(this.ship.location);
    const wages = (this.dailyWages + Watches.wages(this.ship) + (this.isFleetView ? 0 : Derelict.partyWages(this))) * days;
    const toll = Regions.tollFor(this, contract.origin, contract.destination);
    const robotCost = this.isFleetView ? 0 : Robotics.voyageCost(this, days);
    const provisions = this.getProvisionQuote(contract.destination, days);
    const provisionCost = (provisions?.cost ?? 0) + Watches.rationEstimate(this, this.ship, days);
    const recovery = this.contractRecovery(contract,chance);
    const pPartial = recovery.partialChance/100;
    const pFail = recovery.failureChance/100;
    const warrant = Warrants.isWarrant(contract);
    const advance = warrant || Processing.isMillDelivery(contract) || contract.commission?.fullOnly ? 0 : Math.round(base * (Demand.isDemandContract(contract) ? Demand.advanceShare(contract) : ADVANCE_SHARE));
    const partial = warrant || contract.commission?.fullOnly ? 0 : Math.round(base * 0.55);
    const expected = Math.round(payout * chance / 100 + partial * pPartial + advance * pFail);
    const { skill, actor } = this.getContractSkill(contract);
    const rules = CONTRACT_TYPES[contract.type] ?? {};
    const combat = rules.combat || contract.type === 'Escort' ? { rating: Work.combatRating(this), threat: Work.threatOf(contract) } : null;
    // Keep the dispatch estimate conservative. Show upside separately so an
    // occasional strike cannot turn an ordinary loss into a recommended job.
    const strike = !warrant && !contract.commission?.fullOnly && rules.strike;
    const extra = warrant || contract.commission?.fullOnly ? 0 : (strike?.bonus ?? rules.salvageBonus ?? 0);
    const ceiling = Math.min(contract.boardHold ?? Infinity, contract.commission?.reserved ?? Infinity);
    const upside = Math.max(0, Math.min(ceiling, Math.round(this.getContractSuccessPayout(contract, base) * (1 + extra))) - payout);
    const scale = warrant || Demand.isDemandContract(contract) || SupplyChain.isChainContract(contract) || Specialist.isCommission(contract)
      ? null : specialistScale(this.ship, contract.type, contract.risk);
    const patrolFine = this.isFleetView ? 0 : Work.patrolFine(this, contract.destination, days);
    const caughtFine = Math.round(base * (rules.caughtFine ?? 0));
    const expectedFines = patrolFine + Math.round(pFail * caughtFine);
    const outcomes = { patrolFine, caughtFine, expectedFines, scale, partial, ...recovery,
      upside, strikeChance: strike ? strike.chance : 0 };
    const support = supportCost(this) * days;
    const directCost = support + wages + fuelCost + toll + robotCost + provisionCost;
    return { preparation:captainPlan(this,contract.type), support, directCost, margin: expected - directCost - expectedFines, days, payout, advance, chance, outcomes, fuel, fuelCost, wages, toll, robotCost, provisions, provisionCost, expected, profitIfSuccess: payout - directCost - patrolFine, skill, actor: actor?.name ?? 'nobody', combat, illegal: Boolean(rules.illegal), heat: rules.heat ?? null };
  }

  // Rank by the actual contract odds so training and endorsements count too.
  recommendLead(contract) {
    let best = { name: null, chance: this.getSuccessChance(contract) };
    const { actor } = this.getContractSkill(contract);
    for (const person of this.activeCrew()) {
      if (person === actor) continue;
      const chance = this.getSuccessChance({ ...contract, jobLead: person.name });
      if (chance > best.chance) best = { name: person.name, chance };
    }
    return best;
  }

  returnLeg(contract) {
    const { origin, destination } = contract;
    const back = this.getVoyageDays(this.laneDays(systemById[destination], systemById[origin]))
      + Reach.travelDelay(this, destination, origin);
    const fuel = this.getVoyageFuel(back);
    const costs = Regions.tollFor(this,destination,origin)
      + Robotics.voyageCost(this, back) + Watches.rationEstimate(this, this.ship, back);
    return { back, fuel, costs };
  }

  // Buy the outbound burn at the buyer, then top up again at home.
  emptyReturnCost(contract, quote) {
    const { back, fuel, costs } = this.returnLeg(contract);
    const restock = quote.fuel * this.fuelPriceAt(contract.destination)
      + fuel * this.fuelPriceAt(contract.origin) - quote.fuelCost;
    return costs + restock + Math.round(back * (quote.wages + quote.support) / quote.days);
  }

  // Value consumption in job margins, but only new purchases in cash.
  // A long trip loads the return reserve at origin, even on a failed job.
  roundTripCash(contract, quote = this.getContractQuote(contract)) {
    const { destination } = contract;
    const departure = this.fuelPurchase(quote.provisions?.fuel ?? quote.fuel);
    const remaining = this.ship.fuel + departure.units - quote.fuel;
    const { back, fuel, costs } = this.returnLeg(contract);
    const home = this.fuelPurchase(fuel, remaining, destination);
    const returnBill = home.cost + costs;
    const days = quote.days + back;
    const fixed = (travel, docked = 0) => this.getCashProjection(travel + docked).total - travel * this.getDockFee();
    const afterLoading = this.company.cash - departure.cost - quote.toll - quote.provisionCost - quote.robotCost - this.getWageArrears().total;
    const beforeSettlement = afterLoading + quote.advance - quote.outcomes.patrolFine - fixed(quote.days);
    const base = afterLoading - fixed(days, 7) - returnBill;
    return { back, fuel, departure, buy: home.units, returnBill, beforeSettlement,
      expected: base + quote.expected - quote.outcomes.expectedFines,
      failed: base + quote.advance - quote.outcomes.patrolFine - quote.outcomes.caughtFine };
  }

  getContractQuote(contract) {
    return { ...this.getContractEconomics(contract), blocker: this.getContractBlocker(contract) };
  }

  getCommissionOffers(fullOnly = false) { return Specialist.commissionOffers(this, fullOnly); }

  findPostedContract(id) {
    if(id?.startsWith('FG-'))return Forge.tender(this,id);
    if (Processing.isMillDelivery({id})) return Processing.millJob(this,id);
    return id?.startsWith('SW-') ? this.getCommissionOffers(id.endsWith('-full')).find((contract) => contract.id === id)
      : this.contractBoard.contracts.find((contract) => contract.id === id);
  }

  getCompanyGoal() {
    const wreck = this.derelict;
    if (!wreck?.endedDay || this.isOver) return null;
    const days = Math.min(28, this.day - wreck.endedDay);
    const income = this.getRecentSum('income', days) + this.getRecentSum('tradeSell', days);
    const costs = ['wages', 'fuel', 'repair', 'loan', 'fees', 'otherExpense', 'tradeBuy']
      .reduce((total, key) => total + this.getRecentSum(key, days), 0);
    const current = this.company.cash > 0 && !Debt.inDefault(this) && !this.getWageArrears().total;
    const staffed = this.activeCrew().length >= this.ship.minCrew;
    return { days, net: income - costs, current, staffed, reached: days === 28 && income > costs && current && staffed };
  }

  getClassicOpening() {
    const stats = this.stats;
    if (this.scenario !== 'classic' || this.status !== 'playing' || Debt.inDefault(this) || this.ship.travelPlan || this.ship.activeContract
      || stats.firstContractDay || stats.missionsSucceeded + stats.missionsPartial + stats.missionsFailed > 0) return null;
    const career = this.setupChoices?.specialty;
    const contracts = career ? this.getCommissionOffers().filter((offer) => offer.commission.kind === career) : this.contractBoard.contracts;
    const offers = contracts.map((contract) => {
      const quote = this.getContractQuote(contract);
      return { contract, quote, net: quote.margin };
    });
    const recommendation = offers.filter(({ quote, net }) => !quote.blocker && !quote.illegal && net > 0)
      .sort((a, b) => b.quote.chance - a.quote.chance || a.quote.days - b.quote.days || b.net - a.net)[0] ?? null;
    const idleCosts = supportCost(this) + Watches.fleetPay(this) + this.dailyWages + this.fleetWages + this.getDockFee() + Fleet.fleetDockFees(this) + this.officeDailyCosts;
    const paymentDay = this.loan.nextDueDay;
    const payment = Math.min(this.loan.weeklyPayment, Math.ceil(this.loan.balance));
    const cashAfterPayment = this.company.cash - idleCosts * Math.max(0, paymentDay - this.day) - payment;
    return { recommendation, payment, paymentDay, cashAfterPayment };
  }

  getSupplyChainView() {
    const view = SupplyChain.supplyChainView(this);
    const offer = view.offer?.contract;
    const fleet = !offer ? [] : this.fleet.filter((entry) => entry.ship.location === offer.origin).map((entry) => {
      const blocker = Fleet.chainFleetBlocker(this, entry, offer);
      const ship = this.fleetView(entry);
      return {
        id: entry.id, name: entry.ship.name, blocker,
        days: blocker ? null : ship.voyageDaysFor(offer.destination, offer.durationDays),
        chance: blocker ? null : ship.getSuccessChance(offer)
      };
    });
    const routeShip = this.getFleetShip(this.supplyChain.oreRouteEntryId);
    const oreRoute = {
      assigned: routeShip ? {
        id: routeShip.id, name: routeShip.ship.name, status: Fleet.oreRouteStatus(this, routeShip).text,
        payroll: Fleet.crewPay(this, routeShip)
      } : null,
      candidates: routeShip ? [] : this.fleet.map((entry) => ({
        id: entry.id, name: entry.ship.name, blocker: Fleet.oreRouteBlocker(this, entry)
      })),
      deliveries: this.supplyChain.oreRouteDeliveries
    };
    return { ...view, fleet, oreRoute };
  }

  setCinderOreRoute(entryId, assigned) {
    const blocker = this.guard();
    if (blocker) return blocker;
    return Fleet.setOreRoute(this, entryId, assigned);
  }

  assignSupplyChain(id, entryId) {
    const blocker = this.guard();
    if (blocker) return blocker;
    const offer = SupplyChain.chainOffer(this);
    if (!offer || offer.id !== id) return this.say('That Cinder tender has already moved on.', false);
    const result = Fleet.sendChainFreight(this, this.getFleetShip(entryId), offer);
    return this.say(result.message, result.ok);
  }

  passSupplyChain(id) {
    const blocker = this.guard();
    if (blocker) return blocker;
    const result = SupplyChain.passChainOffer(this, id);
    return this.say(result.message, result.ok);
  }

  acceptContract(contractId, support = null, direct = false, jobLead = null) {
    const g = this.guard(); if (g) return g;
    if (direct && !Demand.isDemandContract({ id: contractId })) return this.say('This contract has no direct terms.', false);
    const offer = SupplyChain.chainOffer(this);
    const fromChain = offer?.id === contractId && Boolean(offer);
    let demand = Demand.isDemandContract({ id: contractId }) ? Demand.prepareTender(this, contractId, support, direct) : null;
    let contract = demand?.contract ?? (fromChain ? offer : this.findPostedContract(contractId));
    const availableLead = () => !jobLead || this.activeCrew().some(({ name }) => name === jobLead);
    if (!availableLead()) return this.say('Choose a fit job lead who is aboard.', false);
    const blocker = demand?.blocker ?? this.getContractBlocker(contract);
    if (blocker) return this.say(`Contract blocked: ${blocker}`, false);
    const warning=Requests.objectToJob(this,{id:'flagship',ship:this.ship,crew:this.company.crew},contract);
    if(warning)return {...this.say(warning,false),objection:true};
    if (letOpportunityPass(this)) {
      if (demand) demand = Demand.prepareTender(this, contractId, support, direct);
      if (Specialist.isCommission(contract) || Processing.isMillDelivery(contract)||contractId.startsWith('FG-')) contract = this.findPostedContract(contractId);
      if (!availableLead()) return this.say('The selected job lead is no longer fit or aboard.', false);
      const after = demand?.blocker ?? this.getContractBlocker(contract);
      if (after) return this.say(`Contract blocked: ${after}`, false);
    }
    const active = demand?.contract ?? (fromChain ? offer : Specialist.isCommission(contract) || Processing.isMillDelivery(contract)||contractId.startsWith('FG-') ? contract : this.contractBoard.acceptContract(contractId));
    if (Processing.isMillDelivery(active) && !Processing.millJob(this,active.id)) return this.say('That buyer has withdrawn.',false);
    if (Specialist.isCommission(active) && !Specialist.bookCommission(this, active)) return this.say('That commission can no longer be funded.', false);
    if (Processing.isMillDelivery(active)) Processing.dispatchLot(this,active);
    active.handlingRate=handlingRate(this,active);
    BoardFunds.reserve(this, active);
    if(active.id.startsWith('FG-'))Forge.take(this,active);
    if (jobLead) active.jobLead = jobLead;
    // Clients pay a deposit up front; it's yours to keep even if the job fails.
    const warrant = Warrants.isWarrant(active);
    active.advance = warrant || Processing.isMillDelivery(active) || active.commission?.fullOnly ? 0 : Math.round(this.getContractPayout(active) * (demand ? Demand.advanceShare(active) : ADVANCE_SHARE));
    this.company.cash += active.advance;
    bookFlagshipFinance(this, { income: active.advance });
    FlightEquipment.useMiningDrones(this.ship, active);
    this.ship.activeContract = active;
    this.stats.firstContractDay ??= this.day;
    this.selectedContractId = null;
    this.course = null;
    if (demand) Demand.loadTender(this, demand);
    const { days, fuelCost, toll, stores } = this.launch({ to: active.destination, baseDays: active.durationDays, contractId,
      daysOverride: demand?.days ?? null, provisioning: demand?.provisioning });
    ServiceRoutes.trialDeparture(this, active, days);
    if (fromChain) SupplyChain.awardChainContract(this);
    if (demand) Demand.departTender(this, demand, days);
    Raids.waybills(this);
    const terms = active.commission?.fullOnly ? 'Fixed fee only on full success.' : warrant ? 'Escrow releases on confirmed capture.' : `${formatTallies(active.advance)} deposit received.`;
    return this.say(`Contract accepted: ${active.type} to ${systemById[active.destination].short}. ${terms} Departing now — ${days} day(s), ${fuelCost} fuel on departure.${toll ? ` Gate toll ${formatTallies(toll)}.` : ''}${provisionNote(stores)}${this.fuelMarginNote()}`);
  }

  getContractExit() {
    const contract = this.ship.activeContract;
    if (!contract) return null;
    return { destination: contract.destination, refund: contract.advance ?? 0, reputation: ABANDON_REPUTATION };
  }

  abandonContract() {
    const g = this.guard(); if (g) return g;
    const contract = this.ship.activeContract;
    const exit = this.getContractExit();
    if (!exit) return this.say('There is no active contract to abandon.', false);
    if (this.opportunity?.jobBound) letOpportunityPass(this);
    this.company.cash -= exit.refund;
    bookFlagshipFinance(this, { otherExpense: exit.refund });
    this.changeReputation(-exit.reputation);
    this.stats.missionsFailed += 1;
    this.stats.missionsAbandoned += 1;
    this.finishContract(contract, 'FAILURE', { abandoned: true });
    if (this.ship.travelPlan) this.ship.travelPlan.contractId = null;
    return this.say(`Abandoned ${contract.type} to ${systemById[exit.destination].short} and returned the ${formatTallies(exit.refund)} deposit. The brokers at both ports have been notified.`);
  }

  resolveContract(result) {
    const { rng, company, ship } = this;
    const contract = ship.activeContract;
    if (!contract) return;
    const warrant = Warrants.isWarrant(contract);
    result = Raids.arrival(this,ship,contract,Warrants.arrivalResult(this, contract, result));
    const decider = this.getContractSkill(contract).actor;
    if (contract.jobLead && decider?.name !== contract.jobLead && decider) {
      noteJobMoment(contract, this.day, decider.name + ' took over when ' + contract.jobLead + ' was unavailable.', [decider]);
    }
    const lawNote = Work.afterIllegalJob(this, contract, result, this.getContractPayout(contract));
    const rules = CONTRACT_TYPES[contract.type] ?? CONTRACT_TYPES.Freight;
    let paid = contract.advance ?? 0;
    if (result === 'SUCCESS') {
      let payout = this.getContractSuccessPayout(contract);
      const bonus = warrant || contract.commission?.fullOnly ? { mult: 1, note: '' } : Work.successBonus(rules, rng);
      payout *= bonus.mult;
      if (Specialist.isCommission(contract)) payout = Math.min(payout, contract.commission.reserved);
      const extra = bonus.note + lawNote;
      Work.jobWear(ship, rules, rng);
      if (rules.standingHit) Reach.changeStanding(this, contract.destination, rules.standingHit);
      payout = BoardFunds.cap(contract, Math.round(payout));
      const due = Math.max(0, payout - (contract.advance ?? 0));
      paid += due;
      company.cash += due;
      bookFlagshipFinance(this, { income: due });
      this.activeCrew().forEach((c) => { c.morale = clamp(c.morale + rng.int(2, 6)); });
      this.changeReputation(rules.rep ?? 2 + (rules.repBonus ?? 0));
      this.stats.missionsSucceeded += 1;
      this.say(`Contract complete: ${contract.type}. Paid ${formatTallies(payout)} in total (${formatTallies(due)} on delivery).${extra}`);
    } else if (result === 'PARTIAL') {
      const payout = warrant || contract.commission?.fullOnly ? 0 : BoardFunds.cap(contract, Math.round(this.getContractPayout(contract) * 0.55));
      const due = Math.max(0, payout - (contract.advance ?? 0));
      paid += due;
      company.cash += due;
      bookFlagshipFinance(this, { income: due });
      company.crew.forEach((c) => { c.fatigue = clamp(c.fatigue + rng.int(4, 10)); });
      if (rng.int(1, 100) <= 35) ship.applyCompartmentDamage('engines', rng.int(1, 4));
      Work.jobWear(ship, rules, rng);
      if (!rules.illegal) this.changeReputation(1);
      this.stats.missionsPartial += 1;
      if (contract.commission?.fullOnly) this.say(`Partial result on ${contract.type}. No payment under success-only terms.${lawNote}`);
      else if (!warrant) this.say(`Contract partial: ${contract.type}. Paid 55%: ${formatTallies(due)} on top of the deposit. Crew fatigue up.${lawNote}`);
    } else {
      const damage = ship.applyDamage(rng.int(4, 14) * rules.damageMult * this.mod('damageMult'));
      company.crew.forEach((c) => { c.morale = clamp(c.morale - Math.max(1, rng.int(3, 9) - Math.round(c.resolve / 30))); });
      let injuryNote = '';
      const victim = rng.pick(this.activeCrew());
      if (victim && rng.next() < 0.3 * this.mod('injuryMult') * modValue(personalEffects(victim), 'injuryMult')) {
        const days = this.injureCrew(victim, rng.int(2, 6));
        injuryNote = ` ${victim.name} hurt (${days} days).`;
        if (days) noteJobMoment(contract, this.day, injuryNote, [victim], true);
      }
      this.changeReputation(-4);
      this.stats.missionsFailed += 1;
      this.say(`Contract failed: ${contract.type}. ${contract.commission?.fullOnly ? 'No fee paid.' : 'Only the deposit is paid.'} Hull integrity -${damage}.${injuryNote}${lawNote}`, false);
    }
    const watch = this.activeCrew();
    CrewCareer.jobExperience(this, watch, ship, contract, result, decider, (...args) => this.grantXp(...args));
    Growth.contractGrowth(this, watch, ship, contract, result, decider);
    this.finishContract(contract, result, { paid, actor: decider });
  }

  finishContract(contract, result, { abandoned = false, paid = 0, actor = null } = {}) {
    const { ship } = this;
    if (!abandoned) bookWorkSettlement(this, contract.type, paid, result);
    if (!abandoned) recordCrewRelations(this, this.company.crew.filter(c=>c.isFit), result, contract.type, contract.risk, contract.crewMoments);
    rememberJob(this.day, this.company.crew, ship, contract, result, { abandoned, actor });
    FrontierWork.recordFrontierWork(this, contract, result, abandoned);
    Warrants.finishWarrant(this, contract, result, abandoned);
    if (!abandoned) SurveyCharts.recordSurveyJob(this, this, contract, result, Course.lanePlaces(contract.origin, contract.destination));
    ship.totalMissionsCompleted += 1;
    ship.historyLog.unshift(`Day ${this.day}: ${contract.type} ${abandoned ? 'abandoned' : `resolved as ${result}`}.`);
    if (ship.historyLog.length > HISTORY_KEPT) ship.historyLog.length = HISTORY_KEPT;
    if (!CONTRACT_TYPES[contract.type]?.illegal || abandoned) Reach.onContractResolved(this, contract, result, { abandoned });
    Factions.onContractResolved(this, contract, result, { abandoned });
    if (!abandoned) recordWork(this, contract, result);
    ServiceRoutes.recordTrial(this, contract, result);
    if (SupplyChain.isChainContract(contract)) SupplyChain.finishChainContract(this, contract, result, { abandoned });
    if (Demand.isDemandContract(contract)) Demand.finishTender(this, contract, result, paid);
    const reliefMessage=Apprentice.creditRelief(this,contract);
    if(reliefMessage)this.log(reliefMessage);
    Processing.closeLot(this,contract,result,paid);
    BoardFunds.settle(this, contract, paid);
    Forge.unload(this,contract,result);
    if(!this.isFleetView&&!abandoned&&contract.type==='Piracy')Postal.witness(this,contract.destination);
    if (Specialist.isCommission(contract)) Specialist.finishCommission(this, contract, result, paid);
    Raids.closeManifest(this,ship,contract);
    if(!this.isFleetView&&!abandoned&&result==='SUCCESS'&&['Survey','Scouting'].includes(contract.type)){
      this.cabin.survey={port:contract.destination,day:this.day,by:actor?.name??'Chart desk'};
    }
    ship.activeContract = null;
  }

  // ------------------------------------------------------------ events

  get opportunity() { return opportunity(this); }
  get hasBlockingEvent() { return Boolean(this.pendingEvent && !this.opportunity); }
  getEventOptions() { return eventOptions(this); }

  passOpportunity() {
    const g = this.guard(); if (g) return g;
    const text = letOpportunityPass(this);
    return text ? this.say(text) : this.say('There is no open opportunity to let pass.', false);
  }

  chooseEventOption(index) {
    if (!this.pendingEvent) return { ok: false, message: 'Nothing to decide.' };
    const result = resolveEvent(this, index);
    if (result.ok) this.lastMessage = result.message;
    return result;
  }

  chooseFleetCallOption(index) {
    if (!this.pendingFleetCall) return { ok: false, message: 'No radio call waiting.' };
    const arrival = this.pendingFleetCall.arrival;
    const result = resolveFleetCall(this, Number(index));
    if (result.ok && arrival === this.ship.location) this.arrivalIntroduction();
    if (result.ok) this.lastMessage = result.message;
    return result;
  }

  delegateFleetCall() {
    if (!this.pendingFleetCall) return this.say('No radio call waiting.', false);
    const arrival = this.pendingFleetCall.arrival;
    const result = resolveFleetCall(this, this.pendingFleetCall.recommended, { delegated: true });
    if (result.ok && arrival === this.ship.location) this.arrivalIntroduction();
    return this.say(result.message, result.ok);
  }

  dismissReport() { this.pendingReport = null; return { ok: true, message: '' }; }

  continueFreePlay() {
    if (this.status !== 'won') return { ok: false, message: '' };
    this.status = 'freeplay';
    if (this.scenario === 'derelict') return this.say(`The ${this.ship.name} is yours. Refit her for whatever you want to be.`);
    return this.say('You own the ship outright. Keep flying: every Galactic Tally is yours now.');
  }

  // ------------------------------------------------------- the derelict

  get derelictDaysLeft() { return Derelict.daysLeft(this); }
  get derelictReadyForLaunch() { return Derelict.isAdrift(this) && !Derelict.rescueBlocker(this); }
  derelictAction(r) { if (r.ok) this.ship.crewCount = this.company.crew.length; return this.say(r.message, r.ok); }
  buyDerelictParts(key) { const g = this.guard(); if (g) return g; return this.derelictAction(Derelict.buyParts(this, key)); }
  hireToParty(index) { const g = this.guard(); if (g) return g; return this.derelictAction(Derelict.hireToParty(this, index)); }
  sendToParty(index) { const g = this.guard(); if (g) return g; return this.derelictAction(Derelict.sendToParty(this, index)); }
  bringAboard(index) { const g = this.guard(); if (g) return g; return this.derelictAction(Derelict.bringAboard(this, index)); }
  releaseFromParty(index) { const g = this.guard(); if (g) return g; return this.derelictAction(Derelict.releaseFromParty(this, index)); }
  sellDerelictSalvage(key) { const g = this.guard(); if (g) return g; return this.derelictAction(Derelict.sellSalvage(this, key)); }
  stripDerelict() { const g = this.guard(); if (g) return g; return this.derelictAction(Derelict.strip(this)); }
  restoreDerelictComputer() { const g = this.guard(); if (g) return g; return this.derelictAction(Derelict.restoreComputer(this)); }

  // Fly her home. In the derelict start this is the win, like paying off the loan.
  rescueDerelict(name) {
    const g = this.guard(); if (g) return g;
    const r = Derelict.rescue(this, name);
    if (!r.ok) return this.say(r.message, false);
    if (this.status === 'playing') {
      this.status = 'won';
      const career = computeCareer(this);
      this.stats.payoffCareer = { day: this.day, score: career.score, grade: career.grade, title: career.title, rescue: true };
    }
    return this.say(r.message);
  }

  // --------------------------------------------------------- daily tick

  advanceDays(count = 1) {
    for (let i = 0; i < count; i += 1) {
      if (!this.canAdvance()) break;
      const losses = this.stats.destroyedShips;
      this.advanceDay();
      if (this.comms.witness || this.stats.destroyedShips !== losses) break;
    }
    return this.day;
  }

  setWatchOrder(key,value) { return this.guard() ?? changeWatch(this,key,String(value)); }
  runSchedule(days, role = null) { return Campaign.runSchedule(this, days, role); }
  watchQuote(role) { return Campaign.nextWatchQuote(this, role); }
  resumableWatch() { return Campaign.resumableWatch(this); }
  resumeWatch() { return Campaign.runSchedule(this,null,null,true); }
  getCrewAge(person) { return Campaign.careerAge(this, person); }
  adoptLongCampaign() {
    const blocker = this.guard();
    if (blocker) return blocker;
    this.campaignPace = 'long';
    return this.say('Long campaign rules active. New orbital and settlement approvals follow the campaign calendar.');
  }

  canAdvance() { return !this.isOver && !this.hasBlockingEvent && !this.pendingCombat && !this.pendingFleetCall && this.status !== 'won'; }

  advanceDay() {
    if (!this.canAdvance()) return this.day;
    const passed = letOpportunityPass(this);
    if (passed) this.lastMessage = passed;
    // On a course, the next hop leaves at the start of the day.
    if (this.course && !this.ship.travelPlan) Course.continueCourse(this);
    if (!this.canAdvance()) return this.day;
    Raids.waybills(this);
    Dispatch.processMail(this);
    const wreckReady = this.derelictReadyForLaunch;
    this.day += 1;
    this.comms.minute=0;
    Dispatch.processMail(this);
    const watch = beginWatches(this);
    Characters.expireWaypointBerths(this);
    Comeback.beginDay(this);
    this.runDailySimulation();
    Comeback.endDay(this);
    Requests.collectOnArrival(this);
    Forge.day(this,Fleet.promoteCaptain);
    Postal.postDay(this);
    Raids.day(this);
    Field.day(this);
    DesignOffice.advanceOffice(this);
    Hangar.collectOrders(this, this.ship);
    for (const e of this.fleet) Hangar.collectOrders(this, e.ship);
    finishWatches(this, watch);
    if (this.derelict?.endedDay && !this.derelict.stableDay && this.getCompanyGoal()?.reached) {
      this.derelict.stableDay = this.day;
      this.log('Company milestone reached. Four weeks of positive cash flow, a staffed flagship and everyone paid.');
    }
    if (!wreckReady && this.derelictReadyForLaunch) this.say('The Petrel is ready to fly. Take her out of orbit from the Derelict tab.');
    return this.day;
  }

  // Recruits belong to a station: a fresh batch every 5 days while docked,
  // and a new one whenever you dock somewhere else.
  generateRecruitmentPool() {
    if (this.currentSystem.wild) {
      this.company.availableCrew = [];
      this.recruitSystem = this.ship.location;
      return;
    }
    const existing = this.reservedCrewNames();
    this.company.availableCrew = this.crewGenerator.generateUniqueBatch(5, existing, this.ship.location);
    this.recruitSystem = this.ship.location;
    Characters.addToPool(this);
  }

  hasOpenBunk() { return this.company.crew.length < this.ship.maxCrew && !Derelict.reservesLastBunk(this); }

  reservedCrewNames() {
    const existing = new Set([...[...this.company.crew, ...this.fleet.flatMap((e) => e.crew), ...(this.derelict?.crew ?? [])].map((c) => c.name), ...Characters.characterNames()]);
    Characters.waypointSurvivorNames(this).forEach((name) => existing.add(name));
    Wrecks.captiveNames(this).forEach((name) => existing.add(name));
    CrewDisasters.disasterCrewNames(this).forEach((name) => existing.add(name));
    Hiring.applicantNames(this).forEach((name) => existing.add(name));
    this.legacy?.children.forEach(k=>{if(!k.id)existing.add(k.name);});
    this.formerCrewNames().forEach((name) => existing.add(name));
    this.officeCrewNames().forEach((name) => existing.add(name));
    return existing;
  }

  getCrewEfficiency() {
    const crew = this.activeCrew();
    if (!crew.length) return 0.3;
    const levelVsOptimal = Math.min(1.2, crew.length / Math.max(this.ship.minCrew ?? 1, 1));
    const moraleFactor = crew.reduce((a, c) => a + c.morale, 0) / (crew.length * 100);
    const fatigueFactor = 1 - crew.reduce((a, c) => a + c.fatigue, 0) / (crew.length * 130);
    const speciesFactor = crew.reduce((a, c) => a + (1 + ((c.speciesModifiers.performanceConsistency ?? 0) + (c.speciesModifiers.damageControl ?? 0)) / 4), 0) / crew.length;
    return Math.max(0.3, Number((levelVsOptimal * moraleFactor * fatigueFactor * speciesFactor).toFixed(2)));
  }

  runDailySimulation() {
    const { rng, company, ship, day } = this;
    const docked = !ship.travelPlan;
    RaidResponse.expireWarrants(this);
    if (this.campaignPace === 'long') {
      const people = [...company.crew, ...this.fleet.flatMap(({ crew }) => crew), ...(this.officeRoster()?.crew ?? []),...staffOf(this),...this.shoreLeave.map(l=>l.person)];
      for (const person of people) {
        Campaign.enrollCareer(person, day);
        Campaign.reviewRetirement(this, person);
      }
    }
    const mods = this.getModifiers();
    this.ensureLedger(day);
    advanceYardWork(this);
    Uncharted.advanceUncharted(this);
    FrontierFreight.advanceFreight(this);
    Outpost.advanceOutposts(this);
    Contacts.contactDay(this);
    FrontierWork.advanceFrontierWork(this);
    if (docked && (day % 5 === 0 || this.recruitSystem !== ship.location)) this.generateRecruitmentPool();
    if (docked && !this.comeback.ashore) {
      Debt.inspectHull(this, 'flagship', ship);
      this.contractBoard.refreshContracts(day, ship.location, { reputation: this.reputation, world: Reach.contractWorld(this) });
      Debt.shadowOffer(this);
    }
    Reach.runReachDay(this);
    Distress.relayDay(this);
    Trade.marketDay(this);
    Circuits.advanceFreightCircuits(this);
    Demand.demandDay(this);
    Intelligence.intelligenceDay(this);
    Wrecks.settlePrizes(this);
    Hiring.advanceHiringBoard(this);
    advanceLegacy(this);
    Board.daily(this);
    Departures.advanceDepartures(this);
    Employment.labourDay(this);
    Requests.requestsDay(this);
    Development.advanceDevelopment(this);
    Hq.advanceCompanyHq(this);
    ColonySupply.advanceSupplyRoutes(this);
    SupplyChain.runSupplyChainDay(this);
    Factions.factionDay(this);
    Powers.powerDay(this);
    Accords.tick(this);
    Council.tick(this);
    Robotics.roboticsDay(this);
    if (docked) Yard.refreshShipMarket(this);
    if (this.shipOrder && day === this.shipOrder.readyDay) this.say(`The ${this.shipOrder.name} is finished at ${systemById[this.shipOrder.yard].short}. Dock there to take delivery.`);

    // Fame fades: above 50, reputation slips a point every 10 days.
    if (day % 10 === 0 && this.reputation > 50) this.reputation -= 1;

    // Overdraft interest, charged daily on a negative balance.
    if (company.cash < 0 && !this.comeback.ashore) {
      const interest = Math.ceil(-company.cash * (DIFFICULTIES[this.difficulty].overdraftRate ?? 0));
      if (interest > 0) {
        company.cash -= interest;
        this.trackFinance({ fees: interest });
        this.stats.overdraftInterest = (this.stats.overdraftInterest ?? 0) + interest;
      }
    }

    // Payroll, and what happens when it bounces.
    const flagshipWages = this.dailyWages;
    const wages = [
      ...this.shoreLeave.map(({person,pay})=>({person,wage:pay})),
      ...company.crew.map((person) => ({ person, wage: this.crewDailyPay(person) })),
      ...this.fleet.flatMap((entry) => entry.crew.map((person) => ({ person, wage: this.crewDailyPay(person, entry) }))),
      ...(Derelict.isAdrift(this) ? this.derelict.crew.map((person) => ({ person, wage: person.wage })) : [])
    ];
    Wages.payCurrentWages(this, wages);
    Solvency.collectService(this,Fleet.spend,bookFlagshipFinance);
    const supportFee = supportCost(this);
    if (supportFee) {
      company.cash-=supportFee;
      bookFlagshipFinance(this,{fees:supportFee});
    }
    Watches.advanceWatch(this, ship);
    for (const e of this.fleet) Watches.advanceWatch(this, e.ship, e);
    recordOperations(ship, this.day, { costs: flagshipWages, category:'payroll' });
    Mining.recordFlagshipCost(this, 'payroll', flagshipWages);
    this.recordTaskFleetCost(FleetCommand.FLAGSHIP, flagshipWages);
    if (docked && !this.comeback.ashore) {
      const fee = this.getDockFee();
      company.cash -= fee;
      bookFlagshipFinance(this, { fees: fee });
      Mining.recordFlagshipCost(this, 'dock', fee);
      this.recordTaskFleetCost(FleetCommand.FLAGSHIP, fee);
    }

    // Crew: fatigue, morale, healing, and quitting.
    const modeFatigue = ship.getOperationModeModifiers().fatigueMultiplier;
    const healRate = modValue(mods, 'healMult');
    company.crew = company.crew.filter((c) => {
      const personal = personalEffects(c);
      c.updateDaily(rng, {
        fatigueRange: [2, 6],
        fatigueMultiplier: modeFatigue * modValue(mods, 'fatigueMult') * modValue(personal, 'fatigueMult'),
        isOperating: !docked && c.isFit,
        habitat:ship.modules?.includes('mixed-habitat') && habitatPower(ship),
        moralePenaltyMultiplier: ship.fuel > 0 ? 1 : 1.8,
        shipIntegrity: ship.integrity,
        fatigueMoraleMult: modValue(personal, 'fatigueMoraleMult')
      });
      if (c.recoverDay(healRate)) this.log(`${c.name} is back on duty.`);
      Wages.updateWagePressure(this, c);
      const safety = safetyUpdate(c, this.day);
      safetyUpdateLines(c, { ...safety, leaves: docked && safety.leaves }, ship.location, this.day).forEach((line) => this.log(line));
      Departures.moraleDeparture(this, c, docked, modValue(personal, 'quitMult'));
      const departure = docked && !Wing.isAirborne(ship,c.name) ? Departures.portDeparture(this,c,ship) : null;
      if (departure) {
        if (ship.captain === c) ship.assignCaptain(null);
        this.recordCrewDeparture(c, ship, departure);
        if (departure !== 'retired') this.stats.crewQuit += 1;
        if (!safety.leaves) this.log(`${c.name} ${departure === 'retired' ? 'retired' : 'quit'} at ${this.currentSystem.short}.`);
        return false;
      }
      return true;
    });
    if (!ship.captain && this.founder) this.takeFlagshipCommand();
    if (this.flagshipDeputy && !company.crew.some((person) => person.personnelId === this.flagshipDeputy)) this.flagshipDeputy = null;
    ship.crewCount = company.crew.length;
    company.crewEfficiency = this.getCrewEfficiency();
    if (company.crew.some((c) => c.fatigue >= 90)) this.log('Crew fatigue critical.');
    if (company.crew.some((c) => !c.isFounder && c.morale <= 12)) this.log('Desertion warning: someone is close to quitting.');

    // Wear and tear.
    const wearChance = (docked ? 0.06 : 0.18) * modValue(mods, 'wearMult') * ageWearMultiplier(this.ship, this.day) * (1 + 2 * Watches.shortage(ship));
    if (!this.comeback.ashore && !serviceBlocker(ship) && rng.next() < wearChance && ship.overhauledDay !== day) {
      const part = rng.pick(['engines', 'lifeSupport', 'sensors', 'reactor']);
      const wear = ship.applyCompartmentDamage(part, rng.int(1, 3));
      if (wear) this.wearLog[part] = (this.wearLog[part] ?? 0) + wear;
    }
    // One maintenance line a week instead of one per day.
    if (day % 7 === 0 && Object.keys(this.wearLog).length) {
      this.log(`Weekly wear: ${Object.entries(this.wearLog).map(([k, v]) => `${k} -${v}`).join(', ')}.`);
      this.wearLog = {};
    }
    this.processSpeciesFriction();
    CrewCareer.keepCommandWatch(this, this.activeCrew(), ship);
    CrewCareer.trainDay(this, company.crew, ship, (...args) => this.grantXp(...args));
    Officers.officerDay(this, company.crew, ship, (c, xp, focus, teacher) => {
      this.grantXp(c, xp, focus, 'Mentored by ' + teacher.name);
      Growth.practise(this, c, focus, 1, { toLog: false });
    });
    Growth.dailyGrowth(this, company.crew, ship, !docked);
    Work.lawDay(this);
    Derelict.derelictDay(this);
    Growth.checkRaises(this);
    RemoteFleetCombat.openDueContacts(this);
    Fleet.runFleetDay(this);
    AccordDuty.reconcile(this);
    TowCombat.advanceEmergencyTows(this);
    Tugs.advanceTugs(this);
    Salvage.advanceSearches(this);
    SurveyExpeditions.closeLost(this);
    Deep.closeDay(this);
    reviewCompanies(this);
    Specialist.rivalWeek(this);
    Mining.miningDay(this);
    Outpost.supplyRegionalYards(this);
    ServiceRoutes.serviceDay(this);
    this.reconcileCharacters();

    if (!docked) this.processTravelDay(mods);
    else if (!this.comeback.ashore && !this.comeback.job && !this.currentSystem.wild) {
      if (!this.pendingFleetCall && !this.pendingEvent && Reach.rivalOfferDue(this)) startEvent(this, 'rival-folding');
      else if (!this.pendingEvent && !this.pendingFleetCall && this.factionBeat()) { /* the factions want an answer */ }
      else if (!this.pendingEvent && !this.pendingFleetCall && this.storyBeat('docked')) { /* a character's story moved on */ }
      else maybeTriggerEvent(this, 'docked');
    }

    watchAssistance(this);
    sendBriefings(this);
    Dispatch.processMail(this);
    PublicDistress.openPublicDistress(this);
    coordinatePatrolRelief(this);
    PublicDistress.watchPublicDistress(this);
    Post.tick(this);
    Street.tick(this);
    FleetCommand.advanceTaskFleets(this);
    PirateProtection.advanceProtection(this);
    OfficeDesk.advanceOfficeDesk(this);
    SalvageDesk.advanceSalvageDesk(this);
    FleetCommand.resumeReliefItineraries(this);
    PatrolContracts.advancePatrolContracts(this);
    ShipRecovery.recoveryDay(this);
    Wing.advanceWings(this);
    CrewDisasters.crewDisasterDay(this);
    this.processLoan();
    Solvency.checkClaims(this);
    this.checkSolvency();
    if (!this.comeback.ashore) Pursuit.pursuitDay(this);
    Warrants.refreshWarrants(this);
    this.stats.peakCash = Math.max(this.stats.peakCash, company.cash);
    if (company.cash < 0) this.stats.daysInDebt += 1;
    if (day % QUARTER_DAYS === 0 && !this.isOver) this.closeQuarter();
  }

  // Starts the next story beat for a character aboard, if one is due.
  factionBeat() {
    if (this.pendingEvent || this.pendingFleetCall || this.pendingCombat || this.isOver) return false;
    const id = Factions.dueEvent(this);
    if (!id) return false;
    startEvent(this, id);
    return true;
  }

  storyBeat(context) {
    if (this.pendingEvent || this.pendingFleetCall || this.isOver) return false;
    const id = Characters.dueBeat(this, context);
    const scene = !id && dueSurvivorScene(this, context);
    if (!id && !scene) return false;
    startEvent(this, id ?? scene.id, scene?.context);
    return true;
  }

  finishFlagshipDepartures() {
    const headcount = this.company.crew.length;
    for (const person of [...this.company.crew]) {
      if (Wing.isAirborne(this.ship, person.name)) continue;
      const reason = Departures.portDeparture(this,person,this.ship);
      if (!reason) continue;
      this.recordCrewDeparture(person, this.ship, reason);
      this.removeCrewMember(person);
      if (reason !== 'retired') this.stats.crewQuit += 1;
      this.log(person.name + (reason === 'retired' ? ' retired at ' : ' signed off at ') + this.currentSystem.short + '.');
    }
    if (this.company.crew.length < headcount) this.reconcileCharacters();
  }

  // Keep a named character’s record so a later return can pick up their story.
  reconcileCharacters() {
    const aboard = new Set([...this.company.crew, ...this.fleet.flatMap((e) => e.crew), ...(this.officeRoster()?.crew ?? []),...staffOf(this),...this.shoreLeave.map(l=>l.person)]
      .map((c) => c.characterId).filter(Boolean));
    Object.entries(this.characters ?? {}).forEach(([id, st]) => {
      if (st.status === 'aboard' && !aboard.has(id)) {
        st.status = 'left';
        st.leftDay = this.day;
        Characters.storyNote(this, id, 'Left the company.');
      }
    });
  }

  processSpeciesFriction() {
    const { rng, company, ship } = this;
    const present = new Set(company.crew.map((c) => c.species));
    const conflict = (species.mammalian.modifiers.conflictChance ?? 0) + (species.reptilian.modifiers.conflictChance ?? 0);
    if (present.has('mammalian') && present.has('reptilian') && rng.next() < conflict * 0.4) {
      company.crew.forEach((c) => { c.morale = clamp(c.morale - 1); });
      this.log('Friction between mammalian and reptilian crew.');
    }
    if (present.has('amphibian') && ship.integrity < 70 && rng.int(1, 100) <= 15) {
      company.crew.filter((c) => c.species === 'amphibian').forEach((c) => { c.morale = clamp(c.morale - 2); });
      this.log('Amphibian crew uneasy about the damp, damaged hull.');
    }
  }

  processTravelDay(mods) {
    const { rng, company, ship } = this;
    const plan = ship.travelPlan;
    consumeVoyageStores(this, ship, company.crew, (message) => this.log(message));

    Mining.checkRaid(this);
    // Cruise fuel; running dry means an expensive emergency tender.
    const burn = this.getDailyFuelBurn();
    if (ship.fuel >= burn) {
      ship.fuel -= burn;
    } else if (!Uncharted.emergencyFuel(this, burn)) {
      const price = Math.round(this.fuelPriceAt(this.ship.location) * 3);
      const units = 15;
      ship.fuel = Math.max(0, ship.fuel + units - burn);
      company.cash -= units * price;
      bookFlagshipFinance(this, { fuel: units * price });
      Mining.recordFlagshipCost(this, 'fuel', units * price);
      this.recordTaskFleetCost(FleetCommand.FLAGSHIP, units * price);
      this.log(`Ran dry mid-lane. Emergency fuel tender: ${units} units at ${formatTallies(price)} each.`);
      noteJobMoment(ship.activeContract, this.day, 'Ran out of fuel and waited for an emergency tender.', company.crew, true);
    }

    if (this.isOver) return;

    // Events happen between stations, never on the arrival day: their delays
    // and bonuses need a voyage left to act on.
    // Sensors look ahead; then any action point due today.
    if (plan.daysRemaining === 1 && (RaidResponse.approachPatrol(this)||Street.intercept(this))) return;
    Course.scanAhead(this);
    const pointEvent = !this.pendingFleetCall && Course.resolvePointsToday(this);
    // Something on final approach holds the ship a day.
    if (pointEvent && plan.daysRemaining <= 1) return;
    if (!pointEvent && plan.daysRemaining > 1 && !this.pendingEvent && !this.pendingFleetCall && !this.storyBeat('transit')) maybeTriggerEvent(this, 'transit');
    plan.daysRemaining -= 1;
    if (plan.daysRemaining > 0) return;

    const destination = systemById[plan.to];
    if(quartermaster(this))this.derelict.returnPort=ship.location;
    ship.location = plan.to;
    // Approach risk: station security, hull state and mode, offset by the
    // captain's command and the best navigator's piloting.
    const capCommand = ship.captain?.effectiveSkill('command') ?? 50;
    const navSkill = this.getBestCrew('navigation')?.effectiveSkill('navigation') ?? 50;
    const risk = Math.max(3,
      (Math.max(5, 100 - this.securityOf(destination.id)) * 0.6
        + Math.max(0, (70 - ship.integrity) * 0.5)
        + (OPERATION_MODES[plan.mode]?.riskMultiplier ?? ship.getOperationModeModifiers().riskMultiplier) * 15 - 15
        - (capCommand - 50) / 5 - (navSkill - 50) / 5) * modValue(mods, 'incidentMult'));
    if (rng.int(1, 100) <= risk) {
      const damage = ship.applyDamage(rng.int(2, 9) * modValue(mods, 'damageMult'));
      this.log(`Incident on approach to ${destination.short}: hull -${damage}.`);
      if (damage > 0) noteJobMoment(ship.activeContract, this.day, `Damaged the hull on approach to ${destination.short} (${damage} points).`, company.crew, damage >= 7);
    }

    this.log(`${ship.name} ${destination.wild ? 'took up orbit' : 'docked'} at ${destination.short}.`);
    Work.onArrival(this, destination.id);
    Trade.onArrival(this, destination.id);
    if (ship.activeContract && ship.activeContract.destination === destination.id) {
      const chance = this.getSuccessChance(ship.activeContract);
      const roll = rng.int(1, 100);
      this.resolveContract(Apprentice.resultFor(this,ship.activeContract,chance,roll));
    }
    ship.travelPlan = null;
    Wrecks.settlePrizes(this);
    Debt.inspectHull(this, 'flagship', ship);
    Pursuit.recordSighting(this);
    if (!this.taskFleetFor(FleetCommand.FLAGSHIP)?.run) this.finishFlagshipDepartures();
    Uncharted.noteArrival(this, ship.location, plan.from);
    Contacts.notePort(this, ship.location);
    Intelligence.intelligenceDay(this);
    this.contractBoard.refreshContracts(this.day, ship.location, { reputation: this.reputation, world: Reach.contractWorld(this) });
    Reach.rivalWorksBoard(this, REACH_RULES.arrivalSnipe);
    Debt.shadowOffer(this);
    const survivorLanded = Characters.landWaypointSurvivors(this);
    if (survivorLanded || this.recruitSystem !== ship.location) this.generateRecruitmentPool();
    Robotics.notePetition(this);
    Yard.refreshShipMarket(this);
    // A busy ship rarely spends a whole day in port: in-port story beats and
    // faction business can also start the moment you tie up.
    if (!destination.wild && this.pendingFleetCall) this.pendingFleetCall.arrival = ship.location;
    else if (!destination.wild && !this.arrivalIntroduction() && !this.storyBeat('docked')) this.factionBeat();
  }

  arrivalIntroduction() {
    if (this.pendingEvent || this.pendingFleetCall || this.pendingCombat || this.isOver) return false;
    const port = this.currentSystem;
    const contact = INTRODUCTIONS.find(({ id, port: station, region, eligible }) =>
      (station === port.id || region === port.region) && !this.introductions.includes(id) && (!eligible || eligible(this)));
    if (!contact) return false;
    this.introductions.push(contact.id);
    startEvent(this, contact.id);
    return true;
  }

  // Missed installments can open a recovery case. Interest still accrues
  // during the case, and six timely payments forgive a strike on an active plan.
  processLoan() {
    const loan = this.loan;
    if (!loan || loan.balance <= 0 || this.day < loan.nextDueDay) return;
    const { interest, payment } = weeklyLoanBill(loan.balance, loan.apr, loan.weeklyPayment);
    loan.balance += interest;
    loan.interestTotal += interest;
    if (Debt.inDefault(this)) {
      loan.nextDueDay += 7;
      return;
    }
    if (this.company.cash >= payment) {
      this.company.cash -= payment;
      loan.balance -= payment;
      loan.paidTotal += payment;
      loan.paymentsMade += 1;
      loan.onTimeStreak += 1;
      this.trackFinance({ loan: payment });
      this.log(`Loan payment ${formatTallies(payment)} to ${loan.lender}. Balance ${formatTallies(Math.round(loan.balance))}.`);
      if (loan.strikes > 0 && loan.onTimeStreak >= 6) {
        loan.strikes -= 1;
        loan.onTimeStreak = 0;
        this.log(`${loan.lender} cleared a missed payment from your record.`);
      }
    } else {
      const fee = Math.round(payment * 0.05);
      loan.balance += fee;
      loan.strikes += 1;
      loan.missedPayments += 1;
      loan.onTimeStreak = 0;
      this.changeReputation(-5);
      const limit = DIFFICULTIES[this.difficulty].strikeLimit;
      this.say(`MISSED LOAN PAYMENT (${formatTallies(payment)}). Late fee ${formatTallies(fee)}. Strike ${loan.strikes} of ${limit}.`, false);
      if (loan.strikes >= limit) {
        Debt.openDefault(this);
        Debt.shadowOffer(this);
      }
    }
    loan.nextDueDay += 7;
    this.checkLoanPaidOff();
  }

  checkLoanPaidOff() {
    if (this.loan.balance > 0.5) return;
    this.loan.balance = 0;
    Debt.closeDefault(this);
    Pursuit.syncCase(this);
    if (this.loan.paidOffDay) return;
    this.loan.paidOffDay = this.day;
    if (!this.comeback.ashore && this.status === 'playing' && this.scenario !== 'derelict') {
      this.status = 'won';
      const career = computeCareer(this);
      this.stats.payoffCareer = { day: this.day, score: career.score, grade: career.grade, title: career.title };
      this.say(`THE SHIP IS YOURS. The ${this.ship.name} loan is paid in full on day ${this.day}.`);
    }
  }

  // A company that stays past its overdraft limit for a week goes under.
  checkSolvency() {
    if (this.isOver || this.comeback.ashore) return;
    if (Debt.inDefault(this)) return Debt.checkRecoveryCash(this);
    const limit = DIFFICULTIES[this.difficulty].creditLimit;
    if (this.company.cash < -limit) {
      this.overdraftDays += 1;
      if (this.overdraftDays === 1) this.say(`Over the ${formatTallies(limit)} overdraft limit. ${BANKRUPTCY_GRACE_DAYS} days to recover before ${this.loan.balance > 0 ? 'the lender opens a recovery case' : 'the company closes'}.`, false);
      if (this.overdraftDays >= BANKRUPTCY_GRACE_DAYS) {
        if (this.loan.balance > 0) {
          Debt.openDefault(this);
          Debt.shadowOffer(this);
        } else this.endGame('bankrupt', `${this.company.name} spent ${BANKRUPTCY_GRACE_DAYS} days past its overdraft limit and was closed by the bank.`);
      }
    } else {
      this.overdraftDays = 0;
    }
  }

  endGame(reason, message) {
    if (this.isOver) return;
    this.status = 'lost';
    this.endReason = reason;
    this.pendingEvent = null;
    this.pendingFleetCall = null;
    this.say(message, false);
  }

  quarterSnapshot() {
    return {
      day: this.day, cash: this.company.cash, reputation: this.reputation, loanBalance: Math.round(this.loan.balance),
      succeeded: this.stats.missionsSucceeded, partial: this.stats.missionsPartial, failed: this.stats.missionsFailed,
      lifetime: { ...this.stats.lifetime }, crew: this.company.crew.map((c) => c.name)
    };
  }

  closeQuarter() {
    const start = this.stats.quarterStart ?? this.quarterSnapshot();
    const now = this.quarterSnapshot();
    const delta = (k) => (now.lifetime[k] ?? 0) - (start.lifetime[k] ?? 0);
    const expenses = ['wages', 'fuel', 'repair', 'loan', 'fees', 'otherExpense'].reduce((a, k) => a + delta(k), 0);
    this.pendingReport = {
      quarter: Math.round(this.day / QUARTER_DAYS),
      fromDay: start.day, toDay: this.day,
      income: delta('income'), expenses,
      breakdown: Object.fromEntries(['wages', 'fuel', 'repair', 'loan', 'fees', 'otherExpense'].map((k) => [k, delta(k)])),
      missions: { succeeded: now.succeeded - start.succeeded, partial: now.partial - start.partial, failed: now.failed - start.failed },
      reputation: { from: start.reputation, to: now.reputation },
      loan: { from: start.loanBalance, to: now.loanBalance },
      cash: { from: start.cash, to: now.cash },
      joined: now.crew.filter((n) => !start.crew.includes(n)),
      left: start.crew.filter((n) => !now.crew.includes(n)),
      fleet: Fleet.closeFleetQuarter(this)
    };
    this.stats.quarterStart = now;
    this.log(`Quarter ${this.pendingReport.quarter} closed.`);
  }

  // ------------------------------------------------------------ read models

  computeStatus() {
    const { ship } = this;
    if (this.status === 'lost') return 'CLOSED';
    if (this.hasBlockingEvent || this.pendingFleetCall) return 'DECISION';
    if (ship.travelPlan) return ship.activeContract ? 'ON CONTRACT' : 'TRAVELING';
    if (Debt.impoundBlocker(this, 'flagship', ship)) return 'IMPOUNDED';
    if (ship.integrity < 20) return 'GROUNDED';
    if (ship.integrity < 35) return 'DAMAGED';
    if (this.activeCrew().length < (ship.minCrew ?? 1)) return 'LOW CREW';
    if (ship.fuel <= 0) return 'NO FUEL';
    return 'DOCKED';
  }

  getCareer() { return computeCareer(this); }

  buildAlerts() {
    const { company, ship, loan } = this;
    const alerts = [];
    const limit = DIFFICULTIES[this.difficulty].creditLimit;
    const dueIn = loan.nextDueDay - this.day;
    if(this.wageNotice){
      const warning=Solvency.insolvencyView(this).warning;
      if(warning)alerts.push({level:'critical',message:warning});
    }
    if (Debt.inDefault(this) && Debt.recoveryWindow(this).warning)
      alerts.push({ level: 'critical', message: Debt.recoveryWindow(this).warning });
    if (Debt.inDefault(this)) alerts.push({ level: 'critical', message: Debt.impoundBlocker(this, 'flagship', ship) ?? 'Loan in default. Recovery notices and crew debts are in Finances.' });
    else if (this.overdraftDays > 0) alerts.push({ level: 'critical', message: `Over the overdraft limit · ${BANKRUPTCY_GRACE_DAYS - this.overdraftDays} days until ${loan.balance > 0 ? 'the lender opens a recovery case' : 'the company closes'}.` });
    else if (company.cash < 0) alerts.push({ level: 'critical', message: `In debt: ${formatTallies(Math.abs(company.cash))} of ${formatTallies(limit)} overdraft used` });
    if (!Debt.inDefault(this) && loan.balance > 0 && dueIn > 0 && dueIn <= 2) {
      const [due] = this.getCashProjection(dueIn).rows.slice(-1);
      if (due.cash < 0) {
        const quote = this.getLoanDeferral();
        alerts.push({ level: 'critical', message: `Cash is short for the day ${loan.nextDueDay} loan payment.`
          + (!quote.blocker ? ' Finances has a one-week deferral offer.' : '') });
      }
    }
    const unpaid = this.getWageArrears().total;
    if (unpaid) alerts.push({ level: 'critical', message: `Crew owed ${formatTallies(unpaid)}. Review back pay in Finances.` });
    if (!Debt.inDefault(this) && loan.strikes > 0) alerts.push({ level: 'warning', message: `${loan.strikes} missed payment strikes of ${DIFFICULTIES[this.difficulty].strikeLimit} before default.` });
    for (const [port, yard] of Object.entries(this.designOffice.yards)) {
      if (!yard.work && !yard.extra.some(l=>l.work)) continue;
      for (const slip of DesignOffice.lineViews(this,port,yard)) {
        if (!slip.line.work || (!slip.ready && !slip.blocked)) continue;
        alerts.push({ level:'warning', message:systemById[port].short + ' · ' + slip.label + ' · ' +
          slip.line.work.label + ' · ' + (slip.ready ? 'Sell or commission in Shipyard.' : slip.blocked) });
      }
    }
    for (const host of [ship, ...this.fleet.map(e => e.ship)]) {
      const message = Watches.watchAlert(host);
      if (message) alerts.push({ level: 'warning', message });
    }
    if (!ship.travelPlan && !ship.activeContract && !this.isOver) alerts.push({ level: 'warning', message: `Flagship idle · ${formatTallies(supportCost(this) + this.dailyWages + Watches.wages(this.ship) + Derelict.partyWages(this) + this.getDockFee())}/day` });
    if (ship.integrity < 35) alerts.push({ level: 'critical', message: `Hull at ${ship.integrity}% — ${ship.integrity < 20 ? 'cannot launch' : 'repair soon'}` });
    if (company.crew.some((c) => c.fatigue >= 80)) alerts.push({ level: 'warning', message: 'Crew exhausted — give them shore leave' });
    if (company.crew.some((c) => !c.isFounder && c.morale <= 20)) alerts.push({ level: 'warning', message: 'Someone is close to quitting' });
    const injured = company.crew.filter((c) => !c.isFit).length;
    if (injured) alerts.push({ level: 'info', message: `${injured} crew injured and off duty` });
    return alerts.slice(0, 4);
  }

  getMetrics() {
    const { ship, company } = this;
    const dailyWages = this.dailyWages;
    const dockFee = ship.travelPlan ? 0 : this.getDockFee();
    const loanDaily = this.loan.balance > 0 && !Debt.inDefault(this) ? Math.round(this.loan.weeklyPayment / 7) : 0;
    const fleetWages = this.fleetWages;
    const fleetFees = Fleet.fleetDockFees(this);
    const officeCosts = this.officeDailyCosts;
    const partyWages = Derelict.partyWages(this);
    const dailyBurn = supportCost(this) + Watches.fleetPay(this) + dailyWages + partyWages + dockFee + loanDaily + fleetWages + fleetFees + officeCosts;
    const income10 = this.getRecentSum('income');
    const spend10 = ['wages', 'fuel', 'repair', 'loan', 'fees', 'otherExpense'].reduce((s, k) => s + this.getRecentSum(k), 0);

    let progressPercent = 0;
    let headline = `${this.currentSystem.wild ? 'Holding at' : 'Docked at'} ${this.currentSystem.name}`;
    let eta = '';
    if (ship.travelPlan) {
      const plan = ship.travelPlan;
      progressPercent = ((plan.totalDays - plan.daysRemaining) / plan.totalDays) * 100;
      headline = `${ship.activeContract ? ship.activeContract.type : 'Transit'}: ${systemById[plan.from].short} → ${systemById[plan.to].short}`;
      eta = `Arrives in ${plan.daysRemaining} day(s)`;
    }
    return {
      dailyWages, partyWages, dockFee, loanDaily, dailyBurn, fleetWages, fleetFees, officeCosts, income10, spend10, net10: income10 - spend10,
      trade10: this.getRecentSum('tradeSell') - this.getRecentSum('tradeBuy'),
      recentFuelCost: this.getRecentSum('fuel'), recentRepairCost: this.getRecentSum('repair'),
      commandState: this.computeStatus(), progressPercent, headline, eta,
      jumpFuelCost: this.getJumpFuelCost(), dailyFuelBurn: this.getDailyFuelBurn(), fuelCapacity: this.getFuelCapacity(),
      repairQuotes: Object.fromEntries(Object.keys(REPAIR_SCOPES).map(key => [key,this.getRepairQuote(key)])),
      restCost: this.getRestCost(),
      reputationTier: reputationTier(this.reputation),
      loanWeeksLeft: weeksRemaining(this.loan),
      creditLimit: DIFFICULTIES[this.difficulty].creditLimit,
      strikeLimit: DIFFICULTIES[this.difficulty].strikeLimit,
      alerts: this.buildAlerts()
    };
  }

  exportReport() {
    const { company, ship } = this;
    return {
      version: GAME_VERSION,
      seed: this.rng.seed,
      day: this.day,
      difficulty: this.difficulty,
      status: this.status,
      reputation: this.reputation,
      loan: this.loan,
      career: this.getCareer(),
      stats: this.stats,
      serviceBook: ServiceRoutes.serializeServiceBook(this),
      supplyChain: deepCopy(this.supplyChain),
      mining: deepCopy(this.mining),
      demand: deepCopy(this.demand),
      setupChoices: this.setupChoices,
      fleetCommand: deepCopy(this.fleetCommand),
      payScales: { ...this.payScales },
      shipRecovery: this.getShipRecoveryView(),
      currentSystem: ship.location,
      systems,
      lenderPursuit: { ...this.getRecoveryPursuit(), spent: this.recoveryPursuit.spent },
      pirateWarrants: Warrants.warrantReport(this),
      currentContracts: this.contractBoard.contracts,
      company: { name: company.name, cash: company.cash, crew: company.crew.length, crewEfficiency: company.crewEfficiency ?? 0 },
      crew: company.crew.map((c) => ({
        name: c.name, archetype: c.archetype, traits: c.traits, level: c.level, experience: c.experience, rolePreference: c.rolePreference,
        attributes: { ...c.attributes }, morale: c.morale, fatigue: c.fatigue, loyalty: c.loyalty, wage: c.wage, injuredDays: c.injuredDays,
        isCaptain: c.isCaptain, isFounder: c.isFounder, species: c.species
      })),
      ships: company.fleet.map((s) => ({
        name: s.name, location: s.location, fuel: s.fuel, fuelCapacity: s.fuelCapacity, integrity: s.integrity, captain: s.captain?.name ?? null,
        operationMode: s.operationMode, activeContract: s.activeContract, travelPlan: s.travelPlan, modules: s.modules, quirks: s.quirks,
        compartments: s.compartments, historyLog: s.historyLog, totalMissionsCompleted: s.totalMissionsCompleted, totalDamageTaken: s.totalDamageTaken
      })),
      eventLog: company.eventLog.slice(0, 300)
    };
  }
}

// --------------------------------------------------------------- migration

// v2 saves (v1.1.0) predate the loan, reputation and modules. They load as a
// Normal-difficulty career with a fresh loan for the ship.
export function migrateSave(raw) {
  if (raw.saveVersion === SAVE_VERSION) return raw;
  if (raw.saveVersion !== 2) throw new Error(`Unsupported save version: ${raw.saveVersion ?? 'unknown'} (expected ${SAVE_VERSION}).`);
  const data = deepCopy(raw);
  const shipRaw = data.ships?.[0] ?? {};
  const template = starterShips.find((t) => t.name === shipRaw.name) ?? starterShips[1];
  Object.assign(shipRaw, {
    modules: shipRaw.modules ?? [], utilitySlots: shipRaw.utilitySlots ?? template.utilitySlots, shipValue: template.shipValue,
    cargoCapacity: shipRaw.cargoCapacity ?? template.cargoCapacity, contractScale: template.contractScale, dailyFuelConsumption: template.dailyFuel, templateId: template.id, jumps: 0
  });
  (data.company?.crew ?? []).forEach((c, i) => { c.injuredDays = c.injuredDays ?? 0; c.isFounder = i === 0; if (i === 0) c.wage = 0; });
  (data.company?.availableCrew ?? []).forEach((c) => { c.injuredDays = 0; c.isFounder = false; });
  (data.contractBoard?.contracts ?? []).forEach((c) => { c.requires = CONTRACT_TYPES[c.type]?.requires ?? {}; });
  data.difficulty = 'normal';
  data.status = 'playing';
  data.loan = createLoan({ principal: template.shipValue, apr: DIFFICULTIES.normal.apr, startDay: data.day });
  data.reputation = STARTING_REPUTATION;
  data.stats = emptyStats();
  data.setupChoices = { difficulty: 'normal', ...(data.setupChoices ?? {}) };
  data.saveVersion = SAVE_VERSION;
  return data;
}
