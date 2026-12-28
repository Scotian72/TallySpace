import { collectOrders } from '../src/engine/Hangar.js';
import GameSession from '../src/engine/GameSession.js';
import Ship from '../src/engine/Ship.js';
import { addUnberthedShip } from '../src/engine/Fleet.js';
import { SMALL_CRAFT } from '../src/data/smallCraft.js';
import { ASHFALL } from '../src/data/ashfall.js';
import { UNCHARTED_BY_REGION } from '../src/data/uncharted.js';
import { MINING_RULES, ORE_FIELDS } from '../src/data/mining.js';
import RNG from '../src/engine/RNG.js';
import { generateCompanionCandidates } from '../src/data/companionTemplates.js';
import { captainArchetypes } from '../src/data/captainArchetypes.js';
import { TASK_FLEET_RULES } from '../src/data/fleetCommand.js';
import { maybeStealShip } from '../src/engine/ShipRecovery.js';
import { DERELICT_RULES, DERELICT_SYSTEMS } from '../src/data/derelict.js';
import { DEMAND_ROUTES, DEMAND_RULES } from '../src/data/demand.js';
import { demandDay } from '../src/engine/Demand.js';
import { contractWorld, forceCondition } from '../src/engine/Reach.js';
import { SHIP_CLASSES } from '../src/data/shipyard.js';
import { SPECIALIST_CAREERS } from '../src/data/specialistWork.js';
import { startCombat } from '../src/engine/Combat.js';
import { notePort } from '../src/engine/Contacts.js';

// Builds a game exactly the way the New Game screen does.
export function newTestGame({ seed = 1234, shipId = 'old-corvette', archetypeId = captainArchetypes[1].id, difficulty = 'normal', commandStyle = 'Measured', pacing = 'compact', startPort } = {}) {
  const rng = new RNG(seed);
  const candidates = generateCompanionCandidates(rng, 5);
  return GameSession.newGame({
    rng,
    pacing,
    companionCandidates: candidates,
    setup: {
      captainName: 'Test Captain',
      captainArchetypeId: archetypeId,
      commandStyle,
      difficulty,
      startPort,
      selectedCompanionIds: candidates.slice(0, 2).map((c) => c.id),
      selectedStarterShipId: shipId
    }
  });
}

export function newSpecialistGame({ specialty, seed = 1700, difficulty = 'normal', startPort, shipId, archetypeId } = {}) {
  const career = SPECIALIST_CAREERS[specialty];
  if (!career) throw new Error('Choose hunter, salvager or surveyor.');
  const rng = new RNG(seed);
  const candidates = generateCompanionCandidates(rng, 5);
  const skill = { hunter: 'tactical', salvager: 'engineering', surveyor: 'navigation' }[specialty];
  const companions = [...candidates].sort((a, b) => b.attributes[skill] - a.attributes[skill]).slice(0, 2);
  return GameSession.newGame({
    rng, pacing: 'long', companionCandidates: candidates,
    setup: { specialty, captainName: 'Rowan Vale', captainArchetypeId: archetypeId ?? career.background, commandStyle: 'Measured',
      difficulty, startPort: startPort ?? career.port, selectedCompanionIds: companions.map(({ id }) => id),
      selectedStarterShipId: shipId ?? career.hull }
  });
}

// Builds a game with the derelict story start, as the New Game screen does.
export function newDerelictGame({ seed = 1234, archetypeId = captainArchetypes[1].id, difficulty = 'normal', commandStyle = 'Measured', friend = { name: 'Juniper Vale', pronouns: 'she', specialty: 'engineer' }, skiffName = '', pacing = 'compact', tiered = false } = {}) {
  return GameSession.newGame({
    rng: new RNG(seed),
    pacing,
    setup: { scenario: 'derelict', captainName: 'Test Captain', captainArchetypeId: archetypeId, commandStyle, difficulty, friend, skiffName, tiered }
  });
}

