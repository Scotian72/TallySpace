import {validVoyage} from '../engine/DepotJobs.js';
import { watchChoices } from '../engine/WatchPolicy.js';
import { ORDERS, validOrder } from '../data/commandOrders.js';
import { systemById as SYSTEMS_BY_ID } from '../data/systems.js';
import { POSTS } from '../data/officers.js';
import { CHARACTER_BY_ID, PERKS } from '../data/characters.js';
import { DERELICT_SYSTEMS, DERELICT_RULES } from '../data/derelict.js';
import { ENCOUNTERS, APPROACHES, PLACES } from '../data/sectors.js';
import { GOODS, GOOD_IDS, TRADE_RULES } from '../data/trade.js';
import { FACTIONS, FACTION_IDS, CRISES, CRISIS_IDS } from '../data/factions.js';
import { SERVICE_ROUTE, BID_TERMS } from '../data/serviceRoutes.js';
import { serviceAccounts } from '../engine/ServiceRoutes.js';
import {problems as cabinetProblems} from '../engine/ClusterCouncil.js';
import { chainProblems } from '../engine/SupplyChain.js';
import { assistanceProblems } from '../engine/CombatRelief.js';
import { publicDistressProblems } from '../engine/PublicDistress.js';
import { fleetCommandProblems } from '../engine/FleetCommand.js';
import { CAPTAIN_SPENDING_LIMITS, MAX_DAILY_PAY_RATE, PAY_GRADES, operatorHullLimit } from '../data/fleetCommand.js';
import { loadRelief } from '../engine/FleetRelief.js';
import { recoveryProblems } from '../engine/ShipRecovery.js';
import { debtProblems } from '../engine/DebtRecovery.js';
import { pursuitProblems } from '../engine/RecoveryPursuit.js';
import { fittingProblems } from '../engine/FittingMarket.js';
import { businessProblems } from '../engine/CompanyEconomy.js';
import { industryProblems } from '../engine/Industry.js';
import { readProcessing } from '../engine/Processing.js';
import { MESS_PACKS } from '../data/processing.js';
import { miningProblems } from '../engine/Mining.js';
import { expeditionProblems } from '../engine/SurveyExpeditions.js';
import { problems as deepProblems } from '../engine/DeepSurveys.js';
import { problems as bodyProblems } from '../engine/BodySurveys.js';
import { unchartedProblems } from '../engine/Uncharted.js';
import { outpostProblems } from '../engine/FrontierOutpost.js';
import { freightProblems } from '../engine/FrontierFreight.js';
import { wageProblems } from '../engine/WageArrears.js';
import { watchProblems } from '../engine/ShipCompanies.js';
import { hangarProblems } from '../engine/Hangar.js';
import { roboticsProblems } from '../engine/Robotics.js';
import { contactProblems } from '../engine/Contacts.js';
import { maxStores } from '../engine/FlightEquipment.js';
import { BOARDING_ARMOUR, SURGE_CELL } from '../data/boardingGear.js';
import { demandProblems } from '../engine/Demand.js';
import { problems as fieldProblems } from '../engine/FieldOps.js';
import { problems as securityProblems } from '../engine/SignalRaids.js';
import { problems as dispatchProblems } from '../engine/Dispatches.js';
import { problems as forgeProblems } from '../engine/Forge.js';
import { requestProblems } from '../engine/CrewRequests.js';
import { employmentProblems } from '../engine/Employment.js';
import { hiringProblems } from '../engine/CrewHiringBoard.js';
import { problems as boardProblems } from '../engine/Partnership.js';
import { legacyProblems } from '../engine/Legacies.js';
import { departureProblems } from '../engine/CrewDepartures.js';
import { circuitProblems } from '../engine/FreightCircuits.js';
import { protectionProblems } from '../engine/PirateProtection.js';
import { officeProblems } from '../engine/CompanyHq.js';
import { powerProblems } from '../engine/PowerIndustry.js';
import { officeProblems as yardProblems } from '../engine/DesignOffice.js';
import { developmentProblems } from '../engine/CompanyDevelopment.js';
import { patrolContractProblems } from '../engine/PatrolContracts.js';
import { operationsProblems, workAccountProblems } from '../engine/OperatingAccounts.js';
import { utilizationProblems } from '../engine/FleetUtilization.js';
import { specialistProblems } from '../engine/SpecialistWork.js';
const VALID_MISSION_PHASES = new Set(['IDLE', 'SELECTED', 'ACCEPTED', 'EN_ROUTE', 'WORKING', 'COMPLETED', 'FAILED']);
const isFiniteNumber = (v) => Number.isFinite(v);
const systemsByIdOf = (id) => SYSTEMS_BY_ID[id];

