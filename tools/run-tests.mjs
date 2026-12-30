import { finishCraftOrders } from './helpers.mjs';
// Usage: node tools/run-tests.mjs   (or: npm test)
// Regression tests for the engine. No dependencies, no browser needed.
import assert from 'node:assert/strict';
import * as Pursuit from '../src/engine/RecoveryPursuit.js';
import * as Firms from '../src/engine/CompanyEconomy.js';
import * as Commissions from '../src/engine/SpecialistWork.js';
import * as CompanyFunds from '../src/engine/BoardFunds.js';
import { freightFirms as operatingFirms } from '../src/engine/CarrierCompetition.js';
import * as Industry from '../src/engine/Industry.js';
import * as Commerce from '../src/engine/FrontierCommerce.js';
import * as Mining from '../src/engine/Mining.js';
import { ORE_FIELDS, ORE_REFINERIES } from '../src/data/mining.js';
import * as Warrants from '../src/engine/PirateWarrants.js';
import { readFileSync } from 'node:fs';
import { crewStrain, reviewOpen, safetyBlocker } from '../src/engine/CrewSafety.js';
import { advanceDepartures } from '../src/engine/CrewDepartures.js';
import { noteJobMoment, rememberJob } from '../src/engine/CrewJobMemory.js';
import { crewNameLocked } from '../src/engine/CrewNames.js';
import { COMPANIES, COMPANY_BY_ID, COMPANY_CARRIERS } from '../src/data/companies.js';
import { COMPANY_OFFICES } from '../src/data/companyOffices.js';
import { OUTER_DEMAND_ROUTES } from '../src/data/outerDemand.js';
import { STATION_DECKS } from '../src/ui/StationDecks.js';
import { CAMPUS_DECKS, OUTER_DECKS } from '../src/ui/OuterDecks.js';
import { COMPANY_HQ_SITES } from '../src/data/companyHq.js';
import { COMPANY_SITE } from '../src/data/companyDevelopment.js';
import { searchMap } from '../src/ui/MapIndex.js';
import { personnelIndex } from '../src/ui/PersonnelIndex.js';
import { OUTER_CREW } from '../src/data/outerCrew.js';
import { beside, deckPath, walkable } from '../src/ui/DeckArt.js';
import { portPanorama, skyChart, chartPosition, districtTile, symbol } from '../src/ui/WorldArt.js';
import { withApplicants, canVisitDeck } from '../src/ui/StationDeck.js';
import { CURRENCY_NAME, CURRENCY_PLURAL, formatTallies, formatSignedTallies } from '../src/currency.js';
import GameSession from '../src/engine/GameSession.js';
import { SAVE_KEY } from '../src/constants.js';
import { BACKUP_KEY, localSaves } from '../src/ui/LocalSaves.js';
import RNG from '../src/engine/RNG.js';
import { openDefault } from '../src/engine/DebtRecovery.js';
import { endDay as finishPosting } from '../src/engine/Comeback.js';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import { getCheckOdds, getEventDefinition, startEvent } from '../src/engine/EventDirector.js';
import { amortizedWeeklyPayment } from '../src/engine/Loan.js';
import { EVENTS } from '../src/data/events.js';
import { generateCompanionCandidates } from '../src/data/companionTemplates.js';
import { DIFFICULTIES, MODULES, TRAIT_EFFECTS, CONTRACT_TYPES, CONTRACT_TYPE_NAMES } from '../src/data/rules.js';
import { SPECIALIST_CAREERS, SPECIALIST_ROTATION_DAYS } from '../src/data/specialistWork.js';
import { regionalJobDirectory } from '../src/engine/SpecialistWork.js';
import { newSpecialistGame } from './helpers.mjs';
import * as Work from '../src/engine/Work.js';
import { FOCUS_OPTIONS, evaluateOffer, fleetView, launchFleetLeg, planFleetLeg, spend } from '../src/engine/Fleet.js';
import { armourFactor, maxStores, pointDefense, stores } from '../src/engine/FlightEquipment.js';
import { consumeVoyageStores } from '../src/engine/VoyageStores.js';
import { OUTPOST_RULES } from '../src/data/frontierOutpost.js';
import { STATION_RULES } from '../src/data/frontierStation.js';
import { forecastSurface } from '../src/engine/FrontierColony.js';
import { COLONY_DISTRICTS, COLONY_RULES } from '../src/data/frontierColony.js';
import { traits as TRAIT_LIST } from '../src/data/traits.js';
import { captainArchetypes } from '../src/data/captainArchetypes.js';
import { systems, systemById, laneDays } from '../src/data/systems.js';
import CrewMember, { MAX_LEVEL, xpToNextLevel } from '../src/engine/CrewMember.js';
import { ageWearMultiplier, shipAge, designStats, designPrice, buildShip, shipBookValue, tradeInValue } from '../src/engine/ShipBuilder.js';
import { SHIP_CLASSES, FRAMES } from '../src/data/shipyard.js';
import { hullTier } from '../src/data/hullTiers.js';
import { OUTER_SHIP_CLASSES, OUTER_SHIP_PARTS, OUTER_YARD_MODULES } from '../src/data/outerShipyards.js';
import { newTestGame, newDerelictGame, newFleetCommandGame, newFormationTrainingGame, newCaptainAuthorityGame, newPersonnelGame, newInstructorGame, newLongRoadGame, newFormationBattleGame, newRemoteCombatGame, newCombatReliefGame, newPublicDistressGame, newPatrolContractGame, newRecoveryGame, newHangarGame, newFlightDeckGame, newContactGame, newDemandGame, newMiningEscortGame, newMiningPatrolGame, newSurveyExpeditionGame, newAshfallGame, newTerritoryGame } from './helpers.mjs';
import { BORDER, EXCHANGE } from '../src/data/contact.js';
import * as Contacts from '../src/engine/Contacts.js';
import * as Demand from '../src/engine/Demand.js';
import { companyCanPost } from '../src/engine/CompanyMarket.js';
import { CARRIER_BIDS, CARRIER_KEYS, CARRIER_RULES, CARRIER_TIERS, DEMAND_CONNECTIONS, DEMAND_ROUTES, DEMAND_RULES, PIVOT_SUPPLY } from '../src/data/demand.js';
import { maximumPlayerFee } from '../src/engine/DemandAccounts.js';
import { investInBranches, review as reviewCarrier } from '../src/engine/CarrierCompetition.js';
import { STARTING_PORTS } from '../src/data/startingPorts.js';
import { newCarrierCommandGame, newCarrierGame, newHornPatrolGame, newPirateWatchGame, newRouteLossGame, TIN_HORN_LANES } from './helpers.mjs';
import { coordinatePatrolRelief } from '../src/engine/CombatRelief.js';
import { collectProtection, protectionProblems } from '../src/engine/PirateProtection.js';
import { advanceHiringBoard } from '../src/engine/CrewHiringBoard.js';
import { DECK_RULES, SMALL_CRAFT } from '../src/data/smallCraft.js';
import { ANDROID_PETITION, ROBOT_MODELS } from '../src/data/robotics.js';
import * as Robotics from '../src/engine/Robotics.js';
import * as Derelict from '../src/engine/Derelict.js';
import * as Course from '../src/engine/Course.js';
import { recordSurveyJob } from '../src/engine/SurveyCharts.js';
import { LONG_ROAD } from '../src/data/longRoad.js';
import * as Combat from '../src/engine/Combat.js';
import { noteDisabledHull } from '../src/engine/SalvageRegistry.js';
import { towCapacity } from '../src/engine/TugOperations.js';
import { destroyTowShip, crewDisasterDay } from '../src/engine/CrewDisasters.js';
import { fightTow } from '../src/engine/TowCombat.js';
import { wingScreen } from '../src/engine/CarrierWing.js';
import * as Trade from '../src/engine/Trade.js';
import * as Yard from '../src/engine/Shipyard.js';
import { fleetAcquisition, yardComparison } from '../src/engine/YardComparison.js';
import { assignmentCrew } from '../src/engine/AssignmentCrew.js';
import { headquartersView } from '../src/engine/Headquarters.js';
import { OPERATING_DAYS, operatingView, operationsProblems } from '../src/engine/OperatingAccounts.js';
import { GOOD_IDS, STATION_TRADE, TRADE_RULES } from '../src/data/trade.js';
import { ASHFALL } from '../src/data/ashfall.js';
import { UNCHARTED } from '../src/data/uncharted.js';
import { CONTACT_REGIONS, FRONTIER, FRONTIER_STATIONS, FRONTIER_PLACES, OUTER_REGIONS } from '../src/data/frontierChart.js';
import * as Factions from '../src/engine/Factions.js';
import { FACTIONS, FACTION_IDS, STATION_FACTION, FACTION_RULES, CRISES, CRISIS_IDS } from '../src/data/factions.js';
import { TACTICS, ENEMIES } from '../src/data/combat.js';
import { LANE_PLACES, PLACES, PLACE_KINDS, ENCOUNTERS, APPROACHES } from '../src/data/sectors.js';
import { DERELICT_RULES, DERELICT_SYSTEMS, LOG_FRAGMENTS } from '../src/data/derelict.js';
import { runInvariantChecks } from '../src/testing/InvariantChecker.js';
import { FLEET_RULES } from '../src/data/shipyard.js';
import { validateSave } from '../src/engine/SaveValidator.js';
import { requestPortFuel } from '../src/engine/FleetRelief.js';
import { startFleetCall, captainRecord } from '../src/engine/FleetCalls.js';
import { maybeStealShip } from '../src/engine/ShipRecovery.js';
import { payCurrentWages, updateWagePressure } from '../src/engine/WageArrears.js';
import { FLEET_CALLS, temperamentOf } from '../src/data/fleetCalls.js';
import * as Reach from '../src/engine/Reach.js';
import { REACH_RULES, RIVAL } from '../src/data/reach.js';
import { computeCareer } from '../src/engine/Career.js';
import * as Regions from '../src/engine/Regions.js';
import { REGIONS, GATE_RULES } from '../src/data/regions.js';
import { systemsIn } from '../src/data/systems.js';
import * as Officers from '../src/engine/Officers.js';
import * as Characters from '../src/engine/Characters.js';
import { CHARACTER_BY_ID, CHARACTER_EVENTS, PERKS } from '../src/data/characters.js';
import { describeModifierSources } from '../src/engine/Modifiers.js';
import * as Growth from '../src/engine/Growth.js';
import { hireImpact } from '../src/engine/HireImpact.js';
import * as CrewCareer from '../src/engine/CrewCareer.js';
import { TRAINING_PORTS } from '../src/data/crewCareer.js';
import { CREDENTIALS, FIELD_ASSESSMENT } from '../src/data/crewCredentials.js';
import { credentialOdds, startFieldAssessment } from '../src/engine/CrewCredentials.js';
import { OUTER_WORK, BRIEF_CYCLE_DAYS } from '../src/data/outerWork.js';
import { SURVEY_CORRIDORS, isSurveyCharted } from '../src/data/surveyRoutes.js';
import { advanceFrontierWork } from '../src/engine/FrontierWork.js';
import { BID_TERMS, SERVICE_ROUTE, isCorridorTrial } from '../src/data/serviceRoutes.js';
import { serviceAccounts, recordPositioningReceipt } from '../src/engine/ServiceRoutes.js';
import { CINDER_CHAIN } from '../src/data/supplyChain.js';
import { MARROW_INQUIRY, intelligenceDay } from '../src/engine/Intelligence.js';
import { avatar, shipProfile } from '../src/ui/art.js';
import { profilesPanel } from '../src/ui/IntelligenceUI.js';
import { runSupplyChainDay } from '../src/engine/SupplyChain.js';
import UIController, { esc as profileEscape } from '../src/ui/UIController.js';
import { renderAssets } from '../src/ui/AssetsPanel.js';
import { assetDirectory, vesselProfile } from '../src/engine/AssetProfiles.js';
import { careerDate, DAYS_PER_YEAR, ORBITAL_YEAR, SETTLEMENT_YEAR, STATION_WATCH_DAYS } from '../src/engine/Campaign.js';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const strip = (save) => ({ ...save, savedAt: null });
const firstAcceptable = (g) => g.contractBoard.contracts.find((c) => !g.getContractBlocker(c));
const roundTrip = (g) => GameSession.fromSave(JSON.parse(JSON.stringify(g.toSave())));

test('SW1 each specialist career starts with tailored, repeatable work and retains regular boards', () => {
  for (const [specialty, career] of Object.entries(SPECIALIST_CAREERS)) {
    const game = newSpecialistGame({ specialty });
    const jobs = game.getCommissionOffers().filter((job) => job.commission.kind === specialty);
    assert.equal(game.ship.location, career.port);
    assert.deepEqual(jobs.map(({ type }) => type), career.jobs.map(({ type }) => type));
    assert.equal(game.getClassicOpening().recommendation?.contract.commission.kind, specialty);
    assert.ok(jobs.some((job) => !game.getContractBlocker(job)));
    assert.ok(game.contractBoard.contracts.length > 0);
    assert.deepEqual(roundTrip(game).getCommissionOffers().map(({ id }) => id), game.getCommissionOffers().map(({ id }) => id));
  }
});

test('SW2 a regional purse reserves the entire fee and settles a failed job across reload', () => {
  const start = newSpecialistGame({ specialty: 'hunter' });
  const job = start.getCommissionOffers().find((offer) => offer.commission.kind === 'hunter' && !start.getContractBlocker(offer));
  assert.ok(start.acceptContract(job.id).ok);
  const game = roundTrip(start);
  const fund = game.specialistWork.accounts[job.commission.region + '/hunter'];
  assert.equal(fund.balance, job.fund - job.commission.reserved);
  assert.equal(game.specialistWork.reservation.id, job.id);
  const integrity = game.ship.integrity;
  const advance = game.ship.activeContract.advance;
  game.resolveContract('FAILURE');
  assert.equal(game.specialistWork.reservation, null);
  assert.equal(game.specialistWork.accounts[job.commission.region + '/hunter'].balance, job.fund - advance);
  assert.equal(game.specialistWork.accounts[job.commission.region + '/hunter'].failed, 1);
  assert.ok(game.ship.integrity < integrity);
});

test('SW3 cancelling a commission refunds its deposit and releases the sponsor funds', () => {
  const game = newSpecialistGame({ specialty: 'salvager' });
  const job = game.getCommissionOffers().find((offer) => offer.commission.kind === 'salvager' && !game.getContractBlocker(offer));
  assert.ok(game.acceptContract(job.id).ok);
  const before = game.company.cash;
  const advance = game.ship.activeContract.advance;
  assert.ok(game.abandonContract().ok);
  assert.equal(game.company.cash, before - advance);
  assert.equal(game.specialistWork.accounts[job.commission.region + '/salvager'].balance, job.fund);
  assert.equal(game.specialistWork.claimed[job.commission.key], 0);
  assert.equal(job.expiryDay, SPECIALIST_ROTATION_DAYS);
});

test('SW4 all inhabited sectors publish all job types at real local ports', () => {
  const settled = Object.keys(REGIONS).filter((region) => systemsIn(region).some((port) => !port.wild));
  assert.ok(settled.length >= 23);
  for (const region of Object.keys(REGIONS)) {
    const directory = regionalJobDirectory(region);
    if (!settled.includes(region)) assert.deepEqual(directory, []);
    else assert.deepEqual(directory.map(({ type }) => type), CONTRACT_TYPE_NAMES);
    for (const row of directory) {
      if (!row.port) continue;
      assert.equal(systemById[row.port].region, region);
      assert.ok(!systemById[row.port].wild);
      assert.equal(row.shadow, Boolean(CONTRACT_TYPES[row.type].illegal));
    }
  }
});

// Advances n days, answering any event with its first available option and
// any fleet radio call with the captain's recommendation.
function play(g, days) {
  const target = g.day + days;
  let guard = 0;
  while (g.day < target && g.status !== 'lost' && guard++ < days * 5) {
    if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason));
    else if (g.pendingCombat) g.combatRound('run');
    else if (g.pendingFleetCall) g.chooseFleetCallOption(g.pendingFleetCall.recommended);
    else if (g.status === 'won') g.continueFreePlay();
    else g.advanceDay();
  }
}

// ------------------------------------------------------------ save / load
test('OP1 Classic opening recommends a legal, launchable job and keeps the first launch across saves', () => {
  const g = newTestGame();
  const { recommendation, payment, paymentDay, cashAfterPayment } = g.getClassicOpening();
  assert.ok(recommendation);
  assert.equal(g.getContractBlocker(recommendation.contract), null);
  assert.equal(recommendation.quote.illegal, false);
  assert.ok(recommendation.net > 0);
  assert.equal(paymentDay, g.loan.nextDueDay);
  assert.equal(cashAfterPayment, g.company.cash - (g.dailyWages + g.getDockFee()) * (paymentDay - g.day) - payment);
  assert.ok(g.acceptContract(recommendation.contract.id).ok);
  assert.equal(g.getClassicOpening(), null);
  assert.equal(roundTrip(g).stats.firstContractDay, g.day);
  assert.equal(newDerelictGame().getClassicOpening(), null);
});

test('save → load → save round-trips exactly', () => {
  const g = newTestGame();
  g.hireCrew(0);
  play(g, 12);
  assert.deepEqual(strip(roundTrip(g).toSave()), strip(g.toSave()));
});

test('a loaded game continues identically to the original (RNG state saved)', () => {
  const g = newTestGame({ seed: 77 });
  play(g, 5);
  const copy = roundTrip(g);
  for (const s of [g, copy]) {
    const c = firstAcceptable(s);
    if (c) s.acceptContract(c.id);
    play(s, 40);
  }
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
});

test('a pending event survives a save/load and can still be answered', () => {
  const g = newTestGame();
  startEvent(g, 'coolant-leak');
  const loaded = roundTrip(g);
  assert.equal(loaded.pendingEvent.id, 'coolant-leak');
  assert.equal(loaded.advanceDay(), g.day, 'calendar must stay paused');
  assert.equal(loaded.chooseEventOption(0).ok, true);
  assert.equal(loaded.pendingEvent, null);
});

test('captain link survives a save/load', () => {
  const g = newTestGame();
  g.assignCaptain(1);
  const loaded = roundTrip(g);
  assert.equal(loaded.ship.captain, loaded.company.crew[1]);
  assert.equal(loaded.ship.captain.isCaptain, true);
});

test('mid-voyage save keeps the voyage and contract', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  assert.ok(c, 'expected an acceptable contract on day 1');
  g.acceptContract(c.id);
  g.advanceDay();
  const loaded = roundTrip(g);
  assert.deepEqual(loaded.ship.travelPlan, g.ship.travelPlan);
  assert.equal(loaded.ship.activeContract.id, c.id);
});

test('LS1 autosave restores a fully valid previous career and preserves it when replacing a broken primary', () => {
  const data = new Map();
  const store = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key) };
  let saves = localSaves(() => store, GameSession.fromSave);
  const game = newTestGame();
  const originalCash = game.company.cash;
  saves.write(game.toSave());
  game.company.cash += 250;
  saves.write(game.toSave());
  const old = data.get(BACKUP_KEY);
  // This parses successfully but cannot be restored as a session.
  data.set(SAVE_KEY, JSON.stringify({ saveVersion: 3, day: 8 }));
  saves = localSaves(() => store, GameSession.fromSave);
  const fallback = saves.read();
  assert.ok(fallback.recovered);
  assert.equal(fallback.session.company.cash, originalCash);
  saves.write(fallback.session.toSave());
  assert.equal(data.get(BACKUP_KEY), old);
  assert.equal(saves.read().recovered, false);
  saves.clear();
  assert.equal(data.size, 0);
});

test('LS3 an offline tab restores escrow only when all persistent slots are missing and forgets it on reset',()=>{
  const data=new Map(),tab=new Map();
  const storage=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
  const open=()=>localSaves(()=>storage(data),GameSession.fromSave,{key:'offline',storage:()=>storage(tab)});
  const g=concessionWorld();
  assert.ok(offerTown(g).ok);
  open().write(g.toSave());
  data.clear();
  const restored=open().read();
  assert.ok(restored.tabRestored);
  assert.deepEqual(restored.session.powers.offer,g.powers.offer);
  const other=newTestGame();
  data.set(SAVE_KEY,JSON.stringify(other.toSave()));
  assert.equal(open().read().session.powers.offer,null);
  open().clear();
  assert.equal(open().read().save,undefined);
  assert.equal(tab.size,0);
});

test('LS4 an older offline autosave can recover newer dispatch orders only from its own writer',()=>{
  const data=new Map(),tab=new Map();
  const storage=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
  const open=()=>localSaves(()=>storage(data),GameSession.fromSave,{key:'offline',storage:()=>storage(tab)});
  const s=sharedYard('shared');
  const early={...s.toSave(),tabId:'bridge-a',savedAt:'2026-12-29T10:00:01Z'};
  play(s,1);
  const late={...s.toSave(),tabId:'bridge-a',savedAt:'2026-12-29T10:00:02Z'};
  data.set(SAVE_KEY,JSON.stringify(early));
  tab.set('offline',JSON.stringify(late));
  const r=open().read();
  assert.ok(r.tabRestored && r.session.fleet[0].mill.intent);
  assert.equal(r.session.day,2);
  tab.set('offline',JSON.stringify({...late,tabId:'bridge-b'}));
  assert.equal(open().read().session.day,1);
  tab.set('offline','bad json');
  assert.equal(open().read().session.day,1);
  tab.set('offline',JSON.stringify(early));
  data.set(SAVE_KEY,JSON.stringify(late));
  assert.equal(open().read().session.day,2);
});

test('LS2 unavailable and full browser storage report a failed write and retain a readable career', () => {
  const unavailable = localSaves(() => null, GameSession.fromSave);
  const game = newTestGame();
  assert.deepEqual(unavailable.read(), { unavailable: true });
  assert.throws(() => unavailable.write(game.toSave()), /unavailable/i);
  const data = new Map();
  let full = false;
  const store = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => {
    if (full) throw new DOMException('Full', 'QuotaExceededError');
    data.set(key, value);
  }, removeItem: (key) => data.delete(key) };
  const saves = localSaves(() => store, GameSession.fromSave);
  saves.write(game.toSave());
  const before = data.get(SAVE_KEY);
  full = true;
  game.company.cash++;
  assert.throws(() => saves.write(game.toSave()), { name: 'QuotaExceededError' });
  assert.equal(data.get(SAVE_KEY), before);
  assert.doesNotThrow(() => GameSession.fromSave(game.toSave()));
});

test('bad saves are rejected with a clear error', () => {
  assert.throws(() => GameSession.fromSave(null), /empty/);
  assert.throws(() => GameSession.fromSave({ saveVersion: 1 }), /Unsupported save version/);
  assert.throws(() => GameSession.fromSave({ saveVersion: 3, day: 1 }), /missing required field/);
});

test('a v1.1 save migrates: same day, cash and voyage, plus a loan and reputation', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/save-v1.1.json', import.meta.url), 'utf8'));
  const g = GameSession.fromSave(old);
  assert.equal(g.day, old.day);
  assert.equal(g.company.cash, old.company.cash);
  // v3.2 adds empty action-point fields to an old voyage; the voyage itself is unchanged.
  const { points, activePoint, ...voyage } = g.ship.travelPlan;
  assert.deepEqual(voyage, old.ships[0].travelPlan);
  assert.deepEqual(points, []);
  assert.ok(g.loan.balance > 0);
  assert.equal(g.difficulty, 'normal');
  assert.equal(g.company.crew.filter((c) => c.isFounder).length, 1);
  play(g, 30);
  assert.equal(strip(roundTrip(g).toSave()).saveVersion, 3);
});

// ------------------------------------------------------------------ seeds
test('different seeds produce different new games', () => {
  const names = (seed) => generateCompanionCandidates(new RNG(seed), 5).map((c) => `${c.name}/${c.species}`).join();
  const distinct = new Set([1, 2, 3, 4, 5].map(names));
  assert.ok(distinct.size >= 4, `only ${distinct.size} distinct candidate sets from 5 seeds`);
});

test('same seed produces the same game', () => {
  assert.deepEqual(strip(newTestGame({ seed: 9 }).toSave()), strip(newTestGame({ seed: 9 }).toSave()));
});

// ------------------------------------------------------------ difficulty
test('difficulty sets starting cash, loan size and interest', () => {
  const easy = newTestGame({ difficulty: 'easy' });
  const hard = newTestGame({ difficulty: 'hard' });
  assert.equal(easy.company.cash, DIFFICULTIES.easy.startCash);
  assert.equal(hard.company.cash, DIFFICULTIES.hard.startCash);
  assert.ok(hard.loan.principal > easy.loan.principal);
  assert.ok(hard.loan.weeklyPayment > easy.loan.weeklyPayment);
});

// ------------------------------------------------------------------ loan
test('amortized payments pay a loan off in exactly its term', () => {
  const principal = 100000;
  const apr = 0.08;
  const pay = amortizedWeeklyPayment(principal, apr, 104);
  let balance = principal;
  let weeks = 0;
  while (balance > 0 && weeks < 200) { balance = balance * (1 + apr / 52) - pay; weeks += 1; }
  assert.equal(weeks, 104);
});

test('weekly loan payments come out of cash on the due day', () => {
  const g = newTestGame();
  g.company.crew.forEach((c) => { c.wage = 0; });
  const due = g.loan.nextDueDay;
  const balance = g.loan.balance;
  while (g.day < due) { g.advanceDay(); if (g.pendingEvent) g.chooseEventOption(0); }
  assert.equal(g.loan.paymentsMade, 1);
  assert.ok(g.loan.balance < balance);
  assert.equal(g.loan.nextDueDay, due + 7);
});

test('missed payments add strikes and open a recovery case at the limit', () => {
  const g = newTestGame();
  const limit = DIFFICULTIES.normal.strikeLimit;
  for (let i = 0; i < limit; i += 1) {
    g.company.cash = 0;
    g.day = g.loan.nextDueDay - 1;
    g.pendingEvent = null;
    g.advanceDay();
  }
  assert.equal(g.loan.strikes, limit);
  assert.equal(g.status, 'playing');
  assert.equal(g.endReason, null);
  assert.equal(g.getDebtRecovery().opened, g.day);
  assert.equal(g.getDebtRecovery().enforceOn, g.day + 2);
  assert.equal(g.getDebtRecovery().holds.length, 0);
});

test('paying the loan off wins the game, and free play continues', () => {
  const g = newTestGame();
  g.company.cash = g.loan.balance + 50000;
  assert.equal(g.payLoanExtra(g.loan.balance).ok, true);
  assert.equal(g.status, 'won');
  assert.equal(g.loan.paidOffDay, g.day);
  const career = g.getCareer();
  assert.ok(career.lines.some((l) => /paid off/.test(l.label)));
  g.continueFreePlay();
  assert.equal(g.status, 'freeplay');
  const day = g.day;
  play(g, 3);
  assert.ok(g.day > day);
});

test('a week past the overdraft limit closes a company without a secured loan', () => {
  const g = newTestGame();
  g.loan.balance = 0;
  g.company.cash = -DIFFICULTIES.normal.creditLimit - 50000;
  play(g, 10);
  assert.equal(g.status, 'lost');
  assert.equal(g.endReason, 'bankrupt');
});

// ---------------------------------------------------------------- events
test('every event can be started and every enabled option resolved', () => {
  for (const event of EVENTS) {
    for (let i = 0; i < event.options.length; i += 1) {
      const g = newTestGame({ seed: 50 + i });
      if (event.context === 'transit') { g.acceptContract(firstAcceptable(g).id); }
      g.company.cash = 20000;
      startEvent(g, event.id);
      const view = g.pendingEvent.options[i];
      assert.ok(view.label, `${event.id} option ${i} has no label`);
      if (view.disabledReason) continue;
      const r = g.chooseEventOption(i);
      assert.equal(r.ok, true, `${event.id} option ${i}: ${r.message}`);
      assert.ok(typeof r.message === 'string' && r.message.length > 0, `${event.id} option ${i}: empty result text`);
      assert.equal(g.pendingEvent, null);
      assert.equal(g.ship.compartments.hull, g.ship.integrity);
      assert.ok(Number.isFinite(g.company.cash));
    }
  }
});

test('a pending event blocks actions until it is answered', () => {
  const g = newTestGame();
  startEvent(g, 'coolant-leak');
  assert.equal(g.refuel().ok, false);
  assert.equal(g.acceptContract(g.contractBoard.contracts[0].id).ok, false);
  g.chooseEventOption(0);
  assert.equal(g.pendingEvent, null);
});

test('events fire during a long voyage', () => {
  let fired = 0;
  for (let seed = 1; seed <= 6; seed += 1) {
    const g = newTestGame({ seed });
    g.loan.nextDueDay = 9999;
    for (let d = 0; d < 60; d += 1) {
      if (!g.ship.travelPlan) g.travel(g.currentSystem.connectedSystems[0]);
      g.ship.fuel = 90;
      g.advanceDay();
      if (g.pendingEvent) { fired += 1; g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason)); }
    }
  }
  assert.ok(fired >= 6, `only ${fired} events in 360 days`);
});

// ---------------------------------------------------------------- damage
test('contract failure damages the hull once, and integrity mirrors the hull', () => {
  const g = newTestGame();
  g.ship.activeContract = { id: 'T', type: 'Freight', destination: g.ship.location, payout: 1000, durationDays: 1, risk: 50, advance: 200 };
  const before = g.ship.integrity;
  g.resolveContract('FAILURE');
  const logged = Number(g.company.eventLog[0].match(/integrity -(\d+)/)[1]);
  assert.equal(before - g.ship.integrity, logged);
  assert.equal(g.ship.compartments.hull, g.ship.integrity);
});

test('new ships start with integrity equal to the hull compartment', () => {
  for (const shipId of ['old-freighter', 'old-corvette', 'old-cutter']) {
    const g = newTestGame({ shipId });
    assert.equal(g.ship.integrity, g.ship.compartments.hull, shipId);
  }
});

// ---------------------------------------------------------------- repairs
test('repairs never spend more cash than the company has', () => {
  for (const eng of [30, 70, 100]) {
    const g = newTestGame();
    g.company.crew.forEach((c) => { c.attributes.engineering = eng; });
    Object.keys(g.ship.compartments).forEach((k) => { g.ship.compartments[k] = 10; });
    g.ship.integrity = 10;
    g.company.cash = 5000;
    g.repairShip('ALL');
    assert.ok(g.company.cash >= 0, `cash went to ${g.company.cash} with engineering ${eng}`);
  }
});

test('repair scopes only touch their compartments, and a budget is respected', () => {
  let g = newTestGame();
  Object.keys(g.ship.compartments).forEach((k) => { g.ship.compartments[k] = 50; });
  g.ship.integrity = 50;
  assert.ok(g.repairShip('HULL').ok);
  assert.equal(g.ship.compartments.hull, 50);
  g = roundTrip(g);
  play(g, g.ship.yardWork.readyDay - g.day);
  assert.ok(g.ship.compartments.hull >= 99);
  assert.equal(g.ship.compartments.sensors, 50);
  const cash = g.company.cash;
  g.repairShip('ALL', 1000);
  assert.ok(cash - g.company.cash <= 1000);
});

// -------------------------------------------------------------- contracts
test('accepting a contract pays a deposit and launches a voyage', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  const cash = g.company.cash;
  g.acceptContract(c.id);
  assert.ok(g.ship.activeContract.advance > 0);
  assert.equal(g.company.cash, cash + g.ship.activeContract.advance);
  assert.equal(g.ship.travelPlan.totalDays, g.getVoyageDays(c.durationDays));
  assert.equal(g.ship.travelPlan.to, c.destination);
  play(g, g.ship.travelPlan.totalDays + 6);
  assert.equal(g.ship.activeContract, null);
  assert.equal(g.ship.location, c.destination);
  assert.match(g.ship.historyLog[0], /resolved as/);
});

test('success pays the posted rate minus the deposit already received', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  g.acceptContract(c.id);
  const contract = g.ship.activeContract;
  const expected = Math.round(g.getContractPayout(contract) * g.ship.getOperationModeModifiers().payoutMultiplier) - contract.advance;
  const cash = g.company.cash;
  g.resolveContract('SUCCESS');
  if (!/haul/.test(g.company.eventLog[0])) assert.equal(g.company.cash - cash, expected);
});

test('HIGH mode shortens voyages and LOW mode lengthens them', () => {
  const g = newTestGame();
  const c = g.contractBoard.contracts.filter((x) => !g.getContractBlocker(x)).sort((a, b) => b.durationDays - a.durationDays)[0];
  const normal = g.getVoyageDays(c.durationDays);
  g.setShipMode('HIGH');
  const high = g.getVoyageDays(c.durationDays);
  g.setShipMode('LOW');
  const low = g.getVoyageDays(c.durationDays);
  assert.ok(high <= normal && normal <= low, `${high} / ${normal} / ${low}`);
  assert.ok(g.getDailyFuelBurn() <= g.ship.dailyFuelConsumption);
});

test('ships burn fuel every day in transit', () => {
  const g = newTestGame();
  g.travel(g.currentSystem.connectedSystems[0]);
  const fuel = g.ship.fuel;
  g.advanceDay();
  if (!g.pendingEvent) assert.equal(fuel - g.ship.fuel, g.getDailyFuelBurn());
});

test('contracts check ship systems (Escort needs a working weapons bay)', () => {
  const g = newTestGame();
  const escort = { id: 'E', type: 'Escort', origin: g.ship.location, destination: g.currentSystem.connectedSystems[0], payout: 5000, durationDays: 3, risk: 40, requiredCrewMinimum: 2, requires: { weaponsBay: 50 } };
  g.ship.compartments.weaponsBay = 30;
  assert.match(g.getContractBlocker(escort), /weapons bay/);
  g.ship.compartments.weaponsBay = 80;
  assert.equal(g.getContractBlocker(escort), null);
});

test('the deciding skill changes the odds (navigation decides surveys)', () => {
  const g = newTestGame();
  const survey = { id: 'S', type: 'Survey', origin: g.ship.location, destination: g.currentSystem.connectedSystems[0], payout: 5000, durationDays: 3, risk: 40, requiredCrewMinimum: 2, requires: {} };
  g.company.crew.forEach((c) => { c.attributes.navigation = 30; });
  const low = g.getSuccessChance(survey);
  g.company.crew.forEach((c) => { c.attributes.navigation = 90; });
  assert.ok(g.getSuccessChance(survey) > low + 15);
});

test('cannot travel or start a second contract mid-voyage', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  g.acceptContract(c.id);
  const plan = { ...g.ship.travelPlan };
  assert.equal(g.travel(g.currentSystem.connectedSystems[0]).ok, false);
  assert.deepEqual(g.ship.travelPlan, plan);
});

test('the contract board only lists jobs at the current system', () => {
  const g = newTestGame();
  g.travel(g.currentSystem.connectedSystems[0]);
  play(g, 5);
  assert.ok(g.contractBoard.contracts.length > 0);
  g.contractBoard.contracts.forEach((c) => assert.equal(c.origin, g.ship.location));
});

// ---------------------------------------------------------------- modules
test('modules install only at a yard, use a slot, and change the numbers', () => {
  const g = newTestGame();
  g.company.cash = 100000;
  assert.ok(g.currentSystem.yard, 'New Canaan should have a yard');
  const fuelCap = g.getFuelCapacity();
  assert.equal(g.buyModule('extended-tanks').ok, true);
  assert.equal(g.getFuelCapacity(), fuelCap + MODULES['extended-tanks'].effects.fuelCap);
  assert.equal(g.buyModule('extended-tanks').ok, false, 'no duplicates');
  const contract = firstAcceptable(g);
  const before = g.getContractPayout({ ...contract, type: 'Freight' });
  g.buyModule('cargo-pods');
  assert.ok(g.getContractPayout({ ...contract, type: 'Freight' }) > before, 'cargo pods raise freight pay');
  while ((g.ship.modules.length) < g.ship.utilitySlots) g.buyModule(Object.keys(MODULES).find((id) => !g.hasModule(id)));
  assert.match(g.getModuleBlocker(Object.keys(MODULES).find((id) => !g.hasModule(id))), /slots/);
  g.ship.location = 'hollow-drift';
  g.ship.modules = [];
  assert.match(g.getModuleBlocker('armor-plating'), /shipyard/);
});

test('ship quirks and command style feed the modifiers', () => {
  const freighter = newTestGame({ shipId: 'old-freighter' });
  assert.ok(freighter.mod('wearMult') > 1, 'Maintenance hungry');
  const cutter = newTestGame({ shipId: 'old-cutter', commandStyle: 'Defensive' });
  assert.ok(cutter.mod('damageMult') > 1 * 0.85 * 0.99, 'Fragile frame vs Defensive');
  assert.ok(cutter.mod('success_Survey') >= 6);
});

// -------------------------------------------------------------------- crew
test('injured crew are off duty and heal over time', () => {
  const g = newTestGame();
  g.loan.nextDueDay = 9999;
  const c = g.company.crew[1];
  g.injureCrew(c, 3);
  assert.equal(c.isFit, false);
  assert.ok(!g.activeCrew().includes(c));
  play(g, 4);
  assert.equal(c.isFit, true);
});

test('the founder never quits, cannot be fired, and retakes command', () => {
  const g = newTestGame();
  const founder = g.founder;
  founder.morale = 0;
  assert.equal(founder.shouldQuit(g.rng), false);
  assert.equal(g.dismissCrew(g.company.crew.indexOf(founder)).ok, false);
  g.assignCaptain(1);
  const cash = g.company.cash;
  const wage = g.company.crew[1].wage;
  g.dismissCrew(1);
  assert.equal(g.company.cash, cash - wage * 3, 'three days severance');
  assert.equal(g.ship.captain, founder);
});

test('hiring is blocked when every bunk is taken', () => {
  const g = newTestGame({ shipId: 'old-cutter' });
  g.company.cash = 100000;
  while (g.company.crew.length < g.ship.maxCrew) g.company.crew.push(g.crewGenerator.generateCandidate());
  assert.equal(g.hireCrew(0).ok, false);
});

// ---------------------------------------------------------------- quarters
test('a quarterly report is produced every 90 days', () => {
  const g = newTestGame();
  g.company.cash = 900000;
  play(g, 91);
  assert.ok(g.pendingReport, 'expected a report');
  assert.equal(g.pendingReport.quarter, 1);
  assert.ok(g.pendingReport.expenses > 0);
  g.dismissReport();
  assert.equal(g.pendingReport, null);
});

// -------------------------------------------------------------------- bot
test('the bot plays a sandbox and never changes the real game', () => {
  const g = newTestGame();
  const before = strip(g.toSave());
  new AutoplayBot({ snapshot: g.toSave(), seed: 1 }).run(60);
  assert.deepEqual(strip(g.toSave()), before);
});

test('the bot is reproducible for a given seed', () => {
  const g = newTestGame();
  const a = new AutoplayBot({ snapshot: g.toSave(), seed: 3 }).run(120);
  const b = new AutoplayBot({ snapshot: g.toSave(), seed: 3 }).run(120);
  assert.equal(a.finalCash, b.finalCash);
  assert.deepEqual(a.last50EventLogEntries, b.last50EventLogEntries);
});

test('365-day bot runs: no invariant failures, and careful play mostly survives', () => {
  let survived = 0;
  let total = 0;
  for (const shipId of ['old-freighter', 'old-corvette', 'old-cutter']) {
    for (let i = 0; i < 3; i += 1) {
      const r = new AutoplayBot({ snapshot: newTestGame({ seed: 200 + i, shipId }).toSave(), seed: 900 + i }).run(365);
      total += 1;
      assert.equal(r.invariantFailures.length, 0, `${shipId}#${i}: ${r.stopReason}`);
      if (r.stopReason === 'COMPLETED' && !r.loanInDefault) {
        survived += 1;
        assert.ok(r.totalMissionsCompleted > 20, `${shipId}#${i}: only ${r.totalMissionsCompleted} missions`);
      }
    }
  }
  assert.ok(survived >= Math.ceil(total * 2 / 3), `only ${survived}/${total} careful runs finished a year with a current loan account`);
});

test('reckless play is punished: lower scores than careful play', () => {
  let careful = 0;
  let reckless = 0;
  for (let i = 0; i < 4; i += 1) {
    const snap = newTestGame({ seed: 300 + i, shipId: 'old-corvette' }).toSave();
    careful += new AutoplayBot({ snapshot: snap, seed: 40 + i }).run(400).score;
    reckless += new AutoplayBot({ snapshot: snap, seed: 40 + i, style: 'reckless' }).run(400).score;
  }
  assert.ok(careful > reckless, `careful ${careful} vs reckless ${reckless}`);
});

// ------------------------------------------------------------ v2.1 audit
// Each test below pins a bug or imbalance found in the v2.1 audit (docs/AUDIT.md).

const voyageWithContract = (seed = 9) => {
  const g = newTestGame({ seed });
  const c = firstAcceptable(g);
  g.acceptContract(c.id);
  return g;
};
const hostile = (mutate) => { const s = newTestGame().toSave(); mutate(s); return () => GameSession.fromSave(JSON.parse(JSON.stringify(s))); };

test('A1 extra loan payments reject NaN, zero, negative and infinite amounts', () => {
  const g = newTestGame();
  const balance = g.loan.balance;
  const cash = g.company.cash;
  for (const bad of [NaN, 0, -500, Infinity, '5000', undefined]) assert.equal(g.payLoanExtra(bad).ok, false, `accepted ${bad}`);
  assert.equal(g.loan.balance, balance);
  assert.equal(g.company.cash, cash);
  assert.equal(g.status, 'playing');
  assert.equal(g.payLoanExtra(1000).ok, true);
  assert.equal(g.loan.balance, balance - 1000);
});

test('A2 hostile or damaged saves are rejected with a clear message', () => {
  assert.throws(hostile((s) => { s.ships = []; }), /no ship/);
  assert.throws(hostile((s) => { s.company.cash = 'lots'; }), /cash/);
  assert.throws(hostile((s) => { s.ships[0].location = 'nowhere'; }), /unknown location/);
  assert.throws(hostile((s) => { s.day = -5; }), /invalid day/);
  assert.throws(hostile((s) => { s.company.crew = null; }), /no crew/);
  assert.throws(hostile((s) => { s.loan.balance = 'x'; }), /loan/);
  assert.throws(hostile((s) => { s.ships[0].travelPlan = { from: 'new-canaan', to: 'mars', daysRemaining: 2 }; }), /voyage/);
});

test('A3 small save problems are repaired, and prototype keys are dropped', () => {
  const s = newTestGame().toSave();
  s.company.crew.forEach((c) => { c.isFounder = false; });
  s.company.crew[1].morale = 250;
  s.ships[0].compartments.engines = -40;
  const json = JSON.stringify(s).replace('"stats":{', '"stats":{"__proto__":{"polluted":true},');
  const g = GameSession.fromSave(JSON.parse(json));
  assert.equal(g.company.crew.filter((c) => c.isFounder).length, 1);
  assert.equal(g.company.crew[1].morale, 100);
  assert.equal(g.ship.compartments.engines, 0);
  assert.equal({}.polluted, undefined);
  assert.equal(g.stats.polluted, undefined);
  assert.ok(g.saveRepairs.includes('founder flag repaired'));
  play(g, 10);
});

test('A4 transit events never fire on the arrival day', () => {
  let events = 0;
  for (let seed = 1; seed < 160; seed += 1) {
    const g = newTestGame({ seed });
    const c = firstAcceptable(g);
    if (!c) continue;
    g.acceptContract(c.id);
    for (let d = 0; d < 12 && g.ship.travelPlan; d += 1) {
      const before = g.ship.travelPlan.daysRemaining;
      g.advanceDay();
      if (g.pendingEvent) {
        if (getEventDefinition(g.pendingEvent.id).context === 'transit') {
          events += 1;
          // An action point on final approach holds the ship a day instead of docking.
          assert.ok(g.ship.travelPlan && (before > 1 || g.ship.travelPlan.points?.some((pt) => pt.done && pt.outcome !== 'avoided')), `seed ${seed}: transit event fired on the arrival day`);
        }
        g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason));
      }
    }
  }
  assert.ok(events > 10, 'expected some transit events');
});

test('A5 operation mode is locked for the voyage, and pay uses the launch mode', () => {
  const g = newTestGame({ seed: 21 });
  g.setShipMode('LOW');
  g.acceptContract(firstAcceptable(g).id);
  assert.equal(g.ship.travelPlan.mode, 'LOW');
  assert.equal(g.setShipMode('HIGH').ok, false);
  assert.equal(g.ship.operationMode, 'LOW');
  // Even if the mode is forced mid-flight, the pay bonus follows the flight plan.
  const roundTripped = roundTrip(g);
  assert.equal(roundTripped.ship.travelPlan.mode, 'LOW');
});

test('A6 shore leave is once a day', () => {
  const g = newTestGame();
  assert.equal(g.restCrew().ok, true);
  const cash = g.company.cash;
  assert.equal(g.restCrew().ok, false);
  assert.equal(g.company.cash, cash);
  g.advanceDay();
  if (!g.pendingEvent) assert.equal(g.restCrew().ok, true);
  assert.equal(roundTrip(g).lastRestDay, g.lastRestDay);
});

test('A7 no hiring or firing mid-lane; injured crew cannot take command', () => {
  const g = voyageWithContract();
  const crew = g.company.crew.length;
  assert.equal(g.hireCrew(0).ok, false);
  assert.equal(g.dismissCrew(crew - 1).ok, false);
  assert.equal(g.company.crew.length, crew);
  const h = newTestGame();
  h.company.crew[1].injuredDays = 4;
  assert.equal(h.assignCaptain(1).ok, false);
  assert.ok(h.ship.captain.isFounder);
});

test('A8 severance cannot push the company past its overdraft limit', () => {
  const g = newTestGame();
  g.company.cash = -DIFFICULTIES.normal.creditLimit + 10;
  const n = g.company.crew.length;
  assert.equal(g.dismissCrew(n - 1).ok, false);
  assert.equal(g.company.crew.length, n);
});

test('A9 levels stop at the cap, skill counts to 100, and raises do not compound', () => {
  const rng = new RNG(5);
  const c = new CrewMember({ name: 'Vet', attributes: { command: 90, navigation: 60, engineering: 60 }, wage: 200, rolePreference: 'command', hiddenPotential: 95 });
  for (let i = 0; i < 200; i += 1) c.gainExperience(500, rng);
  assert.equal(c.level, MAX_LEVEL);
  assert.equal(c.wage, Math.round(200 * (1 + 0.04 * (MAX_LEVEL - 1))));
  assert.ok(c.attributes.command <= 100);
  assert.ok(c.effectiveSkill('command') <= 100);
  assert.deepEqual(c.gainExperience(10000, rng), []);
});

test('A10 a v2.0 save with runaway levels and wages is normalized on load', () => {
  const s = newTestGame().toSave();
  const c = s.company.crew[1];
  delete c.baseWage;
  c.level = 16;
  c.wage = Math.round(180 * 1.05 ** 15);
  const g = GameSession.fromSave(JSON.parse(JSON.stringify(s)));
  const loaded = g.company.crew[1];
  assert.equal(loaded.level, MAX_LEVEL);
  assert.equal(loaded.baseWage, 180);
  assert.equal(loaded.wage, Math.round(180 * 1.36));
});

test('A11 morale settles instead of drifting to 100 over a long career', () => {
  // Averaged over the last 60 days of three careers: one reading can land
  // just after shore leave, and one career can run lucky.
  let sum = 0;
  let r;
  for (const [gs, bs] of [[202, 902], [203, 903], [204, 904]]) {
    r = new AutoplayBot({ snapshot: newTestGame({ seed: gs, shipId: 'old-cutter' }).toSave(), seed: bs });
    r.run(340);
    for (let d = 0; d < 60; d += 1) { r.run(1); sum += r.session.averageMorale(); }
  }
  const s = r.session;
  assert.ok(sum / 180 < 88, `avg morale ${Math.round(sum / 180)}`);
  assert.ok(s.company.crew.some((c) => !c.isFounder && c.loyalty < 100), 'loyalty should not all max out');
  assert.ok(s.company.crew.every((c) => c.level <= MAX_LEVEL));
});

test('A12 species role bonuses count (an avian navigator is better at navigation)', () => {
  const base = { name: 'A', attributes: { command: 50, navigation: 70, engineering: 50 }, rolePreference: 'navigation' };
  const human = new CrewMember({ ...base });
  const avian = new CrewMember({ ...base, name: 'B', species: 'avian', speciesModifiers: { navigationBonus: 0.2 } });
  assert.ok(avian.effectiveSkill('navigation') > human.effectiveSkill('navigation'));
  assert.equal(avian.effectiveSkill('command'), human.effectiveSkill('command'));
});

test('A13 recruits belong to a station and refresh when you dock elsewhere', () => {
  const g = newTestGame({ seed: 4 });
  assert.equal(g.recruitSystem, 'new-canaan');
  const first = g.company.availableCrew.map((c) => c.name).join();
  g.travel(g.currentSystem.connectedSystems[0]);
  play(g, 6);
  if (!g.ship.travelPlan && g.ship.location !== 'new-canaan') {
    assert.equal(g.recruitSystem, g.ship.location);
    assert.notEqual(g.company.availableCrew.map((c) => c.name).join(), first);
  }
});

test('A14 a stowaway recruit never shares a name with the crew', () => {
  for (let seed = 1; seed < 30; seed += 1) {
    const g = newTestGame({ seed });
    g.company.crew = g.company.crew.slice(0, 3);
    startEvent(g, 'stowaway');
    g.chooseEventOption(0);
    const names = g.company.crew.map((c) => c.name);
    assert.equal(new Set(names).size, names.length);
  }
});

test('A15 logs are capped the same in memory and in saves, so reloads match', () => {
  const g = newTestGame();
  for (let i = 0; i < 700; i += 1) g.log(`filler ${i}`);
  assert.equal(g.company.eventLog.length, 400);
  assert.deepEqual(roundTrip(g).company.eventLog, g.company.eventLog);
  for (let i = 0; i < 150; i += 1) g.ship.historyLog.unshift(`Day 1: X resolved as SUCCESS.`);
  assert.ok(roundTrip(g).ship.historyLog.length <= 100);
});

test('A16 an event result screen survives a reload', () => {
  const g = newTestGame();
  startEvent(g, 'derelict');
  g.chooseEventOption(2);
  assert.ok(g.lastEventResult);
  assert.deepEqual(roundTrip(g).lastEventResult, g.lastEventResult);
});

test('A17 migrated saves get a quarter baseline so the first report is real', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/save-v1.1.json', import.meta.url), 'utf8'));
  const g = GameSession.fromSave(old);
  assert.ok(g.stats.quarterStart && g.stats.quarterStart.day === g.day);
});

test('A18 the career grade at payoff is kept for free play', () => {
  const g = newTestGame();
  g.company.cash = g.loan.balance + 5000;
  g.payLoanExtra(Math.ceil(g.loan.balance));
  assert.equal(g.status, 'won');
  assert.ok(g.stats.payoffCareer?.grade);
  assert.equal(roundTrip(g).stats.payoffCareer.grade, g.stats.payoffCareer.grade);
});

test('A19 contracts are never shorter than the lane they fly', () => {
  for (let seed = 1; seed < 40; seed += 1) {
    const g = newTestGame({ seed });
    play(g, 20);
    g.contractBoard.contracts.forEach((c) => {
      assert.ok(c.durationDays >= laneDays(systemById[c.origin], systemById[c.destination]), `${c.id} too short`);
    });
  }
});

test('A20 every trait a character can have does something', () => {
  const all = new Set([...TRAIT_LIST, ...captainArchetypes.flatMap((a) => a.traits), ...generateCompanionCandidates(new RNG(1), 9).flatMap((c) => c.traits)]);
  const missing = [...all].filter((t) => !TRAIT_EFFECTS[t]);
  assert.deepEqual(missing, []);
});

test('A21 every event always has at least one option you can pick', () => {
  const g = newTestGame();
  g.company.cash = -7000;
  for (const e of EVENTS) {
    g.pendingEvent = null;
    startEvent(g, e.id);
    assert.ok(g.pendingEvent.options.some((o) => !o.disabledReason), `${e.id} can soft-lock when broke`);
  }
});

// --------------------------------------------------------------- shipyard

const atYardWithCash = (cash = 400000, opts = {}) => { const g = newTestGame(opts); g.company.cash = cash; return g; };

test('S1 yards stock used ships; other stations don\'t; looking never changes the game', () => {
  const g = newTestGame();
  const listings = g.getShipMarket();
  assert.equal(listings.length, 3);
  const before = JSON.stringify(g.toSave().rng);
  g.getShipMarket(); g.getShipMarket();
  assert.equal(JSON.stringify(g.toSave().rng), before);
  listings.forEach((l) => { assert.ok(SHIP_CLASSES[l.classId]); assert.ok(l.price > 50000 && l.price < designPrice(SHIP_CLASSES[l.classId].design)); });
  g.travel('kejik-gate');
  assert.deepEqual(g.getShipMarket(), []);
});

test('S2 a design without hardpoints has no weapons bay: no escorts, no fighting pirates', () => {
  const design = { ...SHIP_CLASSES.kestrel.design, hardpoints: 'none' };
  assert.equal(designStats(design).hasWeapons, false);
  const ship = buildShip({ design, name: 'Test' });
  assert.equal(ship.compartments.weaponsBay, undefined);
  const g = newTestGame();
  g.company.fleet[0] = Object.assign(ship, { captain: g.ship.captain, location: g.ship.location });
  g.ship = ship;
  const escort = { ...firstAcceptable(newTestGame()), type: 'Escort', requires: { weaponsBay: 50 }, origin: g.ship.location };
  assert.match(g.getContractBlocker(escort), /no weapons bay/);
  startEvent(g, 'pirate-shadow');
  assert.ok(g.pendingEvent.options[2].disabledReason);
});

test('S3 buying a used ship on finance: trade-in clears the old loan, crew and captain move over', () => {
  const g = atYardWithCash(60000);
  g.loan.balance = 40000; // well into the loan: positive equity
  g.loan.strikes = 1;
  const listing = g.getShipMarket()[0];
  const q = g.quoteShip({ price: listing.price });
  assert.equal(q.financeBlocker, null);
  assert.ok(q.equity > 0 && q.principal > 0);
  const crew = g.company.crew.length;
  const captain = g.ship.captain;
  const r = g.buyUsedShip(listing.id, true);
  assert.equal(r.ok, true, r.message);
  assert.equal(g.ship.name, listing.name);
  assert.equal(g.ship.captain, captain);
  assert.equal(g.company.crew.length, crew);
  assert.equal(g.ship.location, 'new-canaan');
  assert.equal(Math.round(g.loan.balance), q.principal);
  assert.equal(g.loan.strikes, 1, 'missed-payment strikes follow you');
  assert.equal(g.company.cash, 60000 - q.downPayment + q.cashBack);
  assert.ok(!g.getShipMarket().some((l) => l.id === listing.id));
  assert.equal(roundTrip(g).ship.name, listing.name);
});

test('S4 buying outright with enough cash also clears the loan, which wins the game', () => {
  const g = atYardWithCash(900000);
  const listing = g.getShipMarket()[0];
  const q = g.quoteShip({ price: listing.price });
  assert.equal(g.buyUsedShip(listing.id, false).ok, true);
  assert.equal(g.loan.balance, 0);
  assert.equal(g.status, 'won');
  assert.equal(g.company.cash, 900000 - q.cashOutright + q.cashBack);
});

test('S5 the bank and the yard say no when they should', () => {
  const g = atYardWithCash(60000);
  const listing = g.getShipMarket()[0];
  g.loan.strikes = 2;
  assert.match(g.quoteShip({ price: listing.price }).financeBlocker, /won't lend/);
  assert.equal(g.buyUsedShip(listing.id, true).ok, false);
  g.loan.strikes = 0;
  assert.match(g.quoteShip({ price: listing.price, maxCrew: 1 }).blocker, /won't fit/);
  const h = voyageWithContract();
  assert.ok(h.getYardBlocker());
  assert.equal(h.orderShip(SHIP_CLASSES.mule.design, 'X').ok, false);
});

test('S6 custom builds: deposit, build time, delivery at the yard, and cancelling', () => {
  const g = atYardWithCash(200000);
  const price = designPrice(SHIP_CLASSES.mule.design);
  assert.equal(g.orderShip(SHIP_CLASSES.mule.design, 'Patient Margin').ok, true);
  assert.equal(g.company.cash, 200000 - Math.round(price * 0.1));
  assert.equal(g.shipOrder.readyDay, g.day + FRAMES.heavy.buildDays);
  assert.equal(g.orderShip(SHIP_CLASSES.kestrel.design, 'Two').ok, false, 'one order at a time');
  assert.match(g.getDeliveryQuote().financeBlocker, /Still being built/);
  const saved = roundTrip(g);
  assert.deepEqual(saved.shipOrder, g.shipOrder);
  g.day = g.shipOrder.readyDay;
  const q = g.getDeliveryQuote();
  assert.equal(q.paid, Math.round(price * 0.1));
  assert.equal(g.takeDelivery(true).ok, true, g.lastMessage);
  assert.equal(g.ship.name, 'Patient Margin');
  assert.equal(g.ship.hullClass, 'Custom heavy frame');
  assert.equal(g.ship.fuel, g.ship.fuelCapacity);
  assert.equal(g.shipOrder, null);
  // Cancelling returns half the deposit.
  const h = atYardWithCash(200000);
  h.orderShip(SHIP_CLASSES.kestrel.design, 'Gone');
  const dep = h.shipOrder.deposit;
  h.cancelShipOrder();
  assert.equal(h.company.cash, 200000 - dep + Math.round(dep / 2));
});

test('S7 ships lose value with time and hard flying; modules sell for half', () => {
  const g = newTestGame();
  const v0 = shipBookValue(g.ship, 1);
  assert.ok(shipBookValue(g.ship, 366) < v0);
  g.ship.jumps = 600;
  assert.ok(shipBookValue(g.ship, 1) < v0);
  const t0 = tradeInValue(g.ship, 1);
  g.ship.modules = ['cargo-pods'];
  assert.equal(tradeInValue(g.ship, 1) - t0, MODULES['cargo-pods'].price / 2);
  const cash = g.company.cash;
  assert.equal(g.sellModule('cargo-pods').ok, true);
  assert.equal(g.company.cash - cash, MODULES['cargo-pods'].price / 2);
  assert.deepEqual(g.ship.modules, []);
});

test('S8 ship names are cleaned up, and a rename is logged', () => {
  const g = newTestGame();
  assert.equal(g.renameShip('<script>Lucky   Anchor</script>!!').ok, true);
  assert.equal(g.ship.name, 'scriptLucky Anchorscript');
  assert.equal(g.renameShip('   ').ok, false);
  assert.match(g.ship.historyLog[0], /Renamed/);
});

test('S9 every ship class and frame builds a ship that can fly a full year', () => {
  for (const [id, cls] of Object.entries(SHIP_CLASSES)) {
    const g = atYardWithCash(2000000);
    g.loan.balance = 0; g.loan.paidOffDay = 1; g.status = 'freeplay';
    const clearance = FRAMES[cls.design.frame].clearance;
    if (clearance) {
      g.reputation = clearance.reputation;
      g.factions.standing[clearance.faction] = clearance.standing;
    }
    if (cls.yard) {
      assert.match(g.orderShip(cls.design, id).message, /built at/);
      g.ship.location = cls.yard;
      g.gateLicence = { day: g.day };
      g.generateRecruitmentPool();
    }
    assert.equal(g.orderShip(cls.design, id).ok, true, `${id}: ${g.lastMessage}`);
    g.day = g.shipOrder.readyDay;
    const crewFits = g.company.crew.length <= designStats(cls.design).maxCrew;
    const r = g.takeDelivery(false);
    assert.equal(r.ok, crewFits, `${id}: ${r.message}`);
    if (!r.ok) continue;
    while (g.activeCrew().length < g.ship.minCrew && g.company.availableCrew.length) g.hireCrew(0);
    const bot = new AutoplayBot({ snapshot: g.toSave(), seed: 7 });
    const rep = bot.run(365);
    assert.equal(rep.invariantFailures.length, 0, `${id}: ${rep.stopReason}`);
  }
});

test('R1 reputation: gains shrink near the top, and fame fades without work', () => {
  const g = newTestGame();
  g.reputation = 90;
  let gained = 0;
  for (let i = 0; i < 40; i += 1) { const before = g.reputation; g.changeReputation(2); gained += g.reputation - before; g.reputation = 90; }
  assert.ok(gained >= 10 && gained <= 30, `expected about a quarter of 80, got ${gained}`);
  g.reputation = 70;
  g.ship.travelPlan = null;
  const start = g.day;
  play(g, 30);
  assert.ok(g.reputation < 70 + 1, 'reputation should slip while idle');
  assert.ok(g.day - start >= 10);
});

test('R2 an overdraft costs interest every day', () => {
  const g = newTestGame();
  g.company.cash = -5000;
  const fees = g.stats.lifetime.fees ?? 0;
  g.advanceDay();
  assert.ok((g.stats.overdraftInterest ?? 0) >= Math.ceil(5000 * DIFFICULTIES.normal.overdraftRate));
  assert.ok(g.stats.lifetime.fees > fees);
});

test('F1 launching with little spare fuel warns about an emergency tender', () => {
  const g = newTestGame();
  const c = g.contractBoard.contracts.find((x) => !g.getContractBlocker(x));
  assert.ok(c, 'need an acceptable contract');
  g.ship.fuel = g.getVoyageFuel(g.getVoyageDays(c.durationDays));
  const r = g.acceptContract(c.id);
  assert.ok(r.ok);
  assert.match(r.message, /Fuel is tight/);
  const g2 = newTestGame();
  const c2 = g2.contractBoard.contracts.find((x) => !g2.getContractBlocker(x));
  g2.ship.fuel = g2.getFuelCapacity();
  assert.doesNotMatch(g2.acceptContract(c2.id).message, /Fuel is tight/);
});

test('F2 a contract never asks for more crew than the ship can berth', () => {
  const g = newTestGame();
  const c = g.contractBoard.contracts[0];
  c.requiredCrewMinimum = 99;
  const fit = g.activeCrew().length;
  g.ship.maxCrew = fit;
  assert.doesNotMatch(g.getContractBlocker(c) ?? '', /fit crew/);
  g.ship.maxCrew = fit + 1;
  assert.match(g.getContractBlocker(c) ?? '', /fit crew/);
});

// --------------------------------------------------------------- fleet
// A rich company at New Canaan with one fleet ship bought for cash.
function fleetGame({ cash = 900000, crewIt = true } = {}) {
  const g = newTestGame();
  g.company.cash = cash;
  const listing = g.getShipMarket()[0];
  const r = g.buyUsedForFleet(listing.id, false);
  assert.ok(r.ok, r.message);
  const e = g.fleet[0];
  if (crewIt) assert.ok(g.hireToFleet(e.id, 0).ok);
  return { g, e, listing };
}
const fleetInvariants = (g) => runInvariantChecks({ day: g.day, company: g.company, ship: g.ship, systemsById: systemById, contracts: g.contractBoard.contracts, session: g, phase: 'IDLE' });

test('FL1 adding a ship to the fleet keeps yours; financing adds to the loan over a fresh term', () => {
  const g = newTestGame();
  g.company.cash = 100000;
  const flagship = g.ship;
  const listing = g.getShipMarket()[0];
  const owed = Math.ceil(g.loan.balance);
  const q = g.quoteFleetShip({ price: listing.price });
  assert.equal(q.downPayment, Math.round(listing.price * 0.1));
  assert.equal(q.newBalance, owed + listing.price - q.downPayment);
  const due = g.loan.nextDueDay;
  assert.ok(g.buyUsedForFleet(listing.id, true).ok);
  assert.equal(g.ship, flagship, 'you keep flying your own ship');
  assert.equal(g.fleet.length, 1);
  assert.equal(Math.ceil(g.loan.balance), q.newBalance);
  assert.equal(g.loan.weeklyPayment, amortizedWeeklyPayment(q.newBalance, DIFFICULTIES.normal.apr));
  assert.equal(g.loan.nextDueDay, due, 'an existing loan keeps its payment date');
  assert.equal(g.fleet[0].ship.captain, null);
  assert.match(g.fleetStatus(g.fleet[0]).text, /captain/);
});

test('FL2 the operator licence caps the fleet, and the bank checks your record', () => {
  const g = newTestGame();
  g.company.cash = 5_000_000;
  for (let i = 0; i < FLEET_RULES.maxShips; i += 1) {
    if (!g.getShipMarket().length) { g.shipMarket = {}; g.day += 31; g.runDailySimulation(); }
    assert.ok(g.buyUsedForFleet(g.getShipMarket()[0].id, false).ok);
  }
  g.shipMarket = {}; g.day += 31; g.runDailySimulation();
  const q = g.quoteFleetShip({ price: g.getShipMarket()[0].price });
  assert.match(q.outrightBlocker, /licence/);
  const g2 = newTestGame();
  g2.loan.strikes = 2;
  assert.match(g2.quoteFleetShip({ price: 100000 }).financeBlocker, /won't lend/);
});

test('FL3 a crewed fleet ship finds work, earns money and keeps the books straight', () => {
  const { g, e } = fleetGame();
  play(g, 150);
  assert.ok(e.jobs.succeeded + e.jobs.partial + e.jobs.failed >= 5, `only ${JSON.stringify(e.jobs)} jobs`);
  assert.ok(e.totals.income > 0 && e.totals.costs > 0);
  assert.equal(g.stats.fleetJobs.succeeded, e.jobs.succeeded);
  assert.ok(e.crew.length >= e.ship.minCrew, 'the captain hired up to the minimum');
  assert.deepEqual(fleetInvariants(g), []);
});

test('FL4 a fleet ship saves and loads exactly, captain included', () => {
  const { g } = fleetGame();
  play(g, 40);
  g.setFleetOrder(g.fleet[0].id, 'risk', 'bold');
  const g2 = roundTrip(g);
  assert.deepEqual(strip(g2.toSave()), strip(g.toSave()));
  const e2 = g2.fleet[0];
  assert.ok(e2.crew.includes(e2.ship.captain));
  assert.equal(e2.orders.risk, 'bold');
  play(g, 20); play(g2, 20);
  assert.deepEqual(strip(g2.toSave()), strip(g.toSave()), 'same future after loading');
});

test('FL5 crew change ships only when both are docked together; the founder stays aboard', () => {
  const { g, e } = fleetGame({ crewIt: false });
  const founderIndex = g.company.crew.findIndex((c) => c.isFounder);
  assert.equal(g.transferToFleet(e.id, founderIndex).ok, false);
  const mateIndex = g.company.crew.findIndex((c) => !c.isFounder);
  const mate = g.company.crew[mateIndex];
  g.assignCaptain(mateIndex);
  assert.ok(g.transferToFleet(e.id, mateIndex).ok);
  assert.equal(e.ship.captain, mate, 'first aboard takes command');
  assert.equal(g.ship.captain, g.founder, 'you take your own chair back');
  assert.ok(g.transferToFlagship(e.id, 0).ok);
  assert.equal(e.ship.captain, null);
  g.travel('kejik-gate');
  assert.equal(g.transferToFleet(e.id, g.company.crew.findIndex((c) => !c.isFounder)).ok, false);
});

test('FL6 standing orders: hold stays in port, fly-to goes there and waits, focus limits the work', () => {
  const { g, e } = fleetGame();
  g.setFleetOrder(e.id, 'hold', 'true');
  play(g, 10);
  assert.equal(e.ship.location, 'new-canaan');
  assert.equal(e.jobs.succeeded + e.jobs.partial + e.jobs.failed, 0);
  assert.ok(g.setFleetOrder(e.id, 'sendTo', 'arclight-yard').ok);
  play(g, 20);
  assert.equal(e.ship.location, 'arclight-yard');
  assert.equal(e.orders.hold, true);
  assert.equal(e.orders.sendTo, null);
  g.setFleetOrder(e.id, 'focus', 'Freight');
  g.setFleetOrder(e.id, 'hold', 'false');
  play(g, 80);
  const types = e.ship.historyLog.filter((h) => h.includes('resolved')).map((h) => h.split(': ')[1].split(' resolved')[0]);
  assert.ok(types.length > 0, 'took some freight');
  assert.ok(types.every((t) => t === 'Freight'), types.join(','));
});

test('FL7 selling pays the bank first, brings crew home if there is room, and lays off the rest', () => {
  const { g, e } = fleetGame();
  g.setFleetOrder(e.id, 'hold', 'true');
  g.setFleetOrder(e.id, 'staffing', 'full');
  play(g, 2);
  g.loan.balance = 20000;
  const crewBefore = g.company.crew.length;
  const q = g.getFleetSaleQuote(e);
  assert.equal(q.blocker, null);
  assert.equal(q.toLender, 20000);
  const cash = g.company.cash;
  assert.ok(g.sellFleetShip(e.id).ok);
  assert.equal(g.fleet.length, 0);
  assert.equal(g.loan.balance, 0);
  assert.equal(g.company.crew.length, Math.min(g.ship.maxCrew, crewBefore + e.crew.length));
  assert.equal(Math.round(g.company.cash), Math.round(cash + q.value - q.toLender - q.severance));
});

test('FL8 your background and command style stay with you, not the fleet', () => {
  const { g, e } = fleetGame();
  const mine = g.getModifiers();
  const theirs = g.fleetView(e).getModifiers();
  const g2 = newTestGame();
  g2.setupChoices = { ...g2.setupChoices, captainArchetypeId: null, commandStyle: null };
  // Same ship and crew as the fleet ship, but with no founder perks at all.
  const bare = Object.assign(Object.create(g2), { ship: e.ship, company: Object.assign(Object.create(g2.company), { crew: e.crew }) }).getModifiers();
  assert.deepEqual(theirs, bare);
  assert.notDeepEqual(mine, theirs);
});

test('FL9 a damaged fleet entry is dropped on load and the rest of the save still loads', () => {
  const { g } = fleetGame();
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  raw.fleet.push({ id: 'FS-99', ship: { name: 'Broken', location: 'nowhere', fuel: 'x' }, crew: [] });
  const { data, repairs } = validateSave(raw);
  assert.equal(data.fleet.length, 1);
  assert.ok(repairs.some((r) => /fleet ship 2/.test(r)));
  assert.equal(GameSession.fromSave(raw).fleet.length, 1);
});

test('FL10 a finished build can join the fleet instead of replacing your ship', () => {
  const g = newTestGame();
  g.company.cash = 900000;
  assert.ok(g.orderShip(SHIP_CLASSES.kestrel.design, 'Little Sister').ok);
  g.day = g.shipOrder.readyDay;
  const flagship = g.ship;
  assert.ok(g.takeDeliveryToFleet(false).ok);
  assert.equal(g.ship, flagship);
  assert.equal(g.fleet[0].ship.name, 'Little Sister');
  assert.equal(g.fleet[0].ship.fuel, g.fleet[0].ship.fuelCapacity);
  assert.equal(g.shipOrder, null);
});

test('FL11 fleet crew are on the payroll and in the daily burn', () => {
  const { g, e } = fleetGame();
  const m = g.getMetrics();
  assert.equal(m.fleetWages, e.crew.reduce((a, c) => a + c.wage, 0));
  const cash = g.company.cash;
  g.setFleetOrder(e.id, 'hold', 'true');
  g.setFleetOrder(e.id, 'staffing', 'manual');
  const ledgerBefore = g.stats.lifetime.wages;
  g.advanceDay();
  assert.equal(g.stats.lifetime.wages - ledgerBefore, g.dailyWages + m.fleetWages);
  assert.ok(g.company.cash < cash);
});

// ------------------------------------------------------- fleet radio calls
const dockedFleet = () => {
  const r = fleetGame();
  r.g.setFleetOrder(r.e.id, 'hold', 'true');
  return r;
};
const underway = (e) => { e.ship.travelPlan = { from: 'new-canaan', to: 'kejik-gate', daysRemaining: 3, totalDays: 3, mode: 'NORMAL' }; };
const otherOption = (pc) => pc.options.findIndex((o, i) => i !== pc.recommended && !o.disabledReason);

test('FL12 a radio call pauses the calendar, saves exactly, and backing the captain builds trust', () => {
  const { g, e } = dockedFleet();
  const pc = startFleetCall(g, e, 'sealed-cargo');
  assert.ok(pc && g.pendingFleetCall);
  assert.equal(g.canAdvance(), false);
  const day = g.day;
  g.advanceDay();
  assert.equal(g.day, day, 'the calendar waits for the answer');
  const loaded = roundTrip(g);
  assert.deepEqual(strip(loaded.toSave()), strip(g.toSave()));
  const trust = captainRecord(e.ship.captain).trust;
  assert.ok(g.chooseFleetCallOption(pc.recommended).ok);
  const rec = e.ship.captain.captainRecord;
  assert.equal(rec.trust, trust + 4);
  assert.equal(rec.backed, 1);
  assert.match(rec.memories[0], /you backed them/);
  assert.equal(g.pendingFleetCall, null);
  assert.ok(g.lastEventResult.changes.some((c) => /trust \+4/.test(c)));
  assert.equal(g.canAdvance(), true);
});

test('FL13 overruling costs trust, and a captain who loses faith resigns at the next port', () => {
  const { g, e } = dockedFleet();
  const captain = e.ship.captain;
  captainRecord(captain, g.day, e.id).trust = 18;
  const pc = startFleetCall(g, e, 'sealed-cargo');
  const pick = otherOption(pc);
  g.chooseFleetCallOption(pick);
  assert.ok(captain.captainRecord.trust <= FLEET_RULES.resignAt);
  assert.equal(captain.captainRecord.overruled, 1);
  assert.equal(captain.resigning, true);
  g.lastEventResult = null;
  g.advanceDay();
  assert.ok(!e.crew.includes(captain), 'the captain left');
  assert.notEqual(e.ship.captain, captain);
  assert.ok(e.reports.some((r) => r.includes(`${captain.name} resigned`)));
  assert.deepEqual(fleetInvariants(g), []);
});

test('FL14 some answers come back weeks later, and selling the ship drops them', () => {
  const { g, e } = dockedFleet();
  startFleetCall(g, e, 'sealed-cargo');
  g.chooseFleetCallOption(0); // take the money
  g.lastEventResult = null;
  assert.equal(g.fleetFollowUps.length, 1);
  const f = g.fleetFollowUps[0];
  assert.equal(f.id, 'sealed-cargo-traced');
  assert.ok(f.dueDay >= g.day + 18 && f.dueDay <= g.day + 40);
  f.dueDay = g.day + 1;
  e.lastCallDay = -99;
  g.advanceDay();
  assert.equal(g.pendingFleetCall?.id, 'sealed-cargo-traced');
  assert.match(g.pendingFleetCall.text, new RegExp(`day ${f.origin.day}`));
  assert.equal(g.fleetFollowUps.length, 0);

  const second = dockedFleet();
  startFleetCall(second.g, second.e, 'sealed-cargo');
  second.g.chooseFleetCallOption(0);
  assert.equal(second.g.fleetFollowUps.length, 1);
  assert.ok(second.g.sellFleetShip(second.e.id).ok);
  assert.equal(second.g.fleetFollowUps.length, 0);
});

test('FL15 "captain decides" settles calls without stopping you, and builds trust slowly', () => {
  const { g, e } = dockedFleet();
  g.setFleetOrder(e.id, 'calls', 'captain');
  const trust = captainRecord(e.ship.captain).trust;
  assert.equal(startFleetCall(g, e, 'fleet-crew-dispute'), null);
  assert.equal(g.pendingFleetCall, null);
  assert.equal(g.lastEventResult, null);
  assert.equal(e.ship.captain.captainRecord.delegated, 1);
  assert.equal(e.ship.captain.captainRecord.trust, trust + 1);
  assert.match(e.reports[0], /Captain Wants Someone Off/);
  assert.ok(g.company.eventLog.some((l) => String(l).includes('decided')));
});

test('FL16 a trusted captain gets +3% job odds on their own ship only', () => {
  const { g, e } = dockedFleet();
  const contract = g.contractBoard.contracts[0];
  const view = g.fleetView(e);
  const flagBefore = g.getSuccessChance(contract);
  const before = view.getSuccessChance(contract);
  captainRecord(e.ship.captain).trust = FLEET_RULES.trustedAt;
  assert.equal(view.getSuccessChance(contract), Math.min(95, before + 3));
  assert.equal(g.getSuccessChance(contract), flagBefore);
});

test('FL17 every call has a sensible recommendation for every temperament, even when broke', () => {
  const temperaments = { careful: ['Cautious'], bold: ['Reckless'], principled: ['Idealist'] };
  FLEET_CALLS.forEach((call) => {
    Object.entries(temperaments).forEach(([temper, traits]) => {
      const { g, e } = dockedFleet();
      g.company.cash = 0;
      e.ship.captain.traits = traits;
      assert.equal(temperamentOf(e.ship.captain), temper);
      if (call.context === 'transit') underway(e);
      if (call.id === 'client-renegotiate') e.ship.activeContract = { ...g.contractBoard.contracts[0], destination: 'kejik-gate', advance: 0 };
      const origin = call.followUpOnly ? { day: 1, here: 'Kejik Gate', captain: e.ship.captain.name } : null;
      const pc = startFleetCall(g, e, call.id, origin);
      assert.ok(pc, `${call.id} did not start`);
      assert.ok(pc.recommended >= 0 && !pc.options[pc.recommended].disabledReason, `${call.id}/${temper}: recommendation unavailable`);
      const def = call.options[pc.recommended];
      const anyMatch = call.options.some((o, i) => (o.rec ?? []).includes(temper) && !pc.options[i].disabledReason);
      if (anyMatch) assert.ok((def.rec ?? []).includes(temper), `${call.id}/${temper}: recommends against type`);
      assert.doesNotMatch(pc.text, /undefined|NaN|null/, `${call.id} text`);
      const r = g.chooseFleetCallOption(pc.recommended);
      assert.ok(r.ok, `${call.id}/${temper}: ${r.message}`);
      assert.doesNotMatch(`${r.message} ${r.changes.join(' ')}`, /undefined|NaN/, `${call.id} outcome`);
      assert.deepEqual(fleetInvariants(g), [], `${call.id}/${temper}`);
    });
  });
});

test('FL18 a saved radio call for a ship that is gone is dropped on load', () => {
  const { g, e } = dockedFleet();
  startFleetCall(g, e, 'sealed-cargo');
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  raw.pendingFleetCall.entryId = 'FS-99';
  raw.fleetFollowUps = [{ id: 'toll-again', entryId: 'FS-99', dueDay: 5, origin: {} }, 'junk'];
  const { repairs } = validateSave(raw);
  assert.ok(repairs.some((r) => /radio call/.test(r)));
  const loaded = GameSession.fromSave(raw);
  assert.equal(loaded.pendingFleetCall, null);
  assert.deepEqual(loaded.fleetFollowUps, []);
  assert.equal(loaded.canAdvance(), true);
});

test('FL19 wage-based radio calls respect unpaid captains and still raise paid wages', () => {
  const { g, e } = dockedFleet();
  const captain = e.ship.captain;
  captain.wage = 0;
  captain.baseWage = 0;
  assert.equal(startFleetCall(g, e, 'captain-raise'), null);
  assert.equal(startFleetCall(g, e, 'captain-poached'), null);
  captain.wage = 400;
  captain.baseWage = 400;
  assert.ok(startFleetCall(g, e, 'captain-raise'));
  const loaded = roundTrip(g);
  assert.ok(g.chooseFleetCallOption(0).ok);
  assert.equal(captain.wage, 460);
  const unpaid = loaded.fleet[0].ship.captain;
  unpaid.wage = 0;
  unpaid.baseWage = 0;
  const loyalty = unpaid.loyalty;
  assert.match(loaded.chooseFleetCallOption(0).message, /no daily wage/);
  assert.equal(loaded.pendingFleetCall, null);
  assert.equal(unpaid.loyalty, loyalty);
});

// -------------------------------------------------------------- the Reach
const reachInvariants = (g) => runInvariantChecks({ day: g.day, company: g.company, ship: g.ship, systemsById: systemById, contracts: g.contractBoard.contracts, session: g, phase: 'IDLE' });
// Advance docked days without the rival or random conditions getting in the way.
function quietDays(g, n) {
  g.reach.rival.strength = Math.max(g.reach.rival.strength, 40);
  play(g, n);
}

test('RE1 a blockade closes the lane for travel and contracts, then opens again', () => {
  const g = newTestGame();
  const lane = Reach.laneKey('new-canaan', 'kejik-gate');
  const c = Reach.forceCondition(g, 'blockade', lane);
  assert.ok(c && c.lane === lane);
  assert.equal(g.laneOpen('new-canaan', 'kejik-gate'), false);
  const r = g.travel('kejik-gate');
  assert.equal(r.ok, false);
  assert.match(r.message, /blockaded until day/);
  const job = { ...g.contractBoard.contracts[0], origin: 'new-canaan', destination: 'kejik-gate' };
  assert.match(g.getContractBlocker(job), /blockaded/);
  assert.ok(!Reach.openNeighbours(g, 'new-canaan').includes('kejik-gate'));
  assert.ok(Reach.contractWorld(g).destinations(systemById['new-canaan']).every((id) => id !== 'kejik-gate'), 'no new jobs down a closed lane');
  quietDays(g, c.until - g.day + 1);
  assert.equal(g.laneOpen('new-canaan', 'kejik-gate'), true);
  assert.ok(g.reach.news.some((n) => /open again/.test(n.text)));
});

test('RE2 a pirate surge cuts security and lifts Escort pay; a fuel shortage raises the refuel price', () => {
  const g = newTestGame();
  const before = g.securityOf('kejik-gate');
  Reach.forceCondition(g, 'pirate-surge', 'kejik-gate');
  assert.equal(g.securityOf('kejik-gate'), Math.max(5, before - 20));
  const world = Reach.contractWorld(g);
  const plain = world.pay('new-canaan', 'kejik-gate', 'Freight').mult;
  const escort = world.pay('new-canaan', 'kejik-gate', 'Escort');
  assert.ok(Math.abs(escort.mult / plain - 1.2) < 1e-9);
  assert.match(escort.notes[0], /Pirate surge at .*\+20% pay/);

  const base = systemById['new-canaan'].fuelPrice;
  Reach.forceCondition(g, 'fuel-shortage', 'new-canaan');
  assert.equal(g.fuelPriceAt('new-canaan'), Math.round(base * 1.6));
  g.ship.fuel = 0;
  const cash = g.company.cash;
  const r = g.refuel();
  assert.ok(r.ok, r.message);
  const units = g.ship.fuel;
  assert.equal(cash - g.company.cash, units * Math.round(base * 1.6));
});

test('RE3 standing moves with results and changes pay; a preferred carrier keeps the best job', () => {
  const g = newTestGame();
  const job = { origin: 'new-canaan', destination: 'vesta-ring', type: 'Freight' };
  const s0 = g.standingAt('vesta-ring');
  Reach.onContractResolved(g, job, 'SUCCESS');
  assert.ok(g.standingAt('vesta-ring') > s0);
  const s1 = g.standingAt('vesta-ring');
  Reach.onContractResolved(g, job, 'FAILURE');
  assert.equal(g.standingAt('vesta-ring'), s1 + REACH_RULES.standingOnFailure);
  g.reach.stations['new-canaan'].standing = 90;
  const high = Reach.contractWorld(g).pay('new-canaan', 'vesta-ring', 'Freight').mult;
  g.reach.stations['new-canaan'].standing = 10;
  const low = Reach.contractWorld(g).pay('new-canaan', 'vesta-ring', 'Freight').mult;
  assert.ok(Math.abs(high - low - 80 * REACH_RULES.payPerPoint) < 1e-9);
  assert.equal(Reach.contractWorld(g).boardDelta('new-canaan'), -1);

  for (const [standing, keepsBest] of [[90, true], [30, false]]) {
    const h = newTestGame();
    h.reach.stations['new-canaan'].standing = standing;
    assert.ok(h.contractBoard.contracts.length >= 3);
    const best = [...h.contractBoard.contracts].sort((a, b) => b.payout - a.payout)[0];
    const taken = Reach.rivalWorksBoard(h, 1e6);
    assert.ok(taken, 'the rival takes a job');
    assert.equal(h.contractBoard.contracts.includes(best), keepsBest);
    assert.equal(h.stats.rivalSnipes, 1);
  }
});

test('RE4 your deliveries weaken Marrow Line; a struggling rival offers a buyout that ends their story', () => {
  const g = newTestGame();
  const start = g.reach.rival.strength;
  for (let i = 0; i < 10; i += 1) Reach.onContractResolved(g, { origin: 'new-canaan', destination: 'arclight-yard', type: 'Freight' }, 'SUCCESS');
  assert.ok(g.reach.rival.strength < start - 1.5, `${start} → ${g.reach.rival.strength}`);
  Reach.onContractResolved(g, { origin: 'new-canaan', destination: 'arclight-yard', type: 'Freight' }, 'FAILURE');
  g.reach.rival.strength = REACH_RULES.strugglingBelow - 1;
  g.company.cash = 100000;
  let guard = 0;
  while (!g.pendingEvent && guard++ < 20) g.advanceDay();
  assert.equal(g.reach.rival.status, 'struggling');
  assert.equal(g.pendingEvent?.id, 'rival-folding');
  const i = g.pendingEvent.options.findIndex((o) => /Buy/.test(o.label));
  assert.ok(!g.pendingEvent.options[i].disabledReason);
  g.chooseEventOption(i);
  assert.equal(g.reach.rival.status, 'gone');
  assert.equal(g.reach.rival.outcome, 'bought');
  assert.equal(Reach.rivalShare(g, 'arclight-yard'), 0);
  assert.equal(Reach.rivalWorksBoard(g, 1e6), null, 'a gone rival takes no work');
  assert.ok(computeCareer(g).lines.some((l) => /Bought out Marrow Line/.test(l.label)));
  play(g, 40);
  assert.ok(!g.pendingEvent || g.pendingEvent.id !== 'rival-folding', 'the offer comes once');
  assert.deepEqual(reachInvariants(g), []);
});

test('RE5 hiring Dessa Marrow puts her in your crew', () => {
  const g = newTestGame();
  g.ship.maxCrew = Math.max(g.ship.maxCrew, g.company.crew.length + 1);
  g.reach.rival.status = 'struggling';
  startEvent(g, 'rival-folding');
  const i = g.pendingEvent.options.findIndex((o) => /job/.test(o.label));
  assert.equal(g.pendingEvent.options[i].disabledReason ?? null, null);
  g.chooseEventOption(i);
  const dessa = g.company.crew.find((c) => c.name === RIVAL.owner);
  assert.ok(dessa, 'Dessa joined');
  assert.ok(dessa.traits.includes('Natural Leader'));
  assert.equal(g.reach.rival.outcome, 'hired');
  assert.ok(computeCareer(g).lines.some((l) => /Hired Dessa Marrow/.test(l.label)));
  const loaded = roundTrip(g);
  assert.ok(loaded.company.crew.some((c) => c.name === RIVAL.owner));
  // A bitter rival won't take the job.
  const h = newTestGame();
  h.reach.rival.status = 'struggling';
  h.reach.rival.relation = -60;
  startEvent(h, 'rival-folding');
  assert.match(h.pendingEvent.options.find((o) => /job/.test(o.label)).disabledReason, /never/);
});

test('RE6 Escort work lifts security at a frontier station; neglect lets it drift down', () => {
  const g = newTestGame();
  const st = g.reach.stations['blackline-expanse'];
  assert.equal(st.pressure, 0);
  for (let i = 0; i < 100; i += 1) Reach.runReachDay(g);
  assert.ok(st.pressure < -7, `pressure ${st.pressure}`);
  assert.equal(g.reach.stations['new-canaan'].pressure, 0, 'safe stations stay put');
  const p = st.pressure;
  Reach.onContractResolved(g, { origin: 'hollow-drift', destination: 'blackline-expanse', type: 'Escort' }, 'SUCCESS');
  assert.equal(st.pressure, Math.min(REACH_RULES.pressureCeiling, p + REACH_RULES.escortLift));
  assert.ok(g.securityOf('blackline-expanse') >= 5);
});

test('RE7 storms and customs crackdowns add a day to the voyage', () => {
  const g = newTestGame();
  const base = g.laneDays(systemById['new-canaan'], systemById['kejik-gate']);
  const normal = g.voyageDaysFor('kejik-gate', base);
  Reach.forceCondition(g, 'lane-storm', Reach.laneKey('new-canaan', 'kejik-gate'));
  assert.equal(g.voyageDaysFor('kejik-gate', base), normal + 1);
  Reach.forceCondition(g, 'customs-crackdown', 'kejik-gate');
  assert.equal(g.voyageDaysFor('kejik-gate', base), normal + 2);
  const r = g.travel('kejik-gate');
  assert.ok(r.ok, r.message);
  assert.equal(g.ship.travelPlan.totalDays, normal + 2);
});

test('RE8 the save validator cleans a damaged Reach; old saves get a fresh one', () => {
  const g = newTestGame();
  Reach.forceCondition(g, 'blockade', Reach.laneKey('new-canaan', 'kejik-gate'));
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  raw.reach.stations['new-canaan'].standing = 500;
  raw.reach.stations['nowhere'] = { standing: 1, pressure: 0 };
  raw.reach.conditions.push({ id: 'RC-9', type: 'dragons', station: 'new-canaan', until: 99 });
  raw.reach.conditions.push({ id: 'RC-10', type: 'blockade', lane: Reach.laneKey('vesta-ring', 'new-canaan'), until: 99 });
  raw.reach.rival.strength = 'lots';
  raw.reach.rival.relation = -900;
  raw.reach.news.push(null);
  const { repairs } = validateSave(raw);
  assert.ok(repairs.some((r) => /conditions/.test(r)));
  const loaded = GameSession.fromSave(raw);
  assert.equal(loaded.standingAt('new-canaan'), 100);
  assert.equal(loaded.reach.conditions.length, 1, 'unknown types and a second blockade dropped');
  assert.equal(loaded.reach.rival.relation, -100);
  assert.ok(!('nowhere' in loaded.reach.stations));
  assert.deepEqual(reachInvariants(loaded), []);

  const old = JSON.parse(JSON.stringify(g.toSave()));
  delete old.reach;
  const fresh = GameSession.fromSave(old);
  assert.equal(fresh.reach.rival.status, 'active');
  assert.equal(fresh.standingAt('new-canaan'), REACH_RULES.homeStanding);
  const junk = JSON.parse(JSON.stringify(g.toSave()));
  junk.reach = 'junk';
  assert.ok(validateSave(junk).repairs.some((r) => /Reach/.test(r)));
  assert.equal(GameSession.fromSave(junk).reach.conditions.length, 0);
});

test('RE9 the Reach round-trips through a save and keeps changing the same way', () => {
  const g = newTestGame({ seed: 4242 });
  play(g, 90);
  Reach.forceCondition(g, 'boom', 'vesta-ring');
  const copy = roundTrip(g);
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
  play(g, 60);
  play(copy, 60);
  assert.deepEqual(strip(copy.toSave()).reach, strip(g.toSave()).reach);
  assert.deepEqual(reachInvariants(g), []);
  assert.ok(g.reach.news.length > 1);
});

test('RE10 a long bot career keeps the Reach and Marrow Line in range', () => {
  const g = newTestGame({ seed: 99, shipId: 'old-freighter' });
  const bot = new AutoplayBot({ snapshot: g.toSave(), seed: 5 });
  const report = bot.run(300);
  assert.deepEqual(report.invariantFailures.map((f) => `${f.day}: ${f.reasons.join('; ')}`), []);
  assert.ok(bot.session.reach.news.length > 3);
  assert.deepEqual(reachInvariants(bot.session), []);
});

// -------------------------------------------------------------- regions
// A company docked at Kejik Gate with the money and name for a licence.
function atTheGate({ licence = true } = {}) {
  const g = newTestGame();
  g.ship.location = 'kejik-gate';
  g.reputation = 40;
  g.company.cash = 60000;
  g.contractBoard.refreshContracts(g.day, 'kejik-gate', { reputation: g.reputation, world: Reach.contractWorld(g) });
  if (licence) assert.ok(g.buyGateLicence().ok);
  return g;
}

test('RG1 both original regions still have six stations and the Kejik crossing takes a day', () => {
  assert.equal(systemsIn('reach').length, 6);
  assert.equal(systemsIn('shoals').length, 6);
  assert.ok(Regions.isGateLane('kejik-gate', 'lantern-gate'));
  assert.equal(laneDays(systemById['kejik-gate'], systemById['lantern-gate']), 1);
  // Every Shoals station can be reached from New Canaan through the gate.
  const seen = new Set(['new-canaan']);
  const queue = ['new-canaan'];
  while (queue.length) systemById[queue.shift()].connectedSystems.forEach((n) => { if (!seen.has(n)) { seen.add(n); queue.push(n); } });
  assert.equal(seen.size, systems.length);
});

test('RG2 without a licence the gate is closed to travel, contracts and the board', () => {
  const g = atTheGate({ licence: false });
  const r = g.travel('lantern-gate');
  assert.equal(r.ok, false);
  assert.match(r.message, /transit licence/);
  assert.ok(!Reach.openNeighbours(g, 'kejik-gate').includes('lantern-gate'));
  assert.ok(g.contractBoard.contracts.every((c) => systemById[c.destination].region === 'reach'));
  const job = { ...g.contractBoard.contracts[0], destination: 'lantern-gate' };
  assert.match(g.getContractBlocker(job), /transit licence/);
});

test('RG3 the licence needs the gate office, a name and the money; then it covers the company', () => {
  const g = newTestGame();
  g.company.cash = 60000;
  assert.match(g.getLicenceBlocker(), /sold at/);
  g.ship.location = 'kejik-gate';
  g.reputation = 10;
  assert.match(g.getLicenceBlocker(), /reputation/);
  g.reputation = 40;
  g.company.cash = 1000;
  assert.match(g.getLicenceBlocker(), /costs/);
  g.company.cash = 60000;
  assert.ok(g.buyGateLicence().ok);
  assert.equal(g.company.cash, 60000 - GATE_RULES.licencePrice);
  assert.equal(g.buyGateLicence().ok, false, 'one licence is enough');
  assert.deepEqual(roundTrip(g).gateLicence, { day: g.day });
});

test('RG4 a licensed jump pays the toll, takes a day and lands in the Shoals', () => {
  const g = atTheGate();
  const cash = g.company.cash;
  const toll = Regions.gateToll(g.ship);
  assert.equal(g.gateTollTo('lantern-gate'), toll);
  assert.equal(g.gateTollTo('hollow-drift'), 0);
  const r = g.travel('lantern-gate');
  assert.ok(r.ok, r.message);
  assert.match(r.message, /Gate toll/);
  assert.equal(g.company.cash, cash - toll);
  assert.equal(g.region, 'shoals');
  play(g, g.ship.travelPlan.daysRemaining);
  assert.equal(g.ship.location, 'lantern-gate');
  assert.equal(g.stats.gateJumps, 1);
  assert.ok(g.contractBoard.contracts.length >= 3);
  assert.ok(g.contractBoard.contracts.every((c) => c.origin === 'lantern-gate'));
  assert.ok(g.company.availableCrew.length > 0, 'recruits beyond the gate');
});

test('RG5 the Shoals pay 15% more, start you as a stranger, and Marrow Line is barely there', () => {
  const g = newTestGame();
  assert.equal(g.standingAt('halvorsen-deep'), REGIONS.shoals.startStanding);
  assert.equal(g.standingAt('lantern-gate'), GATE_RULES.shoalsGateStanding);
  g.reach.stations['halvorsen-deep'].standing = 50;
  g.reach.stations['new-canaan'].standing = 50;
  // Faction standing is its own modifier (v3.5): hold it at neutral here.
  g.factions.standing.consortium = 50;
  g.factions.standing.union = 50;
  const w = Reach.contractWorld(g);
  assert.ok(Math.abs(w.pay('halvorsen-deep', 'copperhead', 'Freight').mult - 1.15) < 1e-9);
  assert.ok(Math.abs(w.pay('new-canaan', 'vesta-ring', 'Freight').mult - 1) < 1e-9);
  assert.ok(g.rivalShareAt('copperhead') < g.rivalShareAt('vesta-ring') / 2);
  // A save from before v2.6 gets the Shoals stations with stranger standing.
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  ['lantern-gate', 'halvorsen-deep', 'saltmarsh', 'copperhead', 'pale-reef', 'wrens-edge'].forEach((id) => delete raw.reach.stations[id]);
  delete raw.gateLicence;
  const old = GameSession.fromSave(raw);
  assert.equal(old.standingAt('saltmarsh'), REGIONS.shoals.startStanding);
  assert.equal(old.hasGateLicence(), false);
});

test('RG6 ore strikes only hit the Shoals; Shoals events only happen beyond the gate', () => {
  const g = newTestGame();
  for (let i = 0; i < 6; i += 1) {
    const c = Reach.forceCondition(g, 'ore-strike');
    if (c) assert.equal(systemById[c.station].region, 'shoals');
  }
  const shoalsEvents = ['consortium-inspection', 'saltmarsh-fever', 'reef-names', 'claim-jumpers'];
  const conds = Object.fromEntries(EVENTS.filter((e) => shoalsEvents.includes(e.id)).map((e) => [e.id, e.condition]));
  const h = newTestGame();
  shoalsEvents.forEach((id) => assert.equal(conds[id](h), false, `${id} in the Reach`));
  h.ship.location = 'copperhead';
  assert.equal(conds['claim-jumpers'](h), true);
  assert.equal(conds['saltmarsh-fever'](h), true);
  // Each Shoals event resolves cleanly with every option.
  shoalsEvents.forEach((id) => {
    const ev = EVENTS.find((e) => e.id === id);
    ev.options.forEach((_, i) => {
      const k = newTestGame();
      k.company.cash = 20000;
      k.ship.location = 'copperhead';
      startEvent(k, id);
      if (k.pendingEvent.options[i].disabledReason) return;
      const r = k.chooseEventOption(i);
      assert.ok(r.ok, `${id}/${i}: ${r.message}`);
      assert.doesNotMatch(JSON.stringify(k.lastEventResult ?? {}), /undefined|NaN/, `${id}/${i}`);
    });
  });
});

test('RG7 a fleet ship crosses the gate on orders only with a licence, and pays its toll', () => {
  const { g, e } = fleetGame();
  g.ship.location = e.ship.location = 'kejik-gate';
  const refused = g.setFleetOrder(e.id, 'sendTo', 'halvorsen-deep');
  assert.equal(refused.ok, false);
  assert.match(refused.message, /licence/);
  g.reputation = 40;
  assert.ok(g.buyGateLicence().ok);
  assert.ok(g.setFleetOrder(e.id, 'sendTo', 'halvorsen-deep').ok);
  const costs = e.totals.costs;
  play(g, 12);
  assert.equal(e.ship.location, 'halvorsen-deep');
  assert.ok(e.totals.costs - costs >= Regions.gateToll(e.ship), 'toll on the fleet books');
  assert.deepEqual(fleetInvariants(g), []);
});

test('RG8 the validator drops a damaged licence; a bot career in the Shoals keeps every rule', () => {
  const g = atTheGate();
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  raw.gateLicence = 'yes';
  assert.ok(validateSave(raw).repairs.some((r) => /licence/.test(r)));
  assert.equal(GameSession.fromSave(raw).hasGateLicence(), false);
  g.travel('lantern-gate');
  play(g, 2);
  assert.equal(g.region, 'shoals');
  // Test-only: take the licence away so the bot has to make a living in the Shoals.
  g.gateLicence = null;
  const bot = new AutoplayBot({ snapshot: g.toSave(), seed: 11 });
  const report = bot.run(240);
  assert.deepEqual(report.invariantFailures.map((f) => `${f.day}: ${f.reasons.join('; ')}`), []);
  assert.equal(bot.session.region, 'shoals');
  assert.ok(report.missionsSucceeded >= 8, `${report.missionsSucceeded} jobs`);
  const visited = new Set(bot.session.company.eventLog.join(' ').match(/Halvorsen|Saltmarsh|Copperhead|Pale Reef|Wren's Edge/g) ?? []);
  assert.ok(visited.size >= 3, `visited ${[...visited]}`);
});

// ------------------------------------------------------------ v2.7 officers and characters
const peopleInvariants = (g) => runInvariantChecks({ day: g.day, company: g.company, ship: g.ship, systemsById: systemById, contracts: g.contractBoard.contracts, session: g, phase: 'IDLE' });
// Signs a written character straight onto the flagship (test shortcut).
function signOn(g, id) {
  const c = Characters.makeCandidate(CHARACTER_BY_ID[id]);
  g.company.addCrewMember(c);
  Characters.onHired(g, c);
  g.ship.crewCount = g.company.crew.length;
  return c;
}
const hand = (g, attrs = {}) => {
  const names = new Set([...g.company.crew.map(({ name }) => name), ...g.formerCrewNames()]);
  let number = g.company.crew.length;
  while (names.has(`Hand ${number}`)) number += 1;
  const c = new CrewMember({ name: `Hand ${number}`, attributes: { command: 50, navigation: 50, engineering: 50, tactical: 50, ...attrs } });
  g.company.addCrewMember(c);
  c.joinedDay = g.day;
  g.ship.crewCount = g.company.crew.length;
  return c;
};

test('CH1 an officer\'s effect grows with skill and rank, and stops when they are off duty', () => {
  const g = newTestGame();
  const c = hand(g, { navigation: 85 });
  c.post = 'pilot';
  assert.equal(Officers.rankOf(c).id, 'acting');
  assert.equal(Officers.officerEffects(c).speedMult, 1.03);
  c.postDays = { pilot: 20 };
  c.dutyCredits.pilot = 8;
  assert.equal(Officers.rankOf(c).id, 'seasoned');
  assert.equal(Officers.officerEffects(c).speedMult, 1.06);
  c.postDays = { pilot: 120 };
  c.dutyCredits.pilot = 32;
  assert.equal(Officers.rankOf(c).id, 'veteran');
  assert.ok(Officers.officerEffects(c).speedMult > 1.08 && Officers.officerEffects(c).fuelUseMult < 0.9);
  c.attributes.navigation = 45;
  assert.deepEqual(Officers.officerEffects(c), {}, 'too green to help');
  c.attributes.navigation = 85;
  c.injuredDays = 3;
  assert.deepEqual(Officers.officerEffects(c), {}, 'off duty');
});

test('CH2 one officer per post, one post each, never the captain; the ship feels it', () => {
  const g = newTestGame();
  const a = hand(g, { navigation: 80 });
  const b = hand(g, { navigation: 70 });
  const ia = g.company.crew.indexOf(a);
  const ib = g.company.crew.indexOf(b);
  const before = g.mod('fuelUseMult');
  assert.equal(g.setPost(ia, 'pilot').ok, true);
  assert.ok(g.mod('fuelUseMult') < before, 'pilot saves fuel');
  assert.ok(describeModifierSources(g).some((r) => /Acting Pilot: Hand/.test(r.source)));
  assert.match(g.setPost(ib, 'pilot').message, /replacing/);
  assert.equal(a.post, null);
  assert.equal(b.post, 'pilot');
  assert.equal(g.setPost(ib, 'engineer').ok, true);
  assert.equal(b.post, 'engineer', 'one post at a time');
  assert.equal(g.setPost(g.company.crew.indexOf(g.ship.captain), 'security').ok, false);
  assert.equal(g.setPost(ia, 'admiral').ok, false);
  g.setPost(ia, 'security');
  g.assignCaptain(ia);
  assert.equal(a.post, null, 'taking the chair gives up the post');
  assert.deepEqual(peopleInvariants(g), []);
});

test('CH3 time and duty credits bring rank; a seasoned officer teaches the weakest hand their skill', () => {
  const g = newTestGame();
  g.company.cash = 150000;
  const officer = hand(g, { engineering: 82 });
  officer.level = 4;
  const learner = hand(g, { engineering: 20 });
  g.setPost(g.company.crew.indexOf(officer), 'engineer');
  officer.postDays = { engineer: 19 };
  officer.dutyCredits.engineer = 8;
  const xp0 = learner.experience;
  const eng0 = learner.attributes.engineering;
  quietDays(g, 1);
  assert.equal(Officers.rankOf(officer).id, 'seasoned');
  assert.ok(officer.milestones?.[0]?.includes('Seasoned Chief Engineer'));
  quietDays(g, 80);
  assert.equal(officer.apprentice, learner.name);
  assert.ok(learner.experience > xp0 || learner.level > 1, 'apprentice gains XP');
  assert.ok(learner.attributes.engineering > eng0, 'and grows in engineering');
  assert.ok(Officers.potentialKnown(g, learner));
});

test('CH4 written characters wait at their own station, only from their day, and only once', () => {
  const g = newTestGame();
  g.ship.location = 'arclight-yard';
  g.generateRecruitmentPool();
  const pool = g.company.availableCrew;
  assert.equal(pool.length, 5);
  assert.equal(pool[0].characterId, 'teo');
  assert.ok(pool[0].pitch.length > 20);
  g.ship.location = 'kejik-gate';
  g.day = 5;
  g.generateRecruitmentPool();
  assert.ok(!g.company.availableCrew.some((c) => c.characterId === 'juno'), 'Juno is not there yet');
  assert.ok(g.company.availableCrew.some((c) => c.characterId === 'remy'), 'Remy is at the old service post');
  g.day = 8;
  g.generateRecruitmentPool();
  assert.equal(g.company.availableCrew.filter((c) => c.characterId === 'juno').length, 1);
  g.company.cash = 50000;
  const i = g.company.availableCrew.findIndex((c) => c.characterId === 'juno');
  assert.equal(g.hireCrew(i).ok, true);
  assert.equal(g.characters.juno.status, 'aboard');
  assert.equal(Characters.crewOf(g, 'juno').joinedDay, 8);
  g.generateRecruitmentPool();
  assert.ok(!g.company.availableCrew.some((c) => c.characterId === 'juno'));
  assert.ok(!g.company.availableCrew.some((c) => c.name === 'Juno Okafor'), 'no random namesake');
  assert.deepEqual(peopleInvariants(g), []);
});

test('CH5 story beats come in order, wait their turn, skip what didn\'t happen, and can come back', () => {
  const g = newTestGame();
  signOn(g, 'teo');
  assert.equal(Characters.dueBeat(g, 'docked'), null);
  g.day += 25;
  assert.equal(Characters.dueBeat(g, 'transit'), 'teo-watch');
  assert.equal(Characters.dueBeat(g, 'docked'), null, 'the next beat waits');
  g.day += 40;
  assert.equal(Characters.dueBeat(g, 'transit'), null, 'the clinic beat is docked-only');
  assert.equal(Characters.dueBeat(g, 'docked'), 'teo-clinic');
  // Juno's last beat only happens if she was cleared.
  g.characters.teo.stage = 3;
  signOn(g, 'juno');
  g.characters.juno.stage = 2;
  g.day += 100;
  assert.equal(Characters.dueBeat(g, 'docked'), null);
  assert.equal(g.characters.juno.stage, 3, 'skipped');
  // Hask's search comes back if you say not now.
  signOn(g, 'hask');
  g.characters.hask.stage = 1;
  g.characters.hask.lastBeatDay = g.day - 30;
  g.ship.location = 'pale-reef';
  assert.equal(Characters.dueBeat(g, 'docked'), 'hask-reef');
  startEvent(g, 'hask-reef');
  assert.equal(g.chooseEventOption(1).ok, true);
  assert.equal(g.characters.hask.stage, 1, 'back to waiting');
});

test('CH6 every character event and option resolves cleanly, success and failure alike', () => {
  const ids = Object.keys(CHARACTER_BY_ID).filter((id) => !id.startsWith('outer-'));
  let resolved = 0;
  CHARACTER_EVENTS.forEach((ev) => ev.options.forEach((opt, i) => {
    for (let seed = 1; seed <= (opt.check ? 6 : 1); seed += 1) {
      const g = newTestGame({ seed });
      g.company.cash = 60000;
      (ev.participant ? [ev.participant] : ids).forEach((id) => signOn(g, id));
      g.ship.location = ev.id.startsWith('hask-reef') ? 'pale-reef' : g.ship.location;
      startEvent(g, ev.id);
      const p = g.pendingEvent;
      assert.ok(!/undefined|NaN/.test(p.text + p.title), `${ev.id} text`);
      if (p.options[i].disabledReason) continue;
      const r = g.chooseEventOption(i);
      assert.equal(r.ok, true, `${ev.id}[${i}]`);
      assert.ok(!/undefined|NaN/.test(r.message), `${ev.id}[${i}]: ${r.message}`);
      assert.ok(Number.isFinite(g.company.cash));
      g.company.crew.forEach((c) => Object.values(c.attributes).forEach((v) => assert.ok(Number.isFinite(v), `${c.name} attr`)));
      g.reconcileCharacters();
      assert.deepEqual(peopleInvariants(g).filter((f) => !/max crew/.test(f)), [], `${ev.id}[${i}]`);
      resolved += 1;
    }
  }));
  assert.ok(CHARACTER_EVENTS.length >= 15 && resolved > 60, `${resolved}`);
});

test('CH7 a character who leaves is gone for good; one you let go ends their story', () => {
  const g = newTestGame();
  const juno = signOn(g, 'juno');
  g.setPost(g.company.crew.indexOf(juno), 'pilot');
  startEvent(g, 'juno-wings');
  g.chooseEventOption(0);
  assert.equal(Characters.crewOf(g, 'juno'), null);
  assert.equal(g.characters.juno.status, 'left');
  assert.equal(juno.post, null);
  assert.ok(Characters.storyFinished(g, 'juno'));
  g.ship.location = 'kejik-gate';
  g.generateRecruitmentPool();
  assert.ok(!g.company.availableCrew.some((c) => c.characterId === 'juno'), 'she does not come back');
  const teo = signOn(g, 'teo');
  g.dismissCrew(g.company.crew.indexOf(teo));
  quietDays(g, 1);
  assert.equal(g.characters.teo.status, 'left');
  assert.deepEqual(peopleInvariants(g), []);
});

test('CH8 a company perk from a story adds its effect for good', () => {
  const g = newTestGame();
  const before = g.mod('success_Survey');
  signOn(g, 'hask');
  g.ship.location = 'pale-reef';
  for (let seed = 1; seed < 40 && !g.perks.includes('hask-charts'); seed += 1) {
    g.rng.setState({ seed, state: seed });
    startEvent(g, 'hask-reef');
    g.chooseEventOption(0);
  }
  assert.ok(g.perks.includes('hask-charts'));
  assert.equal(g.mod('success_Survey'), before + PERKS['hask-charts'].effects.success_Survey);
  assert.ok(describeModifierSources(g).some((r) => r.source === PERKS['hask-charts'].name));
  assert.deepEqual(roundTrip(g).perks, ['hask-charts']);
});

test('CH9 posts and stories save exactly; the validator repairs damaged ones', () => {
  const g = newTestGame();
  const teo = signOn(g, 'teo');
  g.setPost(g.company.crew.indexOf(teo), 'engineer');
  quietDays(g, 30);
  assert.deepEqual(strip(roundTrip(g).toSave()), strip(g.toSave()));
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  const crew = raw.company.crew;
  crew[0].post = 'admiral';
  crew[raw.ships[0].captainIndex].post = 'pilot';
  crew[1].post = 'engineer';
  crew[2].characterId = 'teo';
  raw.characters.teo.stage = 'lots';
  raw.characters.ghost = { stage: 1 };
  raw.perks = ['hask-charts', 'free-money', 'hask-charts'];
  const { repairs } = validateSave(raw);
  assert.ok(repairs.length >= 3, repairs.join('; '));
  const loaded = GameSession.fromSave(raw);
  assert.deepEqual(loaded.perks, ['hask-charts']);
  assert.equal(loaded.characters.ghost, undefined);
  assert.equal(loaded.characters.teo.stage, 0);
  assert.deepEqual(peopleInvariants(loaded), []);
});

test('CH10 fleet ships have officers too; their stories pause until they come home', () => {
  const { g, e } = fleetGame();
  const best = e.crew.findIndex((c) => c !== e.ship.captain);
  if (best < 0) { assert.ok(g.hireToFleet(e.id, 0).ok); }
  const i = e.crew.findIndex((c) => c !== e.ship.captain);
  assert.equal(g.setFleetPost(e.id, i, 'security').ok, true);
  assert.equal(g.setFleetPost(e.id, e.crew.indexOf(e.ship.captain), 'pilot').ok, false);
  const before = e.crew[i].postDays.security ?? 0;
  quietDays(g, 3);
  if (e.crew[i]?.post) assert.ok(e.crew[i].postDays.security > before);
  const nadia = Characters.makeCandidate(CHARACTER_BY_ID.nadia);
  e.crew.push(nadia);
  Characters.onHired(g, nadia);
  g.characters.nadia.lastBeatDay -= 200;
  assert.equal(Characters.dueBeat(g, 'docked'), null, 'no beats on a fleet ship');
  assert.deepEqual(fleetInvariants(g).filter((f) => !/max crew/.test(f)), [], fleetInvariants(g).join('; '));
});

test('CH11 a bot career with characters aboard keeps every rule and moves their stories on', () => {
  const g = newTestGame({ seed: 31 });
  ['teo', 'pip'].forEach((id) => signOn(g, id));
  const bot = new AutoplayBot({ snapshot: g.toSave(), seed: 31 });
  const report = bot.run(300);
  assert.deepEqual(report.invariantFailures.map((f) => `${f.day}: ${f.reasons.join('; ')}`), []);
  const s = bot.session;
  assert.ok(Object.values(s.characters).some((st) => st.stage >= 2), JSON.stringify(s.characters));
  assert.ok(s.company.crew.filter((c) => c.post).length >= 2, 'posts filled');
  assert.ok(computeCareer(s).lines.length >= 6);
});

// ------------------------------------------------------------ v2.8 growth by doing
const jobOf = (g, type) => ({ ...g.contractBoard.contracts[0], id: 'T1', type, origin: g.ship.location, destination: g.ship.location, advance: 0, requires: {} });
function finishJob(g, type, result) {
  g.ship.activeContract = jobOf(g, type);
  g.resolveContract(result);
}

test('GR1 practice becomes skill, slower the better someone is, and stops at their potential', () => {
  const g = newTestGame();
  const c = hand(g, { navigation: 40 });
  c.hiddenPotential = 50;
  assert.equal(Growth.skillCeiling(c), 78);
  assert.equal(Growth.practise(g, c, 'navigation', 12), 1);
  assert.equal(c.attributes.navigation, 41);
  assert.ok(Growth.practiceCost(85) > Growth.practiceCost(70) && Growth.practiceCost(70) > Growth.practiceCost(40));
  c.attributes.navigation = 77;
  Growth.practise(g, c, 'navigation', 500);
  assert.equal(c.attributes.navigation, 78, 'stops at the ceiling');
  assert.equal(Growth.practise(g, c, 'navigation', 100), 0);
  assert.equal(Growth.practise(g, c, 'charisma', 100), 0, 'only working skills');
});

test('GR2 doing the job teaches it: the decider, the officer on the job and the captain all learn', () => {
  const g = newTestGame();
  const pilot = hand(g, { navigation: 70 });
  g.company.crew.forEach((c) => { if (c !== pilot && c.attributes.navigation > 60) c.attributes.navigation = 40; });
  g.setPost(g.company.crew.indexOf(pilot), 'pilot');
  const cap = g.ship.captain;
  finishJob(g, 'Survey', 'SUCCESS');
  assert.ok(pilot.practice.navigation >= 5 + 2 - 0.01, `pilot practice ${JSON.stringify(pilot.practice)}`);
  assert.ok((cap.practice?.command ?? 0) >= 3 || cap.attributes.command >= Growth.skillCeiling(cap), 'captain learns leadership');
  assert.equal(pilot.record.decidedWins.navigation, 1);
  for (let i = 0; i < 5; i += 1) finishJob(g, 'Survey', 'SUCCESS');
  assert.equal(pilot.specialties.Survey, 1);
  assert.ok(pilot.milestones.some((m) => /Surveyor/.test(m)));
  const before = g.mod('success_Survey');
  pilot.specialties.Survey = 2;
  assert.equal(g.mod('success_Survey'), before + 3);
  assert.ok(describeModifierSources(g).some((r) => /Master Surveyor/.test(r.source)));
  finishJob(g, 'Freight', 'FAILURE');
  assert.equal(pilot.record.rough, 1, 'bad jobs are remembered too');
});

test('GR3 whoever makes an event\'s skill check learns from it, pass or fail', () => {
  const g = newTestGame();
  startEvent(g, 'crew-dispute');
  const i = g.pendingEvent.options.findIndex((o) => o.check);
  const ev = EVENTS.find((e) => e.id === 'crew-dispute');
  const skill = ev.options[i].check.skill;
  const who = g.company.crew.find((c) => c.name === g.pendingEvent.options[i].check.who);
  const p0 = who.practice?.[skill] ?? 0;
  const a0 = who.attributes[skill];
  g.chooseEventOption(i);
  assert.ok((who.practice?.[skill] ?? 0) > p0 || who.attributes[skill] > a0 || a0 >= Growth.skillCeiling(who));
});

test('GR4 officers practise every day, more in flight; time and hard knocks earn traits', () => {
  const g = newTestGame();
  const eng = hand(g, { engineering: 60 });
  eng.post = 'engineer';
  Growth.dailyGrowth(g, g.company.crew, g.ship, false);
  const port = eng.practice.engineering;
  Growth.dailyGrowth(g, g.company.crew, g.ship, true);
  assert.ok(eng.practice.engineering - port > port, 'a flight day teaches more than a port day');
  eng.traits = ['Claustrophobic'];
  eng.record.flightDays = 449;
  Growth.dailyGrowth(g, g.company.crew, g.ship, true);
  assert.ok(eng.traits.includes('Calm') && !eng.traits.includes('Claustrophobic'), eng.traits.join(','));
  const tough = hand(g);
  for (let k = 0; k < 3; k += 1) { g.injureCrew(tough, 1); tough.injuredDays = 0; }
  Growth.earnTraits(g, tough);
  assert.ok(tough.traits.includes('Hard to Kill'));
  const before = tough.traits.length;
  Growth.earnTraits(g, tough);
  assert.equal(tough.traits.length, before, 'earned once');
});

test('GR5 levelling up never takes a skill past what someone could become', () => {
  const c = new CrewMember({ name: 'Low Ceiling', attributes: { command: 50, navigation: 68, engineering: 50, tactical: 50 }, rolePreference: 'navigation', hiddenPotential: 20 });
  assert.equal(Math.round(55 + 0.45 * 20), 64);
  c.gainExperience(5400, new RNG(3));
  assert.ok(c.level < MAX_LEVEL, 'senior levels take longer than v3.6.30');
  c.gainExperience(5000, new RNG(3));
  assert.equal(c.level, MAX_LEVEL);
  assert.equal(c.attributes.navigation, 68, 'already past their ceiling: no more growth');
  const high = new CrewMember({ name: 'High Ceiling', attributes: { command: 50, navigation: 60, engineering: 50, tactical: 50 }, rolePreference: 'navigation', hiddenPotential: 95 });
  high.gainExperience(5400, new RNG(3));
  assert.ok(high.attributes.navigation > 70);
});

test('GR6 role ratings and market value follow skill, level and specialties', () => {
  const juno = Characters.makeCandidate(CHARACTER_BY_ID.juno);
  assert.equal(Growth.bestRole(juno).id, 'pilot');
  assert.equal(Growth.bestRole(juno).rating, 63);
  const v0 = Growth.marketWage(juno);
  juno.attributes.navigation = 80;
  assert.ok(Growth.marketWage(juno) > v0 + 60);
  juno.specialties = { Survey: 2 };
  assert.ok(Growth.marketWage(juno) >= v0 + 60 + 16);
  juno.level = 6;
  assert.ok(Growth.roleRatings(juno).find((r) => r.id === 'pilot').rating > 80);
  assert.equal(Growth.valueLabel(juno), 'A bargain');
});

test('GR7 people worth more than they\'re paid ask for a raise; say no too often and they leave', () => {
  const g = newTestGame();
  const ace = hand(g, { navigation: 88 });
  ace.wage = 120; ace.baseWage = 120; ace.joinedDay = g.day - 61;
  Growth.checkRaises(g);
  assert.ok(ace.raiseAsk && ace.raiseAsk.amount > 120);
  assert.ok(!g.founder.raiseAsk);
  const i = g.company.crew.indexOf(ace);
  const m0 = ace.morale;
  assert.equal(g.answerRaise(i, true).ok, true);
  assert.ok(ace.wage > 120 && ace.morale > m0);
  const agreed = ace.wage;
  ace.gainExperience(ace.level * 120, g.rng);
  assert.ok(ace.wage > agreed, 'level raises build on the new pay');
  // Refusals.
  const cheap = hand(g, { engineering: 90 });
  cheap.wage = 110; cheap.baseWage = 110; cheap.joinedDay = 1;
  for (let k = 0; k < 3 && g.company.crew.includes(cheap); k += 1) {
    cheap.raiseAsk = { day: g.day, amount: 200 };
    g.answerRaise(g.company.crew.indexOf(cheap), false);
  }
  assert.ok(!g.company.crew.includes(cheap), 'took a better offer');
  // Ignoring a request counts as no.
  const waiting = hand(g);
  waiting.raiseAsk = { day: g.day - 14, amount: 150 };
  const l0 = waiting.loyalty;
  Growth.checkRaises(g);
  assert.equal(waiting.raiseAsk, null);
  assert.ok(waiting.loyalty < l0);
  assert.deepEqual(peopleInvariants(g), []);
});

test('GR8 growth saves exactly, the validator cleans it, and a long career keeps every rule', () => {
  const g = newTestGame();
  const c = hand(g, { navigation: 60 });
  g.setPost(g.company.crew.indexOf(c), 'pilot');
  for (let i = 0; i < 7; i += 1) finishJob(g, 'Survey', 'SUCCESS');
  c.raiseAsk = { day: g.day, amount: 222 };
  assert.deepEqual(strip(roundTrip(g).toSave()), strip(g.toSave()));
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  const rc = raw.company.crew.find((x) => x.name === c.name);
  rc.practice = { navigation: -4, charisma: 9 };
  rc.specialties = { Survey: 7, Knitting: 1 };
  rc.record = { wins: 'many', jobs: [] };
  rc.raiseAsk = { day: 'soon' };
  raw.company.crew[0].raiseAsk = { day: 1, amount: 500 };
  const loaded = GameSession.fromSave(raw);
  const lc = loaded.company.crew.find((x) => x.name === c.name);
  assert.deepEqual(lc.practice, {});
  assert.deepEqual(lc.specialties, { Survey: 2 });
  assert.equal(lc.record.wins, 0);
  assert.equal(lc.raiseAsk, null);
  assert.equal(loaded.founder.raiseAsk, null);
  assert.deepEqual(peopleInvariants(loaded), []);
  const bot = new AutoplayBot({ snapshot: newTestGame({ seed: 8 }).toSave(), seed: 8 });
  const report = bot.run(400);
  assert.deepEqual(report.invariantFailures.map((f) => `${f.day}: ${f.reasons.join('; ')}`), []);
  const crew = bot.session.company.crew;
  assert.ok(crew.some((x) => Object.keys(x.specialties ?? {}).length), 'someone earned a specialty');
  assert.ok(crew.some((x) => (x.record?.decidedWins?.navigation ?? 0) + (x.record?.captainWins ?? 0) > 10));
});

// The UI can't run without a browser, but its modules must at least load:
// this catches duplicate names and syntax errors the engine tests can't see.
const uiLoadErrors = [];
for (const mod of ['../src/ui/UIController.js', '../src/ui/NewGameUI.js', '../src/ui/art.js']) {
  try { await import(mod); } catch (error) { uiLoadErrors.push(`${mod}: ${error.message}`); }
}
// ------------------------------------------------------------ v3.0 new kinds of work
const typesPostedAt = (g, stationId, n = 400) => {
  const seen = new Set();
  for (let i = 0; i < n; i += 1) seen.add(g.contractBoard.generateContract(g.day, systemById[stationId], 50, null).type);
  return seen;
};
const wkInvariants = (g) => runInvariantChecks({ day: g.day, company: g.company, ship: g.ship, systemsById: systemById, contracts: g.contractBoard.contracts, session: g, phase: 'IDLE' });

test('WK1 each kind of work is posted only where it belongs', () => {
  const g = newTestGame();
  const canaan = typesPostedAt(g, 'new-canaan');
  for (const t of ['Smuggling', 'Piracy', 'Bounty Hunt', 'Mining', 'Prospecting']) assert.ok(!canaan.has(t), `${t} posted at New Canaan (security 90)`);
  assert.ok(canaan.has('Scouting') && canaan.has('Scrapping'));
  const wrens = typesPostedAt(g, 'wrens-edge');
  for (const t of ['Smuggling', 'Piracy', 'Bounty Hunt', 'Mining', 'Prospecting', 'Scouting']) assert.ok(wrens.has(t), `${t} never posted at Wren's Edge`);
  const hollow = typesPostedAt(g, 'hollow-drift');
  assert.ok(hollow.has('Mining') && hollow.has('Smuggling') && !hollow.has('Piracy'));
});

test('WK2 mining needs a rig, and the rig makes it pay', () => {
  const g = newTestGame();
  const job = { ...jobOf(g, 'Mining') };
  assert.match(g.getContractBlocker(job) ?? '', /mining rig/i);
  g.ship.location = 'new-canaan';
  g.company.cash = 100000;
  g.ship.modules = [];
  assert.equal(g.buyModule('mining-rig').ok, true);
  assert.ok(!/mining rig/i.test(g.getContractBlocker(job) ?? ''));
  const before = g.ship.compartments.cargoBay;
  const cash = g.company.cash;
  finishJob(g, 'Mining', 'SUCCESS');
  assert.ok(g.company.cash > cash);
  assert.ok(g.ship.compartments.cargoBay <= before, 'mining wears the cargo bay');
  assert.deepEqual(wkInvariants(g), []);
});

test('WK3 combat odds follow combat rating against the threat', () => {
  const g = newTestGame();
  const hunt = { ...jobOf(g, 'Bounty Hunt'), risk: 60 };
  const freight = { ...jobOf(g, 'Freight'), risk: 60 };
  const base = g.getSuccessChance(hunt);
  const freightBase = g.getSuccessChance(freight);
  g.ship.compartments.weaponsBay = 20;
  assert.ok(g.getSuccessChance(hunt) < base, 'damaged guns lower bounty odds');
  assert.equal(g.getSuccessChance(freight), freightBase, 'freight ignores guns');
  g.ship.compartments.weaponsBay = 100;
  g.ship.modules = ['turret-hardpoint'];
  assert.ok(g.getCombatRating() > 0 && g.getCombatParts().guns > 0);
  const q = g.getContractQuote(hunt);
  assert.ok(q.combat && q.combat.threat === Math.round(20 + 60 * 0.6));
  assert.equal(g.getContractQuote(freight).combat, null);
});

test('WK4 prospecting strikes sometimes; scrapping and mining wear the ship', () => {
  const g = newTestGame();
  const rules = CONTRACT_TYPES.Prospecting;
  let strikes = 0;
  for (let i = 0; i < 400; i += 1) if (Work.successBonus(rules, g.rng).mult > 1) strikes += 1;
  assert.ok(strikes > 60 && strikes < 140, `strikes ${strikes}/400`);
  assert.equal(Work.successBonus(CONTRACT_TYPES.Freight, g.rng).mult, 1);
  g.ship.compartments.cargoBay = 90;
  for (let i = 0; i < 10; i += 1) Work.jobWear(g.ship, CONTRACT_TYPES.Mining, g.rng);
  assert.ok(g.ship.compartments.cargoBay < 90);
});

test('WK5 smuggling and piracy pay well, add heat, earn no reputation, and fine you when caught', () => {
  const g = newTestGame();
  g.ship.compartments.weaponsBay = 100;
  const rep = g.reputation;
  finishJob(g, 'Smuggling', 'SUCCESS');
  assert.equal(g.reputation, rep, 'smuggling earns no reputation');
  assert.equal(g.heat, 3);
  finishJob(g, 'Piracy', 'SUCCESS');
  assert.ok(g.reputation < rep, 'piracy costs reputation');
  assert.equal(g.heat, 25);
  assert.equal(g.legalStatus.id, 'suspect');
  const fines = g.stats.fines ?? 0;
  const cash = g.company.cash;
  finishJob(g, 'Smuggling', 'FAILURE');
  assert.ok((g.stats.fines ?? 0) > fines && g.company.cash < cash, 'caught smugglers are fined');
  assert.equal(g.legalStatus.id, 'wanted');
  assert.equal(g.stats.shadowJobs, 3);
  assert.ok(computeCareer(g).lines.some((l) => /wanted/i.test(l.label)));
  assert.ok(CONTRACT_TYPES.Piracy.payMult > CONTRACT_TYPES.Freight.payMult * 1.5);
});

test('WK6 a wanted ship loses respectable work, is fined at safe stations, cools off, and can settle', () => {
  const g = newTestGame();
  g.heat = 50;
  assert.match(g.getContractBlocker(jobOf(g, 'Passenger')) ?? '', /wanted/i);
  assert.ok(!/wanted/i.test(g.getContractBlocker(jobOf(g, 'Freight')) ?? ''));
  const cash = g.company.cash;
  assert.equal(Work.onArrival(g, 'hollow-drift'), null, 'no boarding at a frontier station');
  assert.ok(Work.onArrival(g, 'new-canaan'));
  assert.ok(g.company.cash < cash && g.heat === 35);
  Work.lawDay(g);
  assert.ok(g.heat < 35);
  g.ship.location = 'hollow-drift';
  assert.match(g.getSettleBlocker(), /security 80/);
  g.ship.location = 'new-canaan';
  g.company.cash = 50000;
  const cost = g.getSettleCost();
  assert.equal(g.settleWithPatrol().ok, true);
  assert.equal(g.heat, 0);
  assert.equal(g.company.cash, 50000 - cost);
  assert.equal(g.settleWithPatrol().ok, false);
});

test('WK7 the new events fire on their jobs and resolve cleanly', () => {
  const byType = { 'customs-sweep': 'Smuggling', 'target-turns': 'Bounty Hunt', 'rich-seam': 'Mining', 'hunters-come': 'Freight', 'piracy-witness': 'Freight' };
  for (const [id, type] of Object.entries(byType)) {
    const event = EVENTS.find((e) => e.id === id);
    assert.ok(event, id);
    for (let i = 0; i < event.options.length; i += 1) {
      const g = newTestGame({ seed: 70 + i });
      g.acceptContract(firstAcceptable(g).id);
      g.ship.activeContract = { ...g.ship.activeContract, type };
      g.ship.travelPlan.daysRemaining = Math.max(2, g.ship.travelPlan.daysRemaining);
      g.heat = 45;
      if (event.condition) assert.equal(Boolean(event.condition(g)) || id === 'piracy-witness', true, `${id} condition`);
      startEvent(g, id);
      const view = g.pendingEvent.options[i];
      if (view.disabledReason) continue;
      const r = g.chooseEventOption(i);
      assert.equal(r.ok, true, `${id} option ${i}: ${r.message}`);
      assert.ok(g.heat >= 0 && g.heat <= 100);
    }
  }
});

test('WK8 fleet ships never take shadow work', () => {
  assert.ok(!FOCUS_OPTIONS.includes('Smuggling') && !FOCUS_OPTIONS.includes('Piracy'));
  assert.ok(FOCUS_OPTIONS.includes('Bounty Hunt') && FOCUS_OPTIONS.includes('Scouting'));
  const { g, e: entry } = fleetGame();
  entry.ship.compartments.weaponsBay = 100;
  const view = fleetView(g, entry);
  const offer = (type) => ({ ...jobOf(g, type), destination: 'kejik-gate', risk: 10, payout: 40000, durationDays: 3, requiredCrewMinimum: 1 });
  assert.ok(evaluateOffer(g, entry, view, offer('Freight')), 'a fat freight job is taken');
  for (const type of ['Smuggling', 'Piracy']) assert.equal(evaluateOffer(g, entry, view, offer(type)), null, `${type} accepted by the fleet`);
});

test('WK9 heat saves exactly and the validator repairs it', () => {
  const g = newTestGame();
  g.heat = 42.5;
  play(g, 3);
  const loaded = roundTrip(g);
  assert.equal(loaded.heat, g.heat);
  assert.deepEqual(strip(loaded.toSave()), strip(g.toSave()));
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  raw.heat = 'lots';
  assert.equal(GameSession.fromSave(raw).heat, 0);
  const raw2 = JSON.parse(JSON.stringify(g.toSave()));
  raw2.heat = 900;
  assert.equal(GameSession.fromSave(raw2).heat, 100);
  const raw3 = JSON.parse(JSON.stringify(g.toSave()));
  delete raw3.heat;
  assert.equal(GameSession.fromSave(raw3).heat, 0);
});

test('WK10 careful and reckless bots keep every rule with the new work', () => {
  for (const style of ['careful', 'reckless']) {
    const g = newTestGame({ seed: 31 });
    const bot = new AutoplayBot({ snapshot: g.toSave(), seed: 31, style });
    const report = bot.run(300);
    assert.deepEqual(report.invariantFailures.map((f) => f.reasons).flat(), [], style);
    if (style === 'careful') assert.equal(report.shadowJobs, 0, 'the careful bot stays legal');
  }
});

// ------------------------------------------------------------ v3.1 the derelict start
const drInvariants = (g) => runInvariantChecks({ day: g.day, company: g.company, ship: g.ship, systemsById: systemById, contracts: g.contractBoard.contracts, session: g, phase: 'IDLE' });
// A derelict game with money, docked at Hollow Drift.
function atTheWreck(opts = {}) {
  const g = newDerelictGame(opts);
  g.company.cash = opts.cash ?? 200000;
  return g;
}
// Every part bought and every needed system worked to done.
function allFixed(g, { computer = false } = {}) {
  Object.entries(DERELICT_SYSTEMS).forEach(([k, sys]) => {
    if (!sys.required && !computer) return;
    g.derelict.systems[k] = { parts: true, work: sys.work };
  });
}
const hireParty = (g, n) => { for (let i = 0; i < n; i += 1) { if (!g.company.availableCrew.length) g.generateRecruitmentPool(); const idx = g.company.availableCrew.findIndex((c) => !c.characterId); assert.equal(g.hireToParty(idx).ok, true); } };

test('DR1 the derelict start: you, your best friend, a skiff, no loan and a clock', () => {
  const g = newDerelictGame({ difficulty: 'hard', friend: { name: 'Juniper Vale', pronouns: 'they', specialty: 'pilot' }, skiffName: 'Long Odds' });
  assert.equal(g.scenario, 'derelict');
  assert.equal(g.ship.name, 'Long Odds');
  assert.equal(g.ship.templateId, 'skiff');
  assert.equal(g.ship.maxCrew, 5);
  assert.equal(g.ship.location, DERELICT_RULES.station);
  assert.equal(g.loan.principal, 0);
  assert.equal(g.loan.balance, 0);
  assert.equal(g.company.cash, DERELICT_RULES.startCash.hard);
  assert.equal(g.derelict.status, 'adrift');
  assert.equal(g.derelict.deorbitDay, 1 + DERELICT_RULES.timer.hard);
  assert.equal(g.company.crew.length, 2);
  const friend = g.company.crew.find((c) => c.isPartner);
  assert.equal(friend.name, 'Juniper Vale');
  assert.equal(friend.pronouns, 'they');
  assert.equal(friend.post, 'pilot');
  assert.equal(friend.wage, 0);
  assert.ok(g.company.eventLog.some((l) => /Petrel-class/.test(l)));
  assert.deepEqual(drInvariants(g), []);
  const classic = newTestGame();
  assert.equal(classic.scenario, 'classic');
  assert.equal(classic.derelict, null);
  assert.ok(classic.loan.balance > 0);
});

test('DR2 parts sell at Hollow Drift and, cheaper, at shipyards; nowhere else', () => {
  const g = atTheWreck();
  const full = Derelict.partsPrice(g, 'reactor');
  assert.equal(full, DERELICT_SYSTEMS.reactor.parts);
  assert.equal(g.buyDerelictParts('reactor').ok, true);
  assert.equal(g.derelict.systems.reactor.parts, true);
  assert.equal(g.buyDerelictParts('reactor').ok, false, 'bought twice');
  g.ship.location = 'vesta-ring';
  assert.match(Derelict.partsBlocker(g, 'drive'), /shipyards/);
  g.ship.location = 'new-canaan';
  assert.ok(Derelict.partsPrice(g, 'drive') < DERELICT_SYSTEMS.drive.parts);
  const cash = g.company.cash;
  assert.equal(g.buyDerelictParts('drive').ok, true);
  assert.equal(cash - g.company.cash, Derelict.partsPrice(g, 'drive'));
  g.company.cash = 100;
  assert.match(Derelict.partsBlocker(g, 'lifeSupport'), /Needs/);
});

test('DR3 the work party: hired at the Drift for less, sent across, brought back or let go', () => {
  const g = atTheWreck();
  const c = g.company.availableCrew.find((x) => !x.characterId);
  const idx = g.company.availableCrew.indexOf(c);
  const asked = c.wage;
  assert.equal(g.hireToParty(idx).ok, true);
  assert.ok(g.derelict.crew[0].wage < asked);
  hireParty(g, DERELICT_RULES.partyMax - 1);
  assert.match(Derelict.partyBlocker(g), /bunks/);
  assert.equal(g.releaseFromParty(0).ok, true);
  assert.equal(g.releaseFromParty(0).ok, true);
  // A skiff hand goes across, then comes back.
  g.generateRecruitmentPool();
  g.hireCrew(g.company.availableCrew.findIndex((x) => !x.characterId));
  const hand = g.company.crew.findIndex((x) => !x.isFounder && !x.isPartner);
  assert.equal(g.sendToParty(hand).ok, true);
  assert.equal(g.company.crew.length, 2);
  assert.match(Derelict.sendBlocker(g, g.company.crew[1]), /needs 2 aboard/);
  assert.equal(g.bringAboard(g.derelict.crew.length - 1).ok, true);
  assert.equal(g.company.crew.length, 3);
  // Written characters want to fly, not sit on a wreck.
  const star = Object.assign(Object.create(Object.getPrototypeOf(g.company.availableCrew[0])), g.company.availableCrew[0], { characterId: 'juno' });
  g.company.availableCrew.push(star);
  g.releaseFromParty(0);
  assert.match(g.hireToParty(g.company.availableCrew.length - 1).message, /fly with you/);
  // Away from the Drift nothing moves.
  g.ship.location = 'vesta-ring';
  assert.match(Derelict.partyBlocker(g), /signs on/);
  assert.deepEqual(drInvariants(g), []);
});

test('DR4 work needs parts, goes on while you are away, and the drive buys time once', () => {
  const g = atTheWreck();
  hireParty(g, 3);
  g.ship.location = 'vesta-ring';
  play(g, 3);
  assert.equal(Object.values(g.derelict.systems).reduce((a, v) => a + v.work, 0), 0, 'no parts, no work');
  g.derelict.systems.hullSeals.parts = true;
  g.derelict.systems.drive.parts = true;
  const before = g.derelict.deorbitDay;
  Derelict.derelictDay(g);
  assert.ok(g.derelict.systems.hullSeals.work > 0, 'the party works while you are away');
  for (let i = 0; i < 60 && !Derelict.systemDone(g, 'drive'); i += 1) Derelict.derelictDay(g);
  assert.ok(Derelict.systemDone(g, 'hullSeals') && Derelict.systemDone(g, 'drive'));
  assert.equal(g.derelict.deorbitDay, before + DERELICT_RULES.orbitBoostDays);
  g.derelict.systems.drive.work = 0;
  for (let i = 0; i < 60 && !Derelict.systemDone(g, 'drive'); i += 1) Derelict.derelictDay(g);
  assert.equal(g.derelict.deorbitDay, before + DERELICT_RULES.orbitBoostDays, 'only once');
  // Your own crew helps while you're docked at the Drift.
  const away = Derelict.workforce(g);
  g.ship.location = DERELICT_RULES.station;
  assert.ok(Derelict.workforce(g) > away);
});

test('DR5 the computer gives up its logs; sell the survey suite and half of them go with it', () => {
  const g = atTheWreck();
  hireParty(g, 2);
  g.derelict.systems.computer = { parts: true, work: DERELICT_SYSTEMS.computer.work - 0.5 };
  for (let i = 0; i < 40; i += 1) { g.day += 1; Derelict.derelictDay(g); }
  assert.equal(g.derelict.fragments.length, LOG_FRAGMENTS.length, 'every log, a few days apart');
  assert.ok(g.company.eventLog.some((l) => /Recovered log/.test(l)));
  const h = atTheWreck();
  assert.equal(h.sellDerelictSalvage('surveySuite').ok, true);
  assert.equal(h.sellDerelictSalvage('surveySuite').ok, false);
  hireParty(h, 2);
  h.derelict.systems.computer = { parts: true, work: DERELICT_SYSTEMS.computer.work - 0.5 };
  for (let i = 0; i < 40; i += 1) { h.day += 1; Derelict.derelictDay(h); }
  assert.equal(h.derelict.fragments.length, LOG_FRAGMENTS.filter((f) => f.source === 'computer').length);
});

test('DR6 rescue: she becomes the flagship, the skiff goes in her hangar, and that wins the start', () => {
  const g = atTheWreck();
  assert.match(g.rescueDerelict().message, /Still to repair/);
  allFixed(g);
  assert.match(Derelict.rescueBlocker(g), /8 people/);
  hireParty(g, DERELICT_RULES.crewToFly - g.company.crew.length);
  g.ship.location = 'vesta-ring';
  assert.match(Derelict.rescueBlocker(g), /Dock at/);
  g.ship.location = DERELICT_RULES.station;
  const skiff = g.ship.name;
  const r = g.rescueDerelict();
  assert.equal(r.ok, true, r.message);
  assert.equal(g.status, 'won');
  assert.equal(g.ship.templateId, 'petrel');
  assert.equal(g.ship.maxCrew, 18);
  assert.equal(g.ship.hangar.name, skiff);
  assert.ok(g.ship.quirks.includes('Hangar bay') && g.ship.quirks.includes('Free Fleet survey suite') && g.ship.quirks.includes('Main computer down'));
  assert.equal(g.company.crew.length, DERELICT_RULES.crewToFly);
  assert.equal(g.derelict.crew.length, 0);
  assert.equal(g.ship.captain, g.founder);
  assert.ok(g.stats.payoffCareer?.rescue);
  assert.ok(computeCareer(g).lines.some((l) => /Rescued/.test(l.label)));
  assert.ok(g.getSuccessChance({ ...jobOf(g, 'Survey') }) > 0);
  assert.equal(g.continueFreePlay().ok, true);
  assert.deepEqual(drInvariants(g), []);
  // Restore the computer later, at a yard.
  g.ship.location = 'new-canaan';
  assert.equal(g.restoreDerelictComputer().ok, true);
  assert.ok(g.ship.quirks.includes('Main computer down'));
  assert.equal(g.restoreDerelictComputer().ok, false);
  play(g, DERELICT_RULES.computerDays);
  assert.ok(!g.ship.quirks.includes('Main computer down'));
  // A loan paid off later is not a second win.
  g.loan = { ...g.loan, principal: 1000, balance: 1, paidOffDay: null };
  g.loan.balance = 0;
  g.checkLoanPaidOff();
  assert.equal(g.status, 'freeplay');
});

test('DR7 run out of time and she burns; give up early and she pays more as scrap', () => {
  const g = atTheWreck({ cash: 20000 });
  hireParty(g, 7);
  g.buyDerelictParts('hullSeals');
  const cash = g.company.cash;
  g.day = g.derelict.deorbitDay - 1;
  g.advanceDay();
  while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason));
  assert.equal(g.derelict.status, 'lost');
  assert.equal(g.status, 'freeplay', 'not game over: you keep flying the skiff');
  assert.ok(g.company.crew.length <= g.ship.maxCrew);
  assert.equal(g.derelict.crew.length, 0);
  assert.ok(g.company.cash > cash - 7 * 400, 'scrap paid out');
  assert.deepEqual(drInvariants(g), []);
  const h = atTheWreck();
  h.buyDerelictParts('hullSeals');
  assert.ok(Derelict.scrapValue(h, 'strip') > Derelict.scrapValue(h, 'deorbit'));
  assert.equal(h.stripDerelict().ok, true);
  assert.equal(h.derelict.status, 'scrapped');
  assert.equal(h.buyDerelictParts('reactor').ok, false);
});

test('DR8 your best friend takes no wage, never asks for a raise, never quits and cannot be fired', () => {
  const g = newDerelictGame();
  const i = g.company.crew.findIndex((c) => c.isPartner);
  const f = g.company.crew[i];
  f.morale = 0;
  f.loyalty = 0;
  for (let n = 0; n < 50; n += 1) assert.equal(f.shouldQuit(g.rng), false);
  assert.equal(g.dismissCrew(i).ok, false);
  f.attributes.engineering = 95;
  g.day = 400;
  Growth.checkRaises(g);
  assert.equal(f.raiseAsk ?? null, null);
  f.experience = 99999;
  f.gainExperience?.(0, g.rng);
  assert.equal(f.wage, 0);
});

test('DR9 the derelict saves exactly, and the validator repairs a damaged one', () => {
  const g = atTheWreck();
  hireParty(g, 3);
  g.buyDerelictParts('hullSeals');
  g.sellDerelictSalvage('labStores');
  play(g, 6);
  const loaded = roundTrip(g);
  assert.deepEqual(strip(loaded.toSave()), strip(g.toSave()));
  assert.equal(loaded.derelict.crew.length, 3);
  assert.ok(loaded.derelict.crew[0].effectiveSkill('engineering') > 0, 'party members load as crew');
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  raw.derelict.systems.reactor = { parts: false, work: 999 };
  raw.derelict.systems.hullSeals.work = 999;
  raw.derelict.fragments = ['made-up', 'maint', 'maint'];
  raw.derelict.salvage.surveySuite = 'stolen';
  raw.derelict.crew.push(...Array.from({ length: 10 }, (_, n) => ({ ...raw.derelict.crew[0], name: `Extra ${n}` })));
  raw.scenario = 'nonsense';
  const fixed = GameSession.fromSave(raw);
  assert.equal(fixed.derelict.systems.reactor.work, 0);
  assert.equal(fixed.derelict.systems.hullSeals.work, DERELICT_SYSTEMS.hullSeals.work);
  assert.deepEqual(fixed.derelict.fragments, ['maint']);
  assert.equal(fixed.derelict.salvage.surveySuite, 'aboard');
  assert.equal(fixed.derelict.crew.length, DERELICT_RULES.partyMax);
  assert.equal(fixed.scenario, 'classic');
  const broken = JSON.parse(JSON.stringify(g.toSave()));
  broken.derelict = { status: 'floating' };
  assert.equal(GameSession.fromSave(broken).derelict, null);
  assert.deepEqual(drInvariants(fixed), []);
});

test('DR10 the derelict events resolve; bots play the start and keep every rule', () => {
  for (const id of ['derelict-scavengers', 'derelict-locker']) {
    const event = EVENTS.find((e) => e.id === id);
    for (let i = 0; i < event.options.length; i += 1) {
      const g = atTheWreck();
      hireParty(g, 2);
      g.buyDerelictParts('hullSeals');
      Derelict.derelictDay(g);
      if (id === 'derelict-scavengers') g.ship.location = 'vesta-ring';
      assert.equal(Boolean(event.condition(g)), true, `${id} condition`);
      startEvent(g, id);
      if (g.pendingEvent.options[i].disabledReason) continue;
      assert.equal(g.chooseEventOption(i).ok, true);
      assert.deepEqual(drInvariants(g), []);
    }
  }
  for (const style of ['careful', 'reckless']) {
    const g = newDerelictGame({ seed: 1000, difficulty: 'easy', tiered: true });
    const report = new AutoplayBot({ snapshot: g.toSave(), seed: 5000, style }).run(240);
    assert.deepEqual(report.invariantFailures.map((f) => f.reasons).flat(), [], style);
    assert.match(report.derelict ?? '', /rescued/, `${style} bot rescued her on Easy`);
  }
});

test('DR11 an unpaid work party walks off, best-paid first', () => {
  const g = newDerelictGame({ seed: 41 });
  g.company.cash = 20000;
  assert.ok(g.hireToParty(0).ok); assert.ok(g.hireToParty(0).ok);
  const top = Math.max(...g.derelict.crew.map((c) => c.wage));
  g.company.cash = -50;
  Derelict.derelictDay(g);
  assert.equal(g.derelict.crew.length, 1);
  assert.ok(g.derelict.crew[0].wage <= top);
  g.company.cash = 100;
  Derelict.derelictDay(g);
  assert.equal(g.derelict.crew.length, 1);
});

// ------------------------------------------------- v3.2 courses and action points
const fresh = (seed = 7) => { const g = newTestGame({ seed }); g.company.cash = 80000; return g; };

test('CS1 action points fall on the voyage, never the arrival day of a longer hop', () => {
  assert.deepEqual(Course.pointDays(1), [1]);
  assert.deepEqual(Course.pointDays(2), [1]);
  assert.deepEqual(Course.pointDays(3), [1, 2]);
  assert.deepEqual(Course.pointDays(4), [2, 3]);
  for (let d = 2; d <= 12; d += 1) {
    const days = Course.pointDays(d);
    assert.ok(days.length >= 1 && days.length <= 3, `${d}: count`);
    assert.ok(days.every((x, i) => x >= 1 && x < d && (i === 0 || x > days[i - 1])), `${d}: ${days}`);
  }
});

test('CS2 every lane has named places, and every place has a kind and odds', () => {
  Object.values(systemById).forEach((a) => a.connectedSystems.forEach((b) => {
    const places = Course.lanePlaces(a.id, b);
    assert.ok(places.length >= 1 && !places.includes('open-lane'), `${a.id}>${b}`);
    assert.deepEqual(Course.lanePlaces(b, a.id), [...places].reverse());
  }));
  LANE_PLACES.forEach(([a, b]) => assert.ok(systemById[a].connectedSystems.includes(b), `${a}|${b} is a real lane`));
  Object.entries(PLACES).forEach(([id, p]) => assert.ok(PLACE_KINDS[p.kind], id));
  Object.values(PLACE_KINDS).forEach((k) => Object.keys(k.weights).forEach((t) => assert.ok(ENCOUNTERS[t], t)));
  Object.values(ENCOUNTERS).forEach((e) => assert.ok(!e.event || EVENTS.some((x) => x.id === e.event && x.scripted), e.event));
});

test('CS3 the forecast is a probability: priors with no contacts, sharper with better sensors', () => {
  const pt = { weights: { quiet: 50, pirates: 20, debris: 30 }, readings: [] };
  const prior = Course.forecast(pt);
  assert.ok(Math.abs(prior.reduce((a, f) => a + f.p, 0) - 1) < 1e-9);
  assert.ok(Math.abs(Course.chanceOf(pt, 'pirates') - 0.2) < 1e-9);
  const weak = Course.chanceOf({ ...pt, readings: [{ t: 'pirates', a: 0.55 }] }, 'pirates');
  const strong = Course.chanceOf({ ...pt, readings: [{ t: 'pirates', a: 0.9 }] }, 'pirates');
  const twice = Course.chanceOf({ ...pt, readings: [{ t: 'pirates', a: 0.9 }, { t: 'pirates', a: 0.9 }] }, 'pirates');
  assert.ok(0.2 < weak && weak < strong && strong < twice && twice < 1, `${weak} ${strong} ${twice}`);
  const mixed = Course.forecast({ ...pt, readings: [{ t: 'pirates', a: 0.7 }, { t: 'quiet', a: 0.7 }] });
  assert.ok(Math.abs(mixed.reduce((a, f) => a + f.p, 0) - 1) < 1e-9);
});

test('CS4 forecasts are honest: what they say happens about that often', () => {
  const g = fresh(11);
  const buckets = Array.from({ length: 5 }, () => ({ said: 0, n: 0, hit: 0 }));
  for (let i = 0; i < 1500; i += 1) {
    const pts = Course.buildPoints(g, 'kejik-gate', 'blackline-expanse', 5);
    g.ship.travelPlan = { from: 'kejik-gate', to: 'blackline-expanse', daysRemaining: 5, totalDays: 5, points: pts };
    g.day += 1;
    Course.scanAhead(g);
    pts.forEach((pt) => Course.forecast(pt).forEach((f) => {
      const b = buckets[Math.min(4, Math.floor(f.p * 5))];
      b.said += f.p; b.n += 1; b.hit += f.type === pt.truth ? 1 : 0;
    }));
  }
  g.ship.travelPlan = null;
  buckets.filter((b) => b.n > 200).forEach((b) => assert.ok(Math.abs(b.said / b.n - b.hit / b.n) < 0.06, `said ${(b.said / b.n).toFixed(2)} happened ${(b.hit / b.n).toFixed(2)}`));
});

test('CS5 approaches: going around costs a day and usually misses it; running dark only fools ships', () => {
  let missed = 0; let darkShip = 0; let darkRock = 0;
  for (let seed = 1; seed <= 80; seed += 1) {
    const g = fresh(seed);
    g.travel('kejik-gate');
    const plan = g.ship.travelPlan;
    plan.points[0].truth = 'pirates';
    plan.points[0].approach = 'around';
    const before = plan.totalDays;
    Course.resolvePointsToday(g);
    assert.equal(plan.totalDays, before + 1);
    if (!g.pendingEvent) missed += 1; else g.pendingEvent = null;
    const h = fresh(seed);
    h.travel('kejik-gate');
    const p2 = h.ship.travelPlan.points[0];
    p2.truth = seed % 2 ? 'pirates' : 'debris';
    p2.approach = 'dark';
    Course.resolvePointsToday(h);
    if (!h.pendingEvent) { if (seed % 2) darkShip += 1; else darkRock += 1; }
  }
  assert.ok(missed >= 55, `around missed ${missed}/80`);
  assert.ok(darkShip >= 22, `dark slipped ships ${darkShip}/40`);
  assert.equal(darkRock, 0, 'rocks don\'t care how quiet you are');
  const g = fresh(3);
  g.travel('kejik-gate');
  g.rng.next = () => 0.99;
  Object.assign(g.ship.travelPlan.points[0], { truth: 'patrol', approach: 'dark' });
  const heat = g.heat;
  Course.resolvePointsToday(g);
  assert.ok(g.heat > heat, 'a patrol that spots you running dark wonders why');
});

test('CS6 courses: the quickest open route, refuelling on the way; travel or a contract cancels it', () => {
  const g = fresh(5);
  const plot = g.plotCourse('blackline-expanse');
  assert.ok(plot.ok);
  assert.deepEqual(plot.stops, ['kejik-gate', 'blackline-expanse']);
  g.reach.conditions.push({ type: 'blockade', lane: Reach.laneKey('kejik-gate', 'blackline-expanse'), until: g.day + 30 });
  const detour = g.plotCourse('blackline-expanse');
  assert.ok(detour.ok);
  assert.ok(!detour.legs.some((l) => Reach.laneKey(l.from, l.to) === Reach.laneKey('kejik-gate', 'blackline-expanse')), 'avoids the blockade');
  assert.ok(detour.days >= plot.days);
  g.reach.conditions = g.reach.conditions.filter((c) => c.type !== 'blockade');
  g.ship.fuel = 12;
  assert.equal(g.setCourse('blackline-expanse').ok, true);
  for (let i = 0; i < 30 && (g.ship.travelPlan || g.course); i += 1) {
    if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason));
    g.advanceDay();
    assert.deepEqual(drInvariants(g), []);
  }
  assert.equal(g.ship.location, 'blackline-expanse');
  assert.equal(g.course, null);
  const h = fresh(6);
  h.setCourse('blackline-expanse');
  for (let i = 0; i < 6 && h.ship.travelPlan; i += 1) { if (h.pendingEvent) h.chooseEventOption(h.pendingEvent.options.findIndex((o) => !o.disabledReason)); h.advanceDay(); }
  if (h.course) {
    if (h.pendingEvent) h.chooseEventOption(h.pendingEvent.options.findIndex((o) => !o.disabledReason));
    const c = h.contractBoard.contracts.find((x) => !h.getContractBlocker(x));
    if (c) { h.acceptContract(c.id); assert.equal(h.course, null); }
  }
  const k = fresh(8);
  k.setCourse('blackline-expanse');
  while (k.ship.travelPlan) { if (k.pendingEvent) k.chooseEventOption(k.pendingEvent.options.findIndex((o) => !o.disabledReason)); else k.advanceDay(); }
  if (k.course && !k.pendingEvent) { k.travel('new-canaan'); assert.equal(k.course, null); }
});

test('CS7 action points and courses save exactly; the validator repairs damaged ones', () => {
  const g = fresh(9);
  g.setCourse('blackline-expanse');
  g.setApproach(0, 'dark');
  const loaded = roundTrip(g);
  assert.deepEqual(strip(loaded.toSave()), strip(g.toSave()));
  assert.equal(loaded.ship.travelPlan.points[0].approach, 'dark');
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  const p = raw.ships[0].travelPlan;
  p.points.push({ day: 1, place: 'nowhere', truth: 'pirates', weights: {} }, { day: 99, place: 'the-static', truth: 'ion', weights: { ion: 3, dragons: 9 }, readings: [{ t: 'dragons', a: 5 }, { t: 'ion', a: 0.7 }], approach: 'teleport' });
  raw.course = { to: 'atlantis', stops: ['kejik-gate'] };
  const fixed = GameSession.fromSave(raw);
  const pts = fixed.ship.travelPlan.points;
  assert.ok(pts.every((pt) => PLACES[pt.place] && pt.day <= fixed.ship.travelPlan.totalDays && APPROACHES[pt.approach]));
  assert.ok(pts.every((pt) => pt.readings.every((r) => ENCOUNTERS[r.t] && r.a < 1)));
  assert.equal(fixed.course, null);
  assert.deepEqual(drInvariants(fixed), []);
});

test('CS8 every action-point encounter resolves for every option', () => {
  const ids = Object.values(ENCOUNTERS).map((e) => e.event).filter(Boolean);
  ids.forEach((id) => {
    const event = EVENTS.find((e) => e.id === id);
    event.options.forEach((_, i) => {
      for (const setup of ['clean', 'wanted']) {
        const g = fresh(20 + i);
        if (setup === 'wanted') { g.heat = 45; g.company.cash = 300; }
        g.travel('kejik-gate');
        g.ship.travelPlan.activePoint = 0;
        startEvent(g, id);
        assert.ok(!/undefined|NaN/.test(g.pendingEvent.title + g.pendingEvent.text), `${id} text`);
        if (g.pendingEvent.options[i].disabledReason) { g.pendingEvent = null; continue; }
        const r = g.chooseEventOption(i);
        assert.equal(r.ok, true, `${id} option ${i}`);
        assert.ok(!/undefined|NaN/.test(r.message), `${id} option ${i} text`);
        assert.deepEqual(drInvariants(g), [], `${id} ${i}`);
      }
    });
  });
});

test('CS9 better sensors see further and more truly; the survey suite and a hangar help', () => {
  const g = fresh(2);
  const base = g.getSensorProfile();
  g.ship.modules = [...(g.ship.modules ?? []), 'sensor-suite'];
  g.ship.utilitySlots = Math.max(g.ship.utilitySlots, g.ship.modules.length);
  const better = g.getSensorProfile();
  assert.ok(better.score > base.score && better.accuracyFar > base.accuracyFar);
  g.ship.compartments.sensors = 10;
  assert.ok(g.getSensorProfile().score < better.score, 'a broken array sees less');
  const d = newDerelictGame({ seed: 4 });
  const before = d.getSensorProfile().score;
  d.ship.quirks = [...d.ship.quirks, 'Free Fleet survey suite', 'Hangar bay'];
  assert.ok(d.getSensorProfile().score >= before + 20);
});

test('CS10 bots read the forecasts and keep every rule on courses', () => {
  for (const style of ['careful', 'reckless']) {
    const g = newTestGame({ seed: 77 });
    const report = new AutoplayBot({ snapshot: g.toSave(), seed: 4242, style }).run(150);
    assert.deepEqual(report.invariantFailures.map((f) => f.reasons).flat(), [], style);
    assert.ok(report.points && Number(report.points.split('/')[0]) > 10, `${style} met action points (${report.points})`);
  }
});

// ------------------------------------------------------------- v3.3 combat
function inFight(enemy = 'raiders', { seed = 3, shipId, threat = 55 } = {}) {
  const g = newTestGame({ seed, shipId });
  g.company.cash = 30000;
  g.travel('kejik-gate');
  Combat.startCombat(g, enemy, { threat, contract: g.ship.activeContract });
  return g;
}

test('CB1 every tactic shows honest odds; no guns means no shooting', () => {
  const g = inFight();
  const v = g.getCombatView();
  assert.deepEqual(v.tactics.map((t) => t.id), Object.keys(TACTICS));
  v.tactics.forEach((t) => {
    if (t.hit !== null) assert.ok(t.hit >= 10 && t.hit <= 95 && t.damage[0] <= t.damage[1], t.id);
    else if (t.id !== 'decoy') assert.ok(t.chance >= 3 && t.chance <= 95, t.id);
    assert.ok(t.incoming >= 8 && t.incoming <= 90 && t.incomingDamage[0] >= 0, t.id);
  });
  const close = v.tactics.find((t) => t.id === 'close');
  const far = v.tactics.find((t) => t.id === 'standoff');
  assert.ok(close.hit > far.hit && close.incoming > far.incoming, 'close range cuts both ways');
  assert.ok(v.tactics.find((t) => t.id === 'evade').incoming < close.incoming);
  g.ship.compartments.weaponsBay = 0;
  const w = g.getCombatView();
  assert.ok(w.tactics.filter((t) => t.hit !== null).every((t) => t.disabled));
  assert.equal(g.combatRound('close').ok, false);
  assert.equal(g.combatRound('run').ok, true);
});

test('CB2 a fight blocks the calendar and everything else until it ends', () => {
  const g = inFight();
  const day = g.day;
  g.advanceDay();
  assert.equal(g.day, day);
  assert.equal(g.canAdvance(), false);
  assert.equal(g.refuel().ok, false);
  for (let i = 0; i < 12 && g.pendingCombat; i += 1) g.combatRound('close');
  assert.equal(g.pendingCombat, null);
  assert.ok(g.canAdvance());
});

test('CB3 every fight ends within eight rounds, whatever you do, and keeps every rule', () => {
  const ids = Object.keys(TACTICS);
  const outcomes = {};
  for (let seed = 1; seed <= 60; seed += 1) {
    for (const enemy of Object.keys(ENEMIES)) {
      const g = inFight(enemy, { seed, threat: 30 + (seed % 5) * 10 });
      let rounds = 0;
      while (g.pendingCombat && rounds < 20) {
        const r = g.combatRound(ids[(seed + rounds) % ids.length]);
        if (!r.ok) g.combatRound('run');
        rounds += 1;
        assert.deepEqual(drInvariants(g), [], `${enemy} seed ${seed}`);
        if (r.over) outcomes[r.outcome] = (outcomes[r.outcome] ?? 0) + 1;
      }
      assert.equal(g.pendingCombat, null, `${enemy} seed ${seed} ended`);
      assert.ok(rounds <= 9);
      assert.ok(Number.isFinite(g.company.cash) && g.ship.integrity >= 0);
    }
  }
  ['won', 'surrendered', 'fled'].forEach((o) => assert.ok(outcomes[o] > 0, `some fights end ${o}`));
});

test('CB4 the stakes: bounties for raiders, plunder and a record for robbery, a better job for a bounty', () => {
  const g = inFight('raiders', { threat: 50 });
  const cash = g.company.cash; const rep = g.reputation;
  g.rng.int = (lo) => lo;               // every roll succeeds
  g.combatRound('hail');
  assert.equal(g.company.cash, cash + Math.round((800 + 50 * 25) * 1.4));
  assert.ok(g.reputation > rep);
  const h = inFight('convoy');
  const heat = h.heat;
  h.rng.int = (lo) => lo;
  h.combatRound('hail');
  assert.ok(h.heat > heat + 15 && h.company.cash > 30000);
  const b = newTestGame({ seed: 5 });
  b.travel('kejik-gate');
  b.ship.activeContract = { id: 'x', type: 'Bounty Hunt', payout: 9000, risk: 50, destination: 'kejik-gate', durationDays: 3 };
  Combat.startCombat(b, 'bounty', { threat: 50, contract: b.ship.activeContract });
  b.rng.int = (lo) => lo;
  b.combatRound('hail');
  assert.ok(b.ship.activeContract.successAdj >= 30);
  const lose = inFight('raiders', { threat: 75 });
  lose.ship.applyDamage(70);
  let mine = true;                       // your rolls fail, theirs land
  lose.rng.int = (lo, hi) => (hi === 100 ? ((mine = !mine) ? 1 : 100) : lo);
  lose.rng.next = () => 0.99;
  const before = lose.company.cash;
  for (let i = 0; i < 10 && lose.pendingCombat; i += 1) lose.combatRound('hail');
  assert.ok(lose.company.cash < before, 'beaten raiders\' victims pay');
});

test('CB5 a fight saves mid-round exactly; the validator repairs a damaged one', () => {
  const g = inFight('convoy');
  g.combatRound('close');
  if (!g.pendingCombat) return;
  const loaded = roundTrip(g);
  assert.deepEqual(strip(loaded.toSave()), strip(g.toSave()));
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  Object.assign(raw.pendingCombat, { enemyHull: 400, round: -3, enemyDrive: 'x' });
  const fixed = GameSession.fromSave(raw);
  assert.ok(fixed.pendingCombat.enemyHull <= 100 && fixed.pendingCombat.round >= 1 && fixed.pendingCombat.enemyDrive === 100);
  raw.pendingCombat.enemy = 'space-whale';
  assert.equal(GameSession.fromSave(raw).pendingCombat, null);
});

test('CB6 a real warship beats raiders far more often than an old freighter', () => {
  const winRate = (shipId) => {
    let wins = 0;
    for (let seed = 1; seed <= 80; seed += 1) {
      const g = inFight('raiders', { seed, shipId, threat: 55 });
      for (let i = 0; i < 10 && g.pendingCombat; i += 1) {
        const r = g.combatRound('close');
        if (r.over && ['won', 'surrendered'].includes(r.outcome)) wins += 1;
      }
    }
    return wins / 80;
  };
  const corvette = winRate('old-corvette');
  const freighter = winRate('old-freighter');
  assert.ok(corvette > freighter + 0.2, `corvette ${corvette} vs freighter ${freighter}`);
});

test('WD8 lawful test captains leave merchant convoys alone even when the prize is valuable',()=>{
  for(const workPolicy of ['mixed','survey','recovery','outlaw']){
    const g=newTestGame({seed:12,shipId:'old-corvette'});
    const bot=new AutoplayBot({snapshot:g.toSave(),seed:12,workPolicy});
    bot.run(0);
    const s=bot.session;
    // Isolate policy by making plunder more valuable than the other choices.
    s.getCargoCapacity=()=>10000;
    s.travel('kejik-gate');
    s.ship.travelPlan.activePoint=0;
    startEvent(s,'wp-merchant');
    assert.ok(s.pendingEvent.options.some(o=>o.label==='Rob them' && !o.disabledReason));
    bot.resolveEvent();
    assert.equal(s.pendingCombat?.enemy==='convoy',workPolicy==='outlaw',workPolicy);
  }
});

test('CB7 encounters start fights, and the bots fight them to the end', () => {
  for (const [id, label, enemy] of [['wp-pirates', 'Fight', 'raiders'], ['wp-merchant', 'Rob them', 'convoy']]) {
    const g = newTestGame({ seed: 12, shipId: 'old-corvette' });
    g.travel('kejik-gate');
    g.ship.travelPlan.activePoint = 0;
    startEvent(g, id);
    const i = g.pendingEvent.options.findIndex((o) => o.label === label);
    g.chooseEventOption(i);
    assert.equal(g.pendingCombat?.enemy, enemy, id);
    assert.equal(g.lastEventResult, null, 'the fight comes before any result screen');
  }
  for (const style of ['careful', 'reckless']) {
    const g = newTestGame({ seed: 31, shipId: 'old-corvette' });
    const report = new AutoplayBot({ snapshot: g.toSave(), seed: 99, style }).run(200);
    assert.deepEqual(report.invariantFailures.map((f) => f.reasons).flat(), [], style);
    assert.ok(report.daysCompleted === 200 || /LOST/.test(report.stopReason), `${style} never got stuck (${report.stopReason} day ${report.daysCompleted})`);
  }
});

test('TR1 staffed ports trade goods and unserviced approaches have no market', () => {
  const g = newTestGame({ seed: 3, shipId: 'old-freighter' });
  Object.entries(STATION_TRADE).forEach(([id, t]) => {
    assert.ok(systemById[id], id);
    if (systemById[id].wild) {
      assert.equal(t.makes.length, 0);
      assert.deepEqual(t.needs, id === PIVOT_SUPPLY.to ? [PIVOT_SUPPLY.good] : []);
      g.ship.location = id;
      assert.match(Trade.buyBlocker(g, 'food', 1), /Nobody trades/);
      return;
    }
    assert.ok(t.makes.length && t.needs.length, `${id} makes and needs something`);
    assert.ok(!t.makes.some((x) => t.needs.includes(x)), `${id} doesn't both make and need a good`);
    GOOD_IDS.forEach((good) => {
      assert.ok(Number.isInteger(g.market.stations[id][good].stock), `${id} ${good} stock`);
      assert.ok(Trade.buyPrice(g, id, good) > Trade.sellPrice(g, id, good), `${id} ${good}: buy above sell`);
    });
  });
  // Every good is made somewhere and needed somewhere.
  GOOD_IDS.forEach((good) => {
    assert.ok(Object.values(STATION_TRADE).some((t) => t.makes.includes(good)), `${good} is made somewhere`);
    assert.ok(Object.values(STATION_TRADE).some((t) => t.needs.includes(good)), `${good} is needed somewhere`);
  });
  assert.ok(Trade.usualPrice('vesta-ring', 'food') < Trade.usualPrice('new-canaan', 'food'));
});

test('TR2 buying pushes the price up, selling pushes it down, and profit is tracked', () => {
  const g = newTestGame({ seed: 3, shipId: 'old-freighter' });
  const before = Trade.buyPrice(g, 'new-canaan', 'medicine');
  const cash = g.company.cash;
  const r = g.buyGoods('medicine', 40);
  assert.ok(r.ok, r.message);
  assert.ok(Trade.buyPrice(g, 'new-canaan', 'medicine') > before, 'price rose');
  assert.equal(g.market.hold.medicine.qty, 40);
  assert.equal(Math.round(cash - g.company.cash), g.market.hold.medicine.cost);
  assert.equal(Trade.holdUsed(g), 40);
  // Somewhere that needs it pays more than New Canaan charged.
  g.ship.location = 'vesta-ring';
  const sellBefore = Trade.sellPrice(g, 'vesta-ring', 'medicine');
  const s = g.sellGoods('medicine', 'all');
  assert.ok(s.ok, s.message);
  assert.ok(Trade.sellPrice(g, 'vesta-ring', 'medicine') < sellBefore, 'price fell');
  assert.ok(g.stats.trade.profit > 0, `profit ${g.stats.trade.profit}`);
  assert.equal(g.market.hold.medicine, undefined);
  assert.ok(g.market.seen['vesta-ring'] && g.market.seen['new-canaan'], 'both prices remembered');
});

test('TR3 trade needs port, hold space, cash, and a lax station for arms', () => {
  const g = newTestGame({ seed: 3, shipId: 'old-cutter' });
  assert.match(g.buyGoods('food', 10_000).message, /only have|hold/);
  g.company.cash = 50;
  assert.match(g.buyGoods('food', 10).message, /you have/);
  g.company.cash = 50_000;
  assert.match(g.buyGoods('arms', 5).message, /Security is too tight/);
  g.ship.location = 'wrens-edge';
  assert.ok(g.buyGoods('arms', 5).ok, 'arms change hands at Wren\'s Edge');
  assert.ok(g.hasIllegalGoods());
  g.travel('pale-reef');
  assert.match(g.sellGoods('arms', 5).message, /Dock first/);
  assert.equal(Trade.maxBuy(g, 'food'), 0);
});

test('TR4 cargo jobs need part of the hold empty; trade goods can block them', () => {
  const g = newTestGame({ seed: 3, shipId: 'old-freighter' });
  const job = { type: 'Freight' };
  assert.ok(CONTRACT_TYPES.Freight.usesCargo);
  assert.equal(Trade.contractHoldBlocker(g, job), null);
  g.company.cash = 500_000;
  const room = g.getCargoCapacity();
  assert.ok(g.buyGoods('parts', Math.min(room - 20, g.market.stations['new-canaan'].parts.stock)).ok);
  assert.match(Trade.contractHoldBlocker(g, job), /free hold/);
  assert.equal(Trade.contractHoldBlocker(g, { type: 'Escort' }), null, 'escort work carries no cargo');
  // Shipyards won't swap a hull with goods aboard.
  assert.match(Yard.getYardBlocker(g) ?? '', /trade goods/);
});

test('TR5 the market saves, loads, and survives a bad or missing save', () => {
  const g = newTestGame({ seed: 8, shipId: 'old-freighter' });
  g.buyGoods('luxuries', 12);
  for (let i = 0; i < 5; i += 1) g.advanceDay();
  const back = roundTrip(g);
  assert.deepEqual(back.market.hold, g.market.hold);
  assert.deepEqual(back.market.stations, g.market.stations);
  assert.deepEqual(back.marketRng.getState(), g.marketRng.getState());
  back.advanceDay(); g.advanceDay();
  assert.deepEqual(back.market.stations, g.market.stations, 'same drift after loading');
  // Old saves have no market: they get a fresh one and an empty hold.
  const old = JSON.parse(JSON.stringify(g.toSave()));
  delete old.market;
  const fresh = GameSession.fromSave(old);
  assert.deepEqual(fresh.market.hold, {});
  assert.ok(fresh.market.stations['saltmarsh'].food.stock > 0);
  // Junk in the hold is dropped or repaired.
  const bad = JSON.parse(JSON.stringify(g.toSave()));
  bad.market.hold = { food: { qty: -4, cost: 10 }, unobtainium: { qty: 5, cost: 5 }, water: { qty: 7.8, cost: 'x' } };
  bad.market.stations['new-canaan'].food = { stock: -50, drift: 9 };
  const fixed = GameSession.fromSave(bad);
  assert.deepEqual(Object.keys(fixed.market.hold), ['water']);
  assert.equal(fixed.market.hold.water.qty, 7);
  assert.equal(fixed.market.stations['new-canaan'].food.stock, 0);
  assert.ok(Math.abs(fixed.market.stations['new-canaan'].food.drift) <= TRADE_RULES.driftMax);
  assert.deepEqual(reachInvariants(fixed), []);
});

test('TR6 prices drift within bounds and stock recovers after a sell-off', () => {
  const g = newTestGame({ seed: 4, shipId: 'old-freighter' });
  g.market.stations['vesta-ring'].medicine.stock = 600;
  const flooded = Trade.sellPrice(g, 'vesta-ring', 'medicine');
  for (let i = 0; i < 60; i += 1) Trade.marketDay(g);
  assert.ok(g.market.stations['vesta-ring'].medicine.stock < 150, `stock ${g.market.stations['vesta-ring'].medicine.stock}`);
  assert.ok(Trade.sellPrice(g, 'vesta-ring', 'medicine') > flooded);
  Object.values(g.market.stations).forEach((goods) => Object.values(goods).forEach((st) => {
    assert.ok(Math.abs(st.drift) <= TRADE_RULES.driftMax + 1e-9);
    assert.ok(st.stock >= 0);
  }));
  // An ore strike makes ore cheap where it hits.
  const before = Trade.midPrice(g, 'copperhead', 'ore');
  Reach.forceCondition(g, 'ore-strike', 'copperhead');
  assert.ok(Trade.midPrice(g, 'copperhead', 'ore') < before * 0.75);
});

test('TR7 arms get seized: customs at tight stations, Patrol checkpoints; raiders take cargo', () => {
  let seized = 0;
  for (let i = 0; i < 40 && !seized; i += 1) {
    const g = newTestGame({ seed: 100 + i, shipId: 'old-corvette' });
    g.market.hold.arms = { qty: 10, cost: 3000, since: 1 };
    const cash = g.company.cash;
    if (Trade.onArrival(g, 'new-canaan')) {
      seized += 1;
      assert.equal(g.market.hold.arms, undefined);
      assert.ok(g.company.cash < cash && g.heat > 0);
    }
  }
  assert.ok(seized, 'customs found the arms at least once in 40 tries');
  const g = newTestGame({ seed: 12, shipId: 'old-corvette' });
  g.market.hold.arms = { qty: 6, cost: 2000, since: 1 };
  g.market.hold.food = { qty: 20, cost: 700, since: 1 };
  g.travel('kejik-gate');
  g.ship.travelPlan.activePoint = 0;
  startEvent(g, 'wp-patrol');
  g.chooseEventOption(0);
  assert.equal(g.market.hold.arms, undefined, 'checkpoint seized the arms');
  assert.equal(g.market.hold.food.qty, 20, 'and left the food');
  startEvent(g, 'wp-pirates');
  const give = g.pendingEvent.options.findIndex((o) => /take the cargo/.test(o.label));
  assert.ok(give >= 0 && !g.pendingEvent.options[give].disabledReason);
  g.chooseEventOption(give);
  assert.equal(Trade.holdUsed(g), 0, 'raiders took the lot');
});

test('TR8 a convoy at an action point buys your cargo, or sells you theirs', () => {
  const g = newTestGame({ seed: 12, shipId: 'old-freighter' });
  g.market.hold.food = { qty: 30, cost: 900, since: 1 };
  g.travel('vesta-ring');
  g.ship.travelPlan.activePoint = 0;
  startEvent(g, 'wp-merchant');
  let i = g.pendingEvent.options.findIndex((o) => /Sell them your cargo/.test(o.label));
  assert.ok(i >= 0, 'sell option offered');
  const cash = g.company.cash;
  g.chooseEventOption(i);
  assert.equal(Trade.holdUsed(g), 0);
  assert.equal(Math.round(g.company.cash - cash), Math.round(30 * 40 * TRADE_RULES.convoyBuys));
  g.lastEventResult = null;
  startEvent(g, 'wp-merchant');
  i = g.pendingEvent.options.findIndex((o) => /Buy their spare/.test(o.label));
  assert.ok(i >= 0, 'buy option offered when the hold is empty');
  g.chooseEventOption(i);
  assert.equal(Trade.holdUsed(g), TRADE_RULES.convoyLot);
});

test('TR9 the careful bot trades on the side and keeps every rule', () => {
  const g = newTestGame({ seed: 21, shipId: 'old-freighter' });
  const report = new AutoplayBot({ snapshot: g.toSave(), seed: 77, style: 'careful' }).run(240);
  assert.deepEqual(report.invariantFailures.map((f) => f.reasons).flat(), []);
  assert.ok((report.trades ?? 0) > 0, 'made at least one trade');
});

// Open a conflict now, for tests.
const openCrisis = (g, id) => { g.factions.crises[id].startDay = g.day; Factions.factionDay(g); return g.factions.crises[id]; };

test('FA1 every station has an owner, and each start sets its own standings', () => {
  Object.keys(systemById).forEach((id) => assert.ok(FACTIONS[STATION_FACTION[id]], `${id} has an owner`));
  FACTION_IDS.forEach((f) => assert.ok(Factions.stationsOf(newTestGame(), f).length >= 2, `${f} owns stations`));
  const g = newTestGame();
  FACTION_IDS.forEach((f) => assert.equal(g.factions.standing[f], FACTIONS[f].start));
  const d = newDerelictGame();
  FACTION_IDS.forEach((f) => assert.equal(d.factions.standing[f], FACTIONS[f].derelictStart));
  CRISIS_IDS.forEach((id) => {
    const c = g.factions.crises[id];
    assert.equal(c.status, 'waiting');
    assert.ok(c.startDay >= CRISES[id].startDay[0] && c.startDay <= CRISES[id].startDay[1]);
  });
});

test('FA2 work moves faction standing: both ends of a job, and the Union hears about shadow work', () => {
  const g = newTestGame();
  const u = g.factions.standing.union;
  Factions.onContractResolved(g, { type: 'Freight', origin: 'new-canaan', destination: 'hollow-drift' }, 'SUCCESS');
  assert.ok(g.factions.standing.union > u && g.factions.standing.freeholds > FACTIONS.freeholds.start);
  const before = g.factions.standing.union;
  Factions.onContractResolved(g, { type: 'Smuggling', origin: 'hollow-drift', destination: 'blackline-expanse' }, 'SUCCESS');
  assert.ok(g.factions.standing.union < before, 'smuggling costs Union standing');
  // Gains taper near the top; losses don't.
  g.factions.standing.consortium = 95;
  assert.ok(Factions.changeFaction(g, 'consortium', 10) < 2);
  assert.equal(Factions.changeFaction(g, 'consortium', -10), -10);
  // Standing fades back toward the middle.
  g.factions.standing.union = 80;
  for (let i = 0; i < 50; i += 1) Factions.factionDay(g);
  assert.ok(g.factions.standing.union < 80 && g.factions.standing.union >= FACTION_RULES.fadeAbove);
});

test('FA3 standing pays: job pay, market prices, dock fees, the board and customs', () => {
  const g = newTestGame();
  g.factions.standing.union = 50;
  g.reach.stations['new-canaan'].standing = 50;
  const neutral = Reach.contractWorld(g).pay('new-canaan', 'vesta-ring', 'Freight').mult;
  const buy = Trade.buyPrice(g, 'new-canaan', 'food');
  g.factions.standing.union = 90;
  const w = Reach.contractWorld(g).pay('new-canaan', 'vesta-ring', 'Freight');
  assert.ok(Math.abs(w.mult / neutral - (1 + 40 * FACTION_RULES.payPerPoint)) < 1e-9);
  assert.ok(w.notes.some((n) => /Union standing/.test(n)));
  assert.ok(Trade.buyPrice(g, 'new-canaan', 'food') < buy, 'friends buy cheaper');
  assert.equal(Factions.boardDelta(g, 'new-canaan'), 1);
  assert.ok(g.getCustomsMult() < 1);
  g.factions.standing.union = 10;
  assert.equal(g.getDockFee('new-canaan'), (systemById['new-canaan'].dockFee ?? 0) * 2);
  assert.equal(Factions.boardDelta(g, 'new-canaan'), -1);
  assert.ok(g.getCustomsMult() > 1);
});

test('FA4 a conflict opens, offers you a side where it is, peaks, and ends', () => {
  const g = newTestGame({ seed: 41 });
  const c = openCrisis(g, 'blackline');
  assert.equal(c.status, 'open');
  assert.ok(g.reach.news[0].text.includes('Hollow Drift'));
  assert.equal(c.ends, g.day + CRISES.blackline.days);
  // The Shoals conflict is never offered in the Reach.
  openCrisis(g, 'copperhead');
  assert.equal(Factions.dueEvent(g), 'fx-blackline-open');
  assert.equal(Factions.dueEvent(g), null, 'only once');
  g.day += 16;
  assert.equal(Factions.dueEvent(g), 'fx-blackline-raid');
  g.ship.location = 'halvorsen-deep';
  assert.equal(Factions.dueEvent(g), 'fx-copperhead-open');
  // It ends when its time runs out, and the winner takes the station.
  c.balance = 30;
  g.factions.crises.copperhead.ends = c.ends + 30;
  g.day = c.ends;
  Factions.factionDay(g);
  assert.equal(c.status, 'over');
  assert.equal(c.winner, 'union');
  assert.equal(g.factionOf('hollow-drift'), 'union');
  assert.ok(g.securityOf('hollow-drift') >= systemById['hollow-drift'].security + 10);
  assert.equal(Trade.canTradeHere(g, 'hollow-drift', 'arms'), false, 'no more arms at Hollow Drift');
  assert.equal(Factions.dueEvent(g), 'fx-blackline-end');
});

test('FA5 backing the winners pays; backing the losers costs; staying out does neither', () => {
  for (const [side, balance, wins] of [['consortium', 20, true], ['freeholds', 20, false], [null, -20, null]]) {
    const g = newTestGame({ seed: 7 });
    const c = openCrisis(g, 'copperhead');
    c.side = side;
    c.balance = balance;
    const cash = g.company.cash;
    const cons = g.factions.standing.consortium;
    Factions.resolveCrisis(g, 'copperhead');
    if (wins === true) { assert.equal(g.company.cash - cash, FACTION_RULES.sideWinCash); assert.ok(g.factions.standing.consortium > cons); }
    if (wins === false) { assert.equal(g.company.cash, cash); assert.ok(g.factions.standing.consortium < cons); }
    if (wins === null) { assert.equal(g.company.cash, cash); assert.equal(c.winner, 'freeholds'); assert.equal(g.factionOf('copperhead'), 'freeholds'); }
    const lines = Factions.careerLines(g).map((l) => l.label).join(' ');
    assert.equal(/Copperhead/.test(lines), !!side);
  }
  // A Consortium win makes Copperhead's fuel dearer.
  const g = newTestGame({ seed: 7 });
  const fuel = g.fuelPriceAt('copperhead');
  openCrisis(g, 'copperhead').balance = 50;
  Factions.resolveCrisis(g, 'copperhead');
  assert.ok(g.fuelPriceAt('copperhead') > fuel);
  assert.equal(g.factionOf('copperhead'), 'consortium');
});

test('FA6 your side counts: choices set it, and work for it in the region moves the balance', () => {
  const g = newTestGame({ seed: 9 });
  // A side can't be taken before the conflict starts.
  Factions.applyFx(g, { crisisSide: 'blackline:union' }, []);
  assert.equal(g.factions.crises.blackline.side, null);
  const c = openCrisis(g, 'blackline');
  const i = startEvent(g, 'fx-blackline-open').options.findIndex((o) => /inspectors/.test(o.label));
  g.chooseEventOption(i);
  assert.equal(c.side, 'union');
  const b = c.balance;
  Factions.onContractResolved(g, { type: 'Freight', origin: 'new-canaan', destination: 'vesta-ring' }, 'SUCCESS');
  assert.equal(c.balance, b + FACTION_RULES.crisisPushPerJob);
  // Work in the other region doesn't count.
  Factions.onContractResolved(g, { type: 'Freight', origin: 'lantern-gate', destination: 'halvorsen-deep' }, 'SUCCESS');
  assert.equal(c.balance, b + FACTION_RULES.crisisPushPerJob);
  // Supplies to the contested station help whoever holds it.
  Factions.onContractResolved(g, { type: 'Freight', origin: 'arclight-yard', destination: 'hollow-drift' }, 'SUCCESS');
  assert.equal(c.balance, b + FACTION_RULES.crisisPushPerJob * 2 - FACTION_RULES.crisisSupplyPush);
  Factions.applyFx(g, { crisisPush: { blackline: -500 } }, []);
  assert.equal(c.balance, -100);
});

test('FA7 factions save, load, and survive a bad or missing save', () => {
  const g = newTestGame({ seed: 13 });
  openCrisis(g, 'copperhead').side = 'freeholds';
  g.factions.standing.union = 61.5;
  for (let i = 0; i < 4; i += 1) g.advanceDay();
  const back = roundTrip(g);
  assert.deepEqual(back.factions.standing, g.factions.standing);
  assert.deepEqual(back.factions.crises, g.factions.crises);
  assert.deepEqual(back.factionRng.getState(), g.factionRng.getState());
  const old = JSON.parse(JSON.stringify(g.toSave()));
  delete old.factions;
  const fresh = GameSession.fromSave(old);
  assert.equal(fresh.factions.crises.copperhead.status, 'waiting');
  const bad = JSON.parse(JSON.stringify(g.toSave()));
  bad.factions.standing = { union: 400, consortium: 'x' };
  bad.factions.owners = { copperhead: 'pirates', 'pale-reef': 'union', nowhere: 'union' };
  bad.factions.crises.copperhead = { status: 'open', balance: 999, side: 'marrow' };
  const fixed = GameSession.fromSave(bad);
  assert.equal(fixed.factions.standing.union, 100);
  assert.equal(fixed.factions.standing.consortium, FACTIONS.consortium.start);
  assert.deepEqual(fixed.factions.owners, { 'pale-reef': 'union' });
  assert.equal(fixed.factions.crises.copperhead.balance, 100);
  assert.equal(fixed.factions.crises.copperhead.side, null);
  assert.ok(fixed.factions.crises.copperhead.ends > fixed.factions.crises.copperhead.start);
  assert.deepEqual(reachInvariants(fixed), []);
});

test('FA8 fights and cargo count: beating raiders, robbing convoys, customs, relief', () => {
  const g = newTestGame({ seed: 12, shipId: 'old-corvette' });
  g.travel('vesta-ring');
  const u = g.factions.standing.union;
  Factions.onFight(g, 'raiders', 'won');
  assert.ok(g.factions.standing.union > u);
  const u2 = g.factions.standing.union;
  Factions.onFight(g, 'convoy', 'won');
  assert.ok(g.factions.standing.union <= u2 + FACTION_RULES.convoyRobbed + 0.01);
  Factions.onFight(g, 'raiders', 'fled');
  const f = g.factions.standing.freeholds;
  Factions.onRelief(g, 'saltmarsh', 400);
  assert.equal(g.factions.standing.freeholds, f, 'Saltmarsh is a Consortium colony');
  const c = g.factions.standing.consortium;
  Factions.onRelief(g, 'saltmarsh', 400);
  assert.ok(g.factions.standing.consortium - c <= FACTION_RULES.reliefMax + 0.01);
});

test('FA9 bots live through both conflicts and keep every rule', () => {
  for (const style of ['careful', 'reckless']) {
    const g = newTestGame({ seed: 51, shipId: 'old-corvette' });
    g.factions.crises.blackline.startDay = 5;
    g.factions.crises.copperhead.startDay = 8;
    const report = new AutoplayBot({ snapshot: g.toSave(), seed: 3, style }).run(120);
    assert.deepEqual(report.invariantFailures.map((x) => x.reasons).flat(), [], style);
    const s = report.daysCompleted >= 60;
    if (s) assert.ok(/bla:[UF]/.test(report.factionLine), `${style}: the Drift conflict ended (${report.factionLine})`);
  }
});

// -------------------------------------------------------- scheduled service

test('FA10 the Reach dispatch survives a save and starts the Freehold relief path only once', () => {
  const g = newTestGame();
  const state = openCrisis(g, 'copperhead');
  const balance = state.balance;
  assert.ok(g.getCopperheadAccess().hasDispatch);
  assert.ok(g.readCopperheadDispatch().ok);
  const loaded = roundTrip(g);
  const crisis = loaded.factions.crises.copperhead;
  assert.equal(loaded.pendingEvent.id, CRISES.copperhead.reachDispatch);
  assert.ok(loaded.chooseEventOption(0).ok);
  assert.equal(crisis.side, 'freeholds');
  assert.equal(crisis.balance, balance - 8);
  assert.equal(loaded.readCopperheadDispatch().ok, false);
  assert.equal(loaded.forwardCopperheadAid().ok, false);
  loaded.ship.location = 'kejik-gate';
  assert.equal(loaded.gateLicence, null);
  loaded.company.cash = CRISES.copperhead.relay.aidCost - 1;
  assert.equal(loaded.forwardCopperheadAid().ok, false);
  loaded.company.cash = 10000;
  assert.ok(loaded.forwardCopperheadAid().ok);
  assert.equal(crisis.balance, balance - 8 + CRISES.copperhead.relay.aidPush);
  assert.equal(loaded.company.cash, 10000 - CRISES.copperhead.relay.aidCost);
  const after = roundTrip(loaded);
  assert.ok(after.getCopperheadAccess().aidForwarded);
  assert.equal(after.forwardCopperheadAid().ok, false);
  assert.equal(after.company.cash, loaded.company.cash);
});

test('FA11 the Reach dispatch can back the sale or leave the original Shoals offer open', () => {
  for (const choice of [1, 2]) {
    const g = newTestGame();
    const crisis = openCrisis(g, 'copperhead');
    const balance = crisis.balance;
    assert.ok(g.readCopperheadDispatch().ok);
    assert.ok(g.chooseEventOption(choice).ok);
    assert.equal(crisis.balance, balance + (choice === 1 ? 10 : 0));
    assert.equal(crisis.side, choice === 1 ? 'consortium' : null);
    assert.equal(g.getCopperheadAccess().hasDispatch, false);
    assert.equal(g.getCopperheadAccess().aidOffered, false);
    g.ship.location = CRISES.copperhead.station;
    assert.equal(Factions.dueEvent(g), choice === 1 ? null : CRISES.copperhead.open);
  }
  const late = newTestGame();
  const crisis = openCrisis(late, 'copperhead');
  late.day = crisis.ends - 3;
  assert.equal(late.readCopperheadDispatch().ok, false);
  late.day = crisis.ends;
  Factions.factionDay(late);
  assert.equal(late.getCopperheadAccess().hasDispatch, false);
  assert.equal(late.forwardCopperheadAid().ok, false);
});

function serviceGame() {
  const { g, e } = fleetGame();
  assert.ok(g.payLoanExtra(Math.ceil(g.loan.balance)).ok);
  assert.ok(g.continueFreePlay().ok);
  g.reputation = 75;
  g.serviceBook.trials = Array(SERVICE_ROUTE.trialsAgainstIncumbent).fill(true);
  g.reach.rival.status = 'struggling';
  e.ship.compartments.hull = e.ship.integrity = 90;
  e.ship.compartments.engines = e.ship.compartments.lifeSupport = 90;
  e.ship.captain.attributes.command = 85;
  g.setFleetOrder(e.id, 'calls', 'captain');
  return { g, e };
}

test('SR1 bid forecasts hold until the offer is placed and Marrow can keep the work', () => {
  const { g, e } = serviceGame();
  g.reputation = SERVICE_ROUTE.minimumReputation;
  g.reach.rival.status = 'active';
  g.reach.rival.strength = 90;
  g.reach.stations['new-canaan'].standing = 10;
  g.reach.stations['arclight-yard'].standing = 10;
  e.ship.captain.attributes.command = 15;
  const cash = g.company.cash;
  const before = JSON.stringify(g.serviceBook);
  const option = g.getServiceView().candidates[0].terms.find((term) => term.key === 'standard');
  assert.equal(JSON.stringify(g.serviceBook), before, 'reading bids is free');
  assert.ok(option.score <= option.target, JSON.stringify(option));
  assert.equal(g.bidForService(e.id, '__proto__').ok, false);
  assert.ok(g.bidForService(e.id, 'standard').ok);
  assert.equal(g.serviceBook.lastBid.won, false);
  assert.equal(g.serviceBook.bidsLost, 1);
  assert.equal(g.serviceBook.active, null);
  assert.equal(g.company.cash, cash);
  assert.ok(g.reach.rival.strength > 90);
  assert.equal(g.bidForService(e.id, 'discount').ok, false, 'the client is between tenders');
});

test('SR2 regular sailings use locked rates and survive a save mid-voyage', () => {
  const { g, e } = serviceGame();
  assert.ok(g.bidForService(e.id, 'standard').ok);
  const active = g.serviceBook.active;
  assert.equal(active.entryId, e.id);
  assert.match(g.getFleetSaleQuote(e).blocker, /scheduled service/);
  assert.equal(g.setFleetOrder(e.id, 'hold', true).ok, false);
  assert.equal(g.setFleetOrder(e.id, 'sendTo', 'vesta-ring').ok, false);
  play(g, SERVICE_ROUTE.mobilisationDays);
  assert.equal(active.slot, 1);
  assert.equal(active.run.id, e.ship.activeContract.id);
  assert.equal(e.ship.activeContract.advance, Math.round(BID_TERMS.standard.rate * 0.2));
  assert.equal(e.ship.travelPlan.to, 'arclight-yard');
  assert.ok(g.withdrawService().ok);
  assert.equal(g.serviceBook.active.withdrawAfterRun, true);
  assert.ok(g.withdrawService().ok, 'the owner can cancel the queued withdrawal');
  assert.equal(g.serviceBook.active.withdrawAfterRun, false);
  const copy = roundTrip(g);
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
  play(g, 8);
  play(copy, 8);
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
  assert.ok(active.gross > 0);
  assert.ok(active.slot >= 2);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SR3 a missed departure charges the fleet and company once and the schedule continues', () => {
  const { g, e } = serviceGame();
  assert.ok(g.bidForService(e.id, 'standard').ok);
  e.holdUntil = g.serviceBook.active.startDay + SERVICE_ROUTE.departureGrace + 1;
  play(g, SERVICE_ROUTE.mobilisationDays + SERVICE_ROUTE.departureGrace - 1);
  if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason));
  if (g.pendingFleetCall) g.chooseFleetCallOption(g.pendingFleetCall.recommended);
  SERVICE_ROUTE.ports.forEach((port) => { g.reach.stations[port].standing = 50; });
  g.advanceDay();
  assert.equal(g.serviceBook.active.missed, 1);
  assert.equal(g.serviceBook.active.credits, SERVICE_ROUTE.missedCredit);
  SERVICE_ROUTE.ports.forEach((port) => assert.equal(g.standingAt(port), 50 + SERVICE_ROUTE.missedStanding));
  assert.equal(g.ledger[g.day].fees, SERVICE_ROUTE.missedCredit + systemById[g.ship.location].dockFee + systemById[e.ship.location].dockFee);
  play(g, SERVICE_ROUTE.interval - SERVICE_ROUTE.departureGrace);
  assert.equal(g.serviceBook.active.missed, 1);
  assert.ok(g.serviceBook.active.run);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SR4 an owner can substitute a ship or withdraw without changing past obligations', () => {
  const { g, e } = serviceGame();
  assert.ok(g.bidForService(e.id, 'standard').ok);
  assert.ok(g.buyUsedForFleet(g.getShipMarket()[0].id, false).ok);
  const spare = g.fleet[1];
  assert.equal(g.reassignService(spare.id).ok, false);
  assert.ok(g.hireToFleet(spare.id, 0).ok);
  spare.ship.compartments.hull = spare.ship.integrity = 85;
  const startDay = g.serviceBook.active.startDay;
  assert.ok(g.reassignService(spare.id).ok);
  assert.equal(g.serviceBook.active.entryId, spare.id);
  assert.equal(g.serviceBook.active.startDay, startDay);
  assert.equal(g.getFleetSaleQuote(e).blocker, null);
  assert.ok(g.getFleetSaleQuote(spare).blocker);
  const cash = g.company.cash;
  assert.ok(g.withdrawService().ok);
  assert.equal(g.company.cash, cash - SERVICE_ROUTE.withdrawalFee);
  assert.equal(g.serviceBook.lastTerm.outcome, 'withdrawn');
  assert.match(g.getServiceView().blocker, /bids again/);
  assert.equal(g.withdrawService().ok, false);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SR5 old saves can earn bid eligibility and a damaged assignment clears without charging the player', () => {
  const { g, e } = serviceGame();
  const old = g.toSave();
  delete old.serviceBook;
  const loaded = GameSession.fromSave(old);
  assert.equal(loaded.serviceBook.bidsWon, 0);
  assert.match(loaded.bidForService(e.id, 'discount').message, /Prove the lane first/);
  loaded.serviceBook.trials = Array(SERVICE_ROUTE.trialsAgainstIncumbent).fill(true);
  assert.ok(loaded.bidForService(e.id, 'discount').ok);
  const broken = loaded.toSave();
  broken.serviceBook.active.entryId = 'missing-ship';
  const repaired = GameSession.fromSave(broken);
  assert.equal(repaired.serviceBook.active, null);
  assert.ok(repaired.saveRepairs.some((repair) => repair.includes('supply run')));
  assert.equal(repaired.company.cash, g.company.cash);
  assert.deepEqual(fleetInvariants(repaired), []);
});

test('SR11 Arclight records real corridor freight and a healthy incumbent requires a better offer', () => {
  const { g, e } = serviceGame();
  g.reach.rival.status = 'active';
  g.serviceBook.trials = [];
  for (let i = 0; i < SERVICE_ROUTE.trialsAgainstIncumbent; i += 1) {
    const [origin, destination] = SERVICE_ROUTE.ports;
    g.ship.location = origin;
    g.ship.fuel = g.getFuelCapacity();
    g.contractBoard.contracts = [{ id: `CT-${200 + i}`, type: 'Freight', origin, destination, risk: 20,
      payout: 7000, durationDays: 2, requiredCrewMinimum: 2, expiryDay: g.day + 2 }];
    assert.ok(g.acceptContract(g.contractBoard.contracts[0].id).ok);
    g.day = g.ship.activeContract.serviceTrialDue;
    g.resolveContract('SUCCESS');
    g.ship.travelPlan = null;
  }
  const view = roundTrip(g).getServiceView();
  assert.equal(view.blocker, null);
  assert.equal(view.trial.full, SERVICE_ROUTE.trialsAgainstIncumbent);
  assert.match(view.candidates[0].terms.find(({ key }) => key === 'standard').blocker, /Offer a lower price or a faster schedule/);
  assert.ok(g.bidForService(e.id, 'discount').ok);
  assert.equal(g.serviceBook.active?.terms, 'discount');
});

test('SR12 requesting trial freight reassigns one local listing and cannot reroll the board', () => {
  const g = newTestGame();
  const origin = g.ship.location;
  const otherPort = SERVICE_ROUTE.ports.find((port) => port !== origin);
  g.contractBoard.contracts = g.contractBoard.contracts.filter((contract) => !isCorridorTrial(contract));
  const originalCount = g.contractBoard.contracts.length;
  const cash = g.company.cash;
  assert.ok(g.requestArclightTrial().ok);
  assert.equal(g.contractBoard.contracts.length, originalCount);
  assert.equal(g.company.cash, cash);
  const invite = g.contractBoard.contracts.find(isCorridorTrial);
  assert.equal(invite.destination, otherPort);
  assert.match(g.requestArclightTrial().message, /already on this board/);
  g.contractBoard.contracts = g.contractBoard.contracts.filter((contract) => contract.id !== invite.id);
  assert.match(roundTrip(g).requestArclightTrial().message, /another trial on day/);
});

test('SR6 a complete term pays one establishment bonus and leaves a renewable service record', () => {
  const { g, e } = serviceGame();
  g.getSuccessChance = () => 100;
  const originalCosts = e.totals.costs;
  assert.ok(g.bidForService(e.id, 'standard').ok);
  for (let i = 0; i < 65 && g.serviceBook.active; i += 1) play(g, 1);
  assert.equal(g.serviceBook.lastTerm.outcome, 'renewable');
  assert.equal(g.serviceBook.lastTerm.onTime, SERVICE_ROUTE.sailings);
  assert.equal(g.serviceBook.lastTerm.gross, SERVICE_ROUTE.sailings * BID_TERMS.standard.rate);
  assert.equal(e.totals.income, g.serviceBook.lastTerm.gross + SERVICE_ROUTE.firstTermBonus);
  const accounts = serviceAccounts(g.serviceBook.lastTerm);
  assert.equal(accounts.freight, g.serviceBook.lastTerm.gross);
  assert.equal(accounts.bonus, SERVICE_ROUTE.firstTermBonus);
  assert.equal(accounts.costs, e.totals.costs - originalCosts);
  assert.equal(accounts.margin, accounts.freight - accounts.costs);
  assert.ok(accounts.payroll > 0 && accounts.fuel > 0 && accounts.dockFees > 0);
  assert.deepEqual(serviceAccounts(roundTrip(g).serviceBook.lastTerm), accounts);
  assert.match(g.getCareer().lines.map((line) => line.label).join(' '), /Established the Arclight Supply Run/);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SR15 positioning income counts once without inflating scheduled sailings or their advance', () => {
  const { g,e }=serviceGame();
  assert.ok(g.bidForService(e.id,'standard').ok);
  recordPositioningReceipt(g,e,1765);
  const term=g.serviceBook.active;
  assert.equal(term.gross,0);
  assert.equal(serviceAccounts(term).margin,1765);
  assert.equal(serviceAccounts(term).freight,0);
  assert.deepEqual(fleetInvariants(g),[]);
  const legacy=game=>{
    const raw=JSON.parse(JSON.stringify(game.toSave()));
    const row=raw.serviceBook.active??raw.serviceBook.lastTerm;
    row.accounts.freight+=row.accounts.positioningIncome;
    delete row.accounts.positioningIncome;
    const loaded=GameSession.fromSave(raw);
    assert.equal(loaded.company.cash,game.company.cash);
    assert.deepEqual(fleetInvariants(loaded),[]);
    return loaded;
  };
  let h=legacy(g);
  for(let i=0;i<15&&!h.serviceBook.active?.run;i++)play(h,1);
  assert.ok(h.serviceBook.active.run);
  const prepaid=h.fleet[0].ship.activeContract.advance;
  assert.ok(prepaid>0);
  h=legacy(h);
  assert.equal(h.serviceBook.active.accounts.freight,prepaid);
  assert.equal(h.serviceBook.active.accounts.positioningIncome,1765);
  for(let i=0;i<65 && h.serviceBook.active;i++)play(h,1);
  const ended=legacy(h).serviceBook.lastTerm;
  const account=serviceAccounts(ended);
  assert.equal(account.freight,ended.gross);
  assert.equal(account.positioningIncome,1765);
  assert.equal(account.margin,ended.gross+1765-account.costs);
  assert.deepEqual(roundTrip(h).serviceBook.lastTerm,ended);
});

test('SR10 route costs include repositioning once and old active terms start a partial ledger', () => {
  const { g, e } = serviceGame();
  e.ship.location = 'kejik-gate';
  assert.ok(g.bidForService(e.id, 'standard').ok);
  const cash = g.company.cash;
  spend(g, e, 117, 'fuel');
  assert.equal(g.company.cash, cash - 117);
  const accounts = serviceAccounts(g.serviceBook.active);
  assert.deepEqual([accounts.fuel, accounts.repositioning, accounts.costs, accounts.margin], [117, 117, 117, -117]);

  const legacy = g.toSave();
  delete legacy.serviceBook.active.accounts;
  const resumed = GameSession.fromSave(legacy);
  const ship = resumed.getFleetShip(e.id);
  assert.equal(resumed.company.cash, g.company.cash);
  assert.equal(serviceAccounts(resumed.serviceBook.active).complete, false);
  assert.equal(serviceAccounts(resumed.serviceBook.active).fromDay, resumed.day);
  assert.equal(serviceAccounts(resumed.serviceBook.active).costs, 0);
  spend(resumed, ship, 55, 'repair');
  assert.ok(resumed.withdrawService().ok);
  const closed = serviceAccounts(roundTrip(resumed).serviceBook.lastTerm);
  assert.deepEqual([closed.complete, closed.repairs, closed.repositioning, closed.costs], [false, 55, 55, 55 + SERVICE_ROUTE.withdrawalFee]);
});

test('SR7 contract quotes honour ship mode without changing the contract deposit', () => {
  const g = newTestGame();
  const contract = firstAcceptable(g);
  const normal = g.getContractQuote(contract);
  assert.ok(g.setShipMode('LOW').ok);
  const low = g.getContractQuote(contract);
  assert.equal(low.payout, Math.round(normal.payout * 0.95));
  assert.equal(low.advance, normal.advance);
  assert.ok(g.setShipMode('HIGH').ok);
  const high = g.getContractQuote(contract);
  assert.equal(high.payout, Math.round(normal.payout * 1.1));
  assert.equal(high.advance, normal.advance);
});

test('SR8 Marrow standby survives a save and covers exactly one missed departure', () => {
  const { g, e } = serviceGame();
  assert.ok(g.bidForService(e.id, 'standard').ok);
  assert.equal(g.reserveServiceCover().ok, false, 'four-day booking window');
  play(g, SERVICE_ROUTE.mobilisationDays - SERVICE_ROUTE.interval);
  const cash = g.company.cash;
  assert.ok(g.reserveServiceCover().ok);
  assert.equal(g.company.cash, cash - SERVICE_ROUTE.standbyBooking);
  assert.equal(g.reserveServiceCover().ok, false);
  const active = g.serviceBook.active;
  e.holdUntil = active.startDay + SERVICE_ROUTE.departureGrace + 1;
  const copy = roundTrip(g);
  assert.equal(copy.serviceBook.active.standby, 0);
  play(g, SERVICE_ROUTE.interval + SERVICE_ROUTE.departureGrace);
  play(copy, SERVICE_ROUTE.interval + SERVICE_ROUTE.departureGrace);
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
  assert.equal(active.covered, 1);
  assert.equal(active.missed, 0);
  assert.equal(active.onTime, 0);
  assert.equal(active.standby, null);
  assert.equal(active.credits, SERVICE_ROUTE.standbyBooking + SERVICE_ROUTE.standbySailing);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SR9 a successful company departure releases standby without paying the sailing fee', () => {
  const { g } = serviceGame();
  assert.ok(g.bidForService(g.fleet[0].id, 'standard').ok);
  play(g, SERVICE_ROUTE.mobilisationDays - SERVICE_ROUTE.interval);
  assert.ok(g.reserveServiceCover().ok);
  play(g, SERVICE_ROUTE.interval);
  const active = g.serviceBook.active;
  assert.ok(active.run);
  assert.equal(active.standby, null);
  assert.equal(active.covered, 0);
  assert.equal(active.credits, SERVICE_ROUTE.standbyBooking);
});

test('AT1 the atlas has 169 approach points and a two-way chart for every lane', () => {
  assert.equal(FRONTIER.length, 6);
  assert.equal(CONTACT_REGIONS.length, 2);
  assert.equal(OUTER_REGIONS.length, 13);
  assert.equal(Object.keys(REGIONS).length, 30);
  assert.equal(FRONTIER_STATIONS.length, 157);
  assert.equal(Object.keys(FRONTIER_PLACES).length, 278);
  assert.equal(systems.length, 169);
  assert.equal(Object.keys(PLACES).length, 300);
  assert.equal(Regions.GATES.length, 43);
  assert.equal(new Set(systems.map((port) => port.id)).size, systems.length);
  const laneCount = new Set(systems.flatMap((a) => a.connectedSystems.map((b) => Reach.laneKey(a.id, b)))).size;
  assert.equal(laneCount, 279);
  const namedLanes = new Set(LANE_PLACES.map(([a, b]) => Reach.laneKey(a, b)));
  assert.equal(namedLanes.size, laneCount);
  for (const port of systems) {
    assert.ok(FACTIONS[STATION_FACTION[port.id]], port.id);
    assert.ok(CONTRACT_TYPES[port.contractBias], port.id);
    assert.ok(STATION_TRADE[port.id], port.id);
    assert.ok(GOOD_IDS.every((id) => !(STATION_TRADE[port.id].makes.includes(id) && STATION_TRADE[port.id].needs.includes(id))));
    assert.ok([...STATION_TRADE[port.id].makes, ...STATION_TRADE[port.id].needs].every((id) => GOOD_IDS.includes(id)));
    for (const neighbor of port.connectedSystems) {
      assert.ok(systemById[neighbor]?.connectedSystems.includes(port.id), port.id + ' → ' + neighbor);
      assert.ok(namedLanes.has(Reach.laneKey(port.id, neighbor)));
      assert.equal(Regions.isGateLane(port.id, neighbor), port.region !== systemById[neighbor].region);
      const outbound = Course.lanePlaces(port.id, neighbor);
      assert.ok(outbound.every((id) => PLACE_KINDS[PLACES[id]?.kind]));
      assert.deepEqual(Course.lanePlaces(neighbor, port.id), [...outbound].reverse());
    }
  }
});

test('AT2 the old transit licence opens the established gates, including the two-day Longward crossing', () => {
  const g = atTheGate({ licence: false });
  assert.match(g.plotCourse('witness-rock').message, /transit licence/);
  assert.ok(g.buyGateLicence().ok);
  const course = g.plotCourse('witness-rock');
  assert.ok(course.ok, course.message);
  assert.ok(course.legs.filter((leg) => leg.toll).length >= 4);
  assert.ok(course.legs.some((leg) => leg.from === 'lantern-vault' && leg.to === 'far-berth' && leg.days >= 2));
  for (const gate of Regions.GATES.filter((entry) => !entry.survey)) {
    if (Contacts.isContactRegion(systemById[gate.b].region)) assert.match(Regions.gateBlocker(g, gate.a, gate.b), /Confirm the local chart/, gate.id);
    else assert.ok(Reach.laneOpen(g, gate.a, gate.b), gate.id);
    assert.equal(laneDays(systemById[gate.a], systemById[gate.b]), gate.days, gate.id);
    assert.equal(g.gateTollTo('lantern-gate'), Regions.gateToll(g.ship));
  }
  assert.equal(course.toll, course.legs.reduce((total, leg) => total + leg.toll, 0));
});

test('AT3 a gate voyage, market and next course leg survive export in the frontier', () => {
  const g = atTheGate();
  g.company.cash = 200000;
  g.ship.location = 'lantern-vault';
  assert.ok(g.setCourse('last-survey').ok);
  g.advanceDay();
  assert.ok(g.ship.travelPlan);
  assert.equal(g.ship.travelPlan.to, 'far-berth');
  const copy = roundTrip(g);
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
  play(g, 8);
  play(copy, 8);
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
  assert.equal(g.ship.location, 'last-survey');
  assert.ok(g.market.seen['far-berth']);
  assert.ok(g.getMarketView().needs.includes('parts'));
  assert.deepEqual(fleetInvariants(g), []);
});

test('AT4 older careers acquire the new ports and keep the markets and standings they earned', () => {
  const g = newTestGame();
  g.reach.stations['new-canaan'].standing = 72;
  g.market.stations['new-canaan'].parts.stock = 162;
  const saved = g.toSave();
  for (const port of FRONTIER_STATIONS) {
    delete saved.reach.stations[port.id];
    delete saved.market.stations[port.id];
  }
  const back = GameSession.fromSave(saved);
  assert.equal(back.standingAt('new-canaan'), 72);
  assert.equal(back.market.stations['new-canaan'].parts.stock, 162);
  assert.equal(back.standingAt('ember-wells'), REGIONS['cinder-belt'].startStanding);
  assert.equal(back.market.stations['ember-wells'].ore.stock, Trade.normalStock('ember-wells', 'ore'));
  assert.equal(back.factionOf('ember-wells'), 'freeholds');
  assert.deepEqual(fleetInvariants(back), []);
});

test('CH1 a saved opportunity can pass on departure and the brokers remember once', () => {
  const g = newTestGame();
  startEvent(g, 'rival-undercut');
  const resumed = roundTrip(g);
  const origin = resumed.ship.location;
  const standing = resumed.standingAt(origin);
  const day = resumed.day;
  assert.equal(resumed.hasBlockingEvent, false);
  assert.ok(resumed.canAdvance());
  assert.equal(resumed.travel(origin).ok, false);
  assert.ok(resumed.opportunity, 'a failed departure leaves the choice open');
  assert.ok(resumed.travel(resumed.currentSystem.connectedSystems[0]).ok);
  assert.equal(resumed.day, day);
  assert.equal(resumed.standingAt(origin), standing - 3);
  assert.equal(resumed.pendingEvent, null);
  assert.equal(resumed.stats.opportunitiesPassed, 1);
  assert.equal(resumed.passOpportunity().ok, false);
  assert.match(resumed.company.eventLog.join(' '), /Undercut passed.*Marrow Line/);
});

test('CH2 the clock can pass an offer and physical incidents still have to be handled', () => {
  for (const { id, pass, options } of EVENTS.filter((event) => event.pass)) {
    const resolution = Number.isInteger(pass.option) ? options[pass.option] : pass;
    assert.ok(pass.hint && typeof resolution?.text === 'function' && !resolution.requires && !resolution.check, id);
  }
  const g = newTestGame();
  startEvent(g, 'parts-dealer');
  const day = g.day;
  g.advanceDay();
  assert.equal(g.day, day + 1);
  assert.equal(g.stats.opportunitiesPassed, 1);
  startEvent(g, 'coolant-leak');
  assert.equal(g.hasBlockingEvent, true);
  assert.equal(g.canAdvance(), false);
  assert.equal(g.passOpportunity().ok, false);
  assert.ok(g.chooseEventOption(0).ok);
});

test('CH3 abandoning cargo refunds its deposit and affects both ports without paying on arrival', () => {
  const g = newTestGame();
  g.reputation = 40;
  const contract = firstAcceptable(g);
  const originStanding = g.standingAt(contract.origin);
  const destinationStanding = g.standingAt(contract.destination);
  assert.ok(g.acceptContract(contract.id).ok);
  const { refund, reputation } = g.getContractExit();
  const cash = g.company.cash;
  const hull = g.ship.integrity;
  startEvent(g, 'rush-bonus');
  const loaded = roundTrip(g);
  assert.ok(loaded.abandonContract().ok);
  assert.equal(loaded.company.cash, cash - refund);
  assert.equal(loaded.ledger[loaded.day].otherExpense, refund);
  assert.equal(loaded.reputation, 40 - reputation);
  assert.equal(loaded.ship.integrity, hull);
  assert.equal(loaded.standingAt(contract.origin), originStanding + REACH_RULES.standingOnFailure);
  assert.equal(loaded.standingAt(contract.destination), destinationStanding + REACH_RULES.standingOnFailure);
  assert.equal(loaded.getContractExit(), null);
  assert.equal(loaded.pendingEvent, null);
  assert.equal(loaded.ship.travelPlan.contractId, null);
  assert.equal(loaded.abandonContract().ok, false);
  const after = roundTrip(loaded);
  const income = after.stats.lifetime.income;
  play(after, after.ship.travelPlan.daysRemaining);
  assert.equal(after.ship.location, contract.destination);
  assert.equal(after.stats.missionsFailed, 1);
  assert.equal(after.stats.missionsAbandoned, 1);
  assert.equal(after.stats.lifetime.income, income, 'abandoned freight cannot pay out at the dock');
});

test('CH4 letting a crew decision pass can open a bunk and persist its story', () => {
  const g = newTestGame();
  g.company.availableCrew = [Characters.makeCandidate(CHARACTER_BY_ID.pip)];
  assert.ok(g.hireCrew(0).ok);
  const count = g.company.crew.length;
  startEvent(g, 'pip-mother');
  assert.ok(g.passOpportunity().ok);
  const loaded = roundTrip(g);
  assert.equal(loaded.company.crew.length, count - 1);
  assert.equal(loaded.characters.pip.status, 'left');
  assert.match(loaded.company.eventLog.join(' '), /Elena takes Pip home/);
});

test('CH5 political withdrawal costs standing and ends rewards while the world still resolves', () => {
  const g = newTestGame();
  openCrisis(g, 'copperhead');
  assert.ok(g.readCopperheadDispatch().ok);
  assert.ok(g.chooseEventOption(0).ok);
  const before = g.factions.standing.freeholds;
  assert.ok(g.withdrawCrisisSupport('copperhead').ok);
  assert.equal(g.factions.standing.freeholds, before - FACTION_RULES.withdrawStanding);
  const resumed = roundTrip(g);
  const crisis = resumed.factions.crises.copperhead;
  assert.equal(crisis.side, 'freeholds');
  assert.equal(crisis.withdrawn, true);
  assert.equal(resumed.getCopperheadAccess().aidOffered, false);
  assert.equal(resumed.withdrawCrisisSupport('copperhead').ok, false);
  const cash = resumed.company.cash;
  crisis.balance = -30;
  Factions.resolveCrisis(resumed, 'copperhead');
  assert.equal(resumed.factionOf('copperhead'), 'freeholds');
  assert.equal(resumed.company.cash, cash);
  assert.match(resumed.getCareer().lines.map((line) => line.label).join(' '), /withdrew backing/);
});

test('CH6 queued Arclight withdrawal survives the sailing and settles its fee once', () => {
  const { g, e } = serviceGame();
  assert.ok(g.bidForService(e.id, 'standard').ok);
  play(g, SERVICE_ROUTE.mobilisationDays);
  assert.ok(g.serviceBook.active.run);
  const before = g.company.cash;
  assert.ok(g.withdrawService().ok);
  assert.equal(g.company.cash, before);
  const loaded = roundTrip(g);
  assert.equal(loaded.serviceBook.active.withdrawAfterRun, true);
  for (let i = 0; i < 10 && loaded.serviceBook.active; i += 1) play(loaded, 1);
  const last = loaded.serviceBook.lastTerm;
  assert.equal(loaded.serviceBook.active, null);
  assert.equal(last.outcome, 'withdrawn');
  const sailingFee = last.missed ? SERVICE_ROUTE.missedCredit : last.late || last.partial ? SERVICE_ROUTE.lateCredit : 0;
  assert.equal(last.credits, SERVICE_ROUTE.withdrawalFee + sailingFee);
  assert.equal(last.accounts.serviceFees, last.credits);
  assert.deepEqual(fleetInvariants(loaded), []);
});

test('CH7 a radio call can be delegated without imposing a standing order', () => {
  const { g, e } = fleetGame();
  e.orders.calls = 'ask';
  startFleetCall(g, e, FLEET_CALLS[0].id);
  assert.ok(g.pendingFleetCall);
  const record = captainRecord(e.ship.captain, g.day, e.id);
  const delegated = record.delegated;
  assert.ok(g.delegateFleetCall().ok);
  assert.equal(record.delegated, delegated + 1);
  assert.equal(e.orders.calls, 'ask');
  assert.equal(g.pendingFleetCall, null);
});

test('CS11 the Cinder tender uses the normal launch and arrival flow for both legs', () => {
  let g = newTestGame();
  const { ore, plates } = CINDER_CHAIN.legs;
  g.ship.location = ore.from;
  const offer = g.getSupplyChainView().offer;
  const qty = CINDER_CHAIN.oreUnits;
  g.market.hold.food = { qty: g.getCargoCapacity() - qty + 1, cost: 160, since: g.day };
  assert.match(g.getSupplyChainView().offer.quote.blocker, /free hold/);
  assert.equal(g.acceptContract(offer.contract.id).ok, false);
  delete g.market.hold.food;
  assert.ok(g.acceptContract(offer.contract.id).ok);
  assert.equal(Trade.reservedFor(g, g.ship.activeContract), qty);
  assert.equal(g.ship.travelPlan.to, ore.to);
  assert.equal(g.passSupplyChain(offer.contract.id).ok, false);
  const raw = g.toSave();
  g = roundTrip(g);
  assert.deepEqual(strip(g.toSave()), strip(raw));
  g.getSuccessChance = () => 100;
  for (let i = 0; i < 12 && g.ship.travelPlan; i += 1) play(g, 1);
  assert.equal(g.ship.location, ore.to);
  assert.equal(g.supplyChain.current.phase, 'processing');
  play(g, CINDER_CHAIN.smeltDays);
  const plateOffer = g.getSupplyChainView().offer;
  assert.equal(plateOffer.contract.origin, plates.from);
  assert.equal(plateOffer.contract.destination, plates.to);
  assert.equal(plateOffer.contract.cargoUnits, qty / CINDER_CHAIN.orePerPlate);
  assert.ok(g.refuel().ok);
  assert.ok(g.acceptContract(plateOffer.contract.id).ok);
  for (let i = 0; i < 12 && g.ship.travelPlan; i += 1) play(g, 1);
  assert.equal(g.ship.location, plates.to);
  assert.equal(g.supplyChain.playerDeliveries, 2);
  assert.equal(g.supplyChain.yardOrdersFilled, 1);
  assert.match(g.getSupplyChainView().reports[0].text, /released 48 machine parts/);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CS12 Windlass takes a passed shipment once and a yard delivery supplies the market', () => {
  const g = newTestGame();
  const offer = g.getSupplyChainView().offer.contract;
  const cash = g.company.cash;
  assert.ok(g.passSupplyChain(offer.id).ok);
  assert.equal(g.passSupplyChain(offer.id).ok, false);
  assert.equal(g.company.cash, cash);
  const g2 = roundTrip(g);
  assert.equal(g2.supplyChain.current.phase, 'carrier');
  assert.equal(g2.getSupplyChainView().reports.filter((report) => /took|passed/.test(report.text)).length, 1);
  g2.day = g2.supplyChain.current.readyDay;
  runSupplyChainDay(g2);
  assert.equal(g2.supplyChain.current.phase, 'processing');
  assert.equal(g2.getSupplyChainView().offer, null);
  g2.day += CINDER_CHAIN.smeltDays;
  runSupplyChainDay(g2);
  const plates = g2.getSupplyChainView().offer.contract;
  assert.equal(plates.cargoUnits, 24);
  const stock = g2.market.stations[plates.destination].parts.stock;
  const price = Trade.midPrice(g2, plates.destination, 'parts');
  assert.ok(g2.passSupplyChain(plates.id).ok);
  g2.day = g2.supplyChain.current.readyDay;
  runSupplyChainDay(g2);
  assert.equal(g2.market.stations[plates.destination].parts.stock, stock + 48);
  assert.ok(Trade.midPrice(g2, plates.destination, 'parts') < price);
  assert.equal(g2.company.cash, cash);
  assert.equal(g2.supplyChain.carrierDeliveries, 2);
  assert.equal(g2.supplyChain.yardOrdersFilled, 1);
  for (let i = 0; i < 170; i += 1) { g2.day += 1; runSupplyChainDay(g2); }
  const later = roundTrip(g2);
  assert.equal(later.supplyChain.watchedBatch, 1);
  assert.ok(later.supplyChain.batch > 5);
  assert.match(later.getSupplyChainView().watchedReports[0].text, /Bellows filled 24 of 24/);
});

test('CS13 an unanswered tender expires into carrier service and a closure can stop the batch', () => {
  const g = newTestGame();
  const offer = g.getSupplyChainView().offer.contract;
  const lane = Reach.laneKey(offer.origin, offer.destination);
  const closure = Reach.forceCondition(g, 'blockade', lane);
  closure.until = offer.expiryDay + 25;
  play(g, CINDER_CHAIN.offerDays);
  assert.equal(g.getSupplyChainView().offer, null);
  assert.equal(g.supplyChain.current.phase, 'waiting');
  assert.match(g.getSupplyChainView().reports[0].text, /tender expired/);
  assert.equal(g.acceptContract(offer.id).ok, false);
  play(g, CINDER_CHAIN.blockedPickupDays);
  assert.equal(g.supplyChain.current, null);
  assert.equal(g.supplyChain.carrierDeliveries, 0);
  assert.match(g.getSupplyChainView().reports[0].text, /lost its pickup window.*no ore/);
  assert.equal(g.supplyChain.yardOrdersFilled, 0);
});

test('CS14 a late partial ore load pays the fee and gives the mill half its input', () => {
  const g = newTestGame();
  g.ship.location = CINDER_CHAIN.legs.ore.from;
  assert.ok(g.acceptContract(g.getSupplyChainView().offer.contract.id).ok);
  g.day = g.supplyChain.current.dueDay + 1;
  g.resolveContract('PARTIAL');
  g.ship.travelPlan = null;
  assert.equal(g.ledger[g.day].fees, CINDER_CHAIN.lateFee);
  assert.equal(g.supplyChain.current.quantity, CINDER_CHAIN.oreUnits / 2);
  assert.match(g.getSupplyChainView().reports[0].text, /partial load after the deadline/);
  g.day += CINDER_CHAIN.smeltDays;
  runSupplyChainDay(g);
  assert.equal(g.getSupplyChainView().offer.contract.cargoUnits, 12);
});

test('CS15 returning a manifest hands off replacement freight instead of paying twice', () => {
  const g = newTestGame();
  g.ship.location = CINDER_CHAIN.legs.ore.from;
  const original = g.company.cash;
  assert.ok(g.acceptContract(g.getSupplyChainView().offer.contract.id).ok);
  assert.ok(g.abandonContract().ok);
  assert.equal(g.company.cash, original);
  assert.equal(g.supplyChain.current.phase, 'carrier');
  assert.equal(g.ship.activeContract, null);
  const loaded = roundTrip(g);
  assert.equal(loaded.ship.travelPlan.contractId, null);
  assert.match(loaded.getSupplyChainView().reports[1].text, /replacement ore load/);
  loaded.day = loaded.supplyChain.current.readyDay;
  runSupplyChainDay(loaded);
  assert.equal(loaded.supplyChain.carrierDeliveries, 1);
  assert.equal(loaded.supplyChain.playerDeliveries, 0);
});

test('CS16 older careers acquire the chain and damaged manifests release the voyage', () => {
  const g = newTestGame();
  const old = g.toSave();
  delete old.supplyChain;
  const loaded = GameSession.fromSave(old);
  assert.ok(loaded.getSupplyChainView().offer);
  assert.equal(loaded.company.cash, g.company.cash);
  g.ship.location = CINDER_CHAIN.legs.ore.from;
  assert.ok(g.acceptContract(g.getSupplyChainView().offer.contract.id).ok);
  const damaged = g.toSave();
  damaged.supplyChain.current.quantity = 7;
  const repaired = GameSession.fromSave(damaged);
  assert.equal(repaired.ship.activeContract, null);
  assert.equal(repaired.ship.travelPlan.contractId, null);
  assert.equal(repaired.supplyChain.current.phase, 'waiting');
  assert.deepEqual(fleetInvariants(repaired), []);
});

test('CS17 an eligible fleet captain can take the tender while the flagship stays at its own port', () => {
  const { g, e } = fleetGame();
  while (e.crew.length < Math.max(e.ship.minCrew, 2)) assert.ok(g.hireToFleet(e.id, 0).ok);
  const offer = g.getSupplyChainView().offer.contract;
  assert.equal(g.assignSupplyChain(offer.id, e.id).ok, false);
  e.ship.location = offer.origin;
  assert.equal(g.getSupplyChainView().fleet[0].blocker, null);
  assert.ok(g.assignSupplyChain(offer.id, e.id).ok);
  assert.equal(g.ship.travelPlan, null);
  assert.equal(g.supplyChain.current.entryId, e.id);
  assert.equal(e.totals.income, Math.round(offer.payout * 0.2));
  assert.equal(g.acceptContract(offer.id).ok, false);
  const loaded = roundTrip(g);
  loaded.getSuccessChance = () => 100;
  const ship = loaded.getFleetShip(e.id);
  assert.equal(ship.ship.travelPlan.contractId, offer.id);
  for (let i = 0; i < 10 && ship.ship.travelPlan; i += 1) play(loaded, 1);
  assert.equal(ship.totals.income, offer.payout);
  assert.equal(loaded.supplyChain.playerDeliveries, 1);
  assert.equal(loaded.supplyChain.current.phase, 'processing');
  assert.equal(loaded.supplyChain.reports[0].shipName, ship.ship.name);
  assert.deepEqual(fleetInvariants(loaded), []);
});

test('CS18 the Cinder chart renders launch, handoff, and dispatch tracking from game state', () => {
  const g = newTestGame();
  const output = {};
  const ui = Object.create(UIController.prototype);
  ui.el = (id) => output[id] ??= {};
  ui.mapOverview = true;
  ui.renderBridge(g, g.getMetrics());
  assert.match(output['panel-bridge'].innerHTML, /View The Cinder Belt[\s\S]*Supply chain/);
  ui.mapOverview = false;
  ui.mapRegion = CINDER_CHAIN.region;
  ui.renderBridge(g, g.getMetrics());
  assert.match(output['panel-bridge'].innerHTML, /Plan trip to pickup/);
  g.ship.location = CINDER_CHAIN.legs.ore.from;
  const offer = g.getSupplyChainView().offer.contract;
  ui.renderBridge(g, g.getMetrics());
  assert.match(output['panel-bridge'].innerHTML, /data-action="accept" data-arg="CB-1-ore"\s*>Take shipment/);
  assert.ok(g.passSupplyChain(offer.id).ok);
  ui.renderBridge(g, g.getMetrics());
  assert.match(output['panel-bridge'].innerHTML, /Windlass Freight has the load/);
  assert.match(output['panel-bridge'].innerHTML, /Windlass Freight, in transit/);
  assert.match(output['panel-bridge'].innerHTML, /You passed the ore shipment to Windlass Freight/);
});

test('CS19 a standing ore assignment ships successive batches while the flagship works elsewhere', () => {
  let { g, e } = fleetGame();
  const { ore, plates } = CINDER_CHAIN.legs;
  const flagship = g.ship.location;
  while (e.crew.length < Math.max(e.ship.minCrew, 2)) assert.ok(g.hireToFleet(e.id, 0).ok);
  e.ship.location = ore.to;
  assert.ok(g.setCinderOreRoute(e.id, true).ok);
  const other = g.contractBoard.contracts.find((contract) => !g.getContractBlocker(contract) && !CONTRACT_TYPES[contract.type].illegal);
  assert.ok(other && g.acceptContract(other.id).ok);
  g = roundTrip(g);
  e = g.getFleetShip(e.id);
  g.getSuccessChance = () => 100;
  play(g, 1);
  assert.equal(e.ship.travelPlan?.to, ore.from);
  assert.ok(e.ship.activeContract?.backload > 0);
  assert.equal(e.ship.activeContract.destination, ore.from);
  assert.equal(g.supplyChain.oreRouteDeliveries, 0);
  assert.notEqual(g.ship.location, ore.from);
  for (let i = 0; i < 14 && e.ship.activeContract?.id !== 'CB-1-ore'; i += 1) play(g, 1);
  assert.ok(e.totals.backloadIncome > 0);
  assert.equal(e.ship.activeContract?.id, 'CB-1-ore');
  assert.equal(e.ship.activeContract.payout, CINDER_CHAIN.oreRoute.pay);
  assert.equal(g.supplyChain.current.regular, true);
  g = roundTrip(g);
  e = g.getFleetShip(e.id);
  g.getSuccessChance = () => 100;
  for (let i = 0; i < 55 && g.supplyChain.oreRouteDeliveries < 2; i += 1) play(g, 1);
  assert.ok(g.ship.totalMissionsCompleted > 0);
  assert.notEqual(g.ship.location, flagship);
  assert.equal(g.supplyChain.oreRouteDeliveries, 2);
  assert.ok(g.supplyChain.firstOreRouteDeliveryDay < g.day);
  assert.equal(g.supplyChain.current.phase, 'processing');
  assert.equal(e.ship.location, ore.to);
  const reports = g.supplyChain.reports;
  assert.ok(reports.some((row) => row.leg === 'plates' && row.kind === 'success' && row.actor === 'carrier'));
  assert.ok(reports.some((row) => row.kind === 'yard' && row.quantity === CINDER_CHAIN.oreUnits / CINDER_CHAIN.orePerPlate));
  assert.ok(g.market.stations[plates.to].parts.stock > 0);
  assert.equal(reports[0].shipName, e.ship.name);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CS20 ending the ore run lets loaded freight settle and releases following work to Windlass', () => {
  let { g, e } = fleetGame();
  e.ship.location = CINDER_CHAIN.legs.ore.from;
  g.getSuccessChance = () => 100;
  assert.ok(g.setCinderOreRoute(e.id, true).ok);
  play(g, 1);
  assert.equal(e.ship.activeContract?.id, 'CB-1-ore');
  assert.ok(g.setCinderOreRoute(e.id, false).ok);
  assert.equal(g.setCinderOreRoute(e.id, false).ok, false);
  g = roundTrip(g);
  e = g.getFleetShip(e.id);
  g.getSuccessChance = () => 100;
  assert.equal(g.supplyChain.oreRouteEntryId, null);
  play(g, 42);
  assert.equal(g.supplyChain.oreRouteDeliveries, 1);
  assert.ok(g.supplyChain.reports.some((row) => row.batch > 1 && row.leg === 'ore' && row.actor === 'carrier'));
  assert.equal(e.ship.location, CINDER_CHAIN.legs.ore.to);
  assert.equal(e.ship.travelPlan, null);
  assert.equal(e.orders.hold, true);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CS21 closed lanes let ore tenders pass without breaking the regular assignment', () => {
  const { g, e } = fleetGame();
  const { from, to } = CINDER_CHAIN.legs.ore;
  while (e.crew.length < Math.max(e.ship.minCrew, 2)) assert.ok(g.hireToFleet(e.id, 0).ok);
  e.ship.location = from;
  g.getSuccessChance = () => 100;
  const closure = Reach.forceCondition(g, 'blockade', Reach.laneKey(from, to));
  closure.until = g.day + CINDER_CHAIN.offerDays + 2;
  assert.ok(g.setCinderOreRoute(e.id, true).ok);
  assert.match(g.getSupplyChainView().oreRoute.assigned.status, /lane is closed/);
  play(g, CINDER_CHAIN.offerDays);
  assert.equal(e.ship.activeContract, null);
  assert.equal(g.supplyChain.current.phase, 'waiting');
  play(g, 4);
  assert.ok(g.supplyChain.reports.some((row) => row.leg === 'ore' && row.kind === 'dispatch' && row.actor === 'carrier'));
  assert.equal(g.supplyChain.oreRouteEntryId, e.id);
  assert.equal(g.supplyChain.oreRouteDeliveries, 0);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CS22 the map exposes the ore assignment and prevents overlapping route orders', () => {
  const { g, e } = fleetGame();
  g.status = 'freeplay';
  g.reputation = 100;
  assert.match(g.setCinderOreRoute(e.id, true).message, /transit licence/);
  g.gateLicence = { day: g.day };
  const output = {};
  const ui = Object.create(UIController.prototype);
  ui.el = (id) => output[id] ??= {};
  ui.mapRegion = CINDER_CHAIN.region;
  ui.renderBridge(g, g.getMetrics());
  assert.match(output['panel-bridge'].innerHTML, /data-action="ore-route-assign"/);
  assert.ok(g.setCinderOreRoute(e.id, true).ok);
  assert.equal(g.setCinderOreRoute(e.id, true).ok, false);
  assert.match(g.bidForService(e.id, 'priority').message, /assigned to the Cinder Ore Run/);
  assert.match(g.setFleetOrder(e.id, 'hold', true).message, /End the ore assignment/);
  ui.renderBridge(g, g.getMetrics());
  assert.match(output['panel-bridge'].innerHTML, /data-action="ore-route-release"/);
  assert.ok(g.setCinderOreRoute(e.id, false).ok);
  g.serviceBook.trials = Array(SERVICE_ROUTE.trialsAgainstIncumbent).fill(true);
  assert.ok(g.bidForService(e.id, 'discount').ok);
  assert.match(g.setCinderOreRoute(e.id, true).message, /committed to the Arclight Supply Run/);
  const damaged = g.toSave();
  damaged.supplyChain.oreRouteEntryId = e.id;
  assert.equal(GameSession.fromSave(damaged).supplyChain.oreRouteEntryId, null);
});

test('FC1 map dispatch queues after the current job and can authorize remote work one job at a time', () => {
  let { g, e } = fleetGame();
  const origin = e.ship.location;
  while (e.crew.length < e.ship.minCrew) assert.ok(g.hireToFleet(e.id, 0).ok);
  g.setFleetOrder(e.id, 'risk', 'bold');
  const target = systemById[origin].connectedSystems.find((id) => systemById[id].region === systemById[origin].region);
  const preview = g.previewFleetDispatch(e.id, target);
  assert.equal(preview.blocked, 0);
  assert.ok(preview.days > 0 && preview.legs.length);
  assert.ok(g.fleetCommandAction('ship-dispatch', e.id, target, 'hold').ok);
  play(g, 1);
  assert.equal(e.ship.travelPlan?.to, target);
  assert.ok(g.fleetCommandAction('ship-dispatch', e.id, origin, 'port').ok);
  assert.ok(g.setFleetOrder(e.id, 'authority', 'approval').ok);
  g = roundTrip(g);
  e = g.getFleetShip(e.id);
  assert.equal(e.ship.travelPlan.to, target);
  assert.equal(e.orders.dispatch.port, origin);
  assert.ok(g.previewFleetDispatch(e.id, origin).days > e.ship.travelPlan.daysRemaining);
  for (let n = 0; n < 24 && !g.getShipJobOffers(e.id).length; n += 1) play(g, 1);
  assert.equal(e.ship.location, origin);
  assert.equal(e.ship.travelPlan, null);
  const candidate = g.getShipJobOffers(e.id)[0]?.contract;
  assert.ok(candidate, 'Captain brought back an offer for approval');
  g = roundTrip(g);
  assert.ok(g.fleetCommandAction('ship-job', e.id, candidate.id).ok);
  assert.equal(g.fleetCommandAction('ship-job', e.id, candidate.id).ok, false);
  assert.equal(g.ship.travelPlan, null);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC2 the charter supports five groups of five and moves ships without duplicating membership', () => {
  const g = newFleetCommandGame();
  const ids = ['flagship', ...g.fleet.map(({ id }) => id)];
  assert.equal(ids.length, 25);
  for (let i = 0; i < 5; i += 1) {
    assert.ok(g.fleetCommandAction('create', `Division ${i + 1}`).ok);
    const group = g.fleetCommand.groups.at(-1);
    for (const id of ids.slice(i * 5, i * 5 + 5)) assert.ok(g.fleetCommandAction('assign', id, group.id).ok);
  }
  const [first, second] = g.fleetCommand.groups;
  assert.match(g.fleetCommandAction('create', 'Excess').message, /five fleets/);
  assert.ok(g.fleetCommandAction('assign', 'flagship', second.id).ok);
  assert.equal(g.taskFleetFor('flagship'), second);
  assert.equal(first.members.some(({ id }) => id === 'flagship'), false);
  assert.match(g.quoteFleetShip({ price: 2 }).outrightBlocker, /25 ships/);
  assert.equal(g.getFleetSaleQuote(g.fleet[0]).blocker, 'Remove the ship from its fleet before selling it.');
  const output = {};
  const ui = Object.create(UIController.prototype);
  ui.el = (id) => output[id] ??= {};
  ui.renderFleet(g, g.getMetrics());
  assert.match(output['panel-fleet'].innerHTML, /5\/5 fleets/);
  assert.equal(output['panel-fleet'].innerHTML.match(/class="command-fleet"/g).length, 5);
  assert.deepEqual(roundTrip(g).fleetCommand, g.fleetCommand);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CM1 carrier formations use command points and preserve more than five ships across saves', () => {
  const hulls = ['warden', 'mule', 'pathfinder', 'kestrel', 'pathfinder', 'kestrel', 'pathfinder', 'kestrel'];
  const { game, group, carrier } = newCarrierCommandGame({ hulls });
  const extra = game.fleet.filter(({ id }) => id !== carrier.id).slice(2);
  for (const unit of extra.slice(0, 5)) assert.ok(game.fleetCommandAction('assign', unit.id, group.id).ok);
  const cap = game.getFleetCommandView().groups[0];
  assert.equal(cap.points, 12);
  assert.equal(cap.members.length, 8);
  assert.match(game.fleetCommandAction('assign', extra[5].id, group.id).message, /13 of 12 command points/);
  const loaded = roundTrip(game);
  assert.deepEqual(loaded.fleetCommand.groups[0].members, group.members);
  assert.equal(loaded.getFleetCommandView().groups[0].points, 12);
  assert.equal(loaded.getFlightDeckView(carrier.id).craft.length, 1);
  assert.deepEqual(fleetInvariants(loaded), []);
});

test('CM2 an HQ mandate binds to the serving commander and gates actual distress spending', () => {
  const { game, group, carrier, escort } = newCarrierCommandGame();
  const order = (...args) => game.fleetCommandAction('order', group.id, ...args);
  assert.ok(order('authority', 'ask').ok);
  assert.ok(game.fleetCommandAction('group-dispatch', group.id, 'arclight-yard', 'hold').ok);
  play(game, 1);
  game.publicDistress.nextBySector.reach = game.day + 12;
  game.publicDistress.calls = [{ id: 'PD-91', ship: 'MV Drift Lantern', company: null, kind: 'drive', port: 'hollow-drift',
    opened: game.day, deadline: game.day + 6, assistance: null, outcome: null, closed: null }];
  coordinatePatrolRelief(game);
  assert.match(game.getPublicDistressView()[0].request.reason, /asks before diverting/);
  assert.equal(game.getPublicDistressView()[0].assistance, null);
  assert.ok(order('authority', 'discretion').ok);
  assert.ok(order('departure-cap', '0').ok);
  carrier.ship.fuel = 0;
  coordinatePatrolRelief(game);
  assert.match(game.getPublicDistressView()[0].request.reason, /Departure costs/);
  assert.ok(order('commander', escort.id).ok);
  assert.equal(game.getFleetCommandView().groups[0].mandate.mode, 'ask');
  assert.equal(game.getFleetCommandView().groups[0].mandate.changedCommand, true);
  assert.ok(order('commander', carrier.id).ok);
  assert.ok(order('departure-cap', '20000').ok);
  const loaded = roundTrip(game);
  assert.equal(loaded.getFleetCommandView().groups[0].mandate.captain, carrier.ship.captain.name);
  coordinatePatrolRelief(loaded);
  assert.equal(loaded.getPublicDistressView()[0].assistance.authorization, 'auto');
  for (let day = 0; day < 6 && !loaded.getPublicDistressView()[0].outcome; day++) play(loaded, 1);
  assert.equal(loaded.getPublicDistressView()[0].outcome, 'rescued');
});

test('CM3 a live player order and manually launched Flint affect a remote carrier battle across reload', () => {
  const { game, group, carrier, freight, escort } = newCarrierCommandGame();
  assert.ok(game.fleetCommandAction('order', group.id, 'battle-policy', 'engage').ok);
  assert.ok(game.fleetCommandAction('group-job', group.id, 'hollow-drift').ok);
  group.run.contact = { opens: game.day + 1, threat: 68, enemy: 'raiders', rng: new RNG(9).getState(),
    fight: null, date: null, callDay: null, reply: null, helped: null };
  play(game, 1);
  const action = game.fleetCommandAction.bind(game);
  game.ship.location = 'lantern-gate';
  assert.match(action('radio-order', group.id, escort.id, 'screen', freight.id).message, /Out of live contact/);
  assert.equal(action('radio-flight', group.id, carrier.id, 'RC-1', 'intercept').ok, false);
  game.ship.location = 'new-canaan';
  assert.ok(action('radio-order', group.id, escort.id, 'screen', freight.id).ok);
  assert.ok(action('radio-flight', group.id, carrier.id, 'RC-1', 'intercept').ok);
  const loaded = roundTrip(game);
  const alert = loaded.getFleetCombatAlerts()[0];
  assert.equal(alert.radio.ships.find(({ id }) => id === escort.id).current, 'screen|' + freight.id);
  assert.equal(alert.radio.flights[0].status, 'out');
  assert.equal(alert.radio.flights[0].hostId, carrier.id);
  play(loaded, 1);
  const underway = loaded.fleetCommand.groups[0].run.contact;
  assert.match(underway.fight.lines.join(' '), /moves to screen/);
  assert.ok(underway.fight.sorties[0].rounds >= 1);
  assert.ok(loaded.fleetCommandAction('radio-order', group.id, escort.id, 'delegate').ok);
  assert.ok(!loaded.getFleetCombatAlerts()[0].radio.ships.find(({ id }) => id === escort.id).current);
});

test('CM4 the HQ queue shows fleet work beyond a mandate, then a raised cap permits a real departure', () => {
  const { game, group } = newCarrierCommandGame();
  const order = (...args) => game.fleetCommandAction('order', group.id, ...args);
  assert.ok(order('authority', 'ask').ok);
  assert.ok(game.fleetCommandAction('group-dispatch', group.id, 'arclight-yard', 'sector').ok);
  play(game, 1);
  assert.equal(group.run, null);
  assert.ok(headquartersView(game).decisions.some(({ anchor }) => anchor === 'hq-command-' + group.id));
  for (const { ship } of game.fleet) ship.fuel = 0;
  assert.ok(order('authority', 'limits').ok);
  assert.ok(order('departure-cap', '0').ok);
  assert.ok(order('risk-ceiling', '90').ok);
  play(game, 1);
  assert.equal(group.run, null);
  assert.match(headquartersView(game).command.groups[0].requestedOffers[0].reason, /Departure costs/);
  assert.ok(order('departure-cap', '20000').ok);
  play(game, 1);
  assert.equal(group.run?.job?.automatic, true);
  const paidAtLaunch = group.costs - group.run.job.departureCosts;
  assert.ok(paidAtLaunch > 0 && paidAtLaunch <= 20000);
});

test('FC3 a five-ship convoy and a survey fleet run paid work concurrently after a reload', () => {
  let g = newFleetCommandGame({ shipCount: 8 });
  const from = g.ship.location;
  const convoy = g.fleet.slice(0, 5);
  const survey = g.fleet.slice(5);
  assert.ok(g.fleetCommandAction('create', 'Heavy Cargo').ok);
  assert.ok(g.fleetCommandAction('create', 'Survey Office').ok);
  const [cargoGroup, surveyGroup] = g.fleetCommand.groups;
  for (const [group, ships] of [[cargoGroup, convoy], [surveyGroup, survey]]) {
    for (const [i, e] of ships.entries()) {
      assert.ok(g.fleetCommandAction('assign', e.id, group.id).ok);
      assert.ok(g.fleetCommandAction('order', group.id, 'role', group === surveyGroup ? 'survey' : i < 3 ? 'cargo' : 'escort', e.id).ok);
    }
    assert.ok(g.fleetCommandAction('group-dispatch', group.id, from, 'sector').ok);
  }
  assert.ok(g.fleetCommandAction('order', surveyGroup.id, 'duty', 'survey').ok);
  const cargoOffer = g.getFleetCommandView().groups[0].offers.find((offer) => !offer.blocker);
  assert.ok(cargoOffer);
  assert.ok(g.fleetCommandAction('group-job', cargoGroup.id, cargoOffer.to).ok);
  assert.equal(new Set(convoy.map((entry) => entry.ship.travelPlan.to)).size, 1);
  assert.equal(g.fleetCommandAction('group-job', cargoGroup.id, cargoOffer.to).ok, false);
  play(g, 1);
  assert.ok(g.fleetCommand.groups.every((group) => group.run?.job));
  assert.equal(g.ship.travelPlan, null);
  g = roundTrip(g);
  for (const id of [cargoGroup.id, surveyGroup.id]) assert.ok(g.fleetCommandAction('order', id, 'hold').ok);
  for (let i = 0; i < 35 && g.fleetCommand.groups.some(({ run }) => run); i += 1) play(g, 1);
  for (const group of g.fleetCommand.groups) {
    assert.equal(group.run, null);
    assert.equal(group.receipts.length, 1);
    assert.equal(group.income, group.receipts[0].paid);
    assert.ok(group.costs > 0);
    for (const { id } of group.members) {
      assert.ok(g.getFleetShip(id).crew.some((person) => person.crewJobs?.[0].result === group.receipts[0].result));
    }
  }
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC4 the flagship can sail with a fleet and resume separate work on release', () => {
  let g = newFleetCommandGame({ shipCount: 3 });
  const from = g.ship.location;
  const to = systemById[from].connectedSystems[0];
  assert.ok(g.fleetCommandAction('create', 'Flag Division').ok);
  const id = g.fleetCommand.groups[0].id;
  assert.ok(g.fleetCommandAction('assign', 'flagship', id).ok);
  const e = g.fleet[0];
  assert.ok(g.fleetCommandAction('assign', e.id, id).ok);
  assert.ok(g.fleetCommandAction('group-dispatch', id, to, 'hold').ok);
  play(g, 1);
  assert.equal(g.ship.travelPlan, null, 'the flagship waits for the player');
  assert.ok(g.fleetCommandAction('group-sail', id).ok);
  assert.equal(g.ship.travelPlan.to, to);
  assert.equal(g.ship.travelPlan.totalDays, e.ship.travelPlan.totalDays);
  assert.equal(g.fleetCommandAction('assign', 'flagship', null).ok, false);
  g = roundTrip(g);
  for (let i = 0; i < 30 && g.fleetCommand.groups[0].run; i += 1) play(g, 1);
  assert.equal(g.ship.location, to);
  assert.equal(g.getFleetShip(e.id).ship.location, to);
  assert.ok(g.fleetCommandAction('assign', 'flagship', null).ok);
  assert.equal(g.taskFleetFor('flagship'), null);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC5 routine spending respects the saved daily cap and the ship can leave when it is raised', () => {
  let { g, e } = fleetGame();
  while (e.crew.length < e.ship.minCrew) assert.ok(g.hireToFleet(e.id, 0).ok);
  const to = systemById[e.ship.location].connectedSystems[0];
  e.ship.fuel = 0;
  assert.ok(g.setFleetOrder(e.id, 'spendLimit', 0).ok);
  assert.ok(g.fleetCommandAction('ship-dispatch', e.id, to, 'hold').ok);
  assert.match(g.fleetStatus(e).text, /spending limit/);
  play(g, 1);
  assert.equal(e.ship.travelPlan, null);
  assert.equal(e.ship.fuel, 0);
  g = roundTrip(g);
  e = g.getFleetShip(e.id);
  assert.equal(e.orders.spendLimit, 0);
  assert.ok(g.setFleetOrder(e.id, 'spendLimit', 2500).ok);
  play(g, 1);
  assert.equal(e.ship.travelPlan?.to, to);
  assert.ok(e.dailySpend.amount > 0 && e.dailySpend.amount <= 2500);
  assert.ok(e.totals.costs > e.dailySpend.amount, 'Payroll and dock costs are still charged');
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC6 charter pay scales are floors, and company, formation and ship ledgers book the same rates', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  let entry = g.fleet[0];
  const captain = entry.ship.captain;
  const contracted = captain.wage;
  assert.ok(g.fleetCommandAction('create', 'Pay Crew').ok);
  const { id } = g.fleetCommand.groups[0];
  assert.ok(g.fleetCommandAction('assign', entry.id, id).ok);
  assert.ok(g.setCompanyPayScales({ crew: 350, officer: 400, pilot: 450, captain: 500, commander: 650 }).ok);
  assert.equal(g.crewDailyPay(captain, entry), 650);
  assert.equal(captain.wage, contracted);
  assert.equal(g.crewDailyPay(g.founder), 0);
  const due = g.dailyWages + g.fleetWages;
  const hire = g.company.availableCrew.findIndex((crew) => crew.wage < 350);
  assert.ok(hire >= 0);
  const cash = g.company.cash;
  assert.ok(g.hireToFleet(entry.id, hire).ok);
  assert.equal(cash - g.company.cash, 350);
  g = roundTrip(g);
  entry = g.fleet[0];
  assert.equal(g.dailyWages + g.fleetWages, due + 350);
  const costBefore = g.fleetCommand.groups[0].costs;
  const shipCostBefore = entry.totals.costs;
  play(g, 1);
  assert.equal(g.ledger[g.day].wages, due + 350);
  assert.equal(g.fleetCommand.groups[0].costs - costBefore, entry.totals.costs - shipCostBefore);
  assert.equal(g.setCompanyPayScales({ ...g.payScales, pilot: -1 }).ok, false);
  assert.equal(g.payScales.pilot, 450);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC7 fleet crew can accept a counteroffer and leave at the next dock after repeated refusals', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  const entry = g.fleet[0];
  const hand = entry.crew[1];
  hand.wage = hand.baseWage = 80;
  hand.raiseAsk = { day: g.day, amount: 180 };
  assert.equal(g.crewPayDecision(entry.id, 1, 'counter', 85).ok, false);
  assert.ok(hand.raiseAsk);
  assert.ok(g.crewPayDecision(entry.id, 1, 'counter', 169).ok);
  assert.equal(hand.wage, 169);
  hand.wage = hand.baseWage = 10;
  hand.raiseRefusals = 2;
  hand.raiseAsk = { day: g.day, amount: 205 };
  assert.ok(g.crewPayDecision(entry.id, 1, 'refuse').ok);
  assert.ok(hand.leavingForPay);
  play(g, 1);
  assert.ok(!entry.crew.includes(hand));
  assert.ok(entry.reports.some((line) => /left for a better-paying berth/.test(line)));
  assert.deepEqual(fleetInvariants(g), []);
});

function strandedFleetGame() {
  const g = newFleetCommandGame({ shipCount: 3 });
  const [entry, helper] = g.fleet;
  const port = systemById[entry.ship.location].connectedSystems[0];
  assert.ok(g.setFleetOrder(entry.id, 'calls', 'ask').ok);
  assert.ok(g.fleetCommandAction('ship-dispatch', entry.id, port, 'hold').ok);
  play(g, 1);
  assert.equal(entry.ship.travelPlan.to, port);
  entry.ship.fuel = 0;
  play(g, 1);
  assert.equal(entry.rescue?.port, port);
  assert.ok(entry.rescue.units > 0);
  return { g, entry, helper, port };
}

test('FC8 a real fuel shortage opens a saved distress call without pausing independent work', () => {
  let { g, entry, port } = strandedFleetGame();
  assert.ok(g.canAdvance());
  const day = g.day;
  const left = entry.ship.travelPlan.daysRemaining;
  let view = g.getFleetReliefView()[0];
  const balance = g.company.cash;
  assert.ok(g.fleetCommandAction('relief-tender', entry.id).ok);
  assert.equal(g.fleetCommandAction('relief-tender', entry.id).ok, false);
  assert.equal(balance - g.company.cash, view.cost);
  g = roundTrip(g);
  entry = g.fleet[0];
  view = g.getFleetReliefView()[0];
  assert.equal(view.tenderDay, day + 1);
  play(g, 1);
  assert.equal(entry.rescue, null);
  assert.ok(entry.ship.travelPlan ? entry.ship.travelPlan.daysRemaining < left : entry.ship.location === port);
  assert.match(entry.reports.join(' '), /booked tender delivered fuel/);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC9 a relief ship transfers real fuel and an unanswered call has a higher cost', () => {
  const { g, entry, helper, port } = strandedFleetGame();
  helper.ship.location = port;
  helper.ship.fuel = helper.ship.fuelCapacity;
  const fuel = helper.ship.fuel;
  const units = entry.rescue.units;
  assert.ok(g.fleetCommandAction('relief-ship', entry.id, helper.id).ok);
  play(g, 1);
  assert.equal(entry.rescue, null);
  assert.equal(helper.ship.fuel, fuel - units);
  assert.match(entry.reports.join(' '), /got fuel to the ship/);
  const flagship = strandedFleetGame();
  flagship.g.ship.location = flagship.port;
  const flagshipFuel = flagship.g.ship.fuel;
  const transfer = flagship.entry.rescue.units;
  assert.ok(flagship.g.fleetCommandAction('relief-flagship', flagship.entry.id).ok);
  assert.equal(flagship.g.ship.fuel, flagshipFuel - transfer);
  assert.equal(flagship.entry.rescue, null);
  const ignored = strandedFleetGame();
  const cap = ignored.entry.ship.captain;
  const startingTrust = cap.captainRecord.trust;
  const onTime = ignored.g.getFleetReliefView()[0].cost;
  const due = ignored.entry.rescue.due;
  play(ignored.g, due - ignored.g.day);
  assert.ok(ignored.entry.rescue);
  play(ignored.g, 1);
  assert.equal(ignored.entry.rescue, null);
  assert.equal(cap.captainRecord.trust, startingTrust - 8);
  assert.ok(ignored.g.ledger[due + 1].fuel > onTime);
  assert.deepEqual(fleetInvariants(ignored.g), []);
});

test('FC10 a stolen hull leaves the payroll and is recovered through a saved registry case', () => {
  let { game: g, entry } = newRecoveryGame();
  const id = g.shipRecovery[0].id;
  assert.equal(g.getFleetShip(entry.id), null);
  assert.equal(g.fleetWages, 0);
  assert.ok(!JSON.stringify(g.getShipRecoveryView()).includes('"location"'));
  assert.equal(g.getShipRecoveryView()[0].clue, 'hollow-drift');
  assert.ok(g.fleetCommandAction('ship-recovery', id, 'file').ok);
  assert.equal(g.fleetCommandAction('ship-recovery', id, 'file').ok, false);
  g = roundTrip(g);
  assert.equal(g.getShipRecoveryView()[0].clue, 'arclight-yard');
  assert.equal(g.fleetCommandAction('ship-recovery', id, 'seizure').ok, false);
  assert.ok(g.travel('arclight-yard').ok);
  for (let i = 0; i < 12 && g.ship.travelPlan; i += 1) play(g, 1);
  assert.equal(g.ship.location, 'arclight-yard');
  if (g.pendingEvent?.id === 'intro-marrow') assert.ok(g.chooseEventOption(2).ok);
  assert.ok(g.fleetCommandAction('ship-recovery', id, 'search').ok);
  assert.ok(g.fleetCommandAction('ship-recovery', id, 'seizure').ok);
  assert.equal(g.fleetCommandAction('ship-recovery', id, 'seizure').ok, false);
  const restored = g.getFleetShip(entry.id);
  assert.equal(restored.ship.registry, entry.ship.registry);
  assert.equal(restored.ship.captain, null);
  assert.equal(restored.orders.hold, true);
  assert.equal(g.shipRecovery[0].outcome, 'seizure');
  assert.equal(g.stats.fleetRecovered, 1);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC11 a recovery lead moves and an ignored case can go cold', () => {
  const { game: g } = newRecoveryGame();
  const id = g.shipRecovery[0].id;
  const deadline = g.shipRecovery[0].expires;
  play(g, 6);
  assert.notEqual(g.shipRecovery[0].location, 'arclight-yard');
  assert.equal(g.getShipRecoveryView()[0].clue, 'hollow-drift');
  play(g, deadline - g.day + 1);
  assert.equal(g.shipRecovery[0].outcome, 'escaped');
  assert.equal(g.shipRecovery[0].hull, null);
  assert.equal(g.fleetCommandAction('ship-recovery', id, 'search').ok, false);
  assert.equal(g.fleet.length, 0);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC12 the Kittiwake carries the original skiff through a saved voyage and can deploy it again', () => {
  let g = newHangarGame();
  const stored = g.ship.hangar.stored;
  assert.equal(g.getHangarView().state, 'berthed');
  assert.equal(g.fleet.length, 0);
  assert.ok(g.travel('arclight-yard').ok);
  assert.equal(g.fleetCommandAction('unberth-skiff').ok, false);
  g = roundTrip(g);
  for (let i = 0; i < 15 && g.ship.travelPlan; i += 1) play(g, 1);
  assert.equal(g.ship.location, 'arclight-yard');
  if (g.pendingEvent?.id === 'intro-marrow') assert.ok(g.chooseEventOption(2).ok);
  assert.equal(g.getHangarView().state, 'berthed');
  assert.ok(g.fleetCommandAction('unberth-skiff').ok);
  assert.equal(g.fleetCommandAction('unberth-skiff').ok, false);
  let [entry] = g.fleet;
  assert.equal(entry.ship.location, g.ship.location);
  assert.equal(entry.ship.name, stored.name);
  assert.equal(entry.ship.registry, stored.registry);
  assert.equal(entry.ship.integrity, stored.compartments.hull);
  assert.equal(entry.ship.fuel, stored.fuel);
  assert.equal(entry.ship.captain, null);
  assert.equal(entry.orders.hold, true);
  assert.ok(g.setFleetOrder(entry.id, 'authority', 'approval').ok);
  assert.ok(g.setFleetOrder(entry.id, 'spendLimit', 2500).ok);
  assert.ok(g.hireToFleet(entry.id, 0).ok);
  const pilot = entry.ship.captain;
  entry.ship.applyDamage(3);
  entry.ship.ordnance.decoys--;
  const id = entry.id;
  assert.ok(g.fleetCommandAction('berth-skiff').ok);
  assert.ok(g.company.crew.includes(pilot));
  assert.equal(g.getHangarView().state, 'berthed');
  g = roundTrip(g);
  assert.ok(g.fleetCommandAction('unberth-skiff').ok);
  entry = g.getFleetShip(id);
  assert.equal(entry.ship.integrity, stored.compartments.hull - 3);
  assert.equal(stores(entry.ship, 'decoys'), stored.ordnance.decoys - 1);
  assert.equal(entry.crew.length, 0);
  assert.equal(entry.orders.authority, 'approval');
  assert.equal(entry.orders.spendLimit, 2500);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FC13 old Kittiwake saves and shipyard trade-ins preserve the skiff hull', () => {
  let g = newHangarGame();
  const raw = g.toSave();
  const { name, registry, templateId, hullClass } = raw.ships[0].hangar;
  raw.ships[0].hangar = { name, registry, templateId, hullClass };
  g = GameSession.fromSave(raw);
  assert.equal(g.getHangarView().state, 'berthed');
  g.ship.location = 'new-canaan';
  g.company.cash = 600000;
  const fixture = { id: 'used-trade', name: 'Yard Freighter', classId: 'mule', condition: 89, quirks: [], ageYears: 3, price: 200000, registry: 'NC-8888' };
  g.shipMarket[g.ship.location] = { day: g.day, listings: [fixture] };
  assert.ok(g.buyUsedShip(fixture.id, false).ok);
  assert.equal(g.ship.name, 'Yard Freighter');
  assert.equal(g.fleet.length, 1);
  assert.equal(g.fleet[0].ship.name, name);
  assert.equal(g.fleet[0].ship.registry, registry);
  assert.equal(g.getHangarView(), null);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FD1 fitting and staffing a flight deck costs cash and requires three distinct qualified hands', () => {
  const g = newFlightDeckGame();
  const cash = g.company.cash;
  assert.equal(g.fleetCommandAction('buy-craft', 'flint').ok, false);
  assert.ok(g.fleetCommandAction('refit-deck').ok);
  assert.equal(g.company.cash, cash - DECK_RULES.price);
  assert.ok(g.fleetCommandAction('buy-craft', 'flint').ok);
  assert.ok(g.fleetCommandAction('buy-craft', 'gull').ok);
  assert.equal(g.fleetCommandAction('buy-craft', 'flint').ok, false);
  finishCraftOrders(g);
  assert.equal(g.fleetCommandAction('launch-craft', 'RC-1').ok, false);
  assert.equal(g.fleetCommandAction('craft-seat', 'RC-1', 'pilot', g.founder.name).ok, false);
  const pilot = g.getFlightDeckView().craft[0].assignments[0].candidates.find((member) => !member.blocker);
  assert.ok(g.fleetCommandAction('craft-seat', 'RC-1', 'pilot', pilot.name).ok);
  assert.equal(g.fleetCommandAction('craft-seat', 'RC-2', 'pilot', pilot.name).ok, false);
  assert.equal(g.company.cash, cash - DECK_RULES.price - SMALL_CRAFT.flint.price - SMALL_CRAFT.gull.price);
  assert.equal(g.getHangarView().state, 'berthed');
  assert.deepEqual(fleetInvariants(g), []);
});

test('FD2 unberthing moves the whole cockpit crew, and recovery preserves names, fuel and accounts', () => {
  let g = newFlightDeckGame({ prepared: true });
  const aboard = g.company.crew.length;
  const rack = g.ship.hangar.craft[1];
  assert.ok(g.fleetCommandAction('launch-craft', rack.id).ok);
  let entry = g.getFleetShip(rack.fleetId);
  const id = entry.id;
  assert.equal(entry.crew.length, 2);
  assert.equal(entry.ship.captain.name, rack.roles.pilot);
  assert.equal(g.company.crew.length, aboard - 2);
  assert.ok(entry.crew.every((member) => !g.company.crew.includes(member)));
  assert.equal(g.setFleetOrder(id, 'focus', 'Bounty Hunt').ok, false);
  assert.ok(g.setFleetOrder(id, 'focus', 'Survey').ok);
  assert.ok(g.renameFleetShip(id, 'February').ok);
  entry.ship.fuel -= 9;
  entry.ship.applyDamage(4);
  const hull = entry.ship.integrity;
  const fuel = entry.ship.fuel;
  g = roundTrip(g);
  assert.ok(g.fleetCommandAction('recover-craft', rack.id).ok);
  assert.equal(g.fleet.length, 0);
  assert.equal(g.company.crew.length, aboard);
  g = roundTrip(g);
  assert.ok(g.fleetCommandAction('launch-craft', rack.id).ok);
  entry = g.getFleetShip(id);
  assert.equal(entry.ship.name, 'February');
  assert.equal(entry.ship.fuel, fuel);
  assert.equal(entry.ship.integrity, hull);
  assert.equal(entry.orders.focus, 'Survey');
  assert.deepEqual(fleetInvariants(g), []);
});

test('FD3 compact craft berth before gate transit and deploy at destination', () => {
  let g = newFlightDeckGame({ prepared: true });
  g.gateLicence = { day: g.day };
  g.ship.location = 'kejik-gate';
  assert.ok(g.fleetCommandAction('launch-craft', 'RC-1').ok);
  const entry = g.fleet[0];
  assert.match(g.shipDispatchBlocker(entry.id, 'lantern-gate', 'hold'), /carrier/);
  assert.ok(g.fleetCommandAction('create', 'Gate Wing').ok);
  const group = g.fleetCommand.groups[0].id;
  assert.ok(g.fleetCommandAction('assign', entry.id, group).ok);
  assert.match(g.groupDispatchBlocker(group, 'lantern-gate', 'hold'), /recover Tier 1 craft/i);
  assert.equal(g.fleetCommandAction('recover-craft', 'RC-1').ok, false);
  assert.ok(g.fleetCommandAction('assign', entry.id, null).ok);
  assert.ok(g.fleetCommandAction('recover-craft', 'RC-1').ok);
  assert.ok(g.travel('lantern-gate').ok);
  g = roundTrip(g);
  play(g, g.ship.travelPlan.daysRemaining);
  assert.equal(g.ship.location, 'lantern-gate');
  assert.ok(g.fleetCommandAction('launch-craft', 'RC-1').ok);
  assert.equal(g.getFleetShip(entry.id).ship.location, 'lantern-gate');
  assert.deepEqual(fleetInvariants(g), []);
});

test('FD4 combat sorties spend fuel and support the carrier across a reload and recall', () => {
  let g = newFlightDeckGame({ prepared: true });
  Combat.startCombat(g, 'raiders');
  const before = g.getCombatView();
  assert.ok(g.launchCombatSortie('RC-1').ok);
  assert.ok(g.launchCombatSortie('RC-2').ok);
  assert.equal(g.launchCombatSortie('RC-2').ok, false);
  assert.equal(g.pendingCombat.round, before.round);
  g = roundTrip(g);
  const after = g.getCombatView();
  const shot = after.tactics.find((tactic) => tactic.id === 'standoff');
  assert.equal(shot.wingShots.length, 1);
  assert.ok(after.me.wingCover > 0 && after.me.wingSensors > 0);
  for (const crew of after.wing.flatMap((row) => row.crew)) assert.ok(![after.me.pilotName, after.me.gunnerName].includes(crew));
  assert.ok(g.recallCombatSortie('RC-2').ok);
  assert.equal(g.getCombatView().me.wingSensors, 0);
  assert.equal(g.getFlightDeckView().craft[1].fuel, SMALL_CRAFT.gull.fuelCapacity - DECK_RULES.launchFuel - 1);
  g.rng.int = (lo, hi) => hi;
  assert.ok(g.combatRound('standoff').ok);
  assert.equal(g.getFlightDeckView().craft[0].fuel, SMALL_CRAFT.flint.fuelCapacity - DECK_RULES.launchFuel - SMALL_CRAFT.flint.combatFuel);
  assert.ok(g.recallCombatSortie('RC-1').ok);
  assert.equal(g.getCombatView().me.wingCover, 0);
  assert.equal(g.launchCombatSortie('RC-1').ok, false);
});

test('FD5 a destroyed interceptor releases one rack, and its crew return injured', () => {
  const g = newFlightDeckGame({ prepared: true });
  const rack = g.ship.hangar.craft[0];
  const pilot = g.company.crew.find((member) => member.name === rack.roles.pilot);
  rack.stored.compartments.hull = 30;
  Combat.startCombat(g, 'bounty', { threat: 95 });
  g.ship.integrity = 100;
  g.pendingCombat.enemyGuns = 125;
  assert.ok(g.launchCombatSortie(rack.id).ok);
  g.rng.int = (lo, hi) => hi === 100 ? 1 : hi;
  g.rng.next = () => 0.99;
  assert.ok(g.combatRound('standoff').ok);
  assert.equal(g.stats.wingLosses, 1);
  assert.equal(g.getFlightDeckView().craft.length, 1);
  assert.ok(!pilot.isFit);
  assert.equal(g.getCombatView().wing.find((row) => row.id === rack.id).status, 'lost');
  assert.deepEqual(fleetInvariants(g), []);
});

test('FD6 a Gull scout return adds one saved contact and transfers no fuel for a repeat scan', () => {
  let g = newFlightDeckGame({ prepared: true });
  assert.ok(g.travel('hollow-drift').ok);
  const plan = g.ship.travelPlan;
  const index = plan.points.findIndex((point) => point.day - Course.progressDay(plan) + 1 <= DECK_RULES.scoutRange);
  assert.ok(index >= 0);
  const before = Course.forecast(plan.points[index]);
  assert.ok(g.scoutCourse(index).ok);
  assert.notDeepEqual(Course.forecast(plan.points[index]), before);
  g = roundTrip(g);
  assert.ok(g.ship.travelPlan.points[index].scouted);
  assert.equal(g.scoutCourse(index).ok, false);
  assert.equal(g.getFlightDeckView().craft[1].fuel, SMALL_CRAFT.gull.fuelCapacity - DECK_RULES.scoutFuel);
  assert.equal(g.stats.wingScouts, 1);
});

test('FD7 yard servicing pays for fuel and repairs, and the slot cannot launch until the next day', () => {
  const g = newFlightDeckGame({ prepared: true });
  const rack = g.ship.hangar.craft[0];
  rack.stored.fuel -= 10;
  const carrierFuel = g.ship.fuel;
  assert.ok(g.fleetCommandAction('fuel-craft', rack.id).ok);
  assert.equal(g.ship.fuel, carrierFuel - 10);
  const quote = g.getFlightDeckView().craft[0].service;
  const cash = g.company.cash;
  assert.ok(g.fleetCommandAction('service-craft', rack.id).ok);
  assert.equal(g.company.cash, cash - quote.cost);
  assert.equal(rack.stored.compartments.hull, 100);
  assert.equal(g.fleetCommandAction('launch-craft', rack.id).ok, false);
  play(g, 1);
  assert.ok(g.fleetCommandAction('launch-craft', rack.id).ok);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FD8 a separated Gull stays put until the carrier comes to collect it', () => {
  let g = newFlightDeckGame({ prepared: true });
  assert.ok(g.fleetCommandAction('launch-craft', 'RC-2').ok);
  const id = g.fleet[0].id;
  g.fleet[0].ship.location = 'hollow-drift';
  assert.equal(g.getFlightDeckView().craft[1].rendezvous.port, 'arclight-yard');
  assert.match(g.getFlightDeckView().craft[1].rendezvous.blocker,/carrier/i);
  assert.equal(g.fleetCommandAction('rendezvous-craft', 'RC-2').ok, false);
  g = roundTrip(g);
  assert.equal(g.getFlightDeckView().craft[1].rendezvous.ordered, false);
  assert.ok(g.travel('hollow-drift').ok);
  for (let i = 0; i < 12 && !g.canMeetFleetShip(g.getFleetShip(id)); i += 1) play(g, 1);
  assert.equal(g.getFleetShip(id).ship.location,'hollow-drift');
  assert.equal(g.ship.location,'hollow-drift');
  assert.ok(g.fleetCommandAction('recover-craft', 'RC-2').ok);
  assert.equal(g.getFlightDeckView().craft[1].state, 'berthed');
  assert.deepEqual(fleetInvariants(g), []);
});

test('FD9 trading a carrier checks room for the original skiff and both new craft before paying', () => {
  const g = newFlightDeckGame({ prepared: true });
  const names = g.ship.hangar.craft.map(({ name }) => name);
  g.ship.location = 'new-canaan';
  g.company.cash = 900000;
  const listing = { id: 'flight-trade', name: 'Yard Freighter', classId: 'mule', condition: 89, quirks: [], ageYears: 3, price: 200000, registry: 'NC-8888' };
  const reserve = { ...listing, id: 'reserve', registry: 'NC-9998' };
  g.shipMarket[g.ship.location] = { day: g.day, listings: [listing, reserve] };
  assert.ok(g.buyUsedForFleet(reserve.id, false).ok);
  const cash = g.company.cash;
  assert.match(g.buyUsedShip(listing.id, false).message, /Free active hull slots/);
  assert.equal(g.company.cash, cash);
  assert.equal(g.getFlightDeckView().craft.length, 2);
  g.reputation = 45;
  assert.ok(g.fleetCommandAction('charter').ok);
  assert.ok(g.buyUsedShip(listing.id, false).ok);
  for (const name of names) assert.ok(g.fleet.some((entry) => entry.ship.name === name));
  assert.equal(g.fleet.length, 4);
  assert.equal(g.getFlightDeckView(), null);
  assert.deepEqual(fleetInvariants(g), []);
});

test('FD10 an intercepting Flint trades carrier screening for hit chance and saves its mission', () => {
  const g = newFlightDeckGame({ prepared: true });
  Combat.startCombat(g, 'raiders');
  const intercept = roundTrip(g);
  assert.equal(intercept.launchCombatSortie('RC-2', 'intercept').ok, false);
  assert.ok(g.launchCombatSortie('RC-1').ok);
  assert.ok(intercept.launchCombatSortie('RC-1', 'intercept').ok);
  const screen = g.getCombatView();
  const attack = roundTrip(intercept).getCombatView();
  assert.ok(attack.me.wingCover < screen.me.wingCover);
  assert.equal(attack.wing[0].mission, 'intercept');
  assert.ok(attack.tactics.find((t) => t.id === 'close').wingShots[0].hit
    > screen.tactics.find((t) => t.id === 'close').wingShots[0].hit);
});

test('RB1 a stronger task unit assists its own specialty, with one bonus per specialty and a duty limit', () => {
  const g = newFlightDeckGame();
  const cash = g.company.cash;
  const crew = g.company.crew.length;
  const military = { skill: 'tactical', dc: 68 };
  const defenseOdds = getCheckOdds(g, military).chance;
  assert.equal(g.roboticsAction('buy', 'ward-3').ok, false);
  assert.ok(g.roboticsAction('buy', 'ward-1').ok);
  g.reputation = 40;
  assert.ok(g.roboticsAction('buy', 'ward-3').ok);
  assert.ok(g.roboticsAction('buy', 'rig-1').ok);
  assert.equal(g.getRobotAssist('engineering'), 0);
  assert.equal(g.getRobotAssist('tactical'), ROBOT_MODELS['ward-3'].assist);
  assert.ok(getCheckOdds(g, military).chance > defenseOdds);
  assert.equal(g.company.crew.length, crew);
  assert.equal(g.company.cash, cash - ROBOT_MODELS['ward-1'].cost - ROBOT_MODELS['ward-3'].cost - ROBOT_MODELS['rig-1'].cost);
  assert.equal(g.roboticsAction('toggle', 'RU-3').ok, false);
  assert.ok(g.roboticsAction('toggle', 'RU-1').ok);
  assert.ok(g.roboticsAction('toggle', 'RU-3').ok);
  assert.equal(g.getRobotAssist('engineering'), 3);
  assert.equal(g.getRobotAssist('navigation'), 0);
  const quote = g.getContractQuote(g.contractBoard.contracts[0]);
  assert.equal(quote.robotCost, quote.days * (ROBOT_MODELS['rig-1'].daily + ROBOT_MODELS['ward-3'].daily));
  assert.equal(quote.profitIfSuccess, quote.payout - quote.wages - quote.fuelCost - quote.toll - quote.robotCost);
});

test('RB2 powered robots wear in flight and a yard can service or sell them after reload', () => {
  let g = newFlightDeckGame();
  assert.ok(g.roboticsAction('buy', 'rig-1').ok);
  assert.ok(g.travel('hollow-drift').ok);
  g = roundTrip(g);
  const before = g.company.cash;
  Robotics.roboticsDay(g);
  assert.equal(g.company.cash, before - ROBOT_MODELS['rig-1'].daily);
  assert.equal(g.getRoboticsView().units[0].condition, 98);
  assert.equal(g.roboticsAction('service', 'RU-1').ok, false);
  g.robotics.units[0].condition = 35;
  Robotics.roboticsDay(g);
  assert.equal(g.getRobotAssist('engineering'), 0);
  assert.equal(g.getRoboticsView().units[0].on, false);
  for (let i = 0; i < 12 && g.ship.travelPlan; i += 1) play(g, 1);
  g.ship.location = 'arclight-yard';
  const { service } = g.getRoboticsView().units[0];
  const cash = g.company.cash;
  assert.ok(g.roboticsAction('service', 'RU-1').ok);
  assert.equal(g.company.cash, cash - service);
  assert.equal(g.getRoboticsView().units[0].condition, 100);
  const { sale } = g.getRoboticsView().units[0];
  assert.ok(g.roboticsAction('sell', 'RU-1').ok);
  assert.equal(g.company.cash, cash - service + sale);
  assert.equal(g.getRoboticsView().units.length, 0);
});

test('RB3 an android and an augmented specialist sign paid contracts and retain identities across load', () => {
  let g = newFlightDeckGame();
  assert.ok(g.roboticsAction('hire', 'lina').ok);
  g.ship.location = 'new-canaan';
  assert.ok(g.roboticsAction('hire', 'sable').ok);
  g = roundTrip(g);
  assert.deepEqual(g.robotics.recruited, ['lina', 'sable']);
  const sable = g.company.crew.find((crew) => crew.specialistId === 'sable');
  const lina = g.company.crew.find((crew) => crew.specialistId === 'lina');
  assert.equal(sable.pronouns, 'they');
  assert.equal(lina.pronouns, 'she');
  assert.ok(g.crewDailyPay(sable) >= 220);
  assert.ok(g.crewDailyPay(lina) >= 205);
  assert.ok(g.activeCrew().includes(sable));
  assert.equal(g.roboticsAction('hire', 'sable').ok, false);
  assert.equal(g.getRoboticsView().units.length, 0);
  assert.deepEqual(fleetInvariants(g), []);
});

test('RB4 either the player or the workers can discharge the lien, and the android signs separately', () => {
  let paid = newFlightDeckGame();
  Robotics.notePetition(paid);
  const count = paid.company.crew.length;
  const cash = paid.company.cash;
  assert.equal(paid.roboticsAction('hire', 'nacre').ok, false);
  assert.ok(paid.roboticsAction('back-petition').ok);
  assert.equal(paid.company.cash, cash - ANDROID_PETITION.releaseCost);
  assert.equal(paid.company.crew.length, count);
  paid = roundTrip(paid);
  assert.ok(paid.roboticsAction('hire', 'nacre').ok);
  assert.equal(paid.company.crew.at(-1).specialistId, 'nacre');
  assert.ok(paid.crewDailyPay(paid.company.crew.at(-1)) > 0);

  let ignored = newFlightDeckGame();
  Robotics.notePetition(ignored);
  const due = ignored.robotics.petition.due;
  ignored.ship.location = 'new-canaan';
  ignored = roundTrip(ignored);
  play(ignored, due - ignored.day + 1);
  assert.equal(ignored.robotics.petition.result, 'guild');
  assert.equal(ignored.roboticsAction('back-petition').ok, false);
  assert.ok(ignored.getRoboticsView().specialists.some((person) => person.id === 'nacre'));
  assert.ok(ignored.roboticsAction('hire', 'nacre').ok);
});

test('RB5 an industrial Rig patches the most worn eligible system in flight and never repairs the hull', () => {
  const g = newFlightDeckGame();
  g.reputation = 40;
  assert.ok(g.roboticsAction('buy', 'rig-3').ok);
  g.ship.compartments.sensors = 54;
  g.ship.compartments.reactor = 69;
  const hull = g.ship.integrity;
  assert.ok(g.travel('hollow-drift').ok);
  Robotics.roboticsDay(g);
  assert.equal(g.ship.compartments.sensors, 56);
  assert.equal(g.ship.compartments.reactor, 69);
  assert.equal(g.ship.integrity, hull);
  assert.equal(g.stats.robotRepairPoints, 2);
  assert.ok(g.roboticsAction('toggle', 'RU-1').ok);
  Robotics.roboticsDay(g);
  assert.equal(g.stats.robotRepairPoints, 2);
});

test('RB6 a powered Ward protects a crew member and takes the wear itself during combat', () => {
  const g = newFlightDeckGame();
  assert.ok(g.roboticsAction('buy', 'ward-1').ok);
  Combat.startCombat(g, 'bounty', { threat: 70 });
  g.pendingCombat.enemyGuns = 130;
  const attacks = [100, 1];
  const outcomes = [0.95, 0.99, 0.01];
  g.rng.int = (lo) => attacks.shift() ?? lo;
  g.rng.next = () => outcomes.shift() ?? 0.99;
  assert.ok(g.combatRound('hail').ok);
  assert.equal(g.stats.robotCrewProtected, 1);
  assert.equal(g.getRoboticsView().units[0].condition, 100 - ROBOT_MODELS['ward-1'].coverWear);
  assert.ok(g.company.crew.every((member) => member.isFit));
});

function sailContact(g, to) {
  const sailing = g.travel(to);
  assert.ok(sailing.ok, sailing.message);
  for (let i = 0; g.ship.travelPlan && i < 16; i += 1) play(g, 1);
  assert.equal(g.ship.location, to);
  assert.equal(g.ship.travelPlan, null);
}

test('CT1 the new charts open at their listening posts and a previous save keeps its old location', () => {
  const old = newContactGame({ place: 'coldstock' }).toSave();
  delete old.contacts;
  let g = GameSession.fromSave(old);
  assert.equal(g.ship.location, 'coldstock');
  assert.equal(g.getContactView().border, null);
  assert.match(g.plotCourse(BORDER.outpost).message, /Confirm the local chart at Last Survey/);
  assert.ok(!g.getFactionView().some(({ id }) => id === BORDER.faction));
  assert.ok(!g.getFactionView().find(({ id }) => id === 'freeholds').stations.includes(BORDER.outpost));
  sailContact(g, BORDER.staging);
  assert.ok(g.getFactionView().some(({ id }) => id === BORDER.faction));
  assert.ok(g.getFactionView().find(({ id }) => id === 'freeholds').stations.includes(BORDER.outpost));
  assert.equal(g.getContactView().border.due, g.day + BORDER.days);
  g = roundTrip(g);
  assert.equal(Regions.gateBlocker(g, BORDER.staging, BORDER.outpost), null);
  assert.match(g.plotCourse('silt-relay').message, /picket/);
  assert.equal(g.getContactView().exchange, null);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT2 flying medicine to Dry Beacon settles the tender and changes stock and cash once', () => {
  let g = newContactGame({ place: BORDER.staging });
  assert.ok(g.contactAction('listen').ok);
  assert.ok(g.buyGoods(BORDER.reliefGood, BORDER.reliefUnits).ok);
  sailContact(g, BORDER.outpost);
  g = roundTrip(g);
  const cash = g.company.cash;
  const stock = g.market.stations[BORDER.outpost][BORDER.reliefGood].stock;
  assert.ok(g.contactAction('relief').ok);
  assert.equal(g.company.cash, cash + BORDER.reliefPay);
  assert.equal(g.market.hold[BORDER.reliefGood], undefined);
  assert.equal(g.market.stations[BORDER.outpost][BORDER.reliefGood].stock, stock + BORDER.reliefUnits);
  assert.equal(g.getContactView().border.deliveredBy, 'player');
  assert.equal(g.contactAction('relief').ok, false);
  play(g, BORDER.days + 2);
  assert.equal(g.factionOf(BORDER.outpost), 'freeholds');
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT3 a booked tender keeps Dry Beacon supplied when the player works elsewhere', () => {
  let g = newContactGame({ place: BORDER.staging });
  g.contactAction('listen');
  g.ship.location = 'arclight-yard';
  const cash = g.company.cash;
  assert.ok(g.contactAction('courier').ok);
  assert.equal(g.company.cash, cash - BORDER.courierCost);
  assert.equal(g.contactAction('courier').ok, false);
  g = roundTrip(g);
  play(g, BORDER.courierDays);
  assert.equal(g.getContactView().border.status, 'held');
  assert.equal(g.getContactView().border.deliveredBy, 'courier');
  assert.equal(g.ship.location, 'arclight-yard');
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT4 an ignored crisis changes sovereignty and fuel and permits evacuation throughout the blockade', () => {
  let g = newContactGame({ place: BORDER.staging });
  g.contactAction('listen');
  const due = g.getContactView().border.due;
  g.ship.location = 'arclight-yard';
  play(g, due - g.day + 1);
  const { finished, blockadeUntil } = g.getContactView().border;
  assert.equal(finished, due + 1);
  assert.equal(blockadeUntil, finished + BORDER.blockadeDays);
  assert.equal(g.factionOf(BORDER.outpost), BORDER.faction);
  assert.equal(Factions.fuelMult(g, BORDER.outpost), 1.45);
  assert.match(Regions.gateBlocker(g, BORDER.staging, BORDER.outpost), /screening inbound traffic/);
  assert.equal(Regions.gateBlocker(g, BORDER.outpost, BORDER.staging), null);
  g = roundTrip(g);
  assert.equal(g.factionOf(BORDER.outpost), BORDER.faction);
  play(g, blockadeUntil - g.day);
  assert.equal(Regions.gateBlocker(g, BORDER.staging, BORDER.outpost), null);
  assert.equal(g.contactAction('courier').ok, false);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT5 fighting the picket is a choice and a retreat keeps the charter at the border port', () => {
  let g = newContactGame({ place: BORDER.staging });
  g.contactAction('listen');
  sailContact(g, BORDER.outpost);
  assert.equal(g.pendingCombat, null);
  assert.ok(g.contactAction('approach-picket').ok);
  assert.equal(g.pendingCombat.enemy, BORDER.enemy);
  g = roundTrip(g);
  g.rng.int = (low) => low;
  assert.equal(g.combatRound('run').outcome, 'fled');
  assert.equal(g.ship.location, BORDER.outpost);
  assert.equal(g.getContactView().border.cleared, null);
  assert.equal(Regions.gateBlocker(g, BORDER.outpost, BORDER.staging), null);
  assert.ok(g.contactAction('approach-picket').ok);
  g.pendingCombat.enemyHull = 13;
  assert.equal(g.combatRound('close').outcome, 'surrendered');
  assert.equal(g.getContactView().border.cleared, g.day);
  assert.equal(g.contactAction('approach-picket').ok, false);
  g = roundTrip(g);
  assert.equal(Regions.gateBlocker(g, BORDER.outpost, 'silt-relay'), null);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT6 a player can buy parts, fly the first tender, and send the company through the inner lanes', () => {
  let g = newContactGame();
  assert.ok(g.buyGoods(EXCHANGE.good, EXCHANGE.units).ok);
  sailContact(g, EXCHANGE.staging);
  sailContact(g, EXCHANGE.port);
  assert.match(Regions.gateBlocker(g, EXCHANGE.port, 'blue-escrow'), /inner-port permit/);
  const cash = g.company.cash;
  assert.ok(g.contactAction('first-tender').ok);
  assert.equal(g.company.cash, cash + EXCHANGE.payout);
  assert.equal(g.market.hold[EXCHANGE.good], undefined);
  assert.equal(g.getContactView().exchange.permit, g.day);
  g = roundTrip(g);
  assert.equal(g.getContactView().exchange.status, 'player');
  assert.equal(Regions.gateBlocker(g, EXCHANGE.port, 'blue-escrow'), null);
  sailContact(g, 'blue-escrow');
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT7 passing the tender names the replacement carrier and its stock arrives after the sailing window', () => {
  let g = newContactGame({ place: EXCHANGE.staging });
  assert.ok(g.contactAction('listen').ok);
  g.ship.location = 'arclight-yard';
  assert.ok(g.contactAction('pass-tender').ok);
  assert.equal(g.getContactView().exchange.status, 'rival-en-route');
  assert.equal(g.contactAction('first-tender').ok, false);
  const stock = g.market.stations[EXCHANGE.port][EXCHANGE.good].stock;
  g = roundTrip(g);
  g.day = g.getContactView().exchange.rivalDue;
  Contacts.contactDay(g);
  assert.equal(g.market.stations[EXCHANGE.port][EXCHANGE.good].stock, stock + EXCHANGE.units);
  assert.equal(g.getContactView().exchange.status, 'rival');
  assert.equal(g.getContactView().exchange.permit, null);
  assert.match(g.company.eventLog[0], /Meridian Haulage delivered 20 units of parts/);
  Contacts.contactDay(g);
  assert.equal(g.market.stations[EXCHANGE.port][EXCHANGE.good].stock, stock + EXCHANGE.units);
  assert.equal(g.contactAction('permit').ok, false);
  g.ship.location = EXCHANGE.port;
  const cash = g.company.cash;
  assert.ok(g.contactAction('permit').ok);
  assert.equal(g.company.cash, cash - EXCHANGE.permitFee);
  assert.equal(g.contactAction('permit').ok, false);
  assert.equal(g.getContactView().exchange.permit, g.day);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT8 a fleet arriving at a relay confirms the chart, and its dispatch respects local permits', () => {
  const g = newFleetCommandGame({ shipCount: 3 });
  const [ship] = g.fleet;
  ship.ship.location = 'archive-berth';
  assert.match(g.shipDispatchBlocker(ship.id, EXCHANGE.port, 'hold'), /Confirm the local chart/);
  assert.ok(g.fleetCommandAction('ship-dispatch', ship.id, EXCHANGE.staging, 'hold').ok);
  for (let i = 0; i < 12 && !g.getContactView().exchange; i += 1) play(g, 1);
  assert.equal(ship.ship.location, EXCHANGE.staging);
  assert.ok(g.getContactView().exchange);
  assert.equal(g.ship.location, 'new-canaan');
  assert.match(g.shipDispatchBlocker(ship.id, 'blue-escrow', 'hold'), /inner-port permit/);
  const prior = ship.orders.dispatch;
  assert.equal(g.setFleetOrder(ship.id, 'sendTo', 'blue-escrow').ok, false);
  assert.equal(ship.orders.dispatch, prior);
  assert.ok(g.fleetCommandAction('ship-dispatch', ship.id, EXCHANGE.port, 'hold').ok);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT9 ignoring the first exchange offer sends its rival in on schedule while the flagship is away', () => {
  let g = newContactGame({ place: EXCHANGE.staging });
  g.contactAction('listen');
  const { due } = g.getContactView().exchange;
  g.ship.location = 'arclight-yard';
  play(g, due - g.day + 1);
  assert.equal(g.getContactView().exchange.status, 'rival-en-route');
  g = roundTrip(g);
  play(g, g.getContactView().exchange.rivalDue - g.day);
  assert.equal(g.getContactView().exchange.status, 'rival');
  assert.equal(g.ship.location, 'arclight-yard');
  assert.deepEqual(fleetInvariants(g), []);
});

test('CT10 customs at Mooring Nine judge the company by Exchange standing', () => {
  const g = newContactGame({ place: EXCHANGE.port });
  Contacts.notePort(g, EXCHANGE.port);
  g.factions.standing.union = 90;
  g.factions.standing[EXCHANGE.faction] = 40;
  assert.ok(Factions.lawMult(g, EXCHANGE.port) > 1);
  assert.ok(Factions.lawMult(g, 'kejik-gate') < 1);
  g.market.hold.arms = { qty: 3, cost: 900, since: g.day };
  g.marketRng.next = () => 0;
  assert.match(Trade.onArrival(g, EXCHANGE.port), /seized/);
  assert.equal(g.market.hold.arms, undefined);
  assert.equal(g.factions.standing[EXCHANGE.faction], 40 + FACTION_RULES.customsSeized);
  assert.equal(g.factions.standing.union, 90);
});

const vesta = (g) => g.getDemandView().find(({ id }) => id === 'vesta');
const demandStock = (g, route, port = route.to) => g.market.stations[port][route.good];

test('DM1 two low-stock days open a tender, tighter supplies raise the quote, and reputation grants first call', () => {
  const g = newTestGame();
  const route = DEMAND_ROUTES[0];
  g.day = route.starts - 1;
  demandStock(g, route).stock = DEMAND_RULES.reorder + route.draw - 1;
  g.reputation = 20;
  g.advanceDay();
  assert.equal(vesta(g).stock, DEMAND_RULES.reorder - 1);
  assert.equal(vesta(g).tender, null);
  g.advanceDay();
  const initial = vesta(g);
  assert.match(initial.routeBlocker, /Preferred carriers/);
  assert.equal(g.acceptContract(initial.haul.id).ok, false);
  g.reputation = 72;
  const preferred = vesta(g);
  assert.equal(preferred.routeBlocker, null);
  assert.ok(preferred.haul.payout > initial.haul.payout);
  assert.ok(preferred.haul.depositRate > initial.haul.depositRate);
  play(g, 1);
  assert.ok(vesta(g).haul.payout > preferred.haul.payout);
  g.reputation = 20;
  assert.match(vesta(g).routeBlocker, /Preferred carriers/);
  play(g, 1);
  assert.equal(vesta(g).routeBlocker, null);
});

test('DM2 flying parts locks the quote, reserves cargo and tops up the market exactly once after reload', () => {
  let g = newDemandGame();
  const route = vesta(g);
  const supplier = demandStock(g, route, route.from).stock;
  assert.ok(g.acceptContract(route.haul.id).ok);
  assert.equal(demandStock(g, route, route.from).stock, supplier - route.qty);
  assert.equal(Trade.reservedFor(g, g.ship.activeContract), route.qty);
  assert.equal(g.ship.activeContract.advance, Math.round(route.haul.payout * route.haul.depositRate));
  g = roundTrip(g);
  const before = Trade.midPrice(g, route.to, route.good);
  const stock = demandStock(g, route).stock;
  g.reputation = 0;
  assert.equal(g.getContractPayout(g.ship.activeContract), route.haul.payout);
  g.resolveContract('SUCCESS');
  assert.equal(demandStock(g, route).stock, stock + route.qty);
  assert.ok(Trade.midPrice(g, route.to, route.good) < before);
  assert.equal(vesta(g).receipt.units, route.qty);
  g.resolveContract('SUCCESS');
  assert.equal(demandStock(g, route).stock, stock + route.qty);
  assert.equal(roundTrip(g).demand.vesta.receipt.units, route.qty);
});

test('DM3 abandoning a tender leaves a shortage, returns the deposit, and damages reputation and standing', () => {
  const g = newDemandGame();
  const route = vesta(g);
  const stock = route.stock;
  const rep = g.reputation;
  const standing = g.standingAt(route.to);
  assert.ok(g.acceptContract(route.haul.id).ok);
  assert.ok(g.abandonContract().ok);
  assert.ok(g.reputation < rep);
  assert.ok(g.standingAt(route.to) < standing);
  assert.equal(vesta(g).receipt.result, 'lost');
  assert.equal(demandStock(g, route).stock, stock);
  assert.equal(g.ship.travelPlan.contractId, null);
});

test('DM4 passing loads Marrow Line, follows it across reload, and settles its market delivery', () => {
  let g = newDemandGame();
  const route = vesta(g);
  const supplier = demandStock(g, route, route.from).stock;
  assert.ok(g.passDemandTender(route.id).ok);
  assert.equal(g.passDemandTender(route.id).ok, false);
  assert.equal(demandStock(g, route, route.from).stock, supplier - route.qty);
  assert.equal(Demand.demandTraffic(g, g.getDemandView())[0].name, route.carrier);
  g = roundTrip(g);
  const days = vesta(g).tender.due - g.day;
  play(g, days);
  assert.equal(vesta(g).receipt.carrier, 'Marrow Line');
  assert.equal(vesta(g).receipt.result, 'delivered');
  assert.equal(vesta(g).stock, Math.max(0, route.stock - days * route.draw) + route.qty);
  assert.equal(Demand.demandTraffic(g, g.getDemandView()).length, 0);
  assert.deepEqual(fleetInvariants(g), []);
});

test('DM5 an unanswered tender can close into a supplier delay and pays no player cash', () => {
  let g = newDemandGame();
  const route = vesta(g);
  g.day = route.tender.closes + 1;
  demandStock(g, route, route.from).stock = 0;
  const cash = g.company.cash;
  Demand.demandDay(g);
  assert.equal(vesta(g).tender.phase, 'waiting');
  g = roundTrip(g);
  g.day += DEMAND_RULES.delayLimit;
  Demand.demandDay(g);
  assert.equal(vesta(g).receipt.result, 'missed');
  assert.equal(vesta(g).receipt.units, 0);
  assert.equal(g.company.cash, cash);
});

test('DM6 piracy can require protection, while hired and company escorts follow separate expense rules', () => {
  const hired = newDemandGame({ danger: true });
  const threat = vesta(hired);
  assert.ok(threat.protectedOnly);
  assert.match(hired.acceptContract(threat.haul.id).message, /requires an escort/);
  const startingCash = hired.company.cash;
  const unprotected = hired.getSuccessChance(threat.haul);
  assert.ok(hired.acceptContract(threat.haul.id, 'hired').ok);
  assert.equal(hired.company.cash, startingCash + hired.ship.activeContract.advance - threat.hire);
  assert.ok(hired.getSuccessChance(hired.ship.activeContract) > unprotected);
  let own = newDemandGame({ danger: true, ownEscort: true });
  const route = vesta(own);
  const [escort] = route.escorts;
  assert.ok(escort);
  assert.ok(own.acceptContract(route.haul.id, escort.id).ok);
  assert.equal(own.getFleetShip(escort.id).ship.travelPlan.to, route.to);
  own = roundTrip(own);
  assert.ok(Demand.protectionBonus(own, own.ship.activeContract) > 0);
  play(own, 10);
  assert.equal(own.getFleetShip(escort.id).ship.location, route.to);
  assert.ok(vesta(own).receipt);
  assert.deepEqual(fleetInvariants(own), []);
});

test('DM7 an offered escort flies with an independent hauler and a partial result delivers half the load', () => {
  const g = newDemandGame({ danger: true });
  const route = vesta(g);
  assert.ok(g.acceptContract(route.escort.id).ok);
  assert.equal(Trade.reservedFor(g, g.ship.activeContract), 0);
  assert.equal(Demand.demandTraffic(g, g.getDemandView())[0].name, 'Marrow Line');
  const stock = vesta(g).stock;
  g.resolveContract('PARTIAL');
  assert.equal(vesta(g).receipt.result, 'partial');
  assert.equal(vesta(g).receipt.units, route.qty / 2);
  assert.equal(vesta(g).stock, stock + route.qty / 2);
});

test('DM8 all four routes connect producers to consumers, and Tessara requires chart and travel access', () => {
  for (const route of DEMAND_ROUTES) {
    assert.ok(systemById[route.from].connectedSystems.includes(route.to), route.id);
    assert.ok(STATION_TRADE[route.from].makes.includes(route.good), route.id);
    assert.ok(STATION_TRADE[route.to].needs.includes(route.good), route.id);
  }
  const g = newTestGame();
  g.day = 30;
  assert.ok(!g.getDemandView().some(({ id }) => id === 'tessara'));
  const frontier = newDemandGame({ routeId: 'tessara' });
  const tessara = frontier.getDemandView().find(({ id }) => id === 'tessara');
  assert.match(frontier.acceptContract(tessara.haul.id).message, /inner-port permit/);
  const pilgrim = newDemandGame({ routeId: 'pilgrim' });
  const route = pilgrim.getDemandView().find(({ id }) => id === 'pilgrim');
  assert.ok(pilgrim.passDemandTender(route.id).ok);
  play(pilgrim, pilgrim.demand.pilgrim.tender.due - pilgrim.day);
  assert.equal(pilgrim.demand.pilgrim.receipt.carrier, 'Pilgrim Ferry Cooperative');
  assert.ok(pilgrim.demand.pilgrim.receipt.units > 0);
});

test('DM8a the original supply lanes retain their export loop and contracted imports debit cash, ship, and add production', () => {
  const targets = ['vesta', 'pilgrim', 'longward', 'tessara'];
  const origins = targets.map((id) => DEMAND_CONNECTIONS[id].source);
  assert.deepEqual(origins.sort(), targets.sort());
  let next = 'vesta';
  const visited = new Set();
  for (let i = 0; i < targets.length; i++) {
    visited.add(next);
    const { source, good } = DEMAND_CONNECTIONS[next];
    const port = DEMAND_ROUTES.find(({ id }) => id === source).to;
    assert.ok(STATION_TRADE[port].makes.includes(good));
    next = source;
  }
  assert.equal(visited.size, targets.length);
  assert.equal(next, 'vesta');
  let g = newTestGame();
  g.day = 25;
  g.demand.vesta.inputs.exports = 24;
  const supply = g.market.stations['little-haven'].medicine;
  supply.stock = 100;
  const cash = g.demand.pilgrim.accounts.supplier;
  const sourceStock = g.market.stations['vesta-ring'].food.stock;
  Demand.demandDay(g);
  const shipment = g.demand.pilgrim.inputs.shipment;
  assert.ok(shipment?.due > g.day);
  assert.equal(g.market.stations['vesta-ring'].food.stock, sourceStock - shipment.units);
  assert.equal(g.demand.pilgrim.inputs.stock, 0);
  assert.equal(supply.stock, 104, 'baseline production while the input is en route');
  assert.ok(g.demand.pilgrim.accounts.supplier < cash - 4 * Math.ceil(210 * 0.56));
  g = roundTrip(g);
  assert.deepEqual(g.demand.pilgrim.inputs.shipment, shipment);
  g.day = shipment.due;
  const before = g.market.stations['little-haven'].medicine.stock;
  Demand.demandDay(g);
  assert.equal(g.demand.pilgrim.inputs.receipt.carrier, 'Gate Freight Pool');
  assert.equal(g.demand.pilgrim.inputs.stock, 23);
  assert.equal(g.market.stations['little-haven'].medicine.stock - before, 7);
  assert.equal(g.demand.pilgrim.inputs.added, 3);
  assert.equal(g.demand.pilgrim.inputs.shipment, null);
  assert.equal(Demand.demandProblems(g).length, 0);
});

test('DM8b player market sales fill the same factory reserve and use finite supplier funds', () => {
  const g = newTestGame();
  g.day = 35;
  g.company.cash = 200000;
  g.ship.location = 'penny-ferry';
  assert.equal(g.buyGoods('water', 50).ok, true);
  g.ship.location = 'coldstock';
  const state = g.demand.longward;
  const cashBefore = state.accounts.supplier;
  const stockBefore = g.market.stations.coldstock.water.stock;
  assert.equal(g.sellGoods('water', 50).ok, false);
  assert.equal(Trade.maxSell(g, 'water'), 48);
  const companyBefore = g.company.cash;
  assert.equal(g.sellGoods('water', 'max').ok, true);
  assert.equal(cashBefore - state.accounts.supplier, g.company.cash - companyBefore);
  assert.equal(g.market.stations.coldstock.water.stock, stockBefore);
  assert.equal(state.inputs.stock, 48);
  assert.equal(state.inputs.receipt.carrier, g.company.name);
  assert.equal(g.sellGoods('water', 1).ok, false);
  assert.deepEqual(roundTrip(g).demand.longward.inputs, state.inputs);
});

test('DM8c regional rewards depend on what the port offers and never on days spent locally', () => {
  const g = newTestGame();
  const board = Reach.contractWorld(g);
  const base = board.pay('new-canaan', 'vesta-ring', 'Freight');
  g.day += 90;
  assert.deepEqual(board.pay('new-canaan', 'vesta-ring', 'Freight'), base);
  const survey = board.pay('ninefold-signal', 'last-survey', 'Survey');
  const freight = board.pay('ninefold-signal', 'last-survey', 'Freight');
  assert.ok(Math.abs(survey.mult / freight.mult - 1.24) < 0.0001);
  assert.match(survey.notes.join(' '), /Longward survey offices.*24%/);
  assert.ok(!Characters.availableAt(g, 'new-canaan').some(({ id }) => ['iren', 'sela'].includes(id)));
  assert.ok(Characters.availableAt(g, 'ninefold-signal').some(({ id }) => id === 'iren'));
  assert.ok(Characters.availableAt(g, 'penny-ferry').some(({ id }) => id === 'sela'));
  g.company.cash = 100000;
  assert.match(g.buyModule('longward-baffles').message, /Drift Anchor/);
  assert.match(g.orderShip({ ...SHIP_CLASSES.kestrel.design, sensors: 'passive' }, 'Array').message, /Drift Anchor/);
  assert.ok(!g.getShipMarket().some(({ classId }) => classId === 'baseline'));
  g.ship.location = 'drift-anchor';
  assert.equal(g.buyModule('longward-baffles').ok, true);
  Yard.refreshShipMarket(g);
  assert.ok(g.getShipMarket().some(({ classId }) => classId === 'baseline'));
});

test('DM9 a blockade holds the passing carrier at source until the lane reopens', () => {
  const g = newDemandGame();
  const route = vesta(g);
  Reach.forceCondition(g, 'blockade', [route.from, route.to].sort().join('|'));
  const quantity = demandStock(g, route, route.from).stock;
  assert.match(g.acceptContract(route.haul.id).message, /blockaded/);
  assert.ok(g.passDemandTender(route.id).ok);
  assert.equal(vesta(g).tender.phase, 'waiting');
  assert.equal(demandStock(g, route, route.from).stock, quantity);
  g.reach.conditions = g.reach.conditions.filter(({ type }) => type !== 'blockade');
  g.day += 1;
  Demand.demandDay(g);
  assert.equal(vesta(g).tender.phase, 'carrier');
  assert.equal(demandStock(g, route, route.from).stock, quantity - route.qty);
});

test('DM10 older careers start with an empty tender book and invalid manifests cannot double-settle', () => {
  const g = newDemandGame();
  const route = vesta(g);
  const before = g.toSave();
  delete before.demand;
  const older = GameSession.fromSave(before);
  assert.equal(vesta(older).tender, null);
  assert.equal(vesta(older).stock, route.stock);
  assert.ok(g.acceptContract(route.haul.id).ok);
  const broken = g.toSave();
  delete broken.demand.vesta.tender;
  const recovered = GameSession.fromSave(broken);
  assert.equal(recovered.ship.activeContract, null);
  assert.equal(recovered.ship.travelPlan.to, route.to);
  assert.equal(recovered.ship.travelPlan.contractId, null);
  assert.deepEqual(Demand.demandProblems(recovered), []);
});

test('EC1 the broker buys goods and sets aside the maximum fee before the flagship departs', () => {
  let g = newDemandGame();
  const route = vesta(g);
  const balance = route.funds;
  const sourceCash = g.demand.vesta.accounts.supplier;
  const companyCash = g.company.cash;
  assert.ok(g.acceptContract(route.haul.id).ok);
  const { booking } = g.demand.vesta.tender;
  const paidMaximum = maximumPlayerFee(booking.playerFee);
  assert.equal(vesta(g).funds, balance - booking.cargo - paidMaximum);
  assert.equal(g.demand.vesta.accounts.supplier, sourceCash + booking.cargo);
  g = roundTrip(g);
  assert.deepEqual(g.demand.vesta.tender.booking, booking);
  assert.equal(vesta(g).funds, balance - booking.cargo - paidMaximum);
  g.ship.activeContract.bonusMult = 1.15;
  g.resolveContract('SUCCESS');
  assert.equal(g.company.cash, companyCash + paidMaximum);
  assert.equal(vesta(g).receipt.brokerSpent, booking.cargo + paidMaximum);
  assert.equal(vesta(g).funds, balance - vesta(g).receipt.brokerSpent);
});

test('EC2 failure spends the lost cargo and deposit, while abandonment returns the deposit to the broker', () => {
  for (const abandon of [false, true]) {
    const g = newDemandGame();
    const route = vesta(g);
    const balance = route.funds;
    const companyCash = g.company.cash;
    assert.ok(g.acceptContract(route.haul.id).ok);
    const cargo = g.demand.vesta.tender.booking.cargo;
    const deposit = g.ship.activeContract.advance;
    if (abandon) assert.ok(g.abandonContract().ok);
    else g.resolveContract('FAILURE');
    const paid = abandon ? 0 : deposit;
    assert.equal(g.company.cash, companyCash + paid);
    assert.equal(vesta(g).funds, balance - cargo - paid);
    assert.equal(vesta(g).receipt.brokerSpent, cargo + paid);
    assert.equal(vesta(g).stock, route.stock);
  }
});

test('EC3 an empty underfunded port earns no revenue by waiting and cannot post an unfunded offer', () => {
  const g = newDemandGame();
  const route = vesta(g);
  const state = g.demand.vesta;
  state.tender = null;
  state.accounts.cash = 700;
  demandStock(g, route).stock = 0;
  for (let i = 0; i < 30; i += 1) {
    g.day += 1;
    Demand.demandDay(g);
  }
  assert.equal(vesta(g).funds, 700);
  assert.equal(vesta(g).tender, null);
  assert.match(vesta(g).fundingBlocker, /short of funds/);
  assert.equal(Demand.demandTraffic(g, [vesta(g)]).length, 0);
  demandStock(g, route).stock = 4;
  g.day += 1;
  Demand.demandDay(g);
  assert.equal(vesta(g).funds, 700 + 4 * route.incomePerUnit);
  assert.equal(vesta(g).tender, null);
});

test('EC4 an independent carrier pays to sail, earns its fee on delivery, and can refuse an unaffordable escort', () => {
  let g = newDemandGame();
  const route = vesta(g);
  const buyer = route.funds;
  const carrier = g.demand.vesta.accounts.primary;
  assert.ok(g.passDemandTender('vesta').ok);
  const { booking, due } = g.demand.vesta.tender;
  assert.equal(vesta(g).funds, buyer - booking.cargo - booking.carrierFee);
  assert.equal(g.demand.vesta.accounts.primary, carrier - booking.carrierCost);
  g = roundTrip(g);
  play(g, due - g.day);
  assert.equal(vesta(g).receipt.result, 'delivered');
  assert.equal(vesta(g).receipt.carrierNet, booking.carrierFee - booking.carrierCost);
  assert.equal(g.demand.vesta.accounts.primary, carrier + vesta(g).receipt.carrierNet);

  const danger = newDemandGame({ danger: true });
  for (const key of CARRIER_KEYS) danger.demand.vesta.accounts[key] = 0;
  const option = vesta(danger);
  assert.match(danger.acceptContract(option.escort.id).message, /carrier cannot cover/);
  assert.match(danger.passDemandTender('vesta').message, /carrier cannot cover/);
  assert.equal(vesta(danger).tender.phase, 'waiting');
  assert.equal(danger.demand.vesta.accounts.primary, 0);
  assert.ok(vesta(danger).pickupBlocker);
});

test('EC5 the local market buys only what it can afford and holds back its operating stock', () => {
  const g = newDemandGame();
  const route = vesta(g);
  g.ship.location = route.to;
  g.market.hold.parts = { qty: 12, cost: 1200, since: g.day };
  const before = g.company.cash;
  g.demand.vesta.accounts.cash = 850;
  demandStock(g, route).stock = 0;
  const canBuy = Trade.maxSell(g, 'parts');
  assert.ok(canBuy > 0 && canBuy < 12);
  assert.match(g.sellGoods('parts', 'all').message, /buyer can pay/);
  assert.equal(Trade.maxBuy(g, 'parts'), 0);
  const total = Trade.quote(g, route.to, 'parts', canBuy, 'sell').total;
  assert.ok(g.sellGoods('parts', 'max').ok);
  assert.equal(vesta(g).funds, 850 - total);
  assert.equal(g.company.cash, before + total);
  assert.equal(vesta(g).stock, canBuy);
  assert.equal(g.market.hold.parts.qty, 12 - canBuy);
  assert.equal(Trade.maxSell(g, 'parts'), 0);
  assert.equal(g.buyGoods('parts', 1).ok, false);
});

test('EC6 suppliers pay per batch, pause when broke, and can restart after a customer buys stock', () => {
  const g = newDemandGame();
  const route = vesta(g);
  const supplier = demandStock(g, route, route.from);
  supplier.stock = 25;
  g.demand.vesta.accounts.supplier = 0;
  play(g, 1);
  assert.equal(supplier.stock, 25);
  assert.equal(vesta(g).supplierStalled, true);
  const paid = Trade.quote(g, route.from, route.good, 12, 'buy').total;
  assert.ok(g.buyGoods(route.good, 12).ok);
  assert.equal(g.demand.vesta.accounts.supplier, paid);
  play(g, 1);
  assert.equal(supplier.stock, 13 + route.produce);
  assert.ok(g.demand.vesta.accounts.supplier < paid);
  assert.ok(g.demand.vesta.accounts.supplier > 0);
  assert.deepEqual(roundTrip(g).demand.vesta.accounts, g.demand.vesta.accounts);
});

test('EC7 a v3.6.11 shipment finishes at the agreed price when imported without the new accounts', () => {
  const previous = newDemandGame();
  const route = vesta(previous);
  assert.ok(previous.acceptContract(route.haul.id).ok);
  const old = previous.toSave();
  delete old.demand.vesta.accounts;
  delete old.demand.vesta.tender.booking;
  const g = GameSession.fromSave(old);
  const player = g.company.cash;
  const deposit = g.ship.activeContract.advance;
  g.resolveContract('SUCCESS');
  assert.equal(g.company.cash, player + route.haul.payout - deposit);
  assert.equal(vesta(g).funds, route.reserve);
  assert.equal(vesta(g).receipt.units, route.qty);
});

test('CU1 finances, contract deposits and transactions use Galactic Tallies', () => {
  const g = newTestGame();
  const contract = firstAcceptable(g);
  assert.equal(CURRENCY_NAME, 'Galactic Tally');
  assert.equal(CURRENCY_PLURAL, 'Galactic Tallies');
  assert.equal(formatTallies(1), '1 GT');
  assert.equal(formatSignedTallies(-45), '-45 GT');
  assert.equal(formatSignedTallies(45), '+45 GT');
  const before = g.company.cash;
  const result = g.acceptContract(contract.id);
  assert.ok(result.ok);
  assert.ok(result.message.includes(formatTallies(g.ship.activeContract.advance)));
  assert.equal(g.company.cash, before + g.ship.activeContract.advance);
});

test('CU2 old saves keep their numeric balances and display saved logs and event copy in GT', () => {
  const save = newTestGame().toSave();
  save.gameVersion = 'v3.6.12';
  save.company.eventLog.unshift('Day 1: Paid $1,200, then earned $600.');
  save.lastEventResult = { title: 'Broker', choice: 'Pay $50', outcome: null, text: 'The broker takes $50.', changes: ['-$50'] };
  const imported = GameSession.fromSave(save);
  assert.equal(imported.company.cash, save.company.cash);
  assert.deepEqual(imported.loan, save.loan);
  assert.equal(imported.company.eventLog[0], 'Day 1: Paid 1,200 GT, then earned 600 GT.');
  assert.equal(imported.lastEventResult.text, 'The broker takes 50 GT.');
  assert.deepEqual(imported.lastEventResult.changes, ['-50 GT']);
  assert.deepEqual(roundTrip(imported).lastEventResult, imported.lastEventResult);
});

function nextVestaOffer(g, stock = 23) {
  const route = vesta(g);
  for (let day = 0; day < 3 && !vesta(g).tender; day += 1) {
    g.day += 1;
    Demand.demandDay(g);
  }
  if (vesta(g).tender) return vesta(g);
  demandStock(g, route).stock = stock;
  g.day = Math.max(g.day + 1, g.demand.vesta.retry);
  Demand.demandDay(g);
  g.day += 1;
  Demand.demandDay(g);
  return vesta(g);
}

// Resolve the accepted voyage at the posted arrival date, with a controlled outcome.
function finishVestaHaul(g, result = 'SUCCESS', due = g.demand.vesta.tender.due) {
  g.day = due;
  g.ship.location = 'vesta-ring';
  g.resolveContract(result);
  g.ship.travelPlan = null;
  g.ship.location = 'new-canaan';
  g.ship.fuel = g.getFuelCapacity();
}

test('CC1 a company earns its bid on the lane, then hauls under the rate it offered', () => {
  let g = newDemandGame();
  const book = g.demand.vesta.competition;
  book.record = Array(CARRIER_RULES.establishedRecord - 1).fill(true);
  assert.match(g.bidDemandRoute('vesta', 'discount').message, /6 on-time loads/);
  assert.ok(g.acceptContract(vesta(g).haul.id).ok);
  finishVestaHaul(g);
  assert.equal(vesta(g).competition.requirements.player.onTime, CARRIER_RULES.establishedRecord);
  assert.match(g.bidDemandRoute('vesta', 'discount').message, /Bids reopen/);
  book.bidDay = g.day;
  const openRate = vesta(g).competition.referenceFee;
  assert.match(g.bidDemandRoute('vesta', 'discount').message, /won first call/);
  g = roundTrip(g);
  const held = nextVestaOffer(g);
  assert.equal(held.competition.owner, 'company');
  assert.equal(held.competition.terms, CARRIER_BIDS.discount.label);
  assert.equal(held.haul.payout, Math.floor(openRate * CARRIER_BIDS.discount.rate));
  assert.ok(g.acceptContract(held.haul.id).ok);
  finishVestaHaul(g);
  assert.equal(vesta(g).competition.onTime, 1);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CC2 the incumbent can claim a reserved load while an ordinary offer stays accessible', () => {
  const g = newDemandGame();
  assert.ok(g.acceptContract(vesta(g).haul.id).ok);
  finishVestaHaul(g);
  const reserved = nextVestaOffer(g, 53);
  assert.equal(reserved.tender.reserved, true);
  assert.match(g.acceptContract(reserved.haul.id).message, /Marrow Line has first call/);
  g.day += DEMAND_RULES.priorityDays;
  Demand.demandDay(g);
  const dispatch = vesta(g);
  assert.equal(dispatch.tender.phase, 'carrier');
  assert.equal(dispatch.tender.carrier, 'Marrow Line');
  assert.equal(dispatch.competition.owner, 'primary');
});

test('CC3 passing two fundable loads costs first call, while reliable deliveries renew a term', () => {
  for (const pass of [true, false]) {
    const g = newDemandGame();
    const book = g.demand.vesta.competition;
    book.record = Array(CARRIER_RULES.establishedRecord).fill(true);
    book.bidDay = g.day;
    assert.match(g.bidDemandRoute('vesta', 'discount').message, /won first call/);
    const expiry = book.expiry;
    for (let i = 0; i < 2; i += 1) {
      const route = i === 0 ? vesta(g) : nextVestaOffer(g);
      if (pass) {
        assert.ok(g.passDemandTender(route.id).ok);
        const due = vesta(g).tender.due;
        g.day = due;
        Demand.demandDay(g);
      } else {
        assert.ok(g.acceptContract(route.haul.id).ok);
        finishVestaHaul(g);
      }
    }
    if (pass) g.day += 1;
    else g.day = expiry;
    Demand.demandDay(g);
    if (pass) {
      assert.equal(book.owner, null);
      assert.match(book.update.text, /fell short/);
    } else {
      assert.equal(book.owner, 'company');
      assert.equal(book.expiry, expiry + CARRIER_RULES.termDays);
      assert.match(book.update.text, /renewed/);
    }
  }
});

test('CC4 a struggling carrier drops freight, earns cash from a real paid escort, and can later close', () => {
  let g = newDemandGame({ danger: true });
  const state = g.demand.vesta;
  state.accounts.primary = 3500;
  state.competition.firms.primary.review = g.day + 1;
  g.day += 1;
  Demand.demandDay(g);
  assert.equal(state.accounts.primary, 3500 - CARRIER_RULES.freightOverhead);
  assert.equal(state.competition.firms.primary.model, 'escort');
  assert.equal(state.competition.owner, null);
  assert.match(state.competition.update.text, /switched to paid convoy escorts/);
  const option = vesta(g);
  assert.equal(option.carrier, 'Vesta Freight Cooperative');
  const cash = state.accounts.primary;
  assert.ok(g.acceptContract(option.haul.id, 'hired').ok);
  assert.equal(state.tender.escort, 'Marrow Line');
  assert.ok(state.accounts.primary > cash);
  g = roundTrip(g);
  finishVestaHaul(g);
  assert.equal(vesta(g).receipt.escort, 'Marrow Line');
  g.demand.vesta.accounts.primary = 0;
  for (let i = 0; i < 2; i += 1) {
    g.day = g.demand.vesta.competition.firms.primary.review;
    Demand.demandDay(g);
  }
  assert.equal(g.demand.vesta.competition.firms.primary.model, 'closed');
  assert.equal(g.demand.vesta.accounts.primary, 0);
  assert.match(vesta(g).competition.update.text, /closed after missing/);
  assert.deepEqual(Demand.demandProblems(g), []);
});

test('CC5 a late or partial delivery does not qualify and a bid can lose to a healthy incumbent', () => {
  const g = newDemandGame();
  assert.ok(g.acceptContract(vesta(g).haul.id).ok);
  finishVestaHaul(g, 'SUCCESS', g.demand.vesta.tender.due + 1);
  assert.equal(vesta(g).competition.requirements.player.onTime, 0);
  assert.ok(g.acceptContract(nextVestaOffer(g).haul.id).ok);
  finishVestaHaul(g, 'PARTIAL');
  assert.deepEqual(vesta(g).competition.requirements.player, { total: 2, onTime: 0, percentage: 0 });
  const book = g.demand.vesta.competition;
  book.record = Array(CARRIER_RULES.establishedRecord).fill(true);
  book.bidDay = g.day;
  book.firms.primary.record = Array(CARRIER_RULES.recordLength).fill(true);
  g.demand.vesta.accounts.cash = vesta(g).reserve;
  g.reputation = CARRIER_RULES.minimumRep;
  assert.match(g.bidDemandRoute('vesta', 'standard').message, /kept its current carrier/);
  assert.equal(book.owner, 'primary');
  assert.equal(book.lastBid.won, false);
  assert.match(g.bidDemandRoute('vesta', 'discount').message, /Bids reopen/);
});

test('CC7 a healthy incumbent keeps the work if the cheaper bidder is less reliable', () => {
  const g = newDemandGame();
  const book = g.demand.vesta.competition;
  book.record = [...Array(6).fill(true), false];
  book.firms.primary.record = Array(8).fill(true);
  book.bidDay = g.day;
  assert.equal(vesta(g).competition.blocker, null);
  assert.match(g.bidDemandRoute('vesta', 'discount').message, /needs at least the incumbent’s reliability/);
  assert.equal(book.owner, 'primary');
});

test('CC8 a four-load record can win at the same price when the incumbent is missing work', () => {
  const g = newDemandGame();
  const book = g.demand.vesta.competition;
  book.record = Array(CARRIER_RULES.troubledRecord).fill(true);
  book.firms.primary.record = [true, false, false];
  assert.ok(book.bidDay > g.day, 'a broker looking for cover can consider an early bid');
  const rights = vesta(g).competition;
  assert.equal(rights.requirements.state, 'troubled');
  assert.equal(rights.blocker, null);
  assert.match(g.bidDemandRoute('vesta', 'standard').message, /won first call/);
  assert.equal(book.fee, rights.referenceFee);
});

test('CC6 a replacement carrier earns the vacant route by delivering freight', () => {
  const g = newDemandGame();
  Reach.retireRival(g, 'folded');
  Demand.demandDay(g);
  const book = g.demand.vesta.competition;
  assert.equal(book.owner, null);
  assert.ok(g.passDemandTender('vesta').ok);
  assert.equal(vesta(g).tender.carrier, 'Vesta Freight Cooperative');
  g.day = vesta(g).tender.due;
  Demand.demandDay(g);
  assert.equal(book.firms.replacement.full, 1);
  g.day = book.bidDay + CARRIER_RULES.bidInterval;
  Demand.demandDay(g);
  assert.equal(book.owner, 'replacement');
  assert.equal(vesta(g).competition.ownerName, 'Vesta Freight Cooperative');
});

function earnFleetSupplyLane(game, id = 'vesta') {
  const book = game.demand[id].competition;
  book.bidDay = game.day;
  book.record = Array(6).fill(true);
  book.firms.primary.record = Array(8).fill(true);
  assert.equal(game.bidDemandRoute(id, 'discount').ok, true);
}

function positioningGame(seed=3) {
  const g=newFleetCommandGame({seed,shipCount:2});
  g.setupChoices.tiered=true;
  const e=g.fleet[0];
  assert.ok(g.setFleetOrder(e.id,'risk','steady').ok);
  assert.ok(g.setFleetOrder(e.id,'sendTo','arclight-yard').ok);
  return g;
}

test('BL1 a part load shares a committed leg, reserves funds and pays exactly once after reload',()=>{
  let g=positioningGame();
  const empty=roundTrip(g),id=g.fleet[0].id;
  assert.ok(empty.setFleetOrder(id,'backload','off').ok);
  play(empty,1);
  play(g,1);
  const e=g.fleet[0],load=e.ship.activeContract,control=empty.fleet[0];
  assert.ok(load?.backload>0 && load.boardHold>=load.backload);
  assert.ok(load.cargoUnits<=fleetView(g,e).getCargoCapacity());
  assert.equal(e.ship.travelPlan.totalDays,control.ship.travelPlan.totalDays);
  assert.equal(e.ship.travelPlan.to,load.destination);
  assert.equal(e.ship.fuel,control.ship.fuel);
  assert.equal(e.totals.costs,control.totals.costs);
  assert.equal(e.totals.income,control.totals.income);
  assert.equal(control.ship.activeContract,null);
  g=roundTrip(g);
  assert.equal(g.fleet[0].ship.activeContract.boardHold,load.boardHold);
  for(let i=0;i<10&&g.fleet[0].ship.travelPlan;i++)play(g,1);
  const done=roundTrip(g).fleet[0];
  assert.equal(done.ship.location,'arclight-yard');
  assert.equal(done.orders.hold,true);
  assert.equal(done.totals.income,load.backload);
  assert.equal(done.totals.backloadIncome,load.backload);
  assert.equal(done.ship.activeContract,null);
  assert.deepEqual(fleetInvariants(g),[]);
});

test('BL2 captains honour work focus, approval orders, capacity and buyer funding',()=>{
  for(const rule of ['approval','focus','allow','full','broke']){
    const g=positioningGame(),e=g.fleet[0];
    if(rule==='approval')assert.ok(g.setFleetOrder(e.id,'authority','approval').ok);
    if(rule==='focus'||rule==='allow')assert.ok(g.setFleetOrder(e.id,'focus','Passenger').ok);
    if(rule==='allow')assert.ok(g.setFleetOrder(e.id,'backload','allow').ok);
    if(rule==='full')g.getCargoCapacity=()=>7;
    if(rule==='broke'){
      const generate=g.contractBoard.generateContract.bind(g.contractBoard);
      g.contractBoard.generateContract=(...args)=>({...generate(...args),companyId:null});
      g.boardFunds['port:reach']={balance:0,day:g.day+1};
    }
    play(g,1);
    assert.ok(e.ship.travelPlan,rule);
    assert.equal(!!e.ship.activeContract?.backload,rule==='allow',rule);
  }
});

test('BL3 paid returns on an earned lane credit its accounts without counting another main delivery',()=>{
  let g=newDemandGame({ownEscort:true,seed:1});
  g.setupChoices.tiered=true;
  earnFleetSupplyLane(g);
  assert.ok(g.assignDemandRoute('vesta',g.fleet[0].id).ok);
  play(g,1);
  for(let i=0;i<10&&!g.demand.vesta.receipt;i++)play(g,1);
  play(g,1);
  const c=g.fleet[0].ship.activeContract;
  assert.ok(c?.backload);
  const {income,units}=g.demand.vesta.assignment;
  g=roundTrip(g);
  for(let i=0;i<10&&g.fleet[0].ship.travelPlan;i++)play(g,1);
  assert.equal(g.fleet[0].ship.location,'new-canaan');
  assert.equal(g.demand.vesta.assignment.income,income+c.backload);
  assert.equal(g.demand.vesta.assignment.units,units);
  assert.deepEqual(Demand.demandProblems(g),[]);
});

test('BL4 a failed side load pays nothing, releases escrow and still checks in at the ordered port',()=>{
  const g=positioningGame(2);
  play(g,1);
  const e=g.fleet[0],c=e.ship.activeContract;
  assert.ok(c?.boardHold>0);
  assert.equal(c.advance,0);
  for(let i=0;i<10&&e.ship.travelPlan;i++)play(g,1);
  assert.equal(e.ship.location,'arclight-yard');
  assert.equal(e.jobs.failed,1);
  assert.equal(e.orders.hold,true);
  assert.equal(e.totals.income,0);
  assert.equal(c.boardHold,undefined);
  assert.equal(e.ship.activeContract,null);
});

test('BL5 a rejected load leaves the crew, navigation and world rolls alone',()=>{
  const auto=positioningGame(3),off=positioningGame(3);
  for(const g of [auto,off]){
    g.getSuccessChance=()=>10;
  }
  assert.ok(off.setFleetOrder(off.fleet[0].id,'backload','off').ok);
  play(auto,1);
  play(off,1);
  assert.equal(auto.fleet[0].ship.activeContract,null);
  assert.deepEqual(auto.fleet[0].ship.travelPlan,off.fleet[0].ship.travelPlan);
  assert.deepEqual(auto.rng.getState(),off.rng.getState());
  assert.deepEqual(auto.reachRng.getState(),off.reachRng.getState());
  assert.equal(auto.contractBoard.nextId,off.contractBoard.nextId);
  assert.deepEqual(auto.boardFunds,off.boardFunds);
});

test('DF1 earned standing freight launches on the second ship, survives reload and charges the real broker', () => {
  let g = newDemandGame({ ownEscort: true });
  const id = g.fleet[0].id;
  assert.match(g.assignDemandRoute('vesta', id).message, /Win first call/);
  earnFleetSupplyLane(g);
  const ship = g.getFleetShip(id).ship;
  ship.fuel = 0;
  g.getFleetShip(id).lastCallDay = g.day + 8;
  const before = { ...g.getFleetShip(id).totals };
  assert.equal(g.assignDemandRoute('vesta', id).ok, true);
  assert.ok(g.setFleetOrder(id, 'backload', 'off').ok); // explicit empty-return control
  assert.match(g.fleetCommandAction('ship-dispatch', id, 'arclight-yard', 'hold').message, /regular route/);
  assert.equal(g.travel('arclight-yard').ok, true);
  const terms = g.demand.vesta.competition.fee;

  play(g, 1);
  assert.equal(g.demand.vesta.tender.shipId, id);
  assert.equal(g.getFleetShip(id).ship.activeContract.payout, terms);
  assert.equal(g.ship.activeContract, null);
  assert.ok(g.demand.vesta.assignment.costs.fuel > 0);
  assert.ok(g.demand.vesta.assignment.costs.wages > 0);
  const due = g.demand.vesta.tender.due;
  g = roundTrip(g);
  assert.equal(g.demand.vesta.tender.shipId, id);
  assert.deepEqual(Demand.demandProblems(g), []);
  const roll = g.rng.int.bind(g.rng);
  g.rng.int = (min, max) => min === 1 && max === 100 ? 1 : roll(min, max);
  for (let i = 0; i < 8 && !g.demand.vesta.receipt; i++) play(g, 1);
  const { receipt, assignment } = g.demand.vesta;
  assert.ok(receipt, 'the supervised load settles even if traffic delays arrival');
  assert.equal(receipt.result, 'delivered');
  assert.equal(receipt.carrier, ship.name);
  assert.equal(receipt.units, 40);
  assert.ok(g.getFleetShip(id).crew.every((person) => person.crewJobs?.[0].ship === ship.name));
  assert.ok(g.company.crew.every((person) => !person.crewJobs?.some((job) => job.ship === ship.name)));
  assert.equal(assignment.income, terms);
  assert.equal(assignment.units, 40);
  assert.equal(g.demand.vesta.competition.onTime, Number(receipt.day <= due));
  assert.equal(assignment.late, Number(receipt.day > due));
  assert.equal(g.ship.location, 'arclight-yard');
  assert.equal(g.getFleetShip(id).totals.income - before.income, assignment.income);
  play(g, 1);
  assert.equal(g.getFleetShip(id).ship.travelPlan.to, 'new-canaan');
  assert.equal(g.getFleetShip(id).ship.activeContract, null);
  const view = vesta(g).assignment.current;
  assert.equal(view.cash, view.income - Object.values(view.costs).reduce((sum, cost) => sum + cost, 0));
  assert.equal(view.operating, view.cash + (g.getFleetShip(id).ship.fuel - view.openingFuel) * view.fuelPrice);
  assert.equal(g.getFleetShip(id).totals.costs - before.costs, Object.values(view.costs).reduce((sum, cost) => sum + cost, 0));
});

test('DF2 an underway assignment finishes its booked load once before closing the saved ledger', () => {
  let g = newDemandGame({ ownEscort: true });
  const { id } = g.fleet[0];
  earnFleetSupplyLane(g);
  assert.ok(g.assignDemandRoute('vesta', id).ok);
  play(g, 1);
  const due = g.demand.vesta.tender.due;
  assert.ok(g.assignDemandRoute('vesta', 'end').ok);
  g = roundTrip(g);
  assert.ok(g.demand.vesta.assignment.stopping);
  assert.ok(g.getFleetShip(id).ship.activeContract);
  play(g, due - g.day + 2);
  const ended = g.demand.vesta.lastAssignment;
  assert.ok(ended);
  assert.equal(ended.shipId, id);
  assert.equal(g.demand.vesta.assignment, null);
  assert.ok(g.getFleetShip(id).orders.hold);
  assert.ok(g.demand.vesta.receipt);
  assert.equal(g.demand.vesta.competition.owner, 'company');
  assert.equal(ended.income, g.getFleetShip(id).totals.income);
  assert.deepEqual(roundTrip(g).demand.vesta.lastAssignment, ended);
});

test('DF3 a spending limit pauses the assigned carrier and the broker can book cover', () => {
  const g = newDemandGame({ ownEscort: true });
  const entry = g.fleet[0];
  entry.ship.fuel = 0;
  earnFleetSupplyLane(g);
  assert.ok(g.setFleetOrder(entry.id, 'spendLimit', '0').ok);
  assert.ok(g.assignDemandRoute('vesta', entry.id).ok);
  play(g, 1);
  assert.match(vesta(g).assignment.current.status, /spending limit/);
  assert.equal(g.demand.vesta.tender.phase, 'open');
  assert.equal(g.demand.vesta.assignment.income, 0);
  assert.ok(g.passDemandTender('vesta').ok);
  assert.equal(g.demand.vesta.assignment.missed, 1);
  assert.equal(g.demand.vesta.competition.missed, 1);
  assert.notEqual(g.demand.vesta.tender?.shipId, entry.id);
});

test('RC1 a rescued technician remembers the crossing, joins at the destination and refuses restricted work after transfer', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  g.day = 7;
  assert.equal(g.travel('vesta-ring').ok, true);
  assert.equal(g.pendingEvent.id, 'etta-distress');
  assert.equal(Characters.availableAt(g, 'vesta-ring').some(({ id }) => id === 'etta'), false);
  g = roundTrip(g);
  assert.ok(g.chooseEventOption(0).ok);
  assert.deepEqual(g.rescueRecruit, { day: 7, port: 'vesta-ring', result: 'rescued' });
  const arrive = g.ship.travelPlan.daysRemaining;
  play(g, arrive);
  assert.equal(g.ship.location, 'vesta-ring');
  const index = g.company.availableCrew.findIndex((c) => c.characterId === 'etta');
  assert.ok(index >= 0);
  assert.ok(g.hireCrew(index).ok);
  assert.match(g.characters.etta.story.join(' '), /Day 7: .* saved her/);
  assert.match(g.getContractBlocker({ type: 'Escort', origin: 'vesta-ring', destination: 'new-canaan', requiredCrewMinimum: 1 }), /civilian berth/);

  g = roundTrip(g);
  const entry = g.fleet[0];
  entry.ship.location = g.ship.location;
  const eta = g.company.crew.findIndex((c) => c.characterId === 'etta');
  assert.ok(g.transferToFleet(entry.id, eta).ok);
  assert.match(Characters.jobBlocker(entry.crew, 'Bounty Hunt'), /Etta Idris/);
  assert.equal(Characters.jobBlocker(entry.crew, 'Freight'), null);
  const offer = { type: 'Escort', origin: 'vesta-ring', destination: 'new-canaan', requiredCrewMinimum: 1, durationDays: 2, payout: 15000, risk: 10 };
  assert.equal(evaluateOffer(g, entry, fleetView(g, entry), offer), null);
  assert.match(roundTrip(g).characters.etta.story.join(' '), /Day 7: .* saved her/);
});

test('RC2 relaying or missing the rescue leaves no recruit and no forced detour', () => {
  const g = newTestGame();
  g.day = 7;
  assert.ok(g.travel('vesta-ring').ok);
  const length = g.ship.travelPlan.daysRemaining;
  assert.ok(g.chooseEventOption(1).ok);
  assert.equal(g.ship.travelPlan.daysRemaining, length);
  assert.equal(roundTrip(g).rescueRecruit.result, 'relayed');
  play(g, length);
  assert.ok(!g.company.availableCrew.some((c) => c.characterId === 'etta'));

  const late = newTestGame();
  late.day = 29;
  assert.ok(late.travel('vesta-ring').ok);
  assert.notEqual(late.pendingEvent?.id, 'etta-distress');
  assert.equal(late.rescueRecruit, null);
});

test('IN1 a company’s first meeting pauses at the port, survives reload and never forces a contract', () => {
  let g = newTestGame();
  assert.ok(g.travel('arclight-yard').ok);
  for (let i = 0; i < 12 && g.ship.travelPlan; i++) play(g, 1);
  assert.equal(g.pendingEvent?.id, 'intro-marrow');
  assert.equal(g.canAdvance(), false);
  g = roundTrip(g);
  assert.deepEqual(g.introductions, ['intro-marrow']);
  assert.equal(g.pendingEvent?.id, 'intro-marrow');
  const cash = g.company.cash;
  const relation = g.reach.rival.relation;
  assert.ok(g.chooseEventOption(2).ok);
  assert.equal(g.company.cash, cash);
  assert.equal(g.reach.rival.relation, relation);
  assert.equal(g.ship.activeContract, null);
  assert.equal(g.canAdvance(), true);
  assert.equal(g.arrivalIntroduction(), false);
  g.ship.location = 'ember-wells';
  assert.ok(g.arrivalIntroduction());
  assert.equal(g.pendingEvent.id, 'intro-cinder');
  assert.ok(g.chooseEventOption(2).ok);
  g.ship.location = 'windlass-gate';
  assert.equal(g.arrivalIntroduction(), false);
  assert.deepEqual(g.introductions, ['intro-marrow', 'intro-cinder']);
});

test('IN2 a waypoint survivor has one identity and an employment limit across rescue, arrival and reload', () => {
  let g = newTestGame();
  g.company.cash = 200000;
  assert.ok(g.travel('arclight-yard').ok);
  const plan = g.ship.travelPlan;
  plan.activePoint = 0;
  startEvent(g, 'wp-distress');
  const roll = g.rng.int.bind(g.rng);
  g.rng.int = (lo, hi) => lo === 1 && hi === 100 ? 1 : roll(lo, hi);
  const result = g.chooseEventOption(2);
  assert.equal(result.outcome, 'success');
  assert.equal(g.waypointSurvivors.length, 1);
  const rescued = g.waypointSurvivors[0];
  assert.equal(rescued.landed, null);
  assert.equal(rescued.memory.from, 'new-canaan');
  g = roundTrip(g);
  assert.deepEqual(g.waypointSurvivors, [rescued]);
  for (let i = 0; i < 12 && g.ship.travelPlan; i++) play(g, 1);
  if (g.pendingEvent?.id === 'intro-marrow') assert.ok(g.chooseEventOption(2).ok);
  assert.equal(g.ship.location, 'arclight-yard');
  const candidate = g.company.availableCrew.find((c) => c.rescueSeed === rescued.seed);
  assert.ok(candidate);
  assert.equal(g.waypointSurvivors[0].landed, g.day);
  const expired = roundTrip(g);
  expired.day += 14;
  play(expired, 1);
  assert.ok(!expired.waypointSurvivors.some(({ seed }) => seed === rescued.seed));
  assert.ok(!expired.company.availableCrew.some(({ rescueSeed }) => rescueSeed === rescued.seed));
  g.generateRecruitmentPool();
  g = roundTrip(g);
  const index = g.company.availableCrew.findIndex((c) => c.rescueSeed === rescued.seed);
  const offer = g.company.availableCrew[index];
  assert.equal(offer.name, candidate.name);
  assert.deepEqual(offer.attributes, candidate.attributes);
  assert.ok(g.hireCrew(index).ok);
  assert.equal(g.waypointSurvivors.length, 0);
  const person = roundTrip(g).company.crew.find((c) => c.rescueSeed === rescued.seed);
  assert.match(Characters.rescueMemoryLine(person), /Day 1: the company pulled them off/);
  assert.match(Characters.jobBlocker([person], 'Smuggling'), /refuses this work/);
  assert.equal(Characters.jobBlocker([person], 'Freight'), null);
});

test('IN3 station traffic can rescue a relayed survivor after the player leaves the call', () => {
  let g = newTestGame();
  assert.ok(g.travel('arclight-yard').ok);
  startEvent(g, 'wp-distress');
  assert.ok(g.passOpportunity().ok);
  assert.equal(g.waypointSurvivors.length, 0);
  const [relay] = g.distressRelays;
  assert.ok(relay);
  g = roundTrip(g);
  assert.deepEqual(g.distressRelays, [relay]);
  const blocked = roundTrip(g);
  Reach.forceCondition(blocked, 'blockade', Reach.laneKey(relay.from, relay.to));
  blocked.reach.conditions.find(({ type }) => type === 'blockade').until = relay.due + 5;
  play(blocked, relay.due - blocked.day + 3);
  assert.equal(blocked.distressRelays.length, 0);
  assert.ok(blocked.reach.news.some(({ text }) => text.includes('fate is unconfirmed')));
  play(g, relay.due - g.day + 1);
  assert.equal(g.distressRelays.length, 0);
  assert.ok(g.reach.news.some(({ text }) => text.includes(relay.carrier) && text.includes('took the survivor aboard')));
});

test('IN4 port recruiting gives local professions a reliable place without replacing general applicants', () => {
  const g = newTestGame();
  const crew = g.crewGenerator.generateUniqueBatch(5, new Set(), 'penny-ferry');
  assert.equal(crew.length, 5);
  assert.ok(crew.slice(0, 2).every((c) => ['Gate Technician', 'Frontier Medic'].includes(c.archetype)));
  assert.equal(new Set(crew.map((c) => c.name)).size, 5);
});

test('AD1 deck paths reach every public counter without walking through an obstruction', () => {
  for (const deck of Object.values(STATION_DECKS)) {
    assert.ok(deck.plan.every((row) => row.length === deck.plan[0].length), deck.name);
    assert.ok(walkable(deck.airlock.x, deck.airlock.y, deck), deck.name);
    const starts = [deck.airlock, ...deck.stops.flatMap((stop) => deckPath(deck.airlock, stop, true, deck).slice(-1))];
    for (const start of starts) {
      for (const stop of deck.stops) {
        const steps = deckPath(start, stop, true, deck);
        assert.ok(beside(steps.at(-1) ?? start, stop), `${deck.name} ${stop.id}`);
        assert.equal(walkable(stop.x, stop.y, deck), false, stop.id);
        let at = start;
        for (const next of steps) {
          assert.ok(beside(at, next) && walkable(next.x, next.y, deck), stop.id);
          at = next;
        }
      }
    }
  }
});

test('AD4 chart and station art is stable and chart buttons have space at minimum width', () => {
  const seen = new Set();
  for (const deck of Object.values(STATION_DECKS)) {
    const vista = portPanorama(deck.port);
    assert.equal(vista, portPanorama(deck.port));
    assert.doesNotMatch(vista + symbol(deck.port), /undefined|NaN/);
    seen.add(vista);
  }
  assert.equal(seen.size, Object.keys(STATION_DECKS).length);
  const placed = [];
  for (const region of Object.values(REGIONS)) {
    assert.doesNotMatch(skyChart(region.id), /undefined|NaN/);
    const [x,y] = chartPosition(region);
    assert.ok(placed.every(([a,b]) => Math.abs(a-x)*10.4 > 134 || Math.abs(b-y)*6.2 > 73),region.id);
    placed.push([x,y]);
  }
});

test('AD5 district art distinguishes dry ground, workable ice, construction and faults', () => {
  const plot = { id:'A1', terrain:'ice', type:'water' };
  const empty = districtTile(plot,true);
  assert.notEqual(empty,districtTile(plot,false));
  plot.eta = 42;
  const works = districtTile(plot,true);
  plot.active = plot.staffed = true;
  const running = districtTile(plot,true);
  plot.fault = true;
  assert.equal(new Set([empty,works,running,districtTile(plot,true)]).size,4);
});

test('AD3 all settled ports have room to meet applicants without blocking staff', () => {
  assert.deepEqual(Object.keys(STATION_DECKS).sort(), systems.filter(s => !s.wild).map(s => s.id).sort());
  const pool = Array.from({length: 6}, (_, index) => ({ c: { name: 'Crew ' + index }, index }));
  for (const deck of Object.values(STATION_DECKS)) {
    const stops = withApplicants(deck, deck.stops, pool);
    const layout = { ...deck, stops };
    assert.equal(stops.length, deck.stops.length + pool.length, deck.name);
    assert.equal(new Set(stops.map(p => p.x + ',' + p.y)).size, stops.length);
    for (const stop of stops) {
      assert.ok(beside(deckPath(deck.airlock, stop, true, layout).at(-1) ?? deck.airlock, stop), deck.name + stop.id);
    }
  }
});

test('AD2 deck access follows the docked port', () => {
  const g = newTestGame();
  assert.equal(canVisitDeck(g), true, 'New Canaan has its own academy concourse');
  g.ship.location = 'blackline-expanse';
  assert.equal(canVisitDeck(g), true);
  g.ship.location = 'ashfall-echo';
  assert.equal(canVisitDeck(g), false);
  for (const port of Object.keys(STATION_DECKS)) {
    g.ship.location = port;
    assert.equal(canVisitDeck(g), true, port);
  }
  g.ship.travelPlan = { to: 'new-canaan' };
  assert.equal(canVisitDeck(g), false);
});

test('CO1 public work comes first, and earned direct terms survive the trip to pickup', () => {
  let g = newDemandGame();
  g.ship.location = 'arclight-yard';
  g.reputation = 20;
  delete g.demand.vesta.tender.directCallDay;
  const { opened } = g.demand.vesta.tender;
  assert.ok(g.contractBoard.contracts.length);
  assert.match(g.getDirectWorkView()[0].blocker, /deals directly at reputation/);
  assert.equal(g.negotiateDirect('vesta', opened, 'listed').ok, false);
  g.reputation = 40;
  assert.equal(g.negotiateDirect('vesta', opened, 'counter').ok, false);
  assert.ok(g.negotiateDirect('vesta', opened, 'listed').ok);
  const quote = g.demand.vesta.tender.directQuote;
  assert.equal(quote.depositRate, 0.35);
  g = roundTrip(g);
  assert.deepEqual(g.demand.vesta.tender.directQuote, quote);
  const id = `DM-vesta-${opened}-haul`;
  assert.equal(g.acceptContract(id, null, true).ok, false);
  g.ship.location = 'new-canaan';
  assert.ok(g.acceptContract(id, null, true).ok);
  assert.equal(g.ship.activeContract.advance, Math.round(quote.fee * quote.depositRate));
  assert.equal(g.demand.vesta.tender.booking.playerFee, quote.fee);
  assert.equal(roundTrip(g).ship.activeContract.advance, g.ship.activeContract.advance);
});

test('CO2 shortage triggers a call, counters respect the budget, and a passed load goes to cover', () => {
  let g = newDemandGame();
  g.reputation = 20;
  delete g.demand.vesta.tender.directCallDay;
  g.market.stations['vesta-ring'].parts.stock = 20;
  Demand.demandDay(g);
  const { tender, accounts } = g.demand.vesta;
  assert.equal(tender.directCallDay, g.day);
  assert.match(g.company.eventLog.join(' '), /called from Vesta Farm Cooperative/);
  const funds = accounts.cash;
  accounts.cash = 2000;
  assert.equal(g.negotiateDirect('vesta', tender.opened, 'counter').ok, false);
  assert.equal(tender.directQuote, undefined);
  accounts.cash = funds;
  const base = g.getDirectWorkView()[0].contract.payout;
  assert.ok(g.negotiateDirect('vesta', tender.opened, 'counter').ok);
  assert.equal(tender.directQuote.fee, Math.round(base * 1.08));
  g = roundTrip(g);
  assert.ok(g.passDemandTender('vesta', tender.opened).ok);
  assert.equal(g.demand.vesta.tender.phase, 'carrier');
  assert.equal(g.getDirectWorkView().length, 0);
  assert.equal(g.acceptContract(`DM-vesta-${tender.opened}-haul`, null, true).ok, false);
});

test('CO3 Penny Ferry negotiates medicine for pickup at Little Haven', () => {
  let g = newDemandGame({ routeId: 'pilgrim' });
  const { opened } = g.demand.pilgrim.tender;
  g.ship.location = 'penny-ferry';
  assert.ok(g.negotiateDirect('pilgrim', opened, 'listed').ok);
  const quote = g.demand.pilgrim.tender.directQuote;
  g = roundTrip(g);
  g.ship.location = 'little-haven';
  assert.ok(g.acceptContract(`DM-pilgrim-${opened}-haul`, null, true).ok);
  assert.equal(g.ship.activeContract.destination, 'penny-ferry');
  assert.equal(g.demand.pilgrim.tender.booking.playerFee, quote.fee);
});

test('SB1 a generated trainee remembers who helped them after the rescue', () => {
  let g = newTestGame({ seed: 1233 });
  g.company.cash = 200000;
  assert.ok(g.travel('arclight-yard').ok);
  const plan = g.ship.travelPlan;
  Object.assign(plan.points[0], { place: 'breakers-shelf', truth: 'distress', day: Course.progressDay(plan) });
  assert.ok(Course.resolvePointsToday(g));
  assert.equal(g.pendingEvent.id, 'wp-raid-wreck');
  const roll = g.rng.int.bind(g.rng);
  g.rng.int = (lo, hi) => lo === 1 && hi === 100 ? 1 : lo === 1 && hi === 0x7fffffff ? 303 : roll(lo, hi);
  assert.equal(g.chooseEventOption(0).outcome, 'success');
  g = roundTrip(g);
  for (let i = 0; i < 12 && g.ship.travelPlan; i++) play(g, 1);
  if (g.pendingEvent?.id === 'intro-marrow') assert.ok(g.chooseEventOption(2).ok);
  const index = g.company.availableCrew.findIndex((c) => c.rescueSeed === 303);
  const candidate = g.company.availableCrew[index];
  assert.equal(candidate.archetype, 'Rookie Spacer');
  assert.equal(candidate.rescueMemory.profile, 'raid');
  assert.ok(Object.values(candidate.attributes).some((rating) => rating <= 30));
  assert.ok(g.hireCrew(index).ok);
  g.day += 10;
  assert.ok(g.storyBeat('docked'));
  assert.equal(g.pendingEvent.ctx.survivor, candidate.name);
  g = roundTrip(g);
  const person = g.company.crew.find(({ rescueSeed }) => rescueSeed === 303);
  const engineering = person.attributes.engineering;
  assert.ok(g.chooseEventOption(0).ok);
  assert.equal(person.rescueBond.first, 'mentored');
  assert.equal(person.attributes.engineering, engineering + 3);
  g.day += 12;
  assert.ok(g.storyBeat('docked'));
  assert.equal(g.pendingEvent.id, 'survivor-suit-tags');
  assert.ok(g.chooseEventOption(0).ok);
  g = roundTrip(g);
  const saved = g.company.crew.find(({ rescueSeed }) => rescueSeed === 303);
  assert.equal(saved.rescueBond.second, 'kept');
  assert.equal(saved.name, candidate.name);
  assert.equal(saved.characterId, undefined);
  assert.equal(g.storyBeat('docked'), false);
});

test('JM1 crews remember an actual job decision across a mid-voyage save and record the result once', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  const contract = g.contractBoard.generateContract(g.day, g.currentSystem, g.reputation, null, { to: 'arclight-yard', kind: 'Freight' });
  g.contractBoard.contracts.push(contract);
  assert.ok(g.acceptContract(contract.id).ok);
  const plan = g.ship.travelPlan;
  for (const point of plan.points) point.truth = 'quiet';
  plan.activePoint = 0;
  startEvent(g, 'wp-debris');
  assert.ok(g.chooseEventOption(1).ok);
  g = roundTrip(g);
  const roll = g.rng.int.bind(g.rng);
  g.rng.int = (lo, hi) => lo === 1 && hi === 100 ? 1 : roll(lo, hi);
  for (let i = 0; i < 12 && g.ship.activeContract; i++) play(g, 1);
  assert.equal(g.ship.location, 'arclight-yard');
  const memory = g.company.crew[0].crewJobs[0];
  assert.equal(memory.result, 'SUCCESS');
  assert.equal(memory.ship, g.ship.name);
  assert.equal(memory.to, 'arclight-yard');
  assert.match(memory.moments.map(({ text }) => text).join(' '), /pick through|crawl through/);
  assert.ok(g.fleet[0].crew.every((person) => !person.crewJobs?.some(({ to }) => to === 'arclight-yard')));
  const ui = Object.create(UIController.prototype);
  assert.match(ui.crewJobs(roundTrip(g).company.crew[0]), /Jobs served/);
  assert.equal(roundTrip(g).company.crew[0].crewJobs.filter(({ to }) => to === 'arclight-yard').length, 1);
});

test('JM2 abandoning a launched contract records the actual outcome for its crew', () => {
  const g = newTestGame();
  const contract = g.contractBoard.generateContract(g.day, g.currentSystem, g.reputation, null, { to: 'arclight-yard', kind: 'Freight' });
  g.contractBoard.contracts.push(contract);
  assert.ok(g.acceptContract(contract.id).ok);
  assert.ok(g.abandonContract().ok);
  const crew = roundTrip(g).company.crew;
  assert.ok(crew.every((person) => person.crewJobs[0].result === 'abandoned'));
  assert.equal(crew.find((person) => person.isCaptain).crewJobs[0].responsibility, 'captain');
});

test('CR1 a failed job produces a personal review and backing it is saved and charged once', () => {
  let g = newTestGame();
  g.company.cash = 140000;
  const contract = g.contractBoard.generateContract(g.day, g.currentSystem, g.reputation, null, { to: 'arclight-yard', kind: 'Freight' });
  g.contractBoard.contracts.push(contract);
  assert.ok(g.acceptContract(contract.id).ok);
  g.resolveContract('FAILURE');
  const person = g.company.crew.find((c) => !c.isFounder && !c.isPartner);
  const job = person.crewJobs[0];
  const name = person.name;
  const before = person.loyalty;
  const cash = g.company.cash;
  const cost = Math.max(60, g.crewDailyPay(person));
  assert.equal(job.result, 'FAILURE');
  assert.ok(reviewOpen(job, g.day));
  assert.ok(g.reviewCrewJob('flagship', name, job.id, 'backed').ok);
  assert.equal(person.loyalty, Math.min(100, before + 8));
  assert.equal(g.company.cash, cash - cost);
  assert.ok(crewStrain(person, g.day) < job.pressure);
  g = roundTrip(g);
  const saved = g.company.crew.find((c) => c.name === name);
  assert.equal(saved.crewJobs[0].response, 'backed');
  assert.equal(g.reviewCrewJob('flagship', name, job.id, 'backed').ok, false);
  assert.equal(g.company.cash, cash - cost);
});

test('CR2 a crew member can refuse risky work after repeated trouble and still take a safe job', () => {
  const g = newTestGame();
  g.day = 9;
  const person = g.company.crew.find((c) => !c.isFounder && !c.isPartner);
  person.riskTolerance = 40;
  person.loyalty = 60;
  const freight = g.contractBoard.generateContract(g.day, g.currentSystem, g.reputation, null, { to: 'arclight-yard', kind: 'Freight' });
  rememberJob(g.day - 1, [person], g.ship, { ...freight, id: 'rough-a' }, 'FAILURE');
  assert.equal(safetyBlocker(g.company.crew, g.ship, { ...freight, risk: 65 }, g.day), null);
  rememberJob(g.day, [person], g.ship, { ...freight, id: 'rough-b' }, 'FAILURE');
  assert.match(g.getContractBlocker({ ...freight, risk: 65 }), /refuses risky work/);
  assert.equal(g.getContractBlocker({ ...freight, risk: 25 }), null);
  assert.ok(g.reviewCrewJob('flagship', person.name, 'rough-b', 'heard').ok);
  assert.equal(safetyBlocker(g.company.crew, g.ship, { ...freight, risk: 65 }, g.day), null);
});

test('CR3 persistent strain gives real notice, then resignation at port, with time to repair trust', () => {
  let g = newTestGame();
  g.day = 9;
  g.company.cash = 150000;
  const person = g.company.crew.find((c) => !c.isFounder && !c.isPartner);
  const name = person.name;
  person.riskTolerance = 40;
  person.loyalty = 62;
  person.morale = 90;
  for (let i = 0; i < 4; i++) {
    rememberJob(g.day - 4 + i, [person], g.ship, { origin: 'new-canaan', destination: 'arclight-yard', type: 'Freight', id: `run-${i}` }, 'FAILURE');
  }
  play(g, 1);
  assert.equal(person.safetyNoticeDay, g.day + 2);
  g = roundTrip(g);
  const withSupport = roundTrip(g);
  assert.ok(withSupport.reviewCrewJob('flagship', name, 'run-3', 'backed').ok);
  assert.equal(withSupport.company.crew.find((c) => c.name === name).safetyNoticeDay, undefined);
  play(withSupport, 3);
  assert.ok(withSupport.company.crew.some((c) => c.name === name));
  const before = g.stats.crewQuit;
  play(g, 2);
  assert.ok(!g.company.crew.some((c) => c.name === name));
  assert.equal(g.stats.crewQuit, before + 1);
  assert.match(g.company.eventLog.join('\n'), /resigned at New Canaan/);
});

test('CR4 an emergency still matters on a successful job, and a clean abort does not count against the crew', () => {
  const g = newTestGame();
  const person = g.company.crew.find((c) => !c.isFounder);
  const sameShip = [g.founder, person];
  const job = { id: 'emergency', type: 'Freight', origin: 'new-canaan', destination: 'arclight-yard' };
  noteJobMoment(job, g.day, 'Emergency fuel tender.', [person], true);
  rememberJob(g.day, sameShip, g.ship, job, 'SUCCESS');
  assert.equal(person.crewJobs[0].pressure, 1);
  assert.equal(g.founder.crewJobs[0].pressure, 0);
  rememberJob(g.day, [person], g.ship, { ...job, id: 'abort', crewAtRisk: [] }, 'FAILURE', { abandoned: true });
  assert.equal(person.crewJobs[0].pressure, 0);
  assert.equal(reviewOpen(person.crewJobs[0], g.day), false);
});

test('CR5 a fleet captain can decline dangerous work and answer a debrief over dispatch', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  g.day = 7;
  g.company.cash = 150000;
  const entry = g.fleet[0];
  const person = entry.ship.captain;
  person.loyalty = 55;
  person.riskTolerance = 40;
  const from = entry.ship.location;
  const offer = g.contractBoard.generateContract(g.day, systemById[from], g.reputation, null, { kind: 'Freight' });
  for (const [id, day] of [['fleet-a', 6], ['fleet-b', 7]]) rememberJob(day, [person], entry.ship, { ...offer, id }, 'FAILURE');
  assert.equal(evaluateOffer(g, entry, fleetView(g, entry), { ...offer, risk: 70 }), null);
  assert.ok(g.reviewCrewJob(entry.id, person.name, 'fleet-b', 'backed').ok);
  assert.equal(safetyBlocker(entry.crew, entry.ship, { ...offer, risk: 70 }, g.day), null);
});

test('CT1 public jobs acquire clients across all three accessible company tiers', () => {
  const g = newTestGame();
  const board = g.contractBoard;
  const origin = g.currentSystem;
  const tiersFor = (rep) => Array.from({ length: 18 }, () => board.generateContract(g.day, origin, rep, null, { kind: 'Freight' }))
    .map(({ companyId }) => COMPANY_BY_ID[companyId]?.tier);
  assert.ok(tiersFor(20).every((tier) => tier === 'local'));
  assert.deepEqual(new Set(tiersFor(40)), new Set(['local', 'regional']));
  assert.deepEqual(new Set(tiersFor(70)), new Set(['local', 'regional', 'interregional']));
  assert.ok(Object.values(REGIONS).filter(({ wild }) => !wild).every(({ id }) => COMPANIES.some((company) => company.regions.includes(id))));
  assert.ok(COMPANIES.every((company) => systemById[company.home]));
});

test('CT2 the Longward relay takes a negotiated supply booking at Coldstock', () => {
  let g = newDemandGame({ routeId: 'longward' });
  const { opened } = g.demand.longward.tender;
  g.ship.location = 'ninefold-signal';
  assert.ok(g.negotiateDirect('longward', opened, 'listed').ok);
  const quote = g.demand.longward.tender.directQuote;
  g = roundTrip(g);
  g.ship.location = 'coldstock';
  assert.ok(g.acceptContract(`DM-longward-${opened}-haul`, null, true).ok);
  assert.equal(g.ship.activeContract.destination, 'ninefold-signal');
  assert.equal(g.demand.longward.tender.booking.playerFee, quote.fee);
});

test('CN1 renaming a flight crew member keeps the berth assignment and old job record after reload', () => {
  let g = newFlightDeckGame({ prepared: true });
  const old = g.ship.hangar.craft[0].roles.pilot;
  const index = g.company.crew.findIndex((person) => person.name === old);
  const pilot = g.company.crew[index];
  const job = { id: 'pilot-log', type: 'Freight', origin: 'new-canaan', destination: 'arclight-yard' };
  rememberJob(g.day, [pilot], g.ship, job, 'SUCCESS');
  assert.equal(g.renameCrew('flagship', index, 'Juno Okafor').ok, false);
  const another = g.company.crew.find((person) => person !== pilot);
  assert.equal(g.renameCrew('flagship', index, another.name.toUpperCase()).ok, false);
  assert.ok(g.renameCrew('flagship', index, '  Elia   Wren  ').ok);
  assert.equal(g.company.crew[index], pilot);
  assert.equal(g.ship.hangar.craft[0].roles.pilot, 'Elia Wren');
  g = roundTrip(g);
  assert.equal(g.ship.hangar.craft[0].roles.pilot, 'Elia Wren');
  assert.equal(g.company.crew.find(({ name }) => name === 'Elia Wren').crewJobs[0].id, 'pilot-log');
  const teo = g.company.crew.findIndex(({ characterId }) => characterId === 'teo');
  assert.ok(teo >= 0);
  assert.equal(g.renameCrew('flagship', teo, 'Different Story').ok, false);
  assert.ok(crewNameLocked({ name: 'Dessa Marrow' }), 'Dessa keeps her name in earlier saves');
});

test('CN2 a fleet rename carries witness references forward on live jobs and fleet manifests', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  const entry = g.fleet[0];
  const person = entry.crew[0];
  const old = person.name;
  const trip = { id: 'live-trip', type: 'Freight', origin: entry.ship.location, destination: 'arclight-yard' };
  noteJobMoment(trip, g.day, 'Called for a fuel tender.', [person], true);
  entry.ship.activeContract = trip;
  assert.ok(g.fleetCommandAction('create', 'Name Test').ok);
  const group = g.fleetCommand.groups[0];
  group.run = { job: { witnesses: [{ id: entry.id, names: [old] }] } };
  assert.ok(g.renameCrew(entry.id, 0, 'Sana Pell').ok);
  assert.deepEqual(group.run.job.witnesses[0].names, ['Sana Pell']);
  assert.deepEqual(trip.crewAtRisk, ['Sana Pell']);
  rememberJob(g.day, [person], entry.ship, trip, 'SUCCESS');
  assert.equal(person.crewJobs[0].pressure, 1);
  assert.match(person.crewJobs[0].moments[0].text, /fuel tender/);
});


test('TC1 a local courier wins paid trial loads and funds its own expansion', () => {
  let g = newDemandGame({ routeId: 'pilgrim' });
  const startingCash = g.demand.pilgrim.accounts.entrant;
  let margin = 0;
  for (let i = 0; i < 2; i++) {
    let state = g.demand.pilgrim;
    if (i) {
      g.day += 1;
      state.tender = { phase: 'open', opened: g.day, closes: g.day + DEMAND_RULES.offerDays };
    }
    state.competition.offers = 3 * (i + 1);
    g.market.stations['penny-ferry'].medicine.stock = 20;
    assert.ok(g.passDemandTender('pilgrim').ok);
    const { booking, due } = state.tender;
    assert.equal(booking.carrierAccount, 'entrant');
    assert.equal(state.tender.trial, true);
    g = roundTrip(g);
    state = g.demand.pilgrim;
    assert.equal(state.tender.trial, true);
    g.day = due;
    Demand.demandDay(g);
    assert.equal(state.receipt.result, 'delivered');
    assert.equal(state.receipt.trial, true);
    margin += state.receipt.carrierNet;
  }
  const { accounts, competition } = g.demand.pilgrim;
  g.day = competition.firms.entrant.review;
  Demand.demandDay(g);
  const small = CARRIER_TIERS.local;
  assert.equal(competition.firms.entrant.tier, 'regional');
  assert.equal(competition.firms.entrant.invested, small.expansion.cost);
  assert.equal(accounts.entrant, startingCash + margin - small.freightBill - small.expansion.cost);
  assert.equal(roundTrip(g).demand.pilgrim.competition.firms.entrant.tier, 'regional');
  assert.deepEqual(Demand.demandProblems(g), []);
});

test('TC2 a proven local carrier can replace a larger incumbent at a competitive rate', () => {
  const g = newDemandGame({ routeId: 'longward' });
  const state = g.demand.longward;
  const book = state.competition;
  g.day = book.bidDay + CARRIER_RULES.bidWindow;
  state.accounts.entrant = 12000;
  book.firms.entrant.full = 4;
  book.firms.entrant.record = [true, true, true, true];
  book.firms.primary.record = [true, false, false, true];
  book.firms.primary.review = g.day + 5;
  Demand.demandDay(g);
  const route = g.getDemandView().find(({ id }) => id === 'longward');
  assert.equal(route.competition.owner, 'entrant');
  assert.equal(route.competition.ownerName, 'Coldstock Ice Yards');
  assert.equal(route.competition.firms.find(({ active }) => active).tier, 'local');
  assert.match(book.update.text, /first call based on its deliveries/);
  assert.equal(roundTrip(g).demand.longward.competition.npcFee, book.npcFee);
});

test('TC3 a larger operator that runs out of cash folds and the player can earn the vacant route', () => {
  let g = newDemandGame({ routeId: 'longward', ownEscort: true });
  const state = g.demand.longward;
  const book = state.competition;
  state.accounts.primary = 0;
  for (let i = 0; i < 2; i++) {
    g.day = book.firms.primary.review;
    Demand.demandDay(g);
  }
  assert.equal(book.firms.primary.model, 'closed');
  assert.equal(book.owner, null);
  assert.equal(companyCanPost(g, 'longward-provisions', 'Freight'), false);
  assert.match(book.update.text, /closed after missing/);
  book.record = Array(CARRIER_RULES.vacantRecord).fill(true);
  state.accounts.cash = 23000;
  assert.match(g.bidDemandRoute('longward', 'standard').message, /won first call/);
  g = roundTrip(g);
  const entry = g.fleet[0];
  entry.ship.location = 'coldstock';
  assert.ok(g.assignDemandRoute('longward', entry.id).ok);
  assert.equal(g.demand.longward.assignment.shipId, entry.id);
  assert.deepEqual(Demand.demandProblems(g), []);
});

test('TC4 two missed incumbent pickups give the player an open bidding window', () => {
  const g = newDemandGame();
  const { competition: book } = g.demand.vesta;
  book.npcMissed = 2;
  Demand.demandDay(g);
  assert.equal(book.owner, null);
  const route = vesta(g);
  assert.equal(route.competition.requirements.state, 'vacant');
  assert.ok(route.competition.applicationsUntil > g.day);
  assert.match(book.update.text, /missed its delivery commitment/);
});

test('MF1 a research formation needs real sensors and a lab and can run a funded voyage', () => {
  let game = newFleetCommandGame({ shipCount: 3 });
  game.company.cash = 2300000;
  assert.ok(game.orderShip(SHIP_CLASSES.beacon.design, 'Survey Laboratory').ok);
  game.day = game.shipOrder.readyDay;
  assert.ok(game.takeDelivery(false).ok);
  game.ship.fuel = game.getFuelCapacity();
  const scout = game.fleet[0];
  assert.ok(game.fleetCommandAction('create', 'Research Flight').ok);
  const group = game.fleetCommand.groups[0].id;
  assert.ok(game.fleetCommandAction('assign', 'flagship', group).ok);
  assert.ok(game.fleetCommandAction('assign', scout.id, group).ok);
  assert.ok(game.fleetCommandAction('order', group, 'duty', 'science').ok);
  assert.equal(game.getFleetCommandView().groups[0].members[0].role, 'science');
  assert.match(game.getFleetCommandView().groups[0].blocked, /working sensors/);
  assert.ok(game.fleetCommandAction('order', group, 'role', 'survey', scout.id).ok);
  assert.equal(game.getFleetCommandView().groups[0].capabilities.labs, 1);
  const offer = game.getFleetCommandView().groups[0].offers.find((job) => !job.blocker);
  assert.ok(offer);
  assert.ok(game.fleetCommandAction('group-job', group, offer.to).ok);
  game = roundTrip(game);
  assert.equal(game.fleetCommand.groups[0].run.job.kind, 'science');
  for (let i = 0; i < 24 && game.fleetCommand.groups[0].run; i++) play(game, 1);
  assert.equal(game.fleetCommand.groups[0].receipts[0].kind, 'science');
  assert.deepEqual(fleetInvariants(game), []);
});

test('MF2 a pirate formation must find an outlaw port and taking the raid leaves a legal record', () => {
  const game = newFleetCommandGame({ shipCount: 6 });
  assert.ok(game.fleetCommandAction('create', 'Black Flag').ok);
  const group = game.fleetCommand.groups[0].id;
  const ships = [game.fleet[0], game.fleet[3], game.fleet[4]];
  for (const entry of ships) assert.ok(game.fleetCommandAction('assign', entry.id, group).ok);
  assert.ok(game.fleetCommandAction('order', group, 'role', 'escort', ships[1].id).ok);
  assert.ok(game.fleetCommandAction('order', group, 'role', 'strike', ships[2].id).ok);
  assert.ok(game.fleetCommandAction('order', group, 'duty', 'raid').ok);
  assert.match(game.getFleetCommandView().groups[0].blocked, /security 45/);
  for (const entry of ships) {
    entry.ship.location = 'blackline-expanse';
    entry.ship.compartments.weaponsBay = 90;
    entry.ship.fuel = entry.ship.fuelCapacity;
  }
  const offer = game.getFleetCommandView().groups[0].offers.find((job) => !job.blocker);
  assert.ok(offer);
  assert.ok(game.fleetCommandAction('group-job', group, offer.to).ok);
  for (let i = 0; i < 25 && game.fleetCommand.groups[0].run; i++) play(game, 1);
  assert.equal(game.fleetCommand.groups[0].receipts[0].kind, 'raid');
  assert.equal(game.stats.shadowJobs, 1);
  assert.ok(game.heat > 0);
});

test('MF3 drone sorties use saved supplies and missile racks fall back to guns', () => {
  let game = atYardWithCash(1500000);
  const fit = { ...SHIP_CLASSES.ternwing.design, hardpoints: 'missiles' };
  assert.ok(game.orderShip(fit, 'Ternwatch').ok);
  game.day = game.shipOrder.readyDay;
  assert.ok(game.takeDelivery(false).ok);
  game.ship.compartments.engines = 85;
  Combat.startCombat(game, 'raiders', { threat: 40 });
  const tactic = (id) => game.getCombatView().tactics.find((entry) => entry.id === id);
  assert.equal(tactic('close').weapon, 'Autocannons');
  assert.equal(tactic('standoff').weapon, 'Guided missiles');
  assert.ok(tactic('drone-screen').incoming < tactic('standoff').incoming);
  assert.ok(game.combatRound('drone-repair').ok);
  assert.ok(game.ship.compartments.engines >= 91);
  assert.equal(game.ship.ordnance.drones, 6);
  assert.ok(game.combatRound('standoff').ok);
  assert.equal(game.ship.ordnance.missiles, 3);
  game = roundTrip(game);
  assert.equal(game.ship.ordnance.missiles, 3);
  assert.equal(game.ship.ordnance.drones, 6);
  game.ship.ordnance.missiles = 0;
  assert.equal(tactic('standoff').weapon, 'Autocannons');
  game.pendingCombat = null;
  const before = game.company.cash;
  const cost = game.getFlightEquipment().cost;
  assert.ok(game.restockFlightEquipment('flagship').ok);
  assert.equal(game.company.cash, before - cost);
  assert.deepEqual(game.ship.ordnance, { decoys: 2, missiles: 4, drones: 7 });
  assert.equal(game.restockFlightEquipment('flagship').ok, false);
});

test('MF4 targeted plating and electronic warfare work only against the matching threat', () => {
  const game = inFight('bounty');
  const { ship } = game;
  ship.design = { ...SHIP_CLASSES.breakwater.design, mission: 'empty' };
  ship.compartments.reactor = 80;
  const distant = () => game.getCombatView().tactics.find((tactic) => tactic.id === 'standoff');
  const protectedDamage = distant().incomingDamage;
  ship.compartments.reactor = 35;
  assert.ok(distant().incomingDamage[1] > protectedDamage[1]);
  const railOdds = distant().incoming;
  ship.design.mission = 'jammer';
  ship.compartments.sensors = 90;
  ship.compartments.reactor = 80;
  assert.equal(distant().incoming, railOdds);
  game.pendingCombat.enemy = 'raiders';
  const jammed = distant().incoming;
  ship.compartments.sensors = 40;
  assert.ok(distant().incoming > jammed);
  ship.design.armor = 'spaced';
  const spaced = distant().incomingDamage;
  ship.design.armor = 'standard';
  assert.ok(distant().incomingDamage[1] > spaced[1]);
});

test('MF5 a mining contract can launch with a drone bay and spends exactly one sortie', () => {
  const game = atYardWithCash(1700000);
  const fit = { ...SHIP_CLASSES.warden.design, mission: 'drones' };
  assert.ok(game.orderShip(fit, 'Core Sample').ok);
  game.day = game.shipOrder.readyDay;
  assert.ok(game.takeDelivery(false).ok);
  game.ship.location = 'arclight-yard';
  game.ship.fuel = game.getFuelCapacity();
  const job = game.contractBoard.generateContract(game.day, game.currentSystem, game.reputation, null, { to: 'hollow-drift', kind: 'Mining' });
  assert.equal(job.type, 'Mining');
  job.requiredCrewMinimum = 2;
  game.contractBoard.contracts.push(job);
  assert.equal(game.getContractBlocker(job), null);
  assert.ok(game.acceptContract(job.id).ok);
  assert.equal(game.ship.ordnance.drones, 2);
  assert.equal(roundTrip(game).ship.ordnance.drones, 2);
});

test('FB1 raiders target cargo and a screening escort diverts real damage across saves', () => {
  const { game, freighterId, escortId, carrierId } = newFormationBattleGame();
  const initial = roundTrip(game);
  const uncovered = roundTrip(initial);
  assert.ok(initial.setBattleOrder(carrierId, 'hold').ok);
  assert.ok(uncovered.setBattleOrder(carrierId, 'hold').ok);
  assert.ok(uncovered.setBattleOrder(escortId, 'hold').ok);
  assert.equal(initial.setBattleOrder(escortId, 'screen', escortId).ok, false);
  assert.ok(initial.setBattleOrder(escortId, 'screen', freighterId).ok);
  const guarded = roundTrip(initial);
  const { battle } = guarded.getCombatView();
  assert.equal(battle.intended, guarded.getFleetShip(freighterId).ship.name);
  assert.equal(battle.guard, guarded.getFleetShip(escortId).ship.name);
  const freighter = guarded.getFleetShip(freighterId).ship;
  const escort = guarded.getFleetShip(escortId).ship;
  const before = { hull: freighter.integrity, escort: escort.integrity };
  for (const current of [guarded, uncovered]) {
    current.rng.int = (lo) => lo;
    current.rng.next = () => 0.5;
    assert.ok(current.combatRound('hold').ok);
  }
  assert.equal(freighter.integrity, before.hull);
  assert.ok(escort.integrity < before.escort);
  assert.ok(uncovered.getFleetShip(freighterId).ship.integrity < before.hull);
  assert.equal(uncovered.getFleetShip(escortId).ship.integrity, before.escort);
  assert.deepEqual(fleetInvariants(guarded), []);
});

test('FB2 an auxiliary carrier launches its crewed fighter and sends drones to another ship', () => {
  const { game, freighterId, carrierId } = newFormationBattleGame();
  const carrier = game.getFleetShip(carrierId).ship;
  assert.equal(carrier.hangar.templateId, 'compact-deck');
  const fighter = carrier.hangar.craft[0];
  assert.equal(game.launchCombatSortie(fighter.id, 'intercept', 'flagship').ok, false);
  assert.ok(game.launchCombatSortie(fighter.id, 'intercept', carrierId).ok);
  assert.equal(game.launchCombatSortie(fighter.id, 'screen', carrierId).ok, false);
  game.getFleetShip(freighterId).ship.compartments.engines = 70;
  assert.ok(game.setBattleOrder(carrierId, 'drone-repair', freighterId).ok);
  const restored = roundTrip(game);
  const loadedCarrier = restored.getFleetShip(carrierId).ship;
  assert.equal(restored.getCombatView().wing.find((flight) => flight.id === fighter.id).status, 'out');
  assert.equal(restored.getCombatView().wing[0].carrier, carrierId);
  restored.rng.int = (lo) => lo;
  restored.rng.next = () => 0.51;
  assert.ok(restored.combatRound('hold').ok);
  assert.equal(loadedCarrier.ordnance.drones, 6);
  assert.equal(loadedCarrier.hangar.craft[0].stored.fuel, SMALL_CRAFT.flint.fuelCapacity - DECK_RULES.launchFuel - SMALL_CRAFT.flint.combatFuel);
  assert.equal(restored.getFleetShip(freighterId).ship.compartments.engines, 76);
  assert.ok(restored.pendingCombat.enemyHull < 100);
  assert.ok(restored.recallCombatSortie(fighter.id, carrierId).ok);
  assert.equal(restored.getCombatView().battle.ships.find((row) => row.id === carrierId).order, 'hold');
  assert.ok(restored.combatRound('hold').ok);
  assert.equal(loadedCarrier.ordnance.drones, 6);
  assert.deepEqual(fleetInvariants(restored), []);
});

test('FB3 disabling the only freighter breaks the convoy even after a won battle and reload', () => {
  const { game, id, freighterId, escortId, carrierId } = newFormationBattleGame();
  for (const ship of [escortId, carrierId]) assert.ok(game.setBattleOrder(ship, 'hold').ok);
  const cargo = game.getFleetShip(freighterId).ship;
  cargo.applyDamage(cargo.integrity - 26);
  game.rng.int = (lo) => lo;
  game.rng.next = () => 0.5;
  assert.ok(game.combatRound('hold').ok);
  assert.ok(cargo.integrity <= 25);
  assert.match(game.pendingCombat.lines.join(' '), /disabled and drops out/);
  game.pendingCombat.enemyHull = 12;
  assert.ok(game.combatRound('hold').over);
  const restored = roundTrip(game);
  const formation = restored.fleetCommand.groups.find((group) => group.id === id);
  assert.equal(formation.run.job.combatLoss, 2);
  for (const { id: member } of formation.members) {
    const ship = member === 'flagship' ? restored.ship : restored.getFleetShip(member).ship;
    ship.location = formation.run.to;
    ship.travelPlan = null;
  }
  play(restored, 1);
  assert.equal(formation.receipts[0].result, 'FAILURE');
});

test('FB4 a custom flight tender from an older save opens a deck, with no craft created', () => {
  const { game, carrierId } = newFormationBattleGame({ staged: true });
  delete game.getFleetShip(carrierId).ship.hangar;
  const restored = roundTrip(game);
  assert.equal(restored.getFlightDeckView(carrierId).limit, 2);
  assert.deepEqual(restored.getFlightDeckView(carrierId).craft, []);
  assert.equal(restored.getHangarView(), null);
});

function staffCarrier(g, posts, carrier) {
  const action = (...args) => carrier ? g.fleetDeckAction(carrier, ...args) : g.fleetCommandAction(...args);
  for (const [index, role] of ['chief', 'technician'].entries()) assert.ok(action('deck-post', role, posts[index]).ok);
  return action;
}

test('CAP1 the capital hull has four racks, separate deck billets, a finite screen and a recall', () => {
  let { game, ship, posts } = newCarrierGame();
  assert.equal(ship.design.frame, 'carrier');
  assert.equal(game.getFlightDeckView().limit, 4);
  for (const kind of ['flint', 'gull', 'flint', 'gull']) assert.ok(game.fleetCommandAction('buy-craft', kind).ok);
  assert.equal(game.fleetCommandAction('buy-craft', 'flint').ok, false);
  finishCraftOrders(game);
  assert.equal(game.getFlightDeckView().capital.blocker.includes('deck chief'), true);
  const action = staffCarrier(game, posts);
  assert.equal(action('craft-seat', 'RC-1', 'pilot', posts[0]).ok, false);
  assert.ok(action('craft-seat', 'RC-1', 'pilot', posts[2]).ok);
  assert.match(action('wing-launch', 'RC-1', 'screen', 'vesta-ring').message, /reachable local target/);
  assert.ok(action('wing-launch', 'RC-1', 'screen', 'hollow-drift').ok);
  assert.equal(game.activeCrew().some(({ name }) => name === posts[2]), false);
  const index = game.company.crew.findIndex(({ name }) => name === posts[2]);
  assert.equal(game.dismissCrew(index).ok, false);
  assert.equal(action('fuel-craft', 'RC-1').ok, false);
  assert.equal(action('sell-craft', 'RC-1').ok, false);
  assert.match(game.travel('hollow-drift').message, /Recover the local wing/);
  assert.equal(game.getFlightDeckView().capital.craft['RC-1'].phase, 'outbound');
  game = roundTrip(game);
  play(game, 1);
  assert.equal(wingScreen(game, 'hollow-drift', 'arclight-yard').strength, 26);
  assert.equal(wingScreen(game, 'arclight-yard', 'new-canaan').strength, 0);
  const tug = game.fleet[1];
  const job = { protection: 'none', deterred: 0, attacks: 0 };
  game.rng.int = () => 58;
  fightTow(game, job, [tug], 'arclight-yard', 'hollow-drift', 60);
  assert.equal(job.deterred, 1);
  assert.equal(job.attacks, 0);
  assert.equal(game.getFlightDeckView().capital.craft['RC-1'].aided, 1);
  assert.ok(game.fleetCommandAction('wing-control', 'RC-1', 'recall').ok);
  delete game.rng.int;
  play(game, 1);
  const recovered = roundTrip(game).getFlightDeckView();
  assert.equal(recovered.capital.airborne, 0);
  assert.match(recovered.capital.reports[0].text, /Recovered with 16 fuel.*Crossings assisted: 1/);
});

test('CAP2 an auxiliary carrier can scout and recover real pods while the flagship is elsewhere', () => {
  let { game, entry, posts } = newCarrierGame({ auxiliary: true });
  const carrier = entry.id;
  const action = staffCarrier(game, posts, carrier);
  assert.ok(action('buy-craft', 'gull').ok);
  assert.ok(action('buy-craft', 'gull').ok);
  finishCraftOrders(game, entry.ship);
  for (const [index, id] of ['RC-1', 'RC-2'].entries()) {
    assert.ok(action('craft-seat', id, 'pilot', posts[2 + index * 2]).ok);
    assert.ok(action('craft-seat', id, 'specialist', posts[3 + index * 2]).ok);
  }
  const lost = game.fleet[0];
  game.rng.int = (_, max) => max;
  const incident = destroyTowShip(game, lost, 'arclight-yard', 'hollow-drift');
  delete game.rng.int;
  const saved = incident.people.slice(0, 2).map(({ name }) => name);
  game.ship.location = 'new-canaan';
  assert.ok(action('wing-launch', 'RC-1', 'scout', 'hollow-drift').ok);
  assert.ok(action('wing-launch', 'RC-2', 'rescue', String(incident.id)).ok);
  assert.match(game.fleetCommandAction('ship-dispatch', carrier, 'hollow-drift', 'hold').message, /Recover the local wing/);
  play(game, 1);
  assert.equal(game.getFlightDeckView(carrier).capital.craft['RC-2'].picked, 2);
  game = roundTrip(game);
  play(game, 1);
  assert.equal(game.getFlightDeckView(carrier).capital.airborne, 0);
  assert.match(game.getFlightDeckView(carrier).capital.reports[0].text, /Brought back 2 survivors/);
  for (const name of saved) assert.ok(game.formerCrewNames().includes(name));
  const [point] = Course.buildPoints(game, 'arclight-yard', 'hollow-drift', 2);
  assert.equal(point.readings[0].a, 0.82);
  game.day += 8;
  assert.equal(Course.buildPoints(game, 'arclight-yard', 'hollow-drift', 2)[0].readings.length, 0);
});

test('CAP3 extending a screen past its return fuel loses the craft and frees its rack', () => {
  let { game, posts } = newCarrierGame();
  const action = staffCarrier(game, posts);
  assert.ok(action('buy-craft', 'flint').ok);
  finishCraftOrders(game);
  assert.ok(action('craft-seat', 'RC-1', 'pilot', posts[2]).ok);
  assert.ok(action('wing-launch', 'RC-1', 'screen', 'hollow-drift').ok);
  play(game, 1);
  for (let i = 0; i < 3; i++) assert.ok(action('wing-control', 'RC-1', 'extend').ok);
  assert.ok(game.getFlightDeckView().capital.craft['RC-1'].surplus < 0);
  game = roundTrip(game);
  play(game, 5);
  const view = game.getFlightDeckView();
  assert.equal(view.craft.length, 0);
  assert.match(view.capital.reports[0].text, /Craft lost.*ran dry/);
  assert.equal(game.stats.wingLosses, 1);
  assert.ok(game.company.crew.find(({ name }) => name === posts[2]).injuredDays > 0);
});

test('FB5 a ship alone elsewhere cannot shoot or launch from its carrier deck into this fight', () => {
  const { game, carrierId, escortId } = newFormationBattleGame({ staged: true });
  game.getFleetShip(carrierId).ship.location = 'arclight-yard';
  Combat.startCombat(game, 'raiders', { threat: 55 });
  assert.ok(game.getCombatView().battle.ships.some(({ id }) => id === escortId));
  assert.equal(game.getCombatView().battle.ships.some(({ id }) => id === carrierId), false);
  assert.equal(game.setBattleOrder(carrierId, 'fire').ok, false);
  assert.equal(game.launchCombatSortie('RC-1', 'intercept', carrierId).ok, false);
});

test('RB1 an outmatched convoy calls for help and leaves an unanswered battle report while the flagship stays free', () => {
  const { game, id, freighterId } = newRemoteCombatGame();
  const fuel = game.ship.fuel;
  const hull = game.ship.integrity;
  play(game, 1);
  assert.equal(game.getFleetCombatAlerts()[0].called, true);
  assert.equal(game.pendingCombat, null);
  assert.equal(game.pendingFleetCall, null);
  assert.ok(game.canAdvance());
  const reloaded = roundTrip(game);
  const group = reloaded.fleetCommand.groups.find((item) => item.id === id);
  const days = reloaded.getFleetShip(freighterId).ship.travelPlan.daysRemaining;
  play(reloaded, 1);
  assert.equal(group.run.contact.fight.round, 2);
  assert.equal(reloaded.getFleetShip(freighterId).ship.travelPlan.daysRemaining, days);
  for (let day = 0; day < 5 && group.run?.contact; day++) play(reloaded, 1);
  assert.equal(group.battleReports.length, 1);
  assert.equal(group.battleReports[0].reply, 'unanswered');
  assert.ok(group.battleReports[0].log.length);
  assert.ok(group.battleReports[0].damage.some(({ lost }) => lost > 0));
  assert.equal(reloaded.ship.location, 'new-canaan');
  assert.equal(reloaded.ship.fuel, fuel);
  assert.equal(reloaded.ship.integrity, hull);
  assert.equal(reloaded.getFleetCombatAlerts().length, 0);
  assert.match(reloaded.company.eventLog.join(' '), /Relief did not arrive in time/);
  assert.equal(reloaded.fleetCommandAction('combat-relief', id, 'respond').ok, false);
  assert.deepEqual(roundTrip(reloaded).fleetCommand.groups[0].battleReports, group.battleReports);
  assert.deepEqual(fleetInvariants(reloaded), []);
});

test('RB2 plotting relief only helps once the flagship really arrives and spends fuel', () => {
  const { game, id } = newRemoteCombatGame();
  play(game, 1);
  assert.ok(game.fleetCommandAction('combat-relief', id, 'respond').ok);
  assert.equal(game.getFleetCombatAlerts()[0].helped, null);
  assert.equal(game.ship.travelPlan.to, 'arclight-yard');
  for (const point of game.ship.travelPlan.points ?? []) point.truth = 'quiet';
  const g = roundTrip(game);
  for (let day = 0; day < 8 && !g.fleetCommand.groups[0].battleReports.length; day++) play(g, 1);
  const report = g.fleetCommand.groups[0].battleReports[0];
  assert.equal(g.ship.location, 'arclight-yard');
  assert.equal(report.reply, 'arrived');
  assert.equal(g.stats.fleetCombatRelief, 1);
  assert.ok(report.damage.find(({ name }) => name === g.ship.name));
  assert.match(report.log.join(' '), /moves to screen|incoming fire/);
  assert.deepEqual(fleetInvariants(g), []);
});

test('RB3 a captain follows a changed retreat order and a specific escort screens the cargo when ordered', () => {
  const { game, id, escortId, carrierId } = newRemoteCombatGame({ weak: false, threat: 64 });
  assert.ok(game.fleetCommandAction('order', id, 'battle-policy', 'protect').ok);
  assert.ok(game.fleetCommandAction('order', id, 'ship-combat', 'screen', escortId).ok);
  assert.ok(game.fleetCommandAction('order', id, 'ship-combat', 'hold', carrierId).ok);
  play(game, 1);
  let g = roundTrip(game);
  assert.equal(g.fleetCommand.groups[0].members.find(({ id: member }) => member === escortId).battleOrder, 'screen');
  play(g, 1);
  const battle = g.fleetCommand.groups[0].run.contact.fight;
  assert.match(battle.lines.join(' '), /Charter 04 moves to screen Charter 01/);
  assert.ok(g.fleetCommandAction('order', id, 'battle-policy', 'avoid').ok);
  play(g, 1);
  const after = g.fleetCommand.groups[0];
  const log = after.run?.contact?.fight?.lines ?? after.battleReports[0]?.log;
  assert.match(log.join(' '), /break off|breaks contact/);
  assert.deepEqual(fleetInvariants(g), []);
});

test('RB4 a relief response left in transit reports that it arrived too late', () => {
  const { game, id } = newRemoteCombatGame({ policy: 'avoid' });
  play(game, 1);
  assert.ok(game.fleetCommandAction('combat-relief', id, 'respond').ok);
  game.ship.travelPlan.daysRemaining = 12;
  game.ship.travelPlan.totalDays = 12;
  game.ship.travelPlan.points = [];
  for (let day = 0; day < 6 && !game.fleetCommand.groups[0].battleReports.length; day++) play(game, 1);
  const group = game.fleetCommand.groups[0];
  assert.equal(group.battleReports[0].reply, 'late');
  assert.equal(game.stats.fleetCombatRelief ?? 0, 0);
  assert.ok(game.ship.travelPlan);
  assert.match(game.company.eventLog.join(' '), /Relief did not arrive in time/);
});

test('RB5 two formations fight concurrently and keep separate distress calls and reports after a reload', () => {
  const { game, id: first } = newRemoteCombatGame();
  const secondShips = game.fleet.slice(1, 3);
  assert.ok(game.fleetCommandAction('create', 'Second Freight').ok);
  const { id: second } = game.fleetCommand.groups[1];
  for (const entry of secondShips) assert.ok(game.fleetCommandAction('assign', entry.id, second).ok);
  assert.ok(game.fleetCommandAction('order', second, 'role', 'escort', secondShips[1].id).ok);
  assert.ok(game.fleetCommandAction('group-job', second, 'vesta-ring').ok);
  game.fleetCommand.groups[1].run.contact = { ...game.fleetCommand.groups[0].run.contact, rng: new RNG(77).getState() };
  for (const { ship } of secondShips) ship.compartments.weaponsBay = 15;
  play(game, 1);
  const g = roundTrip(game);
  assert.deepEqual(g.getFleetCombatAlerts().map(({ id }) => id), [first, second]);
  assert.ok(g.fleetCommandAction('combat-relief', first, 'delegate').ok);
  for (let day = 0; day < 6 && g.getFleetCombatAlerts().length; day++) play(g, 1);
  assert.equal(g.fleetCommand.groups[0].battleReports[0].reply, 'delegated');
  assert.equal(g.fleetCommand.groups[1].battleReports[0].reply, 'unanswered');
  assert.equal(g.fleetCommand.groups[1].battleReports[0].to, 'vesta-ring');
  assert.equal(g.stats.fleetCombatCompleted, 2);
  assert.deepEqual(fleetInvariants(g), []);
});

test('RA1 a nearby ship reaches combat relief while the flagship continues its own course', () => {
  const { game, id, helper } = newCombatReliefGame();
  play(game, 1);
  const quoted = game.getFleetCombatAlerts()[0].responders.find((unit) => unit.id === helper);
  assert.equal(quoted.kind, 'ship');
  assert.ok(game.setCourse('vesta-ring').ok);
  const trip = { ...game.ship.travelPlan };
  for (const point of trip.points) point.truth = 'quiet';
  assert.ok(game.fleetCommandAction('combat-relief', id, 'assist', helper).ok);
  assert.equal(game.ship.travelPlan.to, trip.to);
  assert.equal(game.ship.travelPlan.daysRemaining, trip.daysRemaining);
  assert.equal(game.getFleetCombatAlerts()[0].assistance.eta, quoted.eta);
  assert.equal(game.getFleetCombatAlerts()[0].assistance.days, quoted.days);
  assert.equal(game.fleetCommandAction('combat-relief', id, 'assist', helper).ok, false);
  const g = roundTrip(game);
  for (let day = 0; day < 6 && g.getFleetCombatAlerts().length; day++) play(g, 1);
  const report = g.fleetCommand.groups[0].battleReports[0];
  assert.equal(report.reply, 'arrived');
  assert.equal(report.assistance.arrived, quoted.eta);
  assert.equal(report.assistance.ships[0].id, helper);
  assert.equal(g.ship.location, 'vesta-ring');
  assert.equal(g.getFleetShip(helper).ship.location, 'arclight-yard');
  assert.equal(g.getFleetShip(helper).orders.dispatch.mode, 'hold');
  assert.deepEqual(fleetInvariants(g), []);
});

test('RA2 a responding fleet flies together and the report tracks all its ships on arrival', () => {
  const { game, id, helper, shipIds } = newCombatReliefGame({ type: 'fleet' });
  play(game, 1);
  const option = game.getFleetCombatAlerts()[0].responders.find(({ id }) => id === helper);
  assert.equal(option.kind, 'fleet');
  assert.ok(game.fleetCommandAction('combat-relief', id, 'assist', helper).ok);
  assert.ok(shipIds.every((shipId) => game.getFleetShip(shipId).ship.travelPlan.to === 'arclight-yard'));
  for (let day = 0; day < 6 && game.getFleetCombatAlerts().length; day++) play(game, 1);
  const report = game.fleetCommand.groups[0].battleReports[0];
  assert.equal(report.assistance.arrived, option.eta);
  assert.deepEqual(report.assistance.ships.map(({ id }) => id), shipIds);
  assert.equal(report.assistance.name, 'Escort Wing');
  assert.equal(game.ship.location, 'new-canaan');
  assert.deepEqual(roundTrip(game).fleetCommand.groups[0].battleReports, game.fleetCommand.groups[0].battleReports);
});

test('RA3 a late responder still reaches the rendezvous and updates the finished battle report', () => {
  const { game, id, helper } = newCombatReliefGame({ type: 'late' });
  play(game, 1);
  const call = game.getFleetCombatAlerts()[0];
  const option = call.responders.find(({ id }) => id === helper);
  assert.ok(option.eta > call.deadline);
  assert.ok(game.fleetCommandAction('combat-relief', id, 'assist', helper).ok);
  play(game, 1);
  const g = roundTrip(game);
  const report = g.fleetCommand.groups[0].battleReports[0];
  assert.equal(report.reply, 'late');
  assert.equal(report.assistance.arrived, null);
  for (let day = 0; day < 14 && !report.assistance.arrived; day++) play(g, 1);
  assert.ok(report.assistance.arrived > report.day);
  assert.deepEqual(report.assistance.ships, []);
  assert.match(g.company.eventLog.join(' '), /arrived for Tern Convoy after the fight had ended/);
  assert.deepEqual(fleetInvariants(g), []);
});

test('RA4 diverting a relief ship frees the call and updates the ETA when a route is delayed', () => {
  const { game, id, helper, shipIds } = newCombatReliefGame();
  play(game, 1);
  assert.ok(game.fleetCommandAction('combat-relief', id, 'assist', helper).ok);
  const before = game.getFleetCombatAlerts()[0].assistance.days;
  const ship = game.getFleetShip(helper).ship;
  ship.travelPlan.daysRemaining += 1;
  ship.travelPlan.totalDays += 1;
  assert.equal(game.getFleetCombatAlerts()[0].assistance.days, before + 1);
  assert.ok(game.fleetCommandAction('ship-dispatch', helper, 'vesta-ring', 'hold').ok);
  play(game, 1);
  const call = game.getFleetCombatAlerts()[0];
  assert.ok(call.assistance.redirected);
  const replacement = shipIds[1];
  assert.ok(game.fleetCommandAction('combat-relief', id, 'assist', replacement).ok);
  assert.equal(game.getFleetCombatAlerts()[0].assistance.id, replacement);
  assert.deepEqual(fleetInvariants(game), []);
});

test('PA1 a sector patrol asks for clearance, survives a reload and records the approved arrival', () => {
  const { game, id, helper } = newCombatReliefGame({ type: 'fleet' });
  const original = game.fleetCommand.groups[1];
  assert.equal(original.patrolResponse, 'ask');
  assert.ok(game.fleetCommandAction('group-dispatch', helper, 'new-canaan', 'patrol').ok);
  play(game, 1);
  const request = game.getFleetCombatAlerts()[0].patrolRequest;
  assert.equal(request?.id, helper);
  assert.equal(original.run, null);
  assert.equal(game.getFleetCombatAlerts()[0].assistance, null);
  const g = roundTrip(game);
  assert.deepEqual(g.getFleetCombatAlerts()[0].patrolRequest, request);
  assert.equal(g.fleetCommandAction('combat-relief', id, 'patrol-approve', 'FG-9').ok, false);
  assert.ok(g.fleetCommandAction('combat-relief', id, 'patrol-approve', helper).ok);
  assert.equal(g.getFleetCombatAlerts()[0].patrolRequest, null);
  assert.equal(g.getFleetCombatAlerts()[0].assistance.eta, request.eta);
  const resumed = roundTrip(g);
  for (let day = 0; day < 8 && resumed.fleetCommand.groups[1].order.mode !== 'patrol'; day++) play(resumed, 1);
  const report = resumed.fleetCommand.groups[0].battleReports[0];
  assert.equal(report.assistance.authorization, 'approval');
  assert.equal(report.assistance.arrived, request.eta);
  assert.equal(report.assistance.ships.length, 2);
  assert.equal(resumed.fleetCommand.groups[1].order.mode, 'patrol');
  assert.equal(resumed.fleetCommand.groups[1].patrol.base, 'new-canaan');
  assert.deepEqual(fleetInvariants(resumed), []);
});

test('PA2 a captain diverts under standing orders while the flagship stays on its own voyage', () => {
  const { game, helper } = newCombatReliefGame({ type: 'fleet' });
  assert.ok(game.fleetCommandAction('group-dispatch', helper, 'new-canaan', 'patrol').ok);
  assert.ok(game.fleetCommandAction('order', helper, 'patrol-response', 'auto').ok);
  const g = roundTrip(game);
  assert.equal(g.fleetCommand.groups[1].patrolResponse, 'auto');
  assert.ok(g.setCourse('vesta-ring').ok);
  for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
  play(g, 1);
  const contact = g.getFleetCombatAlerts()[0];
  assert.equal(contact.patrolRequest, null);
  assert.equal(contact.assistance.id, helper);
  assert.equal(contact.assistance.authorization, 'auto');
  assert.equal(g.ship.travelPlan.to, 'vesta-ring');
  play(g, 6);
  const report = g.fleetCommand.groups[0].battleReports[0];
  assert.equal(report.assistance.arrived, contact.assistance.eta);
  assert.equal(report.assistance.authorization, 'auto');
  assert.equal(g.ship.location, 'vesta-ring');
  for (let i = 0; i < 8 && g.fleetCommand.groups[1].order.mode === 'hold'; i++) play(g, 1);
  assert.equal(g.fleetCommand.groups[1].order.mode, 'patrol');
  assert.deepEqual(fleetInvariants(g), []);
});

test('PA3 declining or ignoring a patrol request lets the fight and the patrol continue', () => {
  for (const decline of [true, false]) {
    const { game: g, id, helper } = newCombatReliefGame({ type: 'fleet' });
    assert.ok(g.fleetCommandAction('group-dispatch', helper, 'new-canaan', 'patrol').ok);
    play(g, 1);
    const start = g.day;
    assert.equal(g.getFleetCombatAlerts()[0].patrolRequest.id, helper);
    if (decline) assert.ok(g.fleetCommandAction('combat-relief', id, 'patrol-decline', helper).ok);
    play(g, 5);
    assert.equal(g.day, start + 5);
    const patrol = g.fleetCommand.groups[1];
    for (let day = 0; day < 20 && patrol.patrol.stops < 2; day++) play(g, 1);
    assert.equal(g.fleetCommand.groups[0].battleReports[0].assistance, undefined);
    assert.equal(g.fleetCommandAction('combat-relief', id, 'patrol-approve', helper).ok, false);
    const passages = Object.keys(patrol.patrol.visits);
    assert.ok(patrol.patrol.stops >= 2, 'completed real trips after the request cleared');
    assert.ok(passages.length >= 3 && passages.every((id) => systemById[id].region === 'reach'));
    assert.ok(patrol.costs > 0);
    assert.equal(patrol.income, 0);
    assert.ok(g.fleetCommandAction('order', helper, 'hold').ok);
    play(g, 8);
    assert.equal(patrol.order, null);
    assert.equal(patrol.patrol, null);
    assert.equal(patrol.run, null);
    assert.deepEqual(fleetInvariants(g), []);
  }
});

test('PA4 auto response stays in sector and only patrols already on station can volunteer', () => {
  for (const base of ['lantern-gate', 'vesta-ring']) {
    const { game: g, helper, shipIds } = newCombatReliefGame({ type: 'fleet' });
    if (base === 'lantern-gate') {
      assert.notEqual(systemById[base].region, 'reach');
      for (const id of shipIds) g.getFleetShip(id).ship.location = base;
    }
    assert.ok(g.fleetCommandAction('group-dispatch', helper, base, 'patrol').ok);
    assert.ok(g.fleetCommandAction('order', helper, 'patrol-response', 'auto').ok);
    play(g, 1);
    const call = g.getFleetCombatAlerts()[0];
    assert.equal(call.patrolRequest, null);
    assert.equal(call.assistance, null);
    assert.equal(g.fleetCommand.groups[1].order.mode, 'patrol');
  }
});

test('PD1 a company ship is rescued only after the approved patrol actually arrives', () => {
  const { game, helper } = newPublicDistressGame();
  play(game, 1);
  const call = game.getPublicDistressView()[0];
  assert.equal(call.owner, 'Blue Escrow Exchange');
  assert.equal(call.request.id, helper);
  assert.equal(call.assistance, null);
  assert.equal(game.getPatrolSafety('reach'), null);

  const g = roundTrip(game);
  assert.deepEqual(g.getPublicDistressView()[0].request, call.request);
  const portStanding = g.standingAt(call.port);
  const blacklineStanding = g.standingAt('blackline-expanse');
  const lanternStanding = g.standingAt('lantern-gate');
  assert.ok(g.fleetCommandAction('public-distress', call.id, 'approve', helper).ok);
  assert.equal(g.getPublicDistressView()[0].assistance.eta, call.request.eta);
  play(g, call.request.days - 1);
  assert.equal(g.getPatrolSafety('reach'), null);
  const underway = roundTrip(g);
  play(underway, 1);

  const report = underway.getPublicDistressView().find(({ id }) => id === call.id);
  assert.equal(report.outcome, 'rescued');
  assert.equal(report.assistance.arrived, call.request.eta);
  assert.equal(report.assistance.authorization, 'approval');
  assert.equal(report.gain.security, 2.5);
  assert.ok(underway.standingAt(call.port) > portStanding);
  assert.ok(underway.standingAt('blackline-expanse') > blacklineStanding);
  assert.equal(underway.standingAt('lantern-gate'), lanternStanding);
  assert.equal(underway.getPatrolSafety('shoals'), null);
  play(underway, 1);
  assert.equal(underway.fleetCommand.groups[1].order.mode, 'patrol');
  assert.equal(roundTrip(underway).getPatrolSafety('reach').rescues, 1);
  assert.deepEqual(fleetInvariants(underway), []);
});

test('PD2 automatic patrols save company and civilian ships and build up sector security', () => {
  const { game: g } = newPublicDistressGame({ policy: 'auto' });
  for (let i = 0; i < 24 && (g.getPatrolSafety('reach')?.rescues ?? 0) < 2; i++) play(g, 1);
  const rescues = g.getPublicDistressView().filter(({ outcome }) => outcome === 'rescued');
  assert.ok(rescues.some(({ company }) => company));
  assert.ok(rescues.some(({ company }) => company === null));
  assert.ok(rescues.every(({ assistance, deadline }) => assistance.authorization === 'auto' && assistance.arrived <= deadline));
  const before = g.getPatrolSafety('reach').security;
  assert.ok(before > 2.5, 'rescues build on previous coverage');
  const control = roundTrip(g);
  delete control.reach.patrolSafety.reach;
  assert.ok(g.securityOf('blackline-expanse') > control.securityOf('blackline-expanse'));
  assert.equal(g.securityOf('lantern-gate'), control.securityOf('lantern-gate'));
  assert.ok(g.fleetCommandAction('order', g.fleetCommand.groups[1].id, 'hold').ok);
  play(g, 5);
  assert.ok(g.getPatrolSafety('reach').security < before, 'security declines without continued rescues');
  assert.deepEqual(fleetInvariants(g), []);
});

test('PD3 declined, missed and under-equipped patrol responses give no credit', () => {
  for (const policy of ['ask', 'auto']) {
    const { game: g, helper, shipIds } = newPublicDistressGame({ policy });
    play(g, 1);
    const call = g.publicDistress.calls[0];
    if (policy === 'ask') {
      assert.ok(g.fleetCommandAction('public-distress', call.id, 'decline', helper).ok);
      assert.equal(g.fleetCommandAction('public-distress', call.id, 'approve', helper).ok, false);
    } else {
      assert.equal(call.kind, 'drive');
      assert.ok(call.assistance?.eta > g.day);
      for (const id of shipIds) {
        const ship = g.getFleetShip(id).ship;
        ship.travelPlan.daysRemaining += 8;
        ship.travelPlan.totalDays += 8;
      }
    }
    play(g, call.deadline - g.day);
    assert.equal(g.getPublicDistressView().find(({ id }) => id === call.id).outcome, 'missed');
    assert.equal(g.getPatrolSafety('reach'), null);
  }

  const { game: g, shipIds } = newPublicDistressGame({ policy: 'auto' });
  const port = 'new-canaan';
  for (const id of shipIds) g.getFleetShip(id).ship.compartments.weaponsBay = 10;
  g.publicDistress.nextBySector.reach = g.day + 12;
  g.publicDistress.calls.push({ id: 'PD-1', ship: 'MV Grey Mallow', port, company: null,
    opened: g.day, deadline: g.day + 5, kind: 'raiders', assistance: null, outcome: null, closed: null });
  g.publicDistress.nextId = 2;
  play(g, 1);
  assert.equal(g.getPublicDistressView()[0].assistance, null);
  assert.deepEqual(fleetInvariants(g), []);
});

test('CD1 only relevant work earns duty and rank, and first-officer service qualifies for command', () => {
  const g = newTestGame();
  const person = hand(g, { command: 74 });
  assert.ok(g.setPost(g.company.crew.indexOf(person), 'executive').ok);
  person.postDays = { executive: 22 };
  assert.equal(Officers.rankOf(person).id, 'acting', 'time docked alone does not certify duty');
  const contract = { type: 'Freight', risk: 40 };
  const grant = (...args) => g.grantXp(...args);
  g.ship.travelPlan = { from: 'new-canaan', to: 'kejik-gate' };
  for (let i = 0; i < 12; i++) CrewCareer.keepCommandWatch(g, g.company.crew, g.ship);
  g.ship.travelPlan = null;
  for (let i = 0; i < 4; i++) CrewCareer.jobExperience(g, g.company.crew, g.ship, contract, 'SUCCESS', person, grant);
  assert.equal(Officers.rankOf(person).id, 'seasoned');
  assert.equal(CrewCareer.commandReadiness(person).ready, false);
  CrewCareer.jobExperience(g, g.company.crew, g.ship, contract, 'PARTIAL', person, grant);
  assert.equal(CrewCareer.commandReadiness(person).ready, true);
  assert.match(person.career.xp[0].source, /Freight/);
  const back = roundTrip(g);
  const restored = back.company.crew.find(({ name }) => name === person.name);
  assert.equal(CrewCareer.commandReadiness(restored).ready, true);
  assert.ok(back.assignCaptain(back.company.crew.indexOf(restored)).ok);
  assert.equal(restored.post, null);
  assert.match(describeModifierSources(back).find(({ source }) => source.includes('Qualified captain')).source, /Hand/);
  assert.deepEqual(peopleInvariants(back), []);
});

test('CD2 dockside training charges once, resumes from a save, and can be left without locking the ship', () => {
  const g = newTestGame();
  const c = hand(g, { command: 62 });
  const index = g.company.crew.indexOf(c);
  const { days, fee } = TRAINING_PORTS['new-canaan'];
  const before = g.company.cash;
  assert.ok(g.crewTraining('flagship', index, 'enroll').ok);
  assert.equal(g.company.cash, before - fee);
  assert.equal(g.crewTraining('flagship', index, 'enroll').ok, false);
  quietDays(g, 1);
  const back = roundTrip(g);
  assert.equal(back.company.crew[index].career.course.attended, 1);
  quietDays(back, days - 1);
  const trained = back.company.crew[index];
  assert.equal(trained.career.course, null);
  assert.equal(trained.career.courses, 1);
  assert.match(trained.career.xp[0].source, /Completed Canaan/);
  assert.equal(back.crewTraining('flagship', index, 'enroll').ok, false);
  const fresh = newTestGame();
  const student = hand(fresh, { command: 52 });
  assert.ok(fresh.crewTraining('flagship', fresh.company.crew.indexOf(student), 'enroll').ok);
  assert.ok(fresh.setCourse('arclight-yard').ok);
  play(fresh, 1);
  assert.equal(student.career.course, null);
  assert.equal(student.career.courses, 0);
});

test('CD3 a mentor can be assigned to a specific trainee and the assignment follows crew renaming', () => {
  const g = newTestGame();
  const teacher = hand(g, { engineering: 82 });
  teacher.postDays = { engineer: 20 };
  teacher.dutyCredits.engineer = 10;
  const learner = hand(g, { engineering: 30 });
  const chosen = hand(g, { engineering: 40 });
  const teacherId = g.company.crew.indexOf(teacher);
  const learnerId = g.company.crew.indexOf(chosen);
  assert.ok(g.setPost(teacherId, 'engineer').ok);
  assert.ok(g.setCrewMentor('flagship', teacherId, learnerId).ok);
  assert.ok(g.renameCrew('flagship', learnerId, 'Ash Ward').ok);
  quietDays(g, 1);
  assert.equal(teacher.apprentice, 'Ash Ward');
  assert.match(chosen.career.xp[0].source, /Mentored by/);
  assert.notEqual(teacher.apprentice, learner.name);
});

test('CD4 existing commissioned officers retain rank and progress from the smaller map', () => {
  const g = newTestGame();
  const c = hand(g, { tactical: 76 });
  assert.ok(g.setPost(g.company.crew.indexOf(c), 'security').ok);
  c.postDays = { security: 140 };
  c.level = 7;
  c.experience = 420;
  const save = g.toSave();
  save.gameVersion = 'v3.6.30';
  delete save.company.crew.at(-1).dutyCredits;
  delete save.company.crew.at(-1).career;
  for (const { stations } of OUTER_REGIONS) {
    for (const port of stations) {
      delete save.reach.stations[port.id];
      delete save.market.stations[port.id];
    }
  }
  const back = GameSession.fromSave(save);
  assert.equal(Officers.rankOf(back.company.crew.at(-1)).id, 'veteran');
  assert.equal(back.company.crew.at(-1).level, 7);
  assert.equal(back.company.crew.at(-1).experience, xpToNextLevel(7) / 2);
  assert.ok(back.market.stations['blue-terminus-bridge'].parts);
  assert.deepEqual(fleetInvariants(back), []);
});

test('OC1 every outer station has a walkable public deck and a permanent local applicant', () => {
  const stations = OUTER_REGIONS.flatMap(({ stations }) => stations.map(({ id }) => id)).sort();
  assert.deepEqual(Object.keys(OUTER_DECKS).sort(), stations);
  assert.deepEqual(OUTER_CREW.map(({ station }) => station).sort(), stations);
  assert.equal(new Set(OUTER_CREW.map(({ name }) => name)).size, stations.length);
  for (const person of OUTER_CREW) {
    const { stops } = OUTER_DECKS[person.station];
    assert.ok(stops.some(({ named }) => named?.includes(person.id)), person.station);
    assert.ok(stops.some(({ id }) => id === 'dock') && stops.some(({ id }) => id === 'contracts'), person.station);
  }
});

test('OC2 a named frontier medic keeps their identity, terms and personal watch story after hiring', () => {
  const g = newTestGame();
  g.ship.location = 'winter-span-blanket';
  g.generateRecruitmentPool();
  const index = g.company.availableCrew.findIndex(({ name }) => name === 'Noemi Werth');
  assert.ok(index >= 0);
  assert.ok(g.hireCrew(index).ok);
  const person = g.company.crew.at(-1);
  assert.equal(person.pronouns, 'she');
  assert.match(Characters.jobBlocker([person], 'Escort'), /civilian berth/);
  assert.equal(g.renameCrew('flagship', g.company.crew.length - 1, 'Somebody Else').ok, false);
  g.day += 6;
  assert.equal(Characters.dueBeat(g, 'docked'), null);
  person.crewJobs = [{ id: 'J-medic', day: g.day, from: 'winter-span-blanket', to: 'winter-span-wax',
    ship: g.ship.name, type: 'Emergency Delivery', result: 'SUCCESS', moments: [] }];
  const id = Characters.dueBeat(g, 'docked');
  assert.equal(id, 'outer-winter-span-blanket-watch');
  startEvent(g, id);
  assert.match(g.pendingEvent.text, /Noemi/);
  const loyalty = person.loyalty;
  assert.ok(g.chooseEventOption(0).ok);
  assert.ok(person.loyalty > loyalty);
  assert.match(person.career.xp[0].source, /debrief/);
  assert.equal(roundTrip(g).characters[person.characterId].stage, 1);
});

test('OC3 clinic treatment and a Medic’s fractional recovery are tangible and persist', () => {
  const g = newTestGame();
  const patient = g.company.crew[1];
  patient.injuredDays = 7;
  assert.ok(g.crewCare('flagship', 1).ok === false, 'New Canaan has no public aid counter');
  g.ship.location = 'winter-span-blanket';
  const before = g.company.cash;
  assert.ok(g.crewCare('flagship', 1).ok);
  assert.equal(g.company.cash, before - 615);
  assert.equal(patient.injuredDays, 4);
  assert.equal(g.crewCare('flagship', 1).ok, false);
  assert.equal(roundTrip(g).crewCare('flagship', 1).ok, false);
  patient.recoverDay(1.2);
  assert.equal(patient.recoveryProgress, 0.2);
  const back = roundTrip(g);
  assert.equal(back.company.crew[1].recoveryProgress, 0.2);
  for (let i = 0; i < 3; i++) back.company.crew[1].recoverDay(1.2);
  assert.equal(back.company.crew[1].injuredDays, 0);
});

test('OC4 a saved deputy takes a vacant fleet command ahead of a more experienced candidate', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  const entry = g.fleet[0];
  assert.ok(entry.crew.length >= 2);
  const deputy = entry.crew.at(-1);
  const last = entry.crew.indexOf(deputy);
  assert.notEqual(deputy, entry.ship.captain);
  assert.ok(g.fleetCommandAction('successor', entry.id, String(last)).ok);
  assert.ok(g.renameCrew(entry.id, last, 'Tavi Watch').ok);
  const restored = roundTrip(g);
  const e = restored.getFleetShip(entry.id);
  assert.equal(e.successor, 'Tavi Watch');
  restored.ship.maxCrew = restored.company.crew.length + 1;
  assert.ok(restored.transferToFlagship(e.id, e.crew.indexOf(e.ship.captain)).ok);
  assert.equal(e.ship.captain.name, 'Tavi Watch');
  assert.equal(e.successor, null);
  assert.deepEqual(fleetInvariants(restored), []);
});

test('OC5 a newly completed fleet command can be reviewed once for trust and practice', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  const entry = g.fleet[0];
  const captain = entry.ship.captain;
  const trust = captainRecord(captain).trust;
  assert.equal(g.fleetCommandAction('captain-review', entry.id, 'coached').ok, false);
  const view = g.fleetView(entry);
  CrewCareer.jobExperience(g, entry.crew, entry.ship, { type: 'Freight', risk: 31 }, 'SUCCESS', captain,
    (...args) => view.grantXp(...args), { shipId: entry.id });
  const back = roundTrip(g);
  assert.ok(back.fleetCommandAction('captain-review', entry.id, 'coached').ok);
  const reviewed = back.getFleetShip(entry.id).ship.captain;
  assert.equal(reviewed.captainRecord.trust, trust + 2);
  assert.match(reviewed.career.xp[0].source, /Command review/);
  assert.equal(back.fleetCommandAction('captain-review', entry.id, 'backed').ok, false);
  assert.equal(roundTrip(back).fleetCommandAction('captain-review', entry.id, 'coached').ok, false);
});

test('FW1 all 456 frontier commissions use playable local lanes, real contract types and distinct briefs', () => {
  const stations = OUTER_REGIONS.flatMap(({ stations }) => stations.map(({ id }) => id)).sort();
  assert.deepEqual(Object.keys(OUTER_WORK).sort(), stations);
  let count = 0;
  for (const [port, briefs] of Object.entries(OUTER_WORK)) {
    assert.equal(briefs.length, 6, port);
    assert.equal(new Set(briefs.map(({ cargo }) => cargo)).size, 6, port);
    for (const item of briefs) {
      assert.ok(systemById[port].connectedSystems.includes(item.to), item.id);
      assert.ok(CONTRACT_TYPES[item.kind], item.id);
      count++;
    }
  }
  assert.equal(count, 456);
});

test('FW2 the local commission uses one board slot and rotates on the world calendar', () => {
  const g = newTestGame();
  const origin = 'loam-crown-lock';
  g.ship.location = origin;
  const refresh = (session) => session.contractBoard.refreshContracts(session.day, origin,
    { reputation: session.reputation, world: Reach.contractWorld(session) });
  refresh(g);
  assert.equal(g.contractBoard.contracts.filter(({ briefId }) => briefId).length, 1);
  const brief = g.contractBoard.contracts.find(({ briefId }) => briefId);
  assert.equal(brief.cargo, OUTER_WORK[origin][0].cargo);
  assert.ok(g.contractBoard.acceptContract(brief.id));
  const back = roundTrip(g);
  back.contractBoard.contracts = [];
  refresh(back);
  assert.ok(!back.contractBoard.contracts.some(({ briefId }) => briefId), 'same rotation cannot be reissued');
  back.day += BRIEF_CYCLE_DAYS;
  back.contractBoard.contracts = [];
  refresh(back);
  assert.equal(back.contractBoard.contracts.filter(({ briefId }) => briefId).length, 1);
  assert.equal(back.contractBoard.contracts.find(({ briefId }) => briefId).cargo, OUTER_WORK[origin][1].cargo);
});

test('FW3 a chosen job lead changes the quoted actor and retains the assignment when renamed or reloaded', () => {
  const g = newTestGame();
  const handToLead = hand(g, { command: 42 });
  const origin = g.ship.location;
  const contract = g.contractBoard.generateContract(g.day, g.currentSystem, g.reputation, Reach.contractWorld(g), { to: 'arclight-yard', kind: 'Freight' });
  g.contractBoard.contracts = [contract];
  assert.equal(contract.origin, origin);
  assert.equal(g.getContractQuote({ ...contract, jobLead: handToLead.name }).actor, handToLead.name);
  assert.ok(g.getSuccessChance({ ...contract, jobLead: handToLead.name }) < g.getSuccessChance(contract));
  assert.equal(g.acceptContract(contract.id, null, false, 'A stranger').ok, false);
  assert.ok(g.acceptContract(contract.id, null, false, handToLead.name).ok);
  assert.ok(g.renameCrew('flagship', g.company.crew.indexOf(handToLead), 'Kaya Watch|Two').ok);
  for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
  const back = roundTrip(g);
  assert.equal(back.ship.activeContract.jobLead, 'Kaya Watch|Two');
  const chosen = back.company.crew.find(({ name }) => name === 'Kaya Watch|Two');
  assert.equal(back.getContractSkill(back.ship.activeContract).actor, chosen);
  chosen.injuredDays = 5;
  assert.equal(back.getContractSkill(back.ship.activeContract).actor, back.ship.captain, 'a stopped watch hands off to the captain');
  chosen.injuredDays = 0;
  const roll = back.rng.int.bind(back.rng);
  back.rng.int = (min, max) => min === 1 && max === 100 ? 1 : roll(min, max);
  play(back, back.ship.travelPlan.daysRemaining);
  assert.equal(chosen.career.commandJobs, 1);
  assert.ok(chosen.career.watches >= 1);
  assert.equal(chosen.crewJobs[0].responsibility, 'lead');
  assert.deepEqual(fleetInvariants(back), []);
});

test('FW4 a commission stays open when you leave and later goes to a named carrier with a real ETA', () => {
  const g = newTestGame();
  const origin = 'loam-crown-lock';
  g.ship.location = origin;
  const refresh = (session) => session.contractBoard.refreshContracts(session.day, session.ship.location,
    { reputation: session.reputation, world: Reach.contractWorld(session) });
  refresh(g);
  const offer = g.contractBoard.frontierWork.offers[origin];
  assert.ok(offer);
  g.ship.location = 'loam-crown-barley';
  refresh(g);
  const back = roundTrip(g);
  back.ship.location = origin;
  refresh(back);
  assert.ok(back.contractBoard.contracts.some(({ id }) => id === offer.id));
  back.ship.location = 'new-canaan';
  back.day = offer.expiryDay + 1;
  const cash = back.company.cash;
  advanceFrontierWork(back);
  assert.equal(back.contractBoard.frontierWork.offers[origin], undefined);
  const live = back.getFrontierWorkReports('loam-crown').find(({ briefId }) => briefId === offer.briefId);
  assert.ok(live.company && live.due > back.day);
  assert.equal(live.result, undefined);
  back.day = live.due;
  advanceFrontierWork(back);
  const complete = roundTrip(back).getFrontierWorkReports('loam-crown').find(({ briefId }) => briefId === offer.briefId);
  assert.equal(complete.carrier, live.carrier);
  assert.equal(complete.result, 'delivered');
  assert.equal(back.company.cash, cash);
});

test('SC1 manual survey fixes lead to a real crossing for the player and company fleets', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  const corridor = SURVEY_CORRIDORS.find(({ id }) => id === 'cold-thread');
  const id = g.fleet[0].id;
  g.ship.location = 'mirror-basin-veil';
  g.ship.compartments.sensors = 90;
  g.fleet[0].ship.location = corridor.from;
  assert.ok(g.gateLicence);
  assert.equal(g.laneOpen(corridor.from, corridor.to), false);
  assert.equal(g.fileSurveyChart(corridor.id).ok, false);

  const leg = (port, site = null) => {
    assert.ok(g.travel(port).ok);
    for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
    if (site) {
      assert.ok(g.getSurveyOptions().some((entry) => entry.id === site));
      const fuel = g.ship.fuel;
      assert.ok(g.sweepSurvey(site).ok);
      assert.equal(g.ship.fuel, fuel - 2);
      assert.equal(g.sweepSurvey(site).ok, false);
    }
    play(g, g.ship.travelPlan.daysRemaining);
    assert.equal(g.ship.location, port);
  };
  leg(corridor.from, 'mirror-basin-cold-return');
  g = roundTrip(g);
  assert.equal(g.surveyCharts.records[corridor.id].fixes.length, 1);
  leg('mirror-basin-speculum', 'mirror-basin-shadow-register');
  leg(corridor.from);
  const funds = g.company.cash;
  assert.ok(g.fileSurveyChart(corridor.id).ok);
  assert.equal(g.company.cash, funds - 650);
  assert.equal(g.fileSurveyChart(corridor.id).ok, false);
  g = roundTrip(g);
  assert.ok(isSurveyCharted(g, corridor.id));
  assert.ok(g.laneOpen(corridor.from, corridor.to));
  assert.ok(g.fleetCommandAction('ship-dispatch', id, corridor.to, 'hold').ok);
  play(g, 1);
  assert.equal(g.getFleetShip(id).ship.travelPlan?.to, corridor.to);
  assert.equal(g.plotCourse(corridor.to).stops[0], corridor.to);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SC2 a completed survey contract gives credit along the actual flown lane', () => {
  const g = newTestGame();
  g.ship.location = 'signal-reach-phase';
  g.ship.compartments.sensors = 90;
  const contract = g.contractBoard.generateContract(g.day, g.currentSystem, g.reputation, Reach.contractWorld(g),
    { to: 'signal-reach-cable', kind: 'Survey' });
  g.contractBoard.contracts = [contract];
  assert.ok(g.acceptContract(contract.id).ok);
  g.ship.travelPlan.points.forEach((point) => { point.truth = 'quiet'; });
  const integer = g.rng.int.bind(g.rng);
  g.rng.int = (min, max) => min === 1 && max === 100 ? 1 : integer(min, max);
  play(g, g.ship.travelPlan.daysRemaining);
  const record = g.surveyCharts.records['keepers-loop'];
  assert.ok(record?.fixes.some(({ site }) => site === 'signal-reach-dead-receiver'));
  assert.equal(record.filed, null);
  const participant = g.company.crew.find(({ name }) => name === record.fixes[0].observer);
  assert.ok(participant?.career.xp.some(({ source }) => source.includes('Survey fix')));
  assert.deepEqual(roundTrip(g).surveyCharts, g.surveyCharts);
});

test('SC3 every undiscovered corridor needs readings and maintained gates still need a licence', () => {
  const g = newTestGame();
  for (const { id, from, to, sites } of SURVEY_CORRIDORS) {
    assert.equal(new Set(sites).size, 3);
    assert.ok(sites.every((site) => PLACES[site]));
    assert.ok(systemById[from].connectedSystems.includes(to));
    assert.ok(!Regions.gateOnChart(g, Regions.gateBetween(from, to)));
    assert.match(Regions.gateBlocker(g, from, to), /survey chart/);
    g.surveyCharts.records[id] = { filed: g.day };
    if (Regions.gateBetween(from, to).wild) assert.equal(Regions.gateBlocker(g, from, to), null);
    else assert.match(Regions.gateBlocker(g, from, to), /transit licence/);
  }
});

test('SC4 a remote survey formation returns evidence without moving the flagship', () => {
  const g = newFleetCommandGame({ shipCount: 3 });
  const start = g.ship.location;
  assert.ok(g.fleetCommandAction('create', 'Array Survey').ok);
  const { id } = g.fleetCommand.groups[0];
  for (const entry of g.fleet) {
    entry.ship.location = 'signal-reach-phase';
    entry.ship.compartments.sensors = 90;
    assert.ok(g.fleetCommandAction('assign', entry.id, id).ok);
    assert.ok(g.fleetCommandAction('order', id, 'role', 'survey', entry.id).ok);
  }
  assert.ok(g.fleetCommandAction('order', id, 'duty', 'survey').ok);
  const result = g.fleetCommandAction('group-job', id, 'signal-reach-cable');
  assert.ok(result.ok, result.message);
  delete g.fleetCommand.groups[0].run.contact;
  const roll = g.rng.int.bind(g.rng);
  g.rng.int = (min, max) => min === 1 && max === 100 ? 1 : roll(min, max);
  for (let i = 0; i < 8 && g.fleetCommand.groups[0].run; i++) play(g, 1);
  assert.equal(g.ship.location, start);
  const record = g.surveyCharts.records['keepers-loop'];
  assert.ok(record.fixes.some(({ ship }) => g.fleet.some((entry) => entry.ship.name === ship)));
  assert.notEqual(record.fixes[0].ship, g.ship.name);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SC5 a scout surveys the Bellows Spur and files it while the flagship keeps its own location', () => {
  let g = newSurveyExpeditionGame();
  const id = 'bellows-spur';
  const shipId = g.fleet[0].id;
  const flagshipPort = g.ship.location;
  assert.ok(g.fleetCommandAction('survey-expedition', 'start', id, 'cinder-belt', shipId).ok);
  assert.match(g.fleetCommandAction('ship-dispatch', shipId, 'tern-kilns', 'hold').message, /Recall/);
  for (let i = 0; i < 6 && !g.surveyCharts.expeditions[id].leg; i++) play(g, 1);
  assert.ok(g.surveyCharts.expeditions[id].leg);
  const underway = g.surveyCharts.expeditions[id];
  assert.deepEqual(roundTrip(g).surveyCharts.expeditions[id], underway);
  g = roundTrip(g);
  for (let i = 0; i < 32 && !isSurveyCharted(g, id); i++) play(g, 1);
  assert.ok(isSurveyCharted(g, id));
  const { fixes, filed } = g.surveyCharts.records[id];
  assert.equal(fixes.length, 2);
  assert.ok(fixes.some(({ site }) => site === 'slag-rain'));
  assert.ok(fixes.every(({ ship }) => ship === 'Glass Tern'));
  assert.equal(g.ship.location, flagshipPort);
  assert.equal(g.fleet[0].ship.location, 'bellows-station');
  assert.equal(g.surveyCharts.expeditions[id].outcome, 'filed');
  assert.ok(g.surveyCharts.expeditions[id].cost > 650);
  assert.equal(g.getSurveyAssignment(shipId), null);
  assert.equal(g.laneOpen('bellows-station', 'penny-ferry'), true);
  assert.equal(roundTrip(g).surveyCharts.records[id].filed, filed);
});

test('SC6 recalling a remote scout preserves earlier fixes and drops its pending scan', () => {
  let g = newSurveyExpeditionGame();
  const id = 'bellows-spur';
  const shipId = g.fleet[0].id;
  assert.ok(g.fleetCommandAction('survey-expedition', 'start', id, 'cinder-belt', shipId).ok);
  assert.equal(g.fleetCommandAction('survey-expedition', 'start', id, 'cinder-belt', shipId).ok, false);
  for (let i = 0; i < 20 && !(g.surveyCharts.records[id]?.fixes.length === 1 && g.surveyCharts.expeditions[id].leg); i++) play(g, 1);
  assert.equal(g.surveyCharts.records[id].fixes.length, 1);
  assert.ok(g.surveyCharts.expeditions[id].leg);
  assert.ok(g.fleetCommandAction('survey-expedition', 'recall', id, 'cinder-belt').ok);
  g = roundTrip(g);
  play(g, 8);
  assert.equal(g.surveyCharts.records[id].fixes.length, 1);
  assert.equal(g.surveyCharts.expeditions[id].outcome, 'recalled');
  assert.equal(g.surveyCharts.expeditions[id].leg, null);
  assert.equal(g.fleet[0].orders.hold, true);
});

test('MI1 chart lookup finds services and routes without exposing undiscovered contacts or crossings', () => {
  const g = newTestGame();
  assert.equal(searchMap(g, 'ARCliGHT yard').results[0].port, 'arclight-yard');
  assert.ok(searchMap(g, 'arclight', 'yard').results.some((entry) => entry.port === 'arclight-yard'));
  assert.ok(searchMap(g, 'buys ore arclight', 'market').results.some((entry) => entry.port === 'arclight-yard'));
  assert.ok(searchMap(g, 'Dispatch School', 'school').results.some((entry) => entry.port === 'new-canaan'));
  assert.ok(searchMap(g, 'Cold Return', 'site').results.some((entry) => entry.other));
  assert.equal(searchMap(g, 'dry beacon', 'port').total, 0);
  Contacts.notePort(g, BORDER.staging);
  assert.equal(searchMap(g, 'Dry Beacon', 'port').results[0].label, 'Dry Beacon');
  const { id, name, from, to } = SURVEY_CORRIDORS.find((corridor) => corridor.id === 'bellows-spur');
  assert.equal(searchMap(g, name, 'gate').total, 0);
  g.surveyCharts.records[id] = { filed: g.day };
  const [crossing] = searchMap(g, name, 'gate').results;
  assert.equal(crossing.port, from);
  assert.equal(crossing.other, to);
});

test('MI2 saved chart pins validate confirmed ports and remain independent of ship actions', () => {
  let g = newTestGame();
  const day = g.day;
  const redVergePort = systemsIn(BORDER.region)[0].id;
  assert.equal(g.toggleMapPin('__proto__').ok, false);
  assert.equal(g.toggleMapPin(redVergePort).ok, false);
  assert.ok(g.toggleMapPin('arclight-yard').ok);
  assert.equal(g.day, day);
  assert.deepEqual(searchMap(g, '').results.map(({ port }) => port), ['arclight-yard']);
  assert.ok(g.toggleMapPin('vesta-ring').ok);
  g = roundTrip(g);
  assert.deepEqual(g.navigationPins, ['arclight-yard', 'vesta-ring']);
  assert.ok(g.toggleMapPin('arclight-yard').ok);
  assert.deepEqual(g.navigationPins, ['vesta-ring']);
  const data = g.toSave();
  data.navigationPins = ['vesta-ring', null, 'vesta-ring', redVergePort, 'unknown'];
  assert.deepEqual(GameSession.fromSave(data).navigationPins, ['vesta-ring']);
});

test('IT1 a ship finishes its current leg and checks in at three saved stops in order', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  const [{ id }] = g.fleet;
  const flagship = g.ship.location;
  const travel = g.fleetCommandAction('ship-dispatch', id, 'arclight-yard', 'hold');
  assert.ok(travel.ok, travel.message);
  play(g, 1);
  const previous = g.getFleetShip(id).ship.travelPlan.to;
  const ports = ['vesta-ring', 'kejik-gate', 'new-canaan'];
  const estimate = g.previewFleetItinerary(id, ports);
  assert.equal(estimate.blocked, false);
  assert.ok(estimate.stops.every(({ days }, i) => !i || days > estimate.stops[i - 1].days));
  const order = g.fleetCommandAction('itinerary', id, ports, 'hold');
  assert.ok(order.ok, order.message);
  g = roundTrip(g);
  assert.equal(g.getFleetShip(id).ship.travelPlan.to, previous);
  const seen = new Map();
  for (let i = 0; i < 35 && !g.getFleetShip(id).orders.dispatch.arrived; i += 1) {
    play(g, 1);
    const entry = g.getFleetShip(id);
    const { next } = entry.orders.dispatch.itinerary;
    if (next && !seen.has(next)) seen.set(next, entry.ship.location);
    if (next === 1 && !entry.ship.travelPlan) g = roundTrip(g);
  }
  const entry = g.getFleetShip(id);
  assert.deepEqual([...seen.values()], ports);
  assert.equal(entry.orders.dispatch.itinerary.next, ports.length);
  assert.equal(entry.orders.dispatch.mode, 'hold');
  assert.equal(g.ship.location, flagship);
  assert.deepEqual(fleetInvariants(g), []);
});

test('IT2 a fleet completes its stops before activating the final sector patrol', () => {
  let g = newFleetCommandGame({ shipCount: 3 });
  assert.ok(g.fleetCommandAction('create', 'Two Hulls').ok);
  const [{ id }] = g.fleetCommand.groups;
  for (const entry of g.fleet) assert.ok(g.fleetCommandAction('assign', entry.id, id).ok);
  const ports = ['arclight-yard', 'vesta-ring'];
  assert.ok(g.fleetCommandAction('itinerary', id, ports, 'patrol').ok);
  assert.equal(g.fleetCommand.groups[0].patrol, null);
  assert.equal(g.fleetCommandAction('group-job', id, ports[0]).ok, false);
  for (let i = 0; i < 12 && !g.fleetCommand.groups[0].patrol; i += 1) play(g, 1);
  assert.equal(g.fleetCommand.groups[0].order.itinerary.next, 1);
  g = roundTrip(g);
  assert.equal(g.fleetCommand.groups[0].patrol.base, ports[1]);
  assert.equal(g.fleetCommand.groups[0].order.arrived, false);
  for (let i = 0; i < 12 && !g.fleetCommand.groups[0].order.arrived; i += 1) play(g, 1);
  assert.equal(g.fleetCommand.groups[0].order.itinerary.next, 2);
  assert.equal(g.fleetCommand.groups[0].order.mode, 'patrol');
  assert.ok(g.fleet.every(({ ship }) => ship.location === ports[1]));
  assert.deepEqual(fleetInvariants(g), []);
});

test('IT3 multi-stop orders respect late gate checks and can be stood down underway', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  const [entry] = g.fleet;
  g.gateLicence = null;
  assert.match(g.fleetCommandAction('itinerary', entry.id, ['kejik-gate', 'lantern-gate'], 'hold').message, /licence/i);
  assert.equal(entry.orders.dispatch, null);
  assert.equal(g.fleetCommandAction('itinerary', entry.id, ['vesta-ring', 'vesta-ring'], 'hold').ok, false);
  assert.equal(g.fleetCommandAction('itinerary', entry.id, ['vesta-ring'], 'hold').ok, false);
  assert.ok(g.fleetCommandAction('itinerary', entry.id, ['arclight-yard', 'vesta-ring'], 'hold').ok);
  play(g, 1);
  const originalLeg = { ...entry.ship.travelPlan };
  assert.ok(originalLeg.to);
  assert.ok(g.fleetCommandAction('stand-down-itinerary', entry.id).ok);
  assert.equal(entry.orders.dispatch, null);
  assert.equal(entry.orders.hold, true);
  assert.equal(entry.ship.travelPlan.to, originalLeg.to);
  play(g, 8);
  assert.equal(entry.ship.location, originalLeg.to);
  assert.equal(entry.ship.travelPlan, null);
});

test('IT4 a ship diverted to a real distress call resumes its saved itinerary after the response', () => {
  const { game, id, helper } = newCombatReliefGame();
  let g = game;
  play(g, 1);
  const order = ['vesta-ring', 'kejik-gate'];
  assert.ok(g.fleetCommandAction('itinerary', helper, order, 'hold').ok);
  const result = g.fleetCommandAction('combat-relief', id, 'assist', helper);
  assert.ok(result.ok, result.message);
  assert.deepEqual(g.getFleetShip(helper).orders.dispatch.resume.itinerary.ports, order);
  assert.equal(g.getFleetShip(helper).orders.dispatch.itinerary, undefined);
  g = roundTrip(g);
  assert.deepEqual(g.getFleetShip(helper).orders.dispatch.resume.itinerary.ports, order);
  for (let i = 0; i < 15 && g.getFleetShip(helper).orders.dispatch?.resume; i += 1) play(g, 1);
  assert.deepEqual(g.getFleetShip(helper).orders.dispatch.itinerary.ports, order);
  assert.equal(g.getFleetShip(helper).orders.dispatch.port, order[0]);
  assert.ok(g.company.eventLog.some((line) => line.includes('resumed its itinerary')));
  assert.deepEqual(fleetInvariants(g), []);
});

test('PS1 remote transfer preserves the person and command trust and fills the old vacancy', () => {
  let g = newFleetCommandGame({ shipCount: 3 });
  const [from, to] = g.fleet;
  const captain = from.ship.captain;
  const deputyIndex = from.crew.findIndex((person) => person !== captain);
  const deputy = from.crew[deputyIndex];
  assert.ok(g.fleetCommandAction('successor', from.id, String(deputyIndex)).ok);
  captain.captainRecord.trust = 74;
  captain.career.watches = 12;
  deputy.mentorStudent = captain.name;
  deputy.apprentice = captain.name;
  captain.mentorStudent = deputy.name;
  const officer = to.ship.captain.name;
  g.ship.location = 'arclight-yard';
  assert.equal(g.crewTransferDestinations(from.id)[0].id, to.id);
  const cash = g.company.cash;
  const result = g.transferCrew(from.id, to.id, from.crew.indexOf(captain));
  assert.ok(result.ok, result.message);
  assert.equal(g.company.cash, cash);
  assert.equal(g.ship.location, 'arclight-yard');
  assert.equal(from.ship.captain, deputy);
  assert.equal(from.successor, null);
  assert.equal(deputy.mentorStudent, undefined);
  assert.equal(deputy.apprentice, undefined);
  assert.equal(captain.mentorStudent, undefined);
  assert.equal(to.ship.captain.name, officer);
  assert.equal(to.crew.filter(({ name }) => name === captain.name).length, 1);
  assert.equal(from.crew.includes(captain), false);
  g = roundTrip(g);
  const posted = g.getFleetShip(to.id);
  const index = posted.crew.findIndex(({ name }) => name === captain.name);
  const person = posted.crew[index];
  assert.equal(person.career.watches, 12);
  assert.equal(person.captainRecord.trust, 74);
  assert.match(person.career.service[0].detail, /Transferred from Charter 01/);
  assert.ok(g.appointFleetCaptain(posted.id, index).ok);
  assert.equal(person.captainRecord.trust, 74);
  assert.match(person.career.service[0].detail, /Took command/);
  assert.deepEqual(fleetInvariants(g), []);
});

test('PS2 transfers across different docks or into full cabins leave both rosters intact', () => {
  const g = newFleetCommandGame({ shipCount: 3 });
  const [from, to] = g.fleet;
  const lengths = g.fleet.map(({ crew }) => crew.length);
  to.ship.location = 'arclight-yard';
  assert.equal(g.transferCrew(from.id, to.id, 0).ok, false);
  assert.deepEqual(g.crewTransferDestinations(from.id), []);
  to.ship.location = from.ship.location;
  const capacity = to.ship.maxCrew;
  to.ship.maxCrew = to.crew.length;
  assert.equal(g.transferCrew(from.id, to.id, 0).ok, false);
  to.ship.maxCrew = capacity;
  assert.deepEqual(g.fleet.map(({ crew }) => crew.length), lengths);
  const flagFounder = g.company.crew.findIndex(({ isFounder }) => isFounder);
  assert.equal(g.transferCrew('flagship', to.id, flagFounder).ok, false);
});

test('PS3 duty promotions and command qualification survive reload in a service record', () => {
  let g = newTestGame();
  const i = g.company.crew.findIndex((person) => person !== g.ship.captain && person.isFit);
  const person = g.company.crew[i];
  assert.ok(g.setPost(i, 'executive').ok);
  person.postDays.executive = 30;
  person.dutyCredits.executive = 0;
  Officers.earnDuty(g, person, 18, { ship: g.ship });
  assert.ok(person.career.service.some(({ detail }) => detail.startsWith('Promoted to ')));
  person.attributes.command = 66;
  person.career.reliability = 60;
  person.career.commandJobs = 5;
  person.career.watches = 11;
  assert.ok(g.travel('arclight-yard').ok);
  for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
  play(g, 1);
  assert.equal(person.career.qualifiedOn, g.day);
  g = roundTrip(g);
  assert.ok(g.company.crew[i].career.service.some(({ detail }) => detail.includes('independent ship command')));
  assert.ok(g.company.crew[i].career.service.some(({ detail }) => detail.includes('First Officer')));
});

test('HB1 a real carrier closure releases a finite berth list and a company ship can hire remotely', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  const id = g.fleet[0].id;
  const state = g.demand.vesta;
  const route = DEMAND_ROUTES.find(({ id }) => id === 'vesta');
  Object.assign(state.competition.firms.primary, { review: g.day, unpaid: CARRIER_RULES.creditDays - 1 });
  state.accounts.primary = 0;
  reviewCarrier(g, route, state, false);
  assert.equal(state.competition.firms.primary.model, 'closed');
  assert.equal(g.getHiringBoard().applicants.length, 2);
  const [offer] = g.getHiringBoard().applicants;
  assert.equal(offer.companyName, COMPANY_BY_ID.marrow.name);
  const names = g.getHiringBoard().applicants.map(({ person }) => person.name);
  reviewCarrier(g, route, state, false);
  assert.deepEqual(g.getHiringBoard().applicants.map(({ person }) => person.name), names);
  const cash = g.company.cash;
  assert.equal(g.hireFromBoard(offer.id, id).ok, false);
  assert.equal(g.company.cash, cash);
  g.getFleetShip(id).ship.location = offer.port;
  g = roundTrip(g);
  const hired = g.hireFromBoard(offer.id, id);
  assert.ok(hired.ok, hired.message);
  assert.equal(g.company.cash, cash - offer.signing);
  assert.equal(g.ship.location, 'new-canaan');
  const employee = g.getFleetShip(id).crew.find(({ name }) => name === offer.person.name);
  assert.equal(employee.level, 3);
  assert.ok(employee.career.service.some(({ detail }) => detail.includes('Marrow Line')));
  assert.equal(g.hireFromBoard(offer.id, id).ok, false);
  assert.equal(g.getHiringBoard().placements[0].outcome, 'hired');
  assert.deepEqual(fleetInvariants(g), []);
});

test('HB2 a freight pivot releases fewer applicants and missed offers cost a competing firm real Tallies', () => {
  let g = newTestGame();
  const route = DEMAND_ROUTES[0];
  const state = g.demand.vesta;
  Object.assign(state.competition.firms.primary, { review: g.day, unpaid: 0 });
  state.accounts.primary = 1000;
  Object.assign(state.competition.firms.entrant, { review: g.day + 28 });
  state.accounts.entrant = 24000;
  reviewCarrier(g, route, state, false);
  assert.equal(state.competition.firms.primary.model, 'escort');
  assert.equal(g.getHiringBoard().applicants.length, 1);
  const [candidate] = g.getHiringBoard().applicants;
  g.day = candidate.closes;
  advanceHiringBoard(g);
  assert.equal(g.getHiringBoard().applicants.length, 1);
  g = roundTrip(g);
  const before = g.demand.vesta.accounts.entrant;
  g.day += 1;
  advanceHiringBoard(g);
  const [placement] = g.getHiringBoard().placements;
  assert.equal(placement.employer, 'keelbridge');
  assert.equal(placement.paid, candidate.signing);
  assert.equal(g.demand.vesta.accounts.entrant, before - candidate.signing);
  assert.equal(g.getHiringBoard().applicants.length, 0);
  assert.equal(g.hireFromBoard(candidate.id, 'flagship').ok, false);
  advanceHiringBoard(g);
  assert.equal(g.getHiringBoard().placements.length, 1);
  assert.equal(g.demand.vesta.accounts.entrant, before - candidate.signing);
});

test('HB3 failed cash and berth checks keep an applicant available without charging the company', () => {
  const g = newTestGame();
  const route = DEMAND_ROUTES[0];
  const state = g.demand.vesta;
  Object.assign(state.competition.firms.primary, { review: g.day, unpaid: 0 });
  state.accounts.primary = 1000;
  reviewCarrier(g, route, state, false);
  const [offer] = g.getHiringBoard().applicants;
  g.ship.location = offer.port;
  g.company.cash = offer.signing - 1;
  assert.equal(g.hireFromBoard(offer.id, 'flagship').ok, false);
  assert.equal(g.company.cash, offer.signing - 1);
  g.company.cash = offer.signing + 500;
  const max = g.ship.maxCrew;
  g.ship.maxCrew = g.company.crew.length;
  assert.equal(g.hireFromBoard(offer.id, 'flagship').ok, false);
  assert.equal(g.company.cash, offer.signing + 500);
  g.ship.maxCrew = max;
  assert.equal(g.getHiringBoard().applicants[0].id, offer.id);
  assert.ok(g.hireFromBoard(offer.id, 'flagship').ok);
  assert.equal(g.company.cash, 500);
});

test('EN1 a school graduate earns an endorsement only after distinct work in an assigned role', () => {
  let g = newTestGame();
  const index = g.company.crew.findIndex((person) => person !== g.ship.captain && person.isFit);
  assert.ok(g.setPost(index, 'quartermaster').ok);
  assert.ok(g.crewTraining('flagship', index, 'enroll').ok);
  play(g, TRAINING_PORTS['new-canaan'].days);
  const before = g.company.crew[index].career.credentials['new-canaan'];
  assert.equal(before.fieldwork.length, 0);
  assert.equal(before.awarded, null);

  const freight = { id: 'proof-first', type: 'Freight', risk: 60, origin: 'new-canaan', destination: 'arclight-yard' };
  const act = (contract, outcome, crew = g.company.crew) => CrewCareer.jobExperience(g, crew, g.ship, contract, outcome, g.ship.captain, (...args) => g.grantXp(...args));
  act(freight, 'PARTIAL');
  assert.equal(before.fieldwork.length, 0);
  act({ ...freight, id: 'unrelated', type: 'Scouting' }, 'SUCCESS');
  assert.equal(before.fieldwork.length, 0);
  act(freight, 'SUCCESS');
  act(freight, 'SUCCESS');
  assert.equal(before.fieldwork.length, 1);
  g = roundTrip(g);
  const person = g.company.crew[index];
  act({ ...freight, id: 'proof-second', origin: 'arclight-yard', destination: 'vesta-ring' }, 'SUCCESS');
  const endorsement = person.career.credentials['new-canaan'];
  assert.equal(endorsement.awarded, g.day);
  assert.equal(endorsement.fieldwork.length, FIELD_ASSESSMENT.required);
  assert.ok(person.career.service.some(({ detail }) => detail.includes('Civil Freight Dispatch')));
  assert.equal(credentialOdds(g.company.crew, freight, g.ship.captain), FIELD_ASSESSMENT.odds);
  person.post = null;
  assert.equal(credentialOdds(g.company.crew, freight, g.ship.captain), 0);
});

test('EN2 qualified specialists affect the quoted job odds only for appropriate work', () => {
  const g = newTestGame();
  const person = g.ship.captain;
  startFieldAssessment(person, 'new-canaan', g.day);
  const freight = { type: 'Freight', risk: 65 };
  const survey = { type: 'Survey', risk: 65 };
  const odds = g.getSuccessChance(freight);
  const offTopic = g.getSuccessChance(survey);
  const assessment = (key) => CrewCareer.fieldAssessment(g, g.ship, person, {
    kind: 'job', detail: 'Freight', key, action: 'Delivered freight'
  }, () => {});
  assessment('delivery-a');
  assessment('delivery-b');
  assert.equal(g.getSuccessChance(freight), odds + FIELD_ASSESSMENT.odds);
  assert.equal(g.getSuccessChance(survey), offTopic);
  person.injuredDays = 2;
  assert.equal(credentialOdds(g.company.crew, freight, person), 0);
  assert.equal(credentialOdds(g.company.crew, { type: 'Smuggling' }, person), 0);
});

test('EN3 survey and rescue endorsements accept the matching field outcomes once', () => {
  const g = newTestGame();
  const person = g.ship.captain;
  startFieldAssessment(person, 'mirror-basin-facet', g.day);
  startFieldAssessment(person, 'winter-span-blanket', g.day);
  const result = (kind, detail, key) => CrewCareer.fieldAssessment(g, g.ship, person, { kind, detail, key, action: detail }, () => {});
  result('sweep', 'Cold Return', 'survey-first');
  result('sweep', 'Cold Return', 'survey-first');
  result('rescue', 'raiders', 'raiders');
  result('rescue', 'drive', 'recovered-first');
  assert.equal(person.career.credentials['mirror-basin-facet'].fieldwork.length, 1);
  assert.equal(person.career.credentials['winter-span-blanket'].fieldwork.length, 1);
  result('sweep', 'Shadow Register', 'survey-second');
  result('rescue', 'drive', 'recovered-second');
  const copy = roundTrip(g).ship.captain;
  assert.equal(copy.career.credentials['mirror-basin-facet'].awarded, g.day);
  assert.equal(copy.career.credentials['winter-span-blanket'].awarded, g.day);
});

test('EN4 every school offers a searchable endorsement with real legal contract duties', () => {
  const g = newTestGame();
  assert.deepEqual(Object.keys(CREDENTIALS).sort(), Object.keys(TRAINING_PORTS).sort());
  for (const [port, card] of Object.entries(CREDENTIALS)) {
    assert.ok(card.jobs.every((type) => CONTRACT_TYPES[type] && !CONTRACT_TYPES[type].illegal));
    const charted = !['red-verge', 'tessaran-roads'].includes(systemById[port].region);
    assert.equal(searchMap(g, card.title, 'school').results.some((item) => item.port === port), charted, port);
  }
});

test('OF1 every outer sector has a real freight corridor, three firms and a connected input market', () => {
  assert.equal(OUTER_DEMAND_ROUTES.length, OUTER_REGIONS.length);
  const regions = new Set(OUTER_DEMAND_ROUTES.map(({ region }) => region));
  assert.equal(regions.size, OUTER_REGIONS.length);
  const firms = new Set();
  for (const route of OUTER_DEMAND_ROUTES) {
    assert.ok(systemById[route.from].connectedSystems.includes(route.to));
    assert.equal(systemById[route.from].region, route.region);
    assert.equal(systemById[route.to].region, route.region);
    assert.ok(STATION_TRADE[route.from].makes.includes(route.good));
    assert.ok(STATION_TRADE[route.to].needs.includes(route.good));
    const link = DEMAND_CONNECTIONS[route.id];
    const source = DEMAND_ROUTES.find(({ id }) => id === link.source);
    assert.ok(STATION_TRADE[source.to].makes.includes(link.good));
    assert.ok(STATION_TRADE[route.from].needs.includes(link.good));
    assert.equal(COMPANY_OFFICES[route.id].port, route.to);
    const companies = Object.entries(COMPANY_CARRIERS).filter(([, info]) => info.route === route.id);
    assert.equal(companies.length, 3);
    for (const [id] of companies) {
      assert.ok(!firms.has(id));
      assert.ok(COMPANY_BY_ID[id].regions.includes(route.region));
      firms.add(id);
    }
    let upstream = route.id;
    const checked = new Set();
    while (upstream !== 'vesta' && !checked.has(upstream)) {
      checked.add(upstream);
      upstream = DEMAND_CONNECTIONS[upstream].source;
    }
    assert.equal(upstream, 'vesta');
  }
  assert.equal(firms.size, OUTER_DEMAND_ROUTES.length * 3);
});

test('OF2 a passed outer food tender sails under its named carrier and pays from the local accounts', () => {
  let g = newDemandGame({ routeId: 'loam', seed: 1235 });
  const route = DEMAND_ROUTES.find(({ id }) => id === 'loam');
  const before = g.demand.loam.accounts.cash;
  const pass = g.passDemandTender('loam');
  assert.ok(pass.ok, pass.message);
  assert.equal(g.demand.loam.tender.phase, 'carrier');
  assert.equal(g.demand.loam.tender.carrier, route.carrier);
  assert.ok(g.demand.loam.accounts.cash < before);
  g = roundTrip(g);
  for (let i = 0; i < 12 && !g.demand.loam.receipt; i += 1) play(g, 1);
  const { receipt } = g.demand.loam;
  assert.equal(receipt.carrier, route.carrier);
  assert.ok(receipt.units > 0);
  assert.ok(receipt.brokerSpent > 0);
  assert.deepEqual(Demand.demandProblems(g), []);
});

test('OF3 paid input freight reaches outer works and increases production before the next contract', () => {
  let g = newTestGame();
  g.day = 33;
  const target = g.demand.loam;
  const supplyPort = 'loam-crown-barley';
  g.market.stations[supplyPort].food.stock = 70;
  g.market.stations['basalt-reaches-spine'].water.stock = 120;
  g.demand.basalt.inputs.exports = 24;
  const before = target.accounts.supplier;
  Demand.demandDay(g);
  const shipment = target.inputs.shipment;
  assert.ok(shipment && shipment.due > g.day);
  assert.equal(g.demand.basalt.inputs.exports, DEMAND_ROUTES.find(({ id }) => id === 'basalt').draw);
  assert.ok(target.accounts.supplier < before);
  assert.ok(g.market.stations[supplyPort].food.stock >= 70);
  g = roundTrip(g);
  g.day = shipment.due;
  g.market.stations[supplyPort].food.stock = 70;
  Demand.demandDay(g);
  assert.equal(g.demand.loam.inputs.receipt.units, shipment.units);
  assert.ok(g.demand.loam.inputs.added > 0);
  assert.ok(g.market.stations[supplyPort].food.stock > 70);
  assert.deepEqual(Demand.demandProblems(g), []);
});

test('OF4 a proven outer carrier can win a standing term and keep the second ship on it', () => {
  let g = newDemandGame({ routeId: 'loam', ownEscort: true, seed: 1235 });
  const route = DEMAND_ROUTES.find(({ id }) => id === 'loam');
  const entry = g.fleet[0];
  entry.ship.location = route.from;
  entry.lastCallDay = g.day + 12;
  assert.equal(g.assignDemandRoute(route.id, entry.id).ok, false);
  earnFleetSupplyLane(g, route.id);
  assert.ok(g.assignDemandRoute(route.id, entry.id).ok);
  assert.ok(g.travel('loam-crown-lock').ok);
  for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
  play(g, 1);
  assert.equal(g.demand.loam.tender.shipId, entry.id);
  g = roundTrip(g);
  const roll = g.rng.int.bind(g.rng);
  g.rng.int = (min, max) => min === 1 && max === 100 ? 1 : roll(min, max);
  for (let i = 0; i < 12 && !g.demand.loam.receipt; i++) play(g, 1);
  assert.equal(g.demand.loam.receipt.carrier, entry.ship.name);
  assert.equal(g.demand.loam.assignment.units, route.qty);
  assert.ok(g.demand.loam.assignment.income > 0);
  assert.equal(g.ship.location, 'loam-crown-lock');
  assert.deepEqual(Demand.demandProblems(g), []);
});

function trainingAssignmentGame() {
  const g = newFleetCommandGame({ shipCount: 2 });
  const [entry] = g.fleet;
  const trainee = entry.crew.find((person) => person !== entry.ship.captain);
  trainee.attributes.command = 91;
  trainee.morale = 95;
  trainee.fatigue = 0;
  assert.ok(g.setFleetOrder(entry.id, 'hold', false).ok);
  assert.ok(g.setFleetOrder(entry.id, 'authority', 'approval').ok);
  assert.ok(g.setFleetOrder(entry.id, 'trainee', trainee.name).ok);
  assert.ok(g.setFleetOrder(entry.id, 'trainingOdds', 70).ok);
  const contract = { id: 'supervised-work', type: 'Freight', origin: entry.ship.location, destination: 'arclight-yard', risk: 15,
    durationDays: 2, payout: 14000, expiryDay: g.day + 5, craft: null, cargoUnits: 10, requiredCrewMinimum: 1, requires: {} };
  entry.jobOffers = [contract];
  return { g, entry, trainee, contract };
}

test('TL1 an approved assignment follows the named trainee through rename, launch, reload and actual results', () => {
  const { g: original, entry, trainee, contract } = trainingAssignmentGame();
  let g = original;
  const index = entry.crew.indexOf(trainee);
  assert.ok(g.renameCrew(entry.id, index, 'Sela Training Lead').ok);
  const [quote] = g.getShipJobOffers(entry.id);
  assert.equal(quote.contract.jobLead, 'Sela Training Lead');
  assert.equal(quote.contract.coachedLead, true);
  assert.ok(quote.chance >= 70);
  assert.ok(g.fleetCommandAction('ship-job', entry.id, contract.id).ok);
  g = roundTrip(g);
  const loaded = g.getFleetShip(entry.id);
  assert.equal(loaded.orders.trainee, 'Sela Training Lead');
  assert.equal(loaded.ship.activeContract.jobLead, 'Sela Training Lead');
  const roll = g.rng.int.bind(g.rng);
  g.rng.int = (min, max) => min === 1 && max === 100 ? 1 : roll(min, max);
  play(g, 6);
  const person = loaded.crew[index];
  const memory = person.crewJobs.find(({ type }) => type === 'Freight');
  assert.equal(memory.responsibility, 'lead');
  assert.ok(memory.moments.some(({ text }) => text.includes('supervised Sela Training Lead')));
  assert.ok(person.career.xp.some(({ source }) => source.includes('Freight')));
  assert.ok(person.career.watches > 0);
  assert.deepEqual(fleetInvariants(g), []);
});

test('TL2 raising the training floor keeps the regular offer and leaves the usual lead in charge', () => {
  const { g, entry, trainee, contract } = trainingAssignmentGame();
  assert.equal(g.getShipJobOffers(entry.id)[0].contract.jobLead, trainee.name);
  trainee.attributes.command = 25;
  assert.ok(g.setFleetOrder(entry.id, 'trainingOdds', 90).ok);
  const [quote] = g.getShipJobOffers(entry.id);
  assert.ok(quote?.chance);
  assert.equal(quote.contract.coachedLead, undefined);
  assert.ok(g.fleetCommandAction('ship-job', entry.id, contract.id).ok);
  assert.equal(entry.ship.activeContract.coachedLead, undefined);
  assert.equal(entry.orders.trainee, trainee.name);
});

test('TL3 a supervised scheduled freight load keeps its own terms and charges the broker once', () => {
  let g = newDemandGame({ routeId: 'loam', ownEscort: true, seed: 1235 });
  const [entry] = g.fleet;
  entry.ship.location = 'loam-crown-barley';
  const trainee = entry.crew.find((person) => person !== entry.ship.captain);
  trainee.attributes.command = 95;
  trainee.morale = 95;
  trainee.fatigue = 0;
  assert.ok(g.setFleetOrder(entry.id, 'trainee', trainee.name).ok);
  assert.ok(g.setFleetOrder(entry.id, 'trainingOdds', 70).ok);
  earnFleetSupplyLane(g, 'loam');
  assert.ok(g.assignDemandRoute('loam', entry.id).ok);
  play(g, 1);
  assert.equal(entry.ship.activeContract.jobLead, trainee.name);
  assert.equal(entry.ship.activeContract.payout, g.demand.loam.competition.fee);
  const cash = g.company.cash;
  g = roundTrip(g);
  assert.equal(g.company.cash, cash);
  assert.equal(g.getFleetShip(entry.id).ship.activeContract.jobLead, trainee.name);
  assert.deepEqual(Demand.demandProblems(g), []);
});

test('OY1 outer yards carry their distinctive hulls with components available at the same yard', () => {
  assert.equal(Object.keys(OUTER_SHIP_CLASSES).length, 12);
  for (const [id, ship] of Object.entries(OUTER_SHIP_CLASSES)) {
    const g = newTestGame();
    g.ship.location = ship.yard;
    Yard.refreshShipMarket(g);
    assert.ok(systemById[ship.yard].yard);
    assert.ok(g.getShipMarket().some(({ classId }) => classId === id), id);
    assert.equal(Yard.designYardBlocker(ship.design, ship.yard), null);
    assert.ok(Yard.designYardBlocker(ship.design, 'new-canaan').includes(systemById[ship.yard].short));
    assert.ok(searchMap(g, ship.name, 'equipment').results.some(({ port }) => port === ship.yard));
  }
  const parts = Object.values(OUTER_SHIP_PARTS).flatMap((slot) => Object.values(slot));
  assert.equal(parts.length, 13);
  assert.ok(parts.every(({ yard }) => systemById[yard].yard));
});

test('OY2 a used Far Bridge auxiliary keeps its reserve tanks, ordnance and flight deck in the fleet', () => {
  let g = newTestGame();
  g.ship.location = 'blue-terminus-bridge';
  g.company.cash = 800000;
  Yard.refreshShipMarket(g);
  const oldShip = g.ship.name;
  const [listing] = g.getShipMarket();
  const sale = g.buyUsedForFleet(listing.id, false);
  assert.ok(sale.ok, sale.message);
  const [entry] = g.fleet;
  assert.equal(entry.ship.classId, 'farBridgeAuxiliary');
  assert.equal(entry.ship.fuelCapacity, FRAMES.flight.fuelCapacity + 38);
  assert.ok(entry.ship.hangar);
  assert.ok(entry.ship.ordnance.drones > 0);
  g = roundTrip(g);
  assert.equal(g.fleet[0].ship.design.drive, 'bridgeCruise');
  assert.equal(g.fleet[0].ship.fuelCapacity, 183);
  assert.equal(g.ship.name, oldShip);
  assert.deepEqual(fleetInvariants(g), []);
});

test('OY3 field stations can mount their own kits without stocking general yard upgrades', () => {
  let g = newTestGame();
  g.company.cash = 100000;
  const id = 'graft-cold-lock';
  assert.ok(g.getModuleBlocker(id));
  const cargo = g.getCargoCapacity();
  g.ship.location = 'loam-crown-graft';
  assert.equal(g.currentSystem.yard, undefined);
  assert.equal(g.getModuleBlocker(id), null);
  assert.ok(g.getModuleBlocker('cargo-pods'));
  const cash = g.company.cash;
  assert.ok(g.buyModule(id).ok);
  assert.equal(g.company.cash, cash - OUTER_YARD_MODULES[id].price);
  assert.equal(g.getCargoCapacity(), cargo - 6);
  g = roundTrip(g);
  assert.ok(g.hasModule(id));
  assert.equal(g.getCargoCapacity(), cargo - 6);
  assert.equal(new Set(Object.values(OUTER_YARD_MODULES).map(({ yard }) => systemById[yard].region)).size, OUTER_REGIONS.length);
});

test('CRW1 a released named crew member can return with their history and story progress', () => {
  let g = newTestGame();
  const def = CHARACTER_BY_ID['outer-loam-crown-graft'];
  g.ship.location = def.station;
  const candidate = Characters.makeCandidate(def);
  candidate.loyalty = 80;
  assert.ok(g.signCrew(candidate).ok);
  const originalStory = g.characters[def.id];
  originalStory.stage = 1;
  originalStory.flags.firstDuty = true;
  originalStory.story.push('Completed a watch at Graft House.');
  candidate.career.watches = 8;
  candidate.experience = 40;
  assert.ok(g.dismissCrew(g.company.crew.indexOf(candidate)).ok);
  const [record] = g.getCrewDepartures();
  assert.equal(record.port, g.ship.location);
  assert.equal(g.characters[def.id].status, 'left');
  assert.equal(g.rehireCrew(record.id, 'flagship').ok, false);
  g.day = record.opens;
  g = roundTrip(g);
  const [ready] = g.getCrewDepartures();
  const cash = g.company.cash;
  assert.ok(ready.ready);
  assert.ok(g.rehireCrew(ready.id, 'flagship').ok);
  assert.equal(g.company.cash, cash - ready.terms.signing);
  const returned = g.company.crew.find((person) => person.characterId === def.id);
  assert.equal(returned.experience, 40);
  assert.equal(returned.career.watches, 8);
  assert.equal(g.characters[def.id].stage, 1);
  assert.equal(g.characters[def.id].flags.firstDuty, true);
  assert.equal(g.characters[def.id].status, 'aboard');
  assert.ok(g.characters[def.id].story.some((line) => line.includes('Completed a watch')));
  assert.equal(g.rehireCrew(record.id, 'flagship').ok, false);
});

test('CRW2 a crew member who gives notice underway disembarks at the actual destination', () => {
  let g = newTestGame();
  const person = g.company.crew.find((member) => member !== g.ship.captain && !member.isFounder);
  assert.ok(g.travel('arclight-yard').ok);
  person.leavingAtPort = true;
  for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
  g = roundTrip(g);
  assert.ok(g.company.crew.find(({ name }) => name === person.name)?.leavingAtPort);
  assert.deepEqual(g.getCrewDepartures(), []);
  for (let i = 0; i < 10 && g.ship.travelPlan; i++) play(g, 1);
  const [record] = g.getCrewDepartures();
  assert.equal(g.ship.location, 'arclight-yard');
  assert.equal(record.port, 'arclight-yard');
  assert.equal(record.name, person.name);
  assert.equal(record.reason, 'morale');
  assert.ok(!g.company.crew.some(({ name }) => name === person.name));
});

test('CRW3 a former crew member can accept a remote berth with a temporary civilian-work agreement', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  const [entry] = g.fleet;
  const person = entry.crew.find((member) => member !== entry.ship.captain);
  person.loyalty = 80;
  person.crewJobs = [{ day: g.day, from: 'new-canaan', to: 'arclight-yard', ship: entry.ship.name, type: 'Freight', result: 'FAILURE', pressure: 2, id: 'failed-old-freight', moments: [] }];
  g.recordCrewDeparture(person, entry.ship, 'safety');
  entry.crew.splice(entry.crew.indexOf(person), 1);
  entry.ship.crewCount = entry.crew.length;
  const [record] = g.getCrewDepartures();
  g.ship.location = 'arclight-yard';
  g.day = record.opens;
  g = roundTrip(g);
  const [ready] = g.getCrewDepartures();
  assert.equal(ready.targets[0].id, entry.id);
  const cash = g.company.cash;
  assert.ok(g.rehireCrew(ready.id, entry.id).ok);
  assert.equal(g.company.cash, cash - ready.terms.signing);
  const returned = g.getFleetShip(entry.id).crew.find(({ name }) => name === person.name);
  assert.equal(returned.crewJobs[0].id, 'failed-old-freight');
  assert.equal(returned.civilDutiesThrough, g.day + 13);
  assert.match(safetyBlocker([returned], g.getFleetShip(entry.id).ship, { type: 'Escort', risk: 45 }, g.day), /civilian duties/);
  assert.equal(safetyBlocker([returned], g.getFleetShip(entry.id).ship, { type: 'Freight', risk: 30 }, g.day), null);
  assert.equal(g.ship.location, 'arclight-yard');
  assert.deepEqual(fleetInvariants(g), []);
});

test('CRW4 an expired reunion offer can end with a paid berth at a competing carrier', () => {
  const g = newTestGame();
  const index = g.company.crew.findIndex((person) => !person.isFounder && !person.isPartner);
  const person = g.company.crew[index];
  person.loyalty = 60;
  assert.ok(g.dismissCrew(index).ok);
  const [record] = g.getCrewDepartures();
  const firm = g.demand.vesta.competition.firms.entrant;
  firm.review = g.day + 38;
  g.demand.vesta.accounts.entrant = 27000;
  g.day = record.closes + 1;
  advanceDepartures(g);
  assert.equal(g.getCrewDepartures()[0].employer, 'keelbridge');
  assert.equal(g.demand.vesta.accounts.entrant, 27000 - person.wage * 3);
  assert.equal(g.rehireCrew(record.id, 'flagship').ok, false);
  advanceDepartures(g);
  assert.equal(g.demand.vesta.accounts.entrant, 27000 - person.wage * 3);
});

test('HQ1 an early shore office collects rent and returns an unused deposit without a charter', () => {
  const beginner = newTestGame();
  assert.ok(beginner.leaseCompanyOffice('new-canaan').ok);
  assert.equal(roundTrip(beginner).getCompanyOffice().active.port, 'new-canaan');
  let g = newFleetCommandGame({ shipCount: 1 });
  const quote = g.getCompanyOffice().here;
  const cash = g.company.cash;
  assert.ok(g.leaseCompanyOffice(quote.port).ok);
  assert.equal(g.company.cash, cash - quote.due);
  assert.equal(g.leaseCompanyOffice(quote.port).ok, false);
  assert.equal(g.officeDailyCosts, Math.round(quote.weeklyRent / 7));
  g = roundTrip(g);
  const due = g.getCompanyOffice().active.nextRent;
  assert.equal(due, g.day + 7);
  play(g, 7);
  assert.equal(g.day, due);
  assert.equal(g.getCompanyOffice().active.rentPaid, quote.weeklyRent * 2);
  const beforeClose = g.company.cash;
  assert.ok(g.closeCompanyOffice().ok);
  assert.equal(g.company.cash, beforeClose + quote.deposit);
  assert.equal(g.getCompanyOffice().active, null);
  assert.equal(roundTrip(g).getCompanyOffice().history[0].refund, quote.deposit);
});

test('HQ2 a remote crew member can study ashore while both ships are free to work', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  const [entry] = g.fleet;
  const index = entry.crew.findIndex((person) => entry.ship.captain !== person);
  assert.ok(index >= 0);
  const person = entry.crew[index];
  const { name } = person;
  person.career.watches = 6;
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  g.ship.location = 'arclight-yard';
  assert.ok(g.transferCrew(entry.id, 'office', index).ok);
  assert.equal(g.transferCrew('office', 'flagship', 0).ok, false);
  assert.equal(g.officeRoster().crew[0], person);
  assert.equal(g.officeDailyCosts, g.crewDailyPay(person) + Math.round(g.getCompanyOffice().active.weeklyRent / 7));
  const { fee, days } = TRAINING_PORTS['new-canaan'];
  const cash = g.company.cash;
  assert.ok(g.crewTraining('office', 0, 'enroll').ok);
  assert.equal(g.company.cash, cash - Math.round(fee * 0.8));
  g = roundTrip(g);
  assert.equal(g.officeRoster().crew[0].career.course.attended, 0);
  play(g, days);
  const student = g.officeRoster().crew[0];
  assert.equal(student.name, name);
  assert.equal(student.career.watches, 6);
  assert.equal(student.career.courses, 1);
  assert.ok(student.career.course === null);
  assert.ok(g.getCompanyOffice().active.payroll > 0);
  assert.ok(g.transferCrew('office', entry.id, 0).ok);
  assert.strictEqual(g.getFleetShip(entry.id).crew.find((member) => member.name === name), student);
  assert.equal(g.ship.location, 'arclight-yard');
  assert.deepEqual(fleetInvariants(g), []);
});

test('HQ3 a second unpaid rent bill uses the bond and leaves a real port record for staff', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  const [entry] = g.fleet;
  const index = entry.crew.findIndex((person) => entry.ship.captain !== person);
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  assert.ok(g.transferCrew(entry.id, 'office', index).ok);
  const patient = g.officeRoster().crew[0];
  const staffCost = g.crewDailyPay(patient);
  const cash = g.company.cash;
  const invoice = g.getCompanyOffice().active;
  assert.ok(invoice.deposit > 0);
  g.day = invoice.nextRent - 1;
  g.company.cash = 0;
  play(g, 1);
  assert.equal(g.getCompanyOffice().active.missed, 1);
  assert.equal(g.officeTuition(invoice.port, 1000), 1000);
  g.day = g.getCompanyOffice().active.nextRent - 1;
  g.company.cash = 0;
  play(g, 1);
  assert.equal(g.getCompanyOffice().active, null);
  const [closed] = g.getCompanyOffice().history;
  assert.equal(closed.reason, 'evicted');
  assert.equal(closed.refund, 0);
  assert.equal(closed.rentPaid, invoice.weeklyRent * 3);
  assert.equal(closed.severance, staffCost * 3);
  assert.ok(g.company.cash <= -closed.severance);
  assert.ok(cash > 0);
  assert.ok(g.getCrewDepartures().some((record) => record.name === patient.name && record.port === invoice.port));
  assert.deepEqual(fleetInvariants(roundTrip(g)), []);
});

test('HQ4 office postings reject company partners and shore vacancies appear in chart search', () => {
  const g = newFleetCommandGame({ shipCount: 1 });
  const partner = g.company.crew.findIndex((person) => !person.isFounder);
  assert.ok(partner >= 0);
  g.company.crew[partner].isPartner = true;
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  assert.equal(g.transferCrew('flagship', 'office', partner).ok, false);
  assert.equal(g.officeRoster().crew.length, 0);
  const { results: offices } = searchMap(g, 'canaan commercial offices', 'office');
  assert.ok(offices.some((result) => result.port === 'new-canaan'));
  assert.ok(searchMap(g, 'far bridge industrial offices', 'office').results.some(({ port }) => port === 'blue-terminus-bridge'));
});

test('FT1 a supervised freighter and its escort earn credit for different duties on the same job', () => {
  const fixture = newFormationTrainingGame();
  let g = fixture.game;
  const { cargo, escort, id } = fixture;
  const quote = g.getFleetCommandView().groups[0].offers.find((offer) => offer.to === 'arclight-yard' && !offer.blocker);
  assert.ok(quote);
  assert.equal(quote.leads.find((item) => item.id === cargo.id).type, 'Freight');
  assert.equal(quote.leads.find((item) => item.id === escort.id).type, 'Escort');
  assert.ok(quote.leads.every((item) => item.supervisor));
  assert.ok(g.fleetCommandAction('group-job', id, quote.to).ok);
  const trainee = cargo.crew.find(({ name }) => name === cargo.orders.trainee);
  const escortName = escort.orders.trainee;
  const initial = trainee.career.watches;
  assert.ok(g.renameCrew(cargo.id, cargo.crew.indexOf(trainee), 'Sable Mariner').ok);
  g = roundTrip(g);
  assert.equal(g.fleetCommand.groups[0].run.job.witnesses.find(({ id }) => id === cargo.id).lead, 'Sable Mariner');
  for (let i = 0; i < 18 && g.fleetCommand.groups[0].run; i++) play(g, 1);
  g = roundTrip(g);
  const [receipt] = g.fleetCommand.groups[0].receipts;
  assert.ok(receipt.paid > 0);
  assert.equal(receipt.training.length, 2);
  assert.equal(receipt.training.find(({ type }) => type === 'Freight').lead, 'Sable Mariner');
  assert.equal(receipt.training.find(({ type }) => type === 'Escort').lead, escortName);
  const freightLead = g.getFleetShip(cargo.id).crew.find(({ name }) => name === 'Sable Mariner');
  const escortLead = g.getFleetShip(escort.id).crew.find(({ name }) => name === escortName);
  assert.ok(freightLead.career.watches > initial);
  assert.equal(freightLead.crewJobs[0].responsibility, 'lead');
  assert.equal(escortLead.crewJobs[0].responsibility, 'lead');
  assert.ok(escortLead.crewJobs[0].moments.some(({ text }) => text.includes('escort duty')));
  assert.equal(g.ship.location, 'new-canaan');
  assert.deepEqual(fleetInvariants(g), []);
});

test('FT2 formation training honors each captain’s risk floor and cannot reprioritize a launched leg', () => {
  const { game: g, cargo, escort, id } = newFormationTrainingGame();
  const hand = escort.crew.find(({ name }) => name === escort.orders.trainee);
  hand.attributes.tactical = 10;
  cargo.ship.captain.attributes.command = 78;
  assert.ok(g.setFleetOrder(escort.id, 'trainingOdds', 90).ok);
  const quote = g.getFleetCommandView().groups[0].offers.find((offer) => offer.to === 'arclight-yard' && !offer.blocker);
  assert.ok(quote);
  assert.ok(quote.leads.find((lead) => lead.id === cargo.id).supervisor);
  assert.equal(quote.leads.find((lead) => lead.id === escort.id).supervisor, undefined);
  assert.ok(g.fleetCommandAction('group-job', id, quote.to).ok);
  const saved = g.fleetCommand.groups[0].run.job.witnesses;
  assert.ok(g.setFleetOrder(cargo.id, 'trainee', null).ok);
  assert.deepEqual(roundTrip(g).fleetCommand.groups[0].run.job.witnesses, saved);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SPN1 a funded patrol pays only its first three different physical port check-ins', () => {
  const { game, helper } = newPatrolContractGame();
  game.publicDistress.nextBySector.reach = 90;
  const { sponsor } = game.getFleetCommandView().groups.find(({ id }) => id === helper);
  assert.equal(sponsor.blocker, null);
  const cash = game.company.cash;
  const buyer = game.demand.vesta.accounts.cash;
  assert.ok(game.fleetCommandAction('patrol-contract', helper, 'sign').ok);
  assert.equal(game.company.cash, cash, 'Signing does not pay for any work');
  assert.equal(game.demand.vesta.accounts.cash, buyer - sponsor.budget);
  const g = roundTrip(game);
  g.publicDistress.nextBySector.reach = g.day + 30;
  const term = g.patrolContracts.active.vesta;
  for (let i = 0; i < 20 && term.visits.length < 3; i++) play(g, 1);
  assert.equal(term.visits.length, 3);
  assert.equal(new Set(term.visits.map(({ port }) => port)).size, 3);
  assert.equal(term.paid, sponsor.stopFee * 3);
  assert.equal(term.remaining, sponsor.rescueFee);
  assert.ok(term.runningCost > 0);
  assert.ok(term.visits.every(({ day, port }) => day > term.opened && systemById[port].region === 'reach'));
  assert.equal(g.fleetCommand.groups.find(({ id }) => id === helper).income, term.paid);
  assert.deepEqual(fleetInvariants(g), []);
  play(g, Math.max(1, term.ends + 1 - g.day));
  assert.equal(g.patrolContracts.active.vesta, undefined);
  assert.equal(g.getPatrolSponsor('reach').recent.paid, term.paid);
  assert.equal(roundTrip(g).getPatrolSponsor('reach').recent.remaining, sponsor.rescueFee);
});

test('SPN2 a successful public rescue draws the promised bonus exactly once', () => {
  const { game, helper } = newPatrolContractGame();
  const { rescueFee } = game.getPatrolSponsor('reach');
  assert.ok(game.fleetCommandAction('patrol-contract', helper, 'sign').ok);
  play(game, 1);
  const [call] = game.getPublicDistressView();
  assert.ok(call.request && call.request.days > 0);
  assert.ok(game.fleetCommandAction('public-distress', call.id, 'approve', helper).ok);
  play(game, call.request.days - 1);
  const g = roundTrip(game);
  assert.equal(g.patrolContracts.active.vesta.paid, 0);
  play(g, 1);
  const report = g.getPublicDistressView().find(({ id }) => id === call.id);
  assert.equal(report.outcome, 'rescued');
  assert.equal(report.sponsorPaid, rescueFee);
  const paid = g.patrolContracts.active.vesta;
  assert.equal(paid.rescue.ship, call.ship);
  assert.equal(paid.paid, rescueFee);
  assert.equal(roundTrip(g).getPublicDistressView().find(({ id }) => id === call.id).sponsorPaid, rescueFee);
  play(g, 1);
  assert.equal(paid.paid, rescueFee);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SPN3 requested funds stay in the broker’s finite account and unused escrow is refunded', () => {
  const { game: g, helper } = newPatrolContractGame();
  const route = DEMAND_ROUTES.find(({ id }) => id === 'vesta');
  const original = g.demand.vesta.accounts.cash;
  g.demand.vesta.accounts.cash = route.base;
  assert.match(g.fleetCommandAction('patrol-contract', helper, 'sign').message, /funds for freight/);
  assert.equal(g.demand.vesta.accounts.cash, route.base);
  g.demand.vesta.accounts.cash = original;
  assert.ok(g.fleetCommandAction('patrol-contract', helper, 'sign').ok);
  const held = g.patrolContracts.active.vesta.remaining;
  Demand.marketCashflow(g, route, route.to, 15000);
  assert.equal(g.demand.vesta.accounts.cash + held, route.reserve);
  const cash = g.company.cash;
  assert.ok(g.fleetCommandAction('patrol-contract', helper, 'release').ok);
  assert.equal(g.demand.vesta.accounts.cash, route.reserve);
  assert.equal(g.company.cash, cash);
  assert.match(g.fleetCommandAction('patrol-contract', helper, 'sign').message, /reviews patrol coverage/);
  assert.equal(g.fleetCommand.groups.find(({ id }) => id === helper).order.mode, 'patrol');
  assert.deepEqual(fleetInvariants(roundTrip(g)), []);
});

test('CA1 a qualified captain can request more authority after a real convoy delivery', () => {
  const fixture = newCaptainAuthorityGame();
  let g = fixture.game;
  const { cargo, id } = fixture;
  assert.deepEqual(g.getCaptainRequests(), []);
  const quote = g.getFleetCommandView().groups[0].offers.find((offer) => offer.to === 'arclight-yard' && !offer.blocker);
  assert.ok(quote && g.fleetCommandAction('group-job', id, quote.to).ok);
  for (let i = 0; i < 10 && !g.getCaptainRequests().length; i++) play(g, 1);
  const [request] = g.getCaptainRequests();
  assert.equal(request?.prior, 'approval');
  assert.equal(request.target, 'sector');
  assert.equal(request.work, 'Freight');
  assert.equal(g.fleetCommand.groups[0].receipts[0].result, 'SUCCESS');
  const index = cargo.crew.indexOf(cargo.ship.captain);
  assert.ok(g.renameCrew(cargo.id, index, 'Cory Wayfinder').ok);
  g = roundTrip(g);
  const entry = g.getFleetShip(cargo.id);
  assert.equal(g.getCaptainRequests()[0].captain, 'Cory Wayfinder');
  const trust = entry.ship.captain.captainRecord.trust;
  assert.ok(g.fleetCommandAction('captain-authority', entry.id, 'approve').ok);
  assert.equal(entry.orders.authority, 'sector');
  assert.equal(entry.ship.captain.captainRecord.trust, trust + 4);
  assert.deepEqual(g.getCaptainRequests(), []);
  assert.equal(g.fleetCommandAction('captain-authority', entry.id, 'approve').ok, false);
  assert.ok(roundTrip(g).getFleetShip(entry.id).ship.captain.career.service
    .some(({ detail }) => detail.includes('captain’s request accepted')));
});

test('CA2 unattended requests expire while time and other work continue', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  const [entry] = g.fleet;
  const person = entry.ship.captain;
  person.career.lastCommand = { day: g.day, shipId: entry.id, work: 'Salvage', result: 'FAILURE', review: null };
  assert.ok(g.setFleetOrder(entry.id, 'authority', 'independent').ok);
  play(g, 1);
  const [request] = g.getCaptainRequests();
  assert.equal(request.target, 'sector');
  const time = g.day;
  const trust = person.captainRecord.trust;
  assert.equal(g.guard(), null);
  play(g, request.expires + 1 - g.day);
  const back = roundTrip(g);
  const settled = back.getFleetShip(entry.id);
  assert.ok(back.day > time);
  assert.equal(settled.orders.authority, 'independent');
  assert.equal(settled.authorityReview.result, 'expired');
  assert.equal(settled.ship.captain.captainRecord.trust, trust - 2);
  assert.equal(back.fleetCommandAction('captain-authority', entry.id, 'approve').ok, false);
  assert.deepEqual(back.getCaptainRequests(), []);
});

test('CA3 captains with the same record ask for wider orders at different levels of trust', () => {
  const g = newFleetCommandGame({ shipCount: 3 });
  for (const [index, entry] of g.fleet.entries()) {
    const captain = entry.ship.captain;
    captain.traits = [index ? 'Cautious' : 'Reckless'];
    captain.attributes.command = 85;
    captain.career.watches = 16;
    captain.career.commandJobs = 5;
    captain.career.reliability = 70;
    captain.captainRecord.jobs = 5;
    captain.captainRecord.trust = 60;
    captain.career.lastCommand = { day: g.day, shipId: entry.id, work: 'Freight', result: 'SUCCESS', review: null };
    assert.ok(g.setFleetOrder(entry.id, 'authority', 'approval').ok);
  }
  play(g, 1);
  const requests = g.getCaptainRequests();
  assert.deepEqual(requests.map(({ id }) => id), [g.fleet[0].id]);
  assert.ok(g.fleetCommandAction('captain-authority', g.fleet[0].id, 'decline').ok);
  assert.equal(g.fleet[0].ship.captain.captainRecord.trust, 59);
  assert.equal(g.fleet[0].orders.authority, 'approval');
  assert.deepEqual(g.getCaptainRequests(), []);
});

test('PX1 a company-wide search finds actual ship and shore postings after transfer and save', () => {
  const { game, from, hand, index } = newPersonnelGame();
  const initial = personnelIndex(game, { query: 'beryl charter 01', filter: 'command' });
  assert.deepEqual(initial.rows.map(({ id, person }) => [id, person.name]), [[from.id, hand.name]]);
  assert.ok(game.transferCrew(from.id, 'office', index).ok);
  assert.ok(game.crewTraining('office', 0, 'enroll').ok);
  const g = roundTrip(game);
  assert.equal(personnelIndex(g, { posting: from.id, query: 'beryl' }).rows.length, 0);
  const { rows, postings, totals } = personnelIndex(g, { posting: 'office', filter: 'training', query: 'beryl canaan' });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].person.career.watches, 18);
  assert.equal(rows[0].port.id, 'new-canaan');
  assert.equal(rows[0].wage, g.crewDailyPay(rows[0].person));
  assert.equal(postings.find(({ id }) => id === 'office').crew, 1);
  assert.equal(totals.all, g.company.crew.length + g.fleet.reduce((count, entry) => count + entry.crew.length, 0) + 1);
});

test('PX2 the personnel view shows the actual ETA and recovery and contract concerns', () => {
  const { game: g, from, hand } = newPersonnelGame();
  assert.ok(g.fleetCommandAction('ship-dispatch', from.id, 'arclight-yard', 'hold').ok);
  play(g, 1);
  assert.ok(from.ship.travelPlan);
  hand.fatigue = 85;
  hand.civilDutiesThrough = g.day + 10;
  const { rows: tired } = personnelIndex(g, { posting: from.id, filter: 'recovery', query: 'beryl' });
  const { rows: constrained } = personnelIndex(g, { filter: 'safety', query: 'beryl' });
  assert.equal(tired.length, 1);
  assert.equal(tired[0].port.id, 'arclight-yard');
  assert.equal(tired[0].eta, g.day + from.ship.travelPlan.daysRemaining);
  assert.equal(tired[0].person, constrained[0].person);
  assert.ok(personnelIndex(g).postings.find(({ id }) => id === from.id).underway);
});

test('FGM1 a fleet receipt keeps the forecast and actual voyage costs through a mid-voyage reload', () => {
  const { game, id } = newFormationTrainingGame({ seed: 1729 });
  const group = game.fleetCommand.groups[0];
  const quote = game.getFleetCommandView().groups[0].offers.find((offer) => offer.to === 'arclight-yard' && !offer.blocker);
  assert.ok(quote?.estimatedCosts > 0);
  assert.ok(quote.net < quote.payout);
  const start = group.costs;
  assert.ok(game.fleetCommandAction('group-job', id, quote.to).ok);
  let g = roundTrip(game);
  assert.equal(g.fleetCommand.groups[0].run.job.departureCosts, start);
  for (let i = 0; i < 16 && g.fleetCommand.groups[0].run; i++) play(g, 1);
  const ledger = g.fleetCommand.groups[0];
  const [receipt] = ledger.receipts;
  assert.ok(receipt.runningCost > 0);
  assert.equal(receipt.runningCost, ledger.costs - start);
  assert.equal(receipt.estimatedCosts, quote.estimatedCosts);
  assert.equal(receipt.paid, ledger.income);
  assert.equal(receipt.automatic, false);
  g = roundTrip(g);
  assert.deepEqual(g.fleetCommand.groups[0].receipts[0], receipt);
});

test('FGM2 an opted-in loss review holds an autonomous fleet after its second losing job', () => {
  let { game: g, id } = newFormationTrainingGame({ seed: 1729 });
  assert.ok(g.setCompanyPayScales({ crew: 400, officer: 420, pilot: 420, captain: 500, commander: 600 }).ok);
  assert.ok(g.fleetCommandAction('order', id, 'loss-policy', 'review').ok);
  assert.ok(g.fleetCommandAction('group-dispatch', id, 'new-canaan', 'sector').ok);
  let group = g.fleetCommand.groups[0];
  for (let loss = 1; loss <= 2; loss++) {
    for (let i = 0; i < 12 && !group.run?.job; i++) play(g, 1);
    assert.ok(group.run?.job.automatic);
    group.run.job.combatLoss = 2;
    for (let i = 0; i < 12 && group.run; i++) play(g, 1);
    assert.equal(group.receipts.length, loss);
    assert.ok(group.receipts[0].runningCost > group.receipts[0].paid);
    if (loss === 1) {
      assert.equal(group.order.mode, 'sector');
      assert.equal(group.lastLossReview, null);
      g = roundTrip(g);
      group = g.fleetCommand.groups[0];
    }
  }
  assert.equal(group.order, null);
  assert.equal(group.lastLossReview.day, g.day);
  const arrival = group.lastLossReview.port;
  assert.deepEqual(fleetInvariants(roundTrip(g)), []);
  play(g, 4);
  assert.equal(group.run, null);
  assert.ok(g.fleetCommandAction('group-dispatch', id, arrival, 'sector').ok);
  assert.equal(group.order.mode, 'sector');
  assert.deepEqual(fleetInvariants(g), []);
});

test('HQ5 a shore instructor earns pay and experience only when an enrolled student attends', () => {
  const { game, hand, novice, from } = newInstructorGame();
  assert.equal(game.setOfficeInstructor(novice.name).ok, false);
  assert.ok(game.setOfficeInstructor(hand.name).ok);
  const fixed = game.officeDailyCosts;
  play(game, 1);
  assert.equal(game.getCompanyOffice().active.lessons, 0);
  const teacher = game.officeRoster().crew[0];
  assert.ok(game.renameCrew('office', 0, 'Béryl Ash').ok);
  assert.ok(game.crewTraining('office', 1, 'enroll').ok);
  assert.equal(game.getCompanyOffice().active.instructor, 'Béryl Ash');
  assert.equal(game.officeDailyCosts - fixed, 80);
  const g = roundTrip(game);
  assert.equal(g.officeRoster().crew[0].name, teacher.name);
  assert.equal(g.getCompanyOffice().active.instructor, 'Béryl Ash');
  const openingPayroll = g.getCompanyOffice().active.payroll;
  const totalPerDay = g.getCompanyOffice().active.payrollDay + 80;
  const days = TRAINING_PORTS['new-canaan'].days;
  play(g, days);
  const { active } = g.getCompanyOffice();
  assert.equal(active.lessons, days);
  assert.equal(active.payroll - openingPayroll, totalPerDay * days);
  assert.equal(g.officeDailyCosts, fixed);
  assert.equal(active.crew[1].career.courses, 1);
  assert.ok(active.crew[1].career.xp.some(({ source }) => source.includes('coached by Béryl Ash')));
  assert.ok(active.crew[0].career.xp.some(({ source }) => source === 'Coached a shore class'));
  assert.ok(active.crew[0].career.service.some(({ detail }) => detail.includes(novice.name)));
  assert.ok(g.transferCrew('office', from.id, 0).ok);
  assert.equal(g.getCompanyOffice().active.instructor, null);
  assert.deepEqual(fleetInvariants(g), []);
});

test('HQ6 a student can finish after the instructor leaves and gains no imaginary lesson', () => {
  const { game: g, hand, from } = newInstructorGame();
  assert.ok(g.setOfficeInstructor(hand.name).ok);
  assert.ok(g.crewTraining('office', 1, 'enroll').ok);
  play(g, 1);
  assert.equal(g.getCompanyOffice().active.lessons, 1);
  assert.ok(g.transferCrew('office', from.id, 0).ok);
  play(g, TRAINING_PORTS['new-canaan'].days - 1);
  assert.equal(g.officeRoster().crew[0].career.courses, 1);
  assert.equal(g.getCompanyOffice().active.lessons, 1);
  assert.equal(g.getCompanyOffice().active.instructor, null);
  assert.deepEqual(fleetInvariants(roundTrip(g)), []);
});

test('LRD1 two physical sweeps on different relay bands lead to a recorded Ninefold reply', () => {
  const g = newLongRoadGame();
  const sail = (to, site = null) => {
    g.refuel();
    const launched = g.travel(to);
    assert.ok(launched.ok, launched.message);
    if (site) {
      assert.ok(g.getSurveyOptions().some(({ id }) => id === site));
      assert.ok(g.sweepSurvey(site).ok);
      assert.equal(g.sweepSurvey(site).ok, false);
    }
    for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
    play(g, g.ship.travelPlan.daysRemaining);
    assert.equal(g.ship.location, to);
  };
  assert.equal(g.longRoadAction('reply', 'flagship').ok, false);
  assert.ok(g.longRoadAction('open').ok);
  const navigator = g.getBestCrew('navigation');
  assert.ok(g.crewTraining('flagship', g.company.crew.indexOf(navigator), 'enroll').ok);
  play(g, TRAINING_PORTS['quorum-radio'].days);
  assert.equal(navigator.career.courses, 1);
  sail('signal-steps', 'quorum-gap');
  assert.equal(g.getLongRoadView().ready, false);
  sail('dawn-gauge');
  sail('lantern-vault');
  sail('far-berth');
  sail('ninefold-signal', 'nine-receipts');
  assert.ok(navigator.career.credentials['quorum-radio'].awarded);
  const back = roundTrip(g);
  assert.ok(back.getLongRoadView().ready);
  assert.ok(back.getLongRoadView().ships.some(({ id }) => id === 'flagship'));
  const cash = back.company.cash;
  assert.ok(back.longRoadAction('reply', 'flagship').ok);
  assert.equal(back.company.cash, cash - LONG_ROAD.fee);
  assert.equal(back.longRoadAction('reply', 'flagship').ok, false);
  const response = roundTrip(back);
  assert.equal(response.getLongRoadView().reply.ship, response.ship.name);
  assert.equal(response.getLongRoadView().resolution, null);
  const standing = response.standingAt('quorum-radio');
  assert.ok(response.longRoadAction('resolve', 'chart').ok);
  assert.ok(response.standingAt('quorum-radio') > standing);
  assert.equal(response.longRoadAction('resolve', 'archive').ok, false);
  assert.equal(roundTrip(response).getLongRoadView().resolution.choice, 'chart');
  assert.deepEqual(fleetInvariants(response), []);
});

test('LRD2 a fleet survey can carry the case and a distant operator can answer from the relay port', () => {
  const g = newLongRoadGame();
  const [entry] = g.fleet;
  assert.ok(g.longRoadAction('open').ok);
  const view = g.fleetView(entry);
  const work = (from, to, result) => recordSurveyJob(g, view, { origin: from, destination: to, type: 'Survey' }, result, Course.lanePlaces(from, to));
  work('signal-steps', 'quorum-radio', 'SUCCESS');
  work('far-berth', 'ninefold-signal', 'FAILURE');
  assert.equal(g.getLongRoadView().ready, false);
  work('far-berth', 'ninefold-signal', 'SUCCESS');
  assert.ok(g.getLongRoadView().ready);
  assert.equal(g.getLongRoadView().signals.filter(({ sample }) => sample).length, 2);
  assert.equal(g.longRoadAction('reply', entry.id).ok, false);
  entry.ship.location = 'ninefold-signal';
  assert.ok(g.longRoadAction('reply', entry.id).ok);
  assert.equal(g.ship.location, 'quorum-radio');
  assert.equal(g.longRoad.reply.ship, entry.ship.name);
  const observer = entry.crew.find(({ name }) => name === g.longRoad.reply.observer);
  assert.ok(observer.career.service.some(({ detail }) => detail.includes('Established contact')));
  assert.ok(g.longRoadAction('resolve', 'archive').ok);
  assert.equal(roundTrip(g).getLongRoadView().resolution.choice, 'archive');
});

test('ACA1 every settled sector has a school and every school has a charter office with shore berths', () => {
  const regions = new Set(Object.keys(TRAINING_PORTS).map((port) => systemById[port].region));
  assert.deepEqual([...regions].sort(), Object.values(REGIONS).filter(({ wild }) => !wild).map(({ id }) => id).sort());
  assert.deepEqual(Object.keys(COMPANY_HQ_SITES).sort(), Object.keys(TRAINING_PORTS).sort());
  for (const [port, school] of Object.entries(TRAINING_PORTS)) {
    assert.ok(STATION_DECKS[port], school.name);
    assert.ok(COMPANY_HQ_SITES[port].berths > 0);
    assert.ok(CREDENTIALS[port].jobs.length > 0);
  }
  assert.ok(CAMPUS_DECKS['quorum-radio'].stops.some(({ id, room }) => id === 'training' && room === TRAINING_PORTS['quorum-radio'].name));
  const g = newTestGame();
  assert.equal(searchMap(g, 'Cairn Transit Watch School', 'school').total, 0);
  assert.ok(searchMap(g, 'Quorum Receiver School', 'school').results.some(({ port }) => port === 'quorum-radio'));
});

test('ACA2 closing an office in financial trouble ends rent and books outstanding exit costs', () => {
  const { game: g, from, index } = newPersonnelGame();
  assert.ok(g.transferCrew(from.id, 'office', index).ok);
  const { active } = g.getCompanyOffice();
  const severance = active.payrollDay * 3;
  g.company.cash = -100000;
  const cash = g.company.cash;
  assert.ok(g.closeCompanyOffice().ok);
  assert.equal(g.company.cash, cash + active.deposit - severance);
  assert.equal(g.companyHq.active, null);
  assert.equal(g.getCompanyOffice().history[0].severance, severance);
  assert.equal(g.getCrewDepartures()[0].port, 'new-canaan');
});

test('CFR1 the cash outlook schedules office rent and the last loan bill on their actual dates', () => {
  const g = newFleetCommandGame({ shipCount: 1 });
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  const office = g.getCompanyOffice().active;
  g.loan.nextDueDay = g.day + 2;
  g.loan.balance = 900;
  const before = strip(g.toSave());
  const outlook = g.getCashProjection();
  assert.equal(outlook.rows.length, 14);
  assert.deepEqual(strip(g.toSave()), before);
  const bill = outlook.rows.find(({ day }) => day === g.loan.nextDueDay);
  assert.equal(bill.loan, 900 + Math.round(900 * (g.loan.apr / 52)));
  assert.equal(outlook.rows.filter(({ loan }) => loan > 0).length, 1);
  assert.equal(outlook.rows.find(({ day }) => day === office.nextRent).rent, office.weeklyRent);
  assert.equal(outlook.total, outlook.rows.reduce((sum, row) => sum + row.wages + row.dockFees + row.loan + row.rent, 0));
  const loanDay = g.loan.nextDueDay;
  play(g, 2);
  assert.equal(g.ledger[loanDay].loan, bill.loan);
  assert.equal(g.loan.balance, 0);
});

test('CFR2 an optional cash reserve stops a new autonomous convoy and keeps the offer playable', () => {
  let { game: g, cargo, escort, id } = newFormationTrainingGame();
  cargo.ship.fuel = 0;
  escort.ship.fuel = 0;
  assert.ok(g.setCashReserveDays(14).ok);
  g.company.cash = g.getCashProjection(14).total + 50;
  assert.ok(g.fleetCommandAction('group-dispatch', id, g.ship.location, 'sector').ok);
  g = roundTrip(g);
  play(g, 2);
  assert.equal(g.cashReserveDays, 14);
  assert.equal(g.fleetCommand.groups[0].run, null);
  const quote = g.getFleetCommandView().groups[0].offers.find((offer) => offer.waitingForReserve && !offer.blocker);
  assert.ok(quote);
  assert.ok(g.fleetCommandAction('group-job', id, quote.to).ok);
  assert.equal(g.fleetCommand.groups[0].run.job.automatic, false);
  assert.equal(g.fleetCommand.groups[0].run.to, quote.to);
  assert.equal(g.cashReserveDays, 14);
});

test('CFR3 a solo captain holds fuel purchases for the reserve while a specific owner approval can launch', () => {
  const g = newFleetCommandGame({ shipCount: 2, seed: 1729 });
  const [entry] = g.fleet;
  entry.ship.fuel = 0;
  assert.ok(g.setFleetOrder(entry.id, 'hold', false).ok);
  assert.ok(g.setFleetOrder(entry.id, 'authority', 'independent').ok);
  assert.ok(g.setCashReserveDays(7).ok);
  g.company.cash = g.getCashProjection(7).total + 10;
  let serial = 9000;
  g.contractBoard.generateContract = () => ({
    id: 'CT-' + serial++, type: 'Freight', origin: 'new-canaan', destination: 'arclight-yard',
    expiryDay: g.day + 5, durationDays: 3, risk: 15, payout: 19000, cargoUnits: 12, requiredCrewMinimum: 1, requires: {}
  });
  play(g, 1);
  assert.equal(entry.ship.travelPlan, null);
  assert.equal(entry.ship.fuel, 0);
  assert.ok(entry.reports.some((report) => report.includes('company cash reserve')));
  assert.ok(g.setFleetOrder(entry.id, 'authority', 'approval').ok);
  play(g, 1);
  const available = g.getShipJobOffers(entry.id).find(({ blocker }) => !blocker);
  assert.ok(available);
  assert.ok(g.fleetCommandAction('ship-job', entry.id, available.contract.id).ok);
  assert.equal(entry.ship.travelPlan.to, 'arclight-yard');
  assert.equal(g.cashReserveDays, 7);
});


test('LC1 the chart finds staffed rooms by destination, services and attendant without leaking contacts', () => {
  const g = newTestGame();
  const school = searchMap(g, 'Quorum Receiver School', 'services').results.find(({ port }) => port === 'quorum-radio');
  assert.equal(school.facility, 'training');
  assert.equal(school.note, 'Tobin Lindqvist');
  assert.ok(searchMap(g, 'Hollow Drift canteen', 'services').results.some(({ port, facility }) => port === 'hollow-drift' && facility === 'bar'));
  assert.equal(searchMap(g, 'Cairn Transit Watch School', 'services').total, 0);
  assert.equal(searchMap(g, 'Cold Thread', 'live').total, 0);
});

test('LC2 live chart reads distress and booked freight as the real state changes', () => {
  let g = newDemandGame();
  assert.ok(searchMap(g, 'Vesta freight', 'live').results.some(({ note }) => note.includes('open through day')));
  const pass = g.passDemandTender('vesta');
  assert.ok(pass.ok, pass.message);
  const { carrier } = g.demand.vesta.tender;
  const before = strip(g.toSave());
  assert.ok(searchMap(g, carrier, 'live').results.some(({ note }) => note.includes('underway')));
  assert.deepEqual(strip(g.toSave()), before, 'search does not advance time, spend Tallies, or change the save');
  g = roundTrip(g);
  for (let i = 0; i < 12 && !g.demand.vesta.receipt; i++) play(g, 1);
  assert.ok(searchMap(g, 'Vesta freight', 'live').results.some(({ note, label }) => label.includes('report') && note.includes(carrier)));
  const { game } = newPublicDistressGame({ policy: 'ask' });
  play(game, 1);
  const [call] = game.getPublicDistressView();
  assert.ok(searchMap(game, call.ship, 'live').results.some(({ note }) => note.includes('Response window closes')));
});

test('LC3 the chart follows actual Windlass shipments and Bellows market receipts', () => {
  const g = newTestGame();
  g.ship.location = CINDER_CHAIN.legs.ore.from;
  assert.ok(g.passSupplyChain(g.getSupplyChainView().offer.contract.id).ok);
  g.day = g.supplyChain.current.readyDay;
  runSupplyChainDay(g);
  g.day += CINDER_CHAIN.smeltDays;
  runSupplyChainDay(g);
  assert.ok(g.passSupplyChain(g.getSupplyChainView().offer.contract.id).ok);
  assert.ok(searchMap(g, 'Windlass rolled plates', 'live').results.some(({ note }) => note.includes('Windlass Freight underway')));
  g.day = g.supplyChain.current.readyDay;
  runSupplyChainDay(g);
  const { results } = searchMap(roundTrip(g), 'Cinder batch', 'live');
  assert.ok(results.some(({ note }) => note.includes('Windlass Freight · 24 units delivered')));
  assert.ok(results.some(({ note }) => note.includes('48 machine parts stocked')));
});


function rescuePair() {
  const { game, helper, shipIds: [escort, support] } = newPublicDistressGame();
  assert.ok(game.fleetCommandAction('order', helper, 'role', 'escort', escort).ok);
  assert.ok(game.fleetCommandAction('order', helper, 'role', 'support', support).ok);
  play(game, 1);
  return { game, helper, escort, support, call: game.publicDistress.calls[0] };
}

test('RT1 a rescue assigns actual tow and guard duties once and saves both crews’ service', () => {
  const { game, helper, escort, support, call } = rescuePair();
  call.kind = 'drive';
  assert.ok(game.fleetCommandAction('public-distress', call.id, 'approve', helper).ok);
  play(game, call.assistance.eta - game.day);
  assert.equal(call.outcome, 'rescued');
  assert.deepEqual(call.assistance.ships.map(({ id, duty }) => [id, duty]), [[support, 'tow'], [escort, 'guard']]);
  assert.equal(game.getPatrolSafety('reach').rescues, 1);
  const saved = roundTrip(game);
  const report = saved.getPublicDistressView().find(({ id }) => id === call.id);
  assert.deepEqual(report.assistance.ships, call.assistance.ships);
  for (const { id, duty, specialist } of report.assistance.ships) {
    const person = saved.getFleetShip(id).crew.find(({ name }) => name === specialist);
    assert.ok(person.career.service.some(({ detail }) => detail.includes(call.ship)));
    assert.ok(person.career.xp.some(({ source }) => source === (duty === 'tow' ? 'Public rescue' : 'Rescue support')));
  }
  const commander = saved.getFleetShip(support).ship.captain;
  const trust = captainRecord(commander).trust;
  assert.ok(saved.fleetCommandAction('captain-review', support, 'backed').ok);
  assert.equal(captainRecord(commander).trust, Math.min(100, trust + 4));
  assert.ok(!saved.fleetCommandAction('captain-review', support, 'backed').ok);
  assert.deepEqual(fleetInvariants(saved), []);
});

test('RT2 relief ship crew boundaries rule out combat and still let other ships protect the caller', () => {
  const { game, helper, escort, support, call } = rescuePair();
  call.kind = 'raiders';
  const escortEntry = game.getFleetShip(escort);
  const supportEntry = game.getFleetShip(support);
  escortEntry.crew[0].civilDutiesThrough = game.day + 10;
  supportEntry.ship.compartments.weaponsBay = 94;
  assert.ok(game.fleetCommandAction('public-distress', call.id, 'approve', helper).ok);
  play(game, call.assistance.eta - game.day);
  assert.equal(call.outcome, 'rescued');
  assert.deepEqual(call.assistance.ships.map(({ id, duty }) => [id, duty]), [[support, 'screen']]);
  assert.ok(escortEntry.crew.every((person) => !person.career.service.some(({ detail }) => detail.includes(call.ship))));
  assert.equal(game.getPatrolSafety('reach').rescues, 1);
});


test('LD1 a one-time deferral shifts the scheduled bill and capitalizes only the quoted cost', () => {
  const g = newTestGame();
  assert.ok(!g.deferLoanPayment().ok);
  g.day = g.loan.nextDueDay - 1;
  g.company.cash = 900;
  g.loan.strikes = 2;
  const quote = g.getLoanDeferral();
  const balance = g.loan.balance;
  const interestTotal = g.loan.interestTotal;
  assert.ok(!quote.blocker);
  assert.ok(g.buildAlerts().some(({ message }) => message.includes('one-week deferral')));
  assert.ok(g.deferLoanPayment().ok);
  assert.equal(g.company.cash, 900);
  assert.equal(g.loan.balance, balance + quote.fee + quote.interest);
  assert.equal(g.loan.interestTotal, interestTotal + quote.interest);
  assert.equal(g.loan.nextDueDay, quote.resumedOn);
  assert.equal(g.loan.strikes, 2);
  assert.ok(!g.deferLoanPayment().ok);
  const loaded = roundTrip(g);
  const rows = loaded.getCashProjection().rows;
  assert.equal(rows.find(({ day }) => day === quote.nextDue).loan, 0);
  assert.equal(rows.find(({ day }) => day === quote.resumedOn).loan, quote.payment);
  loaded.day = quote.nextDue;
  loaded.processLoan();
  assert.equal(loaded.loan.paymentsMade, 0);
  assert.equal(loaded.loan.strikes, 2);
  loaded.day = quote.resumedOn;
  loaded.company.cash = 0;
  loaded.processLoan();
  assert.equal(loaded.endReason, null);
  assert.ok(loaded.getDebtRecovery().active);
});

test('LD2 refinancing retains the company deferral and valid old saves can still request one', () => {
  const g = atYardWithCash(60000);
  g.loan.balance = 40000;
  g.day = g.loan.nextDueDay - 2;
  const old = roundTrip(g);
  assert.ok(!old.getLoanDeferral().blocker);
  assert.ok(old.deferLoanPayment().ok);
  const used = { ...old.loan.deferral };
  assert.ok(old.buyUsedShip(old.getShipMarket()[0].id, true).ok);
  const upgraded = roundTrip(old);
  assert.deepEqual(upgraded.loan.deferral, used);
  assert.match(upgraded.getLoanDeferral().blocker, /already used/);
  const invalid = upgraded.toSave();
  invalid.loan.deferral.fee = -1;
  assert.ok(validateSave(invalid).repairs.some((line) => line.includes('deferral')));
});


test('LD3 exact dockside fuel purchases stay within the requested amount and charge its local price', () => {
  const g = newTestGame();
  const price = g.fuelPriceAt(g.ship.location);
  g.company.cash = price * 11;
  const fuel = g.ship.fuel;
  assert.ok(!g.refuel(1.5).ok);
  assert.ok(!g.refuel(12).ok);
  assert.equal(g.ship.fuel, fuel);
  assert.equal(g.company.cash, price * 11);
  assert.ok(g.refuel(4).ok);
  assert.equal(g.ship.fuel, fuel + 4);
  assert.equal(g.company.cash, price * 7);
  assert.equal(g.ledger[g.day].fuel, price * 4);
  assert.ok(g.refuel().ok);
  assert.equal(g.ship.fuel, fuel + 11, 'normal refuelling still purchases available stock');
  assert.equal(g.company.cash, 0);
});


function defaultAt(g, port) {
  g.ship.location = port;
  g.day = Math.max(g.day, g.loan.nextDueDay);
  g.loan.nextDueDay = g.day;
  g.loan.strikes = DIFFICULTIES[g.difficulty].strikeLimit - 1;
  g.company.cash = 0;
  g.processLoan();
  assert.ok(g.getDebtRecovery().active);
  return g;
}

test('DB1 a defaulted ship can take a real shadow tender and keep sailing after reload', () => {
  const g = defaultAt(newTestGame(), 'hollow-drift');
  assert.ok(searchMap(g, 'smuggling Hollow Drift', 'recovery').results.some(({ port }) => port === 'hollow-drift'));
  const job = g.contractBoard.contracts.find((job) => job.shadowBroker);
  assert.equal(job.type, 'Smuggling');
  assert.equal(job.destination, 'blackline-expanse');
  assert.ok(g.acceptContract(job.id).ok);
  assert.equal(g.ship.travelPlan.to, job.destination);
  const saved = roundTrip(g);
  assert.equal(saved.ship.activeContract.shadowBroker, 'The Second Shift');
  play(saved, 4);
  assert.equal(saved.ship.location, 'blackline-expanse');
  assert.ok(saved.getDebtRecovery().active);
  assert.ok(saved.contractBoard.contracts.some((job) => job.shadowBroker === 'Raft Exchange'));
});

test('DB2 a port impounds real hulls after the notice and a bribe buys temporary release', () => {
  const g = defaultAt(newTestGame(), 'kejik-gate');
  assert.equal(g.getDebtRecovery().holds.length, 0);
  g.day += 2;
  g.inspectRecoveryHull('flagship', g.ship);
  g.company.cash = 6000;
  const loaded = roundTrip(g);
  assert.match(loaded.travel('hollow-drift').message, /impounded/i);
  const { bribe } = loaded.getDebtRecovery().holds[0];
  const loan = loaded.loan.balance;
  const cash = loaded.company.cash;
  assert.ok(loaded.debtAction('bribe', 'flagship').ok);
  assert.equal(loaded.company.cash, cash - bribe);
  assert.equal(loaded.loan.balance, loan);
  assert.ok(loaded.heat > 0);
  assert.equal(loaded.getDebtRecovery().holds.length, 0);
  assert.ok(!loaded.debtAction('bribe', 'flagship').ok);
  assert.ok(roundTrip(loaded).travel('hollow-drift').ok);
  loaded.day += 4;
  assert.match(loaded.travel('hollow-drift').message, /impounded/i);
});

test('DB3 a strict recovery desk refuses a bribe and a paid settlement releases every held ship', () => {
  const g = defaultAt(newFleetCommandGame({ shipCount: 2 }), 'new-canaan');
  g.day += 2;
  const [entry] = g.fleet;
  entry.ship.location = g.ship.location;
  g.inspectRecoveryHull(entry.id, entry.ship);
  g.inspectRecoveryHull('flagship', g.ship);
  assert.equal(g.getDebtRecovery().holds.length, 2);
  const before = g.loan.balance;
  const cure = g.getDebtRecovery().cure;
  g.company.cash = cure + 3;
  assert.match(g.debtAction('bribe', 'flagship').message, /refuses/);
  assert.ok(g.debtAction('settle').ok);
  assert.equal(g.loan.balance, before - cure);
  assert.equal(g.company.cash, 3);
  assert.equal(g.loan.nextDueDay, g.day + 7);
  assert.equal(g.getDebtRecovery().active, false);
  assert.equal(g.getDebtRecovery().holds.length, 0);
  assert.deepEqual(fleetInvariants(roundTrip(g)), []);
});

test('DB4 a yard sale pays protected wage claims and credits the loan exactly once', () => {
  const g = defaultAt(newFleetCommandGame({ shipCount: 2 }), 'new-canaan');
  const [entry] = g.fleet;
  const person = g.company.crew.find(({ isFounder }) => !isFounder);
  payCurrentWages(g, [{ person, wage: 420 }]);
  g.company.cash = -2300;
  const balance = g.loan.balance;
  const quote = g.getFleetSaleQuote(entry);
  assert.ok(!quote.blocker);
  assert.equal(quote.forWages, 420);
  assert.ok(g.sellFleetShip(entry.id).ok);
  assert.equal(g.loan.balance, balance - quote.toLender);
  assert.equal(g.company.cash, -2300 + quote.cash);
  assert.equal(g.getWageArrears().total, 0);
  assert.ok(!g.sellFleetShip(entry.id).ok);
});

test('DB5 surrender credits an auxiliary or transfers command to a docked replacement', () => {
  const g = defaultAt(newFleetCommandGame({ shipCount: 3 }), 'new-canaan');
  g.loan.balance = 900000;
  const [first, second] = g.fleet;
  const quote = g.getFleetSaleQuote(second, { surrender: true });
  const founder = g.founder;
  assert.ok(g.debtAction('surrender', second.id).ok);
  assert.equal(g.loan.balance, 900000 - quote.toLender);
  assert.equal(g.getFleetShip(second.id), null);
  const replacement = g.getFlagshipSurrenderQuote();
  assert.ok(replacement.replacements.some(({ id }) => id === first.id));
  assert.ok(g.debtAction('surrender', 'flagship', first.id).ok);
  assert.equal(g.ship.name, first.ship.name);
  assert.equal(g.founder, founder);
  assert.equal(g.fleet.length, 0);
  assert.equal(g.loan.balance, 900000 - quote.toLender - replacement.toLender);
  const loaded = roundTrip(g);
  assert.ok(loaded.getDebtRecovery().active);
  assert.equal(loaded.debtRecovery.surrendered, 2);
  assert.deepEqual(fleetInvariants(loaded), []);
});

test('DB6 unpaid wages follow each crew member and former crew keep their claim', () => {
  const g = newTestGame();
  const [impatient, loyal] = g.company.crew.filter(({ isFounder }) => !isFounder);
  impatient.loyalty = 25;
  loyal.loyalty = 95;
  g.company.cash = 80;
  assert.equal(payCurrentWages(g, [{ person: impatient, wage: 100 }, { person: loyal, wage: 100 }]), 80);
  assert.equal(g.getWageArrears().total, 120);
  for (let i = 0; i < 6; i++) {
    g.day++;
    updateWagePressure(g, impatient);
    updateWagePressure(g, loyal);
  }
  assert.ok(impatient.wageArrears.notice <= g.day);
  assert.equal(loyal.wageArrears.notice, null);
  g.finishFlagshipDepartures();
  assert.ok(g.company.crew.includes(loyal));
  assert.ok(!g.company.crew.includes(impatient));
  const loaded = roundTrip(g);
  assert.ok(loaded.getWageArrears().claims.some((claim) => claim.name === impatient.name && claim.former));
  loaded.company.cash = 120;
  assert.ok(loaded.debtAction('wages').ok);
  assert.equal(loaded.getWageArrears().total, 0);
});

test('DB7 a captain with unpaid collaborators can take a ship while a loyal hand stays', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  const [entry] = g.fleet;
  const port = 'hollow-drift';
  g.ship.location = entry.ship.location = port;
  g.day = 20;
  assert.ok(g.setFleetOrder(entry.id, 'authority', 'independent').ok);
  const captain = entry.ship.captain;
  captainRecord(captain).trust = 20;
  captainRecord(captain).since = 1;
  g.generateRecruitmentPool();
  const recruit = g.company.availableCrew.findIndex((person) => !person.characterId);
  assert.ok(g.hireToFleet(entry.id, recruit).ok);
  const holdout = entry.crew.at(-1);
  assert.ok(entry.crew.length > entry.ship.minCrew);
  for (const person of entry.crew) {
    person.loyalty = person === holdout ? 90 : 30;
    person.wageArrears = { owed: 320, since: 14, notice: person === holdout ? null : 20 };
  }
  g.rng.int = (min) => min;
  assert.ok(maybeStealShip(g, entry));
  assert.ok(g.company.crew.includes(holdout));
  assert.equal(g.getFleetShip(entry.id), null);
  assert.equal(g.shipRecovery[0].captain, captain.name);
  const loaded = roundTrip(g);
  assert.ok(loaded.getWageArrears().claims.some(({ name, former }) => name === captain.name && former));
  assert.ok(loaded.getWageArrears().claims.some(({ name, former }) => name === holdout.name && !former));
});

test('DB8 an older repossessed save loads as an open recovery case with a departure window', () => {
  const g = newTestGame();
  g.status = 'lost';
  g.endReason = 'repossessed';
  g.loan.strikes = DIFFICULTIES[g.difficulty].strikeLimit;
  const loaded = roundTrip(g);
  assert.equal(loaded.isOver, false);
  assert.equal(loaded.getDebtRecovery().enforceOn, loaded.day + 2);
  assert.ok(loaded.travel('arclight-yard').ok);
});


test('DB9 severance becomes a former crew claim when surrender proceeds cover only the loan', () => {
  const g = defaultAt(newFleetCommandGame({ shipCount: 2 }), 'arclight-yard');
  const [entry] = g.fleet;
  entry.ship.location = 'new-canaan';
  const quote = g.getFleetSaleQuote(entry, { surrender: true });
  assert.ok(quote.severance > 0);
  assert.equal(quote.severancePaid, 0);
  assert.equal(quote.unpaidSeverance, quote.severance);
  assert.ok(g.debtAction('surrender', entry.id).ok);
  assert.equal(g.company.cash, 0);
  assert.equal(roundTrip(g).getWageArrears().total, quote.severance);
});


test('DB10 sustained overdraft on a secured loan opens recovery while leaving the ship in play', () => {
  const g = newTestGame();
  g.loan.nextDueDay = 9999;
  g.company.cash = -DIFFICULTIES.normal.creditLimit - 1;
  play(g, 7);
  assert.ok(g.getDebtRecovery().active);
  assert.equal(g.getDebtRecovery().opened, g.day);
  assert.equal(g.loan.strikes, 0);
  assert.equal(g.isOver, false);
  play(g, 7);
  assert.equal(g.isOver, false);
  g.company.cash = g.getDebtRecovery().cure;
  assert.ok(g.debtAction('settle').ok);
  assert.equal(g.loan.strikes, 0);
});

test('DB11 an impounded skiff must be released before its carrier can berth it', () => {
  const g = newHangarGame();
  g.ship.location = 'arclight-yard';
  assert.ok(g.fleetCommandAction('unberth-skiff').ok);
  const [skiff] = g.fleet;
  Object.assign(g.loan, { principal: 26000, balance: 26000, weeklyPayment: 400, apr: 0.08, paidOffDay: null });
  defaultAt(g, 'arclight-yard');
  g.day += 2;
  g.inspectRecoveryHull(skiff.id, skiff.ship);
  assert.match(g.fleetCommandAction('berth-skiff').message, /impounded/i);
  assert.equal(g.getHangarView().state, 'deployed');
  g.company.cash = 5000;
  assert.ok(g.debtAction('bribe', skiff.id).ok);
  assert.ok(g.fleetCommandAction('berth-skiff').ok);
  assert.equal(g.getHangarView().state, 'berthed');
  assert.equal(g.debtRecovery.releases[skiff.id], undefined);
  assert.deepEqual(fleetInvariants(roundTrip(g)), []);
});

test('ER1 regular service can be earned while a Classic loan is current', () => {
  const { g, e } = fleetGame();
  g.reputation = 70;
  assert.match(g.getServiceView().blocker, /Prove the lane/);
  g.serviceBook.trials = Array(SERVICE_ROUTE.trialsAgainstIncumbent).fill(true);
  assert.equal(g.status, 'playing');
  assert.ok(g.loan.balance > 0);
  assert.ok(g.bidForService(e.id, 'discount').ok);
  assert.equal(g.serviceBook.active.entryId, e.id);
  assert.deepEqual(fleetInvariants(roundTrip(g)), []);
});

test('ER2 unberth the original skiff, promote a partner, and operate a medical packet term', () => {
  const g = newHangarGame();
  g.ship.location = 'new-canaan';
  g.reputation = 75;
  g.serviceBook.trials = Array(SERVICE_ROUTE.trialsAgainstIncumbent).fill(true);
  assert.ok(g.fleetCommandAction('unberth-skiff').ok);
  const e = g.fleet[0];
  const partner = g.company.crew.find((person) => person.isPartner);
  const cash = g.company.cash;
  assert.ok(g.appointRouteCaptain(e.id, partner.name).ok);
  assert.equal(g.company.cash, cash);
  assert.equal(e.ship.captain, partner);
  assert.ok(e.ship.captain.captainRecord.memories.some((note) => /first command/.test(note)));
  assert.match(g.getServiceView().candidates[0].terms.find((t) => t.key === 'discount').blocker, /60 free cargo/);
  assert.ok(g.bidForService(e.id, 'packet').ok);
  g.setFleetOrder(e.id, 'calls', 'captain');
  for (let i = 0; i < 50 && g.serviceBook.active; i += 1) play(g, 1);
  const term = g.serviceBook.lastTerm;
  assert.equal(term.ship, e.ship.name);
  assert.equal(term.captain, partner.name);
  assert.equal(e.orders.hold, true);
  const accounts = serviceAccounts(term);
  assert.equal(accounts.margin, accounts.freight - accounts.costs);
  assert.ok(accounts.freight > 0 && accounts.payroll > 0);
  assert.deepEqual(roundTrip(g).serviceBook.lastTerm, term);
});

test('ER3 the Bridge promotion leaves a fit flagship watch and never charges a signing fee', () => {
  const { g, e } = fleetGame({ crewIt: false });
  const hand = g.activeCrew().find((person) => !person.isFounder);
  for (const person of g.activeCrew().slice(g.ship.minCrew)) person.injuredDays = 2;
  const cash = g.company.cash;
  assert.ok(!g.appointRouteCaptain(e.id, hand.name).ok);
  assert.equal(g.company.cash, cash);
  g.company.crew.forEach((person) => { person.injuredDays = 0; });
  assert.ok(g.appointRouteCaptain(e.id, hand.name).ok);
  assert.equal(g.company.cash, cash);
  assert.equal(e.ship.captain, hand);
});

test('ER4 advanced fittings require both relationships or a finite shadow import', () => {
  const g = newTestGame();
  g.company.cash = 150000;
  const id = 'tideglass-receiver';
  g.ship.location = 'kejik-gate';
  assert.match(g.getModuleBlocker(id), /Kejik Gate standing 60/);
  g.reach.stations['kejik-gate'].standing = 65;
  assert.match(g.getModuleBlocker(id), /Union standing 55/);
  g.factions.standing.union = 59;
  assert.equal(g.getModuleBlocker(id), null);
  g.ship.location = 'blackline-expanse';
  const price = g.getModuleOffer(id).price;
  const cash = g.company.cash;
  assert.ok(g.buyModule(id).ok);
  assert.equal(g.company.cash, cash - price);
  assert.ok(g.heat > 0);
  g.ship.location = 'arclight-yard';
  assert.ok(g.sellModule(id).ok);
  const loaded = roundTrip(g);
  loaded.ship.location = 'blackline-expanse';
  assert.match(loaded.getModuleBlocker(id), /another unit on day/);
  assert.ok(!loaded.buyModule(id).ok);
  loaded.day += 21;
  assert.equal(loaded.getModuleBlocker(id), null);
});

test('ER5 a fleet refit uses the owned hull’s slots and supports mining', () => {
  const { g, e } = fleetGame();
  g.ship.location = e.ship.location = 'halvorsen-deep';
  g.reach.stations['halvorsen-deep'].standing = 66;
  g.factions.standing.consortium = 64;
  const id = 'halvorsen-recovery-rig';
  assert.ok(g.fleetModuleAction('install', e.id, id).ok);
  assert.ok(g.fleet[0].ship.modules.includes(id));
  assert.ok(!g.hasModule(id));
  assert.ok(g.fleetView(e).mod('success_Mining') > 0);
  e.ship.location = 'arclight-yard';
  assert.ok(!g.fleetModuleAction('sell', e.id, id).ok);
  g.ship.location = 'arclight-yard';
  assert.ok(g.fleetModuleAction('sell', e.id, id).ok);
});

test('ER6 a reliable packet pilot can bid before proving the incumbent bulk run', () => {
  const { g, e } = fleetGame();
  g.reputation = 80;
  g.serviceBook.trials = [true, false, true, true];
  const view = g.getServiceView();
  assert.equal(view.trial.qualified, false);
  assert.equal(view.trial.packetQualified, true);
  assert.ok(!g.bidForService(e.id, 'discount').ok);
  assert.ok(g.bidForService(e.id, 'packet').ok);
  assert.equal(g.serviceBook.active.terms, 'packet');
});

function miningGame({ fleet = false } = {}) {
  const g = fleet ? newFleetCommandGame({ shipCount: 2 }) : newTestGame();
  g.day = 8;
  g.ship.location = 'ember-wells';
  g.ship.modules = ['mining-rig'];
  g.ship.fuel = g.getFuelCapacity();
  g.company.cash = 50000;
  const entry = g.fleet[0];
  if (entry) {
    entry.ship.location = 'ember-wells';
    entry.ship.modules = ['mining-rig'];
    entry.orders.calls = 'captain';
  }
  return g;
}

function mineEmber(g) {
  assert.ok(!g.miningAction('claim', 'ember').ok);
  assert.ok(g.miningAction('survey', 'ember').ok);
  assert.ok(!g.miningAction('claim', 'ember').ok);
  g.day += 1;
  assert.ok(g.miningAction('claim', 'ember').ok);
}

test('MX1 every prospect has a regional buyer and surveyed reserves are finite and saved', () => {
  const regions = new Set();
  for (const field of Object.values(ORE_FIELDS)) {
    assert.ok(ORE_REFINERIES[field.refinery]);
    assert.equal(systemById[field.port].region, systemById[field.refinery].region);
    regions.add(systemById[field.port].region);
  }
  assert.ok(regions.size >= 10);
  const g = miningGame();
  mineEmber(g);
  assert.match(g.miningAction('claim', 'ember').message, /already/);
  const loaded = roundTrip(g);
  assert.equal(loaded.getMiningView().find(({ id }) => id === 'ember').remaining, ORE_FIELDS.ember.reserve);
  assert.equal(loaded.mining.claims.ember.setup, 1260);
});

test('MX2 a flagship can cut, load, sell and supply the refinery by hand', () => {
  const g = miningGame();
  mineEmber(g);
  assert.ok(g.miningAction('cut', 'ember').ok);
  assert.match(g.getLaunchBlocker(0), /extraction shift/);
  g.day += 2;
  Mining.miningDay(g);
  assert.ok(g.miningAction('load', 'ember').ok);
  const qty = g.getMiningCargo();
  assert.ok(qty > 0);
  assert.equal(g.getMarketView().used, qty);
  const save = roundTrip(g);
  assert.equal(save.getMiningCargo(), qty);
  assert.ok(!save.miningAction('sell', 'ember').ok);
  save.ship.location = 'tern-kilns';
  const currentStock = save.market.stations['tern-kilns'].metals.stock;
  assert.ok(save.miningAction('sell', 'ember').ok);
  const kiln = save.mining.kilns['tern-kilns'];
  assert.equal(kiln.feed, qty);
  assert.equal(save.getMiningCargo(), 0);
  const paid = save.mining.claims.ember.manual.receipts;
  assert.equal(kiln.cash, ORE_REFINERIES['tern-kilns'].cash - paid);
  save.day++;
  Mining.miningDay(save);
  assert.ok(kiln.feed < qty);
  assert.ok(save.market.stations['tern-kilns'].metals.stock > currentStock);
  assert.ok(!save.miningAction('sell', 'ember').ok);
});

test('MX3 a commissioned miner batches shipments, pays escort costs and survives an in-transit reload', () => {
  let g = miningGame({ fleet: true });
  mineEmber(g);
  const id = g.fleet[0].id;
  assert.ok(g.miningAction('assign', 'ember', id).ok);
  assert.ok(!g.fleetCommandAction('ship-dispatch', id, 'tern-kilns', 'hold').ok);
  assert.ok(g.miningAction('fleet-cover', 'ember').ok);
  for (let i = 0; i < 18 && !g.fleet[0].ship.travelPlan; i++) play(g, 1);
  const load = g.mining.claims.ember.assignment.cargo;
  assert.ok(load >= 100, 'the hauler batches more than one cutting shift');
  assert.ok(g.mining.claims.ember.fleet.escort > 1050);
  g = roundTrip(g);
  assert.equal(g.mining.claims.ember.assignment.cargo, load);
  for (let i = 0; i < 12 && !g.mining.claims.ember.sold; i++) play(g, 1);
  const claim = g.mining.claims.ember;
  assert.ok(claim.sold > 0 && claim.fleet.receipts > 0 && claim.fleet.payroll > 0);
  assert.ok(g.mining.kilns['tern-kilns'].received >= claim.sold);
  assert.deepEqual(Mining.miningProblems(g), []);
});

test('MX4 the same pirate interception costs ore without an escort and cannot be repeated on reload', () => {
  for (const hired of [false, true]) {
    const g = miningGame();
    mineEmber(g);
    assert.ok(g.miningAction('cut', 'ember').ok);
    g.day += 2;
    Mining.miningDay(g);
    assert.ok(g.miningAction('load', 'ember').ok);
    const qty = g.getMiningCargo();
    if (hired) assert.ok(g.miningAction('cover', 'ember').ok);
    const to = 'tern-kilns';
    const days = g.voyageDaysFor(to, g.laneDays(g.currentSystem, systemById[to]));
    const fee = hired ? g.getMiningEscortQuote(to, days).fee : 0;
    assert.ok(g.travel(to).ok);
    g.ship.travelPlan.daysRemaining = 1;
    g.rng.int = () => 10;
    Mining.checkRaid(g);
    const lost = hired ? 0 : Math.ceil(qty * 0.38);
    assert.equal(g.getMiningCargo(), qty - lost);
    assert.equal(g.mining.claims.ember.lost, lost);
    const loaded = roundTrip(g);
    loaded.rng.int = () => 10;
    Mining.checkRaid(loaded);
    assert.equal(loaded.getMiningCargo(), qty - lost);
    assert.equal(loaded.mining.claims.ember.lost, lost);
    assert.equal(loaded.mining.claims.ember.manual.escort, fee);
  }
});

test('MX5 full or insolvent refineries reject ore without paying or consuming it', () => {
  const g = miningGame();
  mineEmber(g);
  assert.ok(g.miningAction('cut', 'ember').ok);
  g.day += 2;
  Mining.miningDay(g);
  assert.ok(g.miningAction('load', 'ember').ok);
  const qty = g.getMiningCargo();
  g.ship.location = 'tern-kilns';
  g.mining.kilns['tern-kilns'] = { cash: 100000, feed: 240, orders: 0, output: 0, received: 0 };
  const cash = g.company.cash;
  assert.ok(!g.miningAction('sell', 'ember').ok);
  g.mining.kilns['tern-kilns'].feed = 0;
  g.mining.kilns['tern-kilns'].cash = 0;
  assert.ok(!g.miningAction('sell', 'ember').ok);
  assert.equal(g.company.cash, cash);
  assert.equal(g.getMiningCargo(), qty);
});

function miningConvoyGame() {
  const g = newMiningEscortGame();
  mineEmber(g);
  const [miner, escort] = g.fleet;
  assert.ok(g.miningAction('assign', 'ember', miner.id).ok);
  assert.ok(!g.miningAction('assign-escort', 'ember', miner.id).ok);
  assert.ok(g.miningAction('assign-escort', 'ember', escort.id).ok);
  return { g, miner, escort };
}

function reachMiningConvoy(g, limit = 26) {
  for (let i = 0; i < limit && !g.mining.claims.ember.assignment.convoy; i++) play(g, 1);
  assert.ok(g.mining.claims.ember.assignment.convoy, 'a real convoy departed');
}

test('MX6 a company escort rendezvouses, shares the miner’s clock and books its own expenses', () => {
  const { g, miner, escort } = miningConvoyGame();
  escort.ship.location = 'slag-hook';
  assert.ok(!g.fleetCommandAction('ship-dispatch', escort.id, 'tern-kilns', 'hold').ok);
  g.fleet.reverse();
  reachMiningConvoy(g);
  assert.equal(miner.ship.travelPlan.from, 'ember-wells');
  assert.equal(escort.ship.travelPlan.from, 'ember-wells');
  assert.equal(miner.ship.travelPlan.to, escort.ship.travelPlan.to);
  assert.equal(miner.ship.travelPlan.daysRemaining, escort.ship.travelPlan.daysRemaining);
  assert.ok(!g.miningAction('release-escort', 'ember').ok);
  const loaded = roundTrip(g);
  assert.equal(loaded.getMiningAssignment(escort.id), 'ember');
  assert.equal(loaded.mining.claims.ember.assignment.escortId, escort.id);
  for (let i = 0; i < 12 && !loaded.mining.claims.ember.sold; i++) play(loaded, 1);
  const book = loaded.mining.claims.ember;
  assert.ok(book.sold > 0 && book.companyEscort.fuel > 0 && book.companyEscort.payroll > 0 && book.companyEscort.dock > 0);
  assert.equal(book.fleet.escort, 0);
  assert.ok(loaded.miningAction('release-escort', 'ember').ok);
  assert.equal(loaded.getMiningAssignment(escort.id), null);
  assert.deepEqual(Mining.miningProblems(loaded), []);
});

test('MX7 company guns intercept ore raiders and the screen damage survives reload', () => {
  const { g, miner, escort } = miningConvoyGame();
  reachMiningConvoy(g);
  const holder = g.mining.claims.ember.assignment;
  const qty = holder.cargo;
  const hull = escort.ship.integrity;
  miner.ship.travelPlan.daysRemaining = 1;
  escort.ship.travelPlan.daysRemaining = 1;
  g.rng.int = () => 18;
  Mining.checkRaid(g, miner);
  assert.equal(qty, holder.cargo);
  assert.ok(escort.ship.integrity < hull);
  assert.match(g.mining.claims.ember.reports[0], /Kiln Watch intercepted ore raiders/);
  const loaded = roundTrip(g);
  Mining.checkRaid(loaded, loaded.getFleetShip(miner.id));
  assert.equal(loaded.getFleetShip(escort.id).ship.integrity, escort.ship.integrity);
  assert.equal(loaded.mining.claims.ember.assignment.cargo, qty);
});

test('MX8 hired protection quotes the lane, accounts for risk and refuses unfunded departures', () => {
  const g = miningGame();
  mineEmber(g);
  assert.ok(g.miningAction('cut', 'ember').ok);
  g.day += 2;
  Mining.miningDay(g);
  assert.ok(g.miningAction('load', 'ember').ok);
  assert.ok(g.miningAction('cover', 'ember').ok);
  const to = 'tern-kilns';
  const days = g.voyageDaysFor(to, g.laneDays(g.currentSystem, systemById[to]));
  const calm = g.getMiningEscortQuote(to, days);
  assert.ok(g.getMiningEscortQuote(to, days + 1).fee > calm.fee);
  g.reach.conditions.push({ type: 'pirate-surge', station: to, until: g.day + 10 });
  const highRisk = g.getMiningEscortQuote(to, days);
  assert.ok(highRisk.chance > calm.chance && highRisk.fee > calm.fee);
  assert.ok(highRisk.fee < g.getMiningCargo() * 60, 'coverage still leaves most sale proceeds');
  g.company.cash = highRisk.fee - 1;
  assert.match(g.travel(to).message, /cannot pay/i);
  assert.equal(g.ship.travelPlan, null);
  assert.equal(g.mining.claims.ember.manual.escort, 0);
  g.company.cash += 1;
  assert.ok(g.travel(to).ok);
  assert.equal(g.company.cash, 0);
  const save = roundTrip(g);
  assert.equal(save.mining.claims.ember.manual.escort, highRisk.fee);
  assert.equal(save.mining.hand.leg.covered, true);
});

test('MX9 one mining patrol protects multiple ships, pays to scramble and can only answer once per day', () => {
  const g = newMiningPatrolGame({ miners: 2 });
  const group = g.fleetCommand.groups[0];
  const [first, second, escort] = g.fleet;
  assert.ok(g.miningAction('assign', 'ember', first.id).ok);
  assert.ok(g.miningAction('assign', 'cinders', second.id).ok);
  assert.ok(g.miningAction('buyer', 'cinders', 'tern-kilns').ok);
  assert.ok(g.fleetCommandAction('mining-watch', 'assign', 'cinder-belt', group.id).ok);
  for (let i = 0; i < 18 && !(first.ship.travelPlan && second.ship.travelPlan); i++) play(g, 1);
  assert.ok(first.ship.travelPlan && second.ship.travelPlan);
  assert.equal(escort.ship.location, 'tern-kilns');
  assert.equal(escort.ship.travelPlan, null);
  const a = g.mining.claims.ember.assignment;
  const b = g.mining.claims.cinders.assignment;
  assert.equal(a.leg.to, 'tern-kilns');
  assert.equal(b.leg.to, 'tern-kilns');
  const watch = g.mining.patrols['cinder-belt'];
  assert.ok(watch.accounts.payroll > 0 && watch.accounts.dock > 0);
  first.ship.travelPlan.daysRemaining = 1;
  second.ship.travelPlan.daysRemaining = 1;
  g.rng.int = () => 18;
  const firstLoad = a.cargo;
  const secondLoad = b.cargo;
  Mining.checkRaid(g, first);
  assert.equal(a.cargo, firstLoad);
  assert.ok(watch.accounts.fuel > 0);
  assert.equal(watch.repelled, 1);
  const saved = roundTrip(g);
  saved.rng.int = () => 18;
  Mining.checkRaid(saved, saved.getFleetShip(second.id));
  assert.ok(saved.mining.claims.cinders.assignment.cargo < secondLoad, 'the patrol has already scrambled today');
  assert.equal(saved.getMiningPatrol('cinder-belt').repelled, 1);
  assert.equal(saved.getMiningPatrol('cinder-belt').covered, 1);
  assert.equal(saved.getMiningPatrol('cinder-belt').eligible, 2);
  assert.deepEqual(Mining.miningProblems(saved), []);
});

test('MX10 watch credits only covered approaches and preserves expenses after stand-down', () => {
  const g = newMiningPatrolGame({ miners: 2 });
  const group = g.fleetCommand.groups[0];
  const [first, second] = g.fleet;
  assert.ok(g.miningAction('assign', 'ember', first.id).ok);
  assert.ok(g.miningAction('assign', 'cinders', second.id).ok);
  assert.ok(g.miningAction('buyer', 'cinders', 'tern-kilns').ok);
  assert.ok(g.fleetCommandAction('mining-watch', 'assign', 'cinder-belt', group.id).ok);
  for (let i = 0; i < 18 && !(first.ship.travelPlan && second.ship.travelPlan); i++) play(g, 1);
  const watch = g.mining.patrols['cinder-belt'];
  const claims = g.mining.claims;
  for (const [entry, claim] of [[first, claims.ember], [second, claims.cinders]]) {
    entry.ship.travelPlan.daysRemaining = 1;
    g.rng.int = () => 99;
    Mining.checkRaid(g, entry);
    assert.equal(claim.fleet.escort, 0);
  }
  assert.equal(watch.covered, 2);
  assert.equal(watch.quotes, claims.ember.assignment.leg.quote + claims.cinders.assignment.leg.quote);
  assert.equal(watch.ships.length, 2);
  assert.ok(g.fleetCommandAction('mining-watch', 'release', 'cinder-belt').ok);
  const saved = roundTrip(g);
  assert.equal(saved.getMiningPatrol('cinder-belt').active, false);
  assert.equal(saved.getMiningPatrol('cinder-belt').covered, 2);
  assert.ok(saved.getMiningPatrol('cinder-belt').costs > 0);
});

function unchartedVoyage(g, to) {
  const result = g.travel(to);
  assert.ok(result.ok, result.message);
  // Leave event outcomes to their own tests. Verify navigation and the exact supply clock.
  for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
  for (let i = 0; i < 12 && g.ship.travelPlan; i++) play(g, 1);
  assert.equal(g.ship.location, to);
  assert.equal(g.ship.travelPlan, null);
}

test('AV1 a supplied jump reveals Ashfall and a surveyed base candidate survives return and reload', () => {
  let g = newAshfallGame({ charted: false });
  assert.equal(g.travel(ASHFALL.entry).ok, false);
  g.surveyCharts.records[ASHFALL.crossing] = { filed: g.day, fixes: ['pressure-keel', 'cold-shoal']
    .map((site) => ({ day: g.day, site, observer: 'Observer', ship: g.ship.name })) };
  assert.match(g.travel(ASHFALL.entry).message, /food and .*water/);
  assert.ok(g.territoryAction('pack').ok);
  assert.ok(g.territoryAction('reserve').ok);
  assert.equal(g.getExpeditionFuelCargo(), 4);
  const packed = g.market.hold.food.qty;
  const jumped = g.day;
  assert.equal(Contacts.chartKnown(g, ASHFALL.region), false);
  unchartedVoyage(g, ASHFALL.entry);
  assert.equal(Contacts.chartKnown(g, ASHFALL.region), true);
  assert.equal(g.market.hold.food.qty, packed - (g.day - jumped));
  assert.equal(g.refuel().ok, false);
  assert.equal(g.contractBoard.contracts.length, 0);
  assert.ok(g.territoryAction('cache').ok);
  assert.equal(g.territoryAction('cache').ok, false);
  unchartedVoyage(g, ASHFALL.spring);
  assert.equal(g.territoryAction('mark').ok, false);
  assert.ok(g.territoryAction('survey').ok);
  assert.ok(g.territoryAction('mark').ok);
  assert.ok(g.territoryAction('transfer').ok);
  unchartedVoyage(g, ASHFALL.entry);
  unchartedVoyage(g, ASHFALL.staging);
  g = roundTrip(g);
  assert.equal(g.uncharted.regions[ASHFALL.region].base, ASHFALL.spring);
  assert.ok(g.navigationPins.includes(ASHFALL.spring));
  assert.ok(g.uncharted.regions[ASHFALL.region].surveyed[ASHFALL.spring]);
});

test('AV2 the rival reaches the wreck while the flagship waits and cannot be paid twice', () => {
  let g = newAshfallGame();
  play(g, 1);
  assert.ok(g.uncharted.regions[ASHFALL.region].rival && g.uncharted.regions[ASHFALL.region].rivalDue > g.day);
  g = roundTrip(g);
  play(g, g.uncharted.regions[ASHFALL.region].rivalDue - g.day);
  assert.equal(g.uncharted.regions[ASHFALL.region].wreck, 'rival');
  assert.equal(g.company.eventLog.filter((line) => line.includes('stripped the recoverable cargo')).length, 1);
  g.ship.location = ASHFALL.wreck;
  assert.equal(g.territoryAction('salvage').ok, false);
  play(g, 2);
  assert.equal(g.company.eventLog.filter((line) => line.includes('stripped the recoverable cargo')).length, 1);
});

test('AV3 a Pale Vault ambush survives reload and field repairs and paid towing use finite resources', () => {
  let g = newAshfallGame();
  assert.ok(g.territoryAction('pack').ok);
  unchartedVoyage(g, ASHFALL.entry);
  unchartedVoyage(g, ASHFALL.wreck);
  const parts = g.market.hold.parts.qty;
  g.ship.applyDamage(15);
  assert.ok(g.territoryAction('patch').ok);
  assert.equal(g.market.hold.parts.qty, parts - 2);
  assert.ok(g.territoryAction('salvage').ok);
  assert.equal(g.pendingCombat.enemy, 'raiders');
  g = roundTrip(g);
  assert.equal(g.uncharted.regions[ASHFALL.region].ambush, 'engaged');
  g.rng.int = () => 1;
  assert.equal(g.combatRound('run').outcome, 'fled');
  assert.equal(g.uncharted.regions[ASHFALL.region].wreck, 'raiders');
  assert.equal(g.territoryAction('salvage').ok, false);
  const cash = g.company.cash;
  assert.ok(g.territoryAction('tow').ok);
  assert.equal(g.company.cash, cash - ASHFALL.towFee);
  assert.equal(g.territoryAction('tow').ok, false);
  assert.equal(g.travel(ASHFALL.entry).ok, false);
  play(g, 3);
  assert.equal(g.ship.location, ASHFALL.staging);
  assert.equal(g.uncharted.regions[ASHFALL.region].tow, null);
});

test('AV4 expedition fuel falls back to the sealed tank instead of a mid-lane tanker', () => {
  const g = newAshfallGame();
  assert.ok(g.territoryAction('pack').ok);
  assert.ok(g.territoryAction('reserve').ok);
  assert.ok(g.travel(ASHFALL.entry).ok);
  g.ship.fuel = 0;
  const stored = g.uncharted.reserve;
  const burn = g.getDailyFuelBurn();
  for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
  play(g, 1);
  assert.equal(g.uncharted.reserve, stored - burn);
  assert.equal(g.ship.fuel, 0);
  g.uncharted.reserve = 0;
  play(g, 1);
  assert.equal(g.endReason, 'stranded');
});

test('AV5 each new territory supports a supplied round trip and a lasting site assessment', () => {
  for (const spec of UNCHARTED.slice(1)) {
    let g = newTerritoryGame({ territory: spec.id });
    const [candidate] = Object.keys(spec.sites);
    assert.equal(Contacts.chartKnown(g, spec.id), false);
    assert.match(g.travel(spec.entry).message, /food and .*water/);
    assert.ok(g.territoryAction('pack').ok, spec.name);
    assert.ok(g.territoryAction('reserve').ok, spec.name);
    unchartedVoyage(g, spec.entry);
    assert.equal(Contacts.chartKnown(g, spec.id), true);
    for (const { id } of UNCHARTED.filter(({ id }) => id !== spec.id)) {
      assert.equal(Contacts.chartKnown(g, id), false);
    }
    assert.equal(g.getTerritoryView().active.cache, spec.cacheFuel > 0);
    assert.equal(g.refuel().ok, false);
    assert.equal(g.contractBoard.contracts.length, 0);
    unchartedVoyage(g, candidate);
    const survey = g.territoryAction('survey');
    assert.ok(survey.ok, survey.message);
    assert.ok(g.territoryAction('mark').ok);
    assert.ok(g.navigationPins.includes(candidate));
    g.territoryAction('transfer');
    unchartedVoyage(g, spec.entry);
    unchartedVoyage(g, spec.staging);
    g = roundTrip(g);
    assert.ok(g.uncharted.regions[spec.id].returned);
    const [report] = g.getTerritoryView().candidates;
    assert.equal(report.id, candidate);
    assert.equal(report.water, spec.sites[candidate].water);
    assert.deepEqual(report.needs, spec.sites[candidate].needs);
    assert.ok(report.survey.day < g.day);
    assert.ok(report.survey.observer);
  }
});

test('AV7 every new bearing can be filed using two real sweeps on the maintained side', () => {
  for (const spec of UNCHARTED.slice(1)) {
    const g = newTerritoryGame({ territory: spec.id, charted: false });
    assert.equal(g.fileSurveyChart(spec.crossing).ok, false);
    for (const site of spec.bearing.sites.slice(0, 2)) {
      const neighbor = systemById[spec.staging].connectedSystems.find((port) =>
        !systemById[port].wild && Course.lanePlaces(spec.staging, port).includes(site));
      assert.ok(neighbor, site);
      assert.ok(g.refuel().ok || g.ship.fuel === g.getFuelCapacity());
      assert.ok(g.travel(neighbor).ok);
      assert.ok(g.sweepSurvey(site).ok, site);
      for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
      play(g, g.ship.travelPlan.daysRemaining);
      if (g.pendingEvent) play(g, 1);
      g.refuel();
      unchartedVoyage(g, spec.staging);
      if (g.pendingEvent) play(g, 1);
    }
    assert.equal(g.surveyCharts.records[spec.crossing].fixes.length, 2);
    assert.ok(g.fileSurveyChart(spec.crossing).ok);
    assert.equal(Contacts.chartKnown(g, spec.id), false);
  }
});

test('AV6 legacy Ashfall retains its dossier, stripped wreck and cargo reserve on migration', () => {
  const g = newAshfallGame();
  const save = g.toSave();
  delete save.uncharted;
  save.ashfall = {
    charted: g.day - 3, returned: g.day, reserve: 7, cacheUsed: true, wreck: 'rival',
    surveyed: { [ASHFALL.spring]: g.day - 1 }, base: ASHFALL.spring
  };
  const restored = GameSession.fromSave(save);
  const state = restored.uncharted.regions[ASHFALL.region];
  assert.equal(state.wreck, 'rival');
  assert.equal(state.returned, g.day);
  assert.equal(state.cacheUsed, true);
  assert.equal(restored.getExpeditionFuelCargo(), 2);
  const [report] = restored.getTerritoryView().candidates;
  assert.equal(report.id, ASHFALL.spring);
  assert.equal(report.survey.day, g.day - 1);
  assert.equal(report.water, 'Buried ice');
  for (const { id } of UNCHARTED.slice(1)) assert.equal(Contacts.chartKnown(restored, id), false);
});

test('PV1 Pivot opens after a real first arrival, and passed freight reserves funds and replenishes stock after reload', () => {
  const { id, to, from, chart, qty, good, draw } = PIVOT_SUPPLY;
  let g = newTerritoryGame({ territory: chart });
  const route = () => g.getDemandView().find((entry) => entry.id === id);
  assert.equal(route(), undefined);
  assert.ok(g.territoryAction('pack').ok);
  assert.ok(g.territoryAction('reserve').ok);
  unchartedVoyage(g, to);
  assert.equal(route(), undefined);
  unchartedVoyage(g, from);
  for (let i = 0; !route()?.tender && i < 8; i++) play(g, 1);
  const before = { stock: route().stock, funds: route().funds, trade: g.market.stations[from][good].stock };
  assert.ok(g.passDemandTender(id).ok);
  assert.equal(route().tender.carrier, 'Veil Relay Freight');
  assert.equal(g.market.stations[from][good].stock, before.trade - qty);
  assert.ok(route().funds < before.funds);
  const days = route().tender.due - g.day;
  g = roundTrip(g);
  play(g, days);
  assert.equal(route().receipt.carrier, 'Veil Relay Freight');
  assert.equal(route().receipt.escort, 'Red Winch Recovery');
  assert.ok(route().receipt.brokerSpent > 0);
  assert.ok(route().receipt.units > 0);
  assert.equal(route().stock, Math.max(0, before.stock - draw * days) + route().receipt.units);
  assert.deepEqual(roundTrip(g).demand[id], g.demand[id]);
});

test('PV2 an unfunded Pivot shortage idles the lab and cannot create a shipment', () => {
  const { id, to, chart, good } = PIVOT_SUPPLY;
  const g = newTerritoryGame({ territory: chart });
  g.uncharted.regions[chart].charted = g.day;
  play(g, 4);
  const state = g.demand[id];
  state.tender = null;
  state.accounts.cash = 0;
  state.station.research = 0;
  g.market.stations[to][good].stock = 0;
  play(g, 10);
  const route = g.getDemandView().find((entry) => entry.id === id);
  assert.ok(route.fundingBlocker);
  assert.equal(state.station.offline, 10);
  assert.equal(route.stock, 0);
  assert.equal(state.tender, null);
  assert.equal(state.accounts.cash, 0);
});

test('PV4 Pivot buys a spot delivery from station cash and limits the trade to parts', () => {
  const { id, from, to, chart, good } = PIVOT_SUPPLY;
  const g = newTerritoryGame({ territory: chart });
  assert.equal(g.ship.location, from);
  assert.ok(g.territoryAction('pack').ok);
  assert.ok(g.buyGoods(good, 5).ok);
  unchartedVoyage(g, to);
  assert.equal(g.sellGoods(good, 5).ok, false);
  play(g, 3);
  const route = g.getDemandView().find((entry) => entry.id === id);
  assert.ok(route.station.opened);
  assert.equal(g.sellGoods('food', 1).ok, false);
  assert.equal(g.buyGoods(good, 1).ok, false);
  const cash = g.company.cash;
  const funds = g.demand[id].accounts.cash;
  assert.ok(g.sellGoods(good, 5).ok);
  assert.equal(g.market.stations[to][good].stock, route.stock + 5);
  assert.equal(g.demand[id].accounts.cash, funds - (g.company.cash - cash));
});

test('PV3 a slower escort in the flagship fleet carries return fuel and can move back to an independent order', () => {
  const { id, to, from, chart, qty } = PIVOT_SUPPLY;
  let g = newFleetCommandGame({ seed: 1234, shipCount: 3 });
  const escortId = g.fleet[1].id;
  const escort = () => g.getFleetShip(escortId);
  g.ship.location = from;
  escort().ship.location = from;
  escort().ship.operationMode = 'LOW';
  const staged = newTerritoryGame({ territory: chart });
  const bearing = staged.surveyCharts.records['veil-drift'];
  g.surveyCharts.records['veil-drift'] = { filed: g.day, fixes: bearing.fixes.map((fix) => ({ ...fix, day: g.day })) };
  g.uncharted.regions[chart].charted = g.day;
  assert.ok(g.fleetCommandAction('create', 'Field Escort').ok);
  const groupId = g.fleetCommand.groups[0].id;
  assert.ok(g.fleetCommandAction('assign', 'flagship', groupId).ok);
  assert.ok(g.fleetCommandAction('assign', escortId, groupId).ok);
  assert.ok(g.fleetCommandAction('order', groupId, 'role', 'escort', escortId).ok);
  play(g, 4);
  assert.ok(g.territoryAction('pack').ok);
  assert.ok(g.territoryAction('reserve').ok);
  g.refuel();
  const route = g.getDemandView().find((entry) => entry.id === id);
  const quote = route.escorts.find((entry) => entry.id === escortId);
  assert.ok(quote?.homeDays);
  const booking = g.acceptContract(route.haul.id, escortId);
  assert.ok(booking.ok, booking.message);
  assert.equal(g.ship.travelPlan.daysRemaining, quote.outDays);
  assert.equal(escort().ship.travelPlan.daysRemaining, quote.outDays);
  const escortName = escort().ship.name;
  g = roundTrip(g);
  for (const point of g.ship.travelPlan.points) point.truth = 'quiet';
  for (let i = 0; (g.ship.travelPlan || escort().ship.travelPlan || escort().ship.location !== from) && i < 18; i++) play(g, 1);
  assert.equal(g.ship.location, to);
  assert.equal(escort().ship.location, from);
  assert.equal(escort().ship.travelPlan, null);
  assert.equal(g.demand[id].receipt.escort, escortName);
  assert.ok(g.demand[id].receipt.units <= qty);
  assert.ok(g.fleetCommandAction('assign', escortId, null).ok);
  assert.ok(g.fleetCommandAction('ship-dispatch', escortId, 'tern-kilns', 'sector').ok);
  assert.equal(g.getFleetShip(escortId).orders.dispatch.mode, 'sector');
  assert.deepEqual(fleetInvariants(g), []);
});

function hireDeskWorker(g, role, skill) {
  if (!g.company.availableCrew.length) g.generateRecruitmentPool();
  const staff = g.company.availableCrew[0];
  staff.attributes[skill] = 90;
  assert.ok(g.hireOfficeStaff(0).ok);
  assert.ok(g.officeDeskAction('post', role, staff.name).ok);
  return staff.name;
}

test('OD1 a shore dispatcher gets only explicit approval authority and protects payroll before launch', () => {
  let g = newFleetCommandGame({ shipCount: 2, seed: 1003 });
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  const worker = hireDeskWorker(g, 'dispatch', 'command');
  const { id } = g.fleet[0];
  assert.ok(g.setFleetOrder(id, 'authority', 'approval').ok);
  assert.ok(g.setFleetOrder(id, 'hold', false).ok);
  assert.ok(g.officeDeskAction('chance', '65').ok);
  assert.ok(g.officeDeskAction('margin', '0').ok);
  for (let i = 0; i < 6 && !g.getShipJobOffers(id).length; i++) play(g, 1);
  assert.ok(g.getShipJobOffers(id).length);
  assert.equal(g.getFleetShip(id).ship.travelPlan, null);
  assert.ok(g.officeDeskAction('target', 'ship:' + id).ok);
  g = roundTrip(g);
  assert.equal(g.getOfficeDesk().dispatch, worker);
  const capital = g.company.cash;
  g.company.cash = 3000;
  play(g, 1);
  assert.equal(g.getFleetShip(id).ship.travelPlan, null);
  g.company.cash = capital;
  for (let i = 0; i < 8 && !g.getFleetShip(id).ship.travelPlan; i++) play(g, 1);
  assert.ok(g.getFleetShip(id).ship.activeContract);
  assert.ok(g.getOfficeDesk().reports[0].text.includes(worker));
  assert.equal(g.getFleetShip(id).orders.authority, 'approval');
  assert.deepEqual(fleetInvariants(g), []);
});

test('OD2 a dispatcher fills one authorized seat from idle ships and takes work for a remote formation', () => {
  const g = newFleetCommandGame({ shipCount: 3 });
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  hireDeskWorker(g, 'dispatch', 'command');
  const [cargo, escort] = g.fleet;
  assert.ok(g.fleetCommandAction('create', 'Two Ship Test').ok);
  const group = g.fleetCommand.groups[0];
  assert.ok(g.fleetCommandAction('assign', cargo.id, group.id).ok);
  assert.ok(g.fleetCommandAction('order', group.id, 'role', 'cargo', cargo.id).ok);
  assert.ok(g.setFleetOrder(cargo.id, 'authority', 'approval').ok);
  assert.ok(g.officeDeskAction('fill', group.id, 'escort').ok);
  play(g, 1);
  assert.equal(group.members.length, 2);
  assert.equal(group.members.find(({ id }) => id === escort.id)?.role, 'escort');
  assert.equal(g.getOfficeDesk().fill, null);
  assert.ok(g.officeDeskAction('chance', '65').ok);
  assert.ok(g.officeDeskAction('margin', '0').ok);
  assert.ok(g.officeDeskAction('target', 'fleet:' + group.id).ok);
  assert.ok(g.fleetCommandAction('group-dispatch', group.id, 'new-canaan', 'sector').ok);
  for (let i = 0; i < 8 && !group.run; i++) play(g, 1);
  assert.ok(group.run?.job);
  assert.equal(g.ship.travelPlan, null);
  assert.equal(g.getFleetShip(cargo.id).orders.authority, 'approval');
});

test('OD4 an authorized agent waits for an earned rate and assigns only the nominated ship', () => {
  let g = newFleetCommandGame({ shipCount: 2, hulls: ['wayfarer'] });
  g.day = 12;
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  const name = hireDeskWorker(g, 'agent', 'command');
  const { id } = g.fleet[0];
  g.fleet[0].ship.optimalCrew = g.fleet[0].crew.length;
  assert.ok(g.officeDeskAction('chance', '65').ok);
  assert.ok(g.officeDeskAction('margin', '1000').ok);
  assert.ok(g.officeDeskAction('lane', 'vesta', id).ok);
  assert.match(g.getOfficeDesk().lane.blocker, /on-time loads|Bids reopen/);
  let book = g.demand.vesta.competition;
  book.owner = null;
  book.record = Array(6).fill(true);
  book.bidDay = g.day;
  g = roundTrip(g);
  play(g, 1);
  assert.equal(g.demand.vesta.competition.owner, null);
  assert.match(g.getOfficeDesk().lane.blocker, /margin/);
  for (const hand of g.getFleetShip(id).crew) { hand.wage = hand.baseWage = 125; }
  assert.ok(g.officeDeskAction('margin', '0').ok);
  play(g, 1);
  book = g.demand.vesta.competition;
  assert.equal(book.owner, 'company', JSON.stringify({ lane: g.getOfficeDesk().lane, reports: g.getOfficeDesk().reports, book }));
  assert.equal(g.demand.vesta.assignment.shipId, id);
  assert.equal(g.getOfficeDesk().lane, null);
  assert.ok(g.getOfficeDesk().reports.some(({ text }) => text.includes(name) && text.includes('first call')));
});

test('OD5 buying a fleet hull leaves the flagship’s established cargo in place', () => {
  const g = newFleetCommandGame({ shipCount: 2 });
  assert.ok(g.buyGoods('parts', 5).ok);
  const hold = structuredClone(g.market.hold);
  const used = { id: 'U-added-ship', name: 'Crane Watch', classId: 'warden', condition: 85, quirks: [], ageYears: 7, price: 95000, registry: 'NC-2345' };
  g.shipMarket[g.ship.location] = { day: g.day, listings: [used] };
  assert.ok(g.buyUsedForFleet(used.id, false).ok);
  assert.equal(g.fleet.length, 2);
  assert.deepEqual(g.market.hold, hold);
});

test('OD3 bought material rides in a saved hold before the depot and station open', () => {
  let g = newFleetCommandGame({ shipCount: 2, seed: 1951 });
  const { port } = COMPANY_SITE;
  const { id } = g.fleet[0];
  g.ship.location = port;
  g.getFleetShip(id).ship.location = 'tern-kilns';
  g.generateRecruitmentPool();
  assert.ok(g.leaseCompanyOffice(port).ok);
  hireDeskWorker(g, 'logistics', 'engineering');
  assert.ok(g.developmentAction('file').ok);
  assert.equal(g.developmentAction('start').ok, false);
  assert.ok(g.developmentAction('supply', id).ok);
  assert.equal(g.fleetCommandAction('ship-dispatch', id, 'bellows-station', 'hold').ok, false);
  play(g, 1);
  assert.equal(g.development.supply.shipment.good, 'metals');
  assert.equal(g.development.stores.metals, 0);
  assert.ok(g.development.supply.shipment.paid > 0);
  g = roundTrip(g);
  assert.ok(g.development.supply.shipment);
  for (let stage = 0; stage < COMPANY_SITE.work.length; stage++) {
    for (let i = 0; Object.values(g.getCompanyDevelopment().needs).some(Boolean) && i < 65; i++) play(g, 1);
    // Ignored requests change watch morale. Allow a final paid load already
    // docked at the site one day to unload, never a new purchase or round trip.
    if(g.development.supply?.shipment?.paid && g.getFleetShip(id).ship.location===port && !g.getFleetShip(id).ship.travelPlan)play(g,1);
    assert.deepEqual(g.getCompanyDevelopment().needs, { metals: 0, parts: 0, food: 0 });
    assert.ok(g.developmentAction('start').ok);
    play(g, COMPANY_SITE.work[stage].days - 1);
    assert.equal(g.development.stage, stage);
    play(g, 1);
    assert.equal(g.development.stage, stage + 1);
  }
  play(g, 1);
  assert.equal(g.development.supply, null);
  assert.equal(g.getFleetDockFee(port), 0);
  assert.equal(g.getDockFee(port), 0);
  assert.ok(g.moveOfficeIntoStation().ok);
  g = roundTrip(g);
  assert.equal(g.getCompanyOffice().active.owned, true);
  assert.equal(g.getCompanyOffice().active.weeklyRent, 0);
  const bill = g.getCashProjection(7).rows.find(({ station }) => station);
  assert.equal(bill.station, COMPANY_SITE.yardUpkeep);
  assert.ok(g.hasShipyard(port));
  g.company.cash += designPrice({ frame: 'light', reactor: 'kiln', mission: 'probes' });
  assert.ok(g.orderShip({ frame: 'light', reactor: 'kiln', mission: 'probes' }, 'Anvil Surveyor').ok);
  const validated = validateSave(g.toSave());
  assert.equal(validated.data.shipOrder.name, 'Anvil Surveyor');
  assert.deepEqual(validated.repairs, []);
  g = GameSession.fromSave(validated.data);
  play(g, g.shipOrder.readyDay - g.day);
  assert.ok(g.takeDeliveryToFleet(false).ok, g.lastMessage);
  assert.equal(g.fleet.at(-1).ship.design.reactor, 'kiln');
  g.market.hold.salvage = { qty: 4, cost: 360 };
  const beforeProcessing = g.company.cash;
  assert.ok(g.developmentAction('reclaim').ok, g.lastMessage);
  assert.equal(g.company.cash, beforeProcessing - 180);
  assert.equal(g.market.hold.salvage, undefined);
  assert.equal(g.market.hold.parts.qty, 2);
  assert.equal(g.market.hold.metals.qty, 1);
  assert.equal(g.market.hold.parts.cost + g.market.hold.metals.cost, 540);
  assert.deepEqual(fleetInvariants(g), []);
});

test('SD1 a component refit preserves the hull, validates power and stores, and commits the quoted price', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  const design = { frame: 'medium', reactor: 'auxiliary', armor: 'reactive', hardpoints: 'rail', mission: 'jammer' };
  const ship = buildShip({ design, name: 'Glass Watch', ageYears: 30, day: g.day, location: g.ship.location });
  ship.captain = g.ship.captain;
  g.ship = g.company.fleet[0] = ship;
  assert.ok(ageWearMultiplier(ship, g.day) > 1);
  const relic = { quirks: ['Two-century-old systems'] };
  assert.equal(shipAge(relic, g.day), 200);
  assert.equal(ageWearMultiplier(relic, g.day), 1);
  assert.match(g.quoteYardRefit('reactor', 'standard').blocker, /draws.*power/);
  assert.match(g.quoteYardRefit('reactor', 'kiln').blocker, /Anchorage/);
  assert.equal(g.refitShip('reactor', 'standard').ok, false);
  const quote = g.quoteYardRefit('mission', 'probes');
  assert.equal(quote.blocker, null);
  const cash = g.company.cash;
  ship.compartments.hull = ship.integrity = 77;
  assert.ok(g.refitShip('mission', 'probes').ok);
  assert.equal(g.company.cash, cash - quote.price);
  assert.notEqual(g.ship.design.mission, 'probes');
  assert.equal(g.ship.integrity, 77);
  g = roundTrip(g);
  play(g, quote.days);
  assert.equal(g.getCargoCapacity(), quote.cargo);
  assert.equal(g.ship.ordnance.probes, 0);
  assert.equal(g.ship.ageYears, 30);
  assert.ok(g.ship.integrity >= 75);
  g = roundTrip(g);
  assert.equal(g.ship.design.mission, 'probes');
  assert.equal(g.ship.ageYears, 30);
  assert.ok(g.restockFlightEquipment('flagship').ok, g.lastMessage);
  assert.equal(g.ship.ordnance.probes, 4);
});

test('SD2 probes make a portable real survey fix without burning sweep fuel', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  const corridor = SURVEY_CORRIDORS.find(({ id }) => id === 'cold-thread');
  const ship = buildShip({ design: { mission: 'probes', sensors: 'array' }, name: 'Headlight', location: 'mirror-basin-veil' });
  ship.captain = g.ship.captain;
  g.ship = g.company.fleet[0] = ship;
  assert.ok(g.travel(corridor.from).ok);
  const fuel = ship.fuel;
  const site = 'mirror-basin-cold-return';
  assert.ok(g.sweepSurvey(site, true).ok, g.lastMessage);
  assert.equal(ship.fuel, fuel);
  assert.equal(ship.ordnance.probes, 3);
  assert.equal(g.sweepSurvey(site, true).ok, false);
  assert.equal(ship.ordnance.probes, 3);
  g = roundTrip(g);
  assert.equal(g.ship.ordnance.probes, 3);
  assert.equal(g.surveyCharts.records[corridor.id].fixes.length, 1);
});

test('YC1 a fresh career prices the empty return on a live posting without changing the save', () => {
  const g = newTestGame({ seed: 1001 });
  const freight = g.contractBoard.contracts.find(({ cargo }) => cargo === 'water ice');
  const snapshot = { ...g.toSave(), savedAt: null };
  const options = { contractId: freight.id, selection: 'kestrel' };
  const view = yardComparison(g, options);
  assert.equal(view.offer.contract, freight);
  assert.equal(view.quotes.length, 2);
  for (const q of view.quotes) {
    assert.equal(q.blocker, null);
    assert.equal(q.back.stops.at(-1), freight.origin);
    assert.equal(q.costs.returnFuel, q.back.fuel * g.fuelPriceAt(freight.destination));
    assert.equal(q.costs.payroll, q.dailyPay * (q.out.days + q.back.days + 1));
    assert.equal(q.costs.tolls, q.out.toll + q.back.toll);
    assert.equal(q.operatingNet, q.out.expected - q.expenses);
    assert.ok(q.operatingNet < 0 && q.operatingNet + q.returnExpenses > 0);
    assert.equal(q.finance.weekly, g.quoteFleetShip({ price: q.price }).weeklyPayment);
    assert.equal(q.financedNet, q.operatingNet - Math.round(q.finance.addedWeekly * q.days / 7));
  }
  assert.notEqual(view.quotes[0].operatingNet, view.quotes[1].operatingNet);
  assert.deepEqual({ ...g.toSave(), savedAt: null }, snapshot);
  assert.deepEqual(yardComparison(roundTrip(g), options), view);
});

test('YC2 compare a pinned fit and a used hull against the same escort job', () => {
  const g = newTestGame({ seed: 1001 });
  const { id } = g.contractBoard.contracts.find(({ type }) => type === 'Escort');
  const listing = { id: 'used-warden', name: 'Dry Dock', classId: 'warden', condition: 56, price: 87000, quirks: [], ageYears: 12 };
  g.shipMarket[g.ship.location] = { day: g.day, listings: [listing] };
  const pinned = { design: SHIP_CLASSES.kestrel.design, name: 'Pinned courier' };
  const view = yardComparison(g, { contractId: id, alternate: pinned, selection: 'pinned' });
  assert.match(view.quotes[1].blocker, /no weapons bay/);
  assert.equal(view.quotes[0].blocker, null);
  const used = yardComparison(g, { contractId: id, selection: listing.id }).quotes[1];
  const ref = yardComparison(g, { contractId: id, selection: 'warden' }).quotes[1];
  assert.equal(used.price, listing.price);
  assert.equal(used.blocker, null);
  assert.ok(used.out.chance < ref.out.chance);
  assert.ok(used.finance.weekly < ref.finance.weekly);

  const overpowered = { reactor: 'compact', drive: 'sprint', armor: 'reactive', hardpoints: 'rail', mission: 'drones' };
  assert.match(yardComparison(g, { contractId: id, design: overpowered }).quotes[0].blocker, /draws.*power/);
  g.day = g.contractBoard.contracts.find((c) => c.id === id).expiryDay + 1;
  assert.ok(yardComparison(g, { contractId: id }).offers.every(({ contract }) => contract.id !== id));
});

test('YC3 the comparison prices live required escort hire and respects a shutdown lane', () => {
  const g = newDemandGame({ danger: true });
  const v = vesta(g);
  const options = { contractId: v.haul.id };
  assert.ok(v.protectedOnly);
  const forecast = yardComparison(g, options);
  assert.equal(forecast.offer.contract.id, v.haul.id);
  assert.equal(forecast.quotes[0].costs.escort, v.hire);
  assert.equal(forecast.quotes[0].out.payout, v.haul.payout);
  const book = { ...g.toSave(), savedAt: null };
  assert.deepEqual(yardComparison(g, options), forecast);
  assert.deepEqual({ ...g.toSave(), savedAt: null }, book);
  Reach.forceCondition(g, 'blockade', Reach.laneKey(v.from, v.to));
  assert.match(yardComparison(g, options).quotes[0].blocker, /lane|closed|blockade/i);
});

test('OH1 HQ tracks paid work and incurred costs separately for five real hulls', () => {
  let g = newFleetCommandGame({ seed: 1001, shipCount: 5 });
  const post = g.contractBoard.contracts.find((contract) => !g.getContractBlocker(contract) && g.getContractQuote(contract).days > 1);
  const [a, b] = g.fleet;
  const companyCash = g.company.cash;
  const advance = g.getContractQuote(post).advance;
  assert.ok(g.acceptContract(post.id).ok);
  g.advanceDay();
  const book = headquartersView(g);
  assert.equal(book.ships.length, 5);
  const founder = book.ships[0];
  assert.ok(founder.status.text.includes(systemById[post.destination].short));
  assert.equal(founder.operating.income, advance);
  assert.ok(founder.operating.costs > 0);
  assert.equal(founder.utilization.totals.work, 1);
  assert.equal(book.ships[1].utilization.totals.waiting, 1);
  assert.deepEqual(book.ships.slice(1).map(({ operating }) => operating.income), [0, 0, 0, 0]);
  assert.equal(book.ships[1].operating.costs, a.totals.costs);
  assert.ok(book.ships[1].operating.costs >= book.ships[1].payroll + book.ships[1].berth);
  assert.equal(book.ships[2].id, b.id);
  assert.ok(g.company.cash < companyCash + advance);

  const stable = { ...g.toSave(), savedAt: null };
  headquartersView(g);
  assert.deepEqual({ ...g.toSave(), savedAt: null }, stable);
  g = roundTrip(g);
  assert.deepEqual(headquartersView(g).ships.map(({ operating }) => operating), book.ships.map(({ operating }) => operating));
  assert.deepEqual(headquartersView(g).ships.map(({ utilization }) => utilization), book.ships.map(({ utilization }) => utilization));
  play(g, OPERATING_DAYS + 2);
  assert.equal(operatingView(g.getFleetShip(a.id).ship, g.day).days, OPERATING_DAYS);
  assert.equal(headquartersView(g).ships[1].utilization.days, OPERATING_DAYS);
  assert.equal(Object.keys(g.getFleetShip(a.id).ship.operations.rows).length, OPERATING_DAYS);
  assert.deepEqual(operationsProblems(g), []);
});

test('OH2 idle purchases surface their burn and sale separates company cash from creditor proceeds', () => {
  let g = newFleetCommandGame({ seed: 1001, shipCount: 5 });
  const { id } = g.fleet.at(-1);
  play(g, 5);
  const row = headquartersView(g).queue.find((unit) => unit.id === id);
  assert.ok(row.issues.some(({ text }) => /Docked at .*\/day/.test(text)));
  assert.equal(row.operating.income, 0);
  assert.ok(row.operating.net < 0);
  const principal = g.loan.balance;
  const cash = g.company.cash;
  const quote = row.sale;
  assert.ok(quote.toLender > 0);
  assert.equal(quote.blocker, null);
  assert.ok(g.sellFleetShip(id).ok);
  assert.equal(g.loan.balance, principal - quote.toLender);
  assert.equal(g.company.cash, cash + quote.cash);
  assert.equal(headquartersView(g).ships.length, 4);
  assert.ok(!headquartersView(roundTrip(g)).ships.some((unit) => unit.id === id));
});

test('OH3 HQ shows shared formation receipts separately after reload and cleans old ship accounts', () => {
  let { game: g } = newFormationTrainingGame();
  const formation = g.fleetCommand.groups[0];
  const ready = g.getFleetCommandView().groups.find(({ id }) => id === formation.id);
  const offer = ready.offers.find(({ blocker }) => !blocker);
  assert.ok(offer);
  assert.ok(g.fleetCommandAction('group-job', formation.id, offer.to).ok);
  assert.ok(formation.income > 0);
  g = roundTrip(g);
  const view = headquartersView(g);
  assert.equal(view.formations.find(({ id }) => id === formation.id).operating.income, formation.income);
  const members = view.ships.filter((row) => row.group?.id === formation.id);
  assert.ok(members.length >= 2);
  assert.ok(members.every(({ operating }) => operating.income === 0));
  const opening = newTestGame();
  const raw = opening.toSave();
  raw.ships[0].operations = { since: opening.day, rows: { [opening.day]: { income: -10, costs: 20 }, 875: { income: 5, costs: 1 } } };
  const loaded = GameSession.fromSave(validateSave(raw).data);
  assert.deepEqual(headquartersView(loaded).ships[0].operating, { from: opening.day, days: 1, income: 0, costs: 20, net: -20 });
});

test('OH4 work waiting for the owner appears in the HQ queue and clears on approval', () => {
  const g = newFleetCommandGame({ seed: 1001, shipCount: 2 });
  const { id } = g.fleet[0];
  assert.ok(g.setFleetOrder(id, 'authority', 'approval').ok);
  assert.ok(g.setFleetOrder(id, 'hold', false).ok);
  for (let i = 0; i < 15 && !g.getShipJobOffers(id).length; i++) play(g, 1);
  const waiting = headquartersView(g).queue.find((row) => row.id === id);
  assert.ok(waiting?.offers.length);
  assert.match(waiting.issues.map(({ text }) => text).join(' '), /awaits? approval/);
  const queue = headquartersView(g).decisions.find(({ anchor }) => anchor === 'hq-jobs-' + id);
  assert.equal(queue.deadline, Math.min(...waiting.offers.map(({ contract }) => contract.expiryDay)));
  assert.ok(queue.consequence.includes('expires'));
  assert.ok(waiting.utilization.offer);
  assert.ok(g.fleetCommandAction('ship-job', id, waiting.offers[0].contract.id).ok);
  const launched = headquartersView(g).ships.find((row) => row.id === id);
  assert.equal(launched.offers.length, 0);
  assert.ok(launched.eta > g.day);
  assert.ok(!headquartersView(g).decisions.some(({ anchor }) => anchor === 'hq-jobs-' + id));
});

test('CW1 a freight company can add security work, sell the freighter and keep the same crewed security ship earning', () => {
  let g = newFleetCommandGame({ seed: 1001, shipCount: 3, hulls: ['mule', 'warden'] });
  const [freighter, escort] = g.fleet;
  const captain = escort.ship.captain.name;
  // Keep the original pure focus comparison free of extra work between jobs.
  assert.ok(g.setFleetOrder(freighter.id, 'backload', 'off').ok);
  assert.ok(g.setFleetOrder(freighter.id, 'focus', 'freight').ok);
  assert.ok(g.setFleetOrder(escort.id, 'focus', 'security').ok);
  assert.ok(g.setFleetOrder(freighter.id, 'hold', false).ok);
  assert.ok(g.setFleetOrder(escort.id, 'hold', false).ok);
  play(g, OPERATING_DAYS);
  const mixed = headquartersView(g);
  assert.ok(mixed.work.accounts.find(({ id }) => id === 'freight').receipts > 0);
  assert.ok(mixed.work.accounts.find(({ id }) => id === 'security').receipts > 0);
  assert.ok(mixed.ships.find(({ id }) => id === escort.id).operating.net > 0);
  assert.ok(Object.values(g.stats.workAccounts).some((types) => types.Escort));
  assert.ok(g.setFleetOrder(freighter.id, 'hold', true).ok);
  for (let i = 0; freighter.ship.travelPlan && i < 20; i++) play(g, 1);
  if (!g.hasShipyard(freighter.ship.location)) {
    assert.ok(g.setFleetOrder(freighter.id, 'sendTo', 'new-canaan').ok);
    for (let i = 0; i < 30 && (freighter.ship.location !== 'new-canaan' || freighter.ship.travelPlan); i++) play(g, 1);
  }
  const { cash, toLender } = g.getFleetSaleQuote(freighter);
  assert.ok(toLender > 0);
  const before = g.company.cash;
  assert.ok(g.sellFleetShip(freighter.id).ok);
  assert.equal(g.company.cash, before + cash);
  const work = headquartersView(g).work;
  g = roundTrip(g);
  assert.deepEqual(headquartersView(g).work, work);
  assert.equal(g.getFleetShip(escort.id).ship.captain.name, captain);
  assert.equal(g.getFleetShip(escort.id).orders.focus, 'security');
  const working = g.getFleetShip(escort.id);
  assert.ok(g.setFleetOrder(escort.id, 'sendTo', 'halvorsen-deep').ok);
  for (let i = 0; i < 30 && (working.ship.location !== 'halvorsen-deep' || working.ship.travelPlan); i++) play(g, 1);
  assert.equal(working.ship.location, 'halvorsen-deep');
  assert.ok(g.setFleetOrder(escort.id, 'hold', false).ok);
  play(g, OPERATING_DAYS);
  const continued = headquartersView(g);
  assert.equal(continued.work.accounts.some(({ id }) => id === 'freight'), false);
  assert.ok(continued.work.accounts.find(({ id }) => id === 'security').receipts > 0);
  assert.ok(Object.values(g.stats.workAccounts).some((types) => types['Bounty Hunt']?.full));
});

test('OH7 HQ orders real colony deadlines and links each alert to its site', () => {
  const { game, from, to } = freightTestColonies();
  for (const [i, port] of [to, from].entries()) {
    const site = game.outposts.projects[port];
    site.colony.stock.food = 2 + i * 2;
    site.stores.food = 0;
    site.colony.nextFarm = game.day + 3;
  }
  const before = strip(game.toSave());
  const warnings = headquartersView(game).decisions.filter(({ anchor }) => [from, to].some((port) => anchor === 'hq-colony-' + port));
  assert.equal(warnings.length, 2);
  assert.equal(warnings[0].anchor, 'hq-colony-' + to);
  assert.ok(warnings[0].deadline <= warnings[1].deadline);
  assert.ok(warnings.every(({ consequence, label }) => consequence && label));
  assert.deepEqual(strip(game.toSave()), before);
});

test('OH8 next-ship forecasts use real local applicants, warn about missing hands and preserve the save', () => {
  let game = newTestGame();
  game.generateRecruitmentPool();
  const before = strip(game.toSave());
  const forecast = fleetAcquisition(game);
  assert.ok(forecast.fit.posted > 0);
  assert.ok(forecast.fit.profitable <= forecast.fit.eligible && forecast.fit.eligible <= forecast.fit.posted);
  assert.ok(forecast.staff.signing > 0);
  assert.ok(forecast.staff.workers.every(({ name }) =>
    [...game.company.crew, ...game.company.availableCrew].some((person) => person.name === name)));
  assert.ok(forecast.budget.cash.upfront > forecast.budget.financed.upfront);
  assert.ok(forecast.budget.financed.closing < forecast.budget.financed.onDelivery);
  assert.deepEqual(strip(game.toSave()), before);
  game = roundTrip(game);
  assert.deepEqual(fleetAcquisition(game), forecast);
  game.company.availableCrew = [];
  game.company.cash = 100;
  const short = fleetAcquisition(game);
  assert.ok(short.staff.missing > 0);
  assert.equal(short.fit.eligible, 0);
  assert.ok(short.budget.financed.blocker);
  for (const { name } of short.staff.workers) assert.notEqual(name, game.ship.captain.name);
});

test('OH9 a crew preview reports the actual lead, whole-ship refusals and available substitutes', () => {
  const game = newTestGame();
  const [person] = game.company.crew.filter((row) => !row.isFounder);
  const contract = { ...game.contractBoard.contracts[0], type: 'Escort', risk: 62 };
  person.civilDutiesThrough = game.day + 4;
  person.fatigue = 82;
  const before = strip(game.toSave());
  const view = assignmentCrew(game, contract);
  assert.equal(view.lead, game.getContractSkill(contract).actor.name);
  assert.ok(view.concerns.some((text) => text.includes(person.name)));
  assert.ok(view.strained.some(({ name }) => name === person.name));
  assert.ok(view.alternates.some(({ name }) => name !== view.lead));
  assert.ok(safetyBlocker(game.company.crew, game.ship, contract, game.day));
  assert.deepEqual(strip(game.toSave()), before);
});

test('OH5 selling a ship honours the chosen crew transfers and the severance quote', () => {
  const g = newFleetCommandGame({ seed: 2225, shipCount: 5 });
  const entry = g.fleet.at(-1);
  const { id, crew } = entry;
  const chosen = crew.at(-1);
  const transferred = [chosen.name];
  const beforeCash = g.company.cash;
  const beforePay = g.dailyWages + g.fleetWages;
  const beforeLoan = g.loan.balance;
  const everyone = g.getFleetSaleQuote(entry);
  const quote = g.getFleetSaleQuote(entry, { retain: transferred });
  const invalid = g.sellFleetShip(id, { retain: ['An unknown crewmate'] });
  assert.equal(invalid.ok, false);
  assert.equal(g.company.cash, beforeCash);
  assert.equal(g.loan.balance, beforeLoan);
  assert.ok(g.getFleetShip(id));
  assert.equal(quote.blocker, null);
  assert.deepEqual(quote.retained, transferred);
  assert.equal(quote.laidOff, crew.length - 1);
  assert.ok(quote.severance > everyone.severance);
  assert.ok(quote.payrollSaving > everyone.payrollSaving);
  assert.ok(g.sellFleetShip(id, { retain: transferred }).ok);
  assert.equal(g.company.cash, beforeCash + quote.cash);
  assert.equal(g.loan.balance, beforeLoan - quote.toLender);
  assert.equal(beforePay - (g.dailyWages + g.fleetWages), quote.payrollSaving);
  assert.ok(g.company.crew.includes(chosen));
  assert.ok(crew.every((person) => g.company.crew.includes(person) === (person === chosen)));
});

test('VS1 charted long legs price real supplies, keep return fuel and save the reserve', () => {
  const game = newFleetCommandGame({ seed: 2207, shipCount: 2 });
  const entry = game.fleet[0];
  const { ship } = entry;
  const view = fleetView(game, entry);
  const to = 'arclight-yard';
  ship.fuel = 20;
  assert.equal(view.getProvisionQuote(to, 3), null);
  const cash = game.company.cash;
  const stock = { ...game.market.stations[ship.location].food };
  assert.ok(game.setFleetOrder(entry.id, 'spendLimit', 0).ok);
  assert.match(planFleetLeg(game, entry, to, 8, 8).blocker, /spending limit/);
  assert.equal(game.company.cash, cash);
  assert.deepEqual(game.market.stations[ship.location].food, stock);
  assert.equal(ship.fuel, 20);
  assert.ok(game.setFleetOrder(entry.id, 'spendLimit', 10000).ok);
  const plan = planFleetLeg(game, entry, to, 8, 8);
  assert.equal(plan.blocker, null);
  assert.ok(plan.stores.returnFuel > 0);
  launchFleetLeg(game, entry, plan);
  assert.equal(game.company.cash, cash - plan.cost);
  assert.equal(ship.fuel - 8 * view.getDailyFuelBurn(), plan.stores.returnFuel);
  assert.equal(game.market.stations[ship.location].food.stock, stock.stock - plan.stores.target);
  const restored = GameSession.fromSave(game.toSave()).getFleetShip(entry.id);
  assert.deepEqual(restored.ship.stores, ship.stores);
  assert.equal(restored.ship.travelPlan.rationRate, plan.stores.rate);
  assert.equal(restored.dailySpend.amount, plan.cost);
});

test('VS2 shortages and tank size can block departure, and exhausted rations affect the crew', () => {
  const game = newTestGame();
  const { ship } = game;
  const market = game.market.stations[ship.location];
  const target = 'arclight-yard';
  market.water.stock = 0;
  assert.match(game.getProvisionQuote(target, 8).blocker, /water/);
  market.water.stock = 200;
  ship.fuelCapacity = 12;
  assert.match(game.getProvisionQuote(target, 8).blocker, /tank holds/);
  const memories = [];
  ship.travelPlan = { rationRate: 2 };
  ship.stores = { food: 2, water: 4 };
  const person = game.company.crew[0];
  const morale = person.morale;
  consumeVoyageStores(game, ship, [person], (line) => memories.push(line));
  assert.equal(person.morale, morale);
  assert.deepEqual(ship.stores, { food: 0, water: 2 });
  consumeVoyageStores(game, ship, [person], (line) => memories.push(line));
  assert.ok(person.morale < morale);
  assert.deepEqual(ship.stores, { food: 0, water: 0 });
  assert.match(memories[0], /Short on food/);
});

test('YL1 overhaul and lay-up persist with locked departures, ordinary wages and reduced berth', () => {
  let game = newFleetCommandGame({ seed: 2211, shipCount: 2 });
  const { id, ship } = game.fleet[0];
  ship.applyCompartmentDamage('engines', 35);
  const before = game.company.cash;
  const q = game.getHullService(id);
  assert.equal(q.blocker, null);
  assert.ok(game.serviceHull(id, 'overhaul').ok);
  assert.equal(game.company.cash, before - q.overhaul);
  game = GameSession.fromSave(game.toSave());
  const entry = game.getFleetShip(id);
  assert.match(planFleetLeg(game, entry, 'arclight-yard', 2).blocker, /Overhaul/);
  const readyDay = entry.ship.yardWork.readyDay;
  while (game.day < readyDay) { game.day++; game.runDailySimulation(); }
  assert.equal(entry.ship.yardWork, undefined);
  assert.ok(entry.ship.compartments.engines >= q.condition);
  assert.ok(ageWearMultiplier(entry.ship, game.day) < ageWearMultiplier(entry.ship, game.day + 365));
  assert.ok(game.serviceHull(id, 'lay-up').ok);
  const row = headquartersView(game).ships.find((row) => row.id === id);
  assert.equal(row.berth, q.storage);
  assert.ok(row.payroll > 0);
  assert.match(planFleetLeg(game, entry, 'arclight-yard', 2).blocker, /Laid up/);
  const kept = GameSession.fromSave(game.toSave());
  kept.pendingEvent = null;
  kept.pendingFleetCall = null;
  assert.ok(kept.serviceHull(id, 'reactivate').ok);
  const active = kept.getFleetShip(id);
  assert.match(planFleetLeg(kept, active, 'arclight-yard', 2).blocker, /Reactivation/);
  kept.day++;
  kept.runDailySimulation();
  assert.equal(active.ship.laidUp, undefined);
  assert.equal(active.orders.hold, true);
});

test('YL2 dismantling checks collateral and hold space and honours the crew plan exactly once', () => {
  const game = newFleetCommandGame({ seed: 2212, shipCount: 2 });
  const entry = game.fleet[0];
  const opts = { dismantle: true, retain: [entry.crew[0].name] };
  assert.match(game.getFleetSaleQuote(entry, opts).blocker, /secured loan/);
  assert.ok(game.payLoanExtra(game.loan.balance).ok);
  if (game.status === 'won') game.continueFreePlay();
  Trade.recoverCargo(game, 'water', Trade.holdFree(game));
  assert.match(game.getFleetSaleQuote(entry, opts).blocker, /hold units/);
  Trade.consumeCargo(game, 'water', Trade.holdUsed(game));
  const q = game.getFleetSaleQuote(entry, opts);
  const before = game.company.cash;
  assert.equal(q.blocker, null);
  assert.ok(game.sellFleetShip(entry.id, opts).ok);
  assert.equal(game.company.cash, before + q.cash);
  assert.equal(game.market.hold.parts.qty, q.materials.parts);
  assert.equal(game.market.hold.metals.qty, q.materials.metals);
  assert.ok(game.company.crew.includes(entry.crew[0]));
  assert.equal(game.getFleetShip(entry.id), null);
  assert.equal(game.sellFleetShip(entry.id, opts).ok, false);
});

test('FP1 a supplied survey opens the Cinder Veil claim race and a rival can take a surveyed site across saves', () => {
  let g = newTerritoryGame({ territory: 'cinder-veil', suppliers: 1 });
  assert.ok(g.territoryAction('pack').ok);
  assert.ok(g.territoryAction('reserve').ok);
  assert.ok(g.travel('veil-pivot').ok);
  play(g, g.ship.travelPlan.daysRemaining);
  assert.ok(g.travel('veil-basin').ok);
  play(g, g.ship.travelPlan.daysRemaining);
  assert.equal(g.outpostAction('file', 'veil-basin').ok, false);
  assert.ok(g.territoryAction('survey').ok);
  assert.ok(g.territoryAction('mark').ok);
  const race = g.outposts.races['veil-basin'];
  const before = roundTrip(g);
  assert.ok(before.outpostAction('file', 'veil-basin').ok);
  assert.equal(before.outpostAction('file', 'veil-basin').ok, false);
  assert.ok(g.travel('veil-pivot').ok);
  play(g, g.ship.travelPlan.daysRemaining);
  assert.ok(g.travel('slag-hook').ok);
  play(g, g.ship.travelPlan.daysRemaining);
  g = roundTrip(g);
  play(g, race.due - g.day);
  assert.equal(g.outposts.races['veil-basin'].claimed, true);
  assert.match(g.outpostAction('file', 'veil-basin').message, /Red Winch Recovery holds/);
  assert.equal(roundTrip(g).outposts.races['veil-basin'].due, race.due);
  assert.ok(systemById['veil-sluice'].connectedSystems.includes('veil-basin'));
});

test('FP2 assigned captains respect loading budgets and deliver saved manifests through construction and resupply', () => {
  let g = newTerritoryGame({ territory: 'cinder-veil', suppliers: 2 });
  const port = 'veil-basin';
  const state = g.uncharted.regions['cinder-veil'];
  state.charted = g.day;
  state.surveyed[port] = { day: g.day, observer: g.ship.captain.name };
  assert.ok(g.outpostAction('file', port).ok);
  const [hauler, helper] = g.fleet;
  assert.ok(g.setFleetOrder(hauler.id, 'spendLimit', 0).ok);
  assert.ok(g.outpostAction('assign', hauler.id).ok);
  const blank = { ...g.outposts.project.stores };
  const fuelBefore = hauler.ship.fuel;
  play(g, 1);
  assert.equal(hauler.ship.travelPlan, null);
  assert.equal(hauler.ship.fuel, fuelBefore);
  assert.deepEqual(g.outposts.project.stores, blank);
  assert.match(g.fleetStatus(hauler).text, /spending limit/);
  assert.ok(g.setFleetOrder(hauler.id, 'spendLimit', 20000).ok);
  assert.ok(g.outpostAction('assign', helper.id).ok);
  play(g, 1);
  const view = g.getOutpostView().active;
  assert.ok(view.inbound.parts > 0 && view.inbound.metals > 0);
  for (const [good, quantity] of Object.entries(view.inbound)) assert.ok(quantity <= view.target[good]);
  assert.ok(g.getFleetShip(hauler.id).ship.travelPlan);
  assert.equal(g.outpostAction('relinquish').ok, false);
  g = roundTrip(g);
  assert.deepEqual(g.getOutpostView().active.inbound, view.inbound);
  for (let i = 0; i < 35 && g.getOutpostView().active.buildBlocker; i++) play(g, 1);
  assert.equal(g.getOutpostView().active.buildBlocker, null);
  assert.ok(g.outpostAction('start').ok);
  play(g, OUTPOST_RULES.buildDays + 18);
  assert.ok(g.outposts.project.opened);
  assert.ok(g.outposts.project.deliveries >= 3);
  assert.ok(g.outposts.project.workDays > 0);
  assert.ok(g.outposts.project.spending > OUTPOST_RULES.filing + OUTPOST_RULES.assembly);
  assert.ok(g.outpostAction('recall', hauler.id).ok);
  for (let i = 0; i < 20 && g.getOutpostAssignment(hauler.id); i++) play(g, 1);
  assert.equal(g.getOutpostAssignment(hauler.id), null);
  assert.equal(g.getFleetShip(hauler.id).ship.location, 'slag-hook');
  assert.equal(roundTrip(g).outposts.project.opened, g.outposts.project.opened);
});

test('FP3 an orbital station consumes fleet deliveries, settles saved export escrow, and pays an armed watch', () => {
  let g = newTerritoryGame({ territory: 'cinder-veil', seed: 4817, suppliers: 3, supplierHulls: ['mule', 'mule', 'warden'] });
  const [freighter, support, guard] = g.fleet;
  const port = 'veil-basin';
  const region = g.uncharted.regions['cinder-veil'];
  region.charted = g.day;
  region.surveyed[port] = { day: g.day, observer: g.ship.captain.name };
  assert.ok(g.outpostAction('file', port).ok);
  const project = g.outposts.project;
  project.started = g.day - OUTPOST_RULES.buildDays;
  project.opened = g.day;
  project.online = true;
  Object.assign(project.stores, OUTPOST_RULES.pantry);
  assert.ok(g.outpostAction('station-plan').ok);
  assert.ok(g.outpostAction('station-build').ok === false);
  for (const entry of [freighter, support]) assert.ok(g.outpostAction('assign', entry.id).ok);
  assert.ok(g.outpostAction('guard', guard.id).ok);
  for (let i = 0; i < 42 && g.getOutpostView().active.station.buildBlocker; i++) play(g, 1);
  assert.equal(g.getOutpostView().active.station.buildBlocker, null);
  assert.ok(g.outpostAction('station-build').ok);
  play(g, STATION_RULES.days);
  assert.equal(g.outposts.project.station.opened, g.day);
  assert.ok(g.outpostAction('station-export').ok);
  for (let i = 0; i < 30 && !g.outposts.project.station.threat; i++) play(g, 1);
  assert.ok(g.outposts.project.station.threat);
  const due = g.outposts.project.station.threat.due;
  const withoutGuard = roundTrip(g);
  assert.ok(withoutGuard.outpostAction('recall', guard.id).ok);
  play(withoutGuard, due - withoutGuard.day);
  assert.equal(withoutGuard.outposts.project.station.breaches, 1);
  assert.ok(withoutGuard.outposts.project.station.integrity < 100);
  play(g, due - g.day);
  assert.equal(g.outposts.project.station.repelled, 1);
  assert.equal(g.outposts.project.station.integrity, 100);
  const sale = () => Object.entries(g.outposts.project.orders).find(([, order]) => order.sale);
  for (let i = 0; i < 35 && !sale(); i++) play(g, 1);
  assert.ok(sale(), 'a returning supplier should carry a booked export');
  const [sellerId, seller] = sale();
  const payment = seller.sale.value;
  const earlierIncome = g.outposts.project.station.income;
  const earlierSales = g.outposts.project.station.sold;
  const stationSave = g.toSave();
  delete stationSave.outposts.projects[stationSave.outposts.selected].orders[sellerId].sale.good;
  g = GameSession.fromSave(stationSave);
  assert.deepEqual(g.getOutpostAssignment(sellerId).sale, seller.sale);
  for (let i = 0; i < 24 && g.outposts.project.station.income === earlierIncome; i++) play(g, 1);
  assert.ok(g.outposts.project.station.sold >= earlierSales + seller.sale.units);
  assert.ok(g.outposts.project.station.income >= earlierIncome + payment);
  assert.ok(g.outposts.project.station.made >= g.outposts.project.station.sold);
});

test('FP5 owned sites advance together and keep their separate suppliers and saved selection', () => {
  let game = newTerritoryGame({ territory: 'cinder-veil', seed: 2197, suppliers: 2 });
  const survey = game.uncharted.regions['cinder-veil'];
  survey.charted = game.day;
  const [first, second] = ['veil-basin', 'veil-sluice'];
  const ships = game.fleet.map(({ id }) => id);
  for (const [index, port] of [first, second].entries()) {
    survey.surveyed[port] = { day: game.day, observer: game.ship.captain.name };
    assert.ok(game.outpostAction('file', port).ok);
    Object.assign(game.outposts.project.stores, game.getOutpostView().active.target);
    assert.ok(game.outpostAction('start').ok);
    assert.ok(game.outpostAction('assign', ships[index]).ok);
  }
  assert.equal(game.outpostAction('assign', ships[0]).ok, false);
  assert.equal(game.outpostAction('file', first).ok, false);
  game = roundTrip(game);
  assert.equal(game.outposts.selected, second);
  assert.equal(game.getOutpostAssignment(ships[0]), game.outposts.projects[first].orders[ships[0]]);
  assert.equal(game.getOutpostAssignment(ships[1]), game.outposts.projects[second].orders[ships[1]]);
  assert.ok(game.outpostAction('select', first).ok);
  play(game, 15);
  assert.ok(game.outposts.projects[first].opened && game.outposts.projects[second].opened);
  assert.ok(game.outposts.projects[first].deliveries > 0 && game.outposts.projects[second].deliveries > 0);
  assert.ok(game.outposts.projects[first].accounts.totals.freight > 0 && game.outposts.projects[second].accounts.totals.freight > 0);
  assert.equal(game.outposts.races[first].claimed, false);
  assert.equal(game.outposts.races[second].claimed, false);
  assert.equal(game.getOutpostView().owned.length, 2);
  const old = game.toSave();
  old.outposts = { project: old.outposts.projects[first], races: old.outposts.races };
  const migrated = GameSession.fromSave(old);
  assert.equal(migrated.outposts.selected, first);
  assert.equal(migrated.getOutpostView().owned.length, 1);
});

function stationForColony() {
  const game = newTerritoryGame({ territory: 'cinder-veil', seed: 2197, suppliers: 1 });
  const port = 'veil-sluice';
  const region = game.uncharted.regions['cinder-veil'];
  region.charted = game.day;
  region.surveyed[port] = { day: game.day, observer: game.ship.captain.name };
  assert.ok(game.outpostAction('file', port).ok);
  const project = game.outposts.project;
  project.started = game.day - OUTPOST_RULES.buildDays;
  project.opened = game.day;
  project.online = true;
  Object.assign(project.stores, OUTPOST_RULES.pantry);
  assert.ok(game.outpostAction('station-plan').ok);
  Object.assign(project.station.materials, STATION_RULES.construction);
  assert.ok(game.outpostAction('station-build').ok);
  play(game, STATION_RULES.days);
  assert.ok(project.station.opened);
  project.station.nextWarning = game.day + 90;
  assert.ok(game.outpostAction('station-factory').ok);
  assert.ok(game.outpostAction('colony-plan').ok);
  Object.assign(project.stores, game.getOutpostView().active.target);
  return game;
}

function buildSurface(game) {
  for (let i = 0; i < 16 && game.getOutpostView().active.colony.readyToBuild; i++) play(game, 1);
  assert.ok(game.outpostAction('colony-build').ok);
  play(game, COLONY_RULES.buildDays);
  assert.ok(game.outpostAction('colony-land').ok);
}

function freightTestColonies() {
  const game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days);
  const from = game.outposts.selected;
  const to = 'veil-basin';
  const survey = game.uncharted.regions['cinder-veil'];
  survey.surveyed[to] = { day: game.day, observer: game.ship.captain.name };
  game.outposts.races[to] = { ...game.outposts.races[to], due: game.day + 14, claimed: false };
  assert.ok(game.outpostAction('file', to).ok);
  const source = game.outposts.projects[from];
  const dest = game.outposts.projects[to];
  const colony = JSON.parse(JSON.stringify(source.colony));
  Object.assign(dest, { started: source.started, opened: source.opened, online: true,
    station: JSON.parse(JSON.stringify(source.station)), colony,
    stores: { metals: 0, parts: 0, food: 25, water: 25, fuel: 10, medicine: 6 } });
  source.stores.metals = 18;
  source.stores.food = 38;
  return { game, from, to };
}

test('NF1 outside inter-colony freight saves its reservation and moves real goods into the destination', () => {
  let { game, from, to } = freightTestColonies();
  const freight = () => game.getFrontierFreightView();
  const action = (mode, payload) => game.frontierFreightAction(mode, payload);
  assert.ok(action('fund', { amount: 15000 }).ok);
  assert.ok(action('post', { from, to, good: 'metals', units: 6 }).ok);
  play(game, 1);
  const t = freight().active[0], bid = t.bids.at(-1);
  assert.ok(bid);
  const stock = game.outposts.projects[from].stores.metals;
  assert.ok(action('award', { id: t.id, carrier: bid.id }).ok);
  assert.equal(game.outposts.projects[from].stores.metals, stock - 6);
  assert.equal(game.outposts.projects[to].networkInbound.metals, 6);
  assert.equal(action('post', { from, to, good: 'metals', units: 6 }).ok, false);
  assert.equal(game.outpostAction('relinquish').ok, false);
  game = roundTrip(game);
  assert.equal(game.outposts.projects[to].networkInbound.metals, 6);
  assert.equal(freight().held, bid.escrow);
  play(game, 1);
  assert.equal(freight().active[0].cargo, 6);
  game = roundTrip(game);
  for (let i = 0; i < 20 && !freight().history.length; i++) play(game, 1);
  const receipt = freight().history[0];
  assert.equal(receipt.delivered, 6);
  assert.equal(receipt.carrier, bid.carrier);
  assert.equal(freight().cash + receipt.spent, 15000);
  assert.equal(freight().held, 0);
  assert.equal(game.outposts.projects[to].stores.metals, 6);
  assert.equal(game.outposts.projects[to].networkInbound.metals ?? 0, 0);
});

test('NF2 a company freighter crosses the colony corridor and releases at harbor with actual costs', () => {
  let { game, from, to } = freightTestColonies();
  const freight = () => game.getFrontierFreightView();
  assert.ok(game.frontierFreightAction('post', { from, to, good: 'metals', units: 5 }).ok);
  const id = freight().active[0].id;
  const ship = freight().active[0].own.find((entry) => !entry.blocker);
  assert.ok(ship, JSON.stringify(freight().active[0].own));
  assert.ok(game.frontierFreightAction('own', { id, carrier: ship.id }).ok);
  assert.equal(game.outpostAction('assign', ship.id).ok, false);
  assert.equal(game.getFrontierFreightAssignment(ship.id).phase, 'pickup');
  for (let i = 0; i < 20 && freight().active[0]?.phase === 'pickup'; i++) play(game, 1);
  assert.equal(freight().active[0]?.cargo, 5, JSON.stringify(freight().active));
  game = roundTrip(game);
  for (let i = 0; i < 30 && !freight().history.length; i++) play(game, 1);
  const receipt = freight().history[0];
  assert.equal(receipt?.delivered, 5, JSON.stringify(freight().active));
  assert.equal(receipt.carrier, ship.name);
  assert.ok(receipt.closed > receipt.landed);
  assert.ok(receipt.spent > 0);
  assert.equal(game.getFrontierFreightAssignment(ship.id), null);
  assert.equal(game.getFleetShip(ship.id).ship.location, 'slag-hook');
});

test('NF3 a public buyer pays for colony stock once, and leaving the order unawarded costs nothing', () => {
  let { game, from } = freightTestColonies();
  const to = 'slag-hook';
  const freight = () => game.getFrontierFreightView();
  const action = (mode, payload) => game.frontierFreightAction(mode, payload);
  assert.ok(action('fund', { amount: 15000 }).ok);
  assert.ok(action('post', { from, to, good: 'food', units: 4 }).ok);
  const id = freight().active[0].id;
  play(game, 1);
  const bid = freight().active[0].bids.at(-1);
  assert.ok(bid);
  assert.ok(action('award', { id, carrier: bid.id }).ok);
  for (let i = 0; i < 25 && !freight().history.length; i++) play(game, 1);
  const sold = freight().history[0];
  assert.equal(sold.delivered, 4);
  assert.ok(sold.earned > 0);
  assert.equal(game.frontierFreight.markets[to] + sold.earned, 15000);
  game = roundTrip(game);
  const oldSales = game.outposts.projects[from].accounts.totals.sales;
  game.outposts.projects[from].stores.food = 28;
  assert.ok(action('post', { from, to, good: 'food', units: 1 }).ok);
  play(game, 15);
  assert.equal(freight().history[0].result, 'Expired without award');
  assert.equal(freight().history[0].spent, 0);
  assert.equal(game.outposts.projects[from].accounts.totals.sales, oldSales);
});

test('NF4 canceling an assigned colony tender releases the staged cargo and an outside import pays for market stock', () => {
  let { game, from, to } = freightTestColonies();
  const freight = () => game.getFrontierFreightView();
  const action = (mode, payload) => game.frontierFreightAction(mode, payload);
  assert.ok(action('fund', { amount: 15000 }).ok);
  assert.ok(action('post', { from, to, good: 'metals', units: 6 }).ok);
  play(game, 1);
  const { id, bids } = freight().active[0];
  const stage = game.outposts.projects[from].stores.metals;
  assert.ok(action('award', { id, carrier: bids[0].id }).ok);
  game = roundTrip(game);
  assert.equal(game.outposts.projects[from].stores.metals, stage - 6);
  assert.ok(action('cancel', { id }).ok);
  assert.equal(game.outposts.projects[from].stores.metals, stage);
  assert.equal(freight().cash, 15000);
  assert.ok(action('post', { from: 'slag-hook', to, good: 'medicine', units: 3 }).ok);
  play(game, 1);
  const importOrder = freight().active[0];
  const bid = importOrder.bids.at(-1);
  assert.ok(action('award', { id: importOrder.id, carrier: bid.id }).ok);
  for (let i = 0; i < 20 && freight().active.length; i++) play(game, 1);
  const receipt = freight().history[0];
  assert.equal(receipt.delivered, 3);
  assert.ok(receipt.spent > bid.fee);
  assert.equal(freight().cash + receipt.spent, 15000);
  assert.equal(receipt.earned, 0);
});

function colonyLogisticsOffice(game) {
  game.ship.location = 'new-canaan';
  game.generateRecruitmentPool();
  assert.ok(game.leaseCompanyOffice('new-canaan').ok);
  return hireDeskWorker(game, 'logistics', 'engineering');
}

test('CRS1 a posted logistics officer books a standing transfer on the authorized ship and saves its accounts', () => {
  let { game, from, to } = freightTestColonies();
  const employee = colonyLogisticsOffice(game);
  const ship = game.fleet[0].id;
  const config = { from, to, good: 'metals', target: 6, lot: 6, interval: 3, ship, maxBid: 0 };
  assert.ok(game.colonySupplyAction('save', config).ok);
  const route = () => game.getColonySupplyView().routes[0];
  const stock = game.outposts.projects[from].stores.metals;
  play(game, 1);
  assert.equal(game.getColonySupplyView().officer, employee);
  assert.equal(route().own, 1);
  assert.equal(route().jobs[0].phase, 'pickup');
  assert.equal(game.getFrontierFreightAssignment(ship).standing, route().id);
  assert.ok(game.outposts.projects[from].stores.metals <= stock - 6);
  game = roundTrip(game);
  assert.equal(route().jobs.length, 1);
  assert.ok(game.colonySupplyAction('pause', { id: route().id }).ok);
  for (let n = 0; n < 35 && !route().delivered; n++) play(game, 1);
  assert.equal(route().delivered, 6);
  assert.ok(route().cost > 0);
  assert.equal(route().hired, 0);
  assert.equal(route().paused, true);
  assert.equal(game.getFrontierFreightView().history[0].standing, route().id);
});

test('CRS2 HQ covers a busy supplier with a funded staging bid and delivers real shuttle fuel', () => {
  let { game, from, to } = freightTestColonies();
  colonyLogisticsOffice(game);
  assert.ok(game.outpostAction('select', from).ok);
  const id = game.fleet[0].id;
  assert.ok(game.outpostAction('assign', id).ok);
  assert.ok(game.frontierFreightAction('fund', { amount: 40000 }).ok);
  const config = { from, to, good: 'fuel', target: 24, lot: 16, interval: 2, ship: id, maxBid: 1, fallback: true };
  game.outposts.projects[from].stores.fuel = 0;
  game.outposts.projects[to].stores.fuel = 1;
  assert.ok(game.colonySupplyAction('save', config).ok);
  play(game, 3);
  const route = () => game.getColonySupplyView().routes[0];
  assert.equal(route().own, 0);
  assert.equal(route().hired, 0);
  assert.match(route().note, /ceiling/);
  assert.ok(game.colonySupplyAction('save', { ...config, id: route().id, maxBid: 25000 }).ok);
  for (let n = 0; n < 7 && !route().hired; n++) play(game, 1);
  assert.equal(route().hired, 1, JSON.stringify({ route: route(), bids: game.getFrontierFreightView().active }));
  const order = game.getFrontierFreightView().active.find(({ standing }) => standing === route().id);
  assert.equal(order.from, 'slag-hook');
  assert.equal(order.good, 'fuel');
  const awardedId = order.id;
  game = roundTrip(game);
  assert.ok(game.colonySupplyAction('pause', { id: route().id }).ok);
  for (let n = 0; n < 20 && !route().delivered; n++) play(game, 1);
  assert.ok(route().delivered > 0);
  assert.ok(game.outposts.projects[to].stores.fuel > 1);
  const receipt = game.getFrontierFreightView().history.find(({ id: tenderId }) => tenderId === awardedId);
  assert.ok(receipt.spent > receipt.fee);
  assert.equal(route().cost, receipt.spent);
  assert.equal(route().stagingDelivered, receipt.delivered);
});

test('CRS3 HQ downsizes an expensive load within its bid ceiling and while vacant only existing cargo flies', () => {
  let { game, to } = freightTestColonies();
  colonyLogisticsOffice(game);
  assert.ok(game.frontierFreightAction('fund', { amount: 40000 }).ok);
  game.outposts.projects[to].stores.fuel = 0;
  const config = { from: 'slag-hook', to, good: 'fuel', target: 30, lot: 30, interval: 3, maxBid: 1 };
  assert.ok(game.colonySupplyAction('save', config).ok);
  play(game, 2);
  const view = () => game.getColonySupplyView().routes[0];
  const original = game.getFrontierFreightView().active.find(({ standing }) => standing === view().id);
  assert.ok(original.bids.length > 0);
  const maxBid = Math.floor(Math.min(...original.bids.map(({ escrow }) => escrow)) * 0.68);
  assert.ok(game.colonySupplyAction('save', { ...config, maxBid, id: view().id }).ok);
  for (let n = 0; n < 7 && !view().hired; n++) play(game, 1);
  const awarded = game.getFrontierFreightView().active.find(({ firm }) => firm);
  assert.ok(awarded);
  assert.ok(awarded.units >= 10 && awarded.units < original.units);
  assert.ok(awarded.escrow <= maxBid);
  assert.ok(game.officeDeskAction('post', 'logistics', '').ok);
  game = roundTrip(game);
  for (let n = 0; n < 24 && !view().last; n++) play(game, 1);
  assert.equal(view().hired, 1);
  assert.ok(view().delivered > 0 && view().delivered <= awarded.units);
  assert.equal(game.getColonySupplyView().officer, undefined);
});

function returnFreightFixture(own) {
  const { game, from, to } = freightTestColonies();
  colonyLogisticsOffice(game);
  const project = game.outposts.projects[to];
  game.outpostAction('trade-agreement');
  project.station.parts = 35;
  project.station.made = 35;
  project.station.running = false;
  project.station.nextWarning = game.day + 70;
  if (own) Object.assign(project.stores, { food: 64, water: 58, fuel: 25, medicine: 12, parts: 22 });
  assert.ok(game.frontierFreightAction('fund', { amount: 40000 }).ok);
  const ship = own ? game.fleet[0].id : null;
  assert.ok(game.colonySupplyAction('save', { from: own ? 'slag-hook' : from, to, good: 'metals', target: 6, lot: 6, interval: 8,
    maxBid: own ? 0 : 12000, ship, returnEnabled: true }).ok);
  for (let i = 0; i < 30 && !game.frontierFreight.active.some(({ returnLoad }) => returnLoad); i++) play(game, 1);
  const t = game.frontierFreight.active.find(({ returnLoad }) => returnLoad);
  assert.ok(t, JSON.stringify({ route: game.getColonySupplyView().routes, store: project.stores, parts: project.station.parts,
    online: project.online, integrity: project.station.integrity, history: game.frontierFreight.history }));
  assert.equal(t.returnLoad.result, 'Loaded');
  return { game, to, t };
}

test('CRS7 the HQ floor and seven-day spending limit govern concurrent routine freight awards and survive reload', () => {
  let { game, from, to } = freightTestColonies();
  colonyLogisticsOffice(game);
  assert.ok(game.frontierFreightAction('fund', { amount: 40000 }).ok);
  assert.ok(game.colonySupplyAction('budget', { floor: game.company.cash + 1, ceiling: '' }).ok);
  for (const port of [from, to]) {
    game.outposts.projects[port].stores.fuel = 0;
    assert.ok(game.colonySupplyAction('save', { from: 'slag-hook', to: port, good: 'fuel',
      target: 6, lot: 6, interval: 4, maxBid: 15000 }).ok);
  }
  play(game, 2);
  assert.equal(game.getColonySupplyView().budget.protectedCash, true);
  assert.equal(game.frontierFreight.active.filter(({ firm }) => firm).length, 0);
  const offers = game.getFrontierFreightView().active.filter(({ standing }) => standing).map(({ bids }) => bids[0].escrow);
  assert.equal(offers.length, 2);
  const ceiling = Math.max(...offers);
  assert.ok(game.colonySupplyAction('budget', { floor: 5000, ceiling }).ok);
  play(game, 1);
  const awards = game.frontierFreight.active.filter(({ firm }) => firm);
  assert.equal(awards.length, 1);
  assert.ok(awards[0].escrow <= ceiling);
  assert.ok(game.getColonySupplyView().budget.room < Math.min(...offers));
  game = roundTrip(game);
  assert.equal(game.getColonySupplyView().budget.ceiling, ceiling);
  assert.equal(game.getColonySupplyView().budget.escrow, awards[0].escrow);
  const waiting = game.getFrontierFreightView().active.find(({ phase }) => phase === 'open');
  const secondCeiling = ceiling + Math.max(...waiting.bids.map((bid) => bid.escrow));
  assert.ok(game.colonySupplyAction('budget', { floor: 5000, ceiling: secondCeiling }).ok);
  play(game, 1);
  assert.equal(game.frontierFreight.active.filter(({ firm }) => firm).length, 2);
  assert.ok(game.getColonySupplyView().budget.paid + game.getColonySupplyView().budget.escrow <= secondCeiling);
  assert.ok(game.colonySupplyAction('budget', { floor: 5000, ceiling: 0 }).ok);
  const id = awards[0].id;
  for (let day = 0; day < 20 && !game.frontierFreight.history.some((order) => order.id === id); day++) play(game, 1);
  assert.ok(game.frontierFreight.history.some((order) => order.id === id && order.delivered > 0));
  assert.equal(game.colonySupply.routes.reduce((sum, route) => sum + route.hired, 0), 2);
});

test('CRS8 only a forecast emergency on an authorized route can use the separately funded reserve', () => {
  let { game, to } = freightTestColonies();
  colonyLogisticsOffice(game);
  const project = game.outposts.projects[to];
  assert.ok(game.frontierFreightAction('fund-emergency', { amount: 15000 }).ok);
  assert.ok(game.colonySupplyAction('budget', { floor: 2000, ceiling: 0 }).ok);
  project.stores.fuel = 0;
  const config = { from: 'slag-hook', to, good: 'fuel', target: 12, lot: 6, interval: 3, maxBid: 15000 };
  assert.ok(game.colonySupplyAction('save', config).ok);
  play(game, 2);
  assert.equal(game.frontierFreight.emergencyCash, 15000);
  assert.ok(game.colonySupplyAction('save', { ...config, id: game.colonySupply.routes[0].id, emergency: true }).ok);
  for (let day = 0; day < 6 && !game.frontierFreight.active.some((t) => t.emergency); day++) play(game, 1);
  const award = game.frontierFreight.active.find((t) => t.emergency);
  assert.ok(award?.escrow > 0);
  assert.equal(game.frontierFreight.cash, 0);
  assert.equal(award.escrow + game.frontierFreight.emergencyCash, 15000);
  game = roundTrip(game);
  assert.ok(game.frontierFreight.active.some((t) => t.id === award.id && t.emergency));
  assert.equal(game.getColonySupplyView().budget.escrow, 0);
  assert.ok(game.frontierFreightAction('cancel', { id: award.id }).ok);
  assert.equal(game.frontierFreight.emergencyCash, 15000);
  assert.equal(game.getFrontierFreightView().cashReport.unclassifiedHeld, 0);
});

test('CRS9 HQ forecasts a surface shortage before a booked late load can reach orbit without changing the save', () => {
  const { game, to } = freightTestColonies();
  colonyLogisticsOffice(game);
  assert.ok(game.frontierFreightAction('fund', { amount: 15000 }).ok);
  assert.ok(game.frontierFreightAction('post', { from: 'slag-hook', to, good: 'food', units: 12 }).ok);
  play(game, 1);
  const order = game.getFrontierFreightView().active.find((t) => t.good === 'food');
  assert.ok(game.frontierFreightAction('award', { id: order.id, carrier: order.bids[0].id }).ok);
  game.frontierFreight.active.find((t) => t.id === order.id).eta = game.day + 12;
  const project = game.outposts.projects[to];
  project.stores.food = 4;
  project.colony.stock.food = 5;
  project.colony.nextFarm = game.day + 3;
  assert.ok(game.colonySupplyAction('save', { from: 'slag-hook', to, good: 'food', target: 12, lot: 6, interval: 3, maxBid: 15000 }).ok);
  const before = strip(game.toSave());
  const forecast = game.getColonySupplyView().routes[0];
  assert.ok(forecast.current + forecast.inbound >= forecast.effectiveTarget);
  assert.ok(forecast.firstShort > game.day);
  assert.ok(forecast.landingDay > forecast.firstShort);
  assert.equal(forecast.lateLoad, true);
  assert.deepEqual(strip(game.toSave()), before);
});

test('CRS4 a hired return load locks paid demand, saves aboard, then settles once with a commission', () => {
  let { game, to, t } = returnFreightFixture(false);
  const reserved = t.returnLoad.manifest.find(({ good }) => good === 'parts').units;
  assert.equal(game.getOutpostView().active.commerce.lines.find(({ good }) => good === 'parts').booked, reserved);
  assert.ok(game.colonySupplyAction('pause', { id: t.standing }).ok);
  game = roundTrip(game);
  assert.equal(game.getOutpostView().active.commerce.lines.find(({ good }) => good === 'parts').booked, reserved);
  for (let i = 0; i < 22 && !game.frontierFreight.history.some(({ id }) => id === t.id); i++) play(game, 1);
  const row = game.frontierFreight.history.find(({ id }) => id === t.id);
  assert.ok(row?.returnLoad.sale > 0);
  assert.equal(row.earned, row.returnLoad.sale);
  assert.equal(row.returnLoad.fee, Math.floor(row.earned / 5));
  assert.equal(row.spent - row.spentAtLanding, row.returnLoad.fee);
  assert.ok(row.quote.cost > 0);
  assert.equal(game.outposts.projects[to].accounts.totals.sales, row.earned);
  assert.equal(game.getColonySupplyView().routes[0].returnSales, row.earned);
  assert.equal(game.getOutpostView().active.commerce.lines.find(({ good }) => good === 'parts').booked, 0);
  const report = game.getFrontierFreightView().cashReport;
  assert.equal(report.funded, 40000);
  assert.equal(report.unclassifiedFree, 0);
  assert.equal(report.unclassifiedHeld, 0);
  assert.equal(report.cargo + report.carrier, row.spentAtLanding);
  assert.equal(report.reserved - report.released, row.spentAtLanding);
  const before = game.company.cash;
  assert.ok(game.frontierFreightAction('withdraw').ok);
  const after = game.getFrontierFreightView().cashReport;
  assert.equal(game.company.cash - before, report.closingFree);
  assert.equal(after.withdrawn, report.closingFree);
  assert.equal(after.closingFree, 0);
  assert.equal(after.unclassifiedFree, 0);
  game = roundTrip(game);
  play(game, 3);
  assert.equal(game.outposts.projects[to].accounts.totals.sales, row.earned);
});

test('CRS10 an exhausted cooperative protects existing booked cash and pays only actual receipts', () => {
  let { game, to, t } = returnFreightFixture(false);
  assert.ok(game.colonySupplyAction('pause', { id: t.standing }).ok);
  const quote = game.getColonySupplyView().sites.find((site) => site.id === to).buyer;
  assert.ok(quote.locked > 0);
  game.outposts.projects[to].commerce.cash = quote.locked;
  game = roundTrip(game);
  assert.equal(game.getColonySupplyView().sites.find((site) => site.id === to).buyer.availableCash, 0);
  for (let day = 0; day < 22 && !game.frontierFreight.history.some(({ id }) => id === t.id); day++) play(game, 1);
  const receipt = game.frontierFreight.history.find(({ id }) => id === t.id);
  assert.ok(receipt.earned > 0 && receipt.earned <= quote.locked);
  const buyer = game.getColonySupplyView().sites.find((site) => site.id === to).buyer;
  const fitted = buyer.fitted - quote.fitted;
  assert.ok(fitted > 0 && fitted <= buyer.lines.find(item => item.good === 'parts').sold);
  const replenished = fitted * buyer.lines.find(item => item.good === 'parts').price;
  assert.equal(buyer.cash - replenished, quote.locked - receipt.earned);
  assert.equal(buyer.paid - quote.paid, receipt.earned);
  assert.deepEqual(roundTrip(game).getColonySupplyView().sites.find(site => site.id === to).buyer, buyer);
  assert.equal(buyer.locked, 0);
});

test('CRS5 a missed return deadline releases the buyer commitment, with no sale and no returned cargo', () => {
  let { game, to, t } = returnFreightFixture(false);
  const parts = game.outposts.projects[to].station.parts;
  assert.ok(game.colonySupplyAction('pause', { id: t.standing }).ok);
  const closed = Reach.forceCondition(game, 'blockade', Reach.laneKey(t.path[t.step], t.path[t.step + 1]));
  assert.ok(closed);
  closed.until = t.returnLoad.due + 3;
  game = roundTrip(game);
  play(game, t.returnLoad.due + 1 - game.day);
  const row = game.frontierFreight.history.find(({ id }) => id === t.id);
  assert.ok(row.delivered > 0);
  assert.ok(row.spent > 0);
  assert.equal(row.returnLoad.result, 'Missed buyer deadline');
  assert.equal(row.earned, 0);
  assert.equal(game.getColonySupplyView().routes[0].failedReturns, 1);
  assert.equal(game.getOutpostView().active.commerce.lines.find(({ good }) => good === 'parts').booked, 0);
  assert.ok(game.outposts.projects[to].station.parts <= parts);
});

test('CRS6 an owned freighter sells its paid return cargo at safe harbor with full ship costs', () => {
  let { game, t } = returnFreightFixture(true);
  assert.ok(game.colonySupplyAction('pause', { id: t.standing }).ok);
  game = roundTrip(game);
  for (let i = 0; i < 32 && !game.frontierFreight.history.some(({ id }) => id === t.id); i++) play(game, 1);
  const row = game.frontierFreight.history.find(({ id }) => id === t.id);
  assert.ok(row?.earned > 0);
  assert.equal(row.returnLoad.fee, 0);
  assert.ok(row.spent > t.spent);
  assert.ok(row.spent > row.spentAtLanding);
  assert.ok(row.quote.returnDays > 0);
  assert.equal(game.getFleetShip(row.ship).ship.location, row.returnLoad.depot);
});

test('CL1 orbital goods need powered shuttle trips and a paid founding flight before the colony has residents', () => {
  let game = stationForColony();
  assert.equal(game.outpostAction('colony-build').ok, false);
  assert.equal(game.outpostAction('colony-land').ok, false);
  assert.equal(game.outposts.project.colony.stock.food, 0);
  const drum = game.outposts.project.stores.fuel;
  play(game, 1);
  assert.equal(game.outposts.project.stores.fuel, drum - 1);
  assert.ok(game.outposts.project.colony.stock.food > 0);
  assert.ok(game.outposts.project.colony.delivered <= COLONY_RULES.shuttle.cargo);
  buildSurface(game);
  const launch = game.outposts.project.colony.landing;
  assert.equal(game.outposts.project.colony.population, 0);
  assert.equal(game.outpostAction('colony-land').ok, false);
  game = roundTrip(game);
  assert.deepEqual(game.outposts.project.colony.landing, launch);
  play(game, COLONY_RULES.landing.days - 1);
  assert.equal(game.outposts.project.colony.population, 0);
  play(game, 1);
  assert.equal(game.outposts.project.colony.population, COLONY_RULES.landing.people);
  const view = game.getColonySupplyView();
  const site = view.sites.find(({ id }) => id === game.outposts.project.port);
  assert.equal(site.forecast.orbit.food, game.outposts.project.stores.food);
  assert.equal(site.forecast.surface.food, game.outposts.project.colony.stock.food);
  assert.ok(site.forecast.due > game.day);
  assert.ok(site.forecast.needs.every(({ day }) => day > game.day));
  assert.ok(site.bills.upkeepSince <= game.day);
});

test('CL2 shortages hurt surface health and materials hurt maintenance, then booked colony ore pays on a fleet return', () => {
  let game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days);
  const project = game.outposts.project;
  const colony = project.colony;
  assert.ok(colony.opened);
  const healthy = colony.health;
  Object.assign(project.stores, { food: 0, medicine: 0, fuel: 0 });
  Object.assign(colony.stock, { food: 0, medicine: 0, parts: 0, metals: 0 });
  play(game, 8);
  assert.ok(colony.health < healthy);
  assert.ok(colony.habitat < 100);
  assert.ok(colony.shortages.includes('medicine'));
  const harmed = colony.health;
  const damaged = colony.habitat;
  Object.assign(project.stores, game.getOutpostView().active.target);
  play(game, 12);
  assert.ok(colony.health > harmed);
  assert.ok(colony.habitat > damaged);
  assert.ok(colony.ore > 0, 'shuttle should have lifted locally produced ore into the orbital warehouse');
  assert.ok(game.outpostAction('colony-export').ok);
  const id = game.fleet[0].id;
  assert.ok(game.outpostAction('assign', id).ok);
  for (let i = 0; i < 20 && !game.getOutpostAssignment(id)?.sale; i++) play(game, 1);
  const sale = game.getOutpostAssignment(id).sale;
  assert.ok(sale, `No orbital ore booking on day ${game.day}. ${game.fleetStatus(game.getFleetShip(id)).text} · ${colony.ore} ore waiting`);
  assert.equal(sale.good, 'ore');
  assert.equal(colony.income, 0);
  assert.equal(colony.buyer + sale.value, COLONY_RULES.export.budget);
  game = roundTrip(game);
  assert.deepEqual(game.getOutpostAssignment(id).sale, sale);
  for (let i = 0; i < 20 && !game.outposts.project.colony.income; i++) play(game, 1);
  assert.equal(game.outposts.project.colony.income, sale.value);
  assert.equal(game.outposts.project.colony.sold, sale.units);
});

function gridColony() {
  const g=stationForColony();
  buildSurface(g);
  play(g,COLONY_RULES.landing.days);
  const c=g.outposts.project.colony;
  Object.assign(c.stock,COLONY_RULES.surface);
  g.company.cash+=100000;
  return g;
}

function stockedDays(g,n) {
  for (let i=0;i<n;i++) {
    const p=g.outposts.project;
    Object.assign(p.stores, g.getOutpostView().active.target);
    Object.assign(p.colony.stock,COLONY_RULES.surface);
    play(g,1);
  }
}

const town = g => g.getOutpostView().active.colony.zoning;
const siteAt = (g,id) => town(g).plots.find(p=>p.id===id);

const seat=(g,value)=>g.outpostAction('council',value);
const cabinet=g=>g.getOutpostView().active.council;
const appoint=(g,...commands)=>commands.forEach(cmd=>assert.ok(seat(g,cmd).ok,cmd));
function townOfficer(g) {
  const crew=g.company.crew;
  while(g.activeCrew().length<=g.ship.minCrew || !crew.some(p=>!p.isPartner&&!p.isFounder&&!p.post&&p.isFit&&p!==g.ship.captain))
    crew.push(g.crewGenerator.generateCandidate());
  g.ship.crewCount=crew.length;
  return crew.findIndex(p=>!p.isPartner&&!p.isFounder&&!p.post&&p.isFit&&p!==g.ship.captain);
}

test('BAL1 a governor must be authorized separately to buy freight and leaves owner postings alone',()=>{
  let g=gridColony();
  assert.equal(seat(g,'supplies:50000').ok,false);
  appoint(g,'hire:governor:0');
  assert.equal(cabinet(g).supplies.limit,0);
  assert.equal(seat(g,'supplies:999999').ok,false);
  g.outposts.project.stores.parts=0;
  assert.ok(g.outpostAction('tender-post','parts:6').ok);
  const id=g.outposts.project.tenders.active.at(-1).id;
  g.outposts.project.stores.medicine=0;
  appoint(g,'supplies:50000');
  play(g,1);
  const order=g.outposts.project.tenders.active.find(t=>t.governor);
  assert.ok(order);
  g=roundTrip(g);
  assert.ok(g.outposts.project.tenders.active.find(t=>t.id===order.id).governor);
  play(g,3);
  const book=g.outposts.project.tenders;
  assert.equal(book.active.find(t=>t.id===id).phase,'open');
  const used=cabinet(g).supplies.committed;
  assert.ok(used>0 && used<=50000);
  assert.equal(cabinet(g).auto,false);
  appoint(g,'supplies:0','supplies:15000','release:governor');
  g=roundTrip(g);
  assert.equal(cabinet(g).supplies.limit,0);
  assert.equal(cabinet(g).supplies.committed,used);
  play(g,cabinet(g).reset-g.day);
  assert.equal(cabinet(g).supplies.committed,0);
});

test('BAL2 low cash blocks a governor award and lowering the limit never refunds old commitments',()=>{
  const g=gridColony();
  appoint(g,'hire:governor:1','floor:250000','supplies:15000');
  g.company.cash=190000;
  g.outposts.project.stores.food=0;
  g.outposts.project.stores.medicine=0;
  play(g,4);
  assert.equal(cabinet(g).supplies.committed,0);
  appoint(g,'floor:10000');
  play(g,9);
  const amount=cabinet(g).supplies.committed;
  assert.ok(amount>0 && amount<=15000);
  appoint(g,'supplies:0');
  play(g,1);
  assert.equal(cabinet(g).supplies.committed,amount);
});

test('BAL3 the skiff keeps the opening quotes and must share later salvage proceeds',()=>{
  const g=newDerelictGame({tiered:true});
  const lead=()=>g.getCommissionOffers().find(j=>j.type==='Salvage Lead');
  const start=lead();
  assert.ok(start);
  g.derelict.status='lost';
  const work=lead();
  assert.equal(work.payout,Math.round(start.payout*.42));
  assert.ok(work.commission.reserved<start.commission.reserved);
  assert.ok(g.getContractPayout(work)<g.getContractPayout(start));
  const key=work.commission.region+'/salvager';
  g.specialistWork.accounts[key]={day:g.day,balance:50000,completed:160,paid:0,failed:0};
  assert.ok(lead().notes.some(note=>note.includes('backlog')));
});

test('BAL4 repeated wealth and jobs cannot erase the cost of losing ships and people',()=>{
  const g=newDerelictGame({tiered:true});
  g.company.cash=9000000;
  g.stats.missionsSucceeded=4000;
  const before=computeCareer(g);
  g.stats.crewDeaths=19;
  g.stats.flagshipsLost=10;
  g.comeback.rebuilt=9;
  const after=computeCareer(g);
  assert.equal(before.score-after.score,35*19+65*10-90);
  assert.notEqual(after.grade,'S');
  assert.equal(after.netWorth.total,before.netWorth.total);
});

test('BAL5 charter registration is included exactly once and a fleet search cooldown survives reload',()=>{
  const g=newFleetCommandGame({shipCount:4});
  g.fleet[0].lastSearchDay=g.day;
  assert.equal(roundTrip(g).fleet[0].lastSearchDay,g.day);
  const withLicence=fleetAcquisition(g);
  g.fleetCommand.chartered=false;
  const without=fleetAcquisition(g);
  assert.equal(without.comparison.charter,65000);
  assert.equal(withLicence.budget.cash.closing-without.budget.cash.closing,65000);
  assert.equal(without.comparison.keep,g.getCashProjection(without.wait+without.berthDays).closingCash);
});


test('BAL6 sustained deep default closes an operating company, with a reset and save-safe warning',()=>{
  let g=newTestGame();
  openDefault(g);
  const limit=g.getDebtRecovery().window.limit;
  g.company.cash=-limit-1;
  play(g,5);
  assert.equal(g.getDebtRecovery().window.days,23);
  assert.ok(g.getDebtRecovery().window.warning);
  g=roundTrip(g);
  assert.equal(g.getDebtRecovery().window.days,23);
  g.company.cash=-limit;
  g.checkSolvency();
  assert.equal(g.getDebtRecovery().window.days,28);
  g.company.cash=-limit-1;
  play(g,27);
  assert.equal(g.isOver,false);
  assert.equal(g.getDebtRecovery().window.days,1);
  play(g,1);
  assert.equal(g.endReason,'bankrupt');
});

test('BAL7 ordinary default still allows trading, and being ashore does not close the business',()=>{
  const g=newTestGame();
  openDefault(g);
  for(let i=0;i<35;i++){
    g.company.cash=-g.getDebtRecovery().window.limit+1;
    g.checkSolvency();
  }
  assert.equal(g.isOver,false);
  assert.ok(g.debtAction('surrender','flagship').ok);
  g.company.cash=-50000;
  play(g,32);
  assert.ok(g.comeback.ashore && !g.isOver);
});

test('BAL8 a broker search is opt-in, obeys the spending cap and survives a reload',()=>{
  let g=newFleetCommandGame({shipCount:2});
  const id=g.fleet[0].id;
  assert.equal(g.fleet[0].orders.search,'local');
  assert.ok(!g.setFleetOrder(id,'search','unlimited').ok);
  assert.ok(g.setFleetOrder(id,'search','broker').ok);
  g=roundTrip(g);
  assert.equal(g.fleet[0].orders.search,'broker');
  for(const [limit,authority,expected] of [[0,'independent',false],[5000,'approval',false],[5000,'independent',true]]){
    const r=roundTrip(g);
    assert.ok(r.setFleetOrder(id,'hold',false).ok);
    assert.ok(r.setFleetOrder(id,'authority',authority).ok);
    assert.ok(r.setFleetOrder(id,'spendLimit',limit).ok);
    play(r,1);
    const e=r.fleet[0];
    assert.equal(e.reports.some(x=>x.includes('Broker search')),expected);
    if(expected)assert.ok(e.dailySpend.amount>=120);
    assert.equal(roundTrip(r).fleet[0].totals.brokerFees??0,expected?120:0);
  }
});

test('BAL9 impounded ships do not refill empty bunks with paid hires',()=>{
  const g=newFleetCommandGame({shipCount:2}),e=g.fleet[0];
  e.ship.location='arclight-yard';
  e.orders.staffing='manual';
  openDefault(g);
  play(g,3);
  assert.ok(g.getDebtRecovery().holds.some(x=>x.id===e.id));
  e.orders.staffing='full';
  const crew=e.crew.length;
  play(g,2);
  assert.equal(e.crew.length,crew);
});

test('BAL10 captains resume recruitment when former crew have been paid',()=>{
  const {g,e}=fleetGame();
  g.setFleetOrder(e.id,'hold',true);
  g.setFleetOrder(e.id,'staffing','full');
  g.wageClaims.push({name:'Test former hand',owed:400,since:g.day});
  const before=e.crew.length;
  play(g,1);
  assert.equal(e.crew.length,before);
  assert.ok(g.debtAction('wages').ok);
  play(g,1);
  assert.ok(e.crew.length>before);
});

test('BAL11 automatic hires need funded payroll after a wage walkout',()=>{
  const {g,e}=fleetGame();
  g.setFleetOrder(e.id,'hold',true);
  g.setFleetOrder(e.id,'staffing','full');
  const person=g.company.crew.find(p=>!p.isFounder && !p.isPartner && p!==g.ship.captain);
  g.recordCrewDeparture(person,g.ship,'arrears');
  g.removeCrewMember(person);
  const before=e.crew.length;
  g.company.cash=20*(g.dailyWages+g.fleetWages);
  play(g,1);
  assert.equal(e.crew.length,before);
  g.company.cash=100000;
  play(g,1);
  assert.ok(e.crew.length>before);
});

test('GV1 existing worlds default to manual control, salaries post once and flow into the forecast',()=>{
  let g=gridColony();
  const legacy=g.toSave();
  delete legacy.outposts.projects[g.outposts.project.port].cabinet;
  g=GameSession.fromSave(legacy);
  assert.equal(cabinet(g).auto,false);
  const before=g.company.cash, projected=g.getCashProjection(7).total;
  const first=cabinet(g).slate[0].applicants[0];
  const book=g.getOutpostView().active.accounts;
  appoint(g,'hire:governor:0');
  assert.equal(g.company.cash,before-first.fee);
  assert.equal(g.getCashProjection(7).total-projected,7*first.daily);
  assert.equal(seat(g,'hire:governor:1').ok,false);
  g=roundTrip(g);
  assert.equal(cabinet(g).staff.governor.name,first.name);
  stockedDays(g,1);
  assert.equal(g.getOutpostView().active.accounts.colony-book.colony,first.fee+first.daily);
  assert.equal(Object.keys(g.outposts.project.colony.districts).length,0);
  appoint(g,'release:governor');
  assert.equal(cabinet(g).daily,0);
});

test('GV2 a promoted crewmate leaves the watch, retains identity, earns experience and returns after reload',()=>{
  let g=gridColony();
  const i=townOfficer(g),person=g.company.crew[i], count=g.company.crew.length;
  const xp=person.experience;
  const seed=person.appearance.seed;
  const owner=g.company.crew.findIndex(c=>c.isFounder);
  assert.equal(seat(g,'promote:governor:'+owner).ok,false);
  appoint(g,'promote:governor:'+i,'limit:works:10000','focus:works:housing','run:on');
  assert.equal(g.company.crew.length,count-1);
  assert.equal(g.ship.crewCount,count-1);
  assert.equal(g.outpostAction('relinquish').ok,false);
  const id=person.personnelId;
  g=roundTrip(g);
  stockedDays(g,1);
  const governor=cabinet(g).staff.governor;
  assert.equal(governor.person.personnelId,id);
  assert.equal(governor.person.appearance.seed,seed);
  assert.ok(governor.person.experience>xp||governor.person.level>person.level);
  assert.equal(cabinet(g).budgets.works.used,6400);
  appoint(g,'release:governor');
  assert.equal(cabinet(g).auto,false);
  assert.equal(g.company.crew.length,count);
  assert.equal(g.company.crew.at(-1).personnelId,id);
  assert.equal(g.company.crew.at(-1).career.service[0].detail.includes('Returned'),true);
  assert.equal(roundTrip(g).planetaryStaff().length,0);
});

test('GV3 mandate, cash floor and period limit are enforced across pauses, changes and save reloads',()=>{
  let g=gridColony();
  appoint(g,'hire:governor:1','focus:works:housing','limit:works:10000','floor:250000','run:on');
  g.company.cash=240000;
  stockedDays(g,2);
  assert.equal(cabinet(g).budgets.works.used,0);
  assert.match(cabinet(g).choices.works.reason,/cash/);
  appoint(g,'floor:10000');
  const quote=cabinet(g).choices.works;
  const cost=g.getOutpostView().active.accounts.recordedBuild;
  stockedDays(g,1);
  assert.equal(g.outposts.project.colony.districts[quote.value.split(':')[0]].type,'housing');
  assert.equal(g.getOutpostView().active.accounts.recordedBuild-cost,6400);
  appoint(g,'run:off','limit:works:0','focus:works:solar','limit:works:10000','run:on');
  g=roundTrip(g);
  stockedDays(g,6);
  assert.equal(cabinet(g).budgets.works.used,6400);
  assert.match(cabinet(g).choices.works.reason,/limit/);
  assert.equal(Object.keys(g.outposts.project.colony.districts).length,1);
  stockedDays(g,cabinet(g).reset-g.day);
  assert.equal(cabinet(g).budgets.works.used,8500);
  assert.equal(Object.keys(g.outposts.project.colony.districts).length,2);
});

test('GV4 directors reduce actual cost, blocked industries yield to services and manual orders stay independent',()=>{
  const g=gridColony();
  appoint(g,'hire:governor:1','hire:services:1','limit:services:5000','focus:services:farm',
    'limit:industry:5000','focus:industry:mine','run:on');
  const q=cabinet(g).choices.services;
  assert.ok(q.price<4800);
  const before=g.getOutpostView().active.accounts.recordedBuild;
  stockedDays(g,1);
  assert.equal(g.getOutpostView().active.accounts.recordedBuild-before,q.price);
  assert.equal(cabinet(g).budgets.services.used,q.price);
  assert.equal(cabinet(g).budgets.industry.used,0);
  assert.equal(g.outposts.project.colony.districts.B1.type,'farm');
  appoint(g,'run:off','limit:industry:30000');
  stockedDays(g,6);
  assert.equal(Object.keys(g.outposts.project.colony.districts).length,1);
  assert.ok(g.outpostAction('colony-district','A3:mine').ok);
  assert.equal(cabinet(g).budgets.industry.used,0);
});

test('GV5 local needs waits for pressure, filters polluted homes and stops after one approved start',()=>{
  const g=gridColony(), c=g.outposts.project.colony;
  appoint(g,'hire:governor:1','limit:services:30000','mode:services:once','focus:services:needs',
    'limit:works:50000','focus:works:needs','run:on');
  stockedDays(g,2);
  assert.equal(cabinet(g).budgets.services.used,0);
  assert.equal(cabinet(g).budgets.works.used,0);
  c.land.air.A1=80;
  assert.equal(cabinet(g).choices.services.type,'scrubber');
  stockedDays(g,1);
  const resumed=roundTrip(g);
  assert.equal(cabinet(resumed).budgets.services.focus,'off');
  stockedDays(resumed,7);
  assert.equal(cabinet(resumed).budgets.services.used,7800);
  assert.equal(Object.keys(resumed.outposts.project.colony.districts).length,1);
  assert.ok(resumed.outposts.project.colony.land.air.A1<60);
});

test('GV6 two governors spend independently on a shaft and a farm while the other world is selected',()=>{
  const {game,from,to}=freightTestColonies();
  const g=roundTrip(game);
  g.company.cash=250000;
  for(const [port,dept,type] of [[from,'industry','mine'],[to,'services','farm']]){
    assert.ok(g.outpostAction('select',port).ok);
    Object.assign(g.outposts.project.colony.stock,COLONY_RULES.surface);
    g.outposts.project.colony.quarry=false;
    appoint(g,'hire:governor:1','limit:'+dept+':20000','focus:'+dept+':'+type,'run:on');
  }
  play(g,1);
  assert.equal(g.outposts.selected,to);
  const a=g.outposts.projects[from],b=g.outposts.projects[to];
  assert.equal(a.cabinet.budgets.industry.used,12400);
  assert.equal(a.cabinet.budgets.services.used,0);
  assert.equal(a.colony.districts.C1.type,'mine'); // Richest serviced rock seam.
  assert.equal(b.cabinet.budgets.services.used,4800);
  assert.equal(b.cabinet.budgets.industry.used,0);
  assert.equal(b.colony.districts.B1.type,'farm');
  assert.equal(roundTrip(g).outposts.projects[from].cabinet.budgets.industry.used,12400);
});

test('GV7 corridor and land authority are separate and tampered orders cannot buy or clear a plot',()=>{
  const g=gridColony(), p=g.outposts.project;
  const cash=g.company.cash;
  for(const bad of ['run:on','hire:governor:2','hire:constructor:0','focus:industry:land','focus:works:clear',
    'limit:works:9999999','mode:works:no','floor:-1','promote:services:900','hire:services:0:1'])assert.equal(seat(g,bad).ok,false);
  assert.equal(g.company.cash,cash);
  appoint(g,'hire:governor:1','limit:works:20000','focus:works:lines','mode:works:once','run:on');
  stockedDays(g,1);
  assert.equal(p.cabinet.budgets.works.used,1600);
  assert.equal(p.colony.land.active,false);
  assert.equal(town(g).plots.filter(x=>x.link.pending.length).length,1);
  appoint(g,'focus:works:land');
  stockedDays(g,2);
  assert.equal(p.colony.land.active,true);
  assert.equal(p.cabinet.budgets.works.used,18100);
  assert.equal(p.cabinet.budgets.works.focus,'off');
  appoint(g,'run:off');
  stockedDays(g,6);
  assert.equal(p.colony.land.open,1);
});

test('GV8 staff cannot strip a ship below minimum or evade outstanding pay and personnel cannot be stranded',()=>{
  const g=gridColony(), i=townOfficer(g), c=g.company.crew[i];
  const minimum=g.ship.minCrew;
  g.ship.minCrew=g.activeCrew().length;
  assert.equal(seat(g,'promote:industry:'+i).ok,false);
  g.ship.minCrew=minimum;
  c.wageArrears={owed:100,since:g.day};
  assert.equal(seat(g,'promote:industry:'+i).ok,false);
  delete c.wageArrears;
  appoint(g,'promote:industry:'+i);
  const max=g.ship.maxCrew;
  g.ship.maxCrew=g.company.crew.length;
  assert.equal(seat(g,'release:industry').ok,false);
  assert.equal(g.planetaryStaff()[0],c);
  g.ship.maxCrew=max;
  appoint(g,'release:industry');
  assert.equal(g.company.crew.at(-1),c);
});

test('LW1 charge once, respect the reserve, keep unopened land locked and finish all three tracts across reloads',()=>{
  let g=gridColony();
  const order=v=>g.outpostAction('colony-landworks',v).ok;
  assert.equal(g.outpostAction('colony-line','G1:road').ok,false);
  assert.equal(g.outpostAction('colony-district','G1:housing').ok,false);
  g.company.cash=1000;
  assert.equal(order('0'),false);
  g.company.cash=300000;
  assert.equal(order('1'),false);
  assert.ok(order('0'));
  assert.equal(order('0'),false);
  assert.equal(g.company.cash,283500);
  g.outposts.project.station.nextWarning=g.day+90;
  const c=g.outposts.project.colony;
  c.quarry=false;
  c.nextService=g.day+5;
  stockedDays(g,1);
  assert.equal(c.land.done,1);
  assert.equal(c.stock.metals,13);
  assert.equal(c.stock.parts,13);
  assert.ok(order('pause'));
  g=roundTrip(g);
  stockedDays(g,1);
  assert.equal(g.outposts.project.colony.land.done,1);
  assert.ok(order('pause'));
  for(const [i,n] of [5,9,12].entries()){
    if(i) assert.ok(order(String(i)));
    const p=g.outposts.project;
    p.station.nextWarning=g.day+90;
    const before=JSON.stringify(p.colony);
    forecastSurface(g,p,[],g.getOutpostView().active.target);
    assert.equal(JSON.stringify(p.colony),before);
    stockedDays(g,n-1);
    assert.equal(town(g).plots.length,24+8*i);
    stockedDays(g,1);
    g=roundTrip(g);
    assert.equal(town(g).plots.length,32+8*i);
    assert.equal(order(String(i)),false);
  }
  assert.equal(siteAt(g,'L4').air,0);
  assert.equal(order('3'),false);
});

test('LW2 a breach delays groundworks without transferring the claim, and materials cannot go below reserve',()=>{
  const g=gridColony(), p=g.outposts.project, c=p.colony;
  const port=p.port;
  assert.ok(g.outpostAction('colony-landworks','0').ok);
  p.station.threat={rival:'Marrow Line',due:g.day+1,strength:99};
  stockedDays(g,1);
  assert.equal(c.land.resume,g.day+3);
  assert.equal(g.outposts.project.port,port);
  const work=roundTrip(g);
  assert.match(work.getOutpostView().active.colony.works.delay,/landing strip/);
  stockedDays(work,2);
  const col=work.outposts.project.colony;
  col.nextShuttle=work.day+2;
  col.stock.metals=4;
  const done=col.land.done;
  play(work,1);
  assert.equal(col.land.done,done);
  assert.equal(col.land.active,true);
  assert.equal(col.land.open,0);
});

test('LW3 smelting and machining use real feedstock and emit only on productive shifts',()=>{
  let g=gridColony();
  const p=g.outposts.project, c=p.colony;
  c.quarry=false;
  assert.ok(g.outpostAction('colony-district','A3:smelter').ok);
  stockedDays(g,1);
  assert.ok(g.outpostAction('colony-district','A4:toolshop').ok);
  stockedDays(g,5);
  c.nextShuttle=g.day+2;
  c.stock.metals=1; c.stock.parts=1;
  c.surfaceOre=6; c.produced+=6;
  play(g,1);
  assert.equal(c.districts.A3.made.metals,6);
  assert.equal(c.districts.A4.made.parts,6);
  assert.equal(c.surfaceOre,0);
  assert.equal(c.land.air.A3,19);
  assert.equal(c.land.air.A4,13);
  assert.equal(c.land.air.A2,8);
  assert.equal(c.land.air.A1,0);
  g=roundTrip(g);
  assert.equal(siteAt(g,'A4').industry.consumed,3);
  assert.ok(g.outpostAction('colony-pause','A4').ok);
  stockedDays(g,2);
  assert.equal(siteAt(g,'A3').air,17);
});

test('LW4 toxic air reduces health and blocks growth, connected filters clean locally and can be paused',()=>{
  const g=gridColony(), c=g.outposts.project.colony;
  assert.ok(g.outpostAction('colony-district','A2:scrubber').ok);
  stockedDays(g,1);
  assert.ok(g.outpostAction('colony-district','B1:housing').ok);
  stockedDays(g,5);
  c.land.air.A1=72; c.land.air.B1=46;
  const health=c.health;
  stockedDays(g,1);
  assert.equal(c.land.air.A1,63);
  assert.equal(c.land.air.B1,45);
  assert.equal(c.health,health-2);
  assert.match(siteAt(g,'B1').home.reason,/haze/);
  assert.equal(c.districts.A2.runs,1);
  assert.ok(g.outpostAction('colony-pause','A2').ok);
  stockedDays(g,1);
  assert.equal(c.land.air.A1,62);
  assert.equal(c.districts.A2.runs,1);
  assert.ok(g.outpostAction('colony-pause','A2').ok);
  stockedDays(g,2);
  assert.equal(c.land.air.A1,44);
  assert.ok(c.health>health-4);
});

test('LW5 extend all services across the new boundary and open a shaft with persistent reserves',()=>{
  const g=gridColony(), c=g.outposts.project.colony;
  assert.ok(g.outpostAction('colony-landworks','0').ok);
  stockedDays(g,6);
  for(const row of 'DEFG') {
    assert.ok(g.outpostAction('colony-line',row+'1:all').ok);
    stockedDays(g,1);
  }
  assert.deepEqual(siteAt(g,'G1').link.live,['road','power','water']);
  assert.ok(g.outpostAction('colony-district','G1:mine').ok);
  const vein=siteAt(g,'G1').link.remaining;
  c.quarry=true; c.surfaceOre=0;
  stockedDays(g,7);
  const after=roundTrip(g);
  assert.equal(siteAt(after,'G1').link.remaining,vein-12);
  assert.equal(siteAt(after,'G1').air,14);
  assert.equal(siteAt(after,'F1').air,7);
  assert.equal(siteAt(after,'G1').industry.made.ore,12);
});

test('LW6 a staffed watch protects the landing strip and the last workday completes under attack',()=>{
  const g=gridColony(), p=g.outposts.project, c=p.colony;
  const ship=g.getOutpostView().active.ships.find(x=>!x.guardBlocker);
  assert.ok(ship);
  assert.ok(g.outpostAction('guard',ship.id).ok);
  for(let i=0;i<14 && !g.getOutpostView().active.station.strength;i++)stockedDays(g,1);
  assert.ok(g.outpostAction('colony-landworks','0').ok);
  stockedDays(g,5);
  assert.ok(g.getOutpostView().active.station.strength>=28);
  p.station.threat={rival:'Red Winch Recovery',due:g.day+1,strength:28};
  stockedDays(g,1);
  assert.equal(p.station.repelled,1);
  assert.equal(c.land.open,1);
  assert.equal(c.land.resume,0);
});

test('UG1 shared rights of way take material, cash and time and can be severed upstream',()=>{
  let g=gridColony();
  const order=(v)=>g.outpostAction('colony-line',v);
  const c=g.outposts.project.colony, cash=g.company.cash;
  assert.equal(town(g).plots.length,24);
  for(const bad of ['F4:all','A1:power','B3:constructor','B3:water:extra','Z9:all']) assert.equal(order(bad).ok,false);
  c.stock.parts=0;
  assert.equal(order('B3:power').ok,false);
  c.stock.parts=14;
  assert.equal(g.company.cash,cash);
  assert.ok(order('B3:all').ok);
  assert.equal(g.company.cash,cash-1600);
  assert.equal(c.stock.metals,12);
  assert.equal(c.stock.parts,12);
  assert.equal(order('B3:water').ok,false);
  assert.equal(g.outpostAction('colony-district','B3:mine').ok,false);
  g=roundTrip(g);
  assert.equal(siteAt(g,'B3').link.pending.length,3);
  play(g,1);
  assert.equal(siteAt(g,'B3').link.live.length,3);
  assert.ok(order('C3:water').ok);
  play(g,1);
  assert.ok(order('B3:water').ok);
  assert.deepEqual(siteAt(g,'B3').link.live,['road','power']);
  assert.equal(siteAt(g,'C3').link.live.length,0);
  assert.ok(order('B3:water').ok);
  play(g,1);
  assert.deepEqual(siteAt(g,'C3').link.live,['water']);
});

test('UG2 a working neighbourhood earns permanent beds and loses approval when cut off',()=>{
  let g=gridColony();
  const c=g.outposts.project.colony;
  c.population=24;
  assert.ok(g.outpostAction('colony-district','C1:housing').ok);
  Object.assign(c.stock,COLONY_RULES.surface);
  assert.ok(g.outpostAction('colony-district','B1:farm').ok);
  stockedDays(g,11);
  assert.equal(siteAt(g,'C1').home.rank,1);
  assert.ok(g.outpostAction('colony-line','C1:water').ok);
  const approval=c.approval;
  stockedDays(g,2);
  assert.ok(c.approval<approval);
  assert.equal(siteAt(g,'C1').home.days,7);
  assert.ok(g.outpostAction('colony-line','C1:water').ok);
  stockedDays(g,14);
  g=roundTrip(g);
  assert.equal(siteAt(g,'C1').home.beds,20);
  assert.equal(g.getOutpostView().active.colony.capacity,54);
});

test('UG3 sunward power restores industry, mines consume a finite seam and feed local processors',()=>{
  let g=gridColony();
  const c=g.outposts.project.colony;
  c.population=32;
  const build=(value)=>{
    Object.assign(c.stock,COLONY_RULES.surface);
    assert.ok(g.outpostAction('colony-district',value).ok,value);
  };
  assert.equal(g.outpostAction('colony-district','A1:mine').ok,false);
  build('A3:mine');
  build('A4:foundry');
  stockedDays(g,8);
  build('A1:water');
  build('A2:water');
  stockedDays(g,5);
  assert.equal(siteAt(g,'A4').link.stop,'Power shortage');
  build('B1:solar');
  stockedDays(g,5);
  assert.equal(town(g).power.available,22);
  assert.ok(siteAt(g,'A4').staffed);
  assert.ok(g.outpostAction('colony-pause','A3').ok);
  assert.equal(siteAt(g,'A3').link.stop,'Paused');
  assert.ok(g.outpostAction('colony-pause','A3').ok);
  assert.ok(g.outpostAction('colony-line','A3:road').ok);
  assert.match(siteAt(g,'A4').link.stop,/road/);
  assert.ok(g.outpostAction('colony-line','A3:road').ok);
  const before=c.grid.mined.A3;
  const cyclesBefore=siteAt(g,'A4').industry.runs;
  for(let i=0;i<4;i++){
    Object.assign(c.stock,{metals:0,parts:6,water:40,medicine:14,food:42});
    play(g,1);
  }
  assert.ok(c.grid.mined.A3>before);
  assert.ok(c.oreUsed>=8 && c.localYield.metals>0);
  const ledger=siteAt(g,'A4').industry;
  assert.ok(ledger.runs>cyclesBefore && ledger.made.metals>0);
  assert.equal(ledger.consumed,8*ledger.runs);
  assert.deepEqual(siteAt(roundTrip(g),'A4').industry,ledger);
  const remaining=siteAt(g,'A3').link.remaining;
  assert.ok(g.outpostAction('colony-clear','A3').ok);
  g=roundTrip(g);
  assert.equal(siteAt(g,'A3').link.remaining,remaining);
});

test('UG6 planning the next three weeks leaves real deposits, production and housing unchanged',()=>{
  const game=gridColony();
  const p=game.outposts.project;
  const c=p.colony;
  c.population=26;
  const caps=game.getOutpostView().active.target;
  Object.assign(p.stores,caps);
  for (const order of ['B1:farm','C1:housing','A3:mine','A4:workshop']) {
    Object.assign(c.stock,COLONY_RULES.surface);
    assert.ok(game.outpostAction('colony-district',order).ok);
    if(order==='C1:housing') stockedDays(game,5);
  }
  c.stock.metals=2;
  c.stock.parts=7;
  const initial=JSON.stringify(c);
  const first=forecastSurface(game,p,[],caps);
  assert.deepEqual(first,forecastSurface(game,p,[],caps));
  game.getOutpostView();
  assert.equal(JSON.stringify(c),initial);
  stockedDays(game,7);
  assert.equal(c.grid.mined.A3,12);
  assert.equal(c.districts.A3.made.ore,12);
});

test('UG5 exhaustion limits the final lift and clearing a shaft does not replenish it',()=>{
  const g=gridColony();
  const c=g.outposts.project.colony;
  assert.ok(g.outpostAction('colony-district','A3:mine').ok);
  const deposit=siteAt(g,'A3').link.remaining;
  c.grid.mined.A3=deposit-3;
  c.nextQuarry=g.day+10;
  const before=c.produced;
  stockedDays(g,7);
  assert.equal(c.produced,before+3);
  assert.equal(siteAt(g,'A3').link.stop,'Vein exhausted');
  assert.ok(g.outpostAction('colony-clear','A3').ok);
  assert.match(roundTrip(g).outpostAction('colony-district','A3:mine').message,/unworked/);
});

test('UG4 earlier saves gain connected services without losing remote housing',()=>{
  const g=gridColony();
  const c=g.outposts.project.colony;
  delete c.grid;
  c.districts.D4={type:'housing',started:g.day};
  const saved=roundTrip(g);
  assert.equal(siteAt(saved,'D4').link.live.length,3);
  assert.equal(siteAt(saved,'D4').home.days,0);
  assert.deepEqual(roundTrip(saved).outposts.project.colony.grid,saved.outposts.project.colony.grid);
});

test('CL3 districts reserve real materials and construction crews, then complete after reload', () => {
  let game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days);
  for (let i = 0; i < 14; i++) {
    const choice = game.getOutpostView().active.colony.zoning.plots.find(({ id }) => id === 'C1').options.find(option => option.type === 'housing');
    if (!choice.blocker) break;
    Object.assign(game.outposts.project.stores, game.getOutpostView().active.target);
    play(game, 1);
  }
  const before = game.getOutpostView().active.colony;
  const materials = { metals: before.stock.metals, parts: before.stock.parts };
  const cash = game.company.cash;
  assert.ok(game.outpostAction('colony-district', 'C1:housing').ok);
  assert.equal(game.company.cash, cash - COLONY_DISTRICTS.housing.cost);
  for (const good of Object.keys(materials)) assert.equal(before.stock[good], materials[good] - COLONY_DISTRICTS.housing[good]);
  assert.equal(game.outpostAction('colony-district', 'C1:farm').ok, false);
  assert.equal(game.outpostAction('colony-district', '__proto__:farm').ok, false);
  Object.assign(before.stock, { metals: 16, parts: 14 });
  assert.ok(game.outpostAction('colony-district', 'B1:farm').ok);
  assert.match(game.outpostAction('colony-district', 'B2:farm').message, /construction crew/);
  assert.equal(game.getOutpostView().active.colony.capacity, COLONY_RULES.landing.capacity);
  game = roundTrip(game);
  assert.equal(game.getOutpostView().active.colony.zoning.plots.find(({ id }) => id === 'C1').type, 'housing');
  play(game, COLONY_DISTRICTS.housing.days);
  assert.equal(game.getOutpostView().active.colony.capacity, COLONY_RULES.landing.capacity + COLONY_DISTRICTS.housing.beds);
});

test('CL4 mature districts cover 40 residents with imports paused, and housing cannot strand settlers', () => {
  let game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days);
  const districtPlan = ['B1:farm', 'B2:farm', 'A1:water', 'A2:water', 'A3:clinic', 'A4:workshop', 'C1:housing'];
  const topUpOrbit = () => Object.assign(game.outposts.project.stores, game.getOutpostView().active.target);
  for (const order of districtPlan) {
    for (let i = 0; i < 18; i++) {
      topUpOrbit();
      const result = game.outpostAction('colony-district', order);
      if (result.ok) break;
      play(game, 1);
    }
    assert.ok(game.outposts.project.colony.districts[order.split(':')[0]], 'Expected the district to enter construction');
  }
  for (let i = 0; i < 80 && game.outposts.project.colony.population < 40; i++) {
    topUpOrbit();
    if (!game.getOutpostView().active.colony.landingBlocker) assert.ok(game.outpostAction('colony-land').ok);
    if (game.outposts.project.colony.landing?.people + game.outposts.project.colony.population > COLONY_RULES.landing.capacity)
      assert.equal(game.outpostAction('colony-clear', 'C1').ok, false);
    play(game, 1);
  }
  let colony = game.outposts.project.colony;
  assert.equal(colony.population, 40);
  assert.equal(game.outpostAction('colony-clear', 'C1').ok, false);
  assert.ok(game.outpostAction('colony-local-first').ok);
  assert.ok(game.outpostAction('colony-imports').ok);
  const { delivered, shortageDays } = colony;
  const localBefore = { ...colony.localYield };
  play(game, 21);
  game = roundTrip(game);
  play(game, 21);
  colony = game.outposts.project.colony;
  assert.equal(game.getOutpostView().active.colony.isolationDays, 42);
  assert.equal(colony.delivered, delivered);
  assert.equal(colony.shortageDays, shortageDays);
  assert.equal(colony.health, 100);
  assert.equal(colony.habitat, 100);
  assert.ok(colony.localFirst);
  for (const good of Object.keys(localBefore)) assert.ok(colony.localYield[good] > localBefore[good], 'No local production for ' + good);
  assert.ok(colony.oreUsed > 0);
  assert.ok(game.outpostAction('colony-imports').ok);
  assert.equal(colony.isolation, null);
});

test('CL5 approved mixed reserve freight survives reload and pays once at the staging port', () => {
  let game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days + 2);
  let project = game.outposts.project;
  assert.ok(game.outpostAction('trade-agreement').ok);
  Object.assign(project.commerce.stock, { food: 15, water: 15 });
  Object.assign(project.station, { made: 54, parts: 54 });
  Object.assign(project.stores, game.getOutpostView().active.target);
  const id = game.fleet[0].id;
  assert.ok(game.outpostAction('assign', id).ok);
  for (let i = 0; i < 12 && !game.getOutpostAssignment(id)?.shipment; i++) play(game, 1);
  const order = game.getOutpostAssignment(id);
  assert.equal(order.phase, 'deliver');
  assert.deepEqual(order.shipment.map(({ good }) => good).sort(), ['food', 'parts', 'water']);
  const quote = game.getOutpostView().active.commerce;
  assert.equal(quote.paid, 0);
  assert.ok(quote.locked > 0);
  assert.equal(project.commerce.stock.food, 15 - order.shipment.find(({ good }) => good === 'food').units);
  assert.ok(project.station.parts >= 10);
  assert.ok(game.outpostAction('trade-agreement').ok);
  game = roundTrip(game);
  assert.deepEqual(game.getOutpostAssignment(id).shipment, order.shipment);
  assert.equal(game.getOutpostView().active.commerce.locked, quote.locked);
  for (let i = 0; i < 20 && game.getOutpostAssignment(id)?.phase !== 'return'; i++) play(game, 1);
  assert.equal(game.getOutpostAssignment(id).phase, 'return');
  game = roundTrip(game);
  assert.deepEqual(game.getOutpostAssignment(id).shipment, order.shipment);
  for (let i = 0; i < 20 && !game.getOutpostView().active.commerce.paid; i++) play(game, 1);
  const result = game.getOutpostView().active;
  assert.equal(result.commerce.locked, 0);
  assert.equal(result.commerce.paid, quote.locked);
  assert.equal(result.accounts.sales, quote.locked);
  assert.equal(result.accounts.net, result.accounts.sales - result.accounts.costs);
  assert.ok(result.accounts.station > 0 && result.accounts.colony > 0 && result.accounts.freight > 0);
  game = roundTrip(game);
  play(game, 2);
  assert.equal(game.getOutpostView().active.commerce.paid, quote.locked);
});

test('CL6 outside colony freight reserves cash and warehouse space and pays on physical delivery across reloads', () => {
  let game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days);
  const view = () => game.getOutpostView().active.tenders;
  assert.ok(game.outpostAction('tender-fund', '15000').ok);
  assert.ok(game.outpostAction('tender-post', 'medicine:6').ok);
  const id = view().active[0].id;
  assert.equal(view().active[0].bids.length, 0);
  play(game, 1);
  const bid = view().active[0].bids.findLast(({ escrow }) => escrow < 15000);
  assert.ok(bid);
  assert.equal(bid.blocker,null);
  assert.ok(game.outpostAction('tender-withdraw','').ok);
  const issue=view().active[0].bids.find(b=>b.id===bid.id).blocker;
  assert.match(issue,/Fund/);
  assert.equal(game.outpostAction('tender-award',id+':'+bid.id).message,issue);
  assert.equal(view().held,0);
  assert.ok(game.outpostAction('tender-fund','15000').ok);
  assert.ok(game.outpostAction('tender-award', `${id}:${bid.id}`).ok);
  assert.equal(view().held, bid.escrow);
  assert.equal(game.getOutpostView().active.inbound.medicine, 6);
  assert.equal(game.outpostAction('tender-award', `${id}:${bid.id}`).ok, false);
  game = roundTrip(game);
  assert.equal(view().held, bid.escrow);
  for (let i = 0; i < 6 && view().active[0]?.phase !== 'transit'; i++) play(game, 1);
  assert.equal(view().active[0].phase, 'transit');
  assert.ok(view().active[0].cargo > 0 && view().held < bid.escrow);
  game = roundTrip(game);
  for (let i = 0; i < 25 && view().active.length; i++) play(game, 1);
  const receipt = view().history[0];
  assert.ok(receipt.delivered > 0 && receipt.delivered <= 6);
  assert.equal(receipt.firm, bid.id);
  assert.equal(receipt.spent + view().cash, 15000);
  assert.equal(view().held, 0);
  assert.equal(game.getOutpostView().active.inbound.medicine, 0);
  game = roundTrip(game);
  play(game, 2);
  assert.equal(view().history.length, 1);
  assert.equal(view().history[0].spent, receipt.spent);
});

test('CL10 a new claim can buy its final construction materials and keep the receipt after building', () => {
  let game = newTerritoryGame({ territory: 'cinder-veil', seed: 2197, suppliers: 1 });
  const port = 'veil-sluice';
  const region = game.uncharted.regions['cinder-veil'];
  region.charted = game.day;
  region.surveyed[port] = { day: game.day, observer: game.ship.captain.name };
  assert.ok(game.outpostAction('file', port).ok);
  const view = () => game.getOutpostView().active;
  Object.assign(game.outposts.project.stores, view().target);
  game.outposts.project.stores.metals -= 5;
  assert.ok(game.outpostAction('tender-fund', '15000').ok);
  assert.equal(game.outpostAction('tender-post', 'metals:6').ok, false);
  assert.ok(game.outpostAction('tender-post', 'metals:5').ok);
  play(game, 1);
  const tender = view().tenders.active[0];
  const bid = tender.bids.at(-1);
  assert.ok(bid);
  assert.ok(game.outpostAction('tender-award', `${tender.id}:${bid.id}`).ok);
  game = roundTrip(game);
  assert.equal(view().inbound.metals, 5);
  assert.equal(game.outpostAction('start').ok, false);
  for (let i = 0; i < 25 && !view().tenders.history.length; i++) play(game, 1);
  const receipt = view().tenders.history[0];
  assert.equal(receipt.delivered, 5);
  assert.equal(receipt.carrier, bid.firm);
  assert.equal(view().tenders.cash + receipt.spent, 15000);
  assert.equal(view().opened, null);
  assert.ok(game.outpostAction('start').ok);
  game = roundTrip(game);
  play(game, OUTPOST_RULES.buildDays);
  assert.ok(view().opened);
  assert.deepEqual(view().tenders.history[0], receipt);
});

test('CL7 a company captain delivers a colony tender and reports costs through the return to staging', () => {
  let game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days);
  const view = () => game.getOutpostView().active.tenders;
  assert.ok(game.outpostAction('tender-post', 'parts:6').ok);
  const tender = view().active[0].id;
  const ship = game.fleet[0].id;
  assert.ok(game.outpostAction('tender-own', `${tender}:${ship}`).ok);
  for (let i = 0; i < 15 && !view().active[0]?.cargo; i++) play(game, 1);
  assert.equal(view().active[0].cargo, 6);
  const spentAtPickup = view().active[0].spent;
  assert.ok(spentAtPickup > 0);
  game = roundTrip(game);
  for (let i = 0; i < 25 && !view().history.length; i++) play(game, 1);
  const receipt = view().history[0];
  assert.equal(receipt.delivered, 6);
  assert.ok(receipt.spent > spentAtPickup);
  assert.equal(game.getOutpostAssignment(ship), null);
  assert.equal(view().cash, 0);
});

test('CL8 habitat failures persist past a deadline and relief dispatch consumes stock above resident reserves', () => {
  let game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days + 2);
  let project = game.outposts.project;
  project.colony.habitat = 62;
  project.incidents.nextAid = game.day + 1;
  Object.assign(project.stores, game.getOutpostView().active.target);
  play(game, 1);
  assert.equal(project.incidents.local.kind, 'habitat');
  assert.equal(project.incidents.aid.kind, 'surge');
  assert.match(game.getOutpostView().active.colony.landingBlocker, /pressure system/);
  assert.equal(game.outpostAction('resolve-incident', 'habitat').ok, false);
  project.colony.stock.medicine = 5;
  assert.equal(game.outpostAction('resolve-incident', 'aid').ok, false);
  project.colony.stock.medicine = 11;
  project.colony.stock.water = 24;
  assert.ok(game.outpostAction('resolve-incident', 'aid').ok);
  assert.equal(project.colony.stock.medicine, 6);
  assert.equal(project.colony.stock.water, 20);
  game = roundTrip(game);
  project = game.outposts.project;
  assert.equal(project.incidents.supported, 1);
  const deadline = project.incidents.local.due;
  play(game, deadline - game.day + 1);
  assert.ok(project.incidents.local.overdue);
  assert.ok(project.colony.habitat < 62);
  Object.assign(project.colony.stock, { parts: 10, metals: 10 });
  assert.ok(game.outpostAction('resolve-incident', 'local').ok);
  assert.equal(project.colony.stock.parts, 4);
  assert.equal(project.incidents.local, null);
});

test('CL9 orbital industries take capital, turn real inputs into stock and preserve workshop state', () => {
  let game = stationForColony();
  buildSurface(game);
  play(game, COLONY_RULES.landing.days + 1);
  let project = game.outposts.project;
  project.stores.metals = 0;
  assert.equal(game.outpostAction('industry', 'clinicLab').ok, false);
  Object.assign(project.stores, game.getOutpostView().active.target);
  const bill = game.getOutpostView().active.industry.find(({ id }) => id === 'clinicLab');
  const cash = game.company.cash;
  assert.ok(game.outpostAction('industry', 'clinicLab').ok);
  assert.equal(game.company.cash, cash - bill.cost);
  assert.ok(game.outpostAction('industry', 'casting').ok);
  game = roundTrip(game);
  project = game.outposts.project;
  const ore = 20;
  project.colony.ore = ore;
  project.colony.produced += ore;
  for (let i = 0; i < 10 && !project.industry.casting.made; i++) {
    Object.assign(project.stores, { water: 30, medicine: 1, parts: 20, metals: 20, fuel: 22, food: 32 });
    play(game, 1);
  }
  assert.ok(project.industry.clinicLab.made >= 4);
  assert.equal(project.industry.casting.made, 5);
  assert.ok(project.colony.oreUsed >= 8);
  assert.ok(game.outpostAction('industry', 'casting').ok);
  assert.equal(project.industry.casting.running, false);
});

test('OY4 frontier defence fittings use the same ammunition, power and damage rules as existing mounts', () => {
  let game = newTestGame();
  const fitted = (id) => buildShip({ design: SHIP_CLASSES[id].design, name: SHIP_CLASSES[id].name, location: SHIP_CLASSES[id].yard, classId: id });
  const picket = fitted('flagPicket');
  game.ship = picket;
  game.company.fleet[0] = picket;
  assert.equal(maxStores(picket).missiles, 7);
  assert.equal(stores(picket, 'missiles'), 7);
  assert.equal(Work.combatParts(game).guns, 66);
  game = roundTrip(game);
  assert.equal(stores(game.ship, 'missiles'), 7);
  Combat.startCombat(game, 'raiders', { threat: 36 });
  game.combatRound('standoff');
  assert.equal(stores(game.ship, 'missiles'), 6);
  game.ship.ordnance.missiles = 0;
  assert.equal(Work.combatParts(game).guns, 35);
  assert.ok(armourFactor('ablative', 'blast') < armourFactor('laminate', 'blast'));
  assert.ok(armourFactor('laminate', 'penetrator') < armourFactor('ablative', 'penetrator'));
  const relief = fitted('brineMercy');
  assert.ok(pointDefense(relief) < 1);
  relief.compartments.weaponsBay = 20;
  assert.equal(pointDefense(relief), 1);
});

test('OY5 frontier certified gear checks port standing and the pirate broker charges a premium and heat', () => {
  const game = newTestGame();
  const id = 'lantern-survey-computer';
  game.company.cash = 200000;
  game.ship.location = 'vane-chain-keel';
  assert.match(game.getModuleBlocker(id), /standing/);
  game.ship.location = 'vane-chain-toll';
  const before = game.company.cash;
  const heat = game.heat;
  assert.ok(game.buyModule(id).ok);
  assert.equal(game.company.cash, before - 67200);
  assert.ok(game.heat > heat);
  assert.ok(game.hasModule(id));
});

test('FP4 the Hush Deep crossing reaches a physical site where a surveyed outpost claim can persist', () => {
  let game = newTerritoryGame({ territory: 'hush-deep', seed: 48114, suppliers: 0 });
  const wild = UNCHARTED.find(({ id }) => id === 'hush-deep');
  assert.ok(game.territoryAction('pack').ok);
  assert.ok(game.territoryAction('reserve').ok);
  assert.ok(game.travel(wild.entry).ok);
  play(game, 8);
  assert.equal(game.ship.location, wild.entry);
  assert.ok(game.travel('hush-tarn').ok);
  play(game, 6);
  assert.equal(game.ship.location, 'hush-tarn');
  assert.ok(game.territoryAction('survey').ok);
  assert.ok(game.outpostAction('file', 'hush-tarn').ok);
  game = roundTrip(game);
  assert.equal(game.getOutpostView().active.name, 'Sparrow Tarn');
  assert.equal(game.getOutpostView().active.path[0], 'brine-march-listen');
  assert.equal(game.getOutpostView().active.model.waterPerDay, 3);
});

test('PC1 flagship crew can take a ship, then replace a formation commander through company orders', () => {
  let g = newFleetCommandGame({ shipCount: 3 });
  const [vacant, first] = g.fleet;
  for (const crew of vacant.crew) crew.setCaptainStatus(false);
  vacant.ship.assignCaptain(null);
  const candidate = g.getRouteSetup().find(({ id }) => id === vacant.id).candidates.find(({ blocker }) => !blocker);
  assert.ok(candidate);
  assert.ok(g.appointRouteCaptain(vacant.id, candidate.name).ok);
  assert.ok(g.fleetCommandAction('create', 'Company Mainline').ok);
  const group = g.fleetCommand.groups[0];
  assert.ok(g.fleetCommandAction('assign', first.id, group.id).ok);
  assert.ok(g.fleetCommandAction('assign', vacant.id, group.id).ok);
  assert.equal(group.commander, first.id);
  assert.ok(g.fleetCommandAction('order', group.id, 'commander', vacant.id).ok);
  g = roundTrip(g);
  const captain = g.getFleetShip(vacant.id).ship.captain;
  assert.equal(captain.name, candidate.name);
  assert.equal(g.fleetCommand.groups[0].commander, vacant.id);
  assert.match(captain.career.service[0].detail, /Appointed fleet commander of Company Mainline/);
  assert.match(personnelIndex(g, { query: captain.name }).rows[0].role, /Fleet commander/);
  assert.ok(!g.company.crew.some(({ name }) => name === candidate.name));
  assert.deepEqual(fleetInvariants(g), []);
});

test('PC2 shared contracts change relationships, respect personality, and survive renaming and reloading', () => {
  let g = newTestGame();
  const [owner, ally, rival] = g.company.crew;
  Object.assign(owner, { riskTolerance: 30, discipline: 65, traits: ['Cautious'] });
  Object.assign(ally, { riskTolerance: 31, discipline: 60, traits: [] });
  Object.assign(rival, { riskTolerance: 85, discipline: 64, traits: ['Reckless'] });
  function settle(id, result) {
    g.ship.activeContract = { id, type: 'Freight', origin: 'new-canaan', destination: 'arclight-yard', advance: 0, payout: 9000, risk: 25 };
    g.resolveContract(result);
  }
  for (let i = 0; i < 3; i++) settle(`success-${i}`, 'SUCCESS');
  assert.equal(g.getCrewRelationships(owner).find(({ name }) => name === ally.name).label, 'Friendship');
  assert.ok(!g.getCrewRelationships(owner).some(({ name }) => name === rival.name));
  for (let i = 0; i < 2; i++) {
    for (const person of g.company.crew) person.injuredDays = 0;
    // Drive this outcome without letting the injury roll remove a witness.
    g.finishContract({ id: `failure-${i}`, type: 'Freight', origin: 'new-canaan', destination: 'arclight-yard' }, 'FAILURE');
  }
  assert.equal(g.getCrewRelationships(owner).find(({ name }) => name === rival.name).label, 'Rivalry');
  const id = ally.personnelId;
  assert.ok(g.renameCrew('flagship', g.company.crew.indexOf(ally), 'Sable Watch').ok);
  g = roundTrip(g);
  assert.equal(g.company.crew.find(({ name }) => name === 'Sable Watch').personnelId, id);
  assert.equal(g.getCrewRelationships(g.founder).find(({ name }) => name === 'Sable Watch').label, 'Friendship');
});

test('PC3 a rival hire retains the same person and allows a reunion at the employer’s home port after their term', () => {
  let g = newTestGame();
  const returning = g.company.crew.find((person) => !person.isFounder && !person.isPartner);
  Object.assign(g.founder, { riskTolerance: 30, discipline: 62, traits: ['Cautious'] });
  Object.assign(returning, { riskTolerance: 32, discipline: 60, traits: [] });
  returning.career.watches = 8;
  const jobs = { type: 'Freight', origin: 'new-canaan', destination: 'vesta-ring' };
  for (let n = 0; n < 6; n++) {
    g.ship.activeContract = { ...jobs, id: `old-run-${n}`, payout: 9000, risk: 25 };
    g.resolveContract('SUCCESS');
  }
  returning.loyalty = 26;
  assert.ok(g.dismissCrew(g.company.crew.indexOf(returning)).ok);
  const [initial] = g.getCrewDepartures();
  assert.equal(initial.willing, true);
  const id = returning.personnelId;
  g.demand.vesta.competition.firms.entrant.review = g.day + 38;
  g.demand.vesta.accounts.entrant = 27000;
  g.day = initial.closes + 1;
  advanceDepartures(g);
  g = roundTrip(g);
  const [placed] = g.getCrewDepartures();
  assert.equal(placed.employer, 'keelbridge');
  assert.equal(placed.person.personnelId, id);
  assert.equal(placed.person.career.watches, 8);
  assert.ok(g.formerCrewNames().includes(returning.name));
  assert.ok(g.getCrewRelationships(placed.person).length > 0);
  assert.equal(g.rehireCrew(placed.id, 'flagship').ok, false);
  g.day = placed.availableFrom;
  g.ship.location = placed.contact;
  const cash = g.company.cash;
  const [ready] = g.getCrewDepartures();
  assert.ok(g.rehireCrew(ready.id, 'flagship').ok);
  g = roundTrip(g);
  const rehired = g.company.crew.find((person) => person.personnelId === id);
  assert.equal(g.company.cash, cash - ready.terms.signing);
  assert.ok(rehired.career.service.some(({ detail }) => detail.includes('Keelbridge')));
  assert.equal(rehired.crewJobs[0].id, 'old-run-5');
  assert.equal(g.getCrewDepartures()[0].outcome, 'returned');
  assert.deepEqual(fleetInvariants(g), []);
});

test('PC4 former crew outlast the old archive limit and return to the job market if their employer closes', () => {
  let g = newTestGame();
  const person = g.company.crew.find((member) => !member.isFounder && !member.isPartner);
  assert.ok(g.dismissCrew(g.company.crew.indexOf(person)).ok);
  const [initial] = g.getCrewDepartures();
  const raw = g.toSave();
  const [original] = raw.crewDepartures.cases;
  for (let i = 2; i <= 55; i++) {
    const name = `Former Crew ${i}`;
    const copy = { ...original.person, name };
    delete copy.personnelId;
    raw.crewDepartures.cases.push({ ...original, name, person: copy, id: `CD-${i}` });
  }
  g = GameSession.fromSave(raw);
  g.day = initial.closes + 1;
  g.demand.vesta.competition.firms.entrant.review = g.day + 20;
  g.demand.vesta.accounts.entrant = 27000;
  advanceDepartures(g);
  assert.equal(g.getCrewDepartures()[0].employer, 'keelbridge');
  g.demand.vesta.competition.firms.entrant.model = 'closed';
  g.day++;
  advanceDepartures(g);
  g = roundTrip(g);
  const crew = g.getCrewDepartures();
  assert.equal(crew.length, 55);
  assert.equal(crew[0].outcome, 'moved');
  assert.equal(crew[0].employer, null);
  assert.ok(crew[0].person.career.service[0].detail.includes('ceased operations'));
  assert.ok(crew.every((record) => record.person));
});

test('LY1 a fresh career counts real days and a scheduled advance stops when the company goes into the red', () => {
  let g = newTestGame({ pacing: 'long' });
  assert.equal(g.campaignPace, 'long');
  assert.deepEqual(careerDate(DAYS_PER_YEAR + 1), { year: 2, dayOfYear: 1 });
  const initialAge = g.getCrewAge(g.founder).age;
  const previous = g.toSave();
  delete previous.campaignPace;
  assert.equal(GameSession.fromSave(previous).campaignPace, 'compact');
  assert.equal(g.runSchedule(364).ok, false);
  g.company.cash = 1;
  const start = g.day;
  const turn = g.runSchedule(90);
  assert.equal(g.day, start + 1);
  assert.match(turn.message, /Cash went negative/);
  g = roundTrip(g);
  assert.equal(g.scheduleReview.end - g.scheduleReview.start, 1);
  assert.ok(g.scheduleReview.cashChange < 0);
  assert.equal(g.getCrewAge(g.founder).age, initialAge);
  assert.equal(g.campaignPace, 'long');
});

test('LY2 retirement notice pauses the schedule and a serving fleet deputy takes command at port', () => {
  let g = newFleetCommandGame({ shipCount: 2 });
  g.campaignPace = 'long';
  const [entry] = g.fleet;
  const outgoing = entry.ship.captain;
  outgoing.bornDay = 5 - 63 * DAYS_PER_YEAR;
  const deputy = entry.crew.find((person) => person !== outgoing);
  assert.ok(g.fleetCommandAction('successor', entry.id, entry.crew.indexOf(deputy)).ok);
  const result = g.runSchedule(90);
  assert.equal(g.day, 2);
  assert.match(result.message, /retirement notice/);
  g = roundTrip(g);
  play(g, 3);
  assert.equal(g.getFleetShip(entry.id).ship.captain.name, deputy.name);
  const former = g.getCrewDepartures().find(({ name }) => name === outgoing.name);
  assert.equal(former.outcome, 'retired');
  assert.equal(g.getCrewAge(former.person).age, 63);
  assert.ok(!g.rehireCrew(former.id, entry.id).ok);
  assert.equal(roundTrip(g).getCrewDepartures().find(({ id }) => id === former.id).outcome, 'retired');
  assert.deepEqual(fleetInvariants(g), []);
});

test('LY3 the orbital permit and settlement licence both constrain a new project', () => {
  let g = newTerritoryGame({ territory: 'cinder-veil', seed: 2197, suppliers: 1 });
  g.campaignPace = 'long';
  const port = 'veil-sluice';
  const region = g.uncharted.regions['cinder-veil'];
  region.charted = g.day;
  region.surveyed[port] = { day: g.day, observer: g.ship.captain.name };
  assert.ok(g.outpostAction('file', port).ok);
  const project = g.outposts.project;
  project.started = g.day - OUTPOST_RULES.buildDays;
  project.opened = g.day;
  project.online = true;
  Object.assign(project.stores, OUTPOST_RULES.pantry);
  assert.ok(g.outpostAction('station-plan').ok);
  Object.assign(project.station.materials, STATION_RULES.construction);
  assert.match(g.outpostAction('station-build').message, /year 7/);
  g.day = ORBITAL_YEAR * DAYS_PER_YEAR + 1;
  assert.ok(g.outpostAction('station-build').ok);

  g = stationForColony();
  g.campaignPace = 'long';
  for (let i = 0; i < 16 && g.getOutpostView().active.colony.readyToBuild; i++) play(g, 1);
  assert.ok(g.outpostAction('colony-build').ok);
  play(g, COLONY_RULES.buildDays);
  assert.match(g.outpostAction('colony-land').message, /year 21/);
  g.day = SETTLEMENT_YEAR * DAYS_PER_YEAR + 1;
  assert.match(g.outpostAction('colony-land').message, /more fully supplied operating days/);
  g.outposts.project.station.operatingDays = STATION_WATCH_DAYS;
  g = roundTrip(g);
  assert.equal(g.getOutpostView().active.colony.permit.operatingDays, STATION_WATCH_DAYS);
  assert.ok(g.outpostAction('colony-land').ok);
  play(g, COLONY_RULES.landing.days);
  assert.equal(g.outposts.project.colony.population, COLONY_RULES.landing.people);
});

test('LY4 a captain completes a real Arclight term and renews under a saved 90-day authority', () => {
  const fixture = serviceGame();
  let { g } = fixture;
  assert.ok(g.bidForService(fixture.e.id, 'standard').ok);
  assert.ok(g.setServiceRenewal(90).ok);
  const { until } = g.serviceBook.renewal;
  g = roundTrip(g);
  for (let i = 0; i < 63 && g.serviceBook.bidsWon < 2; i++) play(g, 1);
  assert.equal(g.serviceBook.lastTerm.outcome, 'renewable');
  assert.equal(g.serviceBook.bidsWon, 2);
  assert.equal(g.serviceBook.active.terms, 'standard');
  assert.ok(g.serviceBook.renewal.until === until);
  assert.ok(g.setServiceRenewal(0).ok);
  assert.ok(g.serviceBook.active);
  assert.deepEqual(fleetInvariants(g), []);
});

test('LY5 a solvent competing carrier can take first call unless the company matches the quote', () => {
  for (const defend of [false, true]) {
    let g = newDemandGame();
    g.campaignPace = 'long';
    const lane = g.demand.vesta;
    Object.assign(lane.competition, { owner: 'company', terms: 'standard', fee: 9000, expiry: g.day + 4, onTime: 4, missed: 0, record: [true, true, true, true] });
    Object.assign(lane.competition.firms.entrant, { full: 4, record: [true, true, true, true], review: g.day + 18 });
    lane.accounts.entrant = 50000;
    const view = g.getDemandView().find(({ id }) => id === 'vesta').competition;
    assert.equal(view.challenge.name, 'Keelbridge Freight');
    if (defend) assert.ok(g.counterDemandBid('vesta').ok);
    g = roundTrip(g);
    g.day += 4;
    Demand.demandDay(g);
    const charter = g.demand.vesta.competition;
    assert.equal(charter.owner, defend ? 'company' : 'entrant');
    assert.ok((defend ? charter.fee : charter.npcFee) < 9000);
    assert.equal(charter.counterFloor, null);
    assert.match(charter.update.text, defend ? /kept first call/ : /took first call/);
  }
});

test('IND1 paid mining work becomes physical stock, fabrication and a paid fitting on separate days', () => {
  const s = newTestGame(), port = 'tern-kilns', job = { type:'Mining', origin:'ember-wells', destination:port };
  const metals = s.market.stations[port].metals, start = metals.stock;
  s.day = 7;
  Industry.recordWork(s, job, 'FAILURE');
  assert.equal(s.mining.kilns[port], undefined);
  Industry.recordWork(s, job, 'SUCCESS');
  const k = s.mining.kilns[port];
  const {cash, orders} = k;
  Industry.shift(s, port, k);
  assert.equal(k.line.contractOre, 12);
  assert.equal(metals.stock, start + 6);
  assert.equal(k.cash, cash - 240);
  assert.equal(k.line.stock, 0);
  Industry.shift(s, port, k);
  assert.equal(k.line.stock, 0);
  s.day++;
  metals.stock = 0;
  Industry.shift(s, port, k);
  assert.equal(k.orders, orders);
  metals.stock = 6;
  s.day++;
  Industry.shift(s, port, k);
  assert.equal(metals.stock, 0);
  assert.equal(k.line.stock, 3);
  assert.equal(k.orders, orders - 2070);
  assert.equal(k.cash, cash - 240 + 2070);
  s.day++;
  Industry.shift(s, port, k);
  assert.equal(k.line.service, 1);
  assert.equal(k.orders, orders - 1380);
  assert.equal(Industry.fitRepair(s, 'bellows-station', 689), 0);
  assert.equal(Industry.fitRepair(s, 'bellows-station', 1400), 2);
  assert.equal(k.orders, orders);
  assert.equal(k.line.stock, 0);
  assert.deepEqual(Industry.industryProblems(s), []);
});

test('IND2 exhausted legacy orders require actual inputs and an open ticket, advance is withheld once', () => {
  const s = newTestGame(), port = 'tern-kilns';
  const k = s.mining.kilns[port] = Industry.freshPlant(port);
  k.orders = 0;
  k.feed = 4;
  delete k.line;
  s.day = 5;
  const old = roundTrip(s);
  const plant = old.mining.kilns[port];
  for (let day = 5; day <= 6; day++) {
    old.day = day;
    Industry.shift(old, port, plant);
    assert.equal(plant.line.stock, 0);
  }
  old.day++;
  Industry.shift(old, port, plant);
  assert.equal(plant.line.advance, 690);
  const loaded = roundTrip(old);
  const saved = loaded.mining.kilns[port];
  loaded.day++;
  Industry.shift(loaded, port, saved);
  assert.equal(saved.line.advance, 0);
  assert.equal(saved.orders, 0);
  assert.equal(saved.line.service, 1);
  assert.equal(saved.cash, k.cash - 80 + 690);
  const repaired = Industry.loadLine(port, {made:8, hull:8, service:7, stock:99, pending:-1}, 4, 2);
  assert.deepEqual([repaired.made, repaired.hull, repaired.service, repaired.stock, repaired.pending], [2,2,0,0,0]);
});

test('IND3 advance quotes reserve neither stock nor time until a successful ship order', () => {
  const s = atYardWithCash(200000), port = 'arclight-yard';
  s.ship.location = port;
  const k = s.mining.kilns[port] = Industry.freshPlant(port);
  k.output = 12;
  k.line.made = k.line.stock = 6;
  k.orders -= 4140;
  const design = SHIP_CLASSES.mule.design;
  const plan = s.yardSupply(designStats(design));
  assert.ok(plan.saved > 0);
  assert.equal(fleetAcquisition(s, {design, selection:'new-design'}).wait, plan.days);
  const ui = Object.create(UIController.prototype), panels = {};
  ui.el = id => panels[id] ??= {};
  ui.design = design;
  ui.renderMarket(s);
  ui.renderShipyard(s);
  assert.match(panels['panel-market'].innerHTML, /Regional industry · 6 kits/);
  assert.match(panels['panel-shipyard'].innerHTML, /6 local kits available/);
  assert.match(ui.miningPanel(s, 'cinder-belt'), /Regional industry[\s\S]*Tern[\s\S]*Bellows/);
  const cash = s.company.cash;
  s.company.cash = 0;
  assert.equal(s.orderShip(design, 'Need Credit').ok, false);
  assert.equal(k.line.stock, 6);
  s.company.cash = cash;
  assert.ok(s.orderShip(design, 'Fast Build').ok);
  assert.equal(s.company.cash, cash - s.shipOrder.deposit);
  assert.equal(k.line.hull, plan.kits);
  assert.equal(s.shipOrder.readyDay, s.day + plan.days);
  const saved = roundTrip(s);
  assert.deepEqual(saved.shipOrder, s.shipOrder);
  assert.ok(saved.cancelShipOrder().ok);
  assert.equal(saved.mining.kilns[port].line.stock, 6 - plan.kits);
  assert.equal(saved.mining.kilns[port].orders, k.orders);
});

test('IND4 a co-op renews only fitted parts with shared customer demand and physical depot stock', () => {
  const s = newTestGame(), port = 'tern-kilns', depot = 'slag-hook';
  const k = s.mining.kilns[port] = Industry.freshPlant(port);
  k.line.lastDay = s.day;
  k.line.tickets = 2;
  const p = {colony:{opened:true}, station:{made:960,parts:0,manual:0,sold:0}};
  const desk = p.commerce = Commerce.loadCommerce(p, {sold:{parts:960}, cash:0});
  const parts = s.market.stations[depot].parts;
  const cash = s.company.cash;
  parts.stock = 1;
  Commerce.supplyYards(s,p,depot);
  assert.equal(desk.fitted, 1);
  assert.equal(parts.stock, 0);
  parts.stock = 10;
  Commerce.supplyYards(s,p,depot);
  Commerce.supplyYards(s,p,depot);
  assert.equal(parts.stock, 9);
  assert.equal(desk.cash, 1460);
  assert.equal(k.line.tickets, 0);
  assert.equal(s.company.cash, cash);
  assert.deepEqual(Commerce.loadCommerce(p,desk),desk);
  // Cross the original procurement ceiling without duplicating a sale.
  p.orders = {};
  p.online = desk.enabled = true;
  Object.assign(p.station, {made:980, parts:20, integrity:100});
  assert.deepEqual(Commerce.quoteShipment(p,20), [{good:'parts',units:2}]);
  p.orders.inTransit = {shipment:[{good:'parts',units:2}]};
  assert.deepEqual(Commerce.quoteShipment(p,20), []);
  delete p.orders.inTransit;
  desk.sold.parts += 2;
  p.station.parts -= 2;
  desk.cash = 0;
  assert.deepEqual(Commerce.loadCommerce(p,desk),desk);
});

test('IND5 excessive supply stops the line. Removing real kits permits production again', () => {
  const s = newTestGame(), port = 'tern-kilns';
  const k = s.mining.kilns[port] = Industry.freshPlant(port);
  k.feed = 240;
  for (s.day=1; s.day<=6; s.day++) Industry.shift(s,port,k);
  assert.equal(k.line.stock,16);
  assert.equal(k.line.pending,24);
  const feed = k.feed;
  assert.equal(Mining.saleQuote(s,'ember',port,999).units,240 - feed);
  s.day=7;
  Industry.shift(s,port,k);
  assert.ok(k.line.service > 0 && k.feed < feed);
  k.cash = 1;
  assert.equal(Mining.saleQuote(s,'ember',port,50).units,0);
});

test('COE1 named contracts reserve real company cash and refund only the unused fee after reload', () => {
  const s = newDerelictGame({tiered:true});
  const c = {...s.contractBoard.contracts[0],id:'CT-9001',companyId:'arclight-refit'};
  const row = s.firmBooks[c.companyId], balance = row.cash;
  CompanyFunds.reserve(s,c);
  assert.ok(c.boardHold > 0);
  assert.equal(row.cash,balance-c.boardHold);
  assert.equal(s.boardFunds['firm:arclight-refit'],undefined);
  const loaded = roundTrip(s);
  const paid = Math.floor(c.boardHold/2);
  CompanyFunds.settle(loaded,c,paid);
  CompanyFunds.settle(loaded,c,paid);
  assert.equal(loaded.getCompanyAccounts(c.companyId).cash,balance-paid);
  assert.equal(loaded.getCompanyAccounts(c.companyId).fees,paid);
  row.cash = 0;
  assert.equal(companyCanPost(s,c.companyId,c.type),false);
  assert.equal(CompanyFunds.quote(s,c).blocked,true);
});

test('COE2 weekly review fits real kits, debits the existing carrier account and never repeats on reload', () => {
  const s = newTestGame();
  s.day = 7;
  const k = s.mining.kilns['arclight-yard'] = Industry.freshPlant('arclight-yard');
  k.output = 6;
  k.line.stock = k.line.made = 3;
  k.orders -= 2070;
  const op = s.demand.vesta;
  const opening = op.accounts.primary;
  s.firmBooks.marrow.wear = 85;
  op.competition.firms.primary.review = 21;
  Firms.reviewCompanies(s);
  assert.equal(op.accounts.primary,opening-690);
  assert.equal(s.getCompanyAccounts('marrow').cash,op.accounts.primary);
  assert.equal(s.firmBooks.marrow.cash,null);
  assert.equal(s.firmBooks.marrow.kits,1);
  assert.equal(k.line.stock,2);
  assert.equal(k.orders,ORE_REFINERIES['arclight-yard'].orders-1380);
  const loaded = roundTrip(s);
  Firms.reviewCompanies(loaded);
  assert.deepEqual(loaded.firmBooks,s.firmBooks);
  assert.equal(loaded.demand.vesta.accounts.primary,opening-690);
});

test('COE3 maintenance suspends new carrier bids until service clears', () => {
  const s = newTestGame();
  const lane = s.demand.vesta;
  const route = DEMAND_ROUTES.find(r=>r.id==='vesta');
  s.firmBooks.marrow.wear = 99;
  lane.accounts.primary = 0;
  s.day = 7;
  Firms.reviewCompanies(s);
  assert.equal(s.getCompanyAccounts('marrow').suspended,true);
  assert.equal(companyCanPost(s,'marrow','Freight'),false);
  assert.ok(!operatingFirms(s,route,lane.competition).includes('primary'));
  lane.accounts.primary = 5000;
  s.day += 7;
  Firms.reviewCompanies(s);
  assert.equal(lane.accounts.primary,3880);
  assert.equal(s.firmBooks.marrow.wear,0);
  assert.ok(operatingFirms(s,route,lane.competition).includes('primary'));
});

test('COE4 earned expansion has a delivery date and a cash squeeze can force a disposal', () => {
  let s = newTestGame();
  const id = 'arclight-refit';
  for (s.day=7;s.day<700 && !s.firmBooks[id].ready;s.day+=7) Firms.reviewCompanies(s);
  const pending = s.firmBooks[id];
  assert.ok(pending.ready > s.day);
  assert.equal(pending.units,1);
  assert.equal(pending.bought,1);
  s = roundTrip(s);
  s.day = pending.ready;
  Firms.reviewCompanies(s);
  assert.equal(s.firmBooks[id].units,2);
  assert.equal(s.firmBooks[id].ready,0);
  s.firmBooks[id].cash = 0;
  s.day += 7;
  Firms.reviewCompanies(s);
  assert.equal(s.firmBooks[id].sold,1);
  assert.equal(s.firmBooks[id].units,1);
  assert.ok(s.firmBooks[id].cash >= 9800);
  assert.deepEqual(Firms.businessProblems(s),[]);
});

test('COE5 low-bin ore premiums pay from a real sponsor and stop at quota, reserve or saturation', () => {
  const s = miningGame();
  mineEmber(s);
  assert.ok(s.miningAction('cut','ember').ok);
  s.day += 2;
  Mining.miningDay(s);
  assert.ok(s.miningAction('load','ember').ok);
  const port = 'tern-kilns';
  s.ship.location = port;
  const k = s.mining.kilns[port];
  const r = s.firmBooks['ember-works'];
  r.quota = 4;
  const offer = Mining.saleQuote(s,'ember',port,s.getMiningCargo());
  assert.equal(offer.bid.id,'ember-works');
  assert.equal(offer.premium,144);
  const till = k.cash, wallet = s.company.cash, sponsor = r.cash;
  assert.ok(s.miningAction('sell','ember').ok);
  assert.equal(k.cash,till-offer.units*offer.price);
  assert.equal(s.company.cash,wallet+offer.total);
  assert.equal(r.cash,sponsor-144);
  assert.equal(r.quota,0);
  assert.equal(r.ore,144);
  assert.equal(Firms.oreBid(s,port,{feed:50}),null);
  assert.equal(Firms.oreBid(s,port,{feed:0,line:{stock:12}}),null);
  for (const desk of Object.values(s.firmBooks)) if (desk.cash !== null) desk.cash=16000;
  assert.equal(Firms.oreBid(s,port,{feed:0}),null);
});

test('COE6 salvage purchases and pirate losses settle only after successful work, once', () => {
  for (const type of ['Salvage Lead','Piracy']) for (const result of ['SUCCESS','FAILURE']) {
    const s = newDerelictGame({tiered:true});
    s.ship.location = 'hollow-drift';
    const c = s.getCommissionOffers().find(o=>o.type===type);
    const {partner,kind,region} = c.commission;
    assert.ok(partner?.fee > 0 && c.notes.some(n=>n.includes(partner.name)));
    const r = s.firmBooks[partner.id], cash = r.cash;
    const paid = result === 'SUCCESS' ? c.payout : 0;
    assert.ok(Commissions.bookCommission(s,c));
    Commissions.finishCommission(s,c,result,paid);
    Commissions.finishCommission(s,c,result,paid);
    const taken = paid ? partner.fee : 0;
    assert.equal(r.cash,cash-taken);
    assert.equal(r[partner.raid?'raided':'recovered'],taken);
    assert.equal(s.specialistWork.accounts[region+'/'+kind].balance,c.fund-paid+taken);
  }
});

test('COE7 old firm grants migrate once and invalid maintenance records are bounded', () => {
  const s = newTestGame(), data = s.toSave();
  delete data.firmBooks;
  data.boardFunds['firm:arclight-refit'] = {balance:1591,day:1};
  const restored = GameSession.fromSave(data);
  assert.equal(restored.firmBooks['arclight-refit'].cash,1591);
  assert.equal(restored.boardFunds['firm:arclight-refit'],undefined);
  assert.equal(Object.keys(restored.firmBooks).length,COMPANIES.length);
  const bad = restored.toSave();
  Object.assign(bad.firmBooks['arclight-refit'],{wear:800,ready:-10,units:800,kits:3000,decision:'invalid',quota:99999});
  const clean = GameSession.fromSave(bad);
  assert.deepEqual(Firms.businessProblems(clean),[]);
  assert.equal(clean.firmBooks['arclight-refit'].wear,100);
  assert.equal(clean.firmBooks['arclight-refit'].kits,0);
  assert.equal(clean.firmBooks['arclight-refit'].ready,0);
  assert.deepEqual(roundTrip(clean).firmBooks,clean.firmBooks);
});

test('COE8 ship screen quotes every repair scope and the company dossier explains service', () => {
  const s = atYardWithCash();
  const ui = Object.create(UIController.prototype), panels = {};
  ui.el = id => panels[id] ??= {};
  ui.renderShip(s,s.getMetrics());
  assert.match(panels['panel-ship'].innerHTML,/Calibrate sensors/);
  assert.match(panels['panel-ship'].innerHTML,/Cargo and engineering bays/);
  assert.match(profilesPanel(s,'company|arclight-refit'),/Operating account/);
  assert.match(ui.companyRegistry(s),/wear/);
  s.ship.compartments.cargoBay = 45;
  s.ship.compartments.weaponsBay = 45;
  assert.ok(s.repairShip('INDUSTRIAL').ok);
  const loaded = roundTrip(s);
  play(loaded,loaded.ship.yardWork.readyDay-loaded.day);
  assert.equal(loaded.ship.compartments.cargoBay,100);
  assert.equal(loaded.ship.compartments.weaponsBay,45);
  assert.ok(loaded.repairShip('WEAPONS').ok);
});

function performanceGame() {
  const g = newTestGame();
  g.setupChoices = {...g.setupChoices,tiered:true};
  g.ship.location = 'hollow-drift';
  g.ship.modules = ['mining-rig'];
  g.ship.fuel = g.getFuelCapacity();
  return g;
}

test('COE9 standard and success-only quotes share a single slot and escrow across reload', () => {
  for (const type of ['Mining','Piracy']) for (const result of ['SUCCESS','PARTIAL','FAILURE']) {
    const g = performanceGame();
    const normal = g.getCommissionOffers().find(c=>c.type===type);
    const full = g.getCommissionOffers(true).find(c=>c.type===type);
    assert.equal(normal.commission.key,full.commission.key);
    assert.equal(normal.destination,full.destination);
    assert.equal(normal.risk,full.risk);
    assert.equal(normal.durationDays,full.durationDays);
    assert.ok(full.payout > normal.payout && !normal.commission.fullOnly);
    assert.equal(full.commission.reserved,full.payout);
    assert.ok(g.getContractQuote(normal).advance > 0);
    const q = g.getContractQuote(full);
    assert.equal(q.advance,0);
    assert.equal(q.expected,Math.round(q.payout*q.chance/100));
    assert.ok(g.acceptContract(full.id).ok);
    const s = roundTrip(g);
    assert.equal(s.ship.activeContract.advance,0);
    assert.ok(s.ship.activeContract.commission.fullOnly);
    const cash = s.company.cash;
    s.resolveContract(result);
    assert.equal(s.company.cash-cash,result==='SUCCESS' ? q.payout : 0);
    assert.equal(s.specialistWork.reservation,null);
    s.ship.travelPlan = null;
    assert.equal(s.findPostedContract(normal.id),undefined);
    assert.equal(s.findPostedContract(full.id),undefined);
  }
});

test('COE10 unfunded fixed fee is blocked and the desk shows the chosen terms', () => {
  const s = performanceGame();
  const ui = Object.create(UIController.prototype), panels = {};
  ui.el = id => panels[id] ??= {};
  ui.commissionFilter = 'regional';
  ui.contractLeads = new Map();
  ui.fullOnly = true;
  ui.renderContracts(s);
  assert.match(panels['panel-contracts'].innerHTML,/commission-terms/);
  assert.match(panels['panel-contracts'].innerHTML,/No advance, partial pay or extra bonus/);
  const c = s.getCommissionOffers(true).find(x=>x.type==='Mining');
  const key = c.commission.region+'/'+c.commission.kind;
  s.specialistWork.accounts[key] = {balance:c.payout-1,day:s.day};
  assert.equal(s.acceptContract(c.id).ok,false);
  assert.equal(s.specialistWork.reservation,null);
  assert.equal(s.ship.travelPlan,null);
});

function orderGame(mode='flex', miners=1) {
  const s=newMiningPatrolGame({miners,patrol:false});
  const e=s.fleet[0];
  assert.ok(s.miningAction('assign','ember',e.id).ok);
  assert.ok(s.miningAction('policy','ember',mode).ok);
  return s;
}

test('MO1 forecast compares two round trips without drawing ore, cash or random numbers',()=>{
  const s=orderGame();
  const before=s.toSave();
  const rows=headquartersView(s).mines[0].rows;
  assert.equal(rows.length,2);
  const best=rows[0];
  assert.equal(best.port,'tern-kilns');
  assert.ok(best.fuel>0 && best.payroll>0 && best.next && best.next.units<best.units);
  assert.equal(best.net,best.gross-best.payroll-best.fuel-best.supplies-best.fees-best.wear-best.loss-best.cover);
  assert.deepEqual({...s.toSave(),savedAt:before.savedAt},before);
  assert.ok(s.miningAction('fleet-cover','ember').ok);
  assert.ok(headquartersView(s).mines[0].rows[0].cover>0);
});

test('MO2 a lower paid buyer loses the next trip, then sales and a reload agree',()=>{
  const s=orderGame('switch');
  assert.ok(s.miningAction('buyer','ember','furnace-nine').ok);
  play(s,1);
  assert.equal(s.mining.claims.ember.orders.switches,1);
  const g=roundTrip(s);
  assert.equal(g.mining.claims.ember.assignment.destination,'tern-kilns');
  play(g,12);
  assert.ok(g.mining.claims.ember.sold>0);
  assert.equal(g.mining.kilns['tern-kilns'].received,g.mining.claims.ember.sold);
});

test('MO3 captain approval beats flex and HQ queues one unresolved hold',()=>{
  const s=orderGame();
  assert.ok(s.setFleetOrder(s.fleet[0].id,'authority','approval').ok);
  s.miningAction('buyer','ember','furnace-nine');
  play(s,2);
  const c=s.mining.claims.ember;
  assert.equal(c.assignment.destination,'furnace-nine');
  assert.equal(c.orders.holds,1);
  assert.equal(c.orders.jobs,0);
  assert.ok(c.orders.standby>0);
  assert.equal(headquartersView(s).decisions.filter(d=>d.anchor==='hq-mine-ember').length,1);
  assert.ok(s.miningAction('buyer','ember','tern-kilns').ok);
  play(s,1);
  assert.ok(c.assignment.ready>s.day);
  assert.equal(c.orders.waiting,'');
});

test('MO4 side work uses a real local contract, survives reload and stays out of ore sales',()=>{
  const s=orderGame();
  assert.ok(s.miningAction('exposure','ember',25).ok);
  for(let n=0;n<12 && !s.mining.claims.ember.orders.jobs;n++) play(s,1);
  const g=roundTrip(s),c=g.mining.claims.ember,e=g.fleet[0];
  assert.equal(c.orders.jobs,1);
  assert.equal(c.assignment.side,true);
  assert.equal(systemById[e.ship.activeContract.destination].region,'cinder-belt');
  assert.ok(e.ship.activeContract.boardHold || !g.setupChoices.tiered);
  const left=e.ship.travelPlan.daysRemaining;
  assert.equal(g.miningAction('release','ember').ok,false);
  assert.equal(g.miningAction('buyer','ember','furnace-nine').ok,false);
  g.miningAction('policy','ember','review');
  play(g,left);
  assert.equal(c.assignment.side,false);
  assert.equal(c.fleet.receipts,0);
  assert.ok(c.orders.costs>0 && c.orders.income>0);
  assert.deepEqual(roundTrip(g).mining.claims.ember.orders,c.orders);
});

test('MO5 loaded ore is never diverted to a contract, even when the buyer goes broke',()=>{
  const s=orderGame();
  play(s,5);
  const c=s.mining.claims.ember;
  assert.ok(c.assignment.cargo>0);
  const k=s.mining.kilns['tern-kilns'];
  k.cash=0;
  s.miningAction('margin','ember',1000);
  play(s,6);
  assert.equal(c.orders.jobs,0);
  assert.ok(c.assignment.cargo>0 && c.orders.waiting);
  assert.equal(s.miningAction('release','ember').ok,false);
  assert.ok(s.miningAction('return-load','ember').ok);
  play(s,9);
  assert.equal(c.assignment,null);
  assert.ok(c.stock>0);
});

test('MO6 daily cap, cash reserve and maximum crossing risk block new commitments',()=>{
  const s=orderGame('review'),c=s.mining.claims.ember,e=s.fleet[0];
  assert.ok(s.setFleetOrder(e.id,'spendLimit',0).ok);
  play(s,1);
  assert.equal(c.assignment.ready,0);
  assert.match(c.orders.waiting,/supplies|limit/);
  s.setFleetOrder(e.id,'spendLimit',5000);
  s.miningAction('exposure','ember',25);
  play(s,1);
  assert.equal(c.assignment.ready,0);
  assert.match(c.orders.waiting,/raid/);
  s.miningAction('exposure','ember',100);
  s.setCashReserveDays(14);
  s.company.cash=s.getCashProjection(14).total;
  play(s,1);
  assert.equal(c.assignment.ready,0);
  assert.match(c.orders.waiting,/reserve/);
});

test('MO7 earlier ore at sea uses buyer room and premium only in the forecast',()=>{
  const s=orderGame('fixed',2);
  assert.ok(s.miningAction('assign','cinders',s.fleet[1].id).ok);
  s.miningAction('buyer','cinders','tern-kilns');
  const h=s.mining.claims.ember.assignment;
  h.cargo=140;
  const rows=headquartersView(s).mines.find(m=>m.id==='cinders').rows;
  const q=rows.find(r=>r.port==='tern-kilns');
  assert.equal(q.ahead,140);
  assert.ok(q.units<=100 && q.blocker);
  assert.equal(q.premium,0);
  assert.equal(h.cargo,140);
});

test('MO8 malformed and legacy settings default to fixed and cannot grant authority',()=>{
  const s=orderGame('switch');
  for (const [field,value] of [['policy','toString'],['policy',[]],['margin',-25],['exposure',101]]) {
    assert.equal(s.miningAction(field,'ember',value).ok,false);
  }
  const raw=s.toSave();
  const claim=raw.mining.claims.ember;
  claim.orders={policy:'__proto__',jobs:-2,margin:Infinity,exposure:999};
  validateSave(raw);
  const g=GameSession.fromSave(raw);
  assert.equal(g.mining.claims.ember.orders.jobs,0);
  assert.equal(g.mining.claims.ember.orders.policy,'fixed');
  delete claim.orders;
  assert.equal(GameSession.fromSave(raw).mining.claims.ember.orders.policy,'fixed');
});

test('MO9 HQ forecast reconciles with fixed bills and map controls send claim orders',()=>{
  const s=orderGame();
  const ui=Object.create(UIController.prototype);
  const h=headquartersView(s);
  const panel=ui.mineDashboard(s,h);
  assert.equal(h.monthly.cash,s.getCashProjection(30).closingCash);
  assert.equal(h.monthly.total,h.monthly.dock+h.monthly.wages+h.monthly.loan+h.monthly.sites);
  assert.match(panel,/hq-mine-ember/);
  assert.match(panel,/Maximum raid chance/);
  assert.match(ui.miningPanel(s,'cinder-belt'),/Following load/);
  ui.onAction=(name,arg)=>{assert.equal(name,'mining');assert.equal(arg,'margin|ember|250');};
  ui.dispatch('mine-order','250',{dataset:{field:'margin',claim:'ember'}});
});

test('MO10 dedicated escort stays with a held miner and release leaves the stock in the depot',()=>{
  const s=newMiningPatrolGame({miners:2,patrol:false});
  const [a,b]=s.fleet;
  assert.ok(s.miningAction('assign','ember',a.id).ok);
  const quote=s.miningAction('assign-escort','ember',b.id);
  assert.ok(quote.ok,quote.message);
  s.miningAction('policy','ember','flex');
  s.miningAction('exposure','ember',25);
  play(s,2);
  const c=s.mining.claims.ember;
  assert.equal(c.orders.jobs,0);
  assert.equal(c.assignment.escortId,b.id);
  assert.ok(c.orders.waiting);
  assert.ok(s.miningAction('release','ember').ok);
  assert.ok(a.orders.hold && b.orders.hold);
});

test('MO11 a paid local contract ends, standby is separate and the mine reopens without a new order',()=>{
  const g=orderGame();
  const c=g.mining.claims.ember;
  g.miningAction('exposure','ember',25);
  for(let n=0;n<12 && !c.assignment.side;n++) play(g,1);
  assert.ok(c.assignment.side);
  const left=g.fleet[0].ship.travelPlan.daysRemaining;
  g.miningAction('policy','ember','review');
  play(g,left);
  const s=roundTrip(g);
  const a=s.mining.claims.ember;
  assert.ok(a.assignment.betweenJobs);
  const direct=a.fleet.payroll;
  play(s,1);
  assert.equal(a.fleet.payroll,direct);
  assert.ok(a.orders.standby>0);
  if(s.pendingEvent) s.chooseEventOption(s.pendingEvent.options.findIndex(o=>!o.disabledReason));
  if(s.pendingReport) s.dismissReport();
  assert.ok(s.miningAction('exposure','ember',100).ok);
  play(s,24);
  assert.ok(a.sold>0);
  assert.ok(a.fleet.other>=0);
});

test('MO12 financial limits on a busy claim are independent of the flagship and survive a reload',()=>{
  const s=orderGame('review');
  const c=s.mining.claims.ember;
  s.miningAction('margin','ember',1000);
  s.setCashReserveDays(7);
  s.setFleetOrder(s.fleet[0].id,'spendLimit',2500);
  play(s,2);
  assert.ok(c.orders.waiting);
  const g=roundTrip(s);
  assert.equal(g.mining.claims.ember.orders.margin,1000);
  assert.equal(g.fleet[0].orders.spendLimit,2500);
  assert.equal(g.cashReserveDays,7);
  assert.deepEqual(g.mining.claims.ember.orders,c.orders);
  assert.equal(g.mining.claims.ember.assignment.ready,0);
  assert.equal(g.mining.claims.ember.orders.jobs,0);
});

import { resourceDesk, millView } from '../src/engine/ResourceDesk.js';
import { exportFloor, outputReserve } from '../src/engine/ResourcePlan.js';
import { resourcePanel } from '../src/ui/ResourcePanel.js';
import { MILL } from '../src/data/resourcePlan.js';
import { freeMetal } from '../src/engine/ClaimWorks.js';

function millGame(n=60) {
  const g=newMiningPatrolGame({miners:1,patrol:false});
  g.mining.claims.ember.stock=n;
  return g;
}
function millToStation(){
  const g=stationForColony();
  g.mining.claims.ember=millGame().mining.claims.ember;
  g.outposts.project.stores.metals=0;
  assert.ok(g.miningAction('mill','ember',1).ok);
  play(g,MILL.days);
  return g;
}
function postMetal(g,change={}) {
  return g.frontierFreightAction('post',{from:'ember-wells',to:g.outposts.selected,units:10,good:'metals',mill:'ember',...change});
}
test('MW1 prepaid milling preserves the finite deposit through each delivery',()=>{
  let g=millGame();
  const cash=g.company.cash;
  const ore=millView(g,'ember').uncut;
  assert.ok(g.miningAction('mill','ember','3').ok);
  assert.equal(cash-g.company.cash,630);
  assert.equal(g.mining.claims.ember.stock,24);
  play(g,2);
  assert.equal(freeMetal(g,'ember'),0);
  g=roundTrip(g);
  play(g,1);
  assert.equal(freeMetal(g,'ember'),10);
  play(g,6);
  assert.equal(freeMetal(g,'ember'),30);
  assert.equal(millView(g,'ember').uncut,ore);
  assert.deepEqual(Mining.miningProblems(g),[]);
});
test('MW2 a queue cannot be overwritten or charged twice',()=>{
  const g=millGame();
  g.miningAction('mill','ember',1);
  const save=JSON.stringify(g.mining),cash=g.company.cash;
  assert.equal(g.miningAction('mill','ember',2).ok,false);
  assert.equal(JSON.stringify(g.mining),save);
  assert.equal(g.company.cash,cash);
});
test('MW3 reject sublots, bad orders, absent ore and bogus claims',()=>{
  const g=millGame(11);
  for(const n of [1,0,-2,1.2,'x',Infinity,4]) assert.equal(g.miningAction('mill','ember',n).ok,false);
  assert.equal(g.miningAction('mill','constructor',1).ok,false);
  assert.equal(g.mining.claims.ember.stock,11);
});
test('MW4 processing preserves the protected cash balance at the exact boundary',()=>{
  const g=millGame();
  g.setCashReserveDays(7);
  g.company.cash=g.getCashProjection(7).total+209;
  assert.equal(g.miningAction('mill','ember',1).ok,false);
  g.company.cash++;
  assert.ok(g.miningAction('mill','ember',1).ok);
});
test('MW5 a full mill waits for pickup',()=>{
  const g=millGame(96);
  for(let n=0;n<2;n++){assert.ok(g.miningAction('mill','ember',3).ok);play(g,9);}
  assert.equal(g.miningAction('mill','ember',1).ok,false);
  assert.equal(g.mining.claims.ember.stock,24);
});
test('MW6 only a docked owner can collect finished metal and its cost basis',()=>{
  let g=millGame();
  g.miningAction('mill','ember',1);
  play(g,3);
  if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
  assert.equal(g.miningAction('metal-pickup','ember').ok,false);
  g.ship.location='ember-wells';
  assert.ok(g.miningAction('metal-pickup','ember').ok);
  g=roundTrip(g);
  assert.equal(g.market.hold.metals.qty,10);
  assert.equal(g.market.hold.metals.cost,210);
  assert.equal(g.miningAction('metal-pickup','ember').ok,false);
});
test('MW7 malformed mill balances cannot create a second depot or negative ore',()=>{
  const g=millGame();
  g.mining.claims.ember.works={lots:1,stock:999999,shipped:8,paid:-2,collected:1,pending:-10};
  assert.ok(Mining.miningProblems(g).length);
  const clean=roundTrip(g);
  assert.equal(freeMetal(clean,'ember'),1);
  assert.deepEqual(Mining.miningProblems(clean),[]);
});
test('MW8 an open freight order earmarks metal, survives reload and cancellation frees it',()=>{
  let g=millToStation();
  assert.equal(millView(g,'ember').destinations[0].units,10);
  const posted=postMetal(g);
  assert.ok(posted.ok,posted.message);
  assert.equal(postMetal(g).ok,false);
  g=roundTrip(g);
  assert.equal(freeMetal(g,'ember'),0);
  g.ship.location='ember-wells';
  assert.equal(g.miningAction('metal-pickup','ember').ok,false);
  assert.ok(g.frontierFreightAction('cancel',{id:posted.id}).ok);
  assert.equal(freeMetal(g,'ember'),10);
});
test('MW9 reject swapping commodity or claiming a different port at company expense',()=>{
  const g=millToStation();
  for (const change of [{good:'medicine'},{mill:'__proto__'},{from:'slag-hook'},{units:11},{to:'tern-kilns'}])
    assert.equal(postMetal(g,change).ok,false);
  assert.equal(freeMetal(g,'ember'),10);
});
test('MW10 outside carrier charges for transport only and collects the private lot exactly once',()=>{
  let g=millToStation();
  assert.ok(g.frontierFreightAction('fund',{amount:15000}).ok);
  assert.ok(postMetal(g).ok);
  play(g,1);
  const t=g.getFrontierFreightView().active[0], bid=t.bids.at(-1);
  assert.ok(bid);
  assert.equal(bid.quote,bid.fee);
  assert.ok(g.frontierFreightAction('award',{id:t.id,carrier:bid.id}).ok);
  g=roundTrip(g);
  play(g,1);
  assert.equal(g.mining.claims.ember.works.shipped,10);
  assert.equal(g.frontierFreight.active[0].spent,0);
  g=roundTrip(g);
  for(let i=0;i<40 && g.frontierFreight.active.length;i++) play(g,1);
  const row=g.frontierFreight.history[0];
  assert.ok(row.delivered>0 && row.delivered<=10);
  assert.ok(row.spent<=bid.fee);
  assert.equal(g.mining.claims.ember.works.shipped,10);
});
test('MW11 company ship can accept and deliver private freight without drawing market metal',()=>{
  let g=millToStation();
  const ship=g.fleet[0];
  ship.ship.location='ember-wells';
  ship.ship.fuel=g.fleetView(ship).getFuelCapacity();
  const t=postMetal(g);
  assert.ok(t.ok,t.message);
  const r=g.frontierFreightAction('own',{id:t.id,carrier:ship.id});
  assert.ok(r.ok,r.message);
  play(g,1);
  assert.equal(g.mining.claims.ember.works.shipped,10);
  g=roundTrip(g);
  for(let i=0;i<50 && g.frontierFreight.active.length;i++) play(g,1);
  assert.equal(g.frontierFreight.history[0].delivered,10);
});
test('MW12 owner actions cannot release an unfinished paid shift',()=>{
  const g=orderGame('fixed',2);
  play(g,1);
  const a=g.mining.claims.ember.assignment;
  assert.ok(a.ready);
  for (const action of ['release','store-miner','resume-work','move-claim'])
    assert.equal(g.miningAction(action,'ember','cinders').ok,false);
  assert.equal(g.mining.claims.ember.assignment,a);
});
test('MW13 named follow-up survives reload and carries price, risk, cover and captain to next claim',()=>{
  let g=orderGame('switch',2);
  g.miningAction('margin','ember',250);
  g.miningAction('exposure','ember',60);
  g.miningAction('fleet-cover','ember');
  assert.ok(g.miningAction('queue-claim','ember','cinders').ok);
  g.mining.claims.ember.sold=1200;
  g=roundTrip(g);
  play(g,1);
  assert.equal(g.mining.claims.ember.assignment,null);
  const c=g.mining.claims.cinders;
  assert.ok(c.assignment.hired);
  assert.equal(c.orders.margin,250);
  assert.equal(c.orders.exposure,60);
  assert.equal(c.assignment.shipId,g.fleet[0].id);
  assert.equal(c.orders.policy,'switch');
  assert.equal(c.sold,0);
});
test('MW14 competing claim assignments never evict a working miner',()=>{
  const g=orderGame('switch',2);
  assert.ok(g.miningAction('queue-claim','ember','cinders').ok);
  assert.ok(g.miningAction('assign','cinders',g.fleet[1].id).ok);
  g.mining.claims.ember.sold=1200;
  play(g,1);
  assert.match(g.mining.claims.ember.orders.waiting,/already/);
  assert.equal(g.mining.claims.cinders.assignment.shipId,g.fleet[1].id);
  assert.ok(g.miningAction('queue-claim','ember','clear').ok);
  play(g,1);
  assert.equal(g.mining.claims.ember.assignment,null);
});
test('MW15 a dedicated escort changes claims without being double booked',()=>{
  const g=orderGame('fixed',2);
  assert.ok(g.miningAction('assign-escort','ember',g.fleet[1].id).ok);
  assert.ok(g.miningAction('move-claim','ember','cinders').ok);
  const after=roundTrip(g);
  assert.equal(after.mining.claims.cinders.assignment.escortId,g.fleet[1].id);
  assert.equal(after.mining.claims.ember.assignment,null);
});
test('MW16 resume ordinary work respects captain authority',()=>{
  const g=orderGame();
  g.setFleetOrder(g.fleet[0].id,'authority','approval');
  assert.ok(g.miningAction('resume-work','ember').ok);
  assert.equal(g.fleet[0].orders.hold,false);
  assert.equal(g.fleet[0].orders.authority,'approval');
  assert.equal(g.getMiningAssignment(g.fleet[0].id),null);
});
test('MW17 lay-up refusal restores the mining order, success retains payroll',()=>{
  const g=orderGame();
  const e=g.fleet[0], before=e.crew.length;
  e.ship.location=Object.keys(systemById).find(id=>!g.hasShipyard(id));
  assert.equal(g.miningAction('store-miner','ember').ok,false);
  assert.ok(g.mining.claims.ember.assignment);
  e.ship.location='arclight-yard';
  const r=g.miningAction('store-miner','ember');
  assert.ok(r.ok,r.message);
  assert.equal(e.crew.length,before);
  assert.ok(e.ship.laidUp);
  assert.equal(g.miningAction('assign','ember',e.id).ok,false);
});
test('MW18 loaded ore exposes current funded bids with no new shift or broker work',()=>{
  const g=orderGame();
  const a=g.mining.claims.ember.assignment;
  a.cargo=30;
  const q=headquartersView(g).mines[0].options;
  assert.ok(q.loaded.length && !q.clear);
  assert.ok(q.loaded.every(x=>x.units<=30 && x.units>0));
  assert.equal(g.miningAction('resume-work','ember').ok,false);
});

test('MW19 two sites can protect different inventory and retain it across reload',()=>{
  const {game:g,from,to}=freightTestColonies();
  assert.ok(g.outpostAction('stock-policy',from+':strategic').ok);
  assert.equal(g.outposts.selected,to);
  const r=roundTrip(g);
  assert.equal(r.outposts.projects[from].stockPolicy,'strategic');
  assert.equal(exportFloor(r.outposts.projects[to],'food'),0);
  assert.equal(exportFloor(r.outposts.projects[from],'food'),20);
});
test('MW20 reject foreign sites and invalid policy names and repair malformed saves',()=>{
  const g=stationForColony(),p=g.outposts.project;
  for(const value of ['constructor:strategic',p.port+':__proto__','nope'])
    assert.equal(g.outpostAction('stock-policy',value).ok,false);
  p.stockPolicy='none';
  assert.equal(roundTrip(g).outposts.project.stockPolicy,'market');
});
test('MW21 machine-shop reserves change actual freight available and pause releases the inputs',()=>{
  const {game:g,from,to}=freightTestColonies(),p=g.outposts.projects[from];
  p.station.running=true;
  g.outpostAction('stock-policy',from+':strategic');
  const order=()=>g.frontierFreightAction('post',{from,to,good:'metals',units:6});
  assert.equal(exportFloor(p,'metals'),24);
  assert.equal(order().ok,false);
  p.station.running=false;
  assert.ok(order().ok);
});
test('MW22 foundry ring-fences eight ore per planned batch from manual collection',()=>{
  const {game:g,to}=freightTestColonies(),p=g.outposts.projects[to];
  p.industry={casting:{running:true,started:g.day,next:g.day+7,made:0}};
  p.colony.ore=p.colony.produced=42;
  g.ship.location=to;
  assert.ok(g.outpostAction('stock-policy',to+':strategic').ok);
  assert.equal(outputReserve(p,'ore'),32);
  assert.ok(g.outpostAction('colony-collect').ok);
  assert.equal(p.colony.ore,32);
  assert.equal(g.outpostAction('colony-collect').ok,false);
  p.industry.casting.running=false;
  assert.ok(g.outpostAction('colony-collect').ok);
});
test('MW23 clinic use and repair needs reduce cooperative exports',()=>{
  const {game:g,to}=freightTestColonies(),p=g.outposts.projects[to];
  p.station.integrity=75;
  p.station.parts=p.station.made=21;
  p.industry={clinicLab:{running:true}};
  p.commerce=Commerce.loadCommerce(p,{enabled:true});
  assert.equal(Commerce.quoteShipment(p,30)[0].units,11);
  p.stockPolicy='strategic';
  assert.equal(Commerce.quoteShipment(p,30)[0].units,4);
});
test('MW24 hungry station diverts agreement food to orbital stores before a paid return',()=>{
  const {game:g,to}=freightTestColonies(),p=g.outposts.projects[to];
  p.stockPolicy='workshop';
  p.commerce=Commerce.loadCommerce(p,{enabled:true,stock:{food:20}});
  p.stores.food=4;
  assert.equal(Commerce.quoteShipment(p,30).find(x=>x.good==='food').units,8);
  Commerce.feedStationReserve(p,{food:40,water:42});
  assert.equal(p.stores.food,16);
  assert.equal(p.commerce.stock.food,8);
});
test('MW25 open relief and repair incidents protect their combined materials',()=>{
  const {game:g,to}=freightTestColonies(),p=g.outposts.projects[to];
  p.stockPolicy='strategic';
  p.incidents={aid:{kind:'evacuation'},local:{kind:'pump'}};
  assert.equal(exportFloor(p,'food'),30);
  assert.equal(exportFloor(p,'parts'),10);
  assert.equal(exportFloor(p,'medicine'),9);
  assert.equal(exportFloor(p,'fuel'),18);
});
test('MW26 supplier manifests reduce shortages, desk inspection is read-only',()=>{
  const g=millToStation(),p=g.outposts.project;
  p.station.running=true;
  p.stockPolicy='workshop';
  const before=g.toSave();
  const h=headquartersView(g);
  assert.deepEqual({...g.toSave(),savedAt:before.savedAt},before);
  assert.equal(h.resources.sites[0].gaps.find(x=>x.good==='metals').gap,16);
  assert.ok(h.decisions.some(x=>x.anchor==='hq-works-ember'));
  p.networkInbound={metals:8};
  assert.equal(resourceDesk(g).sites[0].gaps.find(x=>x.good==='metals').gap,8);
});
test('MW27 full output racks stop production and machine estimates account for the bottleneck',()=>{
  const g=stationForColony(),p=g.outposts.project;
  p.station.running=true;
  p.station.parts=p.station.made=80;
  const m=resourceDesk(g).sites[0].machines[0];
  assert.equal(m.available,0);
  assert.match(m.blocker,/full/);
});
test('MW28 posted private freight can lapse without consuming the stored metal',()=>{
  const g=millToStation();
  assert.ok(postMetal(g).ok);
  play(g,48);
  assert.equal(g.frontierFreight.active.length,0);
  assert.equal(freeMetal(g,'ember'),10);
});
test('MW29 HQ and chart contain independent mill controls and working per-site links',()=>{
  const g=millToStation();
  const html=resourcePanel(g,resourceDesk(g),String);
  assert.match(html,/mill-freight/);
  assert.match(html,/hq-works-ember/);
  assert.match(html,/stock-policy\|veil-sluice:workshop/);
  assert.match(Object.create(UIController.prototype).miningPanel(g,'cinder-belt'),/Contract mill/);
});
test('MW30 loaded claims, exhausted claims and unregistered sites cannot hijack another ship',()=>{
  const g=orderGame('fixed',2);
  g.mining.claims.cinders.sold=1500;
  for(const key of ['cinders','carrow','__proto__','ember'])
    assert.equal(g.miningAction('move-claim','ember',key).ok,false);
  assert.equal(g.miningAction('assign','cinders',g.fleet[1].id).ok,false);
  assert.ok(g.mining.claims.ember.assignment);
});

import { advanceOutposts } from '../src/engine/FrontierOutpost.js';
test('MW31 current arrears get paid at the protected cash boundary exactly once',()=>{
  const g=stationForColony(),p=g.outposts.project;
  p.arrears=2000;
  p.online=false;
  g.setCashReserveDays(7);
  g.day++;
  const before=g.company.cash=g.getCashProjection(7).total;
  advanceOutposts(g);
  assert.equal(p.arrears,0);
  assert.equal(g.company.cash,before-2000);
});
test('MW32 capital stays protected when cash falls one Tally short of the planned reserve',()=>{
  const g=stationForColony(),p=g.outposts.project;
  p.arrears=2000;
  g.setCashReserveDays(7);
  g.day++;
  const before=g.company.cash=g.getCashProjection(7).total-1;
  advanceOutposts(g);
  assert.equal(p.arrears,2000);
  assert.equal(g.company.cash,before);
});
test('MW33 late posting never lets a ship buy private cargo as if it were a public market',()=>{
  const g=millToStation();
  const saved=g.toSave();
  saved.mining.claims.ember.works.stock=0;
  const before=g.mining.claims.ember.works.stock;
  assert.ok(postMetal(g).ok);
  saved.frontierFreight=g.toSave().frontierFreight;
  const clean=GameSession.fromSave(saved);
  assert.equal(clean.frontierFreight.active.length,0);
  assert.equal(clean.mining.claims.ember.works.missing,before);
  assert.deepEqual(Mining.miningProblems(clean),[]);
});
test('MW34 HQ prices the metal conversion against the sale and local replacement, and counts the mill bill once',()=>{
  const g=millGame();
  const before=millView(g,'ember');
  assert.ok(g.miningAction('mill','ember',2).ok);
  const after=millView(g,'ember');
  assert.equal(before.net-after.net,420);
  assert.equal(after.advantage,after.replacement-after.best.total-MILL.fee);
  assert.equal(g.getMiningView('cinder-belt').find(x=>x.id==='ember').millFees,420);
});
test('MW35 materials desk quotes both ship types and links outside bids to the exact order',()=>{
  const g=millToStation();
  assert.ok(postMetal(g,{returnEnabled:true}).ok);
  play(g,1);
  const desk=resourceDesk(g);
  const html=resourcePanel(g,desk,String);
  assert.match(html,/award\|1\|/);
  assert.match(html,/Company ships/);
  assert.match(html,/Seek paid return/);
  assert.match(html,/Escrow/);
  assert.match(html,/fund\|15000/);
  assert.equal(desk.orders[0].bids[0].trip.cost,desk.orders[0].bids[0].fee);
});
test('MW36 full mill stock survives a private shipment failure before pickup',()=>{
  const g=millToStation();
  assert.ok(g.frontierFreightAction('fund',{amount:15000}).ok);
  assert.ok(postMetal(g).ok);
  play(g,1);
  const t=resourceDesk(g).orders[0];
  assert.ok(g.frontierFreightAction('award',{id:t.id,carrier:t.bids[0].id}).ok);
  assert.ok(g.frontierFreightAction('cancel',{id:t.id}).ok);
  assert.equal(freeMetal(g,'ember'),10);
  assert.equal(g.frontierFreight.cash,15000);
  assert.equal(resourceDesk(g).receipts[0].delivered,0);
});

test('MW37 a named next-cut order takes metal before a miner sells and charges only once',()=>{
  let g=orderGame('fixed');
  const cash=g.company.cash;
  assert.ok(g.miningAction('next-mill','ember',1).ok);
  assert.equal(g.company.cash,cash);
  assert.equal(headquartersView(g).mines[0].rows[0].mill,210);
  play(g,1);
  g=roundTrip(g);
  play(g,8);
  const c=g.mining.claims.ember;
  assert.equal(c.works.lots,1);
  assert.equal(c.works.stock,10);
  assert.equal(c.nextMill,undefined);
  assert.deepEqual(Mining.miningProblems(g),[]);
});
test('MW38 next-cut instructions may be canceled without wasting supplies',()=>{
  const g=orderGame('fixed');
  assert.ok(g.miningAction('next-mill','ember',2).ok);
  assert.equal(g.miningAction('next-mill','ember',3).ok,false);
  assert.ok(g.miningAction('next-mill','ember','clear').ok);
  play(g,5);
  assert.equal(g.mining.claims.ember.works,undefined);
});
test('MW39 a cash shortfall cancels pending conversion without destroying the ore',()=>{
  const g=orderGame('fixed');
  g.miningAction('next-mill','ember',1);
  play(g,1);
  g.setCashReserveDays(14);
  g.company.cash=g.getCashProjection(14).total-1;
  play(g,2);
  const c=g.mining.claims.ember;
  assert.equal(c.nextMill,undefined);
  assert.equal(c.works,undefined);
  assert.ok(c.stock>0);
});
test('MW40 a shift already in progress is excluded from forecast supplies',()=>{
  const g=orderGame('fixed');
  const e=headquartersView(g).mines[0].rows[0];
  play(g,1);
  const next=headquartersView(g).mines[0].rows[0];
  assert.equal(e.supplies-next.supplies,525);
});
import { landingFood } from '../src/engine/ResourceDesk.js';
test('MW41 late food cannot erase a shortage before a metal shipment arrives',()=>{
  const g=stationForColony(),p=g.outposts.project;
  p.stores.food=4;
  const late=landingFood(g,p,5,[{day:g.day+4,units:10}]);
  assert.equal(late.firstGap,g.day+3);
  assert.equal(landingFood(g,p,5,[{day:g.day+2,units:10}]).firstGap,null);
  assert.equal(landingFood(g,p,2,[]).stock,0);
});
test('MW42 material awards distinguish arrival from the full return voyage',()=>{
  const g=millToStation();
  assert.ok(postMetal(g).ok);
  play(g,1);
  g.outposts.project.stores.food=1;
  const desk=resourceDesk(g);
  const order=desk.orders[0], bid=order.bids[0];
  assert.equal(bid.landing.day,g.day+bid.days+1);
  for(const ship of order.own.filter(x=>!x.blocker)) assert.equal(ship.landing.day,g.day+ship.arrivalDays);
  assert.match(resourcePanel(g,desk,String),/Food gap day/);
});
test('XW1 dedicated cutters earn their way to command and keep a service record on reload', () => {
  let g = newMiningPatrolGame({seed:1111, miners:1, patrol:false});
  const e = g.fleet[0], captain = e.ship.captain;
  assert.equal(CrewCareer.commandReadiness(captain).ready, false);
  assert.ok(g.miningAction('assign','ember',e.id).ok);
  assert.ok(g.miningAction('policy','ember','fixed').ok);
  play(g, 90);
  assert.ok(g.mining.claims.ember.sold > 0);
  assert.equal(e.ship.totalMissionsCompleted, 0);
  assert.ok(e.crew.every(p => p.level > 1 || p.experience > 0));
  assert.ok(CrewCareer.commandReadiness(captain).ready && captain.career.qualifiedOn);
  const { duties, captains, commandJobs } = captain.career;
  assert.ok(duties.cut.completed && duties.ore.completed);
  assert.equal(commandJobs, duties.cut.completed + duties.ore.completed);
  assert.equal(captains[0].jobs, commandJobs);
  g = roundTrip(g);
  assert.deepEqual(g.fleet[0].ship.captain.career.duties, duties);
  assert.deepEqual(g.fleet[0].ship.captain.career.captains, captains);
});

test('XW2 stopping a shift pays no XP and reloading a finished shift does not pay twice', () => {
  let g = newMiningPatrolGame({seed:1111, miners:1, patrol:false});
  g.ship.location = g.fleet[0].ship.location;
  g.ship.modules = ['mining-rig'];
  const before = g.ship.captain.experience;
  assert.ok(g.miningAction('cut','ember').ok);
  assert.ok(g.miningAction('stop','ember').ok);
  assert.equal(g.ship.captain.experience, before);
  assert.ok(g.miningAction('cut','ember').ok);
  play(g, g.mining.hand.ready - g.day);
  assert.equal(g.ship.captain.career.duties.cut.completed, 1);
  g = roundTrip(g);
  play(g, 2);
  assert.equal(g.ship.captain.career.duties.cut.completed, 1);
});

test('XW3 held fleet officers cannot train a ship by waiting even with a seasoned mentor', () => {
  const g = newMiningPatrolGame({seed:1111, miners:1, patrol:false});
  const e = g.fleet[0], teacher = e.crew[1];
  assert.ok(g.setFleetOrder(e.id,'hold',true).ok);
  teacher.attributes.engineering = 85;
  assert.ok(g.setFleetPost(e.id,1,'engineer').ok);
  teacher.postDays = {engineer:30};
  teacher.dutyCredits.engineer = 10;
  const snapshot = () => e.crew.map(p=>[p.level,p.experience,p.career.watches,p.career.commandJobs,p.practice?.engineering ?? 0]);
  const start = snapshot();
  play(g, 30);
  assert.deepEqual(snapshot(),start);
});

test('XW4 an interception teaches the tactical lead and keeps command credit with the captain', () => {
  const g = newMiningPatrolGame({seed:1111, miners:1, patrol:false});
  const e = g.fleet[0], [captain, lead, injured] = e.crew;
  lead.attributes.tactical = 82;
  lead.hiddenPotential = 100;
  injured.injuredDays = 4;
  const watch = g.fleetView(e);
  CrewCareer.serviceExperience(g, watch, 'screen','FAILURE');
  assert.equal(captain.career.commandJobs, 1);
  assert.equal(captain.career.reliability,48);
  assert.equal(lead.career.commandJobs,0);
  assert.ok(lead.practice.tactical > 0);
  assert.equal(lead.career.duties.screen.failed,1);
  assert.equal(injured.career.duties.screen,undefined);
  assert.equal(injured.experience,0);
});

test('XW5 fatigue transitions preserve veteran skill without a cliff at 85', () => {
  const p = newTestGame().ship.captain;
  p.level = 10;
  p.speciesModifiers = {};
  p.attributes.navigation = 74;
  const skill = f => { p.fatigue = f; return p.effectiveSkill('navigation'); };
  assert.equal(skill(70),87);
  for (let i=70;i<100;i++) {
    const loss=skill(i)-skill(i+1);
    assert.ok(loss>=0 && loss<=2);
  }
  const veteran = skill(100);
  p.level=1;
  assert.ok(skill(100)<veteran);
  assert.ok(skill(100)<skill(70));
});

test('XW6 previewing a hire is side-effect free and agrees with the actual wage and job odds', () => {
  const g = newTestGame({seed:1111}), p = g.company.availableCrew[0];
  const snapshot = () => { const save = structuredClone(g.toSave()); delete save.savedAt; return save; };
  const start = snapshot(), pay = g.dailyWages, cash = g.company.cash;
  const q = hireImpact(g,p);
  assert.deepEqual(snapshot(),start);
  assert.ok(q.jobs.length && q.skills.length);
  assert.ok(g.hireCrew(0).ok);
  assert.equal(g.dailyWages-pay,q.pay);
  assert.equal(cash-g.company.cash,q.signing);
  assert.equal(q.month,q.pay*30+q.signing);
  assert.equal(q.free,g.ship.maxCrew-g.company.crew.length);
  for (const job of q.jobs) {
    const contract=g.contractBoard.contracts.find(c=>c.type===job.type && c.destination===job.destination);
    assert.equal(g.getSuccessChance(contract),job.end);
  }
});

test('XW7 invalid duty history is discarded and legacy watches are preserved', () => {
  const p = newTestGame().ship.captain;
  const legacy = CrewCareer.loadCareer({watches:9}, p, 10);
  assert.equal(legacy.watches,9);
  assert.deepEqual(legacy.duties,{});
  const data = CrewCareer.loadCareer({duties:{bogus:{completed:7,partial:0,failed:0}, cut:{completed:-1,partial:0,failed:0}},
    captains:[null,{name:'A',jobs:-1}]},p,10);
  assert.deepEqual(data.captains,[]);
  assert.deepEqual(data.duties,{});
});

test('XW8 shipboard specialists rotate through a limited complement, including at the level cap', () => {
  const g = newMiningPatrolGame({seed:1111, miners:1, patrol:false});
  const e = g.fleet[0], view = g.fleetView(e);
  e.ship.optimalCrew = 3;
  e.ship.captain.level = MAX_LEVEL;
  CrewCareer.serviceExperience(g,view,'ore');
  assert.equal(e.crew.filter(p=>p.career.duties.ore).length,3);
  CrewCareer.serviceExperience(g,view,'ore');
  assert.equal(e.crew.filter(p=>p.career.duties.ore).length,4);
  assert.equal(e.ship.captain.career.duties.ore.completed,2);
  assert.equal(e.ship.captain.experience,0);
});

import { cacheItem, recoverEquipment } from '../src/engine/FieldEquipment.js';
import { protectedDays } from '../src/data/fieldEquipment.js';
import { buyerView as fieldBuyer } from '../src/engine/SalvageCompany.js';
import { specialistScale } from '../src/engine/ShipBuilder.js';

function equipmentWreck() {
  const g = newTestGame({seed:18});
  noteDisabledHull(g, { enemy:'raiders', enemyHull:9, enemyDrive:20 });
  return g;
}

test('EQ1 founder trains the chosen discipline, then can change after two weeks', () => {
  const g = newDerelictGame();
  assert.ok(g.fieldAction('focus','engineering').ok);
  const h = roundTrip(g), p = h.founder;
  assert.equal(p.disciplineFocus,'engineering');
  assert.equal(h.fieldAction('focus','command').ok,false);
  const base = p.attributes.engineering;
  h.grantXp(p, xpToNextLevel(1) + xpToNextLevel(2) + 80,'command');
  assert.ok(p.level >= 3 && p.attributes.engineering > base);
  const before = p.effectiveSkill('engineering');
  h.day += 14;
  assert.ok(h.fieldAction('focus','auto').ok);
  assert.ok(before > p.effectiveSkill('engineering'));
  assert.equal(p.wage,0);
});

test('EQ2 spend cash once, equip and swap between the founder and friend without changing trained skills', () => {
  const g = newDerelictGame(), cash = g.company.cash;
  const p = g.founder, base = p.attributes.engineering, skill = p.effectiveSkill('engineering');
  assert.ok(g.fieldAction('buy','meter').ok);
  assert.equal(g.company.cash,cash-1750);
  assert.ok(g.fieldAction('issue','meter').ok);
  assert.ok(p.effectiveSkill('engineering') > skill);
  assert.equal(p.attributes.engineering,base);
  assert.equal(g.fieldAction('issue','meter','flagship',1).ok,false);
  assert.ok(g.fieldAction('buy','slate').ok);
  assert.ok(g.fieldAction('issue','slate').ok);
  assert.equal(p.effectiveSkill('engineering'),skill);
  assert.ok(g.fieldAction('issue','meter','flagship',1).ok);
  const h = roundTrip(g);
  assert.equal(h.company.crew[1].equipment.kit,'meter');
  assert.deepEqual(h.fieldStores.locker,{});
  assert.ok(h.fieldAction('return','meter','flagship',1).ok);
  assert.equal(h.fieldAction('return','meter','flagship',1).ok,false);
  assert.equal(h.fieldStores.locker.meter,1);
});
test('EQ3 sealed locker rolls survive saving, sell one find against the yard budget', () => {
  const g = equipmentWreck(), h = roundTrip(g), w = h.salvageRegistry.sites[0];
  assert.equal(cacheItem(w,'lockers'),'iris');
  assert.ok(h.recoverWreck(w.id,'lockers').ok);
  assert.equal(h.recoverWreck(w.id,'lockers').ok,false);
  assert.equal(h.fieldStores.locker.iris,1);
  const cash = h.company.cash, budget = fieldBuyer(h,h.ship.location).cash;
  assert.ok(h.fieldAction('sell','iris').ok);
  assert.equal(h.company.cash,cash+13400);
  const k = roundTrip(h);
  assert.equal(fieldBuyer(k,k.ship.location).cash,budget-13400);
  assert.equal(k.fieldAction('sell','iris').ok,false);
  assert.equal(k.fieldAction('buy','iris').ok,false);
  assert.equal(k.fieldStores.history[0].id,'iris');
});
test('EQ4 failed salvage loses the find and damages the hull, with no second attempt', () => {
  const g = equipmentWreck(), id = g.salvageRegistry.sites[0].id, hull = g.ship.integrity;
  g.rng.int = () => 100;
  assert.equal(g.recoverWreck(id,'lockers').ok,false);
  assert.equal(g.ship.integrity,hull-2);
  assert.equal(g.recoverWreck(id,'machinery').ok,false);
  assert.deepEqual(g.fieldStores.locker,{});
});
test('EQ5 tug finds stay at the destination until collected and a suit changes recovery', () => {
  let g = equipmentWreck();
  const w = g.salvageRegistry.sites[0];
  for(let seed=1;seed<5000;seed++) {
    w.seed=seed;
    if(cacheItem(w,'machinery')==='rescue') break;
  }
  recoverEquipment(g,w,'machinery','hollow-drift');
  g = roundTrip(g);
  assert.equal(g.fieldAction('collect','all').ok,false);
  g.ship.location='hollow-drift';
  assert.ok(g.fieldAction('collect','all').ok);
  assert.equal(g.fieldAction('collect','all').ok,false);
  assert.ok(g.fieldAction('issue','rescue').ok);
  assert.equal(protectedDays(g.founder,10),5);
  assert.ok(g.fieldAction('buy','meter').ok);
  assert.ok(g.fieldAction('issue','meter').ok);
  assert.deepEqual(g.founder.equipment,{suit:'rescue',kit:'meter'});
});
test('EQ6 legacy saves and invalid equipment recover without invented inventory or overspending', () => {
  const raw = newDerelictGame().toSave();
  delete raw.fieldStores;
  assert.deepEqual(GameSession.fromSave(raw).fieldStores.locker,{});
  raw.fieldStores = {locker:{bogus:1,meter:-2,webbing:0.5},history:[null]};
  const g = GameSession.fromSave(raw);
  assert.deepEqual(g.fieldStores.locker,{});
  g.company.cash=50;
  assert.equal(g.fieldAction('buy','meter').ok,false);
  assert.equal(g.fieldAction('buy','constructor').ok,false);
  assert.equal(g.company.cash,50);
});
test('EQ7 market snapshots own their mutable price and stock records', () => {
  const g = newTestGame(), port = g.ship.location, before = {...g.market.stations[port].parts};
  const snapshot = g.toSave();
  snapshot.market.stations[port].parts.stock = -999;
  assert.deepEqual(g.market.stations[port].parts,before);
});
test('EQ8 fitted ships earn specialist rates for job equipment, not cargo tonnage', () => {
  const ship = name => ({design:SHIP_CLASSES[name].design,contractScale:designStats(SHIP_CLASSES[name].design).contractScale});
  assert.ok(specialistScale(ship('breakwater'),'Bounty Hunt') > specialistScale(ship('leviathan'),'Bounty Hunt'));
  assert.ok(specialistScale(ship('beacon'),'Survey') > specialistScale(ship('leviathan'),'Survey'));
  assert.equal(specialistScale(ship('leviathan'),'Freight'),null);
  assert.equal(specialistScale(newDerelictGame().ship,'Survey'),null);
});

import { creditWork, companyRecord } from '../src/engine/CompanyRecord.js';
import { bookWorkSettlement as noteCompletedWork } from '../src/engine/OperatingAccounts.js';

test('EQ9 the company record credits completed work and keeps overlapping careers on reload', () => {
  const g = newDerelictGame();
  const track = (s,id)=>companyRecord(s).find(r=>r.id===id);
  noteCompletedWork(g,'Survey',100,'PARTIAL');
  noteCompletedWork(g,'Survey',0,'FAILURE');
  assert.equal(track(g,'survey').count,0);
  for (let i=0;i<36;i++) noteCompletedWork(g,'Survey',500,'SUCCESS');
  assert.equal(track(g,'survey').level,1);
  creditWork(g,'mining',47);
  creditWork(g,'mining',97);
  assert.equal(track(g,'mining').count,3);
  g.day=90;
  creditWork(g,'survey');
  assert.equal(track(g,'survey').level,2);
  g.day=365;
  assert.equal(track(g,'survey').level,2);
  creditWork(g,'survey');
  const h=roundTrip(g);
  assert.deepEqual(track(h,'survey').dates,[1,90,365]);
  assert.equal(track(h,'mining').level,1);
  assert.equal(h.company.cash,15000);
});
test('EQ10 partial loads and protection receipts accumulate without paying for idle time', () => {
  const g = newDerelictGame();
  creditWork(g,'frontier',23);
  creditWork(g,'shadow',2999);
  const h=roundTrip(g);
  assert.equal(h.stats.distinctions.frontier.count,0);
  assert.equal(h.stats.distinctions.shadow.count,0);
  creditWork(h,'frontier',1);
  creditWork(h,'shadow',1);
  assert.equal(h.stats.distinctions.frontier.count,1);
  assert.equal(h.stats.distinctions.shadow.count,1);
});

test('EQ11 veteran learning rewards a new duty and challenge without penalizing the opening', () => {
  const g = newDerelictGame({pacing:'long'}), p = g.founder;
  const rate = (duty,challenge=0) => CrewCareer.watchLearning(g,p,duty,challenge);
  for(let i=0;i<8;i++) CrewCareer.logDuty(p,g.ship,'Freight','SUCCESS');
  assert.equal(rate('Freight'),1);
  p.level=6;
  assert.ok(rate('Freight')>0 && rate('Freight')<rate('Survey'));
  assert.ok(rate('Freight',9)>rate('Freight'));
  g.campaignPace='compact';
  assert.equal(rate('Freight'),1);
});

test('EQ12 portrait accessories and age leave the saved identity intact', () => {
  const g = newDerelictGame(), p = g.founder;
  const before = avatar(p,72,24);
  assert.ok(g.fieldAction('buy','sight').ok && g.fieldAction('issue','sight').ok);
  const kit = avatar(p,72,24);
  assert.notEqual(kit,before);
  assert.notEqual(kit,avatar(p,72,65));
  assert.equal(kit,avatar(roundTrip(g).founder,72,24));
  assert.ok(g.fieldAction('return','sight').ok);
  assert.equal(avatar(p,72,24),before);
});

test('EQ13 a remote ship cannot take the locker stock and meeting at berth survives a reload', () => {
  const g = newMiningPatrolGame({miners:3,seed:1111});
  g.fieldStores.locker.meter = 1;
  assert.equal(g.fieldAction('issue','meter',g.fleet[0].id,0).ok,false);
  const local = g.fleet[3].id;
  assert.ok(g.fieldAction('issue','meter',local,0).ok);
  const h = roundTrip(g);
  assert.equal(h.getFleetShip(local).crew[0].equipment.kit,'meter');
  assert.ok(h.fieldAction('return','meter',local,0).ok);
  assert.equal(h.fieldStores.locker.meter,1);
});
test('EQ14 an empty yard account cannot buy a rare field kit', () => {
  const g = equipmentWreck();
  assert.ok(g.recoverWreck(g.salvageRegistry.sites[0].id,'lockers').ok);
  const account = fieldBuyer(g,g.ship.location);
  g.salvageCompany.buyers[g.ship.location] = { ...account, cash:1 };
  const cash = g.company.cash;
  assert.equal(g.fieldAction('sell','iris').ok,false);
  assert.equal(g.fieldStores.locker.iris,1);
  assert.equal(g.company.cash,cash);
});

import { onArrival as patrolArrival, lawDay as coolHeat } from '../src/engine/Work.js';

test('EQ15 the forecast includes patrol boarding before new heat and the separate smuggling failure fine', () => {
  const g = newTestGame({seed:18});
  g.heat = 85;
  const c = { ...g.contractBoard.contracts[0], type:'Smuggling', risk:90, destination:'new-canaan', payout:12345 };
  const q=g.getContractEconomics(c);
  assert.ok(q.outcomes.patrolFine>0);
  assert.equal(q.outcomes.caughtFine,Math.round(g.getContractPayout(c)*0.3));
  assert.equal(q.outcomes.expectedFines,q.outcomes.patrolFine+Math.round(q.outcomes.failureChance*q.outcomes.caughtFine/100));
  for(let i=0;i<q.days;i++) coolHeat(g);
  const before=g.company.cash;
  patrolArrival(g,c.destination);
  assert.equal(before-g.company.cash,q.outcomes.patrolFine);
  g.heat=0;
  assert.equal(g.getContractEconomics(c).outcomes.patrolFine,0);
});

test('SCX1 builders reserve a paid rack, keep the order on disk and wait for the right port', () => {
  let { game } = newCarrierGame();
  const cash = game.company.cash;
  assert.ok(game.fleetCommandAction('buy-craft', 'flint').ok);
  assert.equal(game.company.cash, cash - 39000);
  assert.equal(game.ship.hangar.craft.length, 0);
  assert.equal(game.getFlightDeckView().orders[0].due, game.day + 5);
  game = roundTrip(game);
  play(game, 4);
  assert.equal(game.ship.hangar.craft.length, 0);
  const home = game.ship.location;
  game.ship.location = 'new-canaan';
  play(game, 1);
  assert.equal(game.ship.hangar.craft.length, 0);
  game.ship.location = home;
  play(game, 1);
  assert.equal(game.getFlightDeckView().orders.length, 0);
  assert.equal(roundTrip(game).ship.hangar.craft.length, 1);
});

function volunteerWatch(game, id = 'flagship') {
  for (const order of ['service', 'deck', 'load', 'auto']) {
    const r = game.watchAction(id, order);
    assert.ok(r.ok, r.message);
  }
}

test('SCX2 paid support watches draw local stock, feed every day and repair docked craft with parts', () => {
  const { game, ship, posts } = newCarrierGame();
  const action = staffCarrier(game, posts);
  assert.ok(action('buy-craft', 'gull').ok);
  const stock = game.market.stations[ship.location].food.stock;
  volunteerWatch(game);
  assert.equal(stock - game.market.stations[ship.location].food.stock, 98);
  assert.equal(game.watchView('flagship').dayPay, 2232);
  play(game, 6);
  assert.equal(ship.hangar.craft.length, 0);
  assert.equal(ship.hands.water, 56);
  play(game, 1);
  const bay = ship.hangar.craft[0];
  bay.stored.compartments.hull = 51;
  play(game, 1);
  assert.equal(bay.stored.compartments.hull, 63);
  assert.equal(ship.hands.parts, 5);
  assert.deepEqual(roundTrip(game).ship.hands, ship.hands);
});

test('SCX3 a captain can recommend a hand to a named paid berth once, including on a remote ship', () => {
  for (const auxiliary of [false, true]) {
    let { game, entry } = newCarrierGame({ auxiliary });
    const id = auxiliary ? entry.id : 'flagship';
    volunteerWatch(game, id);
    play(game, 21);
    const before = game.watchView(id);
    assert.ok(before.person);
    game = roundTrip(game);
    assert.equal(game.watchView(id).person.name, before.person.name);
    const result = game.watchAction(id, 'promote');
    assert.ok(result.ok, result.message);
    const roster = auxiliary ? game.getFleetShip(id).crew : game.company.crew;
    assert.equal(roster.at(-1).name, before.person.name);
    assert.equal(game.watchView(id).total, before.total);
    assert.equal(game.watchAction(id, 'promote').ok, false);
    assert.equal(roundTrip(game).watchView(id).h.service, 215);
  }
});

test('SCX4 short rations cause resignations, bad saves cannot inject hands or craft', () => {
  const { game } = newCarrierGame();
  assert.ok(game.watchAction('flagship', 'service').ok);
  play(game, 7);
  assert.ok(game.ship.hands.quit > 0);
  assert.equal(game.watchView('flagship').short, 100);
  game.ship.hands.service = 9001;
  game.ship.hands.food = -10;
  game.ship.hangar.orders = [{ kind: 'gull', yard: 'arclight-yard', due: game.day + 88 }, { kind: 'bogus' }];
  const next = roundTrip(game);
  assert.equal(next.watchView('flagship').h.service, 0);
  assert.equal(next.watchView('flagship').h.food, 0);
  assert.equal(next.getFlightDeckView().orders.length, 0);
});

test('SCX5 immigration reserves housing, requires a working colony and respects a closed border', () => {
  let g = stationForColony();
  buildSurface(g);
  play(g, COLONY_RULES.landing.days);
  assert.ok(g.outpostAction('colony-arrivals', 'open').ok);
  const start = g.outposts.project.colony.population;
  g = roundTrip(g);
  const p = g.outposts.project;
  const feed = () => {
    Object.assign(p.stores, g.getOutpostView().active.target);
    Object.assign(p.colony.stock, COLONY_RULES.surface);
    play(g, 1);
  };
  for (let i = 0; i < 7; i++) feed();
  assert.ok(p.colony.population > start);
  assert.equal(p.colony.immigrants, p.colony.population - start);
  assert.ok(p.colony.population <= g.getOutpostView().active.colony.capacity);
  assert.ok(g.outpostAction('colony-arrivals', 'closed').ok);
  const residents = p.colony.population;
  for (let i = 0; i < 7; i++) feed();
  assert.equal(p.colony.population, residents);
  assert.equal(g.outpostAction('colony-land').ok, false);
  assert.equal(g.outpostAction('colony-tax', 'bogus').ok, false);
});

test('SCX6 withholding reduces a real station bill, oppressive rules lose workers and residents', () => {
  const g = stationForColony();
  buildSurface(g);
  play(g, COLONY_RULES.landing.days);
  const p = g.outposts.project;
  const start = p.colony.population, cash = g.company.cash;
  assert.ok(g.outpostAction('colony-tax', 'high').ok);
  assert.ok(g.outpostAction('colony-charter', 'overtime').ok);
  const v = g.getOutpostView().active;
  assert.equal(v.station.payroll.withheld, Math.floor(12 * start * 0.3));
  assert.equal(v.upkeep, 1100 - 96 - v.station.payroll.withheld);
  assert.equal(g.company.cash, cash);
  for (let i = 0; i < 35; i++) {
    Object.assign(p.stores, g.getOutpostView().active.target);
    Object.assign(p.colony.stock, COLONY_RULES.surface);
    play(g, 1);
  }
  assert.ok(p.colony.population < start);
  assert.ok(p.station.staff < 36);
  assert.match(g.getOutpostView().active.station.factoryBlocker, /36/);
  assert.equal(g.outpostAction('station-staff').ok, false);
  assert.ok(g.outpostAction('colony-tax', 'exempt').ok);
  assert.ok(g.outpostAction('colony-charter', 'rest').ok);
  for (let i = 0; i < 12; i++) {
    Object.assign(p.stores, g.getOutpostView().active.target);
    play(g, 1);
  }
  assert.ok(g.outpostAction('station-staff').ok);
  assert.equal(roundTrip(g).outposts.project.station.staff, 48);
});

test('SCX7 Kiln station contracts lose people on unpaid bills and need a funded replacement watch', () => {
  const { game: g } = newCarrierGame();
  const site = g.development;
  const port = COMPANY_SITE.port;
  Object.assign(site, { filed: 1, stage: 3, due: g.day + 1, staff: 120 });
  g.company.cash = 1;
  play(g, 1);
  assert.equal(site.staff, 105);
  assert.ok(site.arrears > 0);
  assert.equal(g.developmentAction('hire-watch').ok, false);
  site.staff = 90;
  g.company.cash = 50000;
  assert.ok(g.developmentAction('pay-upkeep').ok);
  assert.equal(g.ownShipyardOnline(port), false);
  const before = g.company.cash;
  assert.ok(g.developmentAction('hire-watch').ok);
  assert.equal(before - g.company.cash, 30 * COMPANY_SITE.signing);
  assert.equal(roundTrip(g).ownShipyardOnline(port), true);
});

test('SCX8 new craft do not consume parts until damaged and automatic supply respects its ceiling', () => {
  const { game, ship, posts } = newCarrierGame();
  const action = staffCarrier(game, posts);
  assert.ok(action('buy-craft', 'flint').ok);
  volunteerWatch(game);
  play(game, 7);
  assert.equal(ship.hands.parts, 6);
  assert.equal(ship.hangar.craft[0].stored.compartments.hull, 82);
  ship.hands.food = ship.hands.water = 0;
  const other = roundTrip(game);
  other.ship.hands.auto = false;
  play(game, 1);
  play(other, 1);
  assert.ok(ship.hands.food > 0 && ship.hands.water > 0);
  assert.ok(other.company.cash - game.company.cash > 0 && other.company.cash - game.company.cash <= 3000);
});

function testOffice(){
 const g=stationForColony();
 g.company.cash=2000000;
 const p=g.outposts.project;
 p.station.nextWarning=g.day+250;
 return g;
}
function workDays(g,n){
 for(let day=0;day<n;day++){
   const p=g.outposts.project;
   Object.assign(p.stores,g.getOutpostView().active.target);
   if(p.colony.opened) Object.assign(p.colony.stock,COLONY_RULES.surface);
   play(g,1);
 }
}
function officeDo(g,input){
 const r=g.designOfficeAction(g.outposts.project.port,input);
 assert.ok(r.ok,r.message);
}
function finishResearch(g,key) {
 officeDo(g,{kind:'study',key});
 workDays(g,g.designOfficeView().site.work.days);
 assert.ok(g.designOffice.tech.includes(key));
}
function openTestYard(g) {
 officeDo(g,{kind:'construct',type:'orbital'});
 workDays(g,36);
 finishResearch(g,'loft');
}
const testClass = {kind:'hull',name:'Icebird',frame:'heavy',allocation:{cargo:2,tanks:1,grid:2,mounts:1}};
const testPlant = {kind:'turbine',name:'Kestrel',rating:2};
const testOrder = {kind:'ship',hull:'Icebird',reactor:'Kestrel',name:'Low Tide'};

test('DOX1 station yard draws local materials once, stalls and survives a reload',()=>{
  let g=testOffice();
  const port=g.outposts.project.port;
  const order={kind:'construct',type:'orbital'};
  const p=g.outposts.project;
  assert.equal(g.designOfficeAction(port,{kind:'construct',type:'surface'}).ok,false);
  const funds=g.company.cash, metals=p.stores.metals;
  p.stores.parts=0;
  assert.equal(g.designOfficeAction(port,order).ok,false);
  assert.equal(g.company.cash,funds);
  p.stores.parts=14;
  officeDo(g,order);
  assert.equal(g.company.cash,funds-88000);
  assert.equal(p.stores.metals,metals-24);
  assert.equal(p.stores.parts,4);
  assert.equal(g.designOfficeAction(port,order).ok,false);
  p.station.integrity=40;
  play(g,2);
  assert.equal(g.designOfficeView().site.work.elapsed,0);
  p.station.integrity=100;
  workDays(g,35);
  g=roundTrip(g);
  assert.equal(g.designOfficeView().site.work.elapsed,35);
  workDays(g,1);
  assert.equal(g.designOfficeView().site.built,true);
  assert.equal(g.designOfficeAction(port,{kind:'study',key:'capital'}).ok,false);
});

test('DOX2 a licensed hull with a company reactor reaches the staging port exactly once',()=>{
  let g=testOffice();
  openTestYard(g);
  assert.equal(g.designOfficeAction(g.outposts.project.port,{kind:'save',plan:testPlant}).ok,false);
  finishResearch(g,'power');
  for (const plan of [testClass,testPlant]) officeDo(g,{kind:'save',plan});
  const q=g.designOfficeView(null,testOrder).ship, cost=q.total, before=g.company.cash;
  assert.equal(q.blocker,null);
  assert.equal(q.stats.cargoTotal,260);
  assert.equal(q.stats.power.capacity,38);
  assert.equal(designPrice(q.spec.design),q.stats.price);
  assert.equal(g.orderShip(q.spec.design,'No shortcut').ok,false);
  officeDo(g,testOrder);
  assert.equal(g.company.cash,before-cost);
  const n=g.fleet.length;
  workDays(g,10);
  g=roundTrip(g);
  assert.equal(g.designOfficeView().site.work.elapsed,10);
  assert.equal(g.designOfficeAction(g.outposts.project.port,{kind:'launch'}).ok,false);
  workDays(g,q.spec.days-10);
  assert.ok(g.designOfficeView().ready);
  const cash=g.company.cash;
  officeDo(g,{kind:'launch'});
  assert.equal(g.company.cash,cash);
  assert.equal(g.designOfficeAction(g.outposts.project.port,{kind:'launch'}).ok,false);
  assert.equal(g.fleet.length,n+1);
  const again=roundTrip(g);
  const e=again.fleet.at(-1);
  assert.equal(e.ship.hullClass,'Icebird class');
  assert.equal(e.ship.design.pattern.reactor.name,'Kestrel');
  assert.equal(again.fleetView(e).getShipPower().capacity,38);
  assert.equal(e.ship.location,'slag-hook');
  assert.equal(e.ship.shipValue,cost);
  assert.equal(e.crew.length,0);
  assert.deepEqual(fleetInvariants(again),[]);
});

test('DOX3 surface yard needs twenty residents and stops when the colony loses health',()=>{
  const g=testOffice();
  buildSurface(g);
  play(g,COLONY_RULES.landing.days);
  const p=g.outposts.project, c=p.colony;
  assert.ok(g.outpostAction('colony-arrivals','open').ok);
  workDays(g,14);
  assert.ok(c.population>=20);
  Object.assign(c.stock,COLONY_RULES.surface);
  const orbit=p.stores.metals;
  officeDo(g,{kind:'construct',type:'surface'});
  assert.equal(c.stock.metals,4);
  assert.equal(p.stores.metals,orbit);
  c.health=40;
  workDays(g,1);
  assert.equal(g.designOfficeView().site.work.elapsed,0);
  c.health=95;
  workDays(g,48);
  assert.equal(g.designOfficeView().site.built,true);
  assert.equal(roundTrip(g).designOfficeView().site.type,'surface');
});

test('DOX4 no duplicate names, free tech, invalid drawings or infinite cancellation credits',()=>{
  const g=testOffice(), port=g.outposts.project.port;
  openTestYard(g);
  const save=plan=>g.designOfficeAction(port,{kind:'save',plan}).ok;
  assert.equal(save({...testClass,allocation:{cargo:7,tanks:0,grid:0,mounts:0}}),false);
  assert.equal(save({...testClass,frame:'carrier'}),false);
  assert.ok(save(testClass));
  assert.equal(save({...testClass,name:'icebird'}),false);
  const start=g.company.cash;
  officeDo(g,{kind:'study',key:'power'});
  officeDo(g,{kind:'cancel'});
  assert.equal(g.company.cash,start-13000);
  assert.equal(g.designOfficeAction(port,{kind:'cancel'}).ok,false);
  const data=g.toSave();
  data.designOffice.tech.push('test','nonsense');
  data.designOffice.drawings.push({...testPlant,rating:80});
  data.designOffice.yards[port].work={kind:'ship',elapsed:1,days:1,cash:-800,registry:'CY-123456'};
  const copy=GameSession.fromSave(data);
  assert.equal(copy.designOffice.drawings.length,1);
  assert.deepEqual(copy.designOffice.tech,['loft']);
  assert.equal(copy.designOfficeView().site.work,null);
});

test('DOX5 Kiln research buys stock and shares drawings with a frontier yard',()=>{
  const g=testOffice();
  Object.assign(g.development,{filed:1,stage:3,due:g.day+7,staff:120});
  const port=COMPANY_SITE.port;
  const stock=g.market.stations[port].parts.stock;
  const order={kind:'study',key:'loft'};
  assert.ok(g.designOfficeAction(port,order).ok);
  assert.equal(g.market.stations[port].parts.stock,stock-3);
  workDays(g,24);
  assert.ok(g.designOfficeAction(port,{kind:'save',plan:testClass}).ok);
  officeDo(g,{kind:'construct',type:'orbital'});
  workDays(g,36);
  officeDo(g,{kind:'study',key:'power'});
  assert.equal(g.designOfficeAction(port,{kind:'study',key:'power'}).ok,false);
  const v=roundTrip(g).designOfficeView(g.outposts.project.port,{hull:'Icebird'});
  assert.equal(v.ship.stats.cargoTotal,270);
});

test('DOX6 orbital stores, relief payroll and timing stay consistent through save and cancellation',()=>{
  let g=testOffice();
  officeDo(g,{kind:'reserve'});
  officeDo(g,{kind:'relief'});
  g=roundTrip(g);
  const p=g.outposts.project;
  assert.equal(g.getOutpostView().active.upkeep,1436);
  assert.equal(g.designOfficeView().reserve,true);
  if (!p.station.running) assert.ok(g.outpostAction('station-factory').ok);
  p.stores.metals=24;
  assert.match(g.getOutpostView().active.station.factoryBlocker,/24 metals/);
  officeDo(g,{kind:'construct',type:'orbital'});
  workDays(g,18);
  const cash=g.company.cash;
  officeDo(g,{kind:'cancel'});
  assert.equal(g.company.cash,cash+22000);
  assert.equal(roundTrip(g).designOfficeView().site,null);
});

test('DOX7 company engineering changes operating limits and cannot bypass power or faction gates',()=>{
  const g=testOffice();
  openTestYard(g);
  finishResearch(g,'plate');
  finishResearch(g,'capital');
  finishResearch(g,'power');
  const port=g.outposts.project.port;
  const fast={kind:'overdrive',rating:3,name:'Jet'};
  assert.equal(g.designOfficeAction(port,{kind:'save',plan:fast}).ok,false);
  finishResearch(g,'test');
  const line={...testClass,name:'Fleet One',frame:'carrier'};
  const light={...testClass,name:'Sparrow',frame:'light',allocation:{cargo:4,tanks:2,grid:0,mounts:0}};
  for (const plan of [fast,light,line,testClass,{kind:'compact',name:'Micro',rating:3},{kind:'belt',name:'Band',rating:2}])
    officeDo(g,{kind:'save',plan});
  g.reputation=0;
  assert.match(g.designOfficeView(port,{hull:line.name}).ship.blocker,/standing/);
  const over={kind:'ship',hull:light.name,drive:fast.name,reactor:'Micro'};
  assert.match(g.designOfficeView(port,over).ship.blocker,/power/);
  const cash=g.company.cash;
  assert.equal(g.designOfficeAction(port,over).ok,false);
  assert.equal(g.company.cash,cash);
  const q=g.designOfficeView(port,{hull:testClass.name,drive:fast.name,armor:'Band'}).ship;
  assert.equal(q.blocker,null);
  assert.ok(q.stats.speed>1 && q.stats.fuelUse>1 && q.stats.damage<1);
  assert.equal(q.stats.price,designPrice(q.spec.design));
  assert.equal(roundTrip(g).designOffice.drawings.length,6);
});

function inspectProfile(g, key, page = 'Overview', ui = {}) {
  const panel = {};
  Object.assign(ui, { el: () => panel, assetPage: page });
  if (key) Object.assign(ui, { assetKey: key, assetRegistry: null });
  renderAssets(ui, g, profileEscape);
  assert.doesNotMatch(panel.innerHTML, /undefined|NaN|\[object Object\]/);
  return panel.innerHTML;
}

test('ASX1 the fresh skiff has no imaginary fittings, hostile names are escaped and lost selections clear', () => {
  const g = newDerelictGame();
  assert.equal(assetDirectory(g).length,1);
  g.ship.name = '<b>Two Friends</b>';
  const ui = {};
  assert.match(inspectProfile(g,'ship/sold','Overview',ui), /&lt;b&gt;Two Friends/);
  assert.equal(ui.assetKey,'ship/flagship');
  assert.doesNotMatch(inspectProfile(g,ui.assetKey,'Equipment'), /Fitted systems|<b>Two Friends/);
});

test('ASX2 one profile follows a Gull through launch, damage, rename and recovery', () => {
  const g = newFlightDeckGame({ prepared:true });
  const rack = g.ship.hangar.craft[1], key = 'bay/flagship/' + rack.id;
  const ui = {};
  const initial = assetDirectory(g).length;
  const people = inspectProfile(g,key,'Crew',ui);
  for (const name of Object.values(rack.roles)) assert.ok(people.includes(profileEscape(name)));
  assert.ok(g.fleetCommandAction('launch-craft',rack.id).ok);
  assert.equal(assetDirectory(g).length,initial);
  assert.ok(g.renameFleetShip(rack.fleetId,'February').ok);
  const flown = g.getFleetShip(rack.fleetId).ship;
  flown.fuel -= 7;
  flown.applyDamage(4);
  assert.match(inspectProfile(g,null,'Overview',ui), /February/);
  assert.equal(ui.assetKey,'ship/' + rack.fleetId);
  assert.ok(g.fleetCommandAction('recover-craft',rack.id).ok);
  inspectProfile(g,null,'Overview',ui);
  assert.equal(ui.assetKey,key);
  const saved = roundTrip(g);
  const bay = assetDirectory(saved).find(r=>r.key === key);
  const { ship, payroll } = vesselProfile(saved,bay);
  assert.equal(ship.name,'February');
  assert.equal(ship.integrity,flown.integrity);
  assert.equal(ship.fuel,flown.fuel);
  assert.equal(payroll,null);
});

test('ASX3 all 25 profiles use their own active ship, crew and stores without mutating the save', () => {
  const g = newFleetCommandGame({shipCount:25});
  const snapshot = () => JSON.stringify(g.toSave(), (k,v)=> k === 'savedAt' ? undefined : v);
  const before = snapshot(), rows = assetDirectory(g).filter(r=>r.ship);
  assert.equal(new Set(rows.map(r=>r.key)).size,25);
  for (const row of rows) {
    const fit = vesselProfile(g,row);
    assert.equal(fit.ship,row.ship);
    assert.equal(fit.cargo,(row.entry ? g.fleetView(row.entry) : g).getCargoCapacity());
    for (const page of ['Overview','Equipment','Crew','Record']) inspectProfile(g,row.key,page);
  }
  assert.equal(before,snapshot());
});

test('ASX4 carrier posts, weapons, armour and support complement use the live loadout',()=>{
  const {game:g,posts} = newCarrierGame();
  assert.ok(g.fleetCommandAction('deck-post','chief',posts[0]).ok);
  assert.ok(g.watchAction('flagship','service').ok);
  const crew = inspectProfile(g,'ship/flagship','Crew');
  assert.match(crew,/Deck chief/);
  assert.match(crew,/Support watch/);
  const kit = inspectProfile(g,'ship/flagship','Equipment');
  assert.match(kit,/Fitted systems/);
  assert.match(kit,/Spaced/i);
  assert.match(kit,/Reactor/);
});

test('ASX5 permits, stations, colonies and active shipyards are distinct linked assets after a reload',()=>{
  const mining = newMiningPatrolGame({miners:2});
  assert.equal(assetDirectory(mining).filter(r=>r.kind === 'Claim').length,2);
  assert.match(inspectProfile(mining,'Claim/ember'),/Ore left/);
  const g = testOffice();
  buildSurface(g);
  play(g,COLONY_RULES.landing.days);
  Object.assign(g.outposts.project.stores,g.getOutpostView().active.target);
  officeDo(g,{kind:'construct',type:'orbital'});
  const saved = roundTrip(g), port = saved.outposts.project.port;
  assert.match(inspectProfile(saved,'Station/'+port),/Shared site accounts/);
  assert.match(inspectProfile(saved,'Colony/'+port),/Population/);
  assert.match(inspectProfile(saved,'Shipyard/'+port),/Slipway/);
});

test('ASX6 HQ leases and robots get profiles, a sale removes the unit and a missing ship only shows the last clue', () => {
  const g = newTestGame();
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  assert.match(inspectProfile(g,'Office/new-canaan'),/Weekly rent/);
  const carrier = newFlightDeckGame();
  assert.ok(carrier.roboticsAction('buy','ward-1').ok);
  assert.match(inspectProfile(carrier,'Robot/RU-1'),/Skill bonus/);
  assert.ok(carrier.roboticsAction('sell','RU-1').ok);
  assert.ok(!assetDirectory(carrier).some(r=>r.kind === 'Robot'));
  const { game } = newRecoveryGame();
  const lost = assetDirectory(game).find(r=>r.kind === 'Missing');
  assert.equal(lost.port,'hollow-drift');
  assert.match(inspectProfile(game,lost.key),/Last sighting/);
  assert.ok(!Object.hasOwn(lost.data,'location'));
});

function yardForSale() {
  const g=testOffice();
  openTestYard(g);
  officeDo(g,{kind:'save',plan:testClass});
  officeDo(g,{kind:'expand',index:1});
  officeDo(g,{kind:'ship',hull:'Icebird',name:'Shoal'});
  workDays(g,37);
  return g;
}

function signYardSale(g,buyer,line=0) {
  const v=g.designOfficeView(null,{line});
  const bid=v.bids.find(b=>b.id===buyer);
  assert.ok(bid,'No bid from '+buyer);
  return {kind:'sell',line,buyer,registry:v.line.work.registry,down:bid.down,total:bid.total};
}

function industrialAlly(g,id='consortium'){
  g.factions.standing[id]=80;
  const result=g.industrialAction('ally',id);
  assert.ok(result.ok,result.message);
  return g.powers.accounts[id];
}

import { powerDay as runPowerDay, powerProblems as checkPowers } from '../src/engine/PowerIndustry.js';
import { readSettlement as readTown, bidScore as landOffer } from '../src/engine/RivalSettlement.js';
import { CONCESSION as townRules } from '../src/data/powerIndustry.js';

function rivalTown(){
  const g=contestedSite();
  const a=g.powers.accounts.consortium;
  a.settlement=readTown(a.settlement);
  a.stock=88;
  g.factions.standing.consortium=55;
  return g;
}
function runPowerMonth(g){
  g.day=(g.powers.round+1)*28+1;
  runPowerDay(g);
}

test('RS1 the landing party pays wages, buys real goods and never revisits the same month',()=>{
  const g=rivalTown(),a=g.powers.accounts.consortium,c=a.settlement;
  const home=g.market.stations['halvorsen-deep'];
  const before=a.cash-a.sales+a.spending;
  c.stores={food:0,water:0,parts:0,medicine:0};
  const food=home.food.stock, cash=g.company.cash;
  const flight=g.rng.getState();
  runPowerMonth(g);
  assert.ok(home.food.stock<food);
  assert.ok(c.paid>0 && c.spent>c.paid);
  assert.equal(g.company.cash,cash);
  assert.equal(a.cash-a.sales+a.spending,before);
  assert.deepEqual(g.rng.getState(),flight);
  const after=JSON.stringify(g.powers);
  runPowerDay(g);
  assert.equal(JSON.stringify(g.powers),after);
  assert.deepEqual(checkPowers(g),[]);
});

test('RS2 a dry home port causes illness, resignations and abandonment while the industrial fleet remains solvent',()=>{
  const g=rivalTown(),a=g.powers.accounts.consortium,c=a.settlement;
  const port=c.port;
  c.stores.water=0;
  for(let i=0;i<10 && a.settlement;i++){
    g.market.stations['halvorsen-deep'].water.stock=0;
    runPowerMonth(g);
    if(!i)assert.ok(c.missing.includes('water') && c.health<90);
  }
  assert.equal(a.failures,1);
  assert.ok(c.resignations>0);
  assert.equal(a.settlement,null);
  assert.ok(a.cash>0 && a.ships>0 && a.retry>g.day);
  assert.ok(g.outposts.races[port].claimed);
  assert.equal(checkPowers(g).length,0);
  const copy=roundTrip(g);
  assert.equal(copy.powers.accounts.consortium.retry,a.retry);
  assert.equal(copy.powers.accounts.consortium.failures,1);
});

test('RS3 insolvency leaves claims after abandonment and no new territory or free ship',()=>{
  const g=rivalTown(),a=g.powers.accounts.consortium;
  a.cash=0;a.ships=0;a.stock=0;
  for(let i=0;i<10;i++)runPowerMonth(g);
  assert.equal(a.settlement,null);
  assert.equal(a.cash,0);
  assert.ok(a.claims>0);
  assert.equal(a.ships,0);
  assert.equal(a.reliefUsed,0);
});

test('RS4 major charters reduce overhead only for a finite number of difficult rounds',()=>{
  const g=rivalTown(),a=g.powers.accounts.union;
  const charge=()=>{
    a.cash=42000;a.offices=0;a.ships=1;a.stock=0;
    const before=a.spending;
    runPowerMonth(g);
    return a.spending-before;
  };
  a.reliefUsed=townRules.charters.union-1;
  const discounted=charge();
  assert.equal(a.reliefUsed,townRules.charters.union);
  const normal=charge();
  assert.equal(normal-discounted,townRules.rebate);
  assert.equal(a.reliefUsed,townRules.charters.union);
  assert.equal(roundTrip(g).powers.accounts.union.reliefUsed,a.reliefUsed);
});

test('RS5 settlement data migrates, invalid capacities and duplicate concessions cannot survive loading',()=>{
  const g=rivalTown(),raw=g.toSave();
  const c=raw.powers.accounts.consortium.settlement;
  c.staff=999;c.stores.food=-99;c.health=Infinity;c.arrears=-900;c.missing=['food','arms','food'];
  raw.powers.accounts.freeholds.settlement={...c};
  const restored=GameSession.fromSave(raw),a=restored.powers.accounts.consortium;
  assert.equal(a.settlement.stores.food,0);
  assert.equal(a.settlement.arrears,0);
  assert.deepEqual(a.settlement.missing,['food']);
  assert.ok(a.settlement.staff<=48);
  assert.equal(restored.powers.accounts.freeholds.settlement,null);
  assert.deepEqual(checkPowers(restored),[]);
  const legacy=roundTrip(contestedSite());
  assert.equal(legacy.powers.accounts.consortium.settlement.people,20);
  assert.deepEqual(legacy.powers.accounts.consortium.settlement.stores,townRules.landing);
});

test('RS6 relief lots require the correct berth, stock and quote and cannot pay twice',()=>{
  const g=rivalTown(),a=g.powers.accounts.consortium,c=a.settlement;
  c.stores.food=0;
  const quote=()=>g.getIndustrialView().powers.consortium.lots.find(l=>l.good==='food');
  const lot=quote();
  const sell=(token=lot.receipt)=>g.industrialAction('settlement','consortium','food',token);
  assert.equal(sell().ok,false);
  g.ship.location=c.port;
  assert.equal(sell().ok,false);
  g.market.hold.food={qty:lot.units,cost:lot.units*40};
  assert.equal(sell('stale').ok,false);
  const buyer=a.cash,seller=g.company.cash;
  a.cash=0;
  assert.equal(sell().ok,false);
  a.cash=buyer;
  assert.equal(sell().ok,true);
  assert.equal(sell().ok,false);
  assert.equal(quote(),undefined);
  assert.equal(a.cash,buyer-lot.price);
  assert.equal(g.company.cash,seller+lot.price);
  assert.equal(c.stores.food,lot.units);
  assert.equal(g.market.hold.food,undefined);
  assert.equal(roundTrip(g).powers.accounts.consortium.settlement.stores.food,lot.units);
});

test('RS7 reserve bids are deterministic, money is capped and an exhausted colony cannot send guards',()=>{
  const g=rivalTown(),a=g.powers.accounts.consortium;
  const value=()=>landOffer(g,'consortium','veil-ridge');
  a.cash=1000000;
  const bid=value();
  a.cash=50000000;
  assert.equal(bid,value());
  a.settlement.arrears=120;
  const p=g.outposts.project;
  p.station.threat={rival:'Red Winch Recovery',due:g.day+5,strength:49};
  const offer=g.getOutpostView().active.station.cover.find(b=>b.id==='consortium');
  assert.match(offer.blocker,/local relief/);
});

import { SURVEY_FUND as scoutTerms, INDUSTRIES as scoutSponsors } from '../src/data/powerIndustry.js';
import { demands as rivalNeeds, runSettlement as runRivalTown } from '../src/engine/RivalSettlement.js';

function scoutWorld(seed=11,round=35){
  const g=newTestGame({seed});
  for(let i=0;i<round;i++){
    runPowerMonth(g);
    advanceOutposts(g);
  }
  return g;
}

test('RS8 a funded expedition ties up a ship and costs supplies and cash without rolling player RNG',()=>{
  const g=scoutWorld(11,31);
  const noFlight=GameSession.fromSave(g.toSave());
  const rng=g.rng.getState();
  runPowerMonth(g);
  noFlight.day=g.day;
  runPowerDay(noFlight,{explore:false});
  const flight=g.outposts.scouts.flight;
  assert.ok(flight);
  const a=g.powers.accounts[flight.id],other=noFlight.powers.accounts[flight.id];
  assert.equal(other.cash-a.cash,scoutTerms.cost);
  assert.equal(other.stock-a.stock,scoutTerms.stock);
  assert.equal(a.cash,scoutSponsors[flight.id].cash+a.sales-a.spending);
  const h=GameSession.fromSave(g.toSave());
  assert.deepEqual(h.outposts.scouts.flight,flight);
  for(let i=0;i<3;i++){
    const prev=a.wins,ships=a.ships;
    g.powers.auction=h.powers.auction=null; // isolate regular contracts from the parts tender
    runPowerMonth(g);runPowerMonth(h);
    assert.ok(a.wins-prev<=ships-1);
  }
  assert.deepEqual(g.outposts.scouts,h.outposts.scouts);
  assert.deepEqual(g.rng.getState(),rng);
  assert.equal(g.outposts.scouts.flight,null);
  assert.equal(Object.keys(g.outposts.races).length,1);
});

test('RS9 independent filings lead to real towns without a player chart or site report',()=>{
  const g=scoutWorld(),q=g.getIndustrialView().scouts.rows[0];
  assert.equal(q.race.due-g.day,scoutTerms.filing);
  const region=g.uncharted.regions[q.region.id];
  assert.equal(region.charted,null);
  assert.equal(g.outpostAction('file',q.port).ok,false);
  for(let i=0;i<14;i++){runPowerMonth(g);advanceOutposts(g);}
  assert.ok(g.outposts.races[q.port].claimed);
  const owner=Object.keys(g.powers.accounts).find(id=>g.powers.accounts[id].settlement?.port===q.port);
  assert.ok(owner);
  const h=GameSession.fromSave(g.toSave());
  assert.ok(h.powers.accounts[owner].settlement.people>0);
  assert.equal(h.uncharted.regions[q.region.id].charted,null);
  assert.deepEqual(checkPowers(h),[]);
  h.uncharted.regions[q.region.id].charted=h.day;
  advanceOutposts(h);
  assert.ok(h.outposts.races[q.port].claimed);
  const alternate=Object.keys(q.region.sites).find(p=>p!==q.port);
  assert.ok(h.outposts.races[alternate].due>h.day);
  for(const p of [q.port,alternate])h.uncharted.regions[q.region.id].surveyed[p]={day:h.day,observer:null};
  assert.equal(h.outpostAction('file',q.port).ok,false);
  assert.equal(h.outpostAction('file',alternate).ok,true);
});

test('RS10 an early claimant can win and a subsequent rival deadline cannot reset or take the project',()=>{
  const g=scoutWorld(),q=g.getIndustrialView().scouts.rows[0];
  const region=g.uncharted.regions[q.region.id];
  region.charted=g.day;
  region.surveyed[q.port]={day:g.day,observer:null};
  advanceOutposts(g);
  assert.equal(g.outpostAction('file',q.port).ok,true);
  g.day=q.race.due;
  advanceOutposts(g);
  const h=GameSession.fromSave(g.toSave());
  assert.equal(h.outposts.races[q.port].due,q.race.due);
  assert.ok(h.outposts.projects[q.port]);
  assert.equal(h.outposts.races[q.port].claimed,false);
});

test('RS11 a failed survey incurs its cost, waits before retry and cannot smuggle in an uncharted claim',()=>{
  const g=scoutWorld(2);
  assert.equal(g.outposts.scouts.failures,1);
  assert.deepEqual(g.outposts.races,{});
  assert.equal(g.outposts.scouts.next,g.day+scoutTerms.retry);
  const raw=g.toSave();
  raw.outposts.scouts.reports['cinder-veil']={id:'union',port:'veil-basin',sent:g.day};
  raw.outposts.races['veil-basin']={claimed:true,rival:'Red Winch Recovery',due:10};
  raw.outposts.scouts.flight={id:'unknown',sent:g.day,port:'veil-ridge'};
  const h=GameSession.fromSave(raw);
  assert.deepEqual(h.outposts.races,{});
  assert.deepEqual(h.outposts.scouts,g.outposts.scouts);
  runPowerMonth(h);
  assert.equal(h.outposts.scouts.flight,null);
  delete raw.outposts.scouts;
  assert.deepEqual(GameSession.fromSave(raw).outposts.races,{});
});

test('RS12 purchased data transfers cash once and preserves the normal jump, survey and filing requirements',()=>{
  const g=scoutWorld(),q=g.getIndustrialView().scouts.rows[0];
  const a=g.powers.accounts[q.id],cash=g.company.cash,bank=a.cash;
  const buy=(s=g)=>s.industrialAction('fix',q.id,q.port,q.receipt);
  assert.equal(buy().ok,true);
  assert.equal(g.company.cash,cash-q.price);
  assert.equal(a.cash,bank+q.price);
  const h=GameSession.fromSave(g.toSave());
  assert.equal(buy(h).ok,false);
  const row=h.surveyCharts.records[q.region.crossing];
  assert.equal(row.fixes.length,1);
  assert.equal(row.filed,null);
  h.ship.location=q.region.staging;
  assert.equal(h.fileSurveyChart(q.region.crossing).ok,false);
  assert.equal(h.uncharted.regions[q.region.id].charted,null);
  assert.equal(h.outpostAction('file',q.port).ok,false);
});

test('RS13 ally prices, reserve checks and distinct fixes are rechecked at purchase',()=>{
  const g=scoutWorld(),q=g.getIndustrialView().scouts.rows[0];
  const record=g.surveyCharts.records[q.region.crossing]={fixes:[{site:q.site,day:g.day,ship:'Ship',observer:'Mate'}],filed:null};
  g.powers.pact={id:q.id,since:g.day,port:null,status:''};
  assert.equal(g.industrialAction('fix',q.id,q.port,q.receipt).ok,false);
  const next=g.getIndustrialView().scouts.rows[0];
  assert.equal(next.price,scoutTerms.allied);
  assert.notEqual(next.site,q.site);
  g.company.cash=1;
  assert.equal(g.industrialAction('fix',q.id,q.port,next.receipt).ok,false);
  g.company.cash=40000;
  assert.equal(g.industrialAction('fix',q.id,q.port,next.receipt).ok,true);
  assert.equal(record.fixes.length,2);
  g.ship.location=q.region.staging;
  assert.equal(g.fileSurveyChart(q.region.crossing).ok,true);
});

test('RS14 one small convoy prioritises all four needs and pays to transfer surplus workers home',()=>{
  const g=rivalTown(),a=g.powers.accounts.consortium,c=a.settlement;
  Object.assign(c,{people:80,staff:40,health:65,hardship:5});
  for(const k of townRules.goods){c.stores[k]=0;g.market.stations['halvorsen-deep'][k].stock=90;}
  const need=Object.values(rivalNeeds(c)).reduce((v,n)=>v+n,0);
  assert.ok(need<=20 && need*2>20);
  const pay=(a,n)=>{a.cash-=n;return true;};
  runRivalTown(g,'consortium',a,pay,()=>{},1);
  assert.deepEqual(c.missing,[]);
  assert.equal(c.shipped,20);
  assert.equal(c.relocated,3);
  assert.equal(c.staff,37);
  assert.equal(c.hardship,0);
  assert.ok(c.spent>=c.paid+3*townRules.hiring+townRules.upkeep+townRules.relief);
});

import { publicRace as surveyRace } from '../src/engine/RivalSurvey.js';

test('RS15 late expeditions can fly past a rival claim, survey another site and return to file',()=>{
  const territory='cinder-veil',g=newTerritoryGame({territory});
  const t=g.outposts.scouts.reports[territory]={sent:scoutTerms.start,id:'union',port:'veil-basin',sold:false};
  const race=surveyRace(t);
  g.day=race.due+7;
  g.outposts.races[t.port]={...race,claimed:true};
  const bot=new AutoplayBot({territory,snapshot:g.toSave(),seed:1234,exerciseOutpost:true});
  const result=bot.run(24),h=bot.session;
  assert.deepEqual(result.invariantFailures,[]);
  assert.ok(h.uncharted.regions[territory].returned);
  assert.ok(h.outposts.projects['veil-ridge']);
  assert.ok(h.outposts.races[t.port].claimed);
});

test('RS16 a player arriving during a rival flight keeps the original local deadlines',()=>{
  const g=scoutWorld(11,32);
  const target=g.outposts.scouts.flight.port;
  const r=UNCHARTED.find(spec=>Object.hasOwn(spec.sites,target));
  g.uncharted.regions[r.id].charted=g.day;
  advanceOutposts(g);
  const due=g.outposts.races[target].due;
  for(let i=0;i<3;i++){runPowerMonth(g);advanceOutposts(g);}
  assert.equal(g.outposts.races[target].due,due);
  assert.equal(g.outposts.scouts.reports[r.id],undefined);
  assert.equal(g.outposts.scouts.flight,null);
});

import { businessCycle as creditCycle } from '../src/engine/BusinessCycle.js';
import * as Territory from '../src/engine/Territory.js';

function territoryWorld(){
  const s=newTestGame();
  s.day=365;
  s.powers.round=13;
  s.uncharted.regions['cinder-veil'].charted=1;
  advanceOutposts(s);
  for(const race of Object.values(s.outposts.races)){
    race.due=44;
    race.claimed=true;
  }
  const a=s.powers.accounts.consortium;
  Object.assign(a,{ships:7,cash:1000000,offices:3,stock:150,lastNet:20000});
  const colony=port=>readTown({port,filed:2,people:20});
  Territory.assignTowns(a,[colony('veil-basin'),colony('veil-ridge')]);
  return s;
}

function auctionWorld(s,ids=['consortium']){
  Territory.territoryRound(s,ids,id=>s.powers.accounts[id].ships,()=>{});
}

import * as Creditors from '../src/engine/Solvency.js';
import { manageConcession, adjudicate, transferLots, operatingEstimate } from '../src/engine/SettlementBids.js';

function concessionWorld(){
  const s=territoryWorld();
  s.company.cash=500000;
  s.ship.location='new-canaan';
  assert.ok(s.leaseCompanyOffice('new-canaan').ok);
  s.factions.standing.consortium=60;
  const a=s.powers.accounts.consortium;
  a.strain=3;
  a.outlying[0].arrears=123;
  auctionWorld(s);
  return s;
}
function offerTown(s,index=0){
  const [row]=s.getIndustrialView().reviews;
  const q=row.options[index];
  return s.industrialAction('bid',row.id,row.town.port,q.receipt);
}

test('AC1 bid is escrowed once, survives a reload and can be withdrawn only once',()=>{
  const s=concessionWorld(),cash=s.company.cash;
  assert.ok(offerTown(s).ok);
  assert.equal(s.company.cash,cash-78000);
  assert.ok(!offerTown(s).ok);
  const g=GameSession.fromSave(s.toSave()),o=g.powers.offer;
  assert.deepEqual(o,s.powers.offer);
  const cancel=()=>g.industrialAction('withdraw',o.id,o.port,o.due+'.'+o.amount);
  assert.ok(cancel().ok);
  assert.ok(!cancel().ok);
  assert.equal(g.company.cash,cash);
});

test('AC2 standing, reserves and wages gate bids and seller recovery refunds escrow',()=>{
  const s=concessionWorld(),a=s.powers.accounts.consortium;
  s.factions.standing.consortium=34;
  assert.ok(!offerTown(s).ok);
  s.factions.standing.consortium=55;
  s.company.cash=127999;
  assert.ok(!offerTown(s).ok);
  s.company.cash=320000;
  s.wageClaims.push({name:'Former deck crew',owed:1,since:1});
  assert.ok(!offerTown(s).ok);
  s.wageClaims=[];
  assert.ok(offerTown(s).ok);
  a.strain=0;
  s.day+=28;
  auctionWorld(s);
  assert.equal(s.company.cash,320000);
  assert.equal(s.powers.offer,null);
  assert.equal(s.powers.awards,0);
});

test('AC3 winning preserves people and stores, seller takes proceeds and old debts, HQ pays for the next round',()=>{
  const s=concessionWorld(),a=s.powers.accounts.consortium,c=a.outlying[0];
  const funds=a.cash;
  assert.ok(offerTown(s,2).ok);
  s.day+=28;
  auctionWorld(s);
  assert.equal(a.cash,funds+156000);
  assert.equal(a.claims,123);
  assert.equal(a.outlying.length,0);
  assert.equal(s.powers.awards,1);
  const g=GameSession.fromSave(s.toSave()),d=g.powers.concession;
  assert.deepEqual(d,s.powers.concession);
  assert.equal(d.town.arrears,0);
  assert.equal(d.town.people,c.people);
  assert.deepEqual(d.town.stores,c.stores);
  const cash=g.company.cash;
  manageConcession(g,()=>{});
  assert.equal(g.company.cash,cash+d.last);
  assert.equal(d.last,d.town.earned-d.town.spent);
  assert.ok(d.town.spent>0);
  assert.equal(g.powers.accounts.consortium.cash,a.cash);
  auctionWorld(g);
  assert.ok(!Territory.towns(g.powers.accounts.consortium).some(t=>t.port===c.port));
});

test('AC4 losing a bid returns every Tally even on a tie or if the workers leave',()=>{
  for(const closed of [false,true]){
    const s=concessionWorld(),a=s.powers.accounts.consortium,c=a.outlying[0];
    const cash=s.company.cash,score=s.getIndustrialView().reviews[0].options[0].score;
    assert.ok(offerTown(s).ok);
    s.day+=28;
    if(closed){Territory.assignTowns(a,[a.settlement]);auctionWorld(s);}
    else assert.equal(adjudicate(s,{id:'consortium',c,a},{score},()=>{}),false);
    assert.equal(s.company.cash,cash);
    assert.equal(s.powers.offer,null);
  }
});

test('AC5 suspending a concession can close it and leaves enforceable wage claims',()=>{
  const s=concessionWorld();
  offerTown(s);s.day+=28;auctionWorld(s);
  const {id,town}=s.powers.concession;
  assert.ok(s.industrialAction('budget',id,town.port,town.transferred+'.0').ok);
  const cash=s.company.cash;
  for(let i=0;i<7 && s.powers.concession;i++){s.day+=28;manageConcession(s,()=>{});}
  assert.equal(s.powers.concession,null);
  assert.equal(s.company.cash,cash);
  assert.ok(s.getWageArrears().total>0);
});

test('AC6 aged payroll opens a petition, extension goes to workers once, unpaid balance closes the company',()=>{
  const s=newTestGame();
  s.day=4000;
  s.wageClaims=[{name:'Old crew',owed:6000,since:s.day-27}];
  Creditors.checkClaims(s);
  assert.equal(s.wageNotice,null);
  s.day++;
  Creditors.checkClaims(s);
  assert.equal(s.wageNotice.due,s.day+42);
  s.company.cash=2500;
  assert.ok(s.debtAction('extension').ok);
  assert.equal(s.company.cash,1000);
  assert.equal(s.getWageArrears().total,4500);
  const g=GameSession.fromSave(s.toSave());
  assert.equal(g.wageNotice.due,s.day+70);
  assert.ok(!g.debtAction('extension').ok);
  g.day=g.wageNotice.due;
  Creditors.checkClaims(g);
  assert.equal(g.endReason,'bankrupt');
  assert.equal(g.getWageArrears().total,3500);
});

test('AC7 clearing claims before the deadline cures a petition and a funded judgment can settle automatically',()=>{
  for(const manual of [true,false]){
    const s=newTestGame();
    s.day=1365;
    s.company.cash=9000;
    s.wageClaims=[{name:'Old crew',owed:5000,since:1337}];
    Creditors.checkClaims(s);
    if(manual)assert.ok(s.debtAction('wages').ok);
    else {s.day=s.wageNotice.due;Creditors.checkClaims(s);}
    assert.equal(s.company.cash,4000);
    assert.equal(s.wageNotice,null);
    assert.ok(!s.isOver);
  }
});

test('AC8 age-dependent service is forecast on the correct day and waived for storage and overhaul',()=>{
  const s=orderGame();
  s.day=1679;
  const fee=Creditors.serviceBill(s,1680);
  assert.ok(fee>0);
  assert.equal(s.getCashProjection(2).rows[0].service,fee);
  assert.equal(Creditors.serviceBill(s,1681),0);
  s.ship.overhauledDay=1650;
  for(const e of s.fleet)e.ship.laidUp=true;
  assert.equal(Creditors.serviceBill(s,1680),0);
});

test('AC9 core surveys are finite, cost cash, survive reload and cannot redraw a dry hole',()=>{
  const s=orderGame(),id='ember',c=s.mining.claims[id];
  assert.ok(!s.miningAction('prospect',id).ok);
  for(let i=0;i<4;i++){
    c.sold=ORE_FIELDS[id].reserve+c.extra;
    const cash=s.company.cash;
    assert.ok(s.miningAction('prospect',id).ok);
    assert.equal(s.company.cash,cash-2400-900*i);
    assert.ok(!s.miningAction('prospect',id).ok);
    const g=GameSession.fromSave(s.toSave());
    assert.equal(g.mining.claims[id].drilling,s.day+10);
    for(const game of [s,g]){game.day+=10;Mining.miningDay(game);}
    assert.equal(g.mining.claims[id].extra,c.extra);
    assert.ok(Mining.remaining(s,id,c)<=ORE_FIELDS[id].reserve);
  }
  c.sold=ORE_FIELDS[id].reserve+c.extra;
  assert.ok(!s.miningAction('prospect',id).ok);
});

test('AC10 a full hopper and a downturn depress the quote without increasing the buyer budget',()=>{
  const s=orderGame(),q=()=>Mining.saleQuote(s,'ember','furnace-nine',120);
  const k=s.mining.kilns['furnace-nine']=Industry.freshPlant('furnace-nine');
  k.feed=0;
  const high=q();
  k.feed=high.capacity-1;
  assert.ok(q().price<high.price && q().units<=1);
  k.feed=0;
  s.day=creditCycle(s).start;
  assert.ok(q().price<high.price && q().cut>0);
  assert.equal(k.cash,high.cash);
});

test('AC11 forecasts use dates for credit cuts and tonnage only for space and liquidity',()=>{
  const s=orderGame(),id='ember',port='tern-kilns';
  const onset=creditCycle(s).start;
  s.day=onset-10;
  const spot=Mining.saleQuote(s,id,port,20,40);
  assert.equal(spot.cut,0);
  assert.ok(Mining.saleQuote(s,id,port,20,40,0,onset).cut>0);
  s.day=onset-2;
  const q=headquartersView(s).mines[0].rows[0];
  assert.equal(q.cut,creditCycle(s,q.arrival).cut);
  assert.ok(q.service>0 && q.next.arrival>q.arrival);
});

test('AC12 scheduled reviews stop on a new petition and at a settlement deadline warning',()=>{
  const s=concessionWorld();
  assert.match(Creditors.deadlineAlert(s),/settlement/);
  s.day++;
  assert.equal(Creditors.deadlineAlert(s),null);
  s.wageClaims=[{name:'Crew',since:1,owed:5100}];
  Creditors.checkClaims(s);
  assert.match(Creditors.deadlineAlert(s),/petition/);
});

test('AC13 a personal delivery consumes cargo at cost once, only at the acquired town, with no new income',()=>{
  const s=concessionWorld();
  assert.ok(offerTown(s).ok);
  s.day+=28;
  auctionWorld(s);
  const d=s.powers.concession,c=d.town,cash=s.company.cash;
  s.market.hold.food={qty:8,cost:480};
  assert.deepEqual(transferLots(s,d),[]);
  assert.ok(Number.isFinite(operatingEstimate(s,d.id,c).net));
  s.ship.location=c.port;
  const lot=transferLots(s,d).find(l=>l.g==='food');
  const drop=()=>s.industrialAction('resupply',d.id,c.port,lot.receipt);
  assert.ok(drop().ok);
  assert.ok(!drop().ok);
  assert.equal(c.stores.food,12);
  assert.equal(c.spent,240);
  assert.equal(s.market.hold.food.qty,4);
  assert.equal(s.market.hold.food.cost,240);
  assert.equal(s.company.cash,cash);
  assert.deepEqual(GameSession.fromSave(s.toSave()).powers.concession,d);
});

import { handlingRate as sealRate, quartermaster as rackFor, launchSkiff as unbonded } from '../src/engine/Quartermaster.js';
import { advanceOutposts as openRaces } from '../src/engine/FrontierOutpost.js';
import { itineraryAccess as routeAccess } from '../src/engine/DispatchItinerary.js';

test('QL1 only the original Petrel reads military seals, even after a rename and reload',()=>{
  let s=atTheWreck();
  allFixed(s);
  hireParty(s,DERELICT_RULES.crewToFly-s.company.crew.length);
  assert.ok(s.rescueDerelict().ok);
  s.ship.name='Mercy';
  s.derelict.returnPort='vesta-ring';
  s=roundTrip(s);
  const load={type:'Freight',payout:10000,destination:'vesta-ring',risk:10};
  assert.ok(rackFor(s));
  assert.equal(sealRate(s,load),120);
  assert.equal(sealRate(s,{...load,destination:'slag-hook'}),112);
  assert.equal(sealRate(s,{...load,type:'Bounty Hunt'}),100);
  const paid=s.getContractPayout(load);
  s.ship.compartments.bridge=44;
  assert.equal(sealRate(s,load),100);
  assert.ok(s.getContractPayout(load)<paid);
  s.ship.compartments.bridge=45;
  s.day=s.derelict.endedDay+1095;
  assert.equal(sealRate(s,load),114);
  s.ship.registry='COPY';
  assert.equal(rackFor(s),null);
});

test('QL2 the founders have syndicate coverage until they lose or strip the wreck',()=>{
  const s=atTheWreck();
  assert.ok(!unbonded(s));
  for(const status of ['lost','scrapped']){
    s.derelict.status=status;
    assert.ok(unbonded(s));
    assert.equal(sealRate(s,{type:'Freight'}),35);
  }
  s.ship.registry='REPLACEMENT';
  assert.ok(!unbonded(s));
});

test('QL3 both seats and single seats need lift even for the next port inside a region',()=>{
  for(const i of [0,1]){
    const s=newFlightDeckGame({prepared:true});
    const bay=s.ship.hangar.craft[i];
    assert.ok(s.fleetCommandAction('launch-craft',bay.id).ok);
    const e=s.fleet[0],to='hollow-drift';
    assert.notEqual(e.ship.location,to);
    assert.match(s.shipDispatchBlocker(e.id,to,'hold'),/carrier/i);
    assert.match(routeAccess(s,[e.ship],[e.ship.location,to]),/carrier/i);
    assert.equal(s.setFleetOrder(e.id,'sendTo',to).ok,false);
    assert.ok(!e.ship.travelPlan);
    assert.ok(s.fleetCommandAction('recover-craft',bay.id).ok);
    assert.ok(s.travel(to).ok);
  }
});

function supplyWorld(){
  const s=newFleetCommandGame({shipCount:2});
  s.day=365;
  s.powers.round=13;
  s.uncharted.regions['cinder-veil'].charted=1;
  openRaces(s);
  for(const race of Object.values(s.outposts.races)){race.claimed=true;race.due=42;}
  const a=s.powers.accounts.consortium;
  const c=readTown({port:'veil-ridge',filed:2,people:150,staff:38});
  Territory.assignTowns(a,[readTown({port:'veil-basin',filed:2,people:100}),c]);
  a.strain=3;
  s.ship.location='new-canaan';
  s.leaseCompanyOffice('new-canaan');
  s.factions.standing.consortium=60;
  const round=()=>Territory.territoryRound(s,['consortium'],()=>1,()=>{});
  round();
  const q=s.getIndustrialView().reviews[0].options[0];
  assert.ok(s.industrialAction('bid','consortium',c.port,q.receipt).ok);
  s.day+=28;
  s.powers.round++;
  round();
  s.fleet[0].ship.location='slag-hook';
  s.powers.concession.cases=10;
  return s;
}
function supplyOrder(s){
  const d=s.powers.concession;
  return s.industrialAction('supply-town',d.id,d.town.port,d.town.transferred+'.'+s.fleet[0].id);
}

test('QL4 a supply round trip books costs and pays once after the return, across reloads',()=>{
  let s=supplyWorld();
  assert.ok(supplyOrder(s).ok);
  assert.ok(!supplyOrder(s).ok);
  let returning=false;
  for(let i=0;i<40 && s.powers.haul;i++){
    s.pendingEvent=null;s.pendingReport=null;s.pendingFleetCall=null;
    assert.ok(s.canAdvance());
    s.advanceDay();
    const h=s.powers.haul;
    if(h){
      const d=s.powers.concession;
      assert.equal(d.sales,0);
      if(h.phase==='return'){
        returning=true;
        assert.equal(d.trips,1);
        assert.ok(d.delivered>0);
        assert.equal(d.cases,0);
        assert.ok(h.price*h.cases>0);
      }
      const next=roundTrip(s);
      assert.deepEqual(next.powers.haul,h);
      assert.deepEqual(next.powers.concession,d);
      s=next;
    }
  }
  const d=s.powers.concession;
  assert.ok(returning && !s.powers.haul);
  assert.ok(d.freight>0 && d.town.spent>=d.freight);
  assert.equal(d.sales,36000);
  assert.equal(d.trips,1);
  assert.equal(s.fleet[0].ship.location,'slag-hook');
});

test('QL5 suspended funding blocks dispatch and recall before loading is free',()=>{
  const s=supplyWorld(),d=s.powers.concession,cash=s.company.cash;
  d.limit=0;
  assert.equal(supplyOrder(s).ok,false);
  d.limit=8000;
  assert.ok(supplyOrder(s).ok);
  const h=s.powers.haul;
  assert.equal(s.industrialAction('recall-supply',d.id,h.port,'expired').ok,false);
  assert.ok(s.industrialAction('recall-supply',d.id,h.port,h.since+'.'+h.shipId).ok);
  assert.equal(s.powers.haul,null);
  assert.equal(d.preferred,null);
  assert.equal(s.company.cash,cash);
});

test('QL6 funded batches wait through a credit shortage and release on hardship',()=>{
  const s=supplyWorld(),d=s.powers.concession;
  assert.ok(s.industrialAction('batch-supply',d.id,d.town.port,String(d.town.transferred)).ok);
  d.cases=24;
  for(const a of Object.values(s.powers.accounts))a.cash=125000;
  assert.equal(s.getIndustrialView().supply.bid.qty,0);
  assert.ok(supplyOrder(s).ok);
  assert.equal(s.powers.haul,null);
  d.town.hardship=1;
  runPowerDay(s);
  assert.ok(s.powers.haul);
  assert.equal(s.powers.haul.phase,'load');
});

test('QL7 a second buyer can outbid a broke seller without spending its reserves',()=>{
  const s=supplyWorld(),d=s.powers.concession;
  for(const a of Object.values(s.powers.accounts))a.cash=50000;
  const id=Object.keys(s.powers.accounts).find(k=>k!==d.id);
  s.factions.standing[id]=80;
  Object.assign(s.powers.accounts[id],{cash:300000,ships:2,claims:0});
  const {bid}=s.getIndustrialView().supply;
  assert.equal(bid.id,id);
  assert.equal(bid.qty,d.cases);
  assert.equal(bid.a.cash,300000);
});

test('QL8 visiting repairs require workshop parts and staff and survive reload',()=>{
  const s=stationForColony(),p=s.outposts.project,st=p.station;
  assert.ok(s.outpostAction('station-visitors').ok);
  st.workshop=true;
  st.parts=20;
  for(const [id,a] of Object.entries(s.powers.accounts)){
    s.factions.standing[id]=80;
    a.cash=380000;
    a.stock=60;
  }
  s.ship.location='new-canaan';
  const check=()=>{s.day=1+28*(s.powers.round+1);runPowerDay(s,{explore:false});};
  st.staff=35;
  check();
  assert.equal(st.parts,20);
  st.staff=48;
  check();
  assert.ok(st.visits>0 && st.visits<=4);
  assert.equal(st.parts,20-2*st.visits);
  assert.ok(st.visitIncome>0);
  const saved=roundTrip(s).outposts.project.station;
  assert.equal(saved.visitIncome,st.visitIncome);
  assert.equal(saved.visitors,true);
});

import { loseCompanyHull } from '../src/engine/CrewDisasters.js';
import { readWatch, routineEncounter } from '../src/engine/WatchPolicy.js';
import { shiftPreview } from '../src/engine/ColonyDistricts.js';
import { recordCrewRelations } from '../src/engine/CrewRelations.js';
import { civilianCall } from '../src/engine/ContractBoard.js';
import { tacticalBrief, regionalBrief } from '../src/ui/Operations.js';

test('OP1 lost settlement returns release buyer cash exactly once after a save',()=>{
  let s=supplyWorld();
  assert.ok(supplyOrder(s).ok);
  for(let i=0;i<40 && s.powers.haul?.phase!=='return';i++){
    s.pendingEvent=null;s.pendingReport=null;s.pendingFleetCall=null;
    s.advanceDay();
  }
  s=roundTrip(s);
  const h=s.powers.haul,a=s.powers.accounts[h.buyer];
  const cash=a.cash,spent=a.spending,player=s.company.cash;
  const ship=s.getFleetShip(h.shipId);
  assert.equal(h.price*h.cases,36000);
  loseCompanyHull(s,ship,ship.ship.location,ship.ship.travelPlan?.to??'veil-wreck');
  assert.equal(s.powers.haul,null);
  assert.equal(a.cash,cash+36000);
  assert.equal(a.spending,spent-36000);
  assert.equal(s.company.cash,player);
  assert.deepEqual(checkPowers(s),[]);
  assert.equal(roundTrip(s).powers.accounts[h.buyer].cash,cash+36000);
});

test('OP2 watch limits survive reload and reject invalid values and dangerous decisions',()=>{
  const g=newHangarGame({seed:50});
  for(const [key,value] of Object.entries({mode:'independent',days:'90',odds:'80',cap:'2500',opportunities:'pass'}))
    assert.ok(g.setWatchOrder(key,value).ok);
  assert.ok(!g.setWatchOrder('days','365').ok);
  assert.deepEqual(roundTrip(g).watchOrders,g.watchOrders);
  assert.deepEqual(readWatch({cap:-1,days:365,mode:'ignore'}),readWatch());
  g.pendingEvent={id:'not-routine'};
  assert.equal(routineEncounter(g),false);
  assert.equal(g.pendingEvent.id,'not-routine');
});

test('OP3 ordinary watches plateau below the bond earned on a dangerous job',()=>{
  const g=newHangarGame(), pair=g.company.crew.slice(0,2);
  for(const p of pair) Object.assign(p,{riskTolerance:55,discipline:60,traits:[]});
  for(let n=0;n<12;n++)recordCrewRelations(g,pair,'SUCCESS','Passenger',30);
  const affinity=()=>Object.values(g.crewRelations.pairs)[0].affinity;
  assert.equal(affinity(),6);
  recordCrewRelations(g,pair,'SUCCESS','Escort',70);
  assert.equal(affinity(),8);
  recordCrewRelations(g,pair,'SUCCESS','Passenger',30);
  assert.equal(affinity(),8);
  recordCrewRelations(g,pair,'SUCCESS','Escort',70);
  assert.equal(affinity(),8);
  const event={danger:true,witnesses:pair.map(p=>p.name),text:'Cut a path out of the wreck'};
  recordCrewRelations(g,pair,'SUCCESS','Escort',70,[event]);
  assert.equal(affinity(),10);
  assert.match(Object.values(g.crewRelations.pairs)[0].moment,/path out/);
});

test('OP4 personal goals pay only on milestones and follow the person across names',()=>{
  const g=newHangarGame(),p=g.company.crew[0];
  g.campaignPace='long';
  p.loyalty=50;
  const {work}=CrewCareer.dutyGoal(p);
  const awards=[];
  const duty=()=>CrewCareer.jobExperience(g,[p],g.ship,{id:'goal',type:work},'SUCCESS',p,
    (_,xp,skill,note)=>{if(note?.startsWith('Personal goal'))awards.push(xp);});
  duty();p.name='New name';duty();
  assert.deepEqual(awards,[45]);
  assert.equal(CrewCareer.dutyGoal(p).done,2);
  assert.equal(p.loyalty,54);
});

test('OP5 civilian rotation is predictable and map prices come from the port',()=>{
  const g=newHangarGame(), port=g.currentSystem;
  assert.equal(new Set(Array.from({length:6},(_,i)=>civilianCall(1+i*5,port))).size,6);
  assert.ok(regionalBrief(g,[port],String).includes(port.short));
  assert.equal(regionalBrief(g,[],String),'');
});

test('OP6 combat calls out breakup risk for the actual incoming target',()=>{
  const g=newHangarGame();
  Combat.startCombat(g,'raiders',{threat:90});
  g.ship.integrity=13;
  const v=Combat.combatView(g);
  assert.ok(v.tactics.some(t=>t.breakup && t.targetName===g.ship.name));
  assert.match(tacticalBrief(v,String),/break this ship/);
});

test('OP7 shift orders preview displacement, persist, and restore normal allocation',()=>{
  const g=gridColony(), c=g.outposts.project.colony;
  assert.ok(g.outpostAction('colony-district','A2:farm').ok);
  stockedDays(g,1);
  assert.ok(g.outpostAction('colony-district','A3:clinic').ok);
  stockedDays(g,6);
  c.population=4;
  const preview=shiftPreview(c,g.day,'A3');
  assert.deepEqual(preview.gain,['A3']);
  assert.deepEqual(preview.lose,['A2']);
  assert.ok(g.outpostAction('colony-priority','A3').ok);
  assert.ok(siteAt(g,'A3').staffed && !siteAt(g,'A2').staffed);
  const h=roundTrip(g);
  assert.ok(siteAt(h,'A3').priority);
  assert.ok(h.outpostAction('colony-priority','A3').ok);
  assert.ok(siteAt(h,'A2').staffed && !siteAt(h,'A3').staffed);
  assert.ok(!h.outpostAction('colony-priority','Z0').ok);
});

test('OP8 resuming a watch cannot renew the original deadline or duplicate the deposit',()=>{
  let g=newHangarGame({seed:50});
  g.ship.location='arclight-yard';
  g.contractBoard.contracts=[];
  g.contractBoard.refreshContracts(g.day,g.ship.location,{reputation:50});
  const start=g.day;
  assert.ok(g.runSchedule(7,'security').ok);
  assert.equal(g.resumableWatch(),null);
  assert.ok(!g.resumeWatch().ok);
  g=roundTrip(g);
  g.pendingEvent=null;
  g.pendingReport=null;
  g.pendingFleetCall=null;
  assert.equal(g.resumableWatch()?.until,start+7);
  const job=g.ship.activeContract.id;
  assert.ok(g.resumeWatch().ok);
  assert.ok(g.day<=start+7);
  if(g.ship.activeContract?.id===job)assert.equal(g.scheduleReview.receipts,0);
  assert.equal(g.scheduleReview.until,start+7);
});

test('OP9 the skiff support bill follows the original registry into forecast and voyage quotes',()=>{
  const g=newDerelictGame({tiered:true});
  g.derelict.status='lost';
  const job=g.contractBoard.contracts[0];
  const a=g.getContractQuote(job);
  const burn=g.getMetrics().dailyBurn, bill=g.getCashProjection(7).total;
  assert.equal(a.support,600*a.days);
  g.ship.registry='other';
  const b=g.getContractQuote(job);
  assert.equal(a.directCost-b.directCost,600*a.days);
  assert.equal(bill-g.getCashProjection(7).total,4200);
  assert.equal(burn-g.getMetrics().dailyBurn,600);
});

import * as Production from '../src/engine/Processing.js';
import { remaining as oreRemaining } from '../src/engine/Mining.js';
import { processingPanel } from '../src/ui/ProcessingPanel.js';

function productionGame() {
  const g=newHangarGame({seed:50});
  g.ship.location='arclight-yard';
  g.ship.fuel=g.getFuelCapacity();
  g.campaignPace='long';
  return g;
}

import * as Apprentices from '../src/engine/Apprentice.js';
import * as MillDuty from '../src/engine/MillDuty.js';

import { dispatchBook, inbound } from '../src/engine/DispatchBook.js';
import { dispatchPanel } from '../src/ui/DispatchPanel.js';

function sharedYard(mode='shared'){
  const s=newFleetCommandGame({seed:50,shipCount:4,hulls:['mule','mule','mule']});
  s.campaignPace='long';
  for(const e of s.fleet){
    e.ship.location='arclight-yard';
    assert.ok(s.setFleetOrder(e.id,'mill','best').ok);
  }
  assert.ok(s.processingAction('dispatch',mode).ok);
  return s;
}

import {scan as marketScan} from '../src/engine/Expansion.js';
import {expansionPanel} from '../src/ui/ExpansionPanel.js';

import * as Prof from '../src/engine/Professions.js';
import * as School from '../src/engine/Academy.js';

import * as Employment from '../src/engine/Employment.js';
import { companyAccounts as employerAccount } from '../src/engine/CompanyEconomy.js';
import { portDeparture } from '../src/engine/CrewDepartures.js';

import * as Life from '../src/engine/CrewLife.js';
import * as Requests from '../src/engine/CrewRequests.js';
import * as Forge from '../src/engine/Forge.js';
import { FORGE } from '../src/data/forge.js';
import { payBackWages as repayCrew } from '../src/engine/WageArrears.js';
import * as Radio42 from '../src/engine/Dispatches.js';
import * as Postal42 from '../src/engine/PostOffice.js';

function dispatchFixture(port='arclight-yard'){
  const g=newFleetCommandGame({shipCount:2,hulls:['mule']});
  assert.ok(g.dispatchAction('enable').ok);
  g.fleet[0].ship.location=port;
  return g;
}
test('XY1 Derelict starts on delayed communications and old saves acquire a clean clock',()=>{
  const g=newDerelictGame({seed:42042,tiered:true,pacing:'long'});
  assert.equal(g.comms.enabled,true);
  const save=g.toSave();delete save.comms;
  assert.equal(GameSession.fromSave(save).comms.enabled,true);
  const s=g.toSave();s.comms.drones=1000;s.comms.minute=-20;s.comms.packets=[{},null];
  const h=GameSession.fromSave(s);
  assert.deepEqual([h.comms.minute,h.comms.drones,h.comms.packets.length],[0,0,0]);
});
test('XY2 radio only changes orders at receipt, acknowledgments take a second light crossing',()=>{
  const g=dispatchFixture(),e=g.fleet[0];
  assert.ok(g.fleetCommandAction('radio-hold',e.id,'false').ok);
  assert.equal(e.orders.hold,true);
  assert.ok(!g.fleetCommandAction('radio-hold',e.id,'false').ok);
  const h=roundTrip(g);
  assert.ok(h.dispatchAction('listen').ok);
  assert.equal(h.comms.minute,12);
  assert.equal(h.fleet[0].orders.hold,false);
  assert.equal(h.comms.packets[0].kind,'report');
  assert.ok(h.dispatchAction('listen').ok);
  assert.equal(h.comms.minute,24);
  assert.match(h.comms.inbox[0].message,/acknowledged/);
  assert.deepEqual(Radio42.problems(h),[]);
});
test('XY3 postal cutter takes three days, a consumable drone takes one',()=>{
  for(const drone of [false,true]){
    const g=dispatchFixture('vesta-ring'),e=g.fleet[0],cash=g.company.cash;
    assert.ok(g.setFleetOrder(e.id,'hold','false').ok);
    if(drone){
      assert.ok(g.dispatchAction('buy').ok);
      assert.equal(g.company.cash,cash-6800);
      assert.ok(g.dispatchAction('drone',1).ok);
      assert.equal(g.comms.drones,0);
      assert.ok(!g.dispatchAction('drone',1).ok);
    }
    play(g,1);assert.equal(e.orders.hold,!drone);
    if(!drone){assert.equal(g.comms.packets[0].mode,'courier');play(g,2);assert.equal(e.orders.hold,false);}
  }
});
test('XY4 a departing company vessel can carry the bag and beat the public sailing',()=>{
  const g=dispatchFixture('vesta-ring');
  assert.ok(g.setFleetOrder(g.fleet[0].id,'hold','false').ok);
  assert.ok(g.travel('vesta-ring').ok);play(g,1);
  assert.equal(g.comms.packets[0].carrier,'flagship');
  const h=roundTrip(g);play(h,1);
  assert.equal(h.ship.location,'vesta-ring');
  assert.equal(h.fleet[0].orders.hold,false);
});
test('XY5 a fresh order supersedes its predecessor and cannot bind a replacement captain',()=>{
  const g=dispatchFixture(),e=g.fleet[0];
  g.setFleetOrder(e.id,'hold','false');g.setFleetOrder(e.id,'hold','true');
  e.ship.captain.personnelId+=100;
  g.dispatchAction('listen');g.dispatchAction('listen');
  assert.match(g.comms.inbox[0].message,/change of command/);
  assert.equal(g.comms.packets.length,0);
});
test('XY6 an out-of-contact captain decides even on ask and sends a dated report',()=>{
  const g=dispatchFixture(),e=g.fleet[0];e.orders.calls='ask';
  assert.equal(startFleetCall(g,e,'sealed-cargo'),null);
  assert.equal(g.pendingFleetCall,null);
  assert.ok(g.dispatchAction('listen').ok);
  assert.match(g.comms.inbox[0].message,/decided/);
});
test('XY7 patrol can complete a rescue before the flagship receives confirmation',()=>{
  const {game:g,helper}=newPublicDistressGame({policy:'auto'});
  g.dispatchAction('enable');g.ship.location='vesta-ring';
  const c={id:'PD-91',ship:'MV Jet',company:null,kind:'drive',port:'arclight-yard',
    opened:g.day,deadline:g.day+6,assistance:null,outcome:null,closed:null};
  g.publicDistress.calls.push(c);Radio42.broadcast(g,c.id,c.port,'Help');
  assert.deepEqual(g.getPublicDistressView(),[]);
  assert.ok(!g.fleetCommandAction('public-distress',c.id,'approve',helper).ok);
  assert.ok(g.dispatchAction('listen').ok);
  assert.equal(c.assistance.authorization,'auto');
  play(g,2);assert.equal(c.outcome,'rescued');
  assert.deepEqual(g.getPublicDistressView(),[]);
  play(g,4);assert.equal(g.getPublicDistressView()[0].outcome,'rescued');
});
test('XY8 an interstellar public call can expire before a moving patrol gets the message',()=>{
  const {game:g}=newPublicDistressGame({policy:'auto'});g.dispatchAction('enable');
  play(g,1);assert.equal(g.getPublicDistressView().length,0);
  play(g,6);assert.equal(g.publicDistress.calls[0].outcome,'missed');
  assert.equal(g.getPatrolSafety('reach'),null);
});
test('XY9 a paid dispatch survives reload, earns its quoted price on docking and settles only once',()=>{
  const g=dispatchFixture(),port='vesta-ring';
  const q=Postal42.listings(g).find(x=>x.destination===port);
  assert.ok(g.dispatchAction('book',port).ok);
  assert.equal(g.comms.mail.boardHold,q.payout);
  assert.ok(!g.dispatchAction('book',port).ok);
  assert.ok(g.travel(port).ok);
  const h=roundTrip(g);play(h,2);assert.equal(h.comms.fees,q.payout);
  assert.equal(h.comms.delivered,1);assert.equal(h.comms.mail,null);
  const saved=roundTrip(h),cash=saved.company.cash;
  Postal42.postDay(saved);assert.equal(saved.company.cash,cash);
  assert.equal(Postal42.listings(saved).length,0);
});
test('XY10 missed bag refunds the port and costs reputation, with no courier payment',()=>{
  const g=dispatchFixture();
  g.dispatchAction('book','vesta-ring');
  const rep=g.reputation,cash=g.company.cash;
  g.day=g.comms.mail.due+1;Postal42.postDay(g);
  assert.equal(g.comms.late,1);assert.equal(g.reputation,rep-2);
  assert.equal(g.company.cash,cash);assert.equal(g.comms.mail,null);
});
test('XY11 warrants pay once, failed intercepts pay nothing',()=>{
  for(const success of [true,false]){
    const g=dispatchFixture(),cash=g.company.cash;g.rng.int=()=>success?1:100;
    assert.ok(g.dispatchAction('privateer').ok);
    assert.equal(g.company.cash,cash+(success?3200:0));
    assert.ok(!g.dispatchAction('privateer').ok);
    assert.equal(g.comms.witness,null);
  }
});
test('XY12 stolen intelligence can produce a single raid, stopped and escaped witnesses differ',()=>{
  const g=dispatchFixture();g.rng.int=()=>1;
  assert.ok(g.dispatchAction('pirate').ok);
  assert.ok(g.comms.cache&&g.comms.witness);
  assert.ok(g.dispatchAction('stop').ok);assert.equal(g.comms.witness,null);
  const h=roundTrip(g),cache=h.comms.cache,heat=h.heat;
  h.ship.location=cache.port;
  const cash=h.company.cash;
  assert.ok(h.dispatchAction('raid').ok);assert.equal(h.company.cash,cash+cache.value);
  assert.ok(!h.dispatchAction('raid').ok);
  h.day++;Postal42.postDay(h);assert.ok(h.heat>heat);
  assert.equal(h.comms.witness,null);
});
test('XY13 a failed theft still leaves evidence, and emergency launches consume fleet stock',()=>{
  const g=dispatchFixture();g.rng.int=()=>100;
  g.dispatchAction('pirate');assert.equal(g.comms.cache,null);
  const heat=g.heat;g.dispatchAction('stop');assert.ok(g.heat>heat);
  g.dispatchAction('buy');g.dispatchAction('auto');
  Radio42.broadcast(g,'PD-30','vesta-ring','Civilian signal');assert.equal(g.comms.drones,1);
  Radio42.broadcast(g,'pods-7','vesta-ring','Own crew');assert.equal(g.comms.drones,0);
  assert.equal(g.comms.launched,1);
});

test('XY14 fuel requests reach HQ in time for a tender, with two extra days when a drone is reserved',()=>{
  for(const urgent of [true,false]){
    const g=newFleetCommandGame({shipCount:3}),e=g.fleet[0];
    g.dispatchAction('enable');
    if(urgent){g.dispatchAction('buy');g.dispatchAction('auto');}
    g.setFleetOrder(e.id,'calls','ask');
    assert.ok(g.fleetCommandAction('ship-dispatch',e.id,'kejik-gate','hold').ok);
    play(g,1);e.ship.fuel=0;play(g,1);
    assert.ok(e.rescue);assert.deepEqual(g.getFleetReliefView(),[]);
    assert.ok(!g.fleetCommandAction('relief-tender',e.id).ok);
    const h=roundTrip(g);play(h,urgent?1:3);
    assert.equal(h.getFleetReliefView().length,1);
    assert.ok(h.fleetCommandAction('relief-tender',e.id).ok);
    play(h,1);assert.equal(h.fleet[0].rescue,null);
  }
});
test('XY15 fresh Derelict skiff can earn mail without a fleet or freight contract',()=>{
  const g=newDerelictGame({seed:421,tiered:true,pacing:'long'});
  assert.ok(g.dispatchAction('book','arclight-yard').ok);
  assert.ok(g.travel('arclight-yard').ok);play(g,2);
  assert.equal(g.ship.location,'arclight-yard');assert.equal(g.comms.fees,1655);
});
test('XY16 an undeliverable order expires without changing captain instructions',()=>{
  const g=dispatchFixture(),e=g.fleet[0];
  e.ship.compartments.bridge=10;
  g.setFleetOrder(e.id,'hold','false');g.day+=21;Radio42.processMail(g);
  assert.equal(e.orders.hold,true);assert.equal(g.comms.packets.length,0);
  assert.match(g.comms.inbox[0].message,/Undeliverable/);
});

test('XY17 a captain acts on a dispatch at the destination even before its receipt reaches the sender',()=>{
  const g=dispatchFixture('vesta-ring'),e=g.fleet[0];
  assert.ok(g.fleetCommandAction('ship-dispatch',e.id,'new-canaan','hold').ok);
  play(g,2);assert.equal(e.orders.hold,true);
  play(g,1);assert.equal(e.ship.travelPlan.to,'new-canaan');
  assert.ok(g.comms.packets.some(p=>p.kind==='report'&&p.message.includes('acknowledged')));
  assert.ok(!g.comms.inbox.some(r=>r.message.includes('acknowledged')));
});

import * as SignalRaids from '../src/engine/SignalRaids.js';

function copiedOrder(seed=24){
  const g=newFleetCommandGame({shipCount:2,hulls:['mule'],seed});
  g.dispatchAction('enable');
  g.fleet[0].ship.location='vesta-ring';
  assert.ok(g.setFleetOrder('FS-1','hold','false').ok);
  play(g,1);
  return g;
}
function rivalFlight(){
  const g=newDemandGame({seed:1});
  g.dispatchAction('enable');
  assert.ok(g.passDemandTender('vesta').ok);
  g.ship.location='vesta-ring';
  const card=SignalRaids.view(g).available.find(c=>c.key.startsWith('ship-vesta'));
  assert.ok(card);
  assert.ok(g.dispatchAction('intel-scan',card.key).ok);
  assert.ok(g.dispatchAction('stop').ok);
  assert.equal(g.comms.witness,null);
  assert.equal(g.watch.lead.id,'marrow');
  return g;
}

test('ZV1 the original order continues to its captain after being copied and the vault is charged once',()=>{
  const g=copiedOrder(),t=g.watch.threats[0];
  assert.equal(t.source,'order #1');assert.equal(t.due,3);
  assert.ok(g.comms.packets.some(p=>p.id===1&&p.checked));
  const h=roundTrip(g),r=h.firmBooks[t.id],cash=r.cash;
  play(h,1);
  assert.equal(h.watch.stats.losses,12000);
  assert.equal(r.cash,cash-500+12000);
  assert.equal(h.watch.threats.length,0);
  play(h,1);assert.equal(h.fleet[0].orders.hold,false);
  assert.equal(h.watch.stats.losses,12000);
});
test('ZV2 respond after a leak, guard once or relocate the vault to a different port',()=>{
  for(const move of [true,false]){
    const g=copiedOrder(),cash=g.company.cash;
    if(move){
      assert.ok(!g.dispatchAction('intel-move').ok);
      g.ship.location='arclight-yard';
      assert.ok(g.dispatchAction('intel-move').ok);
      assert.equal(g.watch.port,g.ship.location);
    }else{
      assert.ok(g.dispatchAction('intel-guard','1').ok);
      assert.ok(!g.dispatchAction('intel-guard','1').ok);
    }
    assert.equal(cash-g.company.cash,move?1200:850);
    const h=roundTrip(g);play(h,1);assert.equal(h.watch.stats.losses,0);
  }
});
test('ZV3 a copied vault docket cannot take more than the cash still exposed, a defence can win',()=>{
  const g=copiedOrder();g.company.cash=1000;g.day++;SignalRaids.day(g);
  assert.equal(g.company.cash,880);
  const h=copiedOrder(5);assert.ok(h.watch.threats.length);
  play(h,1);assert.equal(h.watch.stats.stops,1);assert.equal(h.watch.stats.losses,0);
});
test('ZV4 standard, covered and sealed versions of the same real freight arrival settle differently',()=>{
  for(const policy of ['open','seal','guard']){
    const g=newTestGame({seed:24});g.dispatchAction('enable');
    if(policy==='seal')assert.ok(g.dispatchAction('intel-seal').ok);
    assert.ok(g.acceptContract('CT-2').ok);
    assert.equal(g.watch.threats.length,policy==='seal'?0:1);
    if(policy==='guard')assert.ok(g.dispatchAction('intel-guard','1').ok);
    const h=roundTrip(g);play(h,10);
    assert.equal(h.watch.stats.lostLoads,policy==='open'?1:0);
    assert.equal(h.stats.missionsSucceeded,policy==='open'?0:1);
    assert.equal(h.stats.missionsPartial,policy==='open'?1:0);
    assert.equal(h.watch.threats.length,0);
  }
});
test('ZV5 a cancelled packet never exposes its office and active service cannot be double billed',()=>{
  const g=dispatchFixture('vesta-ring');
  g.setFleetOrder('FS-1','hold','false');g.comms.packets[0].cancelled=true;
  Radio42.processMail(g);assert.equal(g.watch.serial,1);
  assert.ok(g.dispatchAction('intel-seal').ok);assert.ok(!g.dispatchAction('intel-seal').ok);
  g.day+=28;assert.equal(SignalRaids.view(g).secure,false);
});
test('ZV6 copied carrier manifest seizes actual parts, settles Marrow loss and cannot be replayed',()=>{
  const g=roundTrip(rivalFlight());
  assert.ok(g.dispatchAction('intel-shipment').ok);
  assert.equal(g.watch.stats.goods,40);assert.equal(g.market.hold.parts.qty,40);
  assert.equal(g.demand.vesta.tender,null);assert.equal(g.demand.vesta.receipt.units,0);
  assert.equal(g.demand.vesta.receipt.result,'lost');
  assert.ok(g.demand.vesta.receipt.carrierNet<0);
  const h=roundTrip(g);assert.equal(h.market.hold.parts.qty,40);
  assert.ok(!h.dispatchAction('intel-shipment').ok);
  assert.equal(h.watch.lead,null);assert.ok(h.comms.witness);
});
test('ZV7 player vault raid draws from the live carrier account, never from the regional board',()=>{
  const g=rivalFlight(),v=SignalRaids.view(g);
  g.ship.location=v.lead.vault;
  const cash=g.company.cash,board=structuredClone(g.boardFunds),n=g.demand.vesta.accounts.primary;
  g.rng.int=()=>1;
  assert.ok(g.dispatchAction('intel-vault').ok);
  assert.equal(g.demand.vesta.accounts.primary,n-v.lead.balance);
  assert.equal(g.company.cash,cash-500+v.lead.balance);
  assert.deepEqual(g.boardFunds,board);
  assert.ok(g.demand.vesta.tender);assert.equal(g.watch.lead,null);
});
test('ZV8 a lost opportunity or a repelled raid cannot pay for stale information',()=>{
  const g=rivalFlight();
  g.day=g.demand.vesta.tender.due;
  assert.ok(!g.dispatchAction('intel-shipment').ok);
  g.ship.location=SignalRaids.view(g).lead.vault;g.rng.int=()=>100;
  const cash=g.company.cash;
  assert.ok(g.dispatchAction('intel-vault').ok);
  assert.equal(g.company.cash,cash-500);assert.equal(g.watch.lead,null);
  assert.ok(g.comms.witness);assert.ok(g.watch.contacts.length);
});
test('ZV9 branch funds leave the actual ledger and either clear or reach the raider, never both',()=>{
  for(const raid of [true,false]){
    const g=dispatchFixture(),r=g.firmBooks['canaan-mutual'],before=r.cash;
    SignalRaids.openWeek(g);
    const q=g.watch.runs.find(x=>x.firm==='canaan-mutual');
    assert.equal(r.cash,before-q.amount);
    SignalRaids.openWeek(g);assert.equal(r.cash,before-q.amount);
    if(raid){
      g.rng.int=()=>1;
      assert.ok(g.dispatchAction('intel-scan','float-canaan-mutual-1').ok);
      assert.ok(g.dispatchAction('stop').ok);
      g.ship.location=q.to;assert.ok(g.dispatchAction('intel-shipment').ok);
      assert.equal(g.watch.stats.stolen,q.amount);
    }
    g.day=q.due;SignalRaids.day(g);SignalRaids.day(g);
    assert.equal(r.cash,before-(raid?q.amount:0));
  }
});
test('ZV10 failed copying costs money and raises a witness, stale and unfunded actions are rejected',()=>{
  const g=dispatchFixture();SignalRaids.openWeek(g);
  const k='float-canaan-mutual-1';g.rng.int=()=>100;
  assert.ok(!g.dispatchAction('intel-scan','forged-id').ok);
  const cash=g.company.cash;
  assert.ok(g.dispatchAction('intel-scan',k).ok);
  assert.equal(g.company.cash,cash-500);assert.equal(g.watch.lead,null);assert.ok(g.comms.witness);
  assert.ok(!g.dispatchAction('intel-scan',k).ok);
  g.company.cash=0;assert.ok(!g.dispatchAction('intel-seal').ok);
});
test('ZV11 legacy snapshots and damaged security ledgers discard invalid or duplicate records',()=>{
  const g=copiedOrder(),save=g.toSave();
  delete save.watch;assert.equal(GameSession.fromSave(save).watch.threats.length,0);
  const broken=g.toSave();
  broken.watch.port='__proto__';broken.watch.runs.push(null,broken.watch.runs[0],{firm:'constructor',amount:1e20});
  broken.watch.threats.push({...broken.watch.threats[0]},null);
  broken.watch.lead={id:'__proto__',limit:12000};
  const h=GameSession.fromSave(broken);
  assert.equal(h.watch.threats.length,1);
  assert.equal(h.watch.runs.length,g.watch.runs.length);
  assert.equal(h.watch.lead,null);assert.deepEqual(SignalRaids.problems(h),[]);
});

test('ZV12 abandoning the shipment destroys its lead without creating a later phantom loss',()=>{
  const g=newTestGame({seed:24});g.dispatchAction('enable');
  assert.ok(g.acceptContract('CT-2').ok);assert.equal(g.watch.threats.length,1);
  assert.ok(g.abandonContract().ok);
  assert.equal(g.watch.threats.length,0);assert.equal(g.watch.traffic.length,0);
  play(g,10);assert.equal(g.watch.stats.lostLoads,0);
});
test('ZV13 a sponsor buyback uses only unused escrow on a funded haul',()=>{
  const g=newTestGame({seed:24});g.setupChoices.tiered=true;g.dispatchAction('enable');
  assert.ok(g.acceptContract('CT-2').ok);
  const c=g.ship.activeContract,amount=c.boardHold,id=g.watch.threats[0].id;
  const cash=g.firmBooks[id].cash;
  assert.equal(SignalRaids.arrival(g,g.ship,c,'SUCCESS'),'PARTIAL');
  const spent=g.watch.stats.buybacks;
  assert.ok(spent>0&&c.boardHold>=c.advance&&c.boardHold>=Math.floor(amount*.65));
  assert.equal(amount-c.boardHold,spent);
  assert.equal(g.firmBooks[id].cash,cash+spent-500);
});
test('ZV14 a remote freighter exposes its own manifest and receives protection after reload',()=>{
  const g=newFleetCommandGame({shipCount:2,hulls:['mule'],seed:24});
  g.dispatchAction('enable');assert.ok(g.setFleetOrder('FS-1','hold','false').ok);
  play(g,1);
  const h=roundTrip(g);
  assert.equal(h.watch.threats[0].ship,'FS-1');
  assert.ok(h.dispatchAction('intel-guard','1').ok);
  play(h,4);assert.equal(h.watch.stats.copies,1);assert.equal(h.watch.stats.lostLoads,0);
});
test('ZV15 company losses are bounded by the original docket even if cash rises before an attack',()=>{
  const g=copiedOrder();g.watch.threats[0].limit=500;g.day++;SignalRaids.day(g);
  assert.equal(g.watch.stats.losses,500);
});

test('ZV16 paid guards can lose the trail and cannot keep retrying after a reload',()=>{
  const g=copiedOrder(43);assert.ok(g.dispatchAction('intel-guard','1').ok);
  const h=roundTrip(g);assert.ok(h.watch.threats[0].guarded);
  assert.ok(!h.dispatchAction('intel-guard','1').ok);
  play(h,1);assert.equal(h.watch.stats.losses,12000);
});
function forgeSetup(){
  const s=newTestGame();
  s.company.cash=350000;
  const c=s.company.crew[1];
  for(let d=1;d<=350;d++){
    s.day=d;
    payCurrentWages(s,[{person:c,wage:500}]);
  }
  s.day=364;
  Employment.labourDay(s);
  c.life.aim='command';
  Forge.day(s);
  assert.equal(Forge.applications(s).length,1);
  return s;
}
function startForge(invest=true){
  const s=forgeSetup();
  const a=Forge.applications(s)[0];
  assert.ok(s.forgeAction(invest?'back':'release',a.key).ok);
  for(let i=0;i<2;i++){s.day++;Forge.day(s);}
  assert.ok(s.forge.firms[0].offer);
  return roundTrip(s);
}
test('XZ1 Forge savings reflect actual paid wages, partial payroll, arrears and no double credit',()=>{
  const s=newTestGame(),c=s.company.crew[1];
  s.company.cash=19;
  payCurrentWages(s,[{person:c,wage:100}]);
  assert.equal(c.forgeAccount.saved,4);
  assert.equal(c.wageArrears.owed,81);
  s.company.cash=200;
  repayCrew(s,100);
  repayCrew(s,100);
  assert.deepEqual(c.forgeAccount,{paid:100,saved:25,used:0,days:1,last:1});
  assert.deepEqual(roundTrip(s).company.crew[1].forgeAccount,c.forgeAccount);
});

test('XZ2 a paid hand buys a financed ship and becomes an owner with the same identity, once',()=>{
  const g=forgeSetup();
  const s=roundTrip(g);
  const [a]=Forge.applications(s),cash=s.company.cash;
  assert.equal(a.saved,43750);
  assert.ok(s.forgeAction('back',a.key).ok);
  const f=s.forge.firms[0];
  assert.equal(s.company.cash,cash-a.stake);
  assert.equal(f.share,25);
  assert.equal(f.debt+a.down,f.price);
  assert.equal(Forge.capital(s),FORGE.loanFund-f.debt);
  assert.equal(a.c.forgeAccount.saved,43750-a.capital+a.stake);
  assert.ok(!s.company.crew.includes(a.c));
  assert.equal(s.crewDepartures.cases[0].person,a.c);
  assert.ok(!s.rehireCrew(f.id,'flagship').ok);
  assert.ok(!s.forgeAction('back',a.key).ok);
  assert.deepEqual(roundTrip(s).forge,s.forge);
  assert.deepEqual(Forge.problems(s),[]);
});

test('XZ3 the owner can launch independently after notice, then sell new shares at a current price',()=>{
  const s=forgeSetup(),[a]=Forge.applications(s);
  s.day=a.due-1;Forge.day(s);
  assert.equal(s.forge.firms.length,0);
  s.day++;Forge.day(s);
  const [{f,price}]=Forge.view(s).firms;
  assert.equal(f.share,0);
  const cash=f.cash;
  assert.ok(!s.forgeAction('invest',f.id+'|1').ok);
  assert.ok(s.forgeAction('invest',f.id+'|'+price).ok);
  assert.equal(f.cash,cash+price);
  assert.equal(f.share,25);
  assert.ok(!s.forgeAction('invest',f.id+'|'+price).ok);
  assert.deepEqual(Forge.problems(roundTrip(s)),[]);
});

test('XZ4 contract, travel, short staffing and insufficient cash each prevent a launch',()=>{
  const s=forgeSetup(),[a]=Forge.applications(s);
  a.c.employment={end:s.day+365};
  assert.ok(!s.forgeAction('back',a.key).ok);
  delete a.c.employment;
  s.ship.travelPlan={to:'arclight-yard'};
  assert.ok(!s.forgeAction('back',a.key).ok);
  s.ship.travelPlan=null;
  const other=s.company.crew.pop();
  assert.ok(!s.forgeAction('back',a.key).ok);
  s.company.crew.push(other);
  s.company.cash=a.stake-1;
  assert.ok(!s.forgeAction('back',a.key).ok);
  assert.equal(s.company.crew.length,4);
  assert.equal(s.forge.firms.length,0);
});

test('XZ5 hiring reserves the buyer budget and loads real stock, with profit or loss across reloads',()=>{
  const cases=new Set();
  for(let seed=1;seed<30&&cases.size<2;seed++){
    let s=startForge();
    s.rng.seed=seed;
    let f=s.forge.firms[0];
    const q=f.offer,key=f.id+'|'+q.id;
    const cash=s.company.cash,stock=s.market.stations[q.origin][q.good].stock;
    const buyer=s.boardFunding(q).cash;
    assert.ok(s.forgeAction('hire',key).ok);
    assert.equal(s.boardFunding(q).cash,buyer-q.payout);
    assert.equal(s.company.cash,cash-q.fee);
    assert.equal(s.market.stations[q.origin][q.good].stock,stock-q.cargoUnits);
    assert.ok(!s.forgeAction('hire',key).ok);
    assert.ok(!s.acceptContract(q.id).ok);
    assert.ok(!s.ship.travelPlan);
    s=roundTrip(s);f=s.forge.firms[0];
    const dest=s.market.stations[q.destination][q.good].stock;
    assert.ok(f.run.hire);
    while(f.run){s.day++;Forge.day(s);}
    cases.add(f.won);
    assert.equal(s.market.stations[q.destination][q.good].stock,dest+q.cargoUnits*f.won);
    assert.equal(f.brokerNet,q.payout*f.won-q.fee);
    assert.equal(s.company.cash,cash+f.brokerNet);
    assert.deepEqual(Forge.problems(s),[]);
  }
  assert.equal(cases.size,2);
});

test('XZ6 a direct bid launches the flagship and excludes the other carrier',()=>{
  let s=startForge();
  const f=s.forge.firms[0],q=f.offer;
  const price=Forge.tender(s,q.id).payout;
  const source=s.market.stations[q.origin][q.good].stock;
  assert.ok(s.forgeAction('bid',f.id+'|'+q.id).ok);
  assert.equal(s.ship.activeContract.id,q.id);
  assert.equal(s.ship.activeContract.boardHold,price);
  assert.equal(f.beaten,1);
  assert.equal(s.market.stations[q.origin][q.good].stock,source-q.cargoUnits);
  assert.ok(!s.forgeAction('hire',f.id+'|'+q.id).ok);
  s=roundTrip(s);
  assert.equal(s.ship.activeContract.id,q.id);
  const integer=s.rng.int.bind(s.rng);
  s.ship.travelPlan.points.forEach(p=>p.truth='quiet');
  s.rng.int=(min,max)=>min===1&&max===100?1:integer(min,max);
  play(s,s.ship.travelPlan.daysRemaining);
  assert.ok(s.forge.events.some(e=>e.message.includes('Your Forge shipment delivered '+q.cargoUnits)));
  assert.ok(!s.ship.activeContract);
});

test('XZ7 direct carrier work wins the ignored offer and the player gets no brokerage receipt',()=>{
  const s=startForge(false),f=s.forge.firms[0],q=f.offer,cash=s.company.cash;
  while(s.day<q.expiryDay){s.day++;Forge.day(s);}
  assert.equal(f.offer,null);
  assert.equal(f.run.id,q.id);
  assert.equal(f.run.hire,false);
  assert.equal(s.company.cash,cash);
  assert.equal(f.brokered,0);
});

test('XZ8 a dry freight fund or empty dock refuses a subcontract before touching cash',()=>{
  for(const dry of [false,true]){
    const s=startForge(),f=s.forge.firms[0],q=f.offer,cash=s.company.cash;
    if(dry)s.boardFunds[s.boardFunding(q).key]={balance:1,day:s.day};
    else s.market.stations[q.origin][q.good].stock=0;
    assert.ok(!s.forgeAction('hire',f.id+'|'+q.id).ok);
    assert.equal(s.company.cash,cash);
    assert.ok(!f.run);
  }
});

test('XZ9 dividends come from profits, loan repayments replenish the fund, missed bills can end the firm',()=>{
  const s=startForge(),f=s.forge.firms[0];
  assert.ok(s.forgeAction('hire',f.id+'|'+f.offer.id).ok);
  const before=Forge.capital(s);
  while(s.day<f.opened+28){s.day++;Forge.day(s);}
  assert.ok(f.financing>0&&Forge.capital(s)>before);
  assert.ok(f.dividends>0&&f.dividends<=f.distributions/4);
  assert.equal(roundTrip(s).crewDepartures.cases[0].person.forgeAccount.draws,f.distributions-f.dividends);
  assert.deepEqual(Forge.problems(s),[]);
  const failed=startForge(),b=failed.forge.firms[0];
  for(const station of Object.values(failed.market.stations))for(const good of FORGE.cargo)station[good].stock=0;
  for(let i=0;i<160&&!b.closed;i++){failed.day++;Forge.day(failed);}
  assert.ok(b.closed&&b.dividends===0);
  assert.ok(Forge.capital(failed)<FORGE.loanFund);
  const loaded=roundTrip(failed);
  assert.equal(loaded.crewDepartures.cases[0].outcome,'moved');
  assert.deepEqual(Forge.problems(loaded),[]);
});

test('XZ10 migrate old loan names, keep debt-free starts and reject corrupt savings and duplicate firms',()=>{
  const g=startForge(),snap=g.toSave();
  snap.loan.lender='Canaan Mutual';
  snap.forge.firms.push(snap.forge.firms[0]);
  snap.company.crew[1].forgeAccount={paid:1,saved:9000};
  const loaded=GameSession.fromSave(snap);
  assert.equal(loaded.loan.lender,'The Forge');
  assert.equal(loaded.forge.firms.length,1);
  assert.ok(!loaded.company.crew[1].forgeAccount);
  const legacy=newTestGame().toSave();
  delete legacy.forge;
  assert.deepEqual(GameSession.fromSave(legacy).forge,{firms:[],events:[]});
  const start=newDerelictGame({seed:14});
  assert.equal(roundTrip(start).loan.lender,start.loan.lender);
});

function requestGame(fleet=false,aim='home'){
  const g=fleet?newFleetCommandGame({shipCount:2,hulls:['mule']}):newTestGame();
  g.day=28;
  Employment.labourDay(g);
  g.company.crew[1].life.aim=aim;
  return g;
}
function riskyJob(){
  const g=newTestGame(),j=g.contractBoard.contracts[0];
  j.risk=95;
  return {g,j};
}
test('XQ1 paid leave moves a real hand off watch and restores a vacant post and memory after reload',()=>{
  let s=requestGame();
  const c=s.company.crew[1];
  assert.ok(s.setPost(1,'medic').ok);
  const post=c.post,total=s.getCashProjection(7).rows[0].wages;
  assert.ok(total>0);
  Requests.requestsDay(s);
  const [a]=Requests.queue(s);
  assert.equal(a.q.kind,'leave');
  assert.ok(s.answerRequest(a.key,'grant').ok);
  assert.equal(s.activeCrew().includes(c),false);
  assert.equal(s.shoreLeave[0].person,c);
  assert.equal(s.getCashProjection(7).rows[0].wages,total);
  assert.equal(s.company.crew.length,3);
  assert.ok(!s.answerRequest(a.key,'grant').ok);
  s=roundTrip(s);
  assert.equal(s.shoreLeave[0].person.personnelId,c.personnelId);
  assert.ok(s.formerCrewNames().includes(c.name));
  play(s,6);
  assert.equal(s.shoreLeave.length,1);
  play(s,1);
  assert.equal(s.shoreLeave.length,0);
  const back=s.company.crew.find(x=>x.name===c.name);
  assert.equal(back.post,post);
  assert.equal(back.requestLog[0].answer,'grant');
  assert.deepEqual(Requests.requestProblems(s),[]);
});

test('XQ2 family leave waits for home, allows one extension and needs a local ship with a spare bunk',()=>{
  let s=requestGame(true);
  s.ship.location='arclight-yard';
  Requests.requestsDay(s);
  const [a]=Requests.queue(s);
  assert.ok(!s.answerRequest(a.key,'grant').ok);
  assert.ok(s.answerRequest(a.key,'later').ok);
  assert.ok(!s.answerRequest(a.key,'later').ok);
  s=roundTrip(s);
  assert.equal(Requests.queue(s)[0].q.due,70);
  s.ship.location='new-canaan';
  assert.ok(s.answerRequest(a.key,'grant').ok);
  const id=s.shoreLeave[0].person.personnelId;
  s.ship.location='arclight-yard';
  const other=s.fleet[0];
  assert.ok(!s.collectCrew(id,other.id).ok);
  s.day+=7;
  Requests.requestsDay(s);
  assert.ok(!s.collectCrew(id,'flagship').ok);
  assert.ok(s.collectCrew(id,other.id).ok);
  assert.equal(s.shoreLeave.length,0);
  assert.equal(other.crew.at(-1).personnelId,id);
  assert.ok(!s.collectCrew(id,other.id).ok);
});

test('XQ3 promotion protects an incumbent, recognises manual appointment and never rewards twice',()=>{
  const s=requestGame(false,'command'),c=s.company.crew[1];
  Requests.requestsDay(s);
  const [a]=Requests.queue(s);
  assert.equal(a.q.post,'executive');
  const before=c.loyalty;
  assert.ok(s.setPost(2,'executive').ok);
  assert.ok(!s.answerRequest(a.key,'grant').ok);
  assert.equal(s.company.crew[2].post,'executive');
  s.setPost(2,null);
  assert.ok(s.setPost(1,'executive').ok);
  assert.equal(c.loyalty,before+5);
  assert.equal(c.request,undefined);
  assert.ok(!s.answerRequest(a.key,'grant').ok);
  assert.equal(roundTrip(s).company.crew[1].requestLog.length,1);
});

test('XQ4 friends request transfer to a real ship, follow the name change and keep their service file',()=>{
  const s=requestGame(true,'command');
  const c=s.company.crew[1],r=s.fleet[0],friend=r.crew[1];
  for(const p of [c,friend])Object.assign(p,{riskTolerance:40,discipline:60,traits:[]});
  for(let i=0;i<3;i++)recordCrewRelations(s,[c,friend],'SUCCESS','Survey');
  Requests.requestsDay(s);
  const [a]=Requests.queue(s);
  assert.equal(a.q.kind,'transfer');
  assert.ok(a.q.reason.includes(friend.name));
  r.ship.location='arclight-yard';
  assert.ok(!s.answerRequest(a.key,'grant').ok);
  r.ship.location=s.ship.location;
  assert.ok(s.renameCrew('flagship',1,'Tal Bell').ok);
  assert.ok(s.answerRequest(a.key,'grant').ok);
  assert.equal(r.crew.at(-1),c);
  assert.equal(c.name,'Tal Bell');
  assert.equal(c.requestLog[0].answer,'grant');
  assert.ok(Life.lifeView(s,c).ties.some(t=>t.together&&t.other===friend));
});

test('XQ5 declines and silence affect loyalty differently and a closed request cannot be replayed',()=>{
  for(const decline of [false,true]){
    const s=requestGame(),c=s.company.crew[1],start=c.loyalty;
    Requests.requestsDay(s);
    const [a]=Requests.queue(s);
    if(decline)s.answerRequest(a.key,'decline');
    else {s.day=a.q.due;Requests.requestsDay(s);}
    assert.equal(c.request,undefined);
    assert.equal(c.loyalty,start-(decline?3:5));
    assert.equal(roundTrip(s).company.crew[1].requestLog[0].answer,decline?'decline':'ignored');
    assert.ok(!s.answerRequest(a.key,'grant').ok);
  }
});

test('XQ6 danger review is free and nonbinding, the hazard bonus charges once and a reload preserves clearance',()=>{
  const {g,j}=riskyJob();
  const cash=g.company.cash;
  assert.ok(g.acceptContract(j.id).objection);
  assert.equal(g.company.cash,cash);
  assert.ok(!g.ship.travelPlan&&!g.ship.activeContract);
  assert.ok(g.findPostedContract(j.id));
  const [a]=Requests.queue(g);
  g.company.cash=0;
  assert.ok(!g.answerRequest(a.key,'bonus').ok);
  g.company.cash=cash;
  assert.ok(g.answerRequest(a.key,'bonus').ok);
  assert.equal(g.company.cash,cash-a.bonus);
  assert.ok(!g.answerRequest(a.key,'bonus').ok);
  const s=roundTrip(g);
  assert.ok(s.acceptContract(j.id).ok);
  assert.equal(s.ship.activeContract.id,j.id);
});

test('XQ7 backing an objection rules out hazardous work while ordinary work remains available',()=>{
  const {g,j}=riskyJob();
  assert.ok(g.acceptContract(j.id).objection);
  const [a]=Requests.queue(g);
  assert.ok(g.answerRequest(a.key,'standDown').ok);
  assert.match(g.getContractBlocker(j),/civilian/);
  j.risk=30;
  assert.ok(g.acceptContract(j.id).ok);
});

test('XQ8 repeating an unsafe order is refused after the first clearance expires',()=>{
  const {g,j}=riskyJob();
  j.expiryDay=18;
  assert.ok(g.acceptContract(j.id).objection);
  const [a]=Requests.queue(g);
  assert.ok(g.answerRequest(a.key,'insist').ok);
  g.day+=7;
  assert.ok(g.acceptContract(j.id).objection);
  const [second]=Requests.queue(g);
  assert.ok(second.firm);
  assert.ok(!g.answerRequest(second.key,'insist').ok);
  assert.ok(g.answerRequest(second.key,'standDown').ok);
});

test('XQ9 remote dispatch pauses before fuel or payment and launches after the owner responds',()=>{
  const {g,entry,contract,trainee}=trainingAssignmentGame();
  trainee.riskTolerance=0;
  contract.risk=79;
  contract.payout=49900;
  assert.ok(g.setFleetOrder(entry.id,'risk','bold').ok);
  const before=g.company.cash,fuel=entry.ship.fuel;
  assert.ok(g.getShipJobOffers(entry.id).length);
  assert.ok(!g.fleetCommandAction('ship-job',entry.id,contract.id).ok);
  assert.equal(entry.ship.fuel,fuel);
  assert.equal(g.company.cash,before);
  const [a]=Requests.queue(g);
  assert.equal(a.r.id,entry.id);
  assert.ok(g.answerRequest(a.key,'bonus').ok);
  assert.ok(g.fleetCommandAction('ship-job',entry.id,contract.id).ok);
  assert.ok(entry.ship.travelPlan);
});

test('XQ10 missing and malformed leave or request data cannot duplicate personnel',()=>{
  const s=requestGame();
  Requests.requestsDay(s);
  const snapshot=s.toSave();
  snapshot.company.crew[1].request.due=999999;
  snapshot.company.crew[1].requestLog=[null,{day:-1}];
  snapshot.shoreLeave=[{person:snapshot.company.crew[1],from:'flagship',port:'new-canaan',start:28,pay:100},null];
  const loaded=GameSession.fromSave(snapshot);
  assert.equal(Requests.queue(loaded).length,0);
  assert.deepEqual(loaded.shoreLeave,[]);
  delete snapshot.shoreLeave;
  snapshot.gameVersion='v3.7.39';
  assert.deepEqual(GameSession.fromSave(snapshot).shoreLeave,[]);
});

test('XQ11 a command-ready hand can request and take a real captain vacancy',()=>{
  const g=requestGame(true,'command'), c=g.company.crew[1],r=g.fleet[0];
  r.ship.captain.setCaptainStatus(false);
  r.ship.captain=null;
  c.attributes.command=80;
  c.career={...c.career,watches:20,commandJobs:10,reliability:85};
  Requests.requestsDay(g);
  const [a]=Requests.queue(g);
  assert.equal(a.q.post,'captain');
  assert.ok(g.answerRequest(a.key,'grant').ok);
  assert.equal(r.ship.captain,c);
  assert.ok(!g.company.crew.includes(c));
  assert.equal(roundTrip(g).fleet[0].ship.captain.requestLog[0].answer,'grant');
});

test('XQ12 an unpaid employee on leave can quit and retains both wage claim and memory',()=>{
  const s=requestGame();
  Requests.requestsDay(s);
  const [a]=Requests.queue(s);
  s.answerRequest(a.key,'grant');
  const {person}=s.shoreLeave[0];
  person.wageArrears={since:25,owed:850,notice:29};
  s.day=29;
  Requests.requestsDay(s);
  assert.equal(s.shoreLeave.length,0);
  assert.equal(s.wageClaims.at(-1).owed,850);
  assert.equal(s.crewDepartures.cases[0].reason,'arrears');
  const c=roundTrip(s).crewDepartures.cases[0].person;
  assert.equal(c.requestLog[0].answer,'grant');
  assert.equal(c.personnelId,person.personnelId);
});

test('XQ13 unanswered objections expire without accepting work and the crew takes safe duty',()=>{
  const {g,j}=riskyJob();
  assert.ok(g.acceptContract(j.id).objection);
  const s=roundTrip(g);
  const [a]=Requests.queue(s);
  s.day=a.q.due;
  Requests.requestsDay(s);
  assert.ok(!a.c.objection);
  assert.equal(a.c.requestLog[0].answer,'ignored');
  assert.equal(a.c.civilDutiesThrough,s.day+6);
  assert.ok(!s.ship.activeContract);
  assert.ok(!s.answerRequest(a.key,'bonus').ok);
});

test('XQ14 an existing safety agreement prevents even the first dangerous job review',()=>{
  const {g,j}=riskyJob();
  g.company.crew[1].civilDutiesThrough=g.day+5;
  assert.match(g.acceptContract(j.id).message,/civilian/);
  assert.deepEqual(Requests.queue(g),[]);
});

function socialDeparture(kin=true){
 const g=newTestGame();
 const c=g.company.crew[1],q=Life.familyCandidate(g,c,g.ship);
 if(kin)assert.ok(g.recruitFamily({id:'flagship',index:1,target:'flagship',seed:q.seed}).ok);
 const d=g.company.crew.at(-1);
 if(!kin){
  c.riskTolerance=d.riskTolerance=40;
  c.discipline=d.discipline=60;
  c.traits=d.traits=[];
  for(let i=0;i<3;i++)recordCrewRelations(g,[c,d],'SUCCESS','Survey');
 }
 Object.assign(d,{wage:kin?140:95,baseWage:kin?140:95,morale:60,loyalty:50});
 g.day=168;
 Object.assign(c,{wage:80,baseWage:80,morale:50,loyalty:44});
 Employment.labourDay(g);
 assert.ok(c.outsideOffer);
 g.offerSalary('flagship',1,0,0,true);
 g.finishFlagshipDepartures();
 return g;
}


test('XK1 a fresh partner can introduce a real relative once, with pay, saved identity and a persistent relationship',()=>{
  let s=newDerelictGame({seed:39039,tiered:true,pacing:'long'});
  const c=s.company.crew[1];
  const rng=s.rng.state, before=s.company.cash;
  const q=Life.familyCandidate(s,c,s.ship);
  const alternate=newDerelictGame({seed:39040,tiered:true,pacing:'long'});
  assert.notEqual(q.seed,Life.familyCandidate(alternate,alternate.company.crew[1],alternate.ship).seed);
  const req={id:'flagship',index:1,target:'flagship',seed:q.seed};
  assert.equal(s.rng.state,rng);
  assert.equal(s.recruitFamily({...req,target:'missing'}).ok,false);
  assert.equal(s.recruitFamily({...req,seed:-1}).ok,false);
  assert.equal(s.company.cash,before);
  assert.ok(s.recruitFamily(req).ok);
  assert.equal(s.company.cash,before-q.fee);
  assert.equal(s.company.crew[2].species,c.species);
  assert.equal(s.company.crew[2].appearance.seed,q.person.appearance.seed);
  s=roundTrip(s);
  const [,a,b]=s.company.crew;
  assert.equal(Life.connection(s,a,b).family,true);
  assert.equal(Life.connection(s,b,a).family,true);
  assert.equal(s.recruitFamily(req).ok,false);
  assert.equal(Life.familyCandidate(s,b,s.ship),null);
  assert.ok(s.renameCrew('flagship',2,'River Finch').ok);
  assert.equal(Life.lifeView(s,a).ties[0].other.name,'River Finch');
  assert.equal(s.company.crew.length,3);
});

test('XK2 a cousin follows a funded referral at port, keeping both employment records and avoiding a cascade',()=>{
  let g=socialDeparture();
  play(g,6);
  assert.ok(!g.company.crew.at(-1).outsideOffer);
  play(g,1);
  g=roundTrip(g);
  const d=g.company.crew.at(-1),o=d.outsideOffer;
  const q=Employment.payReview(g,d);
  assert.equal(q.invite.label,'cousin');
  assert.equal(o.firm,'marrow');
  assert.equal(o.due,g.day+14);
  const balance=employerAccount(g,o.firm).cash;
  assert.ok(g.offerSalary('flagship',g.company.crew.length-1,0,0,true).ok);
  g.finishFlagshipDepartures();
  assert.equal(employerAccount(g,o.firm).cash,balance-7*o.rate);
  g=roundTrip(g);
  const [a,b]=g.crewDepartures.cases;
  assert.ok(b.invited);
  assert.equal(a.followed,b.id);
  assert.equal(a.employer,b.employer);
  assert.equal(Life.connection(g,a.person,b.person).label,'cousin');
  assert.ok(a.person.career.service.some(x=>x.detail.includes('Followed')));
});

test('XK3 friendship earned on three surveys can lead to a competing offer and retention',()=>{
  const s=socialDeparture(false);
  s.day+=7;
  Employment.labourDay(s);
  const c=s.company.crew.at(-1);
  const q=Employment.payReview(s,c);
  assert.equal(q.invite.label,'friend');
  assert.equal(q.invite.affinity,6);
  assert.ok(s.offerSalary('flagship',s.company.crew.length-1,q.ask,3).ok);
  assert.ok(!c.outsideOffer);
  s.day+=7;
  Employment.labourDay(s);
  assert.ok(!c.outsideOffer);
  assert.equal(Life.lifeView(s,c).ties[0].where,'Marrow Line Haulage');
});

test('XK4 paid terms, a strained family tie and employer insolvency each block a follow-on bid',()=>{
  for(const reason of ['term','rival','cash']){
    const g=socialDeparture(),c=g.company.crew.at(-1);
    const other=g.crewDepartures.cases[0].person;
    if(reason==='term')assert.ok(g.offerSalary('flagship',g.company.crew.length-1,360,2).ok);
    if(reason==='rival'){
      c.riskTolerance=10;other.riskTolerance=95;
      for(let i=0;i<2;i++)recordCrewRelations(g,[c,other],'FAILURE','Escort');
      assert.equal(Life.connection(g,c,other).close,false);
    }
    if(reason==='cash'){
      const {route,key}=COMPANY_CARRIERS.marrow;
      g.demand[route].accounts[key]=1;
    }
    g.day+=7;
    Employment.labourDay(g);
    assert.ok(!c.outsideOffer);
  }
});

test('XK5 if a sponsor returns first, their invitation lapses and the original crew can reunite',()=>{
  const g=socialDeparture();
  g.day+=7;
  Employment.labourDay(g);
  const c=g.company.crew.at(-1),r=g.crewDepartures.cases[0];
  assert.ok(c.outsideOffer);
  g.day=r.settled+28;
  g.ship.location=COMPANY_BY_ID.marrow.home;
  assert.ok(g.rehireCrew(r.id,'flagship').ok);
  g.finishFlagshipDepartures();
  assert.ok(!c.outsideOffer);
  assert.equal(g.company.crew.length,5);
  assert.ok(Life.lifeView(g,c).ties[0].together);
});

test('XK6 career progress affects fit, morale and the cost to keep a crew member',()=>{
  const s=newTestGame(),c=s.company.crew[1];
  s.day=112;
  c.life.aim='command';
  c.post=null;
  c.wage=110;
  const before=Employment.payReview(s,c);
  const morale=c.morale;
  Employment.labourDay(s);
  assert.equal(c.morale,morale-1);
  Employment.labourDay(s);
  assert.equal(c.morale,morale-1);
  c.post='executive';
  assert.ok(Life.lifeView(s,c).met);
  assert.ok(Employment.payReview(s,c).ask<before.ask);
  s.day+=28;
  Employment.labourDay(s);
  assert.equal(c.morale,morale);
  c.life.aim='study';
  assert.equal(Life.lifeView(s,c).met,false);
  c.education=[{day:s.day,key:'command',mode:'online',grade:77,gain:2}];
  assert.equal(Life.lifeView(s,c).met,true);
  s.day+=121;
  assert.equal(Life.lifeView(s,c).met,false);
});

test('XK7 home port preferences survive transfers, lapse and influence recruitment destination',()=>{
  const s=newTestGame(),c=s.company.crew[1];
  s.day=168;
  c.life={home:'vesta-ring',aim:'home',visit:1};
  Object.assign(c,{wage:80,baseWage:80,morale:50,loyalty:44});
  Employment.labourDay(s);
  assert.equal(COMPANY_BY_ID[c.outsideOffer.firm].home,'vesta-ring');
  s.ship.location='vesta-ring';
  Employment.labourDay(s);
  assert.equal(c.life.visit,s.day);
  assert.ok(Life.lifeView(s,c).met);
  s.ship.location='new-canaan';
  s.day+=43;
  assert.ok(!Life.lifeView(s,c).met);
});

test('XK8 invalid biography fields and old saves restore safely without inventing signed contracts',()=>{
  const raw=newTestGame().toSave();
  raw.gameVersion='v3.7.38';
  delete raw.company.crew[1].life;
  raw.company.crew[2].life={home:'__proto__',aim:'constructor',kin:-2,visit:Infinity};
  const s=GameSession.fromSave(raw);
  for(const c of s.company.crew.slice(1,3)){
    assert.ok(Life.lifeView(s,c).action);
    assert.ok(!c.life?.kin&&!c.employment);
  }
});

function employmentGame(){
  const s=newTestGame();
  s.day=168;
  Object.assign(s.company.crew[1],{wage:80,baseWage:80,morale:50,loyalty:44});
  Employment.labourDay(s);
  assert.equal(s.company.crew[1].outsideOffer.firm,'marrow');
  return s;
}
test('XN1 a five-year agreement rejects invalid rates and terms, pays via normal payroll and survives reload',()=>{
  const s=newTestGame(), c=s.company.crew[1], before=s.dailyWages,old=c.wage;
  for(const [w,y] of [[0,1],[400,0],[400,6],[400,2.5],[400.5,3],[2501,5],[Infinity,5]]){
    assert.equal(s.offerSalary('flagship',1,w,y).ok,false);
    assert.equal(c.wage,old);
  }
  assert.equal(s.offerSalary('flagship',0,300,1).ok,false);
  assert.equal(s.offerSalary('flagship',9,300,1).ok,false);
  const cash=s.company.cash;
  assert.ok(s.offerSalary('flagship',1,300,5).ok);
  assert.equal(s.company.cash,cash);
  assert.equal(s.dailyWages,before-old+300);
  const g=roundTrip(s);
  assert.deepEqual(g.company.crew[1].employment,{start:1,end:1826,years:5,rate:300});
  assert.equal(g.dailyWages,s.dailyWages);
  const wages=g.stats.lifetime.wages;
  play(g,1);
  assert.equal(g.stats.lifetime.wages-wages,before-old+300);
});
test('XN2 renewal starts exactly two years out, cannot shorten a term, and rolls into monthly pay',()=>{
  const s=newTestGame();
  assert.ok(s.offerSalary('flagship',1,300,5).ok);
  s.day=1095;
  assert.ok(!s.offerSalary('flagship',1,305,5).ok);
  s.day++;
  assert.ok(!s.offerSalary('flagship',1,305,1).ok);
  assert.ok(s.offerSalary('flagship',1,305,5).ok);
  const c=s.company.crew[1];
  assert.equal(c.employment.end,2921);
  s.day=2921;
  Employment.labourDay(s);
  assert.equal(Employment.payReview(s,c).open,false);
  assert.equal(s.crewDailyPay(c),305);
  assert.ok(s.company.crew.includes(c));
  assert.ok(s.offerSalary('flagship',1,320,1).ok);
});
test('XN3 a low counter leaves the request alive, a longer deal can retain a worker and clears both requests',()=>{
  const s=roundTrip(employmentGame()),c=s.company.crew[1];
  assert.match(s.employmentAlert(),/Mara/);
  c.raiseAsk={day:s.day,amount:155};
  const q=Employment.payReview(s,c);
  const best=Employment.minimum(q,5);
  assert.ok(best<Employment.minimum(q,1));
  assert.match(s.offerSalary('flagship',1,best-1,5).message,/counters/);
  assert.ok(c.outsideOffer&&c.raiseAsk);
  assert.equal(c.wage,80);
  assert.ok(s.offerSalary('flagship',1,best,5).ok);
  assert.ok(!c.raiseAsk&&!c.outsideOffer);
  assert.equal(c.wage,best);
  assert.equal(s.employmentAlert(),null);
});
test('XN4 unanswered competing offers wait for port, pay from the real carrier account once, preserve identity and allow return',()=>{
  const s=employmentGame(), c=s.company.crew[1],offer=c.outsideOffer;
  const seed=c.appearance.seed;
  const money=()=>employerAccount(s,'marrow').cash;
  const before=money();
  s.day=offer.due-1;
  assert.equal(portDeparture(s,c,s.ship),null);
  s.day++;
  assert.ok(!s.offerSalary('flagship',1,500,3).ok);
  assert.equal(portDeparture(s,c,{...s.ship,travelPlan:{to:'new-canaan'}}),null);
  assert.equal(money(),before);
  s.finishFlagshipDepartures();
  s.finishFlagshipDepartures();
  assert.equal(money(),before-offer.rate*7);
  assert.equal(s.company.crew.length,3);
  const g=roundTrip(s),r=g.crewDepartures.cases[0];
  assert.equal(r.employer,'marrow');
  assert.equal(r.person.appearance.seed,seed);
  assert.equal(r.person.wage,offer.rate);
  assert.equal(r.outcome,'placed');
  assert.ok(!r.person.outsideOffer&&!r.person.employment);
  g.ship.location=COMPANY_BY_ID.marrow.home;
  assert.ok(!g.rehireCrew(r.id,'flagship').ok);
  g.day+=28;
  assert.ok(g.rehireCrew(r.id,'flagship').ok);
  assert.equal(g.company.crew.at(-1).appearance.seed,seed);
  assert.equal(g.crewDepartures.cases[0].person,null);
});
test('XN5 a carrier that cannot pay withdraws even after the player releases the worker',()=>{
  const s=employmentGame();
  assert.ok(s.offerSalary('flagship',1,0,0,true).ok);
  const g=roundTrip(s);
  assert.ok(g.company.crew[1].outsideOffer.accepted);
  const {route,key}=COMPANY_CARRIERS.marrow;
  g.demand[route].accounts[key]=10;
  g.finishFlagshipDepartures();
  assert.equal(g.company.crew.length,4);
  assert.ok(!g.company.crew[1].outsideOffer);
  assert.equal(employerAccount(g,'marrow').cash,10);
});
test('XN6 poaching is atomic, independent of voyage RNG and subject to cash, location and vacancy checks',()=>{
  const s=newTestGame(), rng=s.rng.state;
  const r=s.getRivalStaff().find(x=>x.firm.id==='keelbridge');
  const offer={id:r.firm.id,token:r.token,wage:r.wage,years:4,target:'flagship'};
  const before=employerAccount(s,offer.id).cash,cash=s.company.cash;
  assert.equal(s.rng.state,rng);
  for(const changes of [{target:'missing'},{wage:r.wage-1},{years:6},{token:0}]){
    assert.ok(!s.poachStaff({...offer,...changes}).ok);
    assert.equal(s.company.cash,cash);
  }
  s.company.cash=r.fee+r.bonus-1;
  assert.ok(!s.poachStaff(offer).ok);
  assert.equal(employerAccount(s,offer.id).cash,before);
  s.company.cash=cash;
  assert.ok(s.poachStaff(offer).ok);
  const g=roundTrip(s);
  assert.equal(employerAccount(g,offer.id).cash,before+r.fee);
  assert.equal(g.company.cash,cash-r.fee-r.bonus);
  assert.equal(g.company.crew.at(-1).appearance.seed,r.c.appearance.seed);
  assert.equal(g.company.crew.at(-1).employment.years,4);
  assert.ok(!g.poachStaff(offer).ok);
  g.day+=90;
  assert.ok(g.getRivalStaff().some(x=>x.firm.id===offer.id&&x.token!==r.token));
  assert.ok(!g.poachStaff(offer).ok);
});

test('XN7 fleet captains and office employees keep their new salaries and pay scales still set a floor',()=>{
  const s=newFleetCommandGame({shipCount:2});
  const e=s.fleet[0],i=e.crew.indexOf(e.ship.captain);
  const cash=s.company.cash;
  assert.ok(s.offerSalary(e.id,i,600,5).ok);
  assert.equal(s.company.cash,cash);
  s.payScales.captain=700;
  assert.equal(s.crewDailyPay(e.ship.captain,e),700);
  const g=roundTrip(s);
  assert.equal(g.fleet[0].ship.captain.employment.rate,600);
  const {game}=newInstructorGame(),c=game.officeRoster().crew[1];
  const wages=game.officeDailyCosts,rate=game.crewDailyPay(c);
  assert.ok(game.offerSalary('office',1,500,2).ok);
  assert.equal(game.officeDailyCosts,wages+500-rate);
  assert.equal(roundTrip(game).officeRoster().crew[1].employment.rate,500);
});

test('XN8 old and corrupted contracts do not create phantom obligations or freeze recruiting',()=>{
  const raw=newTestGame().toSave();
  const [founder,c]=raw.company.crew;
  c.employment={start:1,years:6,end:2191,rate:1};
  c.outsideOffer={firm:'toString',day:1,due:15,rate:310};
  founder.outsideOffer={firm:'marrow',day:1,due:15,rate:310};
  raw.staffDesks={marrow:99999,'missing':12};
  const g=GameSession.fromSave(raw);
  assert.ok(!g.company.crew[1].employment&&!g.company.crew[1].outsideOffer&&!g.founder.outsideOffer);
  assert.deepEqual(g.staffDesks,{});
  delete raw.staffDesks;
  assert.ok(GameSession.fromSave(raw).getRivalStaff().length>0);
});

test('XN9 contract buyouts fall with remaining service and the quoted severance is charged once',()=>{
  const s=newTestGame(),c=s.company.crew[1];
  assert.ok(s.offerSalary('flagship',1,300,5).ok);
  assert.equal(s.severanceDays(c),18);
  s.day+=365*4;
  assert.equal(s.severanceDays(c),6);
  const cash=s.company.cash;
  assert.ok(s.dismissCrew(1).ok);
  assert.equal(s.company.cash,cash-1800);
  assert.ok(!s.crewDepartures.cases[0].person.employment);
});

test('XN10 new hires and signed people have protection from competing offers, not from wage arrears',()=>{
  const s=newTestGame();
  const c=s.company.crew[1];
  Object.assign(c,{wage:80,baseWage:80,morale:50,loyalty:44,joinedDay:110});
  s.day=168;
  Employment.labourDay(s);
  assert.ok(!c.outsideOffer);
  c.joinedDay=1;
  c.employment={start:1,years:1,rate:80,end:366};
  Employment.labourDay(s);
  assert.ok(!c.outsideOffer);
  c.wageArrears={notice:168,owed:160};
  assert.equal(portDeparture(s,c,s.ship),'arrears');
});

test('XN11 the wage counter responds to crew trust and employer reputation',()=>{
  const s=employmentGame(),c=s.company.crew[1];
  const low=Employment.payReview(s,c);
  c.morale=90;
  c.loyalty=90;
  s.reputation=92;
  const high=Employment.payReview(s,c);
  assert.ok(high.ask<low.ask);
  assert.ok(Employment.minimum(high,3)<Employment.minimum(low,3));
  const wage=s.getRivalStaff().find(r=>r.firm.id==='keelbridge').wage;
  s.reputation=2;
  assert.ok(s.getRivalStaff().find(r=>r.firm.id==='keelbridge').wage>wage);
});

test('XF1 20 skills across 11 departments persist through rename, migration and malformed saves',()=>{
  const s=newTestGame();
  assert.equal(Object.keys(Prof.SUBJECTS).length,20);
  assert.equal(Object.keys(Prof.DEPARTMENTS).length,11);
  const p=s.company.crew.at(-1), initial=structuredClone(p.profession);
  p.name='Skipper Blue';
  assert.deepEqual(roundTrip(s).company.crew.at(-1).profession,initial);
  const save=s.toSave();
  delete save.company.crew[0].profession;
  save.company.crew[1].profession.marks.surgery=400;
  save.company.crew[1].study={mode:'campus',key:'__proto__',start:50};
  const back=GameSession.fromSave(save);
  assert.ok(back.company.crew[0].profession.marks.medicine>=0);
  assert.ok(back.company.crew[1].profession.marks.surgery<=100);
  assert.ok(!back.company.crew[1].study);
  assert.deepEqual(fleetInvariants(back),[]);
});

test('XF2 doctor and scientist use their trades independently of engineering and navigation',()=>{
  const s=newTestGame(),c=s.company.crew[1];
  c.attributes.engineering=c.attributes.navigation=95;
  for(const [post,keys,effect] of [['medic',['medicine','surgery'],'healMult'],['science',['research','geology'],'scan']]){
    assert.ok(s.setPost(1,post).ok);
    for(const k of keys)c.profession.marks[k]=10;
    assert.deepEqual(Officers.officerEffects(c),{});
    const before=s.mod(effect);
    for(const k of keys)c.profession.marks[k]=90;
    assert.ok(s.mod(effect)>before);
    assert.ok(Officers.officerEffects(c)[effect]>0);
    c.injuredDays=1;
    assert.deepEqual(Officers.officerEffects(c),{});
    c.injuredDays=0;
  }
});

test('XF3 captain fills vacancies once, leaves player appointments intact on both ships',()=>{
  const s=newFleetCommandGame({shipCount:2,hulls:['mule']});
  const e=s.fleet[0];
  assert.ok(s.setPost(1,'steward').ok);
  assert.ok(s.fillWatch('flagship').ok);
  assert.equal(s.company.crew[1].post,'steward');
  assert.ok(s.fillWatch(e.id).ok);
  assert.ok(e.crew.some(c=>c.post));
  assert.ok(!e.ship.captain.post);
  assert.deepEqual(fleetInvariants(roundTrip(s)),[]);
});

test('XF4 delegation improves direct counters, funds are checked, the negotiated fee survives',()=>{
  const s=newDemandGame();
  s.reputation=20;
  delete s.demand.vesta.tender.directCallDay;
  s.market.stations['vesta-ring'].parts.stock=20;
  Demand.demandDay(s);
  const c=s.company.crew[1],{tender,accounts}=s.demand.vesta;
  c.profession.marks.negotiation=c.profession.marks.diplomacy=98;
  assert.ok(s.setPost(1,'negotiator').ok);
  const q=s.getDirectWorkView()[0];
  assert.equal(q.speaker,c.name);
  assert.ok(q.rate>1.08);
  const money=accounts.cash;
  accounts.cash=500;
  assert.ok(!s.negotiateDirect('vesta',tender.opened,'counter').ok);
  accounts.cash=money;
  assert.ok(s.negotiateDirect('vesta',tender.opened,'counter').ok);
  assert.equal(tender.directQuote.fee,Math.round(q.contract.payout*q.rate));
  assert.deepEqual(roundTrip(s).demand.vesta.tender.directQuote,tender.directQuote);
});

test('XF5 paid study, wages, save continuity and a completed campus exam',()=>{
  let s=newTestGame();
  s.company.cash=80000;
  const p=s.company.crew[1],pay=s.dailyWages;
  p.profession.intellect=p.discipline=100;
  p.profession.marks.medicine=10;
  assert.ok(s.academyAction('flagship',1,'medicine','campus','hard').ok);
  assert.equal(s.company.cash,78350);
  assert.equal(s.dailyWages,pay);
  assert.ok(!s.crewTraining('flagship',1,'enroll').ok);
  assert.ok(!s.academyAction('flagship',1,'surgery','online','normal').ok);
  play(s,3);
  s=roundTrip(s);
  assert.equal(s.company.crew[1].study.done,3);
  play(s,4);
  const c=s.company.crew[1];
  assert.ok(!c.study);
  assert.ok(c.education.at(-1).gain>0);
  assert.equal(c.profession.marks.medicine,10+c.education[0].gain);
  assert.deepEqual(roundTrip(s).company.crew[1].education,c.education);
});

test('XF6 distance learning pauses for injuries, travels with a fleet ship and can fail',()=>{
  const s=newFleetCommandGame({shipCount:2,hulls:['mule']}), e=s.fleet[0], c=e.crew[1];
  const costs=e.totals.costs;
  c.profession.intellect=c.discipline=c.morale=0;
  const initial=c.attributes.command;
  assert.ok(s.academyAction(e.id,1,'command','online','normal').ok);
  assert.equal(e.totals.costs,costs+850);
  c.injuredDays=1;
  s.day++;
  School.lesson(s,c,{travelPlan:{}});
  assert.equal(c.study.done,0);
  c.injuredDays=0;
  for(let i=0;i<14;i++){
    s.day++;
    School.lesson(s,c,{travelPlan:{}});
    School.lesson(s,c,{travelPlan:{}});
  }
  assert.equal(c.education[0].gain,0);
  assert.equal(c.attributes.command,initial);
});

test('XF7 leaving campus forfeits tuition, invalid study orders never charge, talent accelerates practice',()=>{
  const s=newTestGame(),p=s.company.crew[1];
  const cash=s.company.cash;
  assert.ok(!s.academyAction('flagship',1,'unknown','campus','normal').ok);
  assert.equal(s.company.cash,cash);
  assert.ok(s.academyAction('flagship',1,'research','campus','normal').ok);
  s.day++;
  School.lesson(s,p,{travelPlan:{}});
  assert.ok(!p.study && !p.education);
  assert.equal(s.company.cash,cash-1650);
  const k=p.profession.talent,before=Prof.score(p,k);
  Prof.practice(p,k,50);
  assert.equal(Prof.score(p,k),before+1);
});

test('XF8 exchange recruitment reflects standing and unrest in the actual fee',()=>{
  const s=newTestGame();
  const route=DEMAND_ROUTES[0], state=s.demand.vesta;
  Object.assign(state.competition.firms.primary,{review:s.day,unpaid:0});
  state.accounts.primary=1000;
  reviewCarrier(s,route,state,false);
  const offer=()=>s.getHiringBoard().applicants[0];
  const normal=offer().signing;
  s.reputation=90;
  const good=offer().signing;
  assert.ok(good<normal);
  for(const c of s.company.crew)c.morale=30;
  const q=offer();
  assert.ok(q.signing>good);
  s.ship.location=q.port;
  const cash=s.company.cash;
  assert.ok(s.hireFromBoard(q.id,'flagship').ok);
  assert.equal(cash-s.company.cash,q.signing);
});

test('XF9 a trained rescue lead shortens the real launch plan for pods',()=>{
  const s=newFleetCommandGame({seed:909,shipCount:3,hulls:['warden','pathfinder']});
  const [lost,responder]=s.fleet;
  responder.ship.fuel=s.fleetView(responder).getFuelCapacity();
  s.rng.int=(_,max)=>max;
  const incident=destroyTowShip(s,lost,'new-canaan','arclight-yard');
  const get=()=>s.getCrewDisasters()[0].responders.find(r=>r.id===responder.id);
  const due=get().due;
  const c=responder.crew.find(x=>x!==responder.ship.captain);
  c.profession.marks.rescue=c.profession.marks.medicine=95;
  assert.ok(Officers.assignPost(s,responder.crew,c,'rescue',responder.ship).ok);
  assert.equal(get().due,due-1);
  assert.ok(s.crewDisasterAction('send',incident.id,responder.id).ok);
  assert.equal(responder.ship.travelPlan.daysRemaining,due-s.day-1);
});

test('XF10 fleet broker takes over from captain, locks the funded rate and loses bargaining power when unhappy',()=>{
  const s=newFleetCommandGame({shipCount:2,hulls:['mule']});
  s.setupChoices={...s.setupChoices,tiered:true};
  const e=s.fleet[0],v=s.fleetView(e),p=e.crew.find(x=>x!==e.ship.captain);
  const job={id:'CT-713',type:'Freight',origin:'new-canaan',destination:'arclight-yard',payout:5000,risk:24};
  assert.equal(Prof.bargain(e.crew,e.ship.captain).speaker,e.ship.captain);
  p.post='negotiator';
  p.profession.marks.negotiation=p.profession.marks.diplomacy=98;
  p.morale=80;
  const pay=v.getContractPayout(job);
  CompanyFunds.reserve(s,job,v);
  assert.equal(job.brokerPremium,5);
  assert.ok(job.boardHold>=pay);
  p.morale=10;
  assert.equal(v.getContractPayout(job),pay);
  assert.ok(v.getContractPayout({...job,boardHold:0})<pay);
});

test('XF11 boarding experience changes cutter success without changing raw tactics',()=>{
  const s=cutterFixture(), id=s.getCrewDisasters()[0].id;
  const c=s.company.crew[1];
  c.profession.marks.boarding=0;
  const before=s.getCutterBoardingQuote(id,[1]);
  c.profession.marks.boarding=95;
  const after=s.getCutterBoardingQuote(id,[1]);
  assert.ok(after.chance>before.chance);
});

test('XF12 general recruitment includes every department and a viable pool for every post',()=>{
  const s=newDerelictGame({tiered:true,seed:37037});
  const departments=new Set(), capable=Object.fromEntries(Object.keys(Officers.POSTS).map(id=>[id,0]));
  for(let i=0;i<1000;i++){
    const p=s.crewGenerator.generateCandidate();
    departments.add(Prof.strengths(p)[0].name);
    for(const id of Object.keys(capable))if(Prof.suitability(p,id)>=65)capable[id]++;
  }
  assert.equal(departments.size,Object.keys(Prof.DEPARTMENTS).length);
  for(const [post,n] of Object.entries(capable))assert.ok(n>=20,post+' is too rare to recruit');
});

import { cashProjection as schoolProjection } from '../src/engine/CashPlan.js';
test('XF13 office forecast and instructor pay count only eligible elective teaching days',()=>{
  const {game:s,hand,novice}=newInstructorGame();
  assert.ok(s.setOfficeInstructor(hand.name).ok);
  hand.profession.marks.surgery=85;
  const baseline=s.officeDailyCosts;
  const wages=schoolProjection(s,8).rows.map(x=>x.wages);
  assert.ok(s.academyAction('office',1,'surgery','campus','normal').ok);
  assert.equal(s.officeDailyCosts,baseline+80);
  assert.deepEqual(schoolProjection(s,8).rows.map((x,i)=>x.wages-wages[i]),[80,80,80,80,80,80,80,0]);
  const g=roundTrip(s);
  play(g,7);
  assert.equal(g.getCompanyOffice().active.lessons,7);
  assert.equal(g.officeRoster().crew[1].education.at(-1).key,'surgery');
  assert.equal(g.officeDailyCosts,baseline);
});

test('XM1 market survey is read-only and puts the cost of moving before the purchase',()=>{
  const s=sharedYard(), e=s.fleet[0], before=s.toSave();
  const a=marketScan(s,e);
  assert.ok(a.stay && a.pick && a.pick.edge>0 && a.pick.balance>0);
  assert.ok(a.pick.path.length>1 && a.pick.cost>0);
  assert.equal(a.pick.first,a.pick.net-a.pick.cost);
  assert.equal(a.pick.edge,a.pick.balance-a.baseline);
  assert.ok(a.options.every(x=>x.units<=x.room && x.count<=3 && x.count>=1));
  for(const scope of ['hq','yard']){
    const html=expansionPanel(s,scope,scope+'-markets|'+e.id,String);
    assert.ok(html.includes('|relocate|'+a.pick.home) && !html.includes('undefined'));
  }
  const after=s.toSave();
  delete before.savedAt;delete after.savedAt;
  assert.deepEqual(after,before);
});

test('XM2 gate access, captain authority, cash and paid cargo block stale moves',()=>{
  const s=sharedYard(),e=s.fleet[0];
  const attempt=()=>s.setFleetOrder(e.id,'relocate','penny-ferry').ok;
  const licence=s.gateLicence;
  s.gateLicence=null;
  assert.ok(!attempt());
  s.gateLicence=licence;
  e.orders.authority='approval';
  assert.ok(!attempt());
  e.orders.authority='independent';
  e.orders.spendLimit=0;
  assert.ok(!attempt());
  e.orders.spendLimit=null;
  const cash=s.company.cash;
  s.company.cash=0;
  assert.ok(!attempt());
  s.company.cash=cash;
  play(s,1);
  assert.ok(e.mill.batch && !attempt());
  assert.ok(e.mill.batch && !e.mill.move);
});

test('XM3 physical transfer survives reload, charges once and resumes production at the new base',()=>{
  let s=sharedYard();
  const id=s.fleet[0].id;
  assert.ok(s.setFleetOrder(id,'relocate','new-canaan').ok);
  assert.equal(s.fleet[0].ship.location,'arclight-yard');
  play(s,1);
  assert.equal(s.fleet[0].ship.travelPlan.to,'new-canaan');
  s=roundTrip(s);
  const e=s.getFleetShip(id);
  assert.equal(e.mill.move.arrived,0);
  assert.ok(!s.setFleetOrder(id,'relocate','arclight-yard').ok);
  for(let n=0;n<10 && !e.mill.move.arrived;n++)play(s,1);
  assert.equal(e.ship.location,'new-canaan');
  const t=e.mill.move;
  assert.equal(t.arrived,s.day);
  assert.equal(t.paid,e.totals.costs-t.costs-(e.totals.income-t.income));
  assert.equal(e.totals.millCosts,e.totals.costs-t.costs);
  assert.deepEqual(roundTrip(s).getFleetShip(id).mill.move,t);
  for(let n=0;n<5 && !e.mill.batch;n++)play(s,1);
  assert.equal(e.mill.batch?.port,'new-canaan');
  assert.deepEqual(fleetInvariants(s),[]);
});

test('XM4 moving specialists retain their trade and may stop safely at the next berth',()=>{
  let s=sharedYard(),e=s.fleet[0];
  e.mill.kind='metals';
  const dest=marketScan(s,e).options.find(r=>r.path.length>1).home;
  assert.ok(s.setFleetOrder(e.id,'relocate',dest).ok);
  assert.equal(e.mill.kind,'metals');
  play(s,1);
  const hop=e.ship.travelPlan.to;
  assert.notEqual(hop,dest);
  assert.ok(s.setFleetOrder(e.id,'mill','off').ok);
  play(s,7);
  assert.ok(!e.mill && e.orders.hold);
  assert.equal(e.ship.location,hop);
  assert.deepEqual(fleetInvariants(s),[]);
});

test('XM5 idle crew can move without an existing mill order and forecast honours regional budgets',()=>{
  const s=sharedYard(),e=s.fleet[0];
  assert.ok(s.setFleetOrder(e.id,'mill','off').ok);
  const a=marketScan(s,e);
  const k='port:'+systemById[a.options[0].home].region;
  s.boardFunds[k]={balance:0,day:s.day};
  assert.ok(!s.setFleetOrder(e.id,'relocate',a.options[0].home).ok);
  assert.ok(!e.mill && e.orders.hold);
  delete s.boardFunds[k];
  assert.ok(s.setFleetOrder(e.id,'relocate',a.options[0].home).ok);
  assert.ok(e.mill.move && !e.orders.hold);
  const save=s.toSave();
  save.fleet[0].mill.move.from='corrupt';
  assert.ok(!GameSession.fromSave(save).fleet[0].mill?.move);
});

test('DX1 shared plans spend inputs once and never escrow a forecast or exceed buyer room',()=>{
  let s=sharedYard();
  play(s,1);
  const totals={};
  for(const {mill:m} of s.fleet){
    assert.ok(m.intent && m.batch);
    const r=Production.recipe(m.batch.kind,m.batch.lots);
    const key=m.intent.to+'/'+r.good;
    totals[key]=(totals[key]??0)+r.output+m.batch.bonus*m.batch.lots;
    assert.ok(totals[key]<=Production.demandRoom(s,m.intent.to,r.good).room);
  }
  assert.ok(Object.keys(totals).length>=2);
  assert.equal(s.boardFunds['port:reach'],undefined);
  const before=s.fleet.map(e=>e.mill);
  s=roundTrip(s);
  assert.deepEqual(s.fleet.map(e=>e.mill),before);
  assert.ok(s.processing.coordinated);
  assert.match(dispatchPanel(s,String,false),/inbound/);
  play(s,4);
  assert.ok(inbound(s).length);
  assert.ok(s.boardFunds['port:reach'].balance<90000);
  for(const e of s.fleet)if(e.ship.activeContract?.production){
    assert.equal(e.ship.activeContract.payout,e.ship.activeContract.boardHold);
    assert.ok(!e.mill.intent && !e.mill.batch);
  }
});

test('DX2 two repair recipes share buyer space and the flagship uses it too',()=>{
  const s=sharedYard(),e=s.fleet[0];
  const p=MillDuty.best(s,e,fleetView(s,e));
  const {job,r}=p,id=job.destination;
  const target=Production.demandRoom(s,id,r.good).target;
  s.market.stations[id].parts.stock=target-job.cargoUnits;
  const book=dispatchBook(s);
  assert.ok(book.forecast(job,r).price>0);
  book.count(job,r,false);
  assert.ok(book.forecast(job,Production.recipe('ore')).issue);
  s.ship.travelPlan={to:id};
  s.ship.activeContract={...job,production:{kind:'metals'}};
  assert.ok(dispatchBook(s).forecast(job,r).issue);
  s.ship.activeContract=null;
  assert.ok(dispatchBook(s).forecast(job,r).price>0);
});

test('DX3 freight funds are shared across ports and goods without double counting launched escrow',()=>{
  const s=sharedYard(),e=s.fleet[0];
  const {job,r}=MillDuty.best(s,e,fleetView(s,e));
  const reach=s.boardFunds['port:reach']={balance:job.payout,day:s.day};
  const book=dispatchBook(s),second={...job,destination:'hollow-drift',cargoUnits:1};
  book.count(job,r,false);
  assert.match(book.forecast(second,Production.recipe('food')).issue,/regional/);
  assert.equal(reach.balance,job.payout);
  const actual=dispatchBook(s);
  actual.count(job,r,true);
  assert.ok(actual.forecast(second,Production.recipe('food')).price>0);
});

test('DX4 one shared budget cannot fund three promises and a held batch is never taken away',()=>{
  const s=sharedYard();
  s.boardFunds['port:reach']={day:s.day,balance:29500};
  play(s,1);
  const booked=s.fleet.filter(e=>e.mill.batch);
  assert.equal(booked.length,1);
  const e=booked[0], p=e.mill.batch;
  assert.ok(s.setFleetOrder(e.id,'hold','true').ok);
  play(s,6);
  assert.equal(e.mill.batch,p);
  assert.equal(e.ship.travelPlan,null);
  assert.ok(!dispatchPanel(s,String,false).includes('undefined'));
});

test('DX5 coordination can be disabled without cancelling prepaid work or consuming the market',()=>{
  let s=sharedYard('divert');
  play(s,1);
  const cash=s.company.cash;
  const batches=s.fleet.map(e=>e.mill.batch);
  assert.ok(s.processingAction('dispatch','solo').ok);
  assert.equal(s.company.cash,cash);
  assert.deepEqual(s.fleet.map(e=>e.mill.batch),batches);
  assert.ok(s.fleet.every(e=>!e.mill.intent));
  s=roundTrip(s);
  assert.ok(!s.processing.coordinated && !s.processing.divert);
  assert.ok(!s.processingAction('dispatch','bogus').ok);
});

test('DX6 local cover is optional, respects the floor and returns to the same processor',()=>{
  let s=sharedYard('divert');
  let id;
  for(let n=0;n<40&&!id;n++){
    play(s,1);
    id=s.fleet.find(e=>e.mill?.note.includes('local freight'))?.id;
  }
  assert.ok(id);
  s=roundTrip(s);
  const e=s.getFleetShip(id);
  assert.ok(s.processing.divert && e.mill.away && !e.mill.batch);
  assert.ok(['Freight','Emergency Delivery'].includes(e.ship.activeContract.type));
  assert.ok(!e.ship.activeContract.production);
  assert.ok(s.setFleetOrder(id,'mill','off').ok);
  for(let i=0;i<30&&e.mill;i++)play(s,1);
  assert.equal(e.ship.location,'arclight-yard');
  assert.ok(e.orders.hold && !e.mill);
});

test('DX7 shared plans respect approval, manual holds and zero spending authority',()=>{
  const s=sharedYard('divert');
  const [a,b,c]=s.fleet;
  assert.ok(s.setFleetOrder(a.id,'authority','approval').ok);
  assert.ok(s.setFleetOrder(b.id,'hold','true').ok);
  assert.ok(s.setFleetOrder(c.id,'spendLimit','0').ok);
  c.ship.fuel=0;
  play(s,3);
  assert.ok(s.fleet.every(e=>!e.ship.travelPlan&&!e.mill.batch&&!e.mill.intent));
});

function millCaptain(mode='best',seed=50){
  const s=newFleetCommandGame({seed,shipCount:2,hulls:['mule']});
  const e=s.fleet[0];
  e.ship.location='arclight-yard';
  s.campaignPace='long';
  if(mode)assert.ok(s.setFleetOrder(e.id,'mill',mode).ok);
  return s;
}

test('MC1 two-way processing delivers stock, books paid work home, survives daily reloads and reconciles',()=>{
  let s=millCaptain();
  const initialCosts=s.fleet[0].totals.costs;
  const initial=s.market.stations['arclight-yard'].metals.stock;
  let deliveries=0,back=0;
  for(let n=0;n<10;n++){
    play(s,1);
    s=roundTrip(s);
    const e=s.fleet[0];
    if(n===0){
      assert.equal(e.mill.batch.kind,'metals');
      assert.ok(s.market.stations['arclight-yard'].metals.stock<initial);
      assert.equal(s.processing.order,null);
      assert.ok(!s.setFleetOrder(e.id,'sendTo','new-canaan').ok);
    }
    if(e.ship.activeContract?.production){
      assert.equal(e.ship.activeContract.advance,0);
      assert.equal(e.ship.activeContract.boardHold,e.ship.activeContract.payout);
      assert.ok(!e.mill.batch);
      deliveries++;
    }
    if(e.ship.activeContract?.backload)back++;
  }
  const e=s.fleet[0],t=e.totals;
  assert.ok(deliveries && back);
  assert.ok(t.backloadIncome>0);
  assert.equal(e.ship.location,'arclight-yard');
  assert.equal(t.millIncome,t.income);
  assert.equal(t.millCosts,t.costs-initialCosts);
  assert.ok(s.processing.history.some(x=>x.includes('New Canaan')));
  assert.ok(!e.mill.away);
});

test('MC2 declining a return load still brings the ship back and stop does not abandon the load',()=>{
  const s=millCaptain(),e=s.fleet[0];
  assert.ok(s.setFleetOrder(e.id,'backload','off').ok);
  play(s,5);
  assert.ok(e.ship.activeContract?.production);
  assert.ok(s.setFleetOrder(e.id,'mill','off').ok);
  play(s,5);
  assert.ok(!e.mill && e.orders.hold);
  assert.equal(e.ship.location,'arclight-yard');
  assert.equal(e.totals.backloadIncome??0,0);
});

test('MC3 approval, a zero daily limit, a high margin floor and insufficient reserves prevent commitments',()=>{
  const s=millCaptain(null),e=s.fleet[0];
  assert.ok(s.setFleetOrder(e.id,'authority','approval').ok);
  assert.ok(!s.setFleetOrder(e.id,'mill','best').ok);
  assert.ok(s.setFleetOrder(e.id,'authority','sector').ok);
  assert.ok(s.setFleetOrder(e.id,'mill','best').ok);
  const best=()=>MillDuty.best(s,e,fleetView(s,e)).job;
  assert.ok(best());
  assert.ok(s.setFleetOrder(e.id,'spendLimit','0').ok);
  assert.ok(!best());
  assert.ok(s.setFleetOrder(e.id,'spendLimit','20000').ok);
  assert.ok(s.setFleetOrder(e.id,'millFloor','10000').ok);
  assert.ok(!best());
  assert.ok(s.setFleetOrder(e.id,'millFloor','0').ok);
  s.company.cash=1;
  assert.ok(!best());
});

test('MC4 idle cap releases empty duties and preserves already paid batches',()=>{
  const s=millCaptain(),e=s.fleet[0];
  s.setFleetOrder(e.id,'standbyLimit','0');
  s.setFleetOrder(e.id,'spendLimit','0');
  play(s,1);
  assert.ok(!e.mill);
  const g=millCaptain(),b=g.fleet[0];
  g.setFleetOrder(b.id,'standbyLimit','0');
  play(g,1);
  const batch=b.mill.batch;
  assert.ok(batch);
  for(const job of Production.buyers(g,batch))g.market.stations[job.destination].parts.stock=1999;
  play(g,4);
  assert.ok(b.orders.hold);
  assert.equal(b.mill.batch,batch);
  assert.ok(!g.setFleetOrder(b.id,'mill','off').ok);
  assert.ok(g.setFleetOrder(b.id,'mill','discard').ok);
  assert.ok(!b.mill);
});

test('MC5 mining standby cap releases a free miner without cancelling its claim or forgiving payroll',()=>{
  const s=orderGame('switch'),e=s.fleet[0];
  s.setFleetOrder(e.id,'standbyLimit','0');
  s.setFleetOrder(e.id,'authority','approval');
  s.miningAction('buyer','ember','furnace-nine');
  play(s,1);
  assert.ok(!s.mining.claims.ember.assignment);
  assert.ok(e.totals.costs>0);
  assert.equal(e.orders.authority,'approval');
});

test('MC6 apprentice needs a fit teacher and appropriate work, progress stays with the person',()=>{
  let s=millCaptain();
  const e=s.fleet[0],v=fleetView(s,e),student=e.crew.at(-1);
  assert.ok(s.setFleetOrder(e.id,'trainee',student.name).ok);
  assert.ok(s.setFleetOrder(e.id,'subject','engineering').ok);
  e.ship.captain.attributes.engineering=92;
  const job={type:'Freight',production:{}};
  assert.ok(!Apprentices.learn(s,e,v,{type:'Freight'},'SUCCESS'));
  assert.ok(!Apprentices.learn(s,e,v,job,'FAILURE'));
  e.ship.captain.fatigue=80;
  assert.ok(!Apprentices.learn(s,e,v,job,'SUCCESS'));
  e.ship.captain.fatigue=0;
  assert.ok(Apprentices.learn(s,e,v,job,'PARTIAL'));
  assert.equal(job.crewMoments.length,1);
  s=roundTrip(s);
  assert.equal(s.fleet[0].orders.subject,'engineering');
  assert.equal(s.fleet[0].crew.at(-1).practice.engineering,3);
});

test('MC7 the relief who actually rescues a miss gets credit, ordinary partials do not',()=>{
  const g=productionGame(),job={type:'Freight',risk:65};
  const relief=g.company.crew.find(p=>p!==g.ship.captain);
  relief.attributes.command=95;
  relief.fatigue=0;
  assert.equal(Apprentices.resultFor(g,job,95,96),'PARTIAL');
  assert.ok(!job.savedBy);
  assert.equal(Apprentices.resultFor(g,job,95,99),'PARTIAL');
  assert.ok(job.savedBy);
  assert.match(Apprentices.creditRelief(g,job),/rescued/);
  assert.equal(Apprentices.resultFor(g,{type:'Freight',risk:65},95,100),'FAILURE');
});

test('MC8 a docked captain can replace a completed itinerary and must respect competing assignments',()=>{
  const s=millCaptain(null),e=s.fleet[0];
  e.orders.dispatch={port:'new-canaan',arrived:false,mode:'hold'};
  assert.ok(!s.setFleetOrder(e.id,'mill','best').ok);
  e.orders.dispatch={port:'arclight-yard',arrived:true,mode:'hold'};
  assert.ok(s.setFleetOrder(e.id,'mill','best').ok);
  assert.equal(e.orders.dispatch,null);
  assert.ok(s.getOtherRegularDuty(e.id));
  const g=orderGame();
  assert.ok(!g.setFleetOrder(g.fleet[0].id,'mill','best').ok);
});

test('MC9 malformed captain records cannot create inventory or fictitious income',()=>{
  const g=millCaptain(),e=g.fleet[0];
  e.mill.batch={port:'arclight-yard',kind:'ore',lots:-1};
  e.totals.millIncome=1000000;
  e.orders.standbyLimit=-400;
  e.orders.subject='impossible';
  const restored=roundTrip(g).fleet[0];
  assert.ok(!restored.mill.batch && !restored.totals.millIncome);
  assert.ok(!restored.orders.standbyLimit && !restored.orders.subject);
});

test('ZM1 production consumes material once and a funded delivery settles once across reloads',()=>{
  let s=productionGame();
  assert.ok(s.buyGoods('metals',10).ok);
  const cash=s.company.cash;
  assert.ok(s.processingAction('start','metals').ok);
  assert.equal(s.market.hold.metals,undefined);
  assert.ok(!s.processingAction('start','metals').ok);
  assert.equal(s.company.cash,cash-790);
  const job=Production.buyers(s,s.processing.order).find(j=>j.destination==='new-canaan');
  assert.ok(!s.acceptContract(job.id).ok);
  s=roundTrip(s);
  s.day+=2;
  const q=s.getContractQuote(s.findPostedContract(job.id));
  const fund=s.boardFunding(job);
  const p=s.processing.order;
  const oneWay=q.margin-p.waitCost-p.basis-790;
  assert.ok(oneWay>0 && oneWay-s.emptyReturnCost(job,q)<0);
  assert.ok(processingPanel(s,String,()=>false).includes('Back empty'));
  assert.ok(s.acceptContract(job.id).ok);
  assert.equal(s.ship.activeContract.advance,0);
  assert.equal(s.boardFunds[fund.key].balance,fund.cash-q.payout);
  assert.ok(!s.processing.order);
  s=roundTrip(s);
  const before=s.company.cash;
  const stock=s.market.stations[job.destination].parts.stock;
  s.resolveContract('SUCCESS');
  assert.equal(s.company.cash-before,q.payout);
  assert.equal(s.market.stations[job.destination].parts.stock-stock,job.cargoUnits);
  assert.equal(s.findPostedContract(job.id),null);
  assert.match(s.processing.history[0],/paid/);
});

test('ZM2 abandoned provisions refund the sponsor and never create inventory',()=>{
  const g=productionGame();
  g.buyGoods('food',20);
  assert.ok(g.processingAction('start','food').ok);
  g.day+=2;
  const job=Production.buyers(g,g.processing.order)[0], q=g.boardFunding(job);
  g.boardFunds[q.key]={day:g.day,balance:0};
  assert.ok(!g.acceptContract(job.id).ok);
  assert.ok(g.processing.order);
  g.boardFunds[q.key].balance=30000;
  assert.ok(g.acceptContract(job.id).ok);
  const stock=g.market.stations[job.destination].food.stock;
  assert.ok(g.abandonContract().ok);
  assert.equal(g.boardFunds[q.key].balance,30000);
  assert.equal(g.market.stations[job.destination].food.stock,stock);
  assert.ok(!g.processing.order);
});

test('ZM3 crew food is consumed once and never replaces water',()=>{
  let g=productionGame();
  assert.ok(g.buyGoods('food',20).ok);
  const basic=g.getProvisionQuote('new-canaan',8);
  assert.ok(g.processingAction('pack','galley').ok);
  assert.ok(!g.processingAction('pack','fresh').ok);
  assert.equal(g.market.hold.food.qty,10);
  g=roundTrip(g);
  const q=g.getProvisionQuote('new-canaan',8);
  assert.equal(basic.lines.find(x=>x.good==='food').units-q.lines.find(x=>x.good==='food').units,10);
  const c=g.company.crew[0];c.fatigue=50;c.morale=60;
  g.ship.stores={food:6,water:2,returnTo:null};
  consumeVoyageStores(g,g.ship,[c],()=>{},2);
  assert.equal(g.ship.stores.food,6);
  assert.equal(g.ship.stores.water,0);
  assert.equal(g.ship.pantry.units,8);
  assert.equal(c.morale,61);
  assert.equal(c.fatigue,48);
});

test('ZM4 expired meals give no benefit and damaged saves do not invent stock',()=>{
  const g=productionGame();
  g.buyGoods('food',10);
  assert.ok(g.processingAction('pack','fresh').ok);
  g.day+=8;
  const c=g.company.crew[0], morale=c.morale;
  consumeVoyageStores(g,g.ship,[c],()=>{});
  assert.equal(c.morale,morale);
  assert.ok(!g.ship.pantry);
  g.ship.pantry={kind:'bad',units:100,until:99999};
  assert.ok(!roundTrip(g).ship.pantry);
  assert.ok(!Production.readProcessing({order:{kind:'food',start:1,lots:100}},g.day).order);
});

test('ZM5 processed concentrate cannot regenerate a claim or be sold twice',()=>{
  let s=productionGame();
  s.mining.claims.carrow={scan:1,permit:1,stock:0,sold:0,lost:0,extra:0};
  s.mining.hand={id:'carrow',cargo:20,ready:0};
  s=roundTrip(s);
  const remaining=()=>oreRemaining(s,'carrow',s.mining.claims.carrow);
  const before=remaining();
  assert.ok(s.processingAction('start','ore').ok,s.lastMessage);
  s=roundTrip(s);
  assert.equal(remaining(),before);
  assert.equal(s.mining.claims.carrow.converted,20);
  assert.equal(s.mining.claims.carrow.sold,0);
  assert.ok(!s.mining.hand);
});

test('ZM6 training a rested relief makes a miss recoverable without guaranteeing success',()=>{
  const g=productionGame();
  const c={type:'Freight',risk:65};
  for(const p of g.company.crew) p.fatigue=85;
  assert.equal(g.contractRecovery(c,95).failureChance,4);
  const backup=g.company.crew.find(p=>p!==g.ship.captain);
  backup.attributes.command=95;
  backup.fatigue=0;
  backup.morale=90;
  assert.equal(g.contractRecovery(c,95).failureChance,1);
  assert.equal(g.contractRecovery(c,95).relief,backup.name);
  assert.equal(g.contractRecovery({...c,risk:30},95).failureChance,0);
  assert.ok(processingPanel(g,String,()=>false).includes('Galley packs'));
});

test('ZM7 loaded orders face live demand, funds and ordinary cargo capacity',()=>{
  const g=productionGame();
  assert.ok(g.buyGoods('food',60).ok);
  assert.ok(g.processingAction('start','food','3').ok);
  g.day+=4;
  const job=Production.buyers(g,g.processing.order)[0];
  assert.ok(job.cargoUnits>=42);
  g.market.stations[job.destination].food.stock=1999;
  assert.ok(!g.acceptContract(job.id).ok);
  assert.ok(g.processing.order);
  assert.ok(g.processingAction('discard',String(g.processing.order.start)).ok);
  assert.ok(!g.processing.order);
  assert.ok(!g.market.hold.food);
});

test('ZM8 engineering and command lift each lot without changing the input price',()=>{
  const g=productionGame();
  assert.ok(g.buyGoods('food',60).ok);
  const b=Production.planBatch(g,'food',3);
  const expert=g.activeCrew()[0];
  expert.attributes.engineering=100;
  expert.attributes.command=100;
  expert.fatigue=0;
  expert.morale=100;
  const a=Production.planBatch(g,'food',3);
  assert.equal(a.order.bonus,3);
  assert.ok(a.order.bonus>b.order.bonus);
  assert.equal(a.basis,b.basis);
  const buyer=Production.buyers(g,a.order)[0];
  assert.equal(buyer.cargoUnits,51);
  assert.ok(Production.buyers(g,b.order).find(j=>j.destination===buyer.destination).payout<buyer.payout);
});

test('ZM9 a failed kit delivery pays nothing and returns the whole reserved bid',()=>{
  const g=productionGame();
  assert.ok(g.buyGoods('metals',10).ok);
  assert.ok(g.processingAction('start','metals').ok);
  g.day+=2;
  const job=Production.buyers(g,g.processing.order).find(j=>j.destination==='hollow-drift');
  const q=g.boardFunding(job);
  const stock=g.market.stations[job.destination].parts.stock;
  assert.ok(g.acceptContract(job.id).ok);
  g.resolveContract('FAILURE');
  assert.equal(g.boardFunds[q.key].balance,q.cash);
  assert.equal(g.market.stations[job.destination].parts.stock,stock);
  assert.match(g.processing.history[0],/0 GT paid/);
  assert.ok(!g.processing.order);
});

test('TC1 every new concession spends a full deposit, consumes stock, requires spare ships and respects the cap',()=>{
  const s=territoryWorld(),a=s.powers.accounts.consortium;
  a.ships=5;
  auctionWorld(s);
  assert.equal(a.outlying.length,1);
  a.ships=7;
  auctionWorld(s);
  assert.equal(a.outlying.length,2);
  assert.equal(a.cash,844000);
  assert.equal(a.spending,156000);
  assert.equal(a.stock,126);
  const newest=a.outlying[1];
  assert.equal(newest.people,0);
  assert.equal(newest.filed,s.day);
  newest.filed=1;
  newest.people=20;
  auctionWorld(s);
  assert.equal(a.spending,156000);
  assert.equal(a.peak,3);
  assert.deepEqual(checkPowers(s),[]);
  const h=GameSession.fromSave(s.toSave());
  assert.deepEqual(h.powers.accounts.consortium,a);
});

test('TC2 the convoy pool is shared and a stranded satellite can close without losing the working primary',()=>{
  const s=territoryWorld(),a=s.powers.accounts.consortium;
  for(let n=1;n<=3;n++)for(let hulls=0;hulls<=7;hulls++){
    const total=Array.from({length:n},(_,i)=>Territory.convoyShare(hulls,n,i)).reduce((x,y)=>x+y,0);
    assert.equal(total,hulls);
  }
  const c=a.outlying[0];
  c.stores={food:0,medicine:0,water:0,parts:0};
  const spend=(acct,cost)=>{acct.cash-=cost;acct.spending+=cost;return true;};
  for(let i=0;i<6 && a.outlying.length;i++){
    s.powers.round++;
    s.day+=28;
    Territory.reviewTowns(s,'consortium',a,1,0,spend,()=>{},()=>{});
  }
  assert.equal(a.outlying.length,0);
  assert.equal(a.settlement.port,'veil-basin');
  assert.equal(a.failures,1);
  assert.ok(a.retry>s.day);
  assert.equal(s.outposts.races[c.port].claimed,true);
});

test('TC3 only an eligible, funded rival can take an overstretched holding and payroll debt stays with the seller',()=>{
  const s=territoryWorld(),a=s.powers.accounts.consortium,b=s.powers.accounts.freeholds;
  Object.assign(b,{cash:400000,ships:3,stock:50,offices:1,lastNet:1000});
  const ids=['consortium','freeholds'];
  for(const [p,r] of Object.entries(s.outposts.races))if(!Territory.towns(a).some(c=>c.port===p))r.claimed=false;
  const c=a.outlying[0];
  c.arrears=450;
  const original=structuredClone(c.stores);
  for(let i=0;i<2;i++){
    Territory.updateStrain(a,2,20000);
    auctionWorld(s,ids);
    assert.equal(b.settlement,null);
  }
  Territory.updateStrain(a,2,20000);
  b.cash=30000;
  auctionWorld(s,ids);
  assert.equal(b.settlement,null);
  assert.equal(c.review,s.day+28);
  s.day+=28;
  b.cash=400000;
  auctionWorld(s,ids);
  assert.equal(b.cash,244000);
  assert.equal(b.settlement,c);
  assert.equal(c.transferred,s.day);
  assert.deepEqual(c.stores,original);
  assert.equal(c.people,20);
  assert.equal(c.arrears,0);
  assert.equal(a.claims,450);
  assert.equal(a.lost,1);
  assert.equal(b.takeovers,1);
  assert.equal(a.outlying.length,0);
  assert.ok(a.retry>s.day);
  assert.deepEqual(GameSession.fromSave(s.toSave()).powers.accounts,s.powers.accounts);
});

test('TC4 personal claims, duplicate holdings and unregistered sites are excluded from contests and restored holdings',()=>{
  const s=territoryWorld(),a=s.powers.accounts.consortium;
  const raw=s.toSave();
  const b=raw.powers.accounts.freeholds;
  b.outlying=[structuredClone(a.outlying[0]),{port:'arclight-yard',filed:1,people:30}];
  b.strain=99;
  const h=GameSession.fromSave(raw);
  assert.equal(Territory.towns(h.powers.accounts.freeholds).length,0);
  assert.equal(h.powers.accounts.freeholds.strain,0);
  assert.deepEqual(checkPowers(h),[]);
  for(const p of ['veil-sluice','veil-bench'])s.outposts.projects[p]={port:p};
  auctionWorld(s);
  assert.equal(a.outlying.length,1);
  assert.equal(a.spending,0);
});

test('TC5 supplies and money go to the chosen outlying town, reserving wages for both rosters',()=>{
  const s=territoryWorld(),a=s.powers.accounts.consortium;
  for(const t of Territory.towns(a))t.stores.food=0;
  const c=a.outlying[0];
  s.ship.location=c.port;
  s.market.hold.food={qty:6,cost:300};
  s.factions.standing.consortium=60;
  const offers=s.getIndustrialView().powers.consortium.lots.filter(l=>l.good==='food');
  assert.equal(offers.length,2);
  const deliver=q=>s.industrialAction('settlement','consortium','food',q.receipt);
  assert.equal(deliver(offers[0]).ok,false);
  const q=offers[1],before=s.company.cash;
  a.cash=Territory.wagesDue(a)+q.price-1;
  assert.equal(deliver(q).ok,false);
  a.cash++;
  assert.equal(deliver(q).ok,true);
  assert.equal(a.cash,Territory.wagesDue(a));
  assert.equal(c.stores.food,q.units);
  assert.equal(a.settlement.stores.food,0);
  assert.equal(s.company.cash,before+q.price);
  assert.equal(deliver(q).ok,false);
});

test('TC6 insolvency can close the original settlement and promote the surviving one across reload',()=>{
  const s=territoryWorld(),a=s.powers.accounts.consortium;
  const old=a.settlement,c=a.outlying[0];
  old.health=1;
  old.stores.water=0;
  s.market.stations['halvorsen-deep'].water.stock=0;
  a.cash=0;
  a.stock=0;
  a.ships=0;
  runPowerMonth(s);
  assert.equal(a.settlement,c);
  assert.equal(a.outlying.length,0);
  assert.ok(a.claims>0);
  const h=GameSession.fromSave(s.toSave());
  assert.equal(h.powers.accounts.consortium.settlement.port,c.port);
  assert.equal(h.powers.accounts.consortium.claims,a.claims);
});

test('TC7 a credit cycle warns, contracts and recovers without repricing old jobs or touching flight RNG',()=>{
  const s=newTestGame({seed:713});
  const prior=structuredClone(s.contractBoard.contracts);
  const state=s.rng.getState(),cycle=creditCycle(s);
  const quote=t=>Reach.contractWorld(s).pay('new-canaan','vesta-ring',t).mult;
  const start=quote('Freight'),medical=quote('Emergency Delivery');
  s.day=cycle.start-56;
  assert.equal(creditCycle(s).phase,'warning');
  assert.equal(quote('Freight'),start);
  s.day=cycle.start;
  assert.equal(creditCycle(s).phase,'downturn');
  assert.ok(quote('Freight')<start);
  const low=quote('Freight');
  assert.equal(quote('Emergency Delivery'),medical);
  assert.deepEqual(s.contractBoard.contracts,prior);
  assert.deepEqual(creditCycle(GameSession.fromSave(s.toSave())),creditCycle(s));
  s.day=cycle.recovery;
  assert.ok(quote('Freight')>low && quote('Freight')<start);
  s.day=cycle.clear;
  assert.equal(quote('Freight'),start);
  assert.deepEqual(s.rng.getState(),state);
});

test('TC8 weekly private sales fall under tight credit while the operating bill remains due',()=>{
  const s=newTestGame(),h=newTestGame();
  const cycle=creditCycle(s);
  s.day=cycle.start+6;
  h.day=s.day-7*16; // matched point of the eight-week seasonal cycle
  assert.equal(creditCycle(s).phase,'downturn');
  assert.equal(creditCycle(h).phase,'normal');
  Firms.reviewCompanies(s);
  Firms.reviewCompanies(h);
  const sales=g=>Object.values(g.firmBooks).reduce((n,a)=>n+a.sales,0);
  assert.ok(sales(s)<sales(h));
  const bills=g=>Object.values(g.firmBooks).reduce((n,a)=>n+a.overhead,0);
  assert.equal(bills(s),bills(h));
});

test('TC9 a rescued passenger cannot reuse the identity of a former employee',()=>{
  const s=newTestGame();
  s.company.cash=200000;
  assert.ok(s.travel('arclight-yard').ok);
  const h=GameSession.fromSave(s.toSave());
  const ctx={point:'Distress buoy'};
  const first=Characters.recordWaypointRescue(s,ctx,'raid');
  assert.ok(first);
  h.crewDepartures.cases.push({id:'CD-1',name:first.name,person:first});
  const survivor=Characters.recordWaypointRescue(h,ctx,'raid');
  assert.ok(survivor);
  assert.notEqual(survivor.name,first.name);
  assert.notEqual(survivor.rescueSeed,first.rescueSeed);
});

test('PI1 early and corrupt saves recover without spending or an invented treaty',()=>{
  const g=newTestGame(),raw=g.toSave(),cash=g.company.cash;
  delete raw.powers;
  const restored=GameSession.fromSave(raw);
  assert.equal(restored.powers.pact,null);
  assert.equal(restored.company.cash,cash);
  assert.equal(restored.industrialAction('ally','consortium').ok,false);
  const bad=restored.toSave();
  bad.powers.accounts.union.cash=-100;
  bad.powers.accounts.union.stock=Infinity;
  bad.powers.pact={id:'bad',since:1};
  bad.powers.transit={id:'union',units:12000};
  const clean=GameSession.fromSave(bad);
  assert.ok(clean.powers.accounts.union.cash>=0);
  assert.ok(clean.powers.accounts.union.stock<=160);
  assert.equal(clean.powers.transit,null);
  assert.equal(clean.powers.pact,null);
  assert.deepEqual(clean.getIndustrialView(),roundTrip(clean).getIndustrialView());
});

test('PI2 a funded shipment consumes real ore and cash, waits for refining and survives cancellation and reload',()=>{
  let g=testOffice();
  const p=g.outposts.project,port=p.port;
  const supply=industrialAlly(g);
  assert.ok(!g.industrialAction('ally','union').ok);
  const cash=g.company.cash,treasury=supply.cash,ore=supply.stock;
  assert.ok(g.industrialAction('once','consortium',port).ok);
  const receipt=g.powers.transit;
  assert.equal(g.company.cash,cash-receipt.cost);
  assert.equal(supply.cash,treasury+receipt.cost);
  assert.equal(supply.stock,ore-24);
  assert.equal(p.accounts.totals.supplies>=receipt.cost,true);
  assert.equal(g.industrialAction('once','consortium',port).ok,false);
  assert.ok(g.industrialAction('leave','consortium').ok);
  g=roundTrip(g);
  workDays(g,8);
  assert.equal(g.powers.accounts.consortium.supplied,0);
  g=roundTrip(g);
  workDays(g,1);
  assert.equal(g.powers.transit,null);
  assert.equal(g.powers.accounts.consortium.supplied,12);
  assert.equal(g.powers.pact,null);
  workDays(g,2);
  assert.equal(g.powers.accounts.consortium.supplied,12);
});

test('PI3 standing orders wait for stock and working cash, and a break with the ally stops new purchases',()=>{
  let g=testOffice();
  const port=g.outposts.project.port;
  const supplier=industrialAlly(g);
  supplier.stock=5;
  assert.ok(g.industrialAction('repeat','consortium',port).ok);
  workDays(g,1);
  assert.equal(g.powers.transit,null);
  assert.match(g.powers.pact.status,/short/);
  supplier.stock=120;
  const cash=g.company.cash;
  g.company.cash=10;
  assert.ok(!g.industrialAction('once','consortium',port).ok);
  assert.equal(supplier.stock,120);
  g.company.cash=cash;
  g=roundTrip(g);
  workDays(g,1);
  assert.ok(g.powers.transit);
  const first=g.powers.accounts.consortium.lastSupply;
  workDays(g,12);
  assert.ok(!g.industrialAction('once','consortium',port).ok);
  assert.equal(g.powers.accounts.consortium.lastSupply,first);
  g.factions.standing.consortium=38;
  workDays(g,1);
  assert.equal(g.powers.pact,null);
});

test('PI18 a paid shipment cannot revive a suspended alliance or authorize new orders',()=>{
  const g=testOffice(),port=g.outposts.project.port;
  const a=industrialAlly(g),id='consortium';
  g.factions.standing[id]=44;
  const before=g.company.cash;
  assert.equal(g.industrialAction('once',id,port).ok,false);
  assert.equal(g.industrialAction('repeat',id,port).ok,false);
  assert.equal(g.company.cash,before);
  g.factions.standing[id]=45;
  assert.ok(g.industrialAction('once',id,port).ok);
  workDays(g,8);
  assert.equal(a.supplied,0);
  g.factions.standing[id]=43;
  workDays(g,1);
  assert.equal(a.supplied,12);
  assert.equal(g.powers.transit,null);
  assert.equal(g.powers.pact,null);
  assert.ok(g.factions.standing[id]<45);
});

test('PI19 reloading a malformed rack preserves the space paid freight already reserved',()=>{
  let g=testOffice();
  const port=g.outposts.project.port;
  industrialAlly(g);
  assert.ok(g.industrialAction('once','consortium',port).ok);
  const save=g.toSave();
  save.powers.racks[port]={metals:36,parts:32,food:2};
  g=GameSession.fromSave(save);
  assert.equal(g.powers.transit.units,12);
  assert.equal(g.powers.racks[port].metals,24);
  assert.equal(g.powers.racks[port].parts,32);
  workDays(g,9);
  assert.equal(g.powers.accounts.consortium.supplied,12);
  assert.ok(g.powers.racks[port].metals<=36);
});

test('PI4 a completed yard order is paid from allied cash and enlarges the buyer fleet exactly once',()=>{
  let g=yardForSale();
  const a=industrialAlly(g),port=g.outposts.project.port;
  a.cash=1500000;
  a.ships=3;
  const order=signYardSale(g,'power-consortium');
  const cash=g.company.cash;
  a.cash=1000;
  assert.ok(!g.designOfficeAction(port,order).ok);
  a.cash=1500000;
  assert.ok(!g.designOfficeAction(port,{...order,total:1}).ok);
  officeDo(g,order);
  assert.equal(a.cash,1500000-order.total);
  assert.equal(a.ships,4);
  assert.equal(g.company.cash,cash+order.total);
  g=roundTrip(g);
  assert.equal(g.powers.accounts.consortium.built,1);
  assert.equal(g.designOffice.yards[port].sold,1);
  assert.ok(!g.designOfficeAction(port,order).ok);
  assert.deepEqual(fleetInvariants(g),[]);
});

test('PI5 buying from the alliance supplies a real yard without double spending local metal',()=>{
  let g=testOffice();
  openTestYard(g);
  const p=g.outposts.project,port=p.port;
  p.station.yardReserve=true;
  const a=industrialAlly(g);
  a.stock=120;
  assert.ok(g.industrialAction('once','consortium',port).ok);
  workDays(g,9);
  g=roundTrip(g);
  assert.equal(g.powers.racks[port].metals,12);
  officeDo(g,{kind:'save',plan:testClass});
  const order={kind:'ship',hull:'Icebird',name:'Mill Tender'};
  const need=g.designOfficeView(port,order).ship.spec.metals;
  g.outposts.project.stores.metals=need-12;
  officeDo(g,order);
  assert.equal(g.outposts.project.stores.metals,0);
  assert.equal(g.powers.racks[port].metals,0);
});

test('PI6 a rival finishes an expired order while a player delivery pays only once',()=>{
  const game=newTestGame();
  const a=game.powers.accounts.consortium;
  const before=a.cash;
  game.powers.auction={buyer:'consortium',round:0,filled:false};
  game.market.hold.parts={qty:12,cost:1400,since:game.day};
  assert.ok(!game.industrialAction('parts','consortium').ok);
  game.ship.location='halvorsen-deep';
  const rival=roundTrip(game);
  const standing=game.factions.standing.consortium;
  const cash=game.company.cash;
  const depot=game.market.stations['halvorsen-deep'].parts, stock=depot.stock;
  assert.ok(game.industrialAction('parts','consortium').ok);
  assert.equal(depot.stock,stock+12);
  assert.equal(game.company.cash,cash+3600);
  assert.equal(a.cash,before-3600);
  assert.ok(game.factions.standing.consortium>standing);
  assert.ok(!game.market.hold.parts);
  assert.ok(!roundTrip(game).industrialAction('parts','consortium').ok);
  rival.day=28;
  play(rival,1);
  assert.ok(rival.powers.bulletin.some(b=>b.message.includes('parts order')));
  assert.equal(rival.market.hold.parts.qty,12);
  assert.equal(rival.powers.accounts.consortium.aid,0);
});

function contestedSite(){
  const game=testOffice();
  const p=game.outposts.project;
  game.day=120;
  const race=game.outposts.races['veil-ridge'];
  race.due=10;
  race.claimed=true;
  const a=game.powers.accounts.consortium;
  a.settlement={port:'veil-ridge',filed:11,people:20};
  a.ships=3;
  a.cash=400000;
  game.powers.round=4;
  game.factions.standing.consortium=8;
  p.station.nextWarning=game.day+1;
  return game;
}

function tenderGame(){
  const g=newTestGame();
  g.powers.auction={buyer:'union',round:0,price:2600,filled:false};
  return g;
}

test('PI13 optional parts fit a real survey, pay on delivery and survive the crossing',()=>{
  let g=tenderGame();
  const job=g.contractBoard.contracts[0],offer=g.industrialFreight(job);
  assert.equal(offer.need,12);
  assert.equal(offer.margin,2600-offer.cost);
  assert.ok(!offer.blocker);
  const cash=g.company.cash;
  const load=()=>g.industrialAction('load','union',job.id,offer.receipt);
  assert.ok(load().ok);
  assert.ok(!load().ok);
  assert.equal(g.company.cash,cash-offer.cost);
  assert.ok(!g.ship.activeContract);
  assert.equal(g.industrialFreight(job).need,0);
  assert.ok(g.acceptContract(job.id).ok);
  g=roundTrip(g);
  assert.equal(g.industrialFreight(),null);
  play(g,offer.eta-g.day);
  assert.equal(g.ship.location,offer.home);
  if(g.pendingEvent)g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
  const dock=g.industrialFreight();
  assert.equal(dock.basis,offer.cost);
  assert.equal(dock.held,12);
  assert.ok(dock.spot>0);
  const before=g.company.cash,profit=g.stats.trade?.profit??0;
  assert.ok(g.industrialAction('parts','union').ok);
  assert.equal(g.company.cash,before+2600);
  assert.equal(g.stats.trade.profit-profit,offer.margin);
  assert.equal(roundTrip(g).industrialFreight(),null);
});

test('PI14 optional freight respects existing cargo, pricing, job space and the deadline',()=>{
  const g=tenderGame(),job=g.contractBoard.contracts[0];
  assert.ok(g.buyGoods('parts',5).ok);
  const offer=g.industrialFreight(job);
  assert.equal(offer.need,7);
  assert.equal(offer.basis,g.market.hold.parts.cost);
  const stored=g.market.stations[g.ship.location].parts;
  const load=()=>g.industrialAction('load','union',job.id,offer.receipt);
  const stock=stored.stock;
  stored.stock=10;
  assert.ok(!load().ok);
  stored.stock=stock;
  assert.ok(!g.industrialAction('load','union','CT-missing',offer.receipt).ok);
  assert.ok(!g.industrialAction('load','freeholds',job.id,offer.receipt).ok);
  const full={...job,type:'Freight',cargoUnits:g.getCargoCapacity()-5};
  assert.match(g.industrialFreight(full).blocker,/cargo space/);
  g.day=28;
  assert.match(g.industrialFreight(job).blocker,/deadline/);
  assert.ok(!load().ok);
  assert.equal(g.market.hold.parts.qty,5);
});

test('PI17 optional cargo cannot spend the fuel money for a provisioned voyage',()=>{
  const g=tenderGame(),job=g.contractBoard.contracts[0];
  const {cost,receipt}=g.industrialFreight(job);
  g.ship.fuel=0;
  g.getProvisionQuote=()=>({fuel:30,cost:150});
  const q=g.getContractQuote(job);
  assert.ok(!q.blocker);
  assert.ok(g.fuelPurchase(q.provisions.fuel).cost>0);
  g.company.cash=cost+q.toll+q.provisionCost+q.robotCost;
  assert.match(g.industrialFreight(job).blocker,/departure/);
  assert.ok(!g.industrialAction('load','union',job.id,receipt).ok);
  assert.ok(!g.market.hold.parts);
});

test('PI15 an expired bid leaves the captain holding real stock and pays nothing',()=>{
  const g=tenderGame(),job=g.contractBoard.contracts[0],offer=g.industrialFreight(job);
  assert.ok(g.industrialAction('load','union',job.id,offer.receipt).ok);
  g.day=28;
  play(g,1);
  assert.equal(g.market.hold.parts.qty,12);
  assert.equal(g.powers.accounts.union.aid,0);
  assert.equal(g.market.hold.parts.cost,offer.cost);
});

test('PI16 an allied shortage can earn priority before the first yard without inventing a budget',()=>{
  for(const scenario of ['short','stocked','broke','no treaty']){
    const g=newTestGame();
    if(scenario!=='no treaty')industrialAlly(g,'union');
    g.market.stations['arclight-yard'].parts.stock=scenario==='stocked'?500:10;
    if(scenario==='broke')g.powers.accounts.union.cash=0;
    g.day=56;
    play(g,1);
    const offer=g.getIndustrialView().auction;
    assert.equal(offer?.buyer==='union',scenario==='short',scenario);
    if(scenario==='short'){
      assert.ok(offer.price>3000);
      assert.equal(g.getIndustrialView().ports.length,0);
      assert.equal(roundTrip(g).getIndustrialView().auction.price,offer.price);
    }
  }
});

test('PI7 an industrial raid spends treasury cash and permits a ceasefire through reload',()=>{
  let g=contestedSite();
  workDays(g,1);
  const port=g.outposts.project.port;
  assert.equal(g.powers.accounts.consortium.cash,381500);
  g=roundTrip(g);
  assert.equal(g.outposts.project.station.threat?.power,'consortium');
  assert.ok(!g.industrialAction('truce','union',port).ok);
  const cash=g.company.cash;
  assert.ok(g.industrialAction('truce','consortium',port).ok);
  assert.equal(g.company.cash,cash-12500);
  assert.equal(g.powers.accounts.consortium.cash,394000);
  assert.equal(g.outposts.project.station.threat,null);
  assert.equal(g.industrialAction('truce','consortium',port).ok,false);
  g=roundTrip(g);
  g.outposts.project.station.nextWarning=g.day+1;
  g.powers.accounts.consortium.nextAttack=0;
  workDays(g,1);
  assert.ok(!g.outposts.project.station.threat.power);
});

test('PI8 ignoring a faction attack damages the station and delays growth without taking title',()=>{
  let g=contestedSite();
  workDays(g,1);
  g=roundTrip(g);
  const port=g.outposts.project.port;
  const station=g.outposts.project.station;
  workDays(g,station.threat.due-g.day);
  assert.equal(station.breaches,1);
  assert.ok(station.integrity<100);
  assert.ok(g.outposts.projects[port]);
  assert.ok(g.powers.accounts.consortium.sales>0);
});

function workshopGame(){
  const g=testOffice(),p=g.outposts.project;
  const guard=g.getOutpostView().active.ships.find(x=>!x.guardBlocker);
  assert.ok(guard && g.outpostAction('guard',guard.id).ok);
  for(let i=0;i<16&&!g.getOutpostView().active.station.strength;i++)workDays(g,1);
  assert.ok(g.getOutpostView().active.station.strength);
  const ship=g.getFleetShip(guard.id).ship;
  if(g.pendingEvent)g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
  ship.compartments.hull=ship.integrity=16;
  const permission=g.outpostAction('station-workshop');
  assert.ok(permission.ok,permission.message);
  return g;
}

test('WD1 a shot-up guard can recover with funded orbital work, physical parts and a service delay',()=>{
  const g=workshopGame(),p=g.outposts.project,st=p.station;
  const watch=g.getOutpostView().active.station.watch[0];
  assert.ok(watch.repair.points>0&&!watch.repair.blocker);
  const e=g.getFleetShip(watch.id),count=g.stats.captainRepairs;
  const parts=p.stores.parts+st.parts;
  const cash=g.company.cash;
  play(g,1);
  assert.ok(st.guardParts>0 && st.guardParts<=3);
  assert.ok(st.guardExpense>0 && st.guardExpense<=STATION_RULES.workshop.cap);
  assert.equal(e.dailySpend.amount,st.guardExpense);
  assert.equal(g.stats.captainRepairs,count+1);
  assert.ok(g.company.cash<=cash-st.guardExpense);
  assert.ok(p.stores.parts+st.parts<=parts-st.guardParts);
  assert.equal(e.ship.yardWork.kind,'repairs');
  assert.equal(e.ship.yardWork.readyDay,g.day+1);
  assert.equal(g.getOutpostView().active.station.strength,0);
  const copy=roundTrip(g),cs=copy.outposts.project.station;
  assert.ok(cs.workshop);
  assert.equal(cs.guardExpense,st.guardExpense);
  assert.ok(copy.outpostAction('station-workshop').ok);
  play(copy,1);
  assert.ok(copy.getFleetShip(e.id).ship.integrity>16);
  assert.equal(cs.guardExpense,st.guardExpense);
  assert.deepEqual(fleetInvariants(copy),[]);
});

test('WD2 captain limits, reserve stock and approaching combat each prevent an automatic refit',()=>{
  const g=workshopGame(),p=g.outposts.project,st=p.station;
  const watch=()=>g.getOutpostView().active.station.watch[0];
  const e=g.getFleetShip(watch().id);
  e.orders.spendLimit=1;
  assert.match(watch().repair.blocker,/spending/);
  play(g,1);
  assert.equal(st.guardExpense,0);
  e.orders.spendLimit=null;
  p.stores.parts=5;st.parts=0;
  assert.match(watch().repair.blocker,/spare/);
  p.stores.parts=16;
  const staff=st.staff;
  st.staff=0;
  assert.match(watch().repair.blocker,/hire station workers/);
  st.staff=staff;
  st.threat={rival:'Red Winch Recovery',due:g.day+1,strength:28};
  assert.match(watch().repair.blocker,/intercept/);
});

test('WD7 HQ warns before a station walkout and tracks the repair shutdown until rehiring',()=>{
  const g=workshopGame(),p=g.outposts.project,st=p.station;
  const alert=()=>headquartersView(g).decisions.find(row=>row.anchor==='hq-colony-'+p.port && /Workers may resign|Station understaffed/.test(row.title));
  st.morale=30;
  assert.ok(alert().deadline>g.day && alert().deadline<=g.day+7);
  st.staff=0;
  assert.match(alert().consequence,/Guard repairs stopped/);
  st.morale=50;
  assert.match(alert().consequence,/Hire station workers/);
  assert.ok(g.outpostAction('station-staff').ok);
  assert.equal(alert(),undefined);
});

test('WD3 raiders leave stripped facilities alone and a saved cooldown follows the original calendar',()=>{
  const g=testOffice(),p=g.outposts.project,st=p.station;
  st.breaches=1;
  st.nextWarning=g.day+1;
  st.parts=0;p.stores.parts=0;
  play(g,1);
  assert.equal(st.threat,null);
  assert.equal(st.passed,1);
  assert.equal(st.nextWarning,g.day+STATION_RULES.review.delay);
  st.nextWarning=g.day+110;
  const copy=roundTrip(g);
  assert.equal(copy.outposts.project.station.nextWarning,st.nextWarning);
  assert.equal(copy.outposts.project.station.passed,1);
  assert.equal(copy.outposts.project.station.workshop,false);
});

function aidGame(ally=true){
  const g=contestedSite();
  g.factions.standing.consortium=55;
  const a=ally?industrialAlly(g):g.powers.accounts.consortium;
  Object.assign(a,{ships:5,offices:2,stock:60});
  workDays(g,1);
  return g;
}

test('WD4 a neighbour can cover a real attack with a paid launch and a saved ETA',()=>{
  let g=aidGame();
  const p=g.outposts.project,port=p.port,a=g.powers.accounts.consortium;
  const view=()=>g.getOutpostView().active.station;
  const bid=view().cover.find(b=>b.id==='consortium');
  assert.equal(bid.fee,2600);
  assert.equal(bid.eta,g.day+3);
  assert.ok(!bid.blocker);
  const book=()=>g.industrialAction('cover',bid.id,port,bid.receipt);
  const before=g.company.cash;
  assert.ok(!g.industrialAction('cover',bid.id,port,'bad').ok);
  assert.ok(book().ok);
  assert.ok(!book().ok);
  assert.equal(g.company.cash,before-bid.fee);
  assert.equal(a.cash,400800);
  assert.equal(a.stock,54);
  assert.equal(view().strength,0);
  g=roundTrip(g);
  assert.equal(view().threat.support.eta,bid.eta);
  assert.equal(view().cover.length,0);
  workDays(g,3);
  assert.equal(view().strength,bid.rating);
  workDays(g,view().threat.due-g.day);
  assert.equal(view().repelled,1);
  assert.equal(view().threat,null);
  assert.equal(g.powers.accounts.consortium.ships,5);
  assert.ok(view().nextWarning>=g.day+98);
  assert.equal(roundTrip(g).outposts.project.station.nextWarning,view().nextWarning);
  assert.deepEqual(fleetInvariants(g),[]);
});

test('WD5 a small relief squadron can fail and lose a hull while the fee stays paid',()=>{
  const g=aidGame(false),p=g.outposts.project,a=g.powers.accounts.consortium;
  a.ships=2;a.offices=0;
  const bid=g.getOutpostView().active.station.cover.find(b=>b.id==='consortium');
  assert.equal(bid.fee,4200);
  assert.ok(bid.rating<p.station.threat.strength);
  assert.ok(g.industrialAction('cover',bid.id,p.port,bid.receipt).ok);
  workDays(g,p.station.threat.due-g.day);
  assert.equal(a.ships,1);
  assert.equal(a.cash,402400);
  assert.equal(p.station.breaches,1);
  assert.equal(p.station.integrity,82);
});

test('WD6 a private guard cannot be hired without real spare ships, funds, stores or time',()=>{
  const g=aidGame(),p=g.outposts.project,a=g.powers.accounts.consortium;
  const bid=()=>g.getOutpostView().active.station.cover.find(b=>b.id==='consortium');
  const hire=()=>g.industrialAction('cover','consortium',p.port,bid().receipt);
  a.ships=1;
  assert.ok(!hire().ok);
  a.ships=3;a.cash=100;
  assert.ok(!hire().ok);
  a.cash=300000;a.stock=4;
  assert.ok(!hire().ok);
  a.stock=120;
  const before=g.company.cash;
  g.company.cash=500;
  assert.ok(!hire().ok);
  g.company.cash=before;
  workDays(g,5);
  assert.match(bid().blocker,/late/);
  assert.ok(!hire().ok);
  assert.equal(a.cash,300000);
  assert.equal(a.stock,120);
});

test('PI9 a paid frontier concession grows only on a rival claim and survives reload',()=>{
  let g=testOffice();
  g.day=28;
  const p=g.outposts.project.port;
  g.outposts.races['veil-ridge'].due=14;
  g.outposts.races['veil-ridge'].claimed=true;
  for(const a of Object.values(g.powers.accounts)){
    a.cash=850000;
    a.offices=2;
    a.ships=4;
    a.stock=130;
  }
  workDays(g,1);
  const owner=Object.keys(g.powers.accounts).find(id=>g.powers.accounts[id].settlement?.port==='veil-ridge');
  assert.ok(owner);
  assert.ok(g.powers.accounts[owner].spending>=156000);
  assert.equal(g.powers.accounts[owner].settlement.people,0);
  g=roundTrip(g);
  workDays(g,84);
  assert.ok(g.powers.accounts[owner].settlement.people>0);
  assert.ok(!Object.values(g.powers.accounts).some(a=>a.settlement?.port===p));
});

test('YST1 a carrier pays from its own route account, takes one ship and cannot repeat the purchase',()=>{
  const g=yardForSale(), v=g.designOfficeView(), buyer='hornore-primary';
  const sale=signYardSale(g,buyer), before=g.getCompanyAccounts(buyer), cash=g.company.cash, fleet=g.fleet.length;
  const accounts=g.outposts.project.accounts.totals.sales;
  for(const change of [{down:sale.down+1},{total:999999},{registry:'unrelated'},{line:1}])
    assert.equal(g.designOfficeAction(v.port,{...sale,...change}).ok,false);
  assert.equal(g.company.cash,cash);
  officeDo(g,sale);
  assert.equal(g.designOfficeAction(v.port,sale).ok,false);
  assert.equal(g.designOfficeAction(v.port,{kind:'launch'}).ok,false);
  const saved=roundTrip(g);
  assert.equal(saved.company.cash,cash+sale.down);
  assert.equal(saved.outposts.project.accounts.totals.sales,accounts+sale.down);
  assert.equal(saved.getCompanyAccounts(buyer).cash,before.cash-sale.down);
  assert.equal(saved.getCompanyAccounts(buyer).units,before.units+1);
  assert.equal(saved.fleet.length,fleet);
  assert.equal(saved.designOfficeView().site.sold,1);
  assert.equal(saved.designOfficeView().sales[0].balance,sale.total-sale.down);
  assert.ok(!saved.designOfficeView(null,{hull:'Icebird'}).bids.some(b=>b.id===buyer));
});

test('YST2 concurrent builds use separate materials, survive save and honour independent cancellation and launch',()=>{
  let g=yardForSale();
  const order={kind:'ship',line:1,hull:'Icebird',name:'Personal ship'};
  const v=g.designOfficeView(null,order), stock=g.outposts.project.stores.metals;
  officeDo(g,order);
  assert.equal(g.outposts.project.stores.metals,stock-v.ship.spec.metals);
  assert.equal(g.designOfficeAction(v.port,order).ok,false);
  g=roundTrip(g);
  assert.equal(g.designOfficeView().line.work.name,'Shoal');
  const cash=g.company.cash;
  officeDo(g,{kind:'cancel',line:1});
  assert.equal(g.company.cash,cash+Math.floor(v.ship.spec.cash/2));
  assert.equal(g.outposts.project.stores.metals,stock-v.ship.spec.metals);
  workDays(g,1);
  officeDo(g,order);
  officeDo(g,signYardSale(g,'windlass'));
  // The interval between raids varies. Arrange an unopposed attack on the
  // last shift so this tests the yard's pause independently of raid frequency.
  const station=g.outposts.project.station;
  station.nextWarning=g.day+v.ship.spec.days+1;
  workDays(g,v.ship.spec.days-1);
  station.integrity=70;
  const breaches=station.breaches;
  station.threat={rival:'Bent Rail Salvage',strength:51,due:g.day+1};
  workDays(g,1);
  assert.equal(station.breaches,breaches+1);
  assert.equal(station.integrity,40);
  const interrupted=g.designOfficeView(null,{line:1});
  assert.match(interrupted.blocked,/integrity/);
  assert.equal(interrupted.line.work.elapsed,v.ship.spec.days-1);
  assert.ok(g.outpostAction('station-repair').ok);
  workDays(g,1);
  assert.ok(g.designOfficeView(null,{line:1}).ready);
  officeDo(g,{kind:'launch',line:1});
  assert.equal(g.fleet.at(-1).ship.name,'Personal ship');
  assert.equal(g.designOfficeView().site.sold,1);
  assert.equal(g.designOfficeView().site.launched,1);
});

test('YST3 a delivery can default or be paid in full and never credits uncollected instalments',()=>{
  const base=yardForSale();
  for(const buyer of ['hornore-primary','windlass']){
    let g=roundTrip(base);
    const sale=signYardSale(g,buyer);
    officeDo(g,sale);
    workDays(g,6);
    assert.equal(g.designOfficeView().site.collected,sale.down);
    g=roundTrip(g);
    for(let i=0;i<105 && g.designOfficeView().sales[0].active;i++)workDays(g,7);
    const {site,sales}=roundTrip(g).designOfficeView();
    assert.equal(sales[0].active,false);
    assert.equal(sales[0].failed,buyer==='hornore-primary');
    assert.equal(site.lost+site.collected,sale.total);
    assert.equal(site.collected,sales[0].paid);
    workDays(g,7);
    assert.equal(g.designOfficeView().site.collected,site.collected);
  }
});

test('YST4 growing a colony unlocks a third slip, losing residents only pauses the colony works',()=>{
  let g=testOffice();
  buildSurface(g);
  play(g,COLONY_RULES.landing.days);
  workDays(g,2);
  assert.ok(g.outpostAction('colony-district','C1:housing').ok);
  workDays(g,6);
  for(let i=0;i<3;i++){ assert.ok(g.outpostAction('colony-land').ok); workDays(g,5); }
  openTestYard(g);
  officeDo(g,{kind:'save',plan:testClass});
  officeDo(g,{kind:'expand',index:1});
  assert.ok(!g.designOfficeView().expansion);
  workDays(g,32);
  assert.match(g.designOfficeView().expansion.blocker,/36 residents/);
  assert.ok(g.outpostAction('colony-land').ok);
  workDays(g,5);
  officeDo(g,{kind:'expand',index:2});
  workDays(g,40);
  for(const line of [0,1,2])officeDo(g,{kind:'ship',line,hull:'Icebird',name:'Yard '+line});
  g=roundTrip(g);
  g.outposts.project.colony.population=32;
  workDays(g,1);
  assert.deepEqual(g.designOfficeView().slips.map(r=>r.line.work.elapsed),[1,1,0]);
  assert.equal(g.designOfficeAction(g.outposts.project.port,{kind:'expand',index:3}).ok,false);
});

test('YST5 legacy yards stay usable, malformed credit and excess slips are ignored',()=>{
  const g=yardForSale(), port=g.outposts.project.port;
  const raw=g.toSave(), yard=raw.designOffice.yards[port];
  delete yard.extra;
  delete yard.work.total;
  delete raw.designOffice.sales;
  const next=GameSession.fromSave(raw);
  assert.equal(next.designOfficeView().slips.length,1);
  assert.equal(next.designOfficeView().line.work.total,yard.work.cash);
  raw.designOffice.sales={windlass:{port,total:1e13,day:5}};
  yard.extra=Array(4).fill({built:true});
  const restored=GameSession.fromSave(raw);
  assert.equal(restored.designOfficeView().sales.length,0);
  assert.ok(restored.designOfficeView().slips.length<=3);
});

import { shipPlan, boardingPlan, commandContext } from '../src/engine/CombatCommand.js';

test('CMDX1 legacy defaults, validation and previews leave the next roll untouched', () => {
  const raw = newFormationBattleGame().game.toSave();
  delete raw.commandOrders;
  raw.pendingCombat.control = 'bad';
  const g = GameSession.fromSave(raw);
  assert.equal(g.commandOrders.combat, 'manual');
  assert.equal(g.commandOrders.boarding, 'manual');
  assert.equal(g.pendingCombat.control, undefined);
  assert.equal(g.setCommandOrder('minimum', '99').ok, false);
  assert.equal(g.setCommandOrder('approach', 'overcharge').ok, false);
  const state = g.rng.getState();
  g.setCommandOrder('combat', 'assist');
  assert.equal(shipPlan(g).tactic.id, 'guns');
  assert.equal(g.runInstant(), undefined);
  assert.deepEqual(g.rng.getState(), state);
});

test('CMDX2 watched and instant captain use the same rounds, sortie, stores and damage', () => {
  const { game } = newFormationBattleGame();
  game.setCommandOrder('air', 'screen');
  game.setCommandOrder('combat', 'instant');
  const a = roundTrip(game), b = roundTrip(game);
  const outcome = a.runInstant().outcome;
  b.takeCommand('watch');
  let r;
  for (let i = 0; i < 8 && b.pendingCombat; i++) r = b.captainStep();
  assert.equal(r.outcome, outcome);
  assert.equal(outcome, 'surrendered');
  assert.deepEqual(a.lastEventResult, b.lastEventResult);
  assert.match(a.lastEventResult.changes.join(' '), /Flint 1/);
  assert.deepEqual(a.rng.getState(), b.rng.getState());
  assert.deepEqual(a.ship, b.ship);
  assert.deepEqual(a.toSave().fleet, b.toSave().fleet);
});

test('CMDX3 take over, save and resume, then finish under new orders', () => {
  const { game } = newFormationBattleGame();
  game.setCommandOrder('combat', 'watch');
  game.captainStep();
  game.takeCommand('manual');
  const g = roundTrip(game);
  assert.equal(commandContext(g).mode, 'manual');
  assert.equal(g.commandOrders.combat, 'watch');
  assert.equal(g.pendingCombat.round, 2);
  assert.ok(g.combatRound('guns').ok);
  g.setCommandOrder('objective', 'avoid');
  assert.equal(shipPlan(g).tactic.id, 'run');
  g.takeCommand('instant');
  assert.ok(g.runInstant().over);
  assert.match(g.lastEventResult.changes.join(' '), /Captain · 1\./);
});

test('CMDX4 retreat takes priority over attack and flight launch and can fail', () => {
  const { game } = newFormationBattleGame();
  game.ship.integrity = 60;
  game.setCommandOrder('retreat', '60');
  game.setCommandOrder('air', 'intercept');
  game.setCommandOrder('objective', 'engage');
  assert.equal(shipPlan(game).tactic.id, 'run');
  assert.ok(!shipPlan(game).craft);
  game.takeCommand('instant');
  game.rng.int = (lo, hi) => hi;
  assert.equal(game.runInstant().outcome, 'drawn');
});

test('CMDX5 captain seeks surrender, stops for manual boarding and leaves custody to the player', () => {
  const g = flyToCrewLead(personalRescueLead(113));
  const { id } = g.getCrewDisasters()[0];
  assert.ok(g.crewDisasterAction('fight-rescue', id).ok);
  g.setCommandOrder('combat', 'instant');
  assert.equal(g.runInstant().outcome, 'surrendered');
  assert.equal(commandContext(g).kind, 'boarding');
  assert.equal(g.captainStep(id + 10).ok, false);
  g.setCommandOrder('boarding', 'watch');
  g.takeCommand('manual', id);
  const a = roundTrip(g);
  assert.equal(commandContext(a).mode, 'manual');
  a.takeCommand('instant', id);
  assert.equal(a.runInstant().outcome, 'secured');
  assert.equal(a.getCrewDisasters()[0].cutter.stage, 'custody');
  assert.equal(a.runInstant(), undefined);
  assert.match(a.lastEventResult.changes.join(' '), /Captain · /);
  assert.ok(a.crewDisasterAction('release-pirates', id).ok);
});

test('CMDX6 risky cutter holds for orders without consuming randomness', () => {
  const g = cutterFixture();
  const { id } = g.getCrewDisasters()[0];
  g.crewDisasters.cases.find(r => r.id === id).boarding.hull = 10;
  g.setCommandOrder('minimum', '90');
  g.setCommandOrder('boarding', 'instant');
  const state = g.rng.getState();
  assert.match(boardingPlan(g,id).blocker, /below/);
  assert.equal(g.runInstant().ok, false);
  assert.equal(commandContext(g).mode, 'manual');
  assert.deepEqual(g.rng.getState(), state);
  assert.equal(g.getCrewDisasters()[0].cutter.stage, 'approach');
});

test('CMDX7 failed automatic boarding causes real injuries and loss', () => {
  const g = cutterFixture();
  g.setCommandOrder('boarding', 'instant');
  let first = true;
  g.rng.int = (lo, hi) => { if (first) { first = false; return hi; } return lo; };
  assert.equal(g.runInstant().outcome, 'failed');
  assert.equal(g.lastEventResult.outcome, 'failure');
  assert.ok(g.crewDisasters.cases[0].people.some(row => row.fate === 'dead'));
  assert.match(g.lastEventResult.changes.join(' '), /Injured/);
});

test('CMDX8 remote fleet withdrawal thresholds persist independently of flagship', () => {
  const { game, id } = newRemoteCombatGame({ weak: false, threat: 64 });
  assert.ok(game.fleetCommandAction('order', id, 'retreat-hull', '75').ok);
  const g = roundTrip(game);
  assert.equal(g.fleetCommand.groups[0].retreatHull, 75);
  assert.equal(g.commandOrders.retreat, '45');
});

test('CMDX9 a damaged lone ship can lose despite immediate escape orders', () => {
  const g = newTestGame({ seed: 36 });
  g.ship.integrity = 27;
  Combat.startCombat(g, 'raiders', { threat: 90 });
  g.setCommandOrder('combat', 'instant');
  const a = roundTrip(g);
  assert.equal(a.runInstant().outcome, 'beaten');
  assert.ok(a.ship.integrity <= 25);
  assert.equal(a.lastEventResult.outcome, 'failure');
});

test('CMDX10 captain spends a surge cell only with permission and keeps one watch aboard', () => {
  const g = cutterFixture();
  const { id } = g.getCrewDisasters()[0];
  g.ship.boardingKit = { armour: 'standard', cells: 1 };
  assert.equal(boardingPlan(g,id).mode, 'stun');
  g.setCommandOrder('approach','surge');
  const plan = boardingPlan(g,id);
  assert.equal(plan.mode, 'surge');
  assert.ok(plan.team.length < g.activeCrew().length);
  assert.equal(g.ship.boardingKit.cells, 1);
  assert.ok(g.captainStep(id).ok);
  assert.equal(g.ship.boardingKit.cells, 0);
});

test('CMDX11 orders carry through a rescue without skipping custody or spending another round', () => {
  const g = flyToCrewLead(personalRescueLead(113));
  const { id } = g.getCrewDisasters()[0];
  g.setCommandOrder('combat', 'instant');
  g.setCommandOrder('boarding', 'instant');
  assert.ok(g.crewDisasterAction('fight-rescue', id).ok);
  assert.equal(g.runInstant().outcome, 'secured');
  assert.equal(g.getCrewDisasters()[0].cutter.stage, 'custody');
  assert.match(g.lastEventResult.changes.join(' '), /Captain · 1/);
  const state = g.rng.getState();
  assert.equal(g.runInstant(), undefined);
  assert.deepEqual(g.rng.getState(), state);
});

function plottedLead(seed = 27) {
  const g = newTestGame({ seed });
  Combat.startCombat(g, 'raiders');
  assert.ok(g.plotBattle('open').ok);
  return g;
}

const previewTurn = (g, tactic = 'guns') => g.getCombatView().tactics.find(t => t.id === tactic).projection;

test('TPX1 tactical preview is pure, a planned burn survives reload and both sides move to their marks', () => {
  const g = plottedLead();
  const rng = g.rng.getState();
  assert.ok(g.plotBattle('point','flagship',600,150).ok);
  const p = previewTurn(g);
  assert.ok(p.ships[0].end.x > p.ships[0].start.x && p.ships[0].end.x < 600);
  assert.ok(p.enemy.x < p.hostile.x);
  assert.equal(g.pendingCombat.round,1);
  assert.deepEqual(g.rng.getState(),rng);
  const h = roundTrip(g);
  const q = previewTurn(h);
  assert.deepEqual(p.ships[0].end, q.ships[0].end);
  assert.ok(h.combatRound('guns').ok);
  assert.deepEqual(h.pendingCombat.plot.enemy, q.enemy);
  assert.deepEqual(h.pendingCombat.plot.ships.flagship, q.ships[0].end);
  assert.ok(!h.pendingCombat.plot.ships.flagship.goal);
  assert.equal(h.pendingCombat.range, q.ships[0].range);
});

test('TPX2 braking takes thrust, drive damage limits the turn and closing takes time', () => {
  const g = plottedLead();
  const before = previewTurn(g, 'close').ships[0];
  assert.equal(before.range, 'long');
  g.combatRound('close');
  g.ship.compartments.engines = 12;
  g.plotBattle('brake','flagship');
  const h = previewTurn(g).ships[0];
  assert.ok(h.thrust < before.thrust);
  assert.ok(h.end.x > h.start.x);
  assert.ok(h.end.vx < h.start.vx);
});

test('TPX3 the bow can turn a weapon off target, aiming back restores the shot', () => {
  const g = plottedLead();
  g.plotBattle('point','flagship',32,40);
  g.plotBattle('bow','flagship');
  const attack = () => g.getCombatView().tactics.find(t => t.id === 'guns');
  assert.ok(attack().masked);
  assert.equal(attack().hit,null);
  assert.equal(attack().usesMissile,false);
  g.plotBattle('bow','flagship');
  assert.ok(attack().hit>0);
  g.plotBattle('bow','flagship');
  g.combatRound('guns');
  assert.equal(g.tacticalPlayback.ships[0].fired,false);
});

test('TPX4 a screen order needs a real intercept and the exposed freighter takes the hit', () => {
  const { game:g, carrierId, freighterId, escortId } = newFormationBattleGame();
  g.plotBattle('open');
  g.setBattleOrder(escortId,'hold');
  assert.equal(previewTurn(g).guard,carrierId);
  g.plotBattle('point',carrierId,650,32);
  const p = previewTurn(g);
  assert.equal(p.target,freighterId);
  assert.ok(!p.guard);
  const cargo = g.getFleetShip(freighterId).ship;
  const hull = cargo.integrity;
  g.rng.int = (lo,hi) => lo;
  g.combatRound('guns');
  assert.ok(cargo.integrity<hull);
  assert.equal(g.stats.escortScreens ?? 0,0);
});

test('TPX5 committed return fire still lands after a disabling hit', () => {
  const g = plottedLead();
  g.pendingCombat.enemyHull = 1;
  const hull = g.ship.integrity;
  g.rng.int = (lo,hi) => lo;
  const r = g.combatRound('guns');
  assert.equal(r.outcome,'surrendered');
  assert.ok(g.ship.integrity < hull);
  assert.ok(g.tacticalPlayback.incoming);
});

test('TPX6 formation shift, escort orders and carrier fuel persist through a command handoff', () => {
  const { game:g, carrierId, freighterId, escortId } = newFormationBattleGame();
  g.plotBattle('open');
  g.plotBattle('select',escortId);
  g.plotBattle('group',escortId,265,300);
  assert.equal(Object.values(g.pendingCombat.plot.ships).filter(r=>r.goal).length,4);
  assert.ok(g.setBattleOrder(escortId,'screen',freighterId).ok);
  const w = g.getCombatView().wing[0];
  assert.ok(g.launchCombatSortie(w.id,'intercept',carrierId).ok);
  const h = roundTrip(g);
  assert.equal(h.pendingCombat.plot.selected,escortId);
  assert.ok(h.captainStep().ok);
  assert.equal(h.tacticalPlayback.wing.length,1);
  assert.ok(h.getCombatView().wing[0].fuel < w.fuel);
  h.takeCommand('watch');
  h.plotBattle('reset');
  assert.equal(commandContext(h).mode,'manual');
});

test('TPX7 reject invalid commands and discard corrupt and foreign tracks', () => {
  const g = plottedLead();
  assert.equal(g.plotBattle('point','flagship',NaN,9).ok,false);
  assert.equal(g.plotBattle('point','FS-99',15,30).ok,false);
  assert.equal(g.plotBattle('tactic','unknown').ok,false);
  const raw = JSON.parse(JSON.stringify(g.toSave()));
  const plot = raw.pendingCombat.plot;
  plot.selected = 'FS-9';
  plot.ships['FS-9'] = plot.enemy;
  plot.ships.flagship.x = -2500;
  plot.ships.flagship.vx = 400;
  const clean = GameSession.fromSave(raw).pendingCombat.plot;
  assert.deepEqual(Object.keys(clean.ships),['flagship']);
  assert.equal(clean.selected,'flagship');
  assert.equal(clean.ships.flagship.x,32);
  assert.equal(clean.ships.flagship.vx,125);
});

test('TPX8 tactical captain resolves the same turns at both speeds', () => {
  const g = plottedLead();
  g.plotBattle('point','flagship',250,292);
  const a = roundTrip(g), b = roundTrip(g);
  a.takeCommand('instant');
  b.takeCommand('watch');
  const result = a.runInstant();
  let watched;
  for (let i=0; i<8 && b.pendingCombat; i++) watched = b.captainStep();
  assert.ok(result.over && watched.over);
  assert.equal(result.outcome,watched.outcome);
  assert.deepEqual(a.lastEventResult,b.lastEventResult);
  assert.deepEqual(a.rng.getState(),b.rng.getState());
});

function breachFixture(g) {
  g.ship.applyDamage(g.ship.integrity - 26);
  Combat.startCombat(g, 'raiders', { threat:95 });
  for (let i=0; i<12 && g.pendingCombat; i++) Combat.combatRound(g, 'close');
  assert.equal(g.pendingCombat, null);
  assert.equal(g.stats.destroyedShips, 1);
  assert.deepEqual(fleetInvariants(g), []);
  assert.deepEqual(fleetInvariants(roundTrip(g)), []);
  return roundTrip(g);
}

test('LOSS1 a final breach leaves a survivor ashore without an asset', () => {
  const g = breachFixture(newTestGame({seed:50}));
  assert.equal(g.comeback.reason, 'destroyed');
  assert.equal(g.comeback.ashore,true);
  assert.equal(g.isOver,false);
  assert.equal(g.getCareer().netWorth.shipValue,0);
  assert.ok(!g.repairShip('ALL').ok);
  assert.ok(g.stats.crewDeaths > 0);
  assert.equal(g.ship.integrity,0);
});

test('LOSS2 the berthed launch evacuates the founders and the other crew have individual fates', () => {
  const g = breachFixture(newHangarGame({seed:50}));
  assert.equal(g.ship.name,'Survey Launch');
  assert.equal(g.status,'freeplay');
  assert.equal(g.company.crew.length,2);
  assert.ok(g.company.crew.some(c => c.isPartner));
  assert.equal(g.stats.flagshipsLost,1);
  const c = g.crewDisasters.cases[0];
  assert.equal(c.name,'Kittiwake');
  assert.equal(c.people.length,6);
  assert.equal(c.due,g.day+5);
  assert.ok(c.people.some(row=>row.fate==='dead'));
  assert.ok(c.people.some(row=>row.fate==='pods'));
  g.lastEventResult = null;
  const fuel = g.ship.fuel;
  assert.ok(g.crewDisasterAction('rescue',c.id).ok);
  assert.equal(g.ship.fuel, fuel - g.getDailyFuelBurn());
  assert.equal(roundTrip(g).crewDisasters.cases[0].phase,'closed');
  assert.ok(!g.crewDisasterAction('rescue',c.id).ok);
});

test('LOSS3 an available reserve ship becomes flagship exactly once', () => {
  const start = newFleetCommandGame({seed:50});
  const count = start.fleet.length;
  const g = breachFixture(start);
  assert.equal(g.fleet.length,count-1);
  assert.ok(g.founder);
  assert.ok(!g.fleet.some(e=>e.ship.name===g.ship.name));
  assert.equal(g.isOver,false);
});

test('LOSS4 a remote freighter can break up while withdrawing. The group survives reload', () => {
  let {game:g} = newRemoteCombatGame({seed:810,threat:98});
  g.advanceDay();
  let group=g.fleetCommand.groups[0];
  const lead=group.run.contact.lead;
  group.run.contact.rng={seed:1,state:1};
  for (const {id} of group.members) {
    const ship=g.getFleetShip(id).ship;
    ship.applyDamage(ship.integrity-26);
    ship.compartments.engines=20;
  }
  for(let i=0;i<8 && group.run?.contact;i++)g.advanceDay();
  assert.equal(g.stats.destroyedShips,1);
  assert.equal(group.battleReports[0].damage[0].hull,0);
  assert.ok(!g.getFleetShip(lead));
  g=roundTrip(g);
  assert.ok(!g.fleetCommand.groups[0].members.some(r=>r.id===lead));
  assert.deepEqual(fleetInvariants(g),[]);
  assert.ok(g.crewDisasters.cases.length);
});

test('LOSS5 a docked supplier can book fuel without paying twice after reload', () => {
  let g=newFleetCommandGame({seed:777,shipCount:2});
  const e=g.fleet[0];
  e.ship.location='veil-pivot';
  e.ship.fuel=4;
  requestPortFuel(g,e,4);
  g=roundTrip(g);
  const [c]=g.getFleetReliefView();
  const cash=g.company.cash;
  assert.ok(c.docked && c.canBook);
  assert.ok(g.fleetCommandAction('relief-tender',e.id).ok);
  g=roundTrip(g);
  assert.ok(!g.fleetCommandAction('relief-tender',e.id).ok);
  assert.equal(g.company.cash,cash-c.cost);
  g.advanceDay();
  assert.ok(!g.getFleetShip(e.id).rescue);
  assert.equal(g.getFleetShip(e.id).ship.fuel,8);
});

test('LOSS6 the owner can delegate local work and the watch stops at a decision', () => {
  const g=newHangarGame({seed:50});
  g.ship.location='arclight-yard';
  g.contractBoard.contracts=[];
  g.contractBoard.refreshContracts(g.day,g.ship.location,{reputation:50});
  const q=g.watchQuote('security');
  assert.ok(q.chance>=70 && q.margin>=250*q.days);
  assert.ok(!g.runSchedule(365,'security').ok);
  const start=g.company.cash;
  assert.ok(g.runSchedule(30,'security').ok);
  assert.equal(g.scheduleReview.cashChange,g.company.cash-start);
  assert.equal(g.ship.activeContract.id,q.job.id);
  assert.ok(g.hasBlockingEvent);
  assert.deepEqual(roundTrip(g).scheduleReview,g.scheduleReview);
  assert.ok(!g.runSchedule(30,'security').ok);
});

test('LOSS7 loss in transit closes a paid contract and keeps its lane for rescue', () => {
  const g = newHangarGame({seed:50});
  g.ship.location = 'arclight-yard';
  g.contractBoard.contracts = [];
  g.contractBoard.refreshContracts(g.day,g.ship.location,{reputation:50});
  const {job,lead} = g.watchQuote('security');
  const cash = g.company.cash;
  const trip = g.roundTripCash(job);
  assert.ok(Number.isSafeInteger(trip.expected) && trip.failed < trip.expected);
  assert.equal(g.company.cash,cash);
  assert.ok(g.acceptContract(job.id,null,false,lead).ok);
  const next = breachFixture(g);
  assert.equal(next.stats.missionsFailed,1);
  assert.ok(!next.ship.activeContract && !next.ship.travelPlan);
  const record = next.crewDisasters.cases[0];
  assert.equal(record.from, job.origin);
  assert.equal(record.to, job.destination);
  assert.ok(!next.crewDisasterAction('rescue',record.id).ok);
});

test('LOSS8 station statements use the site ledger and never book goods', () => {
  const g = stationForColony();
  const before = JSON.stringify(g.outposts.projects);
  const [row] = g.getSiteStatements();
  assert.deepEqual(row.book, g.getOutpostView().active.accounts);
  assert.equal(row.offer,0);
  assert.equal(JSON.stringify(g.outposts.projects),before);
});

test('LOSS9 a docked formation releases a reserve and another captain takes command', () => {
  const g = newFleetCommandGame({seed:50,shipCount:3});
  assert.ok(g.fleetCommandAction('create','Rook').ok);
  const group = g.fleetCommand.groups[0];
  const [a,b] = g.fleet;
  for (const e of g.fleet) assert.ok(g.fleetCommandAction('assign',e.id,group.id,'cargo').ok);
  assert.equal(group.commander,a.id);
  const second = a.crew.findIndex(p=>p!==a.ship.captain);
  assert.ok(g.fleetCommandAction('successor',a.id,second).ok);
  assert.equal(g.commandReserve(),a);
  const next = breachFixture(g);
  assert.equal(next.isOver,false);
  assert.equal(next.ship.name,a.ship.name);
  assert.equal(next.fleet.length,1);
  const remaining = next.fleetCommand.groups[0];
  assert.deepEqual(remaining.members.map(m=>m.id),[b.id]);
  assert.equal(remaining.commander,b.id);
  assert.equal(next.company.crew.filter(p=>p.isFounder).length,1);
  assert.equal(next.ship.captain.name,a.ship.captain.name);
  assert.equal(next.company.crew.find(p=>p.personnelId===next.flagshipDeputy).name,a.crew[second].name);
});

test('LOSS10 committed formations, full ships and stored hulls stay unavailable', () => {
  const g = newFleetCommandGame({seed:50,shipCount:2});
  const [e] = g.fleet;
  assert.ok(g.fleetCommandAction('create','Rook').ok);
  const group = g.fleetCommand.groups[0];
  assert.ok(g.fleetCommandAction('assign',e.id,group.id,'cargo').ok);
  for (const field of ['run','patrol','order']) {
    group[field] = {mode:'work'};
    assert.ok(!g.commandReserve());
    group[field] = null;
  }
  e.ship.laidUp = true;
  assert.ok(!g.commandReserve());
  e.ship.laidUp = false;
  e.ship.maxCrew = e.crew.length;
  assert.ok(!g.commandReserve());
});

test('LOSS11 compulsory home fuel is bought once, at origin, on both cash outcomes', () => {
  const replay = fuel => {
    const g = newHangarGame({seed:50});
    g.ship.location = 'arclight-yard';
    g.ship.fuel = fuel;
    const c = {id:'CT-43',type:'Survey',origin:g.ship.location,destination:'hollow-drift',payout:20032,
      durationDays:7,risk:74,premium:true,requiredCrewMinimum:3,requires:{sensors:55},expiryDay:8,notes:[]};
    g.contractBoard.contracts = [c];
    const cash = g.company.cash, q = g.getContractQuote(c), trip = g.roundTripCash(c,q);
    assert.equal(q.blocker,null);
    assert.equal(g.company.cash,cash);
    assert.equal(g.ship.fuel,fuel);
    assert.equal(trip.buy,0);
    const bills = g.getCashProjection(q.days).total - q.days*g.getDockFee();
    assert.ok(g.acceptContract(c.id).ok);
    assert.equal(g.company.cash, cash + q.advance - q.provisions.cost - trip.departure.cost);
    assert.equal(trip.beforeSettlement,g.company.cash-bills);
    return trip;
  };
  const lean = replay(1), full = replay(100);
  assert.deepEqual(lean.departure,{units:57,cost:3990});
  for (const key of ['expected','failed','beforeSettlement']) assert.equal(full[key]-lean[key],3990);
});

test('LOSS12 captains spend once within cap and wait for the yard, even across a reload', () => {
  const g = newFleetCommandGame({seed:50,shipCount:2});
  const [e] = g.fleet;
  e.ship.compartments.weaponsBay = 18;
  assert.ok(g.setFleetOrder(e.id,'spendLimit',1000).ok);
  g.advanceDay();
  const work = e.ship.yardWork, cost = g.stats.captainRepairCost;
  assert.deepEqual(work.keys,['weaponsBay']);
  assert.equal(e.ship.compartments.weaponsBay,18);
  assert.ok(cost > 0 && cost <= 1000);
  assert.equal(cost,e.dailySpend.amount);
  assert.equal(cost,g.stats.lifetime.repair);
  const next = roundTrip(g);
  assert.ok(next.setFleetOrder(e.id,'spendLimit',0).ok);
  next.advanceDay();
  assert.equal(next.fleet[0].ship.compartments.weaponsBay,18+work.points);
  assert.equal(next.stats.captainRepairs,1);
  assert.equal(next.stats.captainRepairCost,cost);
  assert.equal(next.fleetRepairPlan(next.fleet[0]).points,0);
});

test('LOSS13 watch services the selected equipment and leaves the cash reserve alone', () => {
  for (const [role,key] of [['security','weaponsBay'],['survey','sensors'],['freight','cargoBay']]) {
    const g = newHangarGame({seed:50});
    g.ship.location = 'arclight-yard';
    g.ship.compartments[key] = 30;
    const cash = g.company.cash;
    assert.ok(g.setCashReserveDays(14).ok);
    g.company.cash = g.getCashProjection(14).total;
    assert.match(g.watchQuote(role).issue,/reserve/);
    g.company.cash = cash;
    const {repair} = g.watchQuote(role);
    assert.equal(repair.system,key);
    assert.ok(g.runSchedule(30,role).ok);
    assert.ok(g.day > repair.days);
    assert.ok(g.ship.compartments[key] >= 60);
    assert.equal(g.stats.captainRepairCost,repair.cost);
    assert.equal(roundTrip(g).stats.captainRepairs,1);
  }
});

test('LOSS14 repeat relief payments cannot buy perfect loyalty or reduce earned trust', () => {
  const g = newTestGame();
  const person = g.company.crew.find(c => !c.isFounder && !c.isPartner);
  const job = g.contractBoard.generateContract(g.day, g.currentSystem, g.reputation, null, { to:'arclight-yard',kind:'Freight' });
  for (const [initial,response,expected] of [[94,'backed',95],[95,'heard',95],[99,'backed',99],[99,'dismissed',93]]) {
    const id = 'trust-' + initial + response;
    person.loyalty = initial;
    rememberJob(g.day,[person],g.ship,{...job,id},'FAILURE');
    assert.ok(g.reviewCrewJob('flagship',person.name,id,response).ok);
    assert.equal(person.loyalty,expected);
  }
});

test('LOSS15 a short watch names the staffing gap before spending or looking for work', () => {
  const g = newHangarGame({seed:50});
  g.ship.location = 'arclight-yard';
  g.ship.compartments.weaponsBay = 29;
  for (const c of g.company.crew) if (!c.isFounder && !c.isPartner) c.injuredDays = 4;
  const before = g.company.cash;
  assert.match(g.watchQuote('security').issue,/fit crew to launch/);
  assert.ok(!g.runSchedule(30,'security').ok);
  assert.equal(g.company.cash,before);
  assert.equal(g.stats.captainRepairs,0);
});

test('RCV1 the old terminal save resumes ashore and a real employer funds one salary across reloads', () => {
  const save = breachFixture(newTestGame({seed:50})).toSave();
  delete save.comeback;
  save.status = 'lost';
  save.endReason = 'destroyed';
  let g = GameSession.fromSave(save);
  assert.equal(g.isOver,false);
  assert.equal(g.comeback.ashore,true);
  const cash = g.company.cash, q = g.brokerView().offers[0];
  const funds = g.getCompanyAccounts(q.firm).cash;
  assert.ok(g.careerAction('sign',q.firm).ok);
  assert.equal(g.getCompanyAccounts(q.firm).cash,funds-q.days*q.wage-q.bonus);
  assert.equal(g.comeback.savings,0);
  assert.ok(!g.careerAction('sign',q.firm).ok);
  assert.ok(!g.careerAction('rent').ok);
  g.advanceDay();
  g = roundTrip(g);
  assert.ok(g.careerAction('finish').ok);
  assert.equal(g.day,q.start+q.days);
  assert.equal(g.comeback.jobs,1);
  assert.equal(g.comeback.savings,q.days*q.wage+q.bonus*g.comeback.successes);
  assert.equal(g.company.cash,cash-q.days*45);
  const salary = g.comeback.savings;
  assert.ok(!g.careerAction('finish').ok);
  assert.ok(g.careerAction('deposit').ok);
  assert.equal(g.company.cash,cash-q.days*45+salary);
  assert.ok(!roundTrip(g).careerAction('deposit').ok);
});

test('RCV2 a rental has no equity, expires, renews and returns the damage-adjusted bond only once', () => {
  let g = breachFixture(newTestGame({seed:50}));
  g.loan.balance = 0;
  g.loan.paidOffDay = 1;
  g.company.cash = 50000;
  assert.ok(g.careerAction('rent').ok);
  assert.equal(g.company.cash,46400);
  assert.equal(g.getCareer().netWorth.shipValue,0);
  const due = g.comeback.lease.until;
  g = roundTrip(g);
  assert.equal(g.comeback.lease.until,due);
  assert.ok(!g.careerAction('renew').ok);
  g.day = due;
  assert.match(g.getLaunchBlocker(10,'arclight-yard',2),/rental has expired/);
  assert.ok(g.careerAction('renew').ok);
  g.ship.applyDamage(10);
  const cash = g.company.cash;
  assert.ok(g.careerAction('return').ok);
  assert.equal(g.company.cash,cash+800);
  g = roundTrip(g);
  assert.ok(g.comeback.ashore && !g.careerAction('return').ok);
  assert.deepEqual(fleetInvariants(g),[]);
});

test('RCV3 rebuilding rolls old debt into a real bill and preserves the original due date', () => {
  let g = breachFixture(newTestGame({seed:50}));
  const before = g.company.cash, due = g.loan.nextDueDay, balance = g.loan.balance;
  assert.ok(g.careerAction('finance').ok);
  assert.equal(g.company.cash,before-5400);
  assert.equal(g.loan.balance,balance+21600);
  assert.equal(g.loan.nextDueDay,due);
  g = roundTrip(g);
  assert.equal(g.comeback.rebuilt,1);
  assert.equal(g.ship.templateId,'skiff');
  assert.ok(!g.careerAction('finance').ok);
  assert.deepEqual(fleetInvariants(g),[]);
});

test('RCV4 low credit blocks the loan, rental buyout gives equity, corrupt savings are discarded', () => {
  const g = breachFixture(newTestGame({seed:50}));
  g.loan.strikes = 3;
  g.company.cash = 40000;
  assert.ok(!g.careerAction('finance').ok);
  assert.ok(g.careerAction('rent').ok);
  assert.ok(g.careerAction('buyout').ok);
  assert.ok(!g.careerAction('return').ok);
  assert.equal(g.company.cash,10600);
  assert.ok(g.getCareer().netWorth.shipValue>0);
  const raw = g.toSave();
  raw.comeback.savings = -500;
  raw.comeback.job = {firm:'__proto__',days:500};
  const clean = GameSession.fromSave(raw);
  assert.equal(clean.comeback.savings,0);
  assert.equal(clean.comeback.job,null);
});

test('RCV5 fresh Normal Derelict loses both hulls, reloads on salary and returns to paying work', () => {
  const start = newDerelictGame({seed:372324,tiered:true,pacing:'long',difficulty:'normal',
    archetypeId:'ex-navy-officer',commandStyle:'Measured',friend:{name:'Ari North',specialty:'navigator',pronouns:'she'}});
  const reckless = new AutoplayBot({snapshot:start.toSave(),seed:872324,style:'reckless',workPolicy:'mixed'});
  assert.deepEqual(reckless.run(23).invariantFailures,[]);
  const s = roundTrip(reckless.session);
  assert.equal(s.stats.flagshipsLost,2);
  assert.ok(s.comeback.ashore && s.comeback.job?.firm);
  const careful = new AutoplayBot({snapshot:s.toSave(),seed:2,style:'careful'});
  assert.deepEqual(careful.run(60).invariantFailures,[]);
  const g = roundTrip(careful.session);
  assert.ok(g.comeback.jobs && g.comeback.rebuilt);
  assert.ok(g.stats.missionsSucceeded > s.stats.missionsSucceeded);
});

test('RCV6 surrender retains debt and allows a dock shift, curing default and rental', () => {
  let g = newTestGame();
  openDefault(g);
  assert.ok(g.debtAction('surrender','flagship').ok);
  g = roundTrip(g);
  assert.ok(g.comeback.ashore && g.loan.balance>0 && g.getDebtRecovery().active);
  assert.ok(!g.careerAction('finance').ok);
  assert.ok(g.careerAction('shift').ok && g.careerAction('finish').ok);
  assert.equal(g.comeback.savings,180);
  assert.ok(g.debtAction('settle').ok);
  assert.ok(g.careerAction('rent').ok);
  assert.ok(!g.comeback.ashore && g.comeback.lease);
});

test('RCV7 a relief captain can split a bonus with a local pilot and missed bonuses return to the employer', () => {
  const g = breachFixture(newTestGame({seed:50}));
  const j = g.brokerView().offers[0];
  assert.ok(g.careerAction('sign',j.firm).ok);
  assert.ok(g.careerAction('pilot').ok && !g.careerAction('pilot').ok);
  const late = roundTrip(g), early = roundTrip(g);
  for (const s of [late, early]) {
    assert.ok(s.comeback.job.pilot);
    s.day = j.start+j.days;
    const cash = s.getCompanyAccounts(j.firm).cash;
    s.rng.int = () => s===early ? 1 : 100;
    finishPosting(s);
    assert.equal(s.comeback.savings,j.wage*j.days + (s===early ? j.bonus/2 : 0));
    assert.equal(s.getCompanyAccounts(j.firm).cash,cash + (s===early ? 0 : j.bonus));
  }
});

function heldCaptain() {
  const g = defaultAt(newTestGame(), 'kejik-gate');
  g.day += 2;
  g.inspectRecoveryHull('flagship',g.ship);
  return roundTrip(g);
}

test('RCV8 a held flagship permits relief work, payroll and berthing still run across a reload', () => {
  const g = heldCaptain();
  const q = g.brokerView().offers[0], registry = g.ship.registry;
  g.company.cash = 10000;
  assert.ok(g.careerAction('sign',q.firm).ok);
  const h = roundTrip(g);
  assert.equal(h.comeback.job.registry,registry);
  assert.ok(!h.careerAction('sign',q.firm).ok && !h.careerAction('release').ok);
  assert.ok(!h.debtAction('settle').ok && !h.debtAction('surrender','flagship').ok);
  assert.ok(!h.debtAction('bribe','flagship').ok && !h.travel('hollow-drift').ok);
  const costs = h.getDockFee() + h.dailyWages + h.brokerView().terms.room;
  h.advanceDay();
  assert.equal(h.company.cash,10000-costs);
  assert.equal(h.comeback.savings,0);
  assert.ok(h.careerAction('finish').ok);
  assert.equal(h.comeback.heldJobs,1);
  assert.ok(h.flagshipHeld() && h.comeback.savings>=q.wage*q.days);
  assert.ok(!h.careerAction('finish').ok && !h.careerAction('rent').ok);
  assert.deepEqual(fleetInvariants(roundTrip(h)),[]);
});

test('RCV9 savings cure a real impound once and the same registry resumes service', () => {
  const g = heldCaptain(), ship = g.ship.registry, amount = g.getDebtRecovery().cure;
  g.company.cash = -240;
  g.comeback.savings = amount + 239;
  assert.ok(!g.careerAction('release').ok);
  assert.equal(g.company.cash,-240);
  assert.equal(g.comeback.savings,amount+239);
  g.comeback.savings += 501;
  const balance = g.loan.balance;
  assert.ok(g.careerAction('release').ok);
  const h = roundTrip(g);
  assert.equal(h.comeback.savings,500);
  assert.equal(h.company.cash,0);
  assert.equal(h.loan.balance,balance-amount);
  assert.equal(h.ship.registry,ship);
  assert.equal(h.getDebtRecovery().active,false);
  assert.ok(!h.careerAction('release').ok && h.careerAction('shift').ok);
  assert.equal(h.loan.nextDueDay,h.day+7);
});

test('RCV10 surrender keeps earned pay, credits the actual hull once and opens the rental desk', () => {
  const g = heldCaptain();
  assert.ok(g.careerAction('shift').ok);
  assert.ok(g.careerAction('finish').ok);
  const before = g.loan.balance, quote = g.getFlagshipSurrenderQuote();
  g.company.cash = 6000;
  assert.ok(g.debtAction('surrender','flagship').ok);
  const h = roundTrip(g);
  assert.equal(h.loan.balance,before-quote.toLender);
  assert.equal(h.comeback.savings,180);
  assert.ok(h.comeback.ashore && !h.flagshipHeld() && !h.debtAction('surrender','flagship').ok);
  assert.ok(h.careerAction('rent').ok);
  assert.ok(!h.flagshipHeld() && h.comeback.lease);
});

test('RCV11 bribery leaves civilian relief work open and invalid saved ship postings cannot pay out', () => {
  const g = heldCaptain();
  g.company.cash = 20000;
  assert.ok(g.debtAction('bribe','flagship').ok);
  assert.ok(!g.flagshipHeld() && g.careerAction('shift').ok);
  const h = heldCaptain();
  h.careerAction('shift');
  h.comeback.job.registry = 'missing';
  assert.equal(roundTrip(h).comeback.job,null);
});

test('RCV12 a free ship can stay docked while its captain earns one paid posting across reloads', () => {
  const g = newTestGame();
  const v = g.brokerView(), j = v.offers[0], ship = g.ship.registry;
  assert.ok(v.plan && !v.held && !g.getDebtRecovery().active);
  const wages = g.dailyWages, cash = g.company.cash;
  assert.ok(g.careerAction('sign',j.firm).ok);
  const h = roundTrip(g);
  assert.equal(h.comeback.job.registry,ship);
  assert.equal(h.comeback.job.held,false);
  assert.ok(!h.travel('arclight-yard').ok && !h.careerAction('sign',j.firm).ok);
  assert.ok(!h.repairShip('HULL').ok && !h.careerAction('rent').ok);
  const daily = wages + h.getDockFee() + v.terms.room;
  h.advanceDay();
  assert.equal(h.company.cash,cash-daily);
  assert.ok(h.careerAction('finish').ok);
  assert.equal(h.ship.registry,ship);
  assert.equal(h.comeback.portJobs,1);
  assert.equal(h.comeback.heldJobs,0);
  const before = h.company.cash;
  const pay = h.comeback.savings;
  assert.ok(pay>=j.days*j.wage);
  assert.ok(h.careerAction('deposit').ok);
  assert.equal(h.company.cash,before+pay);
  assert.ok(!roundTrip(h).careerAction('deposit').ok);
});

test('RCV13 a ship at sea cannot take work and a live port contract blocks a second command', () => {
  const g = newTestGame();
  assert.ok(g.travel('arclight-yard').ok);
  assert.deepEqual(g.brokerView().offers,[]);
  assert.ok(!g.careerAction('shift').ok);
  const dock = newTestGame();
  const firm = dock.brokerView().offers[0].firm;
  dock.ship.activeContract = dock.contractBoard.contracts[0];
  assert.ok(!dock.careerAction('sign',firm).ok && !dock.careerAction('shift').ok);
});

test('RCV14 the launch budget charges the live rate for fuel and repairs and respects yard time', () => {
  const g = newTestGame();
  g.ship.fuel = 0;
  g.ship.applyDamage(g.ship.integrity-50);
  const plan = g.brokerView().plan;
  assert.equal(plan.points,5);
  const cash = g.company.cash;
  assert.ok(g.careerAction('patch').ok);
  assert.ok(!g.careerAction('patch').ok);
  assert.ok(g.careerAction('stock').ok);
  assert.ok(!g.careerAction('stock').ok);
  assert.equal(g.company.cash,cash-plan.fuel.cost-plan.repair);
  assert.equal(g.ship.integrity,50);
  g.advanceDay();
  assert.equal(g.ship.integrity,55);
});

test('RCV15 available signing quotes expire safely and cannot spend the same money twice', () => {
  const g = newTestGame();
  g.company.crew = [g.founder];
  g.ship.crewCount = 1;
  const hire = g.brokerView().plan.hires[0];
  assert.ok(hire);
  g.company.cash = hire.price;
  assert.ok(!g.careerAction('hire','unlisted').ok);
  assert.ok(g.careerAction('hire',hire.person.name).ok);
  assert.equal(g.company.cash,0);
  assert.ok(!g.careerAction('hire',hire.person.name).ok);
});

test('UI modules load without errors', () => { assert.deepEqual(uiLoadErrors, []); });

test('PH1 the lender needs a registered sighting, collectible collateral, and a finite budget', () => {
  const g = defaultAt(newTestGame(), 'hollow-drift');
  g.day += 2;
  Pursuit.pursuitDay(g);
  assert.equal(g.getRecoveryPursuit().hunt, null);
  g.ship.location = 'arclight-yard';
  Pursuit.recordSighting(g);
  const balance = g.loan.balance;
  g.loan.balance = 18000;
  g.ship.location = 'blackline-expanse';
  Pursuit.pursuitDay(g);
  assert.equal(g.getRecoveryPursuit().hunt, null);
  g.loan.balance = balance;
  g.recoveryPursuit.spent = 30000;
  Pursuit.pursuitDay(g);
  assert.equal(g.getRecoveryPursuit().hunt, null);
  g.recoveryPursuit.spent = 0;
  Pursuit.pursuitDay(g);
  assert.equal(g.getRecoveryPursuit().hunt.port, 'arclight-yard');
  assert.equal(g.recoveryPursuit.spent, 2400);
  assert.equal(g.getRecoveryPursuit().offer, null);
});

function hunterAfterBribe() {
  const g = defaultAt(newTestGame(), 'arclight-yard');
  g.day += 2;
  g.company.cash = 18000;
  assert.ok(g.debtAction('bribe', 'flagship').ok);
  assert.equal(g.getRecoveryPursuit().hunt.port, 'arclight-yard');
  assert.equal(g.getRecoveryPursuit().offer, null);
  return g;
}

test('PH2 the cutter travels from the last report and expires while the player stays off the registry', () => {
  const g = hunterAfterBribe();
  g.ship.location = 'blackline-expanse';
  const start = g.day;
  g.day += 2;
  Pursuit.recordSighting(g);
  Pursuit.pursuitDay(g);
  const { sighting, hunt } = g.getRecoveryPursuit();
  assert.equal(sighting.day, start);
  assert.equal(hunt.leg.to, 'hollow-drift');
  assert.ok(hunt.leg.eta > g.day);
  const loaded = GameSession.fromSave(g.toSave());
  assert.deepEqual(loaded.getRecoveryPursuit().hunt, hunt);
  loaded.day = hunt.leg.eta;
  Pursuit.pursuitDay(loaded);
  assert.equal(loaded.getRecoveryPursuit().hunt.port, 'hollow-drift');
  assert.equal(loaded.getRecoveryPursuit().offer, null);
  loaded.day = hunt.expires + 1;
  Pursuit.pursuitDay(loaded);
  assert.equal(loaded.getRecoveryPursuit().hunt, null);
  assert.equal(loaded.recoveryPursuit.spent, 2400);
  assert.ok(loaded.getRecoveryPursuit().reports.some((r) => /expire/.test(r)));
});

test('PH3 a physical contact blocks departure and one negotiated payment reduces the balance', () => {
  const g = hunterAfterBribe();
  g.ship.location = 'hollow-drift';
  g.day += 2;
  Pursuit.pursuitDay(g);
  g.day = g.getRecoveryPursuit().hunt.leg.eta;
  Pursuit.pursuitDay(g);
  const loaded = GameSession.fromSave(g.toSave());
  const payment = loaded.getRecoveryPursuit().offer.payment;
  const { balance } = loaded.loan;
  const cash = loaded.company.cash;
  assert.match(loaded.getLaunchBlocker(0), /recovery cutter/);
  assert.ok(loaded.respondToPursuit('negotiate').ok);
  assert.equal(loaded.loan.balance, balance - payment);
  assert.equal(loaded.company.cash, cash - payment);
  assert.equal(loaded.getRecoveryPursuit().hunt, null);
  assert.ok(loaded.getDebtRecovery().active);
  assert.ok(!loaded.respondToPursuit('negotiate').ok);
  assert.doesNotMatch(loaded.getLaunchBlocker(0) ?? '', /recovery cutter/);
});

test('PH4 failed breakaway cannot be spammed and the loan cure releases the cutter', () => {
  const g = hunterAfterBribe();
  g.day += 2;
  g.rng.int = () => 100;
  assert.ok(!g.getRecoveryPursuit().offer.clamped);
  g.respondToPursuit('evade');
  assert.ok(g.getRecoveryPursuit().offer.clamped);
  const loaded = GameSession.fromSave(g.toSave());
  assert.ok(loaded.getRecoveryPursuit().offer.clamped);
  assert.ok(!loaded.respondToPursuit('evade').ok);
  assert.ok(loaded.debtAction('settle').ok);
  assert.equal(loaded.getRecoveryPursuit().hunt, null);
  assert.equal(loaded.getDebtRecovery().active, false);
});

test('PH5 a named pirate warrant pays its one escrow only for a timely capture', () => {
  for (const scenario of ['success', 'late', 'partial']) {
    const g = newTestGame();
    g.ship.location = 'arclight-yard';
    g.ship.fuel = g.getFuelCapacity();
    g.day = 10;
    Warrants.refreshWarrants(g);
    const job = g.contractBoard.contracts.find(({ id }) => id === 'PW-COPPER');
    assert.equal(g.getContractQuote(job).payout, 6400);
    assert.ok(g.acceptContract(job.id).ok);
    assert.equal(g.ship.activeContract.advance, 0);
    if (scenario === 'late') g.day = job.expiryDay + 1;
    const cash = g.company.cash;
    g.resolveContract(scenario === 'partial' ? 'PARTIAL' : 'SUCCESS');
    assert.equal(g.company.cash, cash + (scenario === 'success' ? 6400 : 0));
    const loaded = GameSession.fromSave(g.toSave());
    assert.equal(Warrants.warrantReport(loaded)[0].disbursed, scenario === 'success' ? 6400 : 0);
    loaded.ship.travelPlan = null;
    Warrants.refreshWarrants(loaded);
    assert.ok(!loaded.contractBoard.contracts.some(({ id }) => id === job.id));
  }
});

test('PH6 a newer registry report redirects the cutter after its current hop', () => {
  const g = hunterAfterBribe();
  g.ship.location = 'blackline-expanse';
  g.day += 2;
  Pursuit.pursuitDay(g);
  const firstLeg = g.getRecoveryPursuit().hunt.leg;
  assert.equal(firstLeg.to, 'hollow-drift');
  g.day += 1;
  g.ship.location = 'kejik-gate';
  Pursuit.recordSighting(g);
  g.ship.location = 'blackline-expanse';
  Pursuit.pursuitDay(g);
  assert.deepEqual(g.getRecoveryPursuit().hunt.leg, firstLeg);
  g.day = firstLeg.eta;
  Pursuit.pursuitDay(g);
  const loaded = GameSession.fromSave(g.toSave());
  assert.equal(loaded.getRecoveryPursuit().sighting.port, 'kejik-gate');
  assert.equal(loaded.getRecoveryPursuit().hunt.port, 'hollow-drift');
  loaded.day += 2;
  Pursuit.pursuitDay(loaded);
  assert.equal(loaded.getRecoveryPursuit().hunt.leg.to, 'kejik-gate');
});

test('PH7 custody pays the reserved reward once after a harbor clearance expires', () => {
  const g = hunterAfterBribe();
  g.day += 4;
  assert.match(g.getImpoundBlocker('flagship', g.ship), /impounded/);
  g.inspectRecoveryHull('flagship', g.ship);
  Pursuit.pursuitDay(g);
  assert.equal(g.recoveryPursuit.spent, 9600);
  assert.equal(g.getRecoveryPursuit().hunt, null);
  Pursuit.pursuitDay(g);
  assert.equal(g.recoveryPursuit.spent, 9600);
});

test('PH8 a successful breakaway releases the berth without paying principal', () => {
  const g = hunterAfterBribe();
  const balance = g.loan.balance;
  g.day += 2;
  g.rng.int = () => 1;
  assert.match(g.getLaunchBlocker(0), /recovery cutter/);
  assert.ok(g.respondToPursuit('evade').ok);
  assert.equal(g.loan.balance, balance);
  assert.equal(g.recoveryPursuit.spent, 2400);
  assert.equal(g.getLaunchBlocker(0), null);
});

test('RX1 five fresh Classic starts have local legal jobs, with the advertised licence financing', () => {
  const baseline = newTestGame({ pacing: 'long' });
  for (const startPort of Object.keys(STARTING_PORTS)) {
    const game = roundTrip(newTestGame({ startPort, pacing: 'long' }));
    assert.equal(game.ship.location, startPort);
    assert.equal(game.loan.balance - baseline.loan.balance, startPort === 'new-canaan' ? 0 : 30000);
    assert.equal(game.hasGateLicence(), startPort !== 'new-canaan');
    const job = game.contractBoard.contracts.find((contract) => !CONTRACT_TYPES[contract.type].illegal && !game.getContractBlocker(contract));
    assert.ok(job, startPort);
    assert.ok(game.acceptContract(job.id).ok);
    assert.equal(game.ship.travelPlan.from, startPort);
  }
});

const freight = (game, id = 'reach-clinics') => game.getFreightCircuits().find((row) => row.id === id);

test('RX2 seasonal freight changes the tender and locks the signed four-port manifest across reload', () => {
  const game = newFleetCommandGame({ shipCount: 2 });
  const [{ id }] = game.fleet;
  const opening = freight(game);
  game.day = 65;
  const peak = freight(game);
  assert.equal(peak.season, 'Peak dispatch');
  assert.ok(peak.legs.every((row, i) => row.units > opening.legs[i].units && row.fee > opening.legs[i].fee));
  const price = peak.legs.reduce((sum, { fee }) => sum + fee, 0);
  assert.ok(game.bookFreightCircuit(peak.id, id).ok);
  assert.equal(freight(game).cash, peak.cash - price);
  const midway = roundTrip(game);
  assert.deepEqual(freight(midway).active.legs, peak.legs);
  assert.equal(midway.getFleetShip(id).ship.travelPlan.to, 'vesta-ring');
  assert.equal(midway.bookFreightCircuit(peak.id, id).ok, false);
  assert.match(midway.setFleetOrder(id, 'sendTo', 'arclight-yard').message, /recall/);
  assert.deepEqual(fleetInvariants(midway), []);
});

test('RX3 the final consignment pays separately even after loss and short delivery on earlier legs', () => {
  let game = newFleetCommandGame({ shipCount: 2, seed: 1235 });
  const [{ id }] = game.fleet;
  const board = freight(game);
  assert.ok(game.bookFreightCircuit(board.id, id).ok);
  game = roundTrip(game);
  for (let i = 0; i < 30 && freight(game).active; i++) game.advanceDay();
  const receipt = freight(game).history[0];
  assert.equal(game.getFleetShip(id).ship.location, 'new-canaan');
  assert.equal(receipt.outcome, 'Finished with missed or short deliveries');
  assert.equal(receipt.results[0].paid, 0);
  assert.equal(receipt.results.at(-1).paid, board.legs.at(-1).fee);
  assert.equal(receipt.paid, receipt.results.reduce((sum, row) => sum + row.paid, 0));
  assert.ok(receipt.paid < board.legs.reduce((sum, row) => sum + row.fee, 0));
  assert.deepEqual(freight(roundTrip(game)).history[0], receipt);
  assert.deepEqual(fleetInvariants(game), []);
});

test('RX4 unfunded rounds refuse booking and recalling a loaded freighter refunds unused fees', () => {
  const game = newFleetCommandGame({ shipCount: 2 });
  const [{ id }] = game.fleet;
  const board = freight(game);
  game.freightCircuits[board.id].cash = 1;
  assert.match(game.bookFreightCircuit(board.id, id).message, /buyers cannot reserve/);
  game.freightCircuits[board.id].cash = board.cash;
  assert.ok(game.bookFreightCircuit(board.id, id).ok);
  assert.ok(game.bookFreightCircuit(board.id, 'cancel').ok);
  const active = freight(game).active;
  assert.ok(active?.stop && active.loaded);
  for (let i = 0; i < 10 && freight(game).active; i++) game.advanceDay();
  const receipt = freight(game).history[0];
  assert.equal(receipt.outcome, 'Recalled');
  assert.equal(receipt.results.length, 1);
  assert.ok(freight(game).cash >= board.cash - receipt.paid);
  assert.equal(game.getFleetShip(id).orders.hold, true);
});

test('RX5 a funded rival branch wins the highest-rate company lane and the same ship finds paid work elsewhere', () => {
  let game = newRouteLossGame();
  const [{ id }] = game.fleet;
  // Measure the fallback circuit in isolation, with empty positioning legs.
  assert.ok(game.setFleetOrder(id, 'backload', 'off').ok);
  const proposed = game.getDemandView().filter(({ competition }) => competition.owner === 'company')
    .sort((a, b) => b.competition.fee - a.competition.fee);
  assert.equal(proposed[0].id, 'kilnfood');
  investInBranches(game, DEMAND_ROUTES);
  const branch = game.demand.kilnfood.competition.firms.replacement;
  assert.equal(branch.branch.route, 'charore');
  assert.equal(branch.ships, 1);
  assert.equal(game.demand.kilnfood.accounts.replacement, 9500);
  assert.equal(game.demand.charore.accounts.primary, 63800);
  assert.equal(game.demand.charore.competition.firms.primary.retainedProfit, 51800);
  game = roundTrip(game);
  while (game.day < 33 && game.canAdvance()) game.advanceDay();
  assert.equal(game.getDemandView().find((row) => row.id === 'kilnfood').competition.challenge.name, 'Charfield Cutters');
  game.advanceDay();
  const lane = game.demand.kilnfood;
  assert.equal(lane.competition.owner, 'replacement');
  assert.match(lane.competition.update.text, /Charfield Cutters took first call/);
  assert.ok(lane.lastAssignment.income > 0);
  assert.equal(lane.assignment, null);
  assert.equal(game.demand.vesta.competition.owner, 'company');
  assert.equal(game.getFleetShip(id).orders.hold, true);
  while (game.day < 40 && game.canAdvance()) game.advanceDay();
  assert.ok(game.setFleetOrder(id, 'sendTo', 'tern-kilns').ok);
  for (let i = 0; i < 24 && game.getFleetShip(id).ship.location !== 'tern-kilns'; i++) game.advanceDay();
  assert.ok(game.bookFreightCircuit('kiln-stores', id).ok);
  for (let i = 0; i < 30 && freight(game, 'kiln-stores').active; i++) game.advanceDay();
  const result = freight(game, 'kiln-stores').history[0];
  assert.ok(result.paid > result.operating, JSON.stringify(result));
  assert.ok(result.results.at(-1).paid > 0);
  assert.equal(game.getFleetShip(id).ship.location, 'tern-kilns');
});

test('RX6 ship names and owner notes survive reload alongside the wreck and its one salvage attempt', () => {
  let game = newFleetCommandGame({ shipCount: 2 });
  const [{ id, ship }] = game.fleet;
  const former = ship.name;
  const registry = ship.registry;
  assert.ok(game.editShipRecord(id, { name: 'Little Breaker', note: 'She still rattles on ascent.' }).ok);
  game.startContactCombat('raiders', 40);
  game.pendingCombat.enemyHull = 9;
  game.pendingCombat.enemyGuns = 0;
  assert.equal(game.combatRound('close').outcome, 'surrendered');
  game = roundTrip(game);
  assert.equal(game.getFleetShip(id).ship.registry, registry);
  assert.equal(game.getFleetShip(id).ship.name, 'Little Breaker');
  assert.equal(game.getFleetShip(id).ship.ownerNote, 'She still rattles on ascent.');
  assert.ok(game.getFleetShip(id).ship.historyLog.some((line) => line.includes(former)));
  const [wreck] = game.getSalvageRegistry();
  assert.ok(wreck.nearby);
  game.rng.int = () => 1;
  assert.ok(game.recoverWreck(wreck.id, 'lockers').ok);
  const loaded = roundTrip(game);
  assert.equal(loaded.getSalvageRegistry()[0].recovered.saved, true);
  assert.equal(loaded.recoverWreck(wreck.id, 'lockers').ok, false);
});

test('RX7 raids from one registry muster a patrol, which still knows the hull after a rename', () => {
  let game = newTestGame();
  for (let i = 0; i < 3; i++) Work.afterIllegalJob(game, { type: 'Piracy', destination: 'vesta-ring' }, 'SUCCESS', 12000);
  const [warrant] = game.getRaidResponse('reach');
  assert.equal(warrant.patrol, 7);
  assert.equal(warrant.fine, 11700);
  assert.ok(game.editShipRecord('flagship', { name: 'New Papers', note: 'Old registry.' }).ok);
  game = roundTrip(game);
  assert.equal(game.getRaidResponse('reach')[0].name, 'New Papers');
  game.day = 9;
  game.ship.fuel = game.getFuelCapacity();
  assert.ok(game.travel('vesta-ring').ok);
  game.ship.travelPlan.daysRemaining = 1;
  game.rng.int = (min) => min;
  game.advanceDay();
  assert.equal(game.pendingCombat?.enemy, 'trade-patrol');
  assert.equal(game.ship.location, 'new-canaan');
  assert.equal(roundTrip(game).pendingCombat.enemy, 'trade-patrol');
});

test('RX8 regional hires show their work history and security contractors prefer their strongest tactical skill', () => {
  const game = newTestGame({ startPort: 'breakwater-bond' });
  const pool = game.crewGenerator.generateUniqueBatch(20, new Set(), 'breakwater-bond');
  const specialists = pool.slice(0, 2);
  assert.ok(specialists.every(({ archetype }) => ['Circuit Dispatcher', 'Gate Technician'].includes(archetype)));
  assert.ok(pool.every(({ recruitmentPort, personalHistory, traits }) => recruitmentPort === 'breakwater-bond'
    && personalHistory.includes('Bond Gate') && !(traits.includes('Cautious') && traits.includes('Reckless'))
    && !(traits.includes('Cynical') && traits.includes('Idealist'))));
  const security = Array.from({ length: 20 }, () => game.crewGenerator.generateCandidate(['Security Contractor']));
  assert.ok(security.some(({ rolePreference }) => rolePreference === 'tactical'));
  for (const person of security.filter(({ attributes }) => attributes.tactical > Math.max(attributes.navigation, attributes.command, attributes.engineering))) {
    assert.equal(person.rolePreference, 'tactical');
  }
});

test('RX9 a remote captain has to clear standing orders before committing tuition', () => {
  let game = newFleetCommandGame({ shipCount: 2 });
  const [{ id, ship }] = game.fleet;
  ship.location = 'breakwater-bond';
  assert.ok(game.setFleetOrder(id, 'hold', false).ok);
  const balance = game.company.cash;
  assert.match(game.crewTraining(id, 1, 'enroll').message, /put the ship on hold/i);
  assert.equal(game.company.cash, balance);
  assert.ok(game.setFleetOrder(id, 'hold', true).ok);
  const school = TRAINING_PORTS[ship.location];
  assert.ok(game.crewTraining(id, 1, 'enroll').ok);
  assert.equal(game.company.cash, balance - school.fee);
  game = roundTrip(game);
  play(game, school.days + 1);
  const student = game.getFleetShip(id).crew[1];
  assert.equal(student.career.courses, 1);
  assert.ok(student.career.xp.some(({ source }) => source.includes(school.name)));
});

test('PW1 a real carrier pays protection from its own voyage account and a loyal commander refuses the bounty', () => {
  let game = newPirateWatchGame();
  const [group] = game.fleetCommand.groups;
  const [lead, wing] = game.fleet;
  assert.ok(game.setPirateProtection('kilnfood', group.id, 'heavy').ok);
  assert.equal(game.setPirateProtection('kilnfood', group.id, 'measured').ok, false);
  play(game, 9);
  const post = game.pirateProtection.posts.kilnfood;
  assert.equal(post.income, 2615);
  assert.equal(group.income, post.income);
  assert.equal(game.stats.protectionIncome, post.income);
  const booking = game.demand.kilnfood.tender.booking;
  assert.equal(post.income, Math.round(booking.carrierFee * 0.38));
  assert.equal(booking.carrierCost - post.income, 2828);
  assert.equal(post.offer.reward, 16100);
  assert.equal(post.hunt.phase, 'muster');
  const { faction, due } = post.offer;
  game = roundTrip(game);
  play(game, due - game.day);
  assert.equal(game.getFleetShip(lead.id).ship.captain.name, lead.ship.captain.name);
  assert.equal(game.pirateProtection.posts.kilnfood.offer, null);
  assert.equal(game.pirateProtection.treasury[faction].spent, 10500);
  assert.match(game.pirateProtection.reports[0].text, /turned down/);
  play(game, 2);
  assert.equal(game.fleetCommand.groups[0].run.contact.fight.enemy, 'trade-frigate');
  game = roundTrip(game);
  play(game, 6);
  assert.ok(game.getFleetShip(wing.id));
  assert.equal(game.fleetCommand.groups[0].battleReports[0].outcome, 'fled');
  assert.equal(game.fleetCommand.groups[0].battleReports[0].interdiction, true);
  assert.equal(game.pirateProtection.posts.kilnfood.watch, false);
  assert.deepEqual(protectionProblems(game), []);
  assert.deepEqual(fleetInvariants(game), []);
});

test('PW2 an opportunistic commander takes the funded bounty and leaves a recoverable hull in custody', () => {
  let game = newPirateWatchGame({ loyal: false, posture: 'engage' });
  const [group] = game.fleetCommand.groups;
  const [lead, wing] = game.fleet;
  const captain = lead.ship.captain.name;
  assert.ok(game.setPirateProtection('kilnfood', group.id, 'heavy').ok);
  play(game, 9);
  const { faction, reward, due } = game.pirateProtection.posts.kilnfood.offer;
  game = roundTrip(game);
  play(game, due - game.day);
  assert.equal(game.stats.bountyDefections, 1);
  assert.equal(game.getFleetShip(lead.id), null);
  assert.ok(game.getFleetShip(wing.id));
  assert.equal(game.fleetCommand.groups[0].commander, null);
  assert.equal(game.pirateProtection.treasury[faction].spent, 10500 + reward);
  assert.ok(game.crewDepartures.cases.some((row) => row.name === captain && row.reason === 'defection'));
  const item = game.getShipRecoveryView()[0];
  assert.equal(item.captain, captain);
  assert.equal(item.custody, true);
  assert.equal(item.clue, 'cinder-pipeside');
  game = roundTrip(game);
  play(game, 7);
  assert.equal(game.shipRecovery[0].location, 'cinder-pipeside');
  assert.equal(game.stats.bountyDefections, 1);
  assert.equal(game.pirateProtection.treasury[faction].spent, 10500 + reward);
  assert.deepEqual(protectionProblems(game), []);
  assert.deepEqual(fleetInvariants(game), []);
  game.ship.location = 'cinder-pipeside';
  const before = game.company.cash;
  assert.match(game.fleetCommandAction('ship-recovery', item.id, 'seizure').message, /faction custody/);
  const cost = game.getShipRecoveryView()[0].actions.settlementPrice;
  assert.ok(game.fleetCommandAction('ship-recovery', item.id, 'settlement').ok);
  assert.equal(game.company.cash, before - cost);
  assert.equal(game.getFleetShip(lead.id).ship.registry, lead.ship.registry);
  assert.equal(game.getFleetShip(lead.id).ship.captain, null);
  assert.equal(game.fleetCommandAction('ship-recovery', item.id, 'settlement').ok, false);
});

test('PW3 replacing the commander before the deadline saves the ship and releases the reserved bounty', () => {
  const game = newPirateWatchGame({ loyal: false });
  const [group] = game.fleetCommand.groups;
  const [lead, wing] = game.fleet;
  assert.ok(game.setPirateProtection('kilnfood', group.id, 'heavy').ok);
  play(game, 9);
  const { faction, due } = game.pirateProtection.posts.kilnfood.offer;
  assert.ok(game.fleetCommandAction('order', group.id, 'commander', wing.id).ok);
  play(game, due - game.day);
  assert.ok(game.getFleetShip(lead.id));
  assert.equal(group.commander, wing.id);
  assert.equal(game.pirateProtection.treasury[faction].spent, 10500);
  assert.match(game.pirateProtection.reports[0].text, /lapsed/);
});

test('PW4 an escorted carrier refuses with no fee or risk increase and a second demand can still draw enforcement', () => {
  const game = newPirateWatchGame();
  const [group] = game.fleetCommand.groups;
  const route = DEMAND_ROUTES.find(({ id }) => id === 'kilnfood');
  const state = game.demand.kilnfood;
  assert.ok(game.setPirateProtection(route.id, group.id, 'measured').ok);
  const cash = state.accounts.primary;
  const quote = { carrierAccount: 'primary', carrierFee: 6500, carrierCost: 3000 };
  const [lead] = game.fleet;
  const fuel = lead.ship.fuel;
  for (let i = 0; i < 2; i++) assert.deepEqual(collectProtection(game, route, state, quote, 'Pipe Garden Freight', true), { paid: 0, risk: 0 });
  assert.equal(state.accounts.primary, cash);
  assert.equal(lead.ship.fuel, fuel - 6);
  assert.equal(group.income, 0);
  assert.ok(game.pirateProtection.posts.kilnfood.hunt);
});

test('PW5 defeating an interdiction ends the watch without the cooldown for being driven off', () => {
  const game = newPirateWatchGame({ posture: 'engage' });
  const [group] = game.fleetCommand.groups;
  assert.ok(game.setPirateProtection('kilnfood', group.id, 'heavy').ok);
  play(game, 14);
  const fight = group.run?.contact?.fight;
  assert.equal(fight?.enemy, 'trade-frigate');
  fight.enemyHull = 12;
  play(game, 1);
  const post = game.pirateProtection.posts.kilnfood;
  assert.equal(group.battleReports[0].outcome, 'surrendered');
  assert.equal(post.watch, false);
  assert.equal(post.pause, game.day);
  assert.equal(game.fleet.length, 2);
  assert.deepEqual(protectionProblems(game), []);
});

test('PW6 four busy lanes cover two cutters through naval shutdown with one shared cost ledger', () => {
  let game = newHornPatrolGame();
  const [choice] = game.getProtectionPatrolOptions('iron-choir');
  const [lead] = game.fleet;
  assert.equal(choice.options.filter(({ blocker }) => !blocker).length, 4);
  assert.equal(game.startProtectionPatrol(choice.base, choice.group, 'measured', ['hornore', 'vesta']).ok, false);
  assert.ok(game.startProtectionPatrol(choice.base, choice.group, 'measured', TIN_HORN_LANES).ok);
  assert.equal(game.setPirateProtection('hornore', choice.group, 'heavy').ok, false);
  const openingFuel = lead.ship.fuel;
  play(game, 5);
  const first = game.pirateProtection.posts.hornore;
  assert.equal(first.sorties, 2);
  assert.equal(lead.ship.fuel, openingFuel - 6);
  assert.ok(first.traffic.hornore.income > 0 && first.traffic.hornplate.income > 0);
  game = roundTrip(game);
  play(game, 16);
  const { post } = game.getPirateProtection('iron-choir').find(({ id }) => id === 'hornore');
  assert.equal(post.watch, false);
  assert.equal(post.income, 23970);
  // Nine protection demands bring the lead captain to level 2 on day 55.
  // Three payrolls at +8 GT are part of this patrol's actual operating costs.
  const officer = game.fleet[0].ship.captain;
  assert.equal(officer.level, 2);
  assert.equal(officer.wage - officer.baseWage, 8);
  assert.deepEqual(officer.career.duties.toll, {completed:8, partial:0, failed:1});
  assert.equal(post.runningCosts, 19433 + 3 * (officer.wage - officer.baseWage));
  assert.equal(post.income - post.runningCosts, 4513);
  assert.equal(post.traffic.hornwater.escorted, 1);
  assert.equal(game.fleetCommand.groups[0].battleReports[0].interdiction, true);
  assert.equal(game.fleetCommand.groups[0].battleReports[0].outcome, 'fled');
  assert.equal(game.startProtectionPatrol(choice.base, choice.group, 'measured', TIN_HORN_LANES).ok, false);
  assert.deepEqual(protectionProblems(game), []);
  assert.deepEqual(fleetInvariants(game), []);
});

test('PW7 carriers pay for a real bypass through the uncovered lane and delivery waits for arrival', () => {
  let game = newHornPatrolGame();
  const [choice] = game.getProtectionPatrolOptions('iron-choir');
  assert.ok(game.startProtectionPatrol(choice.base, choice.group, 'measured', TIN_HORN_LANES.slice(0, 3)).ok);
  play(game, 5);
  const tender = game.demand.hornplate.tender;
  assert.equal(tender.phase, 'carrier');
  assert.equal(tender.detour[0].port, 'iron-choir-chord');
  assert.equal(tender.detour.at(-1).port, 'iron-choir-brace');
  assert.equal(tender.due - tender.departed, 4);
  assert.equal(game.pirateProtection.posts.hornore.traffic.hornplate.diverted, 1);
  assert.equal(game.pirateProtection.posts.hornore.traffic.hornplate.income, 0);
  game = roundTrip(game);
  play(game, 3);
  assert.equal(game.demand.hornplate.tender.due, tender.due);
  assert.equal(game.demand.hornplate.receipt, null);
  play(game, 1);
  assert.equal(game.demand.hornplate.receipt.day, tender.due);
  assert.deepEqual(game.demand.hornplate.receipt.detour, tender.detour);
  play(game, 25);
  const { post } = game.getPirateProtection('iron-choir').find(({ id }) => id === 'hornore');
  assert.ok(post.income < post.runningCosts);
  assert.ok(post.traffic.hornwater.diverted > 0);
  assert.deepEqual(protectionProblems(game), []);
  assert.deepEqual(fleetInvariants(game), []);
});

test('PW8 overcharging with frigates draws the navy early and closes every lane at a loss', () => {
  const game = newHornPatrolGame({ hull: 'warden' });
  const [choice] = game.getProtectionPatrolOptions();
  assert.ok(game.startProtectionPatrol(choice.base, choice.group, 'heavy', TIN_HORN_LANES).ok);
  play(game, 16);
  const { post } = game.getPirateProtection('iron-choir').find(({ id }) => id === 'hornore');
  assert.equal(post.watch, false);
  assert.equal(post.income, 9303);
  assert.equal(post.runningCosts, 20916);
  assert.equal(post.pause, game.day + 18);
  assert.equal(game.fleetCommand.groups[0].battleReports[0].interdiction, true);
  assert.deepEqual(protectionProblems(game), []);
});

test('INT1 new and migrated crew keep the same appearance through hire, rename and reload', () => {
  const g = newTestGame();
  const person = g.company.availableCrew[0];
  const recipe = person.appearance;
  assert.ok(g.hireCrew(0).ok);
  assert.ok(g.renameCrew('flagship', g.company.crew.indexOf(person), 'Robin Atlas').ok);
  const loaded = roundTrip(g);
  assert.deepEqual(loaded.company.crew.find(({ name }) => name === 'Robin Atlas').appearance, recipe);
  const identity = (c) => avatar(c).match(/data-portrait="([^"]+)"/)[1];
  assert.equal(identity(person), identity(loaded.company.crew.find(({ name }) => name === 'Robin Atlas')));
  const saved = g.toSave();
  const old = saved.company.crew.find(({ name }) => name === 'Robin Atlas');
  delete old.appearance;
  const migrated = GameSession.fromSave(saved).company.crew.find(({ name }) => name === 'Robin Atlas');
  assert.equal(identity(migrated), identity(old));
  assert.equal(identity({ name: RIVAL.owner }), identity(new CrewMember({ name: RIVAL.owner, attributes: {} })));
});

test('INT2 a freshly opened career sails the Marrow inquiry and collects one escrowed fee', () => {
  let g = newTestGame({ seed: 1847 });
  sailContact(g, 'arclight-yard');
  const dismiss = () => {
    while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((option) => !option.disabledReason));
  };
  dismiss();
  if (g.day < 4) play(g, 4 - g.day);
  dismiss();
  const beforeEscrow = g.demand.vesta.accounts.cash;
  assert.equal(g.investigationView().phase, 'offered');
  assert.ok(g.intelligenceAction('accept').ok);
  assert.equal(g.demand.vesta.accounts.cash, beforeEscrow - MARROW_INQUIRY.fee);
  assert.equal(g.intelligenceAction('verify').ok, false);
  sailContact(g, 'new-canaan');
  dismiss();
  assert.ok(g.intelligenceAction('read').ok);
  g = roundTrip(g);
  assert.ok(g.intelligence.dispatch);
  sailContact(g, 'vesta-ring');
  dismiss();
  assert.ok(g.intelligenceAction('verify').ok);
  assert.equal(g.intelligence.report.owner, g.demand.vesta.competition.owner);
  g = roundTrip(g);
  const cash = g.company.cash;
  assert.ok(g.intelligenceAction('file').ok);
  assert.equal(g.company.cash, cash + MARROW_INQUIRY.fee);
  assert.equal(g.intelligenceAction('file').ok, false);
  const reloaded = roundTrip(g);
  assert.equal(reloaded.intelligence.result, 'verified');
  assert.match(profilesPanel(reloaded, 'company|marrow'), /Corroborated/);
  assert.deepEqual(fleetInvariants(reloaded), []);
});

test('INT3 rejecting a bad tip or allowing the brief to expire releases the sponsor’s money once', () => {
  for (const useTip of [true, false]) {
    const g = newTestGame({ seed: 1847 });
    sailContact(g, 'arclight-yard');
    while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((option) => !option.disabledReason));
    if (g.day < 4) play(g, 4 - g.day);
    while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((option) => !option.disabledReason));
    const cash = g.demand.vesta.accounts.cash;
    const standing = g.standingAt('vesta-ring');
    const accepted = g.intelligenceAction('accept');
    assert.ok(accepted.ok, accepted.message);
    if (useTip) assert.equal(g.intelligenceAction('tip').ok, false);
    else {
      g.day = g.investigationView().due + 1;
      intelligenceDay(g);
      intelligenceDay(g);
    }
    assert.equal(g.demand.vesta.accounts.cash, cash);
    assert.equal(g.intelligence.result, useTip ? 'tip-rejected' : 'expired');
    assert.equal(g.standingAt('vesta-ring'), standing - (useTip ? 3 : 0));
    assert.equal(roundTrip(g).intelligence.result, g.intelligence.result);
  }
});

test('INT4 profiles link charted entities and all yard frames have distinct silhouettes', () => {
  const g = newTestGame();
  assert.match(profilesPanel(g, 'region|reach'), /Open sector chart/);
  assert.match(profilesPanel(g, 'faction|union'), /Ports under their flag/);
  assert.match(profilesPanel(g, 'company|marrow'), /Open buyer profile/);
  assert.doesNotMatch(profilesPanel(g, 'faction|orthean'), /Orthean Directorate/);
  const silhouettes = Object.keys(FRAMES).map((frame) => shipProfile({ frame }).match(/<clipPath[^>]*><path d="([^"]+)/)?.[1]);
  assert.ok(silhouettes.every(Boolean));
  assert.equal(new Set(silhouettes).size, Object.keys(FRAMES).length);
});

function stageManifestJourney() {
  const g = newTestGame({ seed: 1847 });
  const dismiss = () => {
    while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((option) => !option.disabledReason));
  };
  sailContact(g, 'arclight-yard');
  dismiss();
  if (g.day < 4) play(g, 4 - g.day);
  dismiss();
  assert.ok(g.intelligenceAction('accept').ok);
  sailContact(g, 'new-canaan');
  dismiss();
  assert.ok(g.intelligenceAction('read').ok);
  return { g, dismiss };
}

test('INT5 a reported miss opens an early bid without waiving delivery qualifications, and Marrow bids to return', () => {
  let { g, dismiss } = stageManifestJourney();
  sailContact(g, 'vesta-ring');
  dismiss();
  let book = g.demand.vesta.competition;
  book.npcMissed = 1;
  assert.ok(g.intelligenceAction('verify').ok);
  assert.ok(g.intelligenceAction('file').ok);
  assert.match(g.bidDemandRoute('vesta', 'intelligence').message, /Qualify with/);
  book.record = Array(6).fill(true);
  g.reputation = 75;
  assert.match(g.bidDemandRoute('vesta', 'discount').message, /reopen on day/);
  const quote = g.getVestaBidView().intelligence;
  assert.equal(quote.evidence.early, true);
  assert.match(UIController.prototype.demandCompetition({ id: 'vesta', competition: g.getVestaBidView() }, false), /Bid with the Vesta register/);
  assert.ok(quote.fee < quote.incumbent);
  assert.ok(quote.fee > g.getVestaBidView().bids.find(({ terms }) => terms === 'discount').fee);
  const result = g.bidDemandRoute('vesta', 'intelligence');
  assert.ok(result.ok, result.message);
  assert.match(result.message, /Dessa Marrow/);
  assert.equal(book.owner, 'company');
  assert.equal(book.fee, quote.fee);
  g = roundTrip(g);
  assert.equal(g.intelligence.lostRoute, g.day);
  assert.equal(g.getVestaBidView().lastBid.intelligence, true);
  book = g.demand.vesta.competition;
  book.firms.primary.full = 6;
  book.firms.primary.record = Array(6).fill(true);
  assert.equal(g.getVestaBidView().challenge.name, 'Marrow Line');
});

test('INT6 being caught closes the brief and Marrow forces a higher local bar for Vesta bids', () => {
  let { g } = stageManifestJourney();
  const relation = g.reach.rival.relation;
  const cash = g.company.cash;
  g.rng.int = (min, max) => max;
  assert.equal(g.intelligenceAction('pressure').ok, false);
  assert.equal(g.intelligence.result, 'exposed');
  assert.equal(g.company.cash, cash);
  assert.equal(g.reach.rival.relation, relation - 8);
  g = roundTrip(g);
  g.reputation = 80;
  const book = g.demand.vesta.competition;
  book.record = Array(6).fill(true);
  assert.equal(g.getVestaBidView().intelligence, null);
  assert.match(g.bidDemandRoute('vesta', 'discount').message, /requires standing 64/);
  g.day = g.intelligence.warning + 18;
  assert.doesNotMatch(g.getVestaBidView().blocker ?? '', /challenged/);
});

function disabledPrize(g, enemy) {
  g.startContactCombat(enemy, 40);
  Object.assign(g.pendingCombat, { enemyDrive: 30, enemyHull: 62, enemyGuns: 0 });
  g.rng.int = (min) => min;
  const result = g.combatRound('hail');
  assert.equal(result.outcome, 'surrendered');
  return g.getSalvageRegistry()[0].id;
}

test('PRZ1 a lawful surrender carries a generated prisoner and a tow through a reload and charges for title', () => {
  let g = newTestGame({ seed: 2416 });
  const id = disabledPrize(g, 'raiders');
  assert.ok(g.recoverPrize('board', id).ok);
  const [prisoner] = g.getPrizeRecovery().custody;
  assert.equal(g.getCustodyCargo(), 2);
  assert.ok(g.recoverPrize('tow', id).ok);
  g = roundTrip(g);
  while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((option) => !option.disabledReason));
  assert.equal(g.getSalvageRegistry()[0].recovered.kind, 'tow');
  assert.equal(g.recoverWreck(id, 'lockers').ok, false);
  const v = g.getPrizeRecovery();
  assert.deepEqual(v.custody[0].person.appearance, prisoner.person.appearance);
  assert.equal(v.prize.blocker, null);
  const cash = g.company.cash;
  assert.ok(g.recoverPrize('claim', id).ok);
  assert.equal(g.company.cash, cash - v.prize.fee);
  assert.equal(g.fleet.at(-1).ship.prizeTitle, 'registered-salvage');
  assert.equal(g.recoverPrize('claim', id).ok, false);
  assert.ok(g.recoverPrize('handover', prisoner.id).ok);
  assert.equal(g.getCustodyCargo(), 0);
  assert.equal(roundTrip(g).fleet.at(-1).ship.prizeTitle, 'registered-salvage');
});

test('PRZ2 a pirate prize cannot register at a lawful yard, and a shadow title carries a warrant', () => {
  let g = newTestGame({ seed: 2416 });
  g.company.cash = 100000;
  const id = disabledPrize(g, 'convoy');
  assert.ok(g.recoverPrize('tow', id).ok);
  while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((option) => !option.disabledReason));
  const seized = g.getPrizeRecovery().prize;
  assert.match(seized.blocker, /stolen property/);
  assert.equal(g.recoverPrize('claim', id).ok, false);
  const delivery = seized.transfer;
  assert.ok(delivery);
  assert.ok(g.recoverPrize('transfer', id).ok);
  g = roundTrip(g);
  assert.equal(g.getPrizeRecovery().prize.due, g.day + delivery.days);
  play(g, delivery.days);
  g.ship.location = delivery.port;
  g.ship.travelPlan = null;
  while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((option) => !option.disabledReason));
  const paid = g.getPrizeRecovery().prize.fee;
  const cash = g.company.cash;
  assert.ok(g.recoverPrize('claim', id).ok);
  assert.equal(g.company.cash, cash - paid);
  assert.equal(g.fleet.at(-1).ship.prizeTitle, 'off-book');
  assert.ok(g.getRaidResponse().some(({ name }) => name === g.fleet.at(-1).ship.name));
  assert.match(g.getFleetSaleQuote(g.fleet.at(-1)).blocker, /off-book title/);
});

test('PRZ3 seeded hiring pools differ, and a prisoner can sign voluntarily or refuse', () => {
  const results = new Set();
  const names = new Set();
  const pools = new Set();
  for (const seed of [20, 21, 22, 23, 24, 25, 26, 27]) {
    let g = newTestGame({ seed });
    const id = disabledPrize(g, 'raiders');
    pools.add(g.company.availableCrew.map(({ name }) => name).join('|'));
    assert.ok(g.recoverPrize('board', id).ok);
    g = roundTrip(g);
    g.reputation = 80;
    const [row] = g.getPrizeRecovery().custody;
    names.add(row.person.name);
    const signed = g.recoverPrize('offer', row.id);
    results.add(signed.ok);
    if (signed.ok) {
      const hired = roundTrip(g).company.crew.find(({ name }) => name === row.person.name);
      assert.deepEqual(hired.appearance, row.person.appearance);
      assert.equal(hired.prizeMemory.name, row.name);
    } else {
      assert.equal(g.getPrizeRecovery().custody[0].refused, true);
      assert.equal(g.recoverPrize('offer', row.id).ok, false);
      assert.ok(g.recoverPrize('release', row.id).ok);
    }
  }
  assert.equal(results.size, 2);
  assert.ok(names.size >= 5 && pools.size >= 5);
});

test('PRZ4 a lane tow costs an extra day and arrives at the actual destination after reload', () => {
  let g = newTestGame({ seed: 2416 });
  g.ship.fuel = g.getFuelCapacity();
  assert.ok(g.travel('arclight-yard').ok);
  const id = disabledPrize(g, 'bounty');
  const days = g.ship.travelPlan.daysRemaining;
  const fuel = g.ship.fuel;
  g.ship.fuel = 0;
  assert.match(g.recoverPrize('tow', id).message, /extra day/);
  g.ship.fuel = fuel;
  assert.ok(g.recoverPrize('tow', id).ok);
  assert.equal(g.ship.travelPlan.daysRemaining, days + 1);
  assert.equal(g.getPrizeRecovery().prize.berthed, false);
  g = roundTrip(g);
  play(g, days + 1);
  while (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((option) => !option.disabledReason));
  assert.equal(g.ship.location, 'arclight-yard');
  assert.equal(g.getPrizeRecovery().prize.at, true);
  assert.equal(g.getPrizeRecovery().prize.port, 'arclight-yard');
});

function tugCareer(seed) {
  const g = newFleetCommandGame({ seed, shipCount: 3, hulls: ['shoalTractor', 'warden'] });
  for (const entry of g.fleet) {
    entry.ship.location = 'arclight-yard';
    entry.ship.fuel = g.fleetView(entry).getFuelCapacity();
  }
  return g;
}

function finishTugJob(g) {
  for (let i = 0; g.tugBook.jobs.length && i < 40; i++) {
    if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((row) => !row.disabledReason));
    else g.advanceDay();
  }
  assert.equal(g.tugBook.jobs.length, 0);
  return g.tugBook.receipts[0];
}

test('TUG1 hired protection saves a paid tow an unescorted captain loses', () => {
  for (const protection of ['none', 'hire']) {
    const g = tugCareer(1848);
    const [tug] = g.fleet;
    const offer = g.getTugView('reach').paid[0];
    const quote = g.getTowQuote(offer.key, tug.id, protection);
    assert.equal(quote.blocker, null);
    assert.equal(quote.holdOdds > 50, protection === 'hire');
    assert.ok(g.dispatchTug(offer.key, tug.id, protection).ok);
    assert.equal(g.tugBook.desks.arclight.cash, offer.cash - offer.fee);
    const receipt = finishTugJob(g);
    assert.equal(g.ship.location, 'new-canaan');
    assert.equal(receipt.attacks, 1);
    const work = tug.ship.captain.career.duties.tug;
    assert.equal(protection === 'hire' ? work.completed : work.failed, 1);
    assert.ok(receipt.damage > 0);
    assert.ok(receipt.costs.wages > 0 && receipt.fuelUsed > 0);
    if (protection === 'hire') {
      assert.equal(receipt.paid, offer.fee);
      assert.equal(receipt.repelled, 1);
      assert.ok(receipt.net > 0 && receipt.costs.fees >= quote.hireFee);
    } else {
      assert.equal(receipt.paid, 0);
      assert.ok(receipt.net < 0);
      assert.equal(g.tugBook.desks.arclight.cash, offer.cash);
    }
  }
});

test('TUG2 an armed company escort travels with the tug and both ships’ costs survive reload', () => {
  let g = tugCareer(1856);
  const [tug, escort] = g.fleet;
  const offer = g.getTugView('reach').paid[0];
  assert.equal(towCapacity(tug.ship.design), 3);
  assert.match(g.getTowQuote(offer.key, escort.id, 'none').blocker, /tow rating/);
  assert.ok(g.dispatchTug(offer.key, tug.id, escort.id).ok);
  assert.match(g.fleetCommandAction('ship-dispatch', escort.id, 'hollow-drift', 'hold').message, /regular route/);
  g.advanceDay();
  assert.equal(tug.ship.travelPlan.to, escort.ship.travelPlan.to);
  assert.equal(tug.ship.travelPlan.daysRemaining, escort.ship.travelPlan.daysRemaining);
  g = roundTrip(g);
  assert.equal(g.getTugAssignment(escort.id).tug, tug.id);
  const receipt = finishTugJob(g);
  assert.equal(receipt.repelled, 1);
  assert.equal(receipt.paid, offer.fee);
  assert.ok(receipt.ammo > 0 && receipt.damage > 0);
  assert.ok(receipt.costs.wages > 5000);
  assert.equal(g.getFleetShip(escort.id).ship.location, offer.to);
  assert.equal(g.getFleetShip(escort.id).ship.captain.career.duties.cover.completed, 1);
  assert.equal(g.getFleetShip(tug.id).ship.captain.career.duties.tug.completed, 1);
  assert.equal(g.getFleetShip(tug.id).ship.location, offer.to);
  assert.equal(roundTrip(g).tugBook.receipts[0].net, receipt.net);
  const ammo = g.getTowSupport(escort.id);
  assert.ok(ammo.loaded < ammo.guns && ammo.cost > 0);
  const cash = g.company.cash;
  assert.ok(g.towSupportAction('rearm', escort.id).ok);
  assert.equal(g.company.cash, cash - ammo.cost);
  assert.equal(roundTrip(g).getTowSupport(escort.id).loaded, ammo.guns);
});

test('TUG3 a reserved wreck can be towed intact or stripped, and the flagship collects stored salvage at its berth', () => {
  for (const mode of ['tow', 'strip']) {
    let g = tugCareer(1850);
    g.ship.location = 'arclight-yard';
    noteDisabledHull(g, { enemy: 'raiders', enemyHull: 61, enemyDrive: 28 });
    const [wreck] = g.getSalvageRegistry('reach');
    const [tug] = g.fleet;
    assert.ok(g.dispatchTug(`${mode}|${wreck.id}`, tug.id, 'none').ok);
    assert.match(g.recoverWreck(wreck.id, 'lockers').message, /reserved/);
    assert.ok(g.travel('new-canaan').ok);
    g = roundTrip(g);
    const receipt = finishTugJob(g);
    assert.equal(receipt.paid, 0);
    assert.ok(receipt.net < 0 && !receipt.failure);
    if (mode === 'tow') {
      assert.equal(g.getPrizeRecovery().prize.port, 'arclight-yard');
      assert.equal(g.getPrizeRecovery().prize.licensed, true);
    } else {
      const { parts, metals } = g.tugBook.bins['arclight-yard'];
      assert.equal(g.tugAction('collect', 'arclight-yard').ok, false);
      g.ship.location = 'arclight-yard';
      assert.ok(g.tugAction('collect', 'arclight-yard').ok);
      assert.equal(g.market.hold.parts.qty, parts);
      assert.equal(g.market.hold.metals.qty, metals);
      assert.equal(g.tugBook.bins['arclight-yard'], undefined);
    }
  }
});

test('SVB1 a scout finds a wreck, a company escort expends ammunition, and a repaired prize sells for a verified margin', () => {
  let g = newFleetCommandGame({ seed: 1855, shipCount: 4, hulls: ['pathfinder', 'shoalTractor', 'warden'] });
  const [scout, tug, escort] = g.fleet.map((entry) => {
    entry.ship.fuel = g.fleetView(entry).getFuelCapacity();
    return entry.id;
  });
  assert.match(g.startSalvageSearch(tug, 'reach').message, /Fit a survey array/);
  assert.ok(g.startSalvageSearch(scout, 'reach').ok);
  g.advanceDay();
  g = roundTrip(g);
  for (let i = 0; g.salvageCompany.searches.length && i < 15; i++) play(g, 1);
  const study = g.salvageCompany.attempts[0];
  assert.ok(study.wreck && study.cost > 0);
  assert.ok(g.dispatchTug('tow|' + study.wreck, tug, escort).ok);
  const recovery = finishTugJob(g);
  assert.equal(recovery.failure, null);
  assert.ok(recovery.ammo > 0 && recovery.damage > 0);
  g = roundTrip(g);
  const prize = g.getPrizeRecovery().prize;
  assert.equal(prize.recovery.survey, study.cost);
  assert.equal(prize.recovery.tow, -recovery.net);
  assert.ok(g.recoverPrize('claim-company', prize.id).ok);
  let stock = g.getSalvageCompany('reach').projects[0];
  const initial = stock.quote.value;
  const cash = g.company.cash;
  assert.ok(g.serviceHull(stock.id, 'salvage-refit').ok);
  assert.equal(g.company.cash, cash - stock.refit.cost);
  g = roundTrip(g);
  play(g, stock.refit.days);
  stock = g.getSalvageCompany('reach').projects[0];
  assert.ok(stock.ship.integrity >= 82 && stock.quote.value > initial);
  assert.ok(stock.account.upkeep > 0);
  assert.ok(g.sellFleetShip(stock.id, { retain: [] }).ok);
  const receipt = roundTrip(g).salvageCompany.sales[0];
  assert.ok(receipt.net > 0);
  assert.equal(receipt.net, receipt.value - receipt.saleCosts - receipt.survey - receipt.tow - receipt.title - receipt.repair - receipt.upkeep);
  assert.equal(receipt.cashNet, receipt.net - receipt.toLender);
});

test('SVB2 raiders can disable the escort, its lane stays blocked to orders, and a rescue tug brings it to a yard', () => {
  let g = tugCareer(1851);
  const [tug, escort] = g.fleet;
  escort.ship.applyDamage(escort.ship.integrity - 37);
  escort.ship.applyCompartmentDamage('engines', 40);
  const offer = g.getTugView('reach').paid[0];
  assert.ok(g.dispatchTug(offer.key, tug.id, escort.id).ok);
  const failed = finishTugJob(g);
  assert.equal(failed.paid, 0);
  assert.equal(failed.disabled, escort.id);
  assert.ok(failed.ammo > 0 && failed.net < 0);
  g = roundTrip(g);
  const e = g.getFleetShip(escort.id);
  const days = e.ship.travelPlan.daysRemaining;
  g.advanceDay();
  assert.equal(e.ship.travelPlan.daysRemaining, days);
  assert.match(g.fleetStatus(e).text, /Disabled/);
  const quote = g.getTowSupport(e.id).disabled;
  assert.ok(quote.fee > 0);
  assert.ok(g.towSupportAction('emergency', e.id).ok);
  g = roundTrip(g);
  play(g, quote.days);
  const repairedAt = g.getFleetShip(e.id).ship;
  assert.equal(repairedAt.location, quote.berth);
  assert.equal(repairedAt.travelPlan, null);
  assert.ok(repairedAt.integrity <= 24 || repairedAt.compartments.engines <= 20);
  assert.ok(g.serviceHull(e.id, 'overhaul').ok);
});

function salvageDeskCareer(seed, budget = 54000, sideWork = true) {
  const g = newFleetCommandGame({ seed, shipCount: 4, hulls: ['pathfinder', 'shoalTractor', 'warden'] });
  g.day = 30;
  g.loan.nextDueDay = 32;
  const [scout, tug, escort] = g.fleet;
  for (const entry of g.fleet) entry.ship.fuel = g.fleetView(entry).getFuelCapacity();
  assert.ok(g.payLoanExtra(Math.ceil(g.loan.balance)).ok);
  assert.ok(g.continueFreePlay().ok);
  assert.ok(g.leaseCompanyOffice('new-canaan').ok);
  hireDeskWorker(g, 'dispatch', 'command');
  assert.ok(g.configureSalvageDesk({ scout: scout.id, tug: tug.id, escort: escort.id, region: 'reach',
    cover: 'flex', budget, minMargin: 200, sideWork }).ok);
  return g;
}

test('SVD1 HQ runs a profitable 30-day salvage month with real escort side work, budget, and reload', () => {
  let g = salvageDeskCareer(1851);
  const cash = g.company.cash;
  for (let n = 0; n < 45 && g.day < 45; n++) {
    if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((row) => !row.disabledReason));
    else g.advanceDay();
  }
  g = roundTrip(g);
  for (let n = 0; n < 45 && g.day < 60; n++) {
    if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((row) => !row.disabledReason));
    else g.advanceDay();
  }
  assert.equal(g.day, 60);
  const { current } = g.salvageDesk;
  assert.ok(current.scouts > 0 && current.recoveries > 0 && current.sales > 0);
  assert.ok(current.sidePaid > current.sideCosts);
  assert.ok(current.hires >= 1);
  assert.ok(current.spent > 0 && current.spent <= 54000);
  assert.ok(g.company.cash > cash);
  assert.ok(g.salvageCompany.sales.every((row) => row.desk));
});

test('SVD2 a zero purchasing ceiling leaves paid assignments and refits untouched', () => {
  let g = salvageDeskCareer(1851, 0);
  play(g, 4);
  g = roundTrip(g);
  assert.equal(g.salvageDesk.current.spent, 0);
  assert.equal(g.salvageCompany.searches.length, 0);
  assert.equal(g.tugBook.jobs.length, 0);
  assert.equal(g.salvageDesk.current.hires, 0);
});

test('POD1 a destroyed ship is removed and the flagship can recover its crew from pods before expiry', () => {
  let g = newFleetCommandGame({ seed: 901, shipCount: 2, hulls: ['warden'] });
  const [entry] = g.fleet;
  const identities = entry.crew.map(({ name, appearance }) => ({ name, appearance }));
  g.ship.fuel = g.getFuelCapacity();
  g.rng.int = (min, max) => max;
  const incident = destroyTowShip(g, entry, 'new-canaan', 'arclight-yard');
  assert.equal(g.getFleetShip(entry.id), null);
  assert.equal(g.stats.destroyedShips, 1);
  assert.ok(incident.people.every((person) => person.fate === 'pods'));
  assert.ok(g.travel('arclight-yard').ok);
  g = roundTrip(g);
  assert.ok(g.crewDisasterAction('rescue', incident.id).ok);
  assert.equal(g.getCrewPodCargo(), 2 * identities.length);
  play(g, g.ship.travelPlan.daysRemaining);
  assert.equal(g.getCrewPodCargo(), 0);
  assert.equal(g.getCrewDisasters()[0].phase, 'closed');
  for (const { name, appearance } of identities) {
    const landed = g.getCrewDepartures().find((row) => row.name === name);
    assert.ok(landed);
    assert.deepEqual(landed.person.appearance, appearance);
  }
});

test('POD2 civilian rescue invoices and declined ransoms settle with persistent named outcomes', () => {
  for (const captured of [false, true]) {
    let g = newFleetCommandGame({ seed: 902, shipCount: 2, hulls: ['warden'] });
    const [entry] = g.fleet;
    g.rng.int = (min, max) => max;
    const incident = destroyTowShip(g, entry, 'hollow-drift', 'blackline-expanse');
    g.day = incident.sightDay;
    g.rng.int = captured ? (min, max) => max : (min) => min;
    crewDisasterDay(g);
    g = roundTrip(g);
    const row = g.getCrewDisasters()[0];
    assert.equal(row.phase, captured ? 'ransom' : 'carrier');
    const cash = g.company.cash;
    if (captured) {
      assert.ok(g.crewDisasterAction('decline', row.id).ok);
      assert.equal(g.company.cash, cash);
      g = roundTrip(g);
      g.day = g.getCrewDisasters()[0].due + 1;
      const rolls = [12, 54, 99, 99, 99];
      g.rng.int = () => rolls.shift() ?? 99;
      crewDisasterDay(g);
      assert.ok(g.getCrewDisasters()[0].people.some(({ fate }) => fate === 'dead'));
      assert.ok(g.getCrewDisasters()[0].people.some(({ fate }) => fate === 'released'));
      assert.ok(g.getCrewDisasters()[0].people.some(({ fate }) => fate === 'missing'));
      assert.equal(g.stats.crewDeaths, 1);
    } else {
      assert.ok(g.crewDisasterAction('pay', row.id).ok);
      assert.equal(g.company.cash, cash - row.fee);
      assert.equal(g.crewDisasterAction('pay', row.id).ok, false);
    }
    assert.equal(roundTrip(g).getCrewDisasters()[0].phase, captured ? 'untraced' : 'closed');
  }
});

test('POD3 tow combat can destroy a hull and abandoned pods run out of air', () => {
  let g = newFleetCommandGame({ seed: 903, shipCount: 2, hulls: ['shoalTractor'] });
  const [tug] = g.fleet;
  tug.ship.applyDamage(tug.ship.integrity - 27);
  const job = { protection: 'none', attacks: 0, damage: 0 };
  const rolls = [1, 100];
  g.rng.int = (_, max) => rolls.shift() ?? max;
  fightTow(g, job, [tug], 'hollow-drift', 'blackline-expanse', 58);
  assert.equal(job.destroyed, tug.id);
  assert.equal(g.getFleetShip(tug.id), null);
  const pods = g.getCrewDisasters()[0];
  assert.ok(pods.people.every((row) => row.fate === 'pods'));
  g.day = pods.sightDay;
  g.rng.int = () => 50;
  crewDisasterDay(g);
  g = roundTrip(g);
  g.day = pods.due + 1;
  crewDisasterDay(g);
  assert.equal(g.getCrewDisasters()[0].phase, 'closed');
  assert.equal(g.stats.crewDeaths, pods.people.length);
});

test('POD4 a company ship can land the pod passengers while the flagship stays docked', () => {
  let g = newFleetCommandGame({ seed: 909, shipCount: 3, hulls: ['warden', 'pathfinder'] });
  const [lost, responder] = g.fleet;
  const count = lost.crew.length;
  responder.ship.fuel = g.fleetView(responder).getFuelCapacity();
  g.rng.int = (_, max) => max;
  const incident = destroyTowShip(g, lost, 'new-canaan', 'arclight-yard');
  assert.ok(g.crewDisasterAction('send', incident.id, responder.id).ok);
  g = roundTrip(g);
  assert.equal(g.getCrewRescueDuty(responder.id).id, incident.id);
  play(g, g.getFleetShip(responder.id).ship.travelPlan.daysRemaining);
  assert.equal(g.ship.location, 'new-canaan');
  assert.equal(g.getFleetShip(responder.id).ship.location, 'arclight-yard');
  assert.equal(g.getCrewDisasters()[0].people.filter(({ fate }) => fate === 'released').length, count);
});

test('POD5 paying the ransom or declining a civilian invoice releases named survivors', () => {
  for (const captured of [false, true]) {
    const g = newFleetCommandGame({ seed: 905, shipCount: 2, hulls: ['warden'] });
    g.rng.int = (_, max) => max;
    const incident = destroyTowShip(g, g.fleet[0], 'hollow-drift', 'blackline-expanse');
    g.day = incident.sightDay;
    g.rng.int = captured ? (_, max) => max : (min) => min;
    crewDisasterDay(g);
    const cash = g.company.cash;
    const { fee, port } = incident;
    assert.ok(g.crewDisasterAction(captured ? 'pay' : 'decline', incident.id).ok);
    assert.equal(g.company.cash, cash - (captured ? fee : 0));
    assert.ok(incident.people.every(({ fate }) => fate === 'released'));
    for (const { name } of incident.people) {
      assert.ok(g.getCrewDepartures().some((row) => row.name === name && row.port === port));
    }
  }
});

function missingCrewFixture(seed = 113) {
  const g = newFleetCommandGame({ seed, shipCount: 4, hulls: ['warden', 'warden', 'pathfinder'] });
  const [lost, ...responders] = g.fleet;
  lost.ship.name = 'Watch Bell';
  assert.ok(g.fleetCommandAction('create', 'Lantern Wing').ok);
  const { id: fleet } = g.fleetCommand.groups[0];
  for (const entry of responders) {
    entry.ship.location = 'hollow-drift';
    entry.ship.fuel = g.fleetView(entry).getFuelCapacity();
    assert.ok(g.fleetCommandAction('assign', entry.id, fleet).ok);
  }
  const random = g.rng.int;
  g.rng.int = (_, max) => max;
  const incident = destroyTowShip(g, lost, 'hollow-drift', 'blackline-expanse');
  g.day = incident.sightDay;
  crewDisasterDay(g);
  g.rng.int = random;
  return roundTrip(g);
}

test('MCR1 an investigator improves the odds and a remote fleet recovers named missing crew after reload', () => {
  let g = missingCrewFixture();
  const [incident] = g.getCrewDisasters();
  const identities = incident.people.map(({ name, appearance }) => ({ name, appearance }));
  const { id } = incident;
  const fleet = g.fleetCommand.groups[0].id;
  const cash = g.company.cash;
  assert.ok(g.crewDisasterAction('decline', id).ok);
  const initial = g.getCrewDisasters()[0].pursuit;
  assert.ok(g.crewDisasterAction('hire-tracer', id).ok);
  assert.equal(g.company.cash, cash - initial.hire.fee);
  assert.equal(g.crewDisasterAction('hire-tracer', id).ok, false);
  g = roundTrip(g);
  play(g, initial.hire.due - g.day);
  const traced = g.getCrewDisasters()[0].pursuit;
  assert.equal(traced.lead.port, 'kejik-gate');
  assert.ok(traced.fleets[0].chance > initial.fleets[0].chance);
  assert.ok(g.crewDisasterAction('send-search', id, fleet).ok);
  assert.equal(g.crewDisasterAction('send-search', id, fleet).ok, false);
  play(g, 2);
  g = roundTrip(g);
  play(g, 7);
  const result = g.getCrewDisasters()[0];
  assert.equal(result.phase, 'closed');
  assert.equal(result.people.filter(({ fate }) => fate === 'released').length, identities.length);
  for (const { name, appearance } of identities) {
    const person = g.getCrewDepartures().find((row) => row.name === name);
    assert.equal(person.port, 'kejik-gate');
    assert.deepEqual(person.person.appearance, appearance);
  }
  assert.equal(g.ship.location, 'new-canaan');
});

test('MCR2 a blind search can fail and a later locator attempt cannot erase the loss or be booked twice', () => {
  let g = missingCrewFixture();
  const { id } = g.getCrewDisasters()[0];
  const { id: fleet, commander } = g.fleetCommand.groups[0];
  assert.ok(g.crewDisasterAction('decline', id).ok);
  const hull = g.getFleetShip(commander).ship.integrity;
  assert.ok(g.crewDisasterAction('send-search', id, fleet).ok);
  play(g, 5);
  let result = g.getCrewDisasters()[0];
  assert.match(result.notes[0].text, /failed to recover the crew/);
  assert.equal(result.phase, 'untraced');
  assert.ok(g.getFleetShip(commander).ship.integrity < hull);
  assert.ok(result.people.every(({ fate }) => fate === 'missing'));
  g = roundTrip(g);
  assert.equal(g.crewDisasterAction('send-search', id, fleet).ok, false);
  assert.ok(g.crewDisasterAction('hire-tracer', id).ok);
  assert.equal(g.crewDisasterAction('hire-tracer', id).ok, false);
  result = g.getCrewDisasters()[0];
  assert.ok(result.pursuit.investigator);
});

test('MCR3 passive missing reports preserve living identities and an expired lead cannot authorize a retry', () => {
  let g = missingCrewFixture();
  const { id } = g.getCrewDisasters()[0];
  assert.ok(g.crewDisasterAction('decline', id).ok);
  g.day = g.getCrewDisasters()[0].due + 1;
  const random = g.rng.int;
  g.rng.int = (_, max) => max;
  crewDisasterDay(g);
  g.rng.int = random;
  g = roundTrip(g);
  const pending = g.crewDisasters.cases[0];
  assert.equal(pending.phase, 'untraced');
  assert.ok(pending.people.every(({ person }) => person?.name));
  pending.search = { hired: true, flown: true, lead: { port: 'blackline-expanse', until: g.day - 1 } };
  crewDisasterDay(g);
  assert.match(g.getCrewDisasters()[0].notes[0].text, /gone cold/);
  assert.equal(g.crewDisasterAction('send-search', id, g.fleetCommand.groups[0].id).ok, false);
});

function personalRescueLead(seed = 113) {
  const g = missingCrewFixture(seed);
  const { id } = g.getCrewDisasters()[0];
  assert.ok(g.crewDisasterAction('decline', id).ok);
  assert.ok(g.crewDisasterAction('hire-tracer', id).ok);
  play(g, 6);
  assert.equal(g.getCrewDisasters()[0].personal.target, 'kejik-gate');
  return g;
}

function flyToCrewLead(g) {
  assert.ok(g.travel('kejik-gate').ok);
  play(g, g.ship.travelPlan.daysRemaining);
  assert.equal(g.ship.location, 'kejik-gate');
  return g;
}

test('FCR1 a mapped lead requires the flagship on site and safe passage can free all three crew', () => {
  const g = personalRescueLead();
  const { id } = g.getCrewDisasters()[0];
  assert.deepEqual(g.getCrewRescueChartMarks(), [{ name: 'Watch Bell', clue: 'kejik-gate', rescue: true }]);
  assert.equal(g.crewDisasterAction('parley-rescue', id).ok, false);
  flyToCrewLead(g);
  const cash = g.company.cash;
  assert.ok(g.crewDisasterAction('parley-rescue', id).ok);
  assert.equal(g.company.cash, cash);
  assert.equal(g.getCrewDisasters()[0].phase, 'closed');
  assert.equal(g.getCrewDepartures().filter((row) => row.port === 'kejik-gate').length, 3);
  assert.deepEqual(g.getCrewRescueChartMarks(), []);
});

test('FCR2 refused talks tighten the window and an expired sighting cannot start combat', () => {
  let g = flyToCrewLead(personalRescueLead(116));
  const { id } = g.getCrewDisasters()[0];
  assert.match(g.crewDisasterAction('parley-rescue', id).message, /refused/);
  g = roundTrip(g);
  assert.equal(g.getCrewDisasters()[0].pursuit.lead.until, g.day + 2);
  assert.equal(g.crewDisasterAction('parley-rescue', id).ok, false);
  play(g, 3);
  assert.equal(g.crewDisasterAction('fight-rescue', id).ok, false);
});

test('FCR3 a surrender opens boarding after a battle reload and heavy hull fire can kill captives before boarding', () => {
  const arrival = flyToCrewLead(personalRescueLead());
  const { id } = arrival.getCrewDisasters()[0];
  for (const controlled of [true, false]) {
    let g = roundTrip(arrival);
    assert.ok(g.crewDisasterAction('fight-rescue', id).ok);
    assert.equal(g.getCombatView().enemy, 'crew-captors');
    const tactics = controlled ? ['guns', 'guns', 'guns', 'guns', 'guns', 'hail'] : Array(6).fill('close');
    assert.ok(g.combatRound(tactics.shift()).ok);
    g = roundTrip(g);
    assert.equal(g.pendingCombat.rescueCase, id);
    for (const tactic of tactics) assert.ok(g.combatRound(tactic).ok);
    assert.equal(g.pendingCombat, null);
    const result = g.getCrewDisasters()[0];
    assert.equal(result.phase, 'boarding');
    assert.equal(result.people.filter(({ fate }) => fate === 'dead').length, controlled ? 0 : 1);
    assert.equal(result.people.filter(({ fate }) => fate === 'cutter').length, controlled ? 3 : 2);
    assert.equal(g.getCrewDepartures().filter((row) => row.port === 'kejik-gate').length, 0);
    assert.equal(g.lastEventResult.choice, 'Cutter surrendered · boarding available');
  }
});

test('FCR4 a flagship that loses the fight can lose crew permanently and land no survivors', () => {
  let g = flyToCrewLead(personalRescueLead(166));
  const { id } = g.getCrewDisasters()[0];
  assert.ok(g.crewDisasterAction('fight-rescue', id).ok);
  for (let n = 0; g.pendingCombat && n < 8; n++) assert.ok(g.combatRound('close').ok);
  assert.equal(g.lastEventResult.choice, 'Rescue failed');
  g = roundTrip(g);
  const result = g.getCrewDisasters()[0];
  assert.equal(result.phase, 'untraced');
  assert.equal(result.people.filter(({ fate }) => fate === 'dead').length, 2);
  assert.equal(result.people.filter(({ fate }) => fate === 'missing').length, 1);
  assert.equal(g.getCrewDepartures().filter((row) => row.port === 'kejik-gate').length, 0);
  assert.equal(g.crewDisasterAction('fight-rescue', id).ok, false);
});

function cutterFixture(seed = 113, tactics = ['guns', 'guns', 'guns', 'guns', 'guns', 'hail']) {
  const g = flyToCrewLead(personalRescueLead(seed));
  const { id } = g.getCrewDisasters()[0];
  assert.ok(g.crewDisasterAction('fight-rescue', id).ok);
  for (const tactic of tactics) assert.ok(g.combatRound(tactic).ok);
  assert.equal(g.getCrewDisasters()[0].cutter.stage, 'approach');
  return roundTrip(g);
}

test('BCD1 a selected boarding team rescues captives and custody or release is a separate persistent choice', () => {
  let g = cutterFixture();
  const { id, cutter } = g.getCrewDisasters()[0];
  assert.equal(g.crewDisasterAction('detain-pirates', id).ok, false);
  assert.equal(g.crewDisasterAction('board-cutter', id, []).ok, false);
  assert.equal(g.crewDisasterAction('board-cutter', id, [0, 0]).ok, false);
  const team = [1, 2];
  assert.notDeepEqual(team, cutter.recommended);
  assert.equal(g.getCutterBoardingQuote(id, team).blocker, null);
  assert.ok(g.getCutterBoardingQuote(id, team).chance > g.getCutterBoardingQuote(id, [1]).chance);
  assert.ok(g.crewDisasterAction('board-cutter', id, team).ok);
  assert.equal(g.getCrewDisasters()[0].cutter.stage, 'custody');
  assert.equal(g.crewDisasterAction('board-cutter', id, team).ok, false);
  assert.equal(g.getCrewDepartures().filter((row) => row.port === 'kejik-gate').length, 3);
  g = roundTrip(g);
  const release = roundTrip(g);
  assert.ok(release.crewDisasterAction('release-pirates', id).ok);
  assert.equal(release.getPrizeRecovery().custody.length, 0);
  assert.equal(release.getCrewDisasters()[0].phase, 'closed');
  assert.ok(g.crewDisasterAction('detain-pirates', id).ok);
  assert.equal(g.crewDisasterAction('detain-pirates', id).ok, false);
  g = roundTrip(g);
  const { custody } = g.getPrizeRecovery();
  assert.equal(custody.length, 2);
  assert.equal(new Set(custody.map(({ person }) => person.name)).size, 2);
  assert.ok(g.recoverPrize('handover', custody[0].id).ok);
  assert.equal(g.getPrizeRecovery().custody.length, 1);
});

test('BCD2 boarding a breached cutter can injure the selected crew and recover nobody', () => {
  let g = cutterFixture(113, Array(6).fill('close'));
  const { id, cutter } = g.getCrewDisasters()[0];
  assert.ok(cutter.hull < 12);
  assert.ok(g.crewDisasterAction('board-cutter', id, cutter.recommended).ok);
  g = roundTrip(g);
  const aftermath = g.getCrewDisasters()[0];
  assert.equal(aftermath.phase, 'untraced');
  assert.match(aftermath.notes[0].text, /Boarding failed/);
  assert.ok(cutter.recommended.some((index) => g.company.crew[index].injuredDays > 0));
  assert.equal(g.getPrizeRecovery().custody.length, 0);
  assert.equal(g.getCrewDepartures().filter((row) => row.port === 'kejik-gate').length, 0);
});

test('BCD3 an expired boarding window leaves the captives missing and ignored custody is released', () => {
  let g = cutterFixture();
  let { id, cutter } = g.getCrewDisasters()[0];
  play(g, cutter.due - g.day + 1);
  assert.equal(g.getCrewDisasters()[0].phase, 'untraced');
  assert.equal(g.crewDisasterAction('board-cutter', id, cutter.recommended).ok, false);
  g = cutterFixture();
  ({ id, cutter } = g.getCrewDisasters()[0]);
  assert.ok(g.crewDisasterAction('board-cutter', id, cutter.recommended).ok);
  play(g, 3);
  assert.equal(g.getCrewDisasters()[0].phase, 'closed');
  assert.equal(g.getPrizeRecovery().custody.length, 0);
  assert.match(g.getCrewDisasters()[0].notes[0].text, /harbor shuttle/);
});

test('DT1 a tiered Derelict starts with two founders and ends with a refittable Petrel', () => {
  const g = newDerelictGame({ tiered: true, seed: 1000, difficulty: 'normal', friend: { name: 'Quinn Vale', pronouns: 'they', specialty: 'navigator' } });
  assert.equal(g.company.crew.length, 2);
  assert.equal(g.company.crew[1].post, 'navigator');
  assert.equal(g.ship.templateId, 'skiff');
  assert.equal(g.ship.cargoCapacity, 32);
  assert.equal(g.loan.balance, 0);
  assert.ok(g.mod('success') < 0);
  assert.ok(g.mod('fatigueMult') > 1);
  assert.ok(g.mod('jumpFuelUseMult') < 1);
  const bot = new AutoplayBot({ snapshot: g.toSave(), seed: 5000, style: 'careful' });
  const opening = bot.run(80);
  assert.match(opening.derelict, /rescued/);
  assert.equal(opening.invariantFailures.length, 0);
  let recovered = roundTrip(bot.session);
  assert.equal(recovered.ship.templateId, 'petrel');
  assert.equal(recovered.ship.design.frame, 'petrel');
  assert.equal(hullTier(recovered.ship), 3);
  recovered.ship.location = 'arclight-yard';
  recovered.ship.activeContract = null;
  recovered.ship.travelPlan = null;
  recovered.pendingEvent = null;
  recovered.company.cash = 150000;
  const deck = recovered.getFlightDeckView();
  assert.equal(deck.limit, 1);
  assert.ok(recovered.fleetCommandAction('refit-deck').ok, recovered.lastMessage);
  recovered = roundTrip(recovered);
  assert.equal(recovered.getFlightDeckView().refit, false);
  play(recovered, deck.refitDays);
  assert.equal(recovered.getFlightDeckView().refit, true);
});

test('DT2 yard tiers enforce mount size, fitting space, owned facilities and reputation', () => {
  const g = newTestGame();
  g.ship.location = 'arclight-yard';
  assert.match(Yard.designYardBlocker(SHIP_CLASSES.garrison.design, g.ship.location, g), /reputation/);
  g.reputation = 70;
  g.factions.standing.union = 60;
  assert.equal(Yard.designYardBlocker(SHIP_CLASSES.garrison.design, g.ship.location, g), null);
  assert.match(Yard.designYardBlocker({ frame: 'light', hardpoints: 'pulse' }, g.ship.location, g), /too large/);
  assert.match(Yard.designYardBlocker({ frame: 'light', reactor: 'auxiliary', sensors: 'array', hold: 'expanded', mission: 'lab' }, g.ship.location, g), /fitting points/);
  assert.match(Yard.designYardBlocker({ frame: 'charter' }, g.ship.location, g), /own operating shipyard/);
  assert.equal(designStats(SHIP_CLASSES.garrison.design).fit.racks, 3);
  assert.equal(designStats({ frame: 'heavy', mission: 'deck' }).fit.racks, 1);
  const cold = g.contractBoard.generateContract(g.day, g.currentSystem, g.reputation, Reach.contractWorld(g),
    { kind: 'Emergency Delivery', to: 'new-canaan', cargo: 'transplant organs' });
  assert.match(g.getContractFitBlocker(cold), /refrigerated/);
  g.ship.modules.push('truce-medical-rack');
  assert.equal(g.getContractFitBlocker(cold), null);
});

test('DT3 decoys consume stores against guided fire and working insulation resists disruption', () => {
  let g = newTestGame();
  assert.ok(Combat.startCombat(g, 'raiders'));
  const { tactics } = g.getCombatView();
  assert.ok(tactics.find(({ id }) => id === 'decoy').incoming < tactics.find(({ id }) => id === 'standoff').incoming);
  assert.ok(g.combatRound('decoy').ok);
  assert.equal(stores(g.ship, 'decoys'), 1);
  g = roundTrip(g);
  assert.equal(stores(g.ship, 'decoys'), 1);
  assert.ok(armourFactor('grounded', 'surge') < armourFactor('reactive', 'surge', true));
});

test('DT4 boarding surge gear survives reload, protects the team and damages prize systems', () => {
  let g = cutterFixture();
  const { id, cutter } = g.getCrewDisasters()[0];
  const team = cutter.recommended;
  const noGear = g.getCutterBoardingQuote(id, team, 'surge');
  assert.match(noGear.blocker, /cartridge/);
  const openPort = g.ship.location;
  g.ship.location = 'hollow-drift';
  assert.ok(g.buyBoardingGear('insulated').ok);
  assert.ok(g.buyBoardingGear('cell').ok);
  g.ship.location = openPort;
  g = roundTrip(g);
  assert.equal(g.getBoardingKit().armour, 'insulated');
  assert.equal(g.getBoardingKit().cells, 1);
  const surge = g.getCutterBoardingQuote(id, team, 'surge');
  assert.equal(surge.blocker, null);
  assert.ok(surge.chance >= g.getCutterBoardingQuote(id, team, 'stun').chance);
  assert.ok(g.crewDisasterAction('board-cutter', id, { team, mode: 'surge' }).ok);
  assert.equal(g.getBoardingKit().cells, 0);
  assert.ok(g.getCrewDisasters()[0].cutter.weapons <= Math.max(0, cutter.weapons - 12));
});

function capturedCutterFixture() {
  const g = cutterFixture();
  const { id, cutter } = g.getCrewDisasters()[0];
  assert.ok(g.crewDisasterAction('board-cutter', id, cutter.recommended).ok);
  assert.ok(g.crewDisasterAction('release-pirates', id).ok);
  assert.equal(g.crewDisasterAction('release-pirates', id).ok, false);
  return roundTrip(g);
}

test('CCT1 clearing the pirates secures one strip-or-tow claim and stripping consumes it', () => {
  let g = capturedCutterFixture();
  const [wreck] = g.getSalvageRegistry('reach').filter((site) => site.capture);
  assert.equal(wreck.from, 'kejik-gate');
  assert.equal(wreck.hull, 75);
  assert.ok(wreck.weapons < 45);
  const random = g.rng.int;
  g.rng.int = (min) => min;
  assert.ok(g.recoverWreck(wreck.id, 'machinery').ok);
  g.rng.int = random;
  assert.equal(g.market.hold.parts.qty, wreck.parts);
  assert.equal(g.market.hold.metals.qty, wreck.metal);
  g = roundTrip(g);
  assert.equal(g.recoverPrize('tow', wreck.id).ok, false);
  assert.equal(g.recoverWreck(wreck.id, 'machinery').ok, false);
  assert.equal(g.getPrizeRecovery().prize, null);
});

test('CCT2 a hired tow and refit survive reload and registered cutters can sell from the berth or join the fleet', () => {
  let g = capturedCutterFixture();
  const [wreck] = g.getSalvageRegistry('reach').filter((site) => site.capture);
  const cash = g.company.cash;
  assert.ok(g.recoverPrize('tow', wreck.id).ok);
  assert.equal(g.company.cash, cash - wreck.tow.yard.fee);
  assert.equal(g.recoverWreck(wreck.id, 'machinery').ok, false);
  g = roundTrip(g);
  const delivery = g.getPrizeRecovery().prize;
  assert.equal(delivery.port, 'new-canaan');
  assert.equal(g.recoverPrize('register-cutter', wreck.id).ok, false);
  assert.ok(g.travel(delivery.port).ok);
  play(g, Math.max(delivery.due - g.day, g.ship.travelPlan.daysRemaining));
  const initial = g.getPrizeRecovery().prize;
  assert.ok(initial.prizeTitle === undefined && initial.yard.titleDay === null);
  assert.ok(g.recoverPrize('refit-cutter', wreck.id).ok);
  g = roundTrip(g);
  assert.equal(g.recoverPrize('commission-cutter', wreck.id).ok, false);
  assert.equal(g.recoverPrize('sell-cutter', wreck.id).ok, false);
  play(g, initial.yard.refit.days);
  const repaired = g.getPrizeRecovery().prize.yard;
  assert.equal(repaired.hull, 82);
  assert.ok(repaired.weapons >= 82);
  assert.ok(g.recoverPrize('register-cutter', wreck.id).ok);
  g = roundTrip(g);
  const saleGame = roundTrip(g);
  const fleetSize = saleGame.fleet.length;
  const before = saleGame.company.cash;
  const quote = saleGame.getPrizeRecovery().prize.yard.sale;
  assert.ok(saleGame.recoverPrize('sell-cutter', wreck.id).ok);
  assert.equal(saleGame.fleet.length, fleetSize);
  assert.equal(saleGame.company.cash, before + quote.cash);
  assert.equal(saleGame.getPrizeRecovery().prize, null);
  const receipt = saleGame.salvageCompany.sales[0];
  assert.equal(receipt.wreck, wreck.id);
  assert.equal(receipt.repair + receipt.upkeep, initial.yard.refit.total);
  assert.equal(receipt.tow, wreck.tow.yard.fee);
  assert.equal(receipt.toLender, quote.toLender);
  const afterTitle = g.company.cash;
  assert.ok(g.recoverPrize('commission-cutter', wreck.id).ok);
  assert.equal(g.company.cash, afterTitle);
  const cutter = roundTrip(g).fleet.at(-1).ship;
  assert.equal(cutter.hullClass, 'Captured light cutter');
  assert.equal(cutter.integrity, 82);
  assert.equal(cutter.prizeTitle, 'registered-salvage');
  assert.equal(cutter.salvageAccount.title, initial.fee);
});

test('CCT3 an owned tug can tow a secured cutter and preserve its damaged systems for the yard', () => {
  const captured = capturedCutterFixture();
  const [wreck] = captured.getSalvageRegistry('reach').filter((site) => site.capture);
  let g = newFleetCommandGame({ seed: 1855, shipCount: 2, hulls: ['shoalTractor'] });
  g.day = captured.day;
  g.salvageRegistry = captured.salvageRegistry;
  const [tug] = g.fleet;
  tug.ship.location = wreck.from;
  tug.ship.fuel = g.fleetView(tug).getFuelCapacity();
  assert.ok(g.dispatchTug(`tow|${wreck.id}`, tug.id, 'hire').ok);
  assert.match(g.recoverPrize('tow', wreck.id).message, /reserved/);
  g = roundTrip(g);
  play(g, 10);
  const result = g.getPrizeRecovery().prize;
  assert.equal(result.port, 'new-canaan');
  assert.equal(result.hull, wreck.hull);
  assert.equal(result.yard.weapons, wreck.weapons);
  assert.ok(result.recovery.tow > 0);
});

test('FY1 the partner keeps a bunk, survives unpaid work and cannot be released from the wreck', () => {
  let g = atTheWreck({ tiered: true });
  const name = g.company.crew[1].name;
  assert.ok(g.hireCrew(0).ok);
  assert.ok(g.sendToParty(1).ok);
  g = roundTrip(g);
  assert.match(g.releaseFromParty(0).message, /co-owner/);
  assert.ok(g.hireCrew(0).ok);
  assert.ok(g.hireCrew(0).ok);
  assert.match(g.hireCrew(0).message, /reserved/);
  g.company.cash = -1;
  Derelict.derelictDay(g);
  assert.equal(g.derelict.crew[0].name, name);
  assert.ok(g.stripDerelict().ok);
  const crew = roundTrip(g).company.crew;
  assert.equal(crew.filter((person) => person.name === name && person.isPartner).length, 1);
  assert.equal(crew.length, g.ship.maxCrew);
});

test('FY2 a work party costs money every day and receives the quoted ship wage after transfer', () => {
  let g = atTheWreck({ tiered: true });
  const index = g.company.availableCrew.findIndex((person) => !person.characterId);
  const wage = g.company.availableCrew[index].wage;
  assert.ok(g.hireToParty(index).ok);
  g = roundTrip(g);
  const metrics = g.getMetrics();
  assert.equal(metrics.partyWages, g.derelict.crew[0].wage);
  assert.equal(metrics.dailyBurn, g.dailyWages + g.getDockFee() + metrics.partyWages);
  const before = g.company.cash;
  g.advanceDay();
  assert.equal(before - g.company.cash, metrics.dailyBurn);
  assert.ok(g.bringAboard(0).ok);
  assert.equal(g.company.crew.at(-1).wage, wage);
  assert.equal(g.getMetrics().partyWages, 0);
});

test('FY3 rescue transfers stores once and restores the computer only on the recovered registry', () => {
  let g = atTheWreck({ tiered: true });
  assert.ok(g.buyBoardingGear('insulated').ok);
  assert.ok(g.buyBoardingGear('cell').ok);
  hireParty(g, 5);
  allFixed(g);
  assert.equal(g.derelictReadyForLaunch, false);
  hireParty(g, 1);
  const expected = Derelict.recoveryForecast(g).wages;
  assert.ok(g.derelictReadyForLaunch);
  assert.ok(g.rescueDerelict().ok);
  g.continueFreePlay();
  g = roundTrip(g);
  assert.equal(g.dailyWages, expected);
  assert.deepEqual(g.getBoardingKit(), { armour: 'insulated', cells: 1 });
  assert.ok(g.fleetCommandAction('unberth-skiff').ok);
  assert.ok(!g.fleet[0].ship.boardingKit);
  g.ship.location = 'arclight-yard';
  const registry = g.ship.registry;
  g.ship.registry = 'NC-9999';
  assert.ok(!g.restoreDerelictComputer().ok);
  g.ship.registry = registry;
  const before = g.company.cash;
  assert.ok(g.restoreDerelictComputer().ok);
  g = roundTrip(g);
  assert.ok(!g.repairShip('HULL').ok);
  assert.ok(!g.restoreDerelictComputer().ok);
  assert.equal(before - g.company.cash, DERELICT_SYSTEMS.computer.parts);
  play(g, DERELICT_RULES.computerDays);
  assert.ok(Derelict.systemDone(g, 'computer'));
  assert.equal(g.ship.yardWork, undefined);
});

test('FY4 capital access and equipment choices constrain the Mothlight', () => {
  const g = newTestGame();
  g.ship.location = 'arclight-yard';
  const hull = SHIP_CLASSES.mothlight.design;
  assert.match(Yard.designYardBlocker(hull, g.ship.location, g), /Union/);
  g.reputation = 80;
  g.factions.standing.union = 75;
  assert.equal(Yard.designYardBlocker(hull, g.ship.location, g), null);
  assert.ok(designStats(hull).optimalCrew > designStats(SHIP_CLASSES.anvil.design).optimalCrew);
  const full = { ...hull, bridge: 'command', reactor: 'auxiliary', drive: 'sprint', hold: 'expanded',
    armor: 'reactive', hardpoints: 'rail', mission: 'drones' };
  assert.match(Yard.designYardBlocker(full, g.ship.location, g), /fitting points/);
});

test('FY5 the operating milestone requires a funded, staffed month and survives reload', () => {
  const g = atTheWreck({ tiered: true });
  allFixed(g);
  hireParty(g, 6);
  g.rescueDerelict();
  g.continueFreePlay();
  play(g, 27);
  assert.equal(g.getCompanyGoal().reached, false);
  g.trackFinance({ income: 60000 });
  play(g, 1);
  assert.ok(g.getCompanyGoal().reached);
  assert.equal(roundTrip(g).derelict.stableDay, g.day);
});

test('FY7 salvage forecast agrees with severance and rehire terms for displaced workers', () => {
  const g = atTheWreck({ tiered: true });
  for (let n = 0; n < 4; n++) assert.ok(g.hireToParty(0).ok);
  const plan = Derelict.evacuationPlan(g);
  assert.equal(plan.released.length, 1);
  const person = plan.released[0];
  const wage = person.shipWage;
  assert.equal(plan.severance, person.wage * 3);
  const expected = g.company.cash + Derelict.scrapValue(g) - plan.severance;
  assert.ok(g.stripDerelict().ok);
  assert.equal(g.company.cash, expected);
  const former = roundTrip(g).crewDepartures.cases.find((row) => row.name === person.name);
  assert.equal(former.person.wage, wage);
  assert.equal(former.port, g.ship.location);
});

test('FY6 boarding equipment gives distinct close combat choices', () => {
  const g = cutterFixture();
  const { id, cutter } = g.getCrewDisasters()[0];
  const quotes = ['close', 'knife', 'sword'].map((mode) => g.getCutterBoardingQuote(id, cutter.recommended, mode));
  assert.ok(quotes.every((quote) => !quote.blocker));
  assert.ok(quotes[0].injury < quotes[1].injury && quotes[1].injury < quotes[2].injury);
});

test('OB1 founders can fund a yard job and abandon or settle it across reloads', () => {
  for (const seed of [3521, 3522]) {
    let g = newDerelictGame({ tiered: true, seed });
    const c = g.contractBoard.contracts[0];
    assert.equal(c.destination, 'arclight-yard');
    assert.equal(g.getContractBlocker(c), null);
    assert.ok(g.acceptContract(c.id).ok);
    g = roundTrip(g);
    const held = g.ship.activeContract.boardHold;
    assert.ok(held > 0);
    assert.equal(g.boardFunds['port:reach'].balance, 90000 - held);
    if (seed === 3521) {
      assert.ok(g.abandonContract().ok);
      assert.equal(g.boardFunds['port:reach'].balance, 90000);
    } else {
      g.resolveContract('SUCCESS');
      assert.ok(g.boardFunds['port:reach'].balance < 90000);
    }
  }
});

test('OB2 a drained sponsor cannot book a second unfunded departure', () => {
  const g = newDerelictGame({ tiered: true });
  const c = g.contractBoard.contracts[0];
  g.boardFunds['port:reach'] = { balance: 1, day: g.day };
  const cash = g.company.cash;
  assert.match(g.getContractBlocker(c), /Sponsor/);
  assert.equal(g.acceptContract(c.id).ok, false);
  assert.equal(g.company.cash, cash);
  assert.equal(roundTrip(g).boardFunds['port:reach'].balance, 1);
});

test('OB3 the rescue does not duplicate skiff fuel', () => {
  let g = atTheWreck({ tiered: true });
  hireParty(g, 6);
  allFixed(g);
  g.ship.fuel = 19;
  assert.ok(g.rescueDerelict().ok);
  g.continueFreePlay();
  g = roundTrip(g);
  assert.ok(g.fleetCommandAction('unberth-skiff').ok);
  assert.equal(g.fleet[0].ship.fuel, 19);
  assert.equal(g.ship.fuel, 84);
});

test('OB4 surveyors can repair the instruments separately and see shadow work at the Drift', () => {
  const g = newDerelictGame({ tiered: true });
  assert.equal(g.getCommissionOffers().filter(c => c.commission.kind === 'shadow').length, 2);
  g.ship.compartments.sensors = 49;
  const quote = g.getRepairQuote('SENSORS');
  assert.deepEqual(quote.keys, ['sensors']);
  assert.equal(quote.damage, 51);
  assert.ok(g.repairShip('SENSORS').ok);
  play(g, quote.days + 1);
  assert.ok(g.ship.compartments.sensors >= 60);
});

function raidPostFixture() {
  const g = newFleetCommandGame({ shipCount: 4, hulls: ['warden','warden','mule'] });
  g.ship.location = 'hollow-drift';
  g.loan.balance = 0;
  const order = (...args) => assert.ok(g.fleetCommandAction(...args).ok);
  order('create', 'Spare Wake');
  const [f] = g.fleetCommand.groups;
  for (const [i, e] of g.fleet.entries()) {
    e.ship.location = g.ship.location;
    order('assign', e.id, f.id);
    order('order', f.id, 'role', i === 2 ? 'cargo' : 'strike', e.id);
  }
  order('order', f.id, 'duty', 'raid');
  assert.ok(g.postOrder('build').ok);
  assert.ok(!g.postOrder(f.id).ok);
  play(g, 6);
  assert.ok(g.postOrder(f.id).ok);
  play(g, 2);
  assert.ok(g.fleetCommand.groups[0].run.job.postRaid);
  return roundTrip(g);
}

test('OB5 ignoring a Patrol warning can cost the post while the flagship stays at home', () => {
  const g = raidPostFixture();
  play(g, 35);
  assert.ok(g.outlawPost.closed);
  assert.ok(g.outlawPost.runs >= 2);
  assert.match(g.outlawPost.note, /impounded/);
  assert.equal(g.ship.location, 'hollow-drift');
  assert.equal(g.outlawPost.group, null);
});

test('OB6 suspending after the same raids saves the post and keeps rent payable', () => {
  const g = raidPostFixture();
  play(g, 23);
  assert.ok(g.outlawPost.sweep > g.day);
  assert.ok(g.postOrder('pause').ok);
  const spent = g.outlawPost.spent;
  play(g, 12);
  assert.equal(g.outlawPost.spent - spent, 12 * 280);
  assert.equal(g.outlawPost.sweep, 0);
  assert.ok(!roundTrip(g).outlawPost.closed);
});

test('OB7 native flight decks reject a second deck even with clearance', () => {
  const g = newTestGame();
  g.reputation = 100;
  for (const id of Object.keys(g.factions.standing)) g.factions.standing[id] = 100;
  for (const frame of ['carrier', 'flight', 'cruiser']) {
    const design = { ...SHIP_CLASSES.mothlight.design, frame, mission: 'deck' };
    assert.match(Yard.designYardBlocker(design, 'arclight-yard', g), /already has a flight deck/);
  }
});

test('OB8 a licensed survey crosses the Reach gate and survives reload', () => {
  const g = newDerelictGame({ tiered: true, seed: 3521 });
  g.ship.location = 'kejik-gate';
  g.gateLicence = { day: g.day };
  g.reputation = 70;
  const survey = g.getCommissionOffers().find(c => c.type === 'Survey');
  assert.equal(survey.destination, 'lantern-gate');
  assert.match(survey.notes.join(' '), /4,600/);
  assert.equal(roundTrip(g).getCommissionOffers().find(c => c.id === survey.id).payout, survey.payout);
});

test('OB9 the party preview includes signing and matches the live work rate', () => {
  const g = newDerelictGame({ tiered: true });
  const i = g.company.availableCrew.findIndex(person => Derelict.partyEstimate(g, person));
  const estimate = Derelict.partyEstimate(g, g.company.availableCrew[i]);
  assert.ok(Derelict.hireToParty(g, i).ok);
  const forecast = Derelict.recoveryForecast(g);
  assert.equal(estimate.days, forecast.days);
  assert.equal(estimate.cash, forecast.cash);
});

import { battleScene, bridgeShip } from '../src/ui/BattleScene.js';
test('PIX1 seeded people keep species, age, face and equipment without mutating the career', () => {
  const g=newDerelictGame({seed:3717});
  const before=g.toSave(), portraits=new Set();
  for(const species of ['human','rock','reptilian','avian','amphibian','mammalian']){
    for(let i=0;i<16;i++){
      const c={name:'Port '+i,species,appearance:{version:1,species,seed:42+i*70943}};
      const art=avatar(c,64,24);
      assert.match(art,/crispEdges/);
      assert.doesNotMatch(art,/NaN|undefined/);
      assert.equal(art.replace('Port '+i,'New'),avatar({...c,name:'New'},64,24));
      portraits.add(art.slice(art.indexOf('<path')));
    }
  }
  assert.ok(portraits.size>80);
  assert.notEqual(avatar({name:'Iona'}), avatar({name:'Iona',identity:'Android'}));
  for(const person of g.company.crew) avatar(person);
  assert.deepEqual({...g.toSave(),savedAt:before.savedAt},before);
});

test('PIX2 all frames gain visible scars with damage and clear after repair',()=>{
  for(const frame of Object.keys(FRAMES)){
    const sprite=condition=>shipProfile({frame},{condition,seed:'fixed'});
    assert.doesNotMatch(sprite(100),/hull-scars/);
    assert.match(sprite(90),/data-scars="1"/);
    assert.match(sprite(24),/data-scars="6"/);
    assert.doesNotMatch(sprite(24),/NaN|undefined/);
  }
  const g=newDerelictGame({seed:27});
  g.ship.applyDamage(30);
  const other=roundTrip(g);
  assert.equal(bridgeShip(g.ship,'home'),bridgeShip(other.ship,'home'));
  other.ship.repairCompartments(100,['hull']);
  assert.doesNotMatch(bridgeShip(other.ship,'home'),/hull-scars/);
});

test('PIX3 exchanged fire uses actual hull losses, misses and final results, never the next command',()=>{
  let miss=0, hit=0, enemy=0, end=0;
  for(let seed=1;seed<=12;seed++){
    const g=inFight('raiders',{seed});
    while(g.pendingCombat){
      const c=g.pendingCombat, ship=g.ship, start=ship.integrity, enemyStart=c.enemyHull;
      const turn=g.combatRound('close');
      assert.ok(turn.ok);
      const key=g.pendingCombat??g.lastEventResult, shot=Combat.lastExchange(key);
      assert.ok(shot);
      const display=battleScene(g,String,g.pendingCombat?null:key);
      assert.equal(shot.ship,ship);
      assert.equal(shot.received,start-ship.integrity);
      assert.equal(display.includes('salvo-shot inbound'),shot.received>0);
      assert.equal(display.includes('salvo-shot outbound'),c.enemyHull<enemyStart);
      if(!shot.received && shot.incoming)miss++;
      if(shot.received)hit++;
      if(c.enemyHull<enemyStart)enemy++;
      if(!g.pendingCombat)end++;
    }
  }
  assert.ok(miss && hit && enemy && end===12);
});

test('PIX4 actual intercepting hull is pictured, while the protected ship takes no loss',()=>{
  const {game:g,carrierId,freighterId}=newFormationBattleGame();
  g.plotBattle('open');
  const c=g.pendingCombat, guard=g.getFleetShip(carrierId).ship, protectedShip=g.getFleetShip(freighterId).ship;
  const before=protectedShip.integrity, guardStart=guard.integrity;
  g.rng.int=(lo)=>lo;
  g.combatRound('guns');
  assert.equal(Combat.lastExchange(c).ship,guard);
  assert.ok(guard.integrity<guardStart);
  assert.equal(protectedShip.integrity,before);
  assert.ok(battleScene(g,String).includes(guard.name));
  assert.equal(g.tacticalPlayback.friendlyLoss,guardStart-guard.integrity);
});

test('PI10 a staffed watch can defeat a faction squadron, costing the aggressor a hull',()=>{
  const g=contestedSite(),p=g.outposts.project;
  p.station.nextWarning=g.day+30;
  const guard=g.getOutpostView().active.ships.find(x=>!x.guardBlocker);
  assert.ok(guard);
  assert.ok(g.outpostAction('guard',guard.id).ok);
  for(let i=0;i<14 && !g.getOutpostView().active.station.strength;i++)workDays(g,1);
  const strength=g.getOutpostView().active.station.strength;
  p.station.nextWarning=g.day+1;
  workDays(g,1);
  assert.ok(strength>=p.station.threat.strength,'watch '+strength+' vs '+p.station.threat.strength);
  workDays(g,p.station.threat.due-g.day);
  assert.equal(p.station.repelled,1);
  assert.equal(g.powers.accounts.consortium.ships,2);
});

test('PI11 three hull sales attract outside industrial bids, subject to standing and funds',()=>{
  const g=yardForSale(),port=g.outposts.project.port;
  const a=g.powers.accounts.union;
  Object.assign(a,{ships:2,cash:1100000});
  g.factions.standing.union=55;
  const quote=()=>g.designOfficeView(port,{line:0}).bids.find(b=>b.power==='union');
  assert.ok(!quote());
  g.designOffice.yards[port].sold=3;
  assert.ok(quote());
  g.factions.standing.union=54;
  assert.ok(!quote());
  g.factions.standing.union=55;
  const open=quote();
  industrialAlly(g,'union');
  assert.ok(quote().total>open.total);
  a.cash=50000;
  assert.ok(!quote());
});

test('PI12 a local shortage raises a posted tender and a restock cannot reprice it on reload',()=>{
  const g=newTestGame();
  g.day=28;
  for(const m of Object.values(g.market.stations))m.parts.stock=0;
  play(g,1);
  const q=g.getIndustrialView().auction;
  assert.ok(q.price>3300 && q.price<=3600);
  g.market.stations[q.home].parts.stock=400;
  assert.equal(roundTrip(g).getIndustrialView().auction.price,q.price);
});

const suites=process.argv.find(x=>x.startsWith('--suites='))?.slice(9).split(',');
const selectedTests=suites?tests.filter(t=>suites.includes(t.name.match(/^[A-Z]+/)?.[0])):tests;
if (!selectedTests.length) throw Error('No matching test suites.');
let failed = 0;
for (const { name, fn } of selectedTests) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  ✗ ${name}\n      ${(error.stack ?? error.message).split('\n').slice(0, 4).join('\n      ')}`);
  }
}
console.log(`\n${selectedTests.length - failed}/${selectedTests.length} passed`);
process.exit(failed ? 1 : 0);