// A solvent Classic operator with enough yard stock to exercise concurrent
// fleets. Only starting resources are seeded. Commands and voyages use the
// same entry points as a normal career.
export function newMiningEscortGame({ seed = 1234, difficulty = 'normal', shipId } = {}) {
  const game = newFleetCommandGame({ seed, difficulty, shipId, shipCount: 2 });
  const yard = game.ship.location;
  game.shipMarket[yard] = { day: game.day, listings: [
    { id: 'U-screen-test', name: 'Kiln Watch', classId: 'warden', condition: 86, quirks: [], ageYears: 3, price: 140000, registry: 'NC-5301' },
  ] };
  const bought = game.buyUsedForFleet('U-screen-test', false);
  if (!bought.ok) throw new Error(bought.message);
  const escort = game.fleet.at(-1);
  while (escort.crew.length < escort.ship.minCrew) {
    if (!game.company.availableCrew.length) game.generateRecruitmentPool();
    const pool = game.company.availableCrew;
    const index = pool.reduce((best, person, at) => person.attributes.tactical > pool[best].attributes.tactical ? at : best, 0);
    const hired = game.hireToFleet(escort.id, index);
    if (!hired.ok) throw new Error(hired.message);
  }
  game.setFleetOrder(escort.id, 'calls', 'captain');
  game.setFleetOrder(escort.id, 'hold', true);
  game.setFleetOrder(escort.id, 'repairBelow', 80);
  escort.ship.compartments.hull = 83;
  escort.ship.integrity = 83;
  const miner = game.fleet[0];
  miner.ship.modules = ['mining-rig'];
  for (const entry of game.fleet) {
    entry.ship.location = 'ember-wells';
    entry.ship.fuel = 8;
  }
  game.day = 8;
  game.ship.location = 'ember-wells';
  game.ship.fuel = game.getFuelCapacity();
  game.company.cash = 65000;
  game.loan.balance = 0;
  game.status = 'freeplay';
  game.reputation = 42;
  game.introductions.push('intro-marrow');
  game.generateRecruitmentPool();
  game.contractBoard.refreshContracts(game.day, game.ship.location, { reputation: game.reputation, world: contractWorld(game) });
  return game;
}

export function newAshfallGame(options) {
  return newTerritoryGame({ ...options, territory: ASHFALL.region });
}

export function newTerritoryGame({ territory, seed = 1234, difficulty = 'normal', shipId, charted = true, suppliers = 0, supplierHulls, capital } = {}) {
  const spec = UNCHARTED_BY_REGION[territory];
  if (!spec) throw new Error('Choose a valid uncharted territory.');
  const g = suppliers ? newFleetCommandGame({ seed, difficulty, shipId, shipCount: 1 + suppliers, hulls: supplierHulls }) : newTestGame({ seed, difficulty, shipId });
  g.day = 12;
  g.ship.location = spec.staging;
  g.ship.fuel = g.getFuelCapacity();
  g.company.cash = capital ?? (suppliers ? 260000 : 60000);
  g.status = 'freeplay';
  g.loan.balance = 0;
  g.gateLicence = { day: g.day };
  for (const entry of g.fleet) {
    entry.ship.location = spec.staging;
    g.setFleetOrder(entry.id, 'spendLimit', 20000);
  }
  g.introductions.push('intro-marrow');
  if (charted) g.surveyCharts.records[spec.crossing] = { filed: g.day,
    fixes: spec.bearing.sites.slice(0, 2).map((site) => ({ site, day: g.day, observer: g.ship.captain.name, ship: g.ship.name })) };
  g.generateRecruitmentPool();
  g.contractBoard.refreshContracts(g.day, g.ship.location, { reputation: g.reputation, world: contractWorld(g) });
  return g;
}

export function newSurveyExpeditionGame({ seed = 1234, difficulty = 'normal', shipId } = {}) {
  const game = newFleetCommandGame({ seed, difficulty, shipId, shipCount: 1 });
  const yard = game.ship.location;
  game.shipMarket[yard] = { day: game.day, listings: [
    { id: 'U-survey-fixture', name: 'Glass Tern', classId: 'pathfinder', condition: 88, quirks: [], ageYears: 4, price: 130000, registry: 'NC-6620' }
  ] };
  const check = (result) => { if (!result.ok) throw new Error(result.message); };
  check(game.buyUsedForFleet('U-survey-fixture', false));
  const entry = game.fleet[0];
  while (entry.crew.length < entry.ship.minCrew) {
    if (!game.company.availableCrew.length) game.generateRecruitmentPool();
    check(game.hireToFleet(entry.id, 0));
  }
  check(game.setFleetOrder(entry.id, 'calls', 'captain'));
  check(game.setFleetOrder(entry.id, 'hold', true));
  entry.ship.location = 'ember-wells';
  entry.ship.fuel = 12;
  game.day = 12;
  game.status = 'freeplay';
  game.company.cash = 50000;
  game.loan.balance = 0;
  game.introductions.push('intro-marrow');
  game.contractBoard.refreshContracts(game.day, game.ship.location, { reputation: game.reputation, world: contractWorld(game) });
  return game;
}