export function runInvariantChecks(ctx) {
  const { day, prevDay, company, ship, systemsById, contracts, uniqueUiIds = [], activeMissionDays = 0, exportState = null, session = null } = ctx;
  const failures = [];
  if (typeof prevDay === 'number' && day !== prevDay + 1) failures.push(`Day increment invalid: expected ${prevDay + 1}, got ${day}`);
  if (!isFiniteNumber(company?.cash)) failures.push('Cash must be a finite number');
  if (!isFiniteNumber(ship?.fuel) || ship.fuel < 0) failures.push('Fuel must be a non-negative number');
  if (!isFiniteNumber(ship?.integrity)) failures.push('Integrity must be a finite number');
  ['engines', 'lifeSupport', 'sensors', 'hull'].forEach((k) => { if (!isFiniteNumber(ship?.compartments?.[k])) failures.push(`Compartment ${k} must be numeric`); });
  if ((company?.crew?.length ?? 0) > (ship?.maxCrew ?? Number.MAX_SAFE_INTEGER)) failures.push('Crew exceeds max crew');
  const phase = ship?.activeContract ? (ship?.travelPlan ? 'EN_ROUTE' : 'ACCEPTED') : 'IDLE';
  if (!VALID_MISSION_PHASES.has(phase)) failures.push(`Invalid mission phase: ${phase}`);
  if (ship?.activeContract && !ship?.travelPlan) failures.push('Active contract has no voyage (contract can never resolve)');
  if (ship?.compartments?.hull !== ship?.integrity) failures.push(`Hull compartment (${ship?.compartments?.hull}) out of sync with integrity (${ship?.integrity})`);
  if (ship?.activeContract && activeMissionDays > 45) failures.push('Active mission appears stuck too long');
  // The history log is capped, so count against the session's mission stats.
  if (session) {
    const b = session.comeback;
    if (!Number.isSafeInteger(b.savings) || b.savings < 0 || b.successes > b.jobs) failures.push('Invalid captain account');
    if (b.ashore && (ship.integrity || ship.travelPlan || ship.activeContract || b.lease)) failures.push('Ashore with a usable flagship');
    const portJob = b.job?.registry && session.dockedForWork() && b.job.registry === ship.registry &&
      (!b.job.held || session.flagshipHeld()) && !ship.activeContract;
    if (b.job && ((!b.ashore && !portJob) || b.job.start+b.job.days<=session.day)) failures.push('Invalid relief posting');
    if (b.lease && ship.templateId !== 'skiff') failures.push('Invalid rental hull');
    const st = session.stats;
    for (const key of ['captainRepairs', 'captainRepairCost']) {
      if (!Number.isSafeInteger(st[key]) || st[key] < 0) failures.push('Invalid captain repair counter ' + key);
    }
    if (!Number.isSafeInteger(st.missionsAbandoned) || st.missionsAbandoned < 0 || st.missionsAbandoned > st.missionsFailed) failures.push('Abandoned contracts exceed failed contracts');
    if (!Number.isSafeInteger(st.opportunitiesPassed) || st.opportunitiesPassed < 0) failures.push('Missed opportunity count is invalid');
    if (session.opportunity && session.hasBlockingEvent) failures.push('An optional opportunity blocks the ship');
    const onThisShip = st.missionsSucceeded + st.missionsPartial + st.missionsFailed - (st.missionsOnEarlierShips ?? 0);
    if ((ship?.totalMissionsCompleted ?? 0) !== onThisShip) failures.push('totalMissionsCompleted mismatch with mission stats');
  } else if ((ship?.historyLog?.length ?? 0) > 100) failures.push('Ship history log is not capped');
  if (ship?.travelPlan && (!ship.travelPlan.to || !ship.travelPlan.from)) failures.push('travelState missing required route fields');
  if (!systemsById?.[ship?.location]) failures.push(`Invalid ship location: ${ship?.location}`);
  (contracts ?? []).forEach((contract) => { if (!systemsById?.[contract.origin] || !systemsById?.[contract.destination]) failures.push(`Contract ${contract.id} has invalid origin/destination`); });
  if (uniqueUiIds.length) failures.push(`Duplicate UI IDs detected: ${uniqueUiIds.join(', ')}`);
  if (session) {
    if (!isFiniteNumber(session.loan?.balance) || session.loan.balance < 0) failures.push('Loan balance must be a non-negative number');
    if (session.reputation < 0 || session.reputation > 100) failures.push(`Reputation out of range: ${session.reputation}`);
    if (!isFiniteNumber(session.heat) || session.heat < 0 || session.heat > 100) failures.push(`Legal heat out of range: ${session.heat}`);
    (company?.crew ?? []).forEach((c) => {
      if (c.morale < 0 || c.morale > 100 || c.fatigue < 0 || c.fatigue > 100) failures.push(`${c.name} has morale/fatigue out of range`);
      if (c.injuredDays < 0) failures.push(`${c.name} has negative injury days`);
    });
    if (company?.crew?.filter((c) => c.isFounder).length !== 1) failures.push('Exactly one founder must be aboard');
    if (!ship?.captain || !company.crew.includes(ship.captain)) failures.push('Captain must be a current crew member');
    if (Object.values(ship?.compartments ?? {}).some((v) => v < 0 || v > 100)) failures.push('Compartment out of 0-100 range');
    if ((ship?.modules?.length ?? 0) > (ship?.utilitySlots ?? 0)) failures.push('More modules than utility slots');
    if (ship?.fuel > session.getFuelCapacity()) failures.push('Fuel above capacity');
    if (!isFiniteNumber(session.company.cash)) failures.push('Cash is NaN or infinite');
    if (session.ship.travelPlan && session.ship.travelPlan.daysRemaining < 1) failures.push('Voyage has no days remaining but has not docked');
    for (const entry of session.fleet) {
      const m=entry.mill;
      if(m?.batch && (m.away || m.batch.port!==m.home || !readProcessing({order:m.batch},session.day).order))
        failures.push('Invalid captain batch on '+entry.id);
      const t=m?.move;
      if(t && (t.start>session.day || t.arrived>session.day || t.from===m.home ||
        t.costs>entry.totals.costs || t.income>entry.totals.income ||
        (!t.arrived && (m.batch || m.away)) || (t.arrived && t.arrived<t.start)))
        failures.push('Invalid processing transfer on '+entry.id);
      if(m?.intent && (!m.batch || !session.processing?.coordinated || m.intent.day>session.day
        || !Number.isSafeInteger(m.intent.net) || !Number.isSafeInteger(m.intent.payout) || m.intent.payout<=0))
        failures.push('Invalid HQ processing plan on '+entry.id);
      if(m && (m.income>entry.totals.income || m.costs>entry.totals.costs || session.getMiningAssignment(entry.id)))
        failures.push('Conflicting processing account or duty on '+entry.id);
      if((entry.totals.millIncome??0)>entry.totals.income || (entry.totals.millCosts??0)>entry.totals.costs)
        failures.push('Processing totals exceed ship accounts on '+entry.id);
    }
    if (session.processing?.order && !readProcessing(session.processing,session.day).order)
      failures.push('Invalid batch in processing');
    if (session.processing?.history?.length>8) failures.push('Batch ledger over capacity');
    checkCourse(session, failures);
    checkMarket(session, failures);
    checkFactions(session, failures);
    checkService(session, failures);
    const trade=session.accords;
    if(trade){
      if(Object.entries(trade.lines).some(([id,b])=>b.award&&(trade.deal?.id===id||trade.order?.id===id||b.award<=session.day||b.next>b.award)))
        failures.push('Conflicting rival award');
      if(trade.supplements<0||trade.supplements>trade.receipts)failures.push('Invalid supply supplements');
      if(trade.order&&(trade.order.due<session.day||trade.order.pay<=0||trade.rival?.id===trade.order.id))
        failures.push('Invalid company shipment');
      if(trade.deal&&(trade.deal.strikes>=2||trade.deal.until<=session.day||trade.order&&trade.order.id!==trade.deal.id))
        failures.push('Invalid supply agreement');
      const w=trade.watch,cover=w?.cover,ship=w&&session.getFleetShip(cover&&!cover.firm?cover.entry:w.entry)?.ship;
      if(w&&(![0,3,7,14].includes(w.moveAfter)||!Number.isSafeInteger(w.moveCap)||w.moveCap<0||w.moveCap>100000||
        w.recovery&&(!Number.isSafeInteger(w.recovery.moveSpent)||w.recovery.moveSpent<0||w.recovery.moveSpent>100000)))
        failures.push('Invalid captain relocation allowance');
      if(w&&(w.depotUnits>w.depotLoads*24||w.depotIncome>(w.recovery?.income??0)+w.extraIncome))failures.push('Inconsistent depot delivery book');
      if(ship?.activeContract?.depot&&!validVoyage(ship.activeContract,ship.travelPlan))failures.push('Invalid depot cargo');
      if(w&&(!Number.isSafeInteger(w.dayFloor)||w.dayFloor<0||w.dayFloor>100000||![0,7,14,28].includes(w.payback)||w.flexReturn&&!w.secure))
        failures.push('Invalid captain profit policy');
      if(w&&(w.hireUsed>100000||w.signing>w.other||w.pairDone+w.cancelled+(w.pair?1:0)!==w.bookings))
        failures.push('Invalid supply hiring or return accounts');
      if(w?.pair&&(cover||w.returning||w.pair.loaded&&(!ship?.travelPlan||ship.activeContract||ship.travelPlan.to!==w.pair.to)))
        failures.push('Invalid return reservation');
      if(w?.recovery&&(trade.deal||cover||w.returning||trade.order?.carrier||w.recovery.income<0||
        w.recovery.until<=w.recovery.start||w.recovery.until>session.day&&trade.lines[w.id]?.award!==w.recovery.until))
        failures.push('Invalid replacement assignment');
      if(trade.order?.carrier&&trade.order.carrier!==(cover?.entry??w?.entry))failures.push('Unassigned supply cargo');
      if(w&&(!ship||w.used<0||w.used>w.repair||w.cycles>w.delivered||w.paid>w.cycles||w.extraIncome<0||
        w.extraLeg&&(!ship.travelPlan||!ship.activeContract?.backload||w.returning)||
        trade.deal&&trade.deal.id!==w.id||w.returning&&(!ship.travelPlan||ship.activeContract||trade.order)))
        failures.push('Invalid delegated supply run');
      if(cover&&(cover.entry===w.entry||cover.spent<0||cover.income<0||
        cover.firm&&cover.departed&&trade.order?.carrier!==cover.entry||
        !cover.departed&&trade.deal?.open!==cover.open))failures.push('Invalid supply cover');
      if(trade.defence&&trade.defence.spent>5200)failures.push('Excess automatic guard spend');
      if(Object.values(trade.influence).some(x=>!Number.isInteger(x)||x<0||x>12))failures.push('Invalid faction influence');
    }
    const network=session.rackets,terms=network?.diplomacy;
    if(terms){
      const posts=new Set();
      let allies=0;
      for(const [k,pact] of Object.entries(terms.pacts)){
        if(pact.until<=session.day)failures.push('Expired network pact '+k);
        if(pact.kind==='alliance')allies++;
        if(pact.kind==='truce')continue;
        if(posts.has(pact.port)||network.ports[pact.port]!=='player'||network.ships[k]?.[pact.ship]?.port!==pact.port)
          failures.push('Invalid guard at '+pact.port);
        if(network.orders[k]?.ship===pact.ship||network.hunt?.k===k&&network.hunt.ship===pact.ship)
          failures.push('Double-booked network ship '+k);
        posts.add(pact.port);
      }
      if(allies>1)failures.push('Multiple criminal alliances');
      for(const [k,bid] of Object.entries(terms.offers)){
        const order=network.orders[k];
        if(order?.against!=='player'||order.due!==bid.due||order.target!==bid.target||bid.reward<=0)
          failures.push('Unbacked captain offer '+k);
      }
    }
    failures.push(...cabinetProblems(session), ...chainProblems(session), ...specialistProblems(session));
    failures.push(...fleetCommandProblems(session));
    failures.push(...assistanceProblems(session), ...publicDistressProblems(session));
    failures.push(...recoveryProblems(session), ...debtProblems(session), ...pursuitProblems(session), ...fittingProblems(session), ...miningProblems(session), ...industryProblems(session), ...businessProblems(session), ...expeditionProblems(session), ...unchartedProblems(session), ...bodyProblems(session), ...deepProblems(session), ...wageProblems(session));
    failures.push(...hangarProblems(session), ...watchProblems(session.ship));
    for (const entry of session.fleet) {
      failures.push(...watchProblems(entry.ship));
      if (entry.ship.hangar) failures.push(...hangarProblems(session.fleetView(entry)));
    }
    const fight = session.pendingCombat;
    if (fight?.formation) {
      const group = session.taskFleetFor('flagship');
      const ids = fight.formation.members.map(({ id }) => id);
      if (group?.id !== fight.formation.id || new Set(ids).size !== ids.length || ids.some((id) => !group.members.some((member) => member.id === id))) failures.push('Combat formation does not match the fleet roster');
    }
    failures.push(...roboticsProblems(session));
    failures.push(...contactProblems(session));
    failures.push(...demandProblems(session), ...hiringProblems(session), ...employmentProblems(session), ...requestProblems(session), ...forgeProblems(session), ...dispatchProblems(session), ...securityProblems(session), ...fieldProblems(session), ...legacyProblems(session), ...boardProblems(session), ...departureProblems(session), ...officeProblems(session), ...developmentProblems(session), ...yardProblems(session), ...powerProblems(session), ...patrolContractProblems(session));
    failures.push(...outpostProblems(session));
    failures.push(...freightProblems(session), ...circuitProblems(session), ...protectionProblems(session));
    failures.push(...operationsProblems(session), ...workAccountProblems(session), ...utilizationProblems(session));
    for (const hull of [ship, ...session.fleet.map((entry) => entry.ship)]) {
      const pack=hull.pantry;
      if (pack && (!Object.hasOwn(MESS_PACKS,pack.kind) || !Number.isSafeInteger(pack.units)
        || pack.units<1 || pack.units>10 || !Number.isSafeInteger(pack.until) || pack.until<1))
        failures.push(hull.name+' has invalid prepared meals');
      const capacity = maxStores(hull);
      for (const [key, max] of Object.entries(capacity)) {
        const amount = hull.ordnance?.[key] ?? 0;
        if (!Number.isSafeInteger(amount) || amount < 0 || amount > max) failures.push(hull.name + ': ' + key + ' stores out of range');
      }
      const kit = hull.boardingKit;
      if (kit && (!Object.hasOwn(BOARDING_ARMOUR, kit.armour) || !Number.isSafeInteger(kit.cells) || kit.cells < 0 || kit.cells > SURGE_CELL.capacity))
        failures.push(hull.name + ': invalid boarding equipment');
    }
    if ((ship?.historyLog?.length ?? 0) > 100) failures.push('Ship history log is not capped');
    if ((company?.eventLog?.length ?? 0) > 400) failures.push('Captain\'s log is not capped');
    (company?.crew ?? []).forEach((c) => { if (c.level > 10) failures.push(`${c.name} is above the level cap`); });
    const names = (company?.crew ?? []).map((c) => c.name);
    if (new Set(names).size !== names.length) failures.push('Two crew members share a name');
    checkFleet(session, failures);
    checkReach(session, failures);
    if (Object.entries(watchChoices).some(([key,allowed])=>!allowed.includes(session.watchOrders?.[key])))
      failures.push('Invalid flagship watch limits');
    checkPeople(session, failures);
    checkDerelict(session, failures);
  }
  if (exportState) ['version', 'day', 'company', 'ships', 'crew', 'eventLog'].forEach((field) => { if (!(field in exportState)) failures.push(`Missing required export field: ${field}`); });
  return failures;
}

function checkService(session, failures) {
  const book = session.serviceBook;
  if (!book || book.termsProven > book.bidsWon || Boolean(book.firstProvenDay) !== (book.termsProven > 0)) {
    failures.push('Invalid regular service record');
    return;
  }
  const active = book.active;
  for (const term of [active, book.lastTerm].filter(Boolean)) {
    const accounts = serviceAccounts(term);
    if (!accounts) {
      if (term === active) failures.push('Active service has no route accounts');
      continue;
    }
    const { fromDay, complete, freight, positioningIncome, serviceFees, repositioning, costs, margin } = accounts;
    const endDay = term.day ?? session.day;
    if (!Number.isInteger(fromDay) || fromDay < 1 || fromDay > endDay || [freight, positioningIncome, serviceFees, repositioning, costs].some((v) => !Number.isFinite(v) || v < 0)
      || !Number.isFinite(margin) || margin !== freight + positioningIncome - costs || repositioning > costs - serviceFees || (complete && serviceFees !== term.credits)) {
      failures.push('Scheduled service accounts failed to reconcile');
    }
    if (complete && !term.run && freight !== term.gross) failures.push('Scheduled service receipts do not match settled freight');
  }
  if (!active) return;
  const assigned = session.fleet.find((e) => e.id === active.entryId);
  if (!assigned || !Object.hasOwn(BID_TERMS, active.terms)) failures.push('Scheduled service has no valid ship or terms');
  const used = active.onTime + active.late + active.partial + active.missed + active.covered + (active.run ? 1 : 0);
  if (active.slot !== used || used > SERVICE_ROUTE.sailings || used < 0) failures.push('Scheduled service counted a sailing incorrectly');
  if (active.withdrawAfterRun && !active.run) failures.push('Route withdrawal did not close after the sailing');
  if (active.standby !== null && (active.standby !== active.slot || active.slot >= SERVICE_ROUTE.sailings)) failures.push('Standby is booked for an unavailable sailing');
  if (active.run && (assigned?.ship.activeContract?.id !== active.run.id || assigned?.ship.travelPlan?.contractId !== active.run.id)) {
    failures.push('Scheduled sailing is missing its matching fleet voyage');
  }
}