export function newMiningPatrolGame({ seed = 1234, difficulty = 'normal', shipId, miners = 2, patrol = true } = {}) {
  const game = newFleetCommandGame({ seed, difficulty, shipId, shipCount: miners + 1 });
  const claims = ['ember', 'cinders', 'hook'].slice(0, miners);
  const requireOrder = (result) => { if (!result.ok) throw new Error(result.message); };
  game.day = 8;
  game.loan.balance = 0;
  game.status = 'freeplay';
  game.company.cash = 180000;
  game.introductions.push('intro-marrow');
  for (let i = 0; i < claims.length; i += 1) {
    const id = claims[i];
    const port = ORE_FIELDS[id].port;
    const { ship } = game.fleet[i];
    ship.location = port;
    ship.modules = ['mining-rig'];
    game.ship.location = port;
    game.ship.fuel = game.getFuelCapacity();
    requireOrder(game.miningAction('survey', id));
    game.day += MINING_RULES.scanDays;
    requireOrder(game.miningAction('claim', id));
  }
  game.day = 12;
  game.ship.location = 'tern-kilns';
  game.ship.fuel = game.getFuelCapacity();
  game.generateRecruitmentPool();
  if (patrol) {
    const spec = SMALL_CRAFT.flint;
    const ship = new Ship({ name: 'Tern Watch', location: 'tern-kilns', fuel: 0, fuelCapacity: spec.fuelCapacity,
      dailyFuelConsumption: spec.dailyFuel, integrity: spec.compartments.hull });
    Object.assign(ship, { registry: 'NC-6401-R1', hullClass: spec.name, role: spec.role, templateId: spec.id, layout: spec.layout,
      minCrew: spec.seats, maxCrew: spec.seats, optimalCrew: spec.seats, compartments: { ...spec.compartments },
      shipValue: spec.shipValue, utilitySlots: spec.utilitySlots, cargoCapacity: spec.cargoCapacity, contractScale: spec.contractScale });
    const entry = addUnberthedShip(game, ship);
    const pilot = game.company.availableCrew[0];
    Object.assign(pilot.attributes, { navigation: 76, tactical: 76 });
    requireOrder(game.hireToFleet(entry.id, 0));
    requireOrder(game.setFleetOrder(entry.id, 'calls', 'captain'));
    requireOrder(game.fleetCommandAction('create', 'Tern Approach Patrol'));
    const group = game.fleetCommand.groups[0];
    requireOrder(game.fleetCommandAction('assign', entry.id, group.id));
    requireOrder(game.fleetCommandAction('group-dispatch', group.id, 'tern-kilns', 'patrol'));
  }
  game.contractBoard.refreshContracts(game.day, game.ship.location, { reputation: game.reputation, world: contractWorld(game) });
  return game;
}

export function newFleetCommandGame({ seed = 1235, difficulty = 'normal', shipId, shipCount = TASK_FLEET_RULES.charterHullLimit, hulls } = {}) {
  const game = newTestGame({ seed, difficulty, shipId });
  game.company.cash = shipCount * 300000 + 300000;
  game.reputation = 65;
  game.gateLicence = { day: game.day };
  if (!game.fleetCommandAction('charter').ok) throw new Error(game.lastMessage);
  const classes = hulls ?? [
    'mule', 'mule', 'mule', 'warden', 'warden',
    'pathfinder', 'pathfinder', 'pathfinder', 'warden', 'warden',
    'warden', 'warden', 'pathfinder', 'mule', 'mule',
    'mule', 'mule', 'warden', 'warden', 'pathfinder',
    'pathfinder', 'pathfinder', 'mule', 'warden'
  ];
  for (let index = 0; index < shipCount - 1; index += 1) {
    const name = `Charter ${String(index + 1).padStart(2, '0')}`;
    const id = `U-fixture-${index}`;
    const classId = classes[index];
    game.shipMarket[game.ship.location] = { day: game.day, listings: [
      { id, name, classId, condition: 88, quirks: [], ageYears: 3, price: 140000, registry: `NC-${3000 + index}` }
    ] };
    if (!game.buyUsedForFleet(id, false).ok) throw new Error(game.lastMessage);
    const entry = game.fleet.at(-1);
    while (entry.crew.length < entry.ship.minCrew) {
      if (!game.company.availableCrew.length) game.generateRecruitmentPool();
      const pool = game.company.availableCrew;
      const best = pool.reduce((at, crew, i) => crew.attributes.command > pool[at].attributes.command ? i : at, 0);
      if (!game.hireToFleet(entry.id, best).ok) throw new Error(game.lastMessage);
    }
    game.setFleetOrder(entry.id, 'calls', 'captain');
    game.setFleetOrder(entry.id, 'risk', 'bold');
    game.setFleetOrder(entry.id, 'hold', true);
  }
  delete game.shipMarket[game.ship.location];
  return game;
}