// The derelict start (v3.1).
function checkDerelict(session, failures) {
  const d = session.derelict;
  if (!d) return;
  if (!['adrift', 'rescued', 'lost', 'scrapped'].includes(d.status)) failures.push(`Derelict has an unknown status: ${d.status}`);
  Object.entries(DERELICT_SYSTEMS).forEach(([k, sys]) => {
    const v = d.systems?.[k];
    if (!v || !isFiniteNumber(v.work) || v.work < 0 || v.work > sys.work) failures.push(`Derelict ${k} work out of range`);
    if (v && v.work > 0 && !v.parts) failures.push(`Derelict ${k} worked on without parts`);
  });
  if (d.status === 'adrift') {
    if (session.day > d.deorbitDay) failures.push('Derelict is past her deorbit day but still adrift');
    if (d.crew.length > DERELICT_RULES.partyMax) failures.push('Derelict work party is over its bunks');
    if (d.crew.some((c) => c.isFounder || c.post)) failures.push('The founder or an officer is on the work party');
  } else if (d.crew.length) failures.push('A work party is left aboard a derelict that is no longer adrift');
  const names = [...session.company.crew, ...session.fleet.flatMap((e) => e.crew), ...d.crew].map((c) => c.name);
  if (new Set(names).size !== names.length) failures.push('Two people in the company share a name (work party included)');
  if (d.status === 'rescued' && session.ship.templateId === 'skiff' && session.stats.shipsOwned === 2 && !session.stats.flagshipsLost) failures.push('Rescued, but still flying the skiff');
}

// Officer posts and written characters.
function checkPeople(session, failures) {
  const ships = [{ name: session.ship.name, crew: session.company.crew, captain: session.ship.captain }, ...(session.fleet ?? []).map((e) => ({ name: e.ship.name, crew: e.crew, captain: e.ship.captain }))];
  const ids = [];
  ships.forEach((sh) => {
    const held = sh.crew.filter((c) => c.post).map((c) => c.post);
    if (new Set(held).size !== held.length) failures.push(`${sh.name}: two officers hold one post`);
    held.forEach((p) => { if (!POSTS[p]) failures.push(`${sh.name}: unknown post ${p}`); });
    if (sh.captain?.post) failures.push(`${sh.name}: the captain holds an officer post`);
    sh.crew.forEach((c) => {
      if(!c.profession || Object.keys(c.profession.marks).length!==16 ||
        Object.values(c.profession.marks).some(v=>!Number.isInteger(v)||v<0||v>100))
        failures.push(c.name+' has invalid professional skills');
      if(c.study && (c.career?.course || c.study.last>session.day || c.study.done>c.study.last-c.study.start))
        failures.push(c.name+' has conflicting studies');
      const record = c.career;
      if (record?.captains?.length > 8 || Object.values(record?.duties ?? {}).some(row =>
        [row?.completed, row?.partial, row?.failed].some(n => !Number.isSafeInteger(n) || n < 0))) {
        failures.push(c.name + ' has an invalid duty record');
      }
      if (!c.characterId) return;
      ids.push(c.characterId);
      const st = session.characters?.[c.characterId];
      if (!st) failures.push(`${c.name} has no story state`);
      else if (st.status !== 'aboard') failures.push(`${c.name} is aboard but their story says they left`);
    });
  });
  (session.company.availableCrew ?? []).forEach((c) => { if (c.characterId) { ids.push(c.characterId); if (session.characters?.[c.characterId]) failures.push(`${c.name} is for hire but was already hired`); } });
  if (new Set(ids).size !== ids.length) failures.push('A written character is in two places at once');
  ids.forEach((id) => { if (!CHARACTER_BY_ID[id]) failures.push(`Unknown character ${id}`); });
  Object.values(session.characters ?? {}).forEach((st) => { if (!Number.isInteger(st.stage) || st.stage < 0) failures.push('Story stage out of range'); });
  (session.perks ?? []).forEach((p) => { if (!PERKS[p]) failures.push(`Unknown perk ${p}`); });
  // Growth by doing.
  ships.forEach((sh) => sh.crew.forEach((c) => {
    ['command', 'navigation', 'engineering', 'tactical'].forEach((k) => {
      const v = c.attributes[k];
      if (v != null && (!Number.isFinite(v) || v < 1 || v > 100)) failures.push(`${c.name}: ${k} out of range (${v})`);
    });
    Object.values(c.practice ?? {}).forEach((v) => { if (!Number.isFinite(v) || v < 0) failures.push(`${c.name}: bad practice points`); });
    if (c.raiseAsk && (c.isFounder || !Number.isFinite(c.raiseAsk.amount))) failures.push(`${c.name}: bad raise request`);
    if (!Number.isFinite(c.wage) || c.wage < 0) failures.push(`${c.name}: bad wage`);
  }));
}