export function newCarrierGame({ seed = 6302, auxiliary = false, difficulty, hulls = ['warden', 'shoalTractor'] } = {}) {
  const game = newFleetCommandGame({ seed, difficulty, shipCount: hulls.length + 1, hulls });
  game.ship.location = 'arclight-yard';
  game.loan.balance = 0;
  const must = (result) => {
    if (!result.ok) throw new Error(result.message);
  };
  game.reputation = 80;
  game.factions.standing.union = 75;
  game.company.cash += 900000;
  must(game.orderShip(SHIP_CLASSES.mothlight.design, 'Lantern of Arclight'));
  game.day = game.shipOrder.readyDay;
  must(auxiliary ? game.takeDeliveryToFleet(false) : game.takeDelivery(false));
  const entry = auxiliary ? game.fleet.at(-1) : null;
  const ship = entry?.ship ?? game.ship;
  const crew = entry?.crew ?? game.company.crew;
  const posts = [];
  while (crew.length < ship.minCrew + 7) {
    game.generateRecruitmentPool();
    const candidate = game.company.availableCrew[0];
    Object.assign(candidate.attributes, { engineering: 65, navigation: 65 });
    must(entry ? game.hireToFleet(entry.id, 0) : game.hireCrew(0));
    if (crew.at(-1) !== ship.captain) posts.push(crew.at(-1).name);
  }
  if (entry) must(game.setFleetOrder(entry.id, 'hold', true));
  return { game, ship, entry, posts };
}

export function newCarrierCommandGame({ seed = 6302, difficulty, hulls = ['warden', 'mule'] } = {}) {
  const { game, entry, posts } = newCarrierGame({ seed, difficulty, auxiliary: true, hulls });
  const [escort, freight] = game.fleet;
  const must = (result) => {
    if (!result.ok) throw new Error(result.message);
  };
  for (const unit of [escort, freight, entry]) {
    unit.ship.location = 'arclight-yard';
    unit.ship.fuel = game.fleetView(unit).getFuelCapacity();
  }
  must(game.fleetCommandAction('create', 'Lantern Convoy'));
  const group = game.fleetCommand.groups[0];
  for (const [unit, role] of [[entry, 'support'], [escort, 'escort'], [freight, 'cargo']]) {
    must(game.fleetCommandAction('assign', unit.id, group.id));
    must(game.fleetCommandAction('order', group.id, 'role', role, unit.id));
  }
  must(game.fleetDeckAction(entry.id, 'deck-post', 'chief', posts[0]));
  must(game.fleetDeckAction(entry.id, 'deck-post', 'technician', posts[1]));
  must(game.fleetDeckAction(entry.id, 'buy-craft', 'flint'));
  finishCraftOrders(game, entry.ship);
  must(game.fleetDeckAction(entry.id, 'craft-seat', 'RC-1', 'pilot', posts[2]));
  game.ship.location = 'new-canaan';
  return { game, group, carrier: entry, escort, freight };
}

// Starts at the last week of a high-value freight term. Running the saved
// week and redeploying the ship use ordinary tenders, orders and travel.
export function newRouteLossGame() {
  const game = newFleetCommandGame({ shipCount: 2 });
  game.campaignPace = 'long';
  game.day = 28;
  game.loan.balance = 0;
  const lane = game.demand.kilnfood;
  const source = game.demand.charore;
  const freighter = game.fleet[0];
  freighter.ship.location = 'cinder-pipeside';
  Object.assign(source.competition.firms.primary, { tier: 'regional', retainedProfit: 86000, full: 12, record: Array(9).fill(true) });
  source.accounts.primary = 98000;
  lane.competition.firms.primary.model = 'escort';
  lane.competition.firms.entrant.model = 'escort';
  lane.competition.firms.replacement.model = 'closed';
  lane.accounts.replacement = 0;
  Object.assign(lane.competition, { owner: 'company', fee: 9000, expiry: 34, record: Array(8).fill(true), onTime: 4, missed: 0, terms: 'standard' });
  Object.assign(game.demand.vesta.competition, { owner: 'company', fee: 5200, expiry: 56, record: [true, true], onTime: 2, missed: 0, terms: 'discount' });
  game.market.stations['vesta-ring'].parts.stock = 100;
  lane.accounts.cash = 80000;
  game.market.stations['cinder-anchorage'].food.stock = 1;
  const assigned = game.assignDemandRoute('kilnfood', freighter.id);
  if (!assigned.ok) throw new Error(assigned.message);
  return game;
}

export function newPirateWatchGame({ loyal = true, posture = 'avoid', hull = 'warden' } = {}) {
  const game = newFleetCommandGame({ shipCount: 3, hulls: [hull, hull] });
  game.day = 29;
  game.loan.balance = 0;
  const perform = (action, ...args) => {
    const result = game.fleetCommandAction(action, ...args);
    if (!result.ok) throw new Error(result.message);
  };
  perform('create', 'Spare Wake');
  const [group] = game.fleetCommand.groups;
  for (const entry of game.fleet) {
    entry.ship.location = 'cinder-pipeside';
    perform('assign', entry.id, group.id);
    perform('order', group.id, 'role', 'strike', entry.id);
  }
  perform('order', group.id, 'duty', 'raid');
  perform('order', group.id, 'battle-policy', posture);
  const captain = game.getFleetShip(group.commander).ship.captain;
  Object.assign(captain, { loyalty: loyal ? 93 : 14, morale: 78, greed: loyal ? 15 : 94 });
  captain.captainRecord.trust = loyal ? 92 : 14;
  game.market.stations['cinder-anchorage'].food.stock = 1;
  return game;
}

export const TIN_HORN_LANES = ['hornore', 'hornplate', 'hornwater', 'hornbreaker'];

export function newHornPatrolGame({ hull = 'vaneCutter' } = {}) {
  const game = newPirateWatchGame({ hull });
  game.day = 36;
  for (const entry of game.fleet) entry.ship.location = 'iron-choir-horn';
  for (const { to, good } of DEMAND_ROUTES.filter(({ id }) => TIN_HORN_LANES.includes(id))) {
    game.market.stations[to][good].stock = 3;
  }
  return game;
}

export function newFormationTrainingGame({ seed = 1235 } = {}) {
  const game = newFleetCommandGame({ seed, shipCount: 6 });
  const cargo = game.fleet[0];
  const escort = game.fleet[3];
  const require = (result) => { if (!result.ok) throw new Error(result.message); };
  require(game.fleetCommandAction('create', 'Canaan Line'));
  const [{ id }] = game.fleetCommand.groups;
  for (const [entry, role, skill] of [[cargo, 'cargo', 'command'], [escort, 'escort', 'tactical']]) {
    require(game.fleetCommandAction('assign', entry.id, id));
    require(game.fleetCommandAction('order', id, 'role', role, entry.id));
    const trainee = entry.crew.find((person) => person !== entry.ship.captain);
    trainee.attributes[skill] = 95;
    trainee.morale = 90;
    trainee.fatigue = 0;
    require(game.setFleetOrder(entry.id, 'trainee', trainee.name));
    require(game.setFleetOrder(entry.id, 'trainingOdds', 70));
  }
  cargo.ship.captain.attributes.command = 95;
  return { game, cargo, escort, id };
}

export function newCaptainAuthorityGame({ seed = 1729 } = {}) {
  const fixture = newFormationTrainingGame({ seed });
  const { game, cargo, id } = fixture;
  const captain = cargo.ship.captain;
  captain.career.watches = 16;
  captain.career.commandJobs = 5;
  captain.career.reliability = 73;
  captain.captainRecord.jobs = 4;
  captain.captainRecord.trust = 76;
  const pick = game.fleetCommandAction('order', id, 'commander', cargo.id);
  if (!pick.ok) throw new Error(pick.message);
  const order = game.setFleetOrder(cargo.id, 'authority', 'approval');
  if (!order.ok) throw new Error(order.message);
  return fixture;
}