// The living Reach and Marrow Line.
function checkReach(session, failures) {
  const r = session.reach;
  if (!r) { failures.push('Reach state missing'); return; }
  Object.entries(r.stations).forEach(([id, st]) => {
    if (!systemsByIdOf(id)) failures.push(`Reach has an unknown station ${id}`);
    if (!isFiniteNumber(st.standing) || st.standing < 0 || st.standing > 100) failures.push(`Standing at ${id} out of range: ${st.standing}`);
    if (!isFiniteNumber(st.pressure)) failures.push(`Pressure at ${id} is not a number`);
    const sec = session.securityOf(id);
    if (sec < 5 || sec > 95) failures.push(`Security at ${id} out of range: ${sec}`);
  });
  r.conditions.forEach((c) => {
    if (!isFiniteNumber(c.until) || c.until < session.day) failures.push(`Condition ${c.id} has expired but is still active`);
  });
  if (r.conditions.filter((c) => c.type === 'blockade').length > 1) failures.push('More than one blockade at once');
  const v = r.rival;
  if (v.strength < 0 || v.strength > 100) failures.push(`Rival strength out of range: ${v.strength}`);
  if (v.relation < -100 || v.relation > 100) failures.push(`Rival relation out of range: ${v.relation}`);
  if (v.status === 'gone' && !v.outcome) failures.push('Rival is gone with no outcome');
}