export function newPersonnelGame() {
  const game = newFleetCommandGame({ shipCount: 3 });
  const [from, to] = game.fleet;
  const index = from.crew.findIndex((person) => person !== from.ship.captain);
  const hand = from.crew[index];
  hand.attributes.command = 83;
  hand.career.watches = 18;
  hand.career.commandJobs = 7;
  hand.career.reliability = 75;
  const renamed = game.renameCrew(from.id, index, 'Béryl Awan');
  const lease = game.leaseCompanyOffice('new-canaan');
  if (!renamed.ok || !lease.ok) throw new Error(renamed.ok ? lease.message : renamed.message);
  return { game, from, to, hand, index };
}

export function newInstructorGame() {
  const fixture = newPersonnelGame();
  const { game, from, hand, index } = fixture;
  const novice = from.crew.find((person) => person !== from.ship.captain && person !== hand);
  const sendTeacher = game.transferCrew(from.id, 'office', index);
  const sendStudent = game.transferCrew(from.id, 'office', from.crew.indexOf(novice));
  if (!sendTeacher.ok || !sendStudent.ok) throw new Error(sendTeacher.ok ? sendStudent.message : sendTeacher.message);
  return { ...fixture, novice };
}

export function newLongRoadGame() {
  const game = newFleetCommandGame({ shipCount: 2 });
  game.ship.location = 'quorum-radio';
  game.generateRecruitmentPool();
  return game;
}

export function newFormationBattleGame({ seed = 1235, difficulty, shipId, staged = false } = {}) {
  const game = newFleetCommandGame({ seed, difficulty, shipId, shipCount: 6 });
  const require = (result) => { if (!result.ok) throw new Error(result.message); };
  const [freighter, , , escort] = game.fleet;
  const design = SHIP_CLASSES.ternwing.design;
  require(game.orderShip(design, 'Ternwatch'));
  game.day = game.shipOrder.readyDay;
  require(game.takeDeliveryToFleet(false));
  const carrier = game.fleet.at(-1);
  const station = game.ship.location;
  game.ship.fuel = game.getFuelCapacity();
  while (carrier.crew.length < carrier.ship.minCrew + 1) {
    if (!game.company.availableCrew.length) game.generateRecruitmentPool();
    require(game.hireToFleet(carrier.id, 0));
  }
  const pilot = carrier.crew.find((person) => person !== carrier.ship.captain);
  pilot.attributes.navigation = 73;
  pilot.attributes.tactical = 68;
  if (!staged) {
    require(game.fleetDeckAction(carrier.id, 'buy-craft', 'flint'));
    finishCraftOrders(game, carrier.ship);
    require(game.fleetDeckAction(carrier.id, 'craft-seat', carrier.ship.hangar.craft[0].id, 'pilot', pilot.name));
  }
  require(game.fleetCommandAction('create', 'Tern Convoy'));
  const { id } = game.fleetCommand.groups[0];
  for (const [ship, role] of [['flagship', 'support'], [freighter.id, 'cargo'], [escort.id, 'escort'], [carrier.id, 'escort']]) {
    require(game.fleetCommandAction('assign', ship, id));
    require(game.fleetCommandAction('order', id, 'role', role, ship));
  }
  if (!staged) {
    const first = game.getFleetCommandView().groups[0].offers.find(({ blocker }) => !blocker);
    if (!first) throw new Error('The formation has no convoy offer at ' + station);
    require(game.fleetCommandAction('group-job', id, first.to));
    startCombat(game, 'raiders', { threat: 53 });
  }
  return { game, id, freighterId: freighter.id, escortId: escort.id, carrierId: carrier.id };
}

export function newRemoteCombatGame({ seed = 1235, policy = 'engage', weak = true, threat = 88, dockedAtRelief = false } = {}) {
  const { game, id, freighterId, escortId, carrierId } = newFormationBattleGame({ seed, staged: true });
  const require = (result) => { if (!result.ok) throw new Error(result.message); };
  require(game.fleetCommandAction('assign', 'flagship', null));
  require(game.fleetCommandAction('order', id, 'commander', freighterId));
  require(game.fleetCommandAction('order', id, 'battle-policy', policy));
  require(game.fleetCommandAction('group-job', id, 'arclight-yard'));
  const group = game.fleetCommand.groups[0];
  group.run.contact = { opens: game.day + 1, threat, enemy: 'raiders', rng: new RNG(9).getState(),
    fight: null, date: null, callDay: null, reply: null, helped: null };
  for (const entry of game.fleet) entry.orders.calls = 'captain';
  if (weak) {
    for (const shipId of [freighterId, escortId, carrierId]) {
      const ship = game.getFleetShip(shipId).ship;
      ship.compartments.weaponsBay = 10;
      ship.integrity = ship.compartments.hull = 90;
    }
  }
  if (dockedAtRelief) game.ship.location = 'arclight-yard';
  return { game, id, freighterId, escortId, carrierId };
}

export function newCombatReliefGame({ seed = 1235, type = 'ship' } = {}) {
  const fixture = newRemoteCombatGame({ seed, policy: type === 'late' ? 'avoid' : 'engage' });
  const { game } = fixture;
  const ships = game.fleet.slice(1, 3);
  let helper = ships[0].id;
  if (type === 'fleet') {
    const require = (result) => { if (!result.ok) throw new Error(result.message); };
    require(game.fleetCommandAction('create', 'Escort Wing'));
    helper = game.fleetCommand.groups.at(-1).id;
    for (const entry of ships) require(game.fleetCommandAction('assign', entry.id, helper));
  }
  if (type === 'late') ships[0].ship.location = 'blackline-expanse';
  return { ...fixture, helper, shipIds: ships.map(({ id }) => id) };
}

export function newPublicDistressGame({ seed = 1235, policy = 'ask' } = {}) {
  const fixture = newCombatReliefGame({ seed, type: 'fleet' });
  const { game, helper } = fixture;
  delete game.fleetCommand.groups[0].run.contact;
  const order = game.fleetCommandAction('group-dispatch', helper, 'new-canaan', 'patrol');
  if (!order.ok) throw new Error(order.message);
  const response = game.fleetCommandAction('order', helper, 'patrol-response', policy);
  if (!response.ok) throw new Error(response.message);
  game.publicDistress.nextBySector.reach = game.day + 1;
  return fixture;
}

export function newPatrolContractGame(options = {}) {
  const fixture = newPublicDistressGame(options);
  const { game, helper, shipIds } = fixture;
  for (const id of shipIds) {
    const result = game.fleetCommandAction('order', helper, 'role', 'escort', id);
    if (!result.ok) throw new Error(result.message);
  }
  return fixture;
}

export function orderTestFleets(game) {
  const formations = [
    ['convoy', 'cargo', 'cargo', 'cargo', 'escort', 'escort'],
    ['survey', 'survey', 'survey', 'survey', 'support', 'support'],
    ['patrol', 'escort', 'escort', 'support', 'support', 'support'],
    ['convoy', 'cargo', 'cargo', 'escort', 'escort', 'support'],
    ['survey', 'survey', 'survey', 'support', 'support']
  ];
  for (const [index, [duty, ...roles]] of formations.entries()) {
    if (!game.fleetCommandAction('create', `Charter Division ${index + 1}`).ok) throw new Error(game.lastMessage);
    const { id } = game.fleetCommand.groups.at(-1);
    for (const [slot, role] of roles.entries()) {
      const entry = game.fleet[index * 5 + slot];
      if (!game.fleetCommandAction('assign', entry.id, id).ok || !game.fleetCommandAction('order', id, 'role', role, entry.id).ok) throw new Error(game.lastMessage);
    }
    if (!game.fleetCommandAction('order', id, 'duty', duty).ok
      || !game.fleetCommandAction('group-dispatch', id, game.ship.location, 'sector').ok) throw new Error(game.lastMessage);
  }
}

export function newRecoveryGame({ seed = 1235, shipId, difficulty } = {}) {
  const game = newFleetCommandGame({ shipCount: 2, seed, shipId, difficulty });
  game.day = 75;
  game.stats.firstContractDay = 2;
  const [entry] = game.fleet;
  entry.ship.location = 'hollow-drift';
  entry.ship.captain.resigning = true;
  entry.ship.captain.captainRecord.trust = 10;
  entry.crew.forEach((crew) => Object.assign(crew, { morale: 20, loyalty: 20 }));
  const roll = game.rng.int;
  const pick = game.rng.pick;
  try {
    game.rng.int = () => 1;
    game.rng.pick = (ports) => ports.includes('arclight-yard') ? 'arclight-yard' : ports[0];
    if (!maybeStealShip(game, entry)) throw new Error('Could not seed a real recovery case.');
  } finally {
    game.rng.int = roll;
    game.rng.pick = pick;
  }
  return { game, entry };
}