// Fleet ships run by hired captains.
function checkFleet(session, failures) {
  if (Object.keys(ORDERS).some(k => !validOrder(k, session.commandOrders?.[k]))) failures.push('Invalid combat standing orders');
  const fleet = session.fleet ?? [];
  const everyone = [...session.company.crew];
  if (Object.keys(PAY_GRADES).some((key) => !Number.isInteger(session.payScales[key]) || session.payScales[key] < 0
    || session.payScales[key] > MAX_DAILY_PAY_RATE)) failures.push('Invalid company pay scale');
  fleet.forEach((e) => {
    const { ship } = e;
    const tag = `Fleet ${ship?.name ?? e.id}`;
    if (!isFiniteNumber(ship.fuel) || ship.fuel < 0) failures.push(`${tag}: fuel invalid`);
    if (ship.compartments.hull !== ship.integrity) failures.push(`${tag}: hull out of sync`);
    if (Object.values(ship.compartments).some((v) => !isFiniteNumber(v) || v < 0 || v > 100)) failures.push(`${tag}: compartment out of range`);
    if (e.crew.length > ship.maxCrew) failures.push(`${tag}: crew exceeds berths`);
    if (ship.captain && !e.crew.includes(ship.captain)) failures.push(`${tag}: captain is not aboard`);
    if (e.crew.some((c) => c.isFounder)) failures.push(`${tag}: the founder is aboard a fleet ship`);
    if (ship.activeContract && !ship.travelPlan) failures.push(`${tag}: contract with no voyage`);
    if (ship.travelPlan && ship.travelPlan.daysRemaining < 1) failures.push(`${tag}: voyage never docked`);
    if (ship.travelPlan && ship.travelPlan.daysRemaining > 60) failures.push(`${tag}: voyage stuck`);
    if (!['broker','local','civilian'].includes(e.orders.search) ||
        (e.totals.brokerFees !== undefined && (!Number.isSafeInteger(e.totals.brokerFees) || e.totals.brokerFees < 0 || e.totals.brokerFees > e.totals.costs)))
      failures.push(tag + ': invalid broker orders or fees');
    if (e.lastSearchDay != null && (!Number.isSafeInteger(e.lastSearchDay) || e.lastSearchDay < 1 || e.lastSearchDay > session.day))
      failures.push(tag + ': invalid job search date');
    if (!isFiniteNumber(e.totals.income) || !isFiniteNumber(e.totals.costs)) failures.push(`${tag}: ledger is not a number`);
    if (!['owner','captain'].includes(e.orders.dismissals) || !['owner','listen','relief'].includes(e.orders.debrief) || ![0,100,250,500,1000].includes(e.orders.minimumNet))
      failures.push(`${tag}: invalid crew or margin policy`);
    if ((e.orders.spendLimit !== null && !CAPTAIN_SPENDING_LIMITS.includes(e.orders.spendLimit))
      || !Number.isSafeInteger(e.dailySpend.amount) || e.dailySpend.amount < 0) failures.push(`${tag}: invalid captain spending orders`);
    if (e.rescue && !loadRelief(e.rescue, ship.travelPlan, session.day, ship.location)) failures.push(`${tag}: invalid distress call`);
    e.crew.forEach((c) => { if (c.morale < 0 || c.morale > 100 || c.fatigue < 0 || c.fatigue > 100) failures.push(`${tag}: ${c.name} morale/fatigue out of range`); });
    everyone.push(...e.crew);
  });
  if (new Set(everyone).size !== everyone.length) failures.push('A crew member is on two ships at once');
  if (fleet.length + 1 > operatorHullLimit(session.fleetCommand.chartered)) failures.push('Fleet larger than the operator licence');
  fleet.forEach((e) => e.crew.forEach((c) => {
    const r = c.captainRecord;
    if (r && (!isFiniteNumber(r.trust) || r.trust < 0 || r.trust > 100)) failures.push(`${c.name}: captain trust out of range`);
  }));
  const pc = session.pendingFleetCall;
  if (pc && !fleet.some((e) => e.id === pc.entryId)) failures.push('Radio call from a ship that is not in the fleet');
  if (pc && session.pendingEvent) failures.push('A radio call and a ship event are both waiting');
  (session.fleetFollowUps ?? []).forEach((f) => { if (!fleet.some((e) => e.id === f.entryId)) failures.push(`Follow-up ${f.id} for a ship that is gone`); });
}