export function newHangarGame({ seed = 1235, difficulty, specialty } = {}) {
  const game = newDerelictGame({ seed, difficulty, skiffName: 'Survey Launch', friend: { name: 'Juniper Vale', pronouns: 'she', specialty } });
  game.company.cash = 250000;
  for (const [id, system] of Object.entries(DERELICT_SYSTEMS)) {
    if (system.required) game.derelict.systems[id] = { parts: true, work: system.work };
  }
  while (game.derelict.crew.length + game.company.crew.length < DERELICT_RULES.crewToFly) {
    if (!game.company.availableCrew.length) game.generateRecruitmentPool();
    if (!game.hireToParty(0).ok) throw new Error(game.lastMessage);
  }
  game.ship.applyDamage(4);
  if (!game.rescueDerelict().ok || !game.continueFreePlay().ok) throw new Error(game.lastMessage);
  return game;
}

// A rescued carrier at the yard with enough trained hands to test both racks.
export function newFlightDeckGame({ prepared = false, seed = 1235, difficulty, specialty } = {}) {
  const game = newHangarGame({ seed, difficulty, specialty });
  game.ship.location = 'arclight-yard';
  game.ship.fuel = game.getFuelCapacity();
  game.ship.compartments.engineeringBay = 85;
  game.contractBoard.refreshContracts(game.day, game.ship.location, { reputation: game.reputation });
  game.generateRecruitmentPool();
  if (!game.hireCrew(0).ok || !game.hireCrew(0).ok) throw new Error(game.lastMessage);
  const crew = game.company.crew.filter((member) => !member.isFounder && !member.isPartner && member !== game.ship.captain);
  crew[0].attributes.navigation = 76;
  crew[0].attributes.tactical = 75;
  crew[1].attributes.navigation = 74;
  crew[2].attributes.engineering = 78;
  for (const member of game.company.crew) {
    member.fatigue = 0;
    member.injuredDays = 0;
  }
  if (prepared) {
    for (const args of [
      ['refit-deck'], ['buy-craft', 'flint'], ['buy-craft', 'gull'],
      ['craft-seat', 'RC-1', 'pilot', crew[0].name],
      ['craft-seat', 'RC-2', 'pilot', crew[1].name],
      ['craft-seat', 'RC-2', 'specialist', crew[2].name]
    ]) {
      if (!game.fleetCommandAction(...args).ok) throw new Error(game.lastMessage);
      if (args[0] === 'buy-craft') finishCraftOrders(game);
    }
  }
  return game;
}

// A licensed operator on the frontier, with an empty hold and fuel for the crossings.
export function newContactGame({ seed = 1234, difficulty, place = 'lantern-vault', shipId } = {}) {
  const game = newTestGame({ seed, difficulty, shipId });
  game.ship.location = place;
  game.ship.fuel = game.getFuelCapacity();
  game.company.cash = 270000;
  game.gateLicence = { day: game.day };
  return game;
}

export function newDemandGame({ routeId = 'vesta', danger = false, ownEscort = false, underfunded = false, seed = 1234, difficulty, shipId } = {}) {
  const route = DEMAND_ROUTES.find(({ id }) => id === routeId);
  const game = ownEscort ? newFleetCommandGame({ shipCount: 2, seed, difficulty, shipId }) : newTestGame({ seed, difficulty, shipId });
  game.day = route.starts;
  game.reputation = 58;
  game.company.cash = 250000;
  game.ship.location = route.from;
  game.ship.fuel = game.getFuelCapacity();
  if (route.chart) notePort(game, 'mooring-nine');
  game.market.stations[route.to][route.good].stock = DEMAND_RULES.reorder + route.draw - 1;
  if (underfunded) {
    game.demand[route.id].accounts.cash = 850;
    game.market.stations[route.to][route.good].stock = 0;
  }
  if (danger) forceCondition(game, 'pirate-surge', route.to);
  for (let i = 0; i < DEMAND_RULES.lowDays; i += 1) {
    demandDay(game);
    if (i + 1 < DEMAND_RULES.lowDays) game.day += 1;
  }
  return game;
}

// Prepared scenarios skip the yard wait. Order tests advance the real calendar.
export function finishCraftOrders(game, ship = game.ship) {
  game.day = Math.max(game.day, ...ship.hangar.orders.map(o => o.due));
  collectOrders(game, ship);
}