// Action points and courses (v3.2).
function checkFactions(session, failures) {
  const f = session.factions;
  if (!f) { failures.push('No factions'); return; }
  FACTION_IDS.forEach((id) => {
    const v = f.standing?.[id];
    if (!isFiniteNumber(v) || v < 0 || v > 100) failures.push(`Faction standing out of range: ${id}`);
  });
  Object.entries(f.owners ?? {}).forEach(([st, owner]) => { if (!SYSTEMS_BY_ID[st] || !FACTIONS[owner]) failures.push(`Bad station owner ${st}: ${owner}`); });
  CRISIS_IDS.forEach((id) => {
    const c = f.crises?.[id];
    if (!c || !['waiting', 'open', 'over'].includes(c.status)) { failures.push(`Bad crisis state: ${id}`); return; }
    if (c.balance < -100 || c.balance > 100) failures.push(`Crisis balance out of range: ${id}`);
    if (c.side && !CRISES[id].sides.includes(c.side)) failures.push(`Crisis side invalid: ${id}`);
    if (c.withdrawn && !c.side) failures.push(`Crisis withdrawal has no prior commitment: ${id}`);
    if (c.status === 'over' && !CRISES[id].sides.includes(c.winner)) failures.push(`Crisis over with no winner: ${id}`);
    if (c.status === 'open' && !(c.ends > c.start)) failures.push(`Open crisis has no end: ${id}`);
  });
}

function checkMarket(session, failures) {
  const m = session.market;
  if (!m) { failures.push('No market'); return; }
  Object.entries(m.hold ?? {}).forEach(([g, h]) => {
    if (!GOODS[g]) failures.push(`Unknown goods in hold: ${g}`);
    if (!Number.isInteger(h.qty) || h.qty <= 0) failures.push(`Bad hold quantity for ${g}`);
    if (!isFiniteNumber(h.cost) || h.cost < 0) failures.push(`Bad cost basis for ${g}`);
  });
  const used = Object.values(m.hold ?? {}).reduce((a, h) => a + h.qty, 0);
  if (used > session.getCargoCapacity()) failures.push(`Trade goods (${used}) overflow the hold (${session.getCargoCapacity()})`);
  Object.entries(m.stations ?? {}).forEach(([id, goods]) => GOOD_IDS.forEach((g) => {
    const st = goods[g];
    if (!st || !Number.isInteger(st.stock) || st.stock < 0) failures.push(`Bad stock of ${g} at ${id}`);
    else if (Math.abs(st.drift) > TRADE_RULES.driftMax + 1e-9) failures.push(`Price drift out of range for ${g} at ${id}`);
  }));
}

function checkCourse(session, failures) {
  const plan = session.ship.travelPlan;
  (plan?.points ?? []).forEach((pt, i) => {
    if (!ENCOUNTERS[pt.truth] || !PLACES[pt.place]) failures.push(`Action point ${i} is unknown`);
    if (pt.day < 1 || pt.day > plan.totalDays) failures.push(`Action point ${i} is off the voyage`);
    if (!APPROACHES[pt.approach]) failures.push(`Action point ${i} has a bad approach`);
    if (pt.readings.length > 6 || pt.readings.some((r) => !ENCOUNTERS[r.t] || !(r.a > 0 && r.a < 1))) failures.push(`Action point ${i} has bad sensor readings`);
  });
  if ((plan?.points?.length ?? 0) > 3) failures.push('Too many action points on one voyage');
  if (plan && plan.totalDays < plan.daysRemaining) failures.push('Voyage has more days left than its length');
  const c = session.course;
  if (c && (!SYSTEMS_BY_ID[c.to] || c.stops.some((id) => !SYSTEMS_BY_ID[id]))) failures.push('Course has an unknown station');
  if (c && session.ship.activeContract) failures.push('Course set while on a contract');
  const f = session.pendingCombat;
  if (f) {
    if (session.pendingEvent) failures.push('A fight and an event at once');
    if (!(f.enemyHull >= 0 && f.enemyHull <= 100) || !(f.enemyGuns >= 0) || !(f.enemyDrive >= 0 && f.enemyDrive <= 100)) failures.push('Fight state out of range');
    if (f.plot) {
      const ids = ['flagship', ...(f.formation?.members ?? []).map(m => m.id)];
      if (!ids.includes(f.plot.selected) || !f.plot.ships.flagship || Object.keys(f.plot.ships).some(id => !ids.includes(id)))
        failures.push('Unexpected ship in tactical plot');
      for (const t of [f.plot.enemy, ...Object.values(f.plot.ships)]) {
        if (![t.x,t.y,t.angle,t.vx,t.vy].every(Number.isFinite) || t.x < 32 || t.x > 768 || t.y < 30 || t.y > 370)
          failures.push('Invalid tactical position');
      }
    }
    if (f.round < 1 || f.round > 8) failures.push('Fight round out of range');
  }
}
