import { towns } from '../engine/Territory.js';
import { careerExperience } from '../engine/CrewMember.js';
import { MILL } from '../data/resourcePlan.js';
import { warrantReport } from '../engine/PirateWarrants.js';
import { serviceAccounts } from '../engine/ServiceRoutes.js';
import { commandReadiness } from '../engine/CrewCareer.js';
import { OUTER_DEMAND_ROUTES } from '../data/outerDemand.js';
import { accountsView } from '../engine/FrontierAccounts.js';
import { workAccountsView } from '../engine/OperatingAccounts.js';

const publicRescues = (session) => Object.values(session?.reach?.patrolSafety ?? {}).reduce((sum, region) => sum + region.rescues, 0);

export function createBotReport(seed, daysRequested, session) {
  return {
    seed, daysRequested, daysCompleted: 0, stopReason: 'NOT_STARTED',
    startDay: session?.day ?? 1, startCash: session?.company?.cash ?? 0, startStats: { s: session?.stats?.missionsSucceeded ?? 0, p: session?.stats?.missionsPartial ?? 0, f: session?.stats?.missionsFailed ?? 0, passed: session?.stats?.opportunitiesPassed ?? 0, abandoned: session?.stats?.missionsAbandoned ?? 0, fleetBattles: session?.stats?.fleetCombatCompleted ?? 0, fleetDistress: session?.stats?.fleetDistressCalls ?? 0, fleetRelief: session?.stats?.fleetCombatRelief ?? 0, fleetSupport: session?.stats?.fleetSupportDispatches ?? 0 },
    startPublicRescues: publicRescues(session),
    finalCash: 0, finalFuel: 0, finalIntegrity: 0, finalLocation: '', finalCrew: 0, lowestCash: session?.company?.cash ?? 0,
    responses:{grant:0,decline:0,later:0,standDown:0,bonus:0,insist:0},
    commercialDecisions: 0, replacementJobs: 0, replacementIncome: 0, captainHires: 0, bookedReturns: 0, bookedReturnPay: 0, depotUnits:0, captainRateFloor: 0, agreementExtra: 0, agreementsLost: 0, supplyDeliveries: 0, supplyReturns: 0, spareLoads: 0, reliefDeliveries: 0, hiredDeliveries: 0, networkDecisions: 0, familyHires: 0, retained: 0, releasedToRivals: 0, delegatedJobLeads: 0, localCommissions: 0, radioOrders: 0, carrierLaunches: { screen: 0, scout: 0, rescue: 0 },
    missionsAccepted: 0, missionsSucceeded: 0, missionsPartial: 0, missionsFailed: 0, totalMissionsCompleted: 0,
    careerXP: 0, repairsPerformed: 0, restsPerformed: 0, refuelsPerformed: 0, droneSorties: 0, decoysUsed: 0, flightRestocks: 0, formationBattles: 0, escortedRounds: 0, crewQuit: 0, hires: 0, modulesBought: 0, shipsBought: 0, fleetBought: 0, eventsResolved: 0, kinds: {},
    status: 'playing', endReason: null, paidOffDay: null, loanBalance: 0, reputation: 0, score: 0, grade: '',
    warnings: [], invariantFailures: [], last50EventLogEntries: []
  };
}

export function finalizeBotReport(report, session) {
  const {delivered,late,fees,launched}=session.comms;
  report.fieldOps={...session.fieldOps.stats};
  report.security={...session.watch.stats};
  report.cabin={talks:session.cabin.conversations,received:session.cabin.next-1,unread:session.cabin.letters.filter(m=>!m.read).length};
  report.mail={delivered,late,fees,launched};
  const firms=session.forge.firms;
  report.forge={started:firms.length,closed:firms.filter(f=>f.closed).length,
    breakawayShips:firms.reduce((n,f)=>n+(f.closed?0:f.spin?.boats?.length??0),0),
    shipsSold:firms.reduce((n,f)=>n+(f.spin?.sold??0),0),
    returnFees:firms.reduce((n,f)=>n+(f.spin?.returnIncome??0),0),
    exclusives:firms.reduce((n,f)=>n+(f.spin?.awards??0),0),
    shipsBought:firms.reduce((n,f)=>n+(f.spin?.growth??0),0)};
  for(const k of ['invested','dividends','won','lost','brokered','brokerNet'])
    report.forge[k]=firms.reduce((sum,f)=>sum+f[k],0);
  const { company, ship } = session;
  const assignment=session.accords?.watch??session.accords?.lastWatch;
  report.supplyDeliveries=assignment?.delivered??0;
  report.supplyReturns=assignment?.paid??0;
  report.spareLoads=assignment?.extraDone??0;
  report.reliefDeliveries=assignment?.relieved??0;
  report.captainHires=assignment?.hires??0;
  report.bookedReturns=assignment?.pairDone??0;
  report.depotUnits=assignment?.depotUnits??0;
  report.captainRateFloor=assignment?.dayFloor??0;
  report.bookedReturnPay=assignment?.pairIncome??0;
  const replacement=assignment?.recovery;
  if(replacement){
    report.replacementJobs=replacement.success+replacement.partial+replacement.failed;
    report.replacementIncome=replacement.income;
  }
  report.agreementExtra=session.accords?.supplements??0;
  report.agreementsLost=session.accords?.lost??0;
  report.hiredDeliveries=assignment?.hired??0;
  report.finalCash = company.cash;
  report.finalFuel = ship.fuel;
  report.finalIntegrity = ship.integrity;
  report.finalLocation = ship.location;
  report.finalCrew = company.crew.length;
  const employees=[...company.crew,...(session.fleet??[]).flatMap(e=>e.crew),...(session.officeRoster?.()?.crew??[])];
  report.followed= session.crewDepartures.cases.filter(r=>r.followed&&r.day>=report.startDay).length;
  report.referrals=session.crewDepartures.cases.filter(r=>r.invited&&r.settled>=report.startDay).length;
  report.movedToRivals=session.crewDepartures.cases.filter(r=>r.reason==='rival'&&r.day>=report.startDay).length;
  report.signedStaff=employees.filter(c=>c.employment?.end>session.day).length;
  report.education={studying:employees.filter(c=>c.study||c.career?.course).length,
    onWatch:employees.filter(c=>c.post).length,
    recentPasses:employees.flatMap(c=>c.education??[]).filter(x=>x.grade>=55).length};
  report.workAccounts = workAccountsView(session).accounts;
  report.openingVictoryDay = session.stats.payoffCareer?.day ?? null;
  report.commissions = Object.values(session.specialistWork.accounts).reduce((total, account) => ({
    paid: total.paid + account.paid, completed: total.completed + account.completed, failed: total.failed + account.failed
  }), { paid: 0, completed: 0, failed: 0 });
  // Counted from the session's stats: ship history is capped and resets when you change ships.
  const st = session.stats;
  report.publicDeliveryGT=session.atlas?.relief??0;
  report.surveyRightsGT=session.atlas?.research??0;
  report.missionsSucceeded = st.missionsSucceeded - report.startStats.s;
  report.missionsPartial = st.missionsPartial - report.startStats.p;
  report.missionsFailed = st.missionsFailed - report.startStats.f;
  report.missionsAbandoned = st.missionsAbandoned - report.startStats.abandoned;
  report.opportunitiesPassed = st.opportunitiesPassed - report.startStats.passed;
  report.totalMissionsCompleted = report.missionsSucceeded + report.missionsPartial + report.missionsFailed;
  report.crewQuit = session.stats.crewQuit;
  const board=session.board;
  report.ownership={share:100-board.stake,draws:board.draws,handovers:board.handovers,
    pressure:board.pressure,settlement:board.note?.balance??0,divisions:firms.filter(f=>f.spin).length};
  report.children = session.legacy?.children.length ?? 0;
  report.graduates = session.legacy?.children.filter(k=>k.id).length ?? 0;
  report.crewRetired = session.stats.crewRetired;
  report.formerCrewEmployed = session.crewDepartures.cases.filter(({ person, employer }) => person && employer).length;
  report.status = session.status;
  report.endReason = session.endReason;
  report.paidOffDay = session.stats.payoffCareer?.day ?? session.loan.paidOffDay;
  report.loanBalance = Math.round(session.loan.balance);
  report.loanDeferralDay = session.loan.deferral?.day ?? null;
  report.defaults = session.debtRecovery.cases;
  report.loanInDefault = session.debtRecovery.opened !== null;
  report.portBribes = session.debtRecovery.bribes;
  report.shadowFittings = Object.keys(session.shadowFittings).length;
  report.lenderPursuit = { ...session.getRecoveryPursuit(), spent: session.recoveryPursuit.spent };
  report.pirateWarrants = warrantReport(session).filter(({ outcome }) => outcome && outcome !== 'expired');
  report.wageArrears = session.getWageArrears().total;
  report.dispatchMode=session.processing?.divert?'shared + local':session.processing?.coordinated?'shared':'independent';
  report.processingRuns=(session.fleet??[]).reduce((a,e)=>{
    a.income+=e.totals.millIncome??0;
    a.costs+=e.totals.millCosts??0;
    if(e.mill)a.assigned++;
    if(e.mill?.move)a[e.mill.move.arrived?'relocated':'moving']++;
    if(e.orders.trainee && e.orders.subject)a.apprentices++;
    return a;
  },{assigned:0,income:0,costs:0,apprentices:0,moving:0,relocated:0});
  report.fleetSize = session.fleet?.length ?? 0;
  report.fleetJobs = { ...(session.stats.fleetJobs ?? { succeeded: 0, partial: 0, failed: 0 }) };
  report.brokerFees = (session.fleet ?? []).reduce((n,e) => n + (e.totals.brokerFees ?? 0), 0);
  report.fleetProfit = (session.fleet ?? []).reduce((a, e) => a + e.totals.income - e.totals.costs, 0);
  report.fleetCalls = session.stats.fleetCalls ?? 0;
  report.fleetThefts = session.stats.fleetThefts ?? 0;
  report.protectionIncome = session.stats.protectionIncome ?? 0;
  report.bountyDefections = session.stats.bountyDefections ?? 0;
  report.fleetRecovered = session.stats.fleetRecovered ?? 0;
  report.supportCrew = (session.ship.hands?.service ?? 0) + (session.ship.hands?.deck ?? 0);
  report.watchDepartures = session.ship.hands?.quit ?? 0;
  report.flightDeck = { sorties: st.wingSorties ?? 0, scouts: st.wingScouts ?? 0, losses: st.wingLosses ?? 0 };
  report.robotics = { units: session.robotics.units.length, dutyDays: st.robotDutyDays ?? 0,
    repairs: st.robotRepairPoints ?? 0, crewProtected: st.robotCrewProtected ?? 0,
    specialists: session.robotics.recruited.length, petition: session.robotics.petition?.result ?? null };
  report.contacts = {
    verge: session.contacts.border?.status ?? null, reliefBy: session.contacts.border?.deliveredBy ?? null,
    tender: session.contacts.exchange?.status ?? null, permit: session.contacts.exchange?.permit ?? null
  };
  const stalls = new Set(session.getDemandView().filter(({ fundingBlocker, pickupBlocker }) => fundingBlocker || pickupBlocker?.includes('fund')).map(({ id }) => id));
  report.demand = Object.fromEntries(Object.entries(session.demand).map(([id, { tender, receipt, accounts, competition }]) =>
    [id, { phase: tender?.phase ?? null, receipt, accounts: { ...accounts }, underfunded: stalls.has(id),
      owner: competition.owner, carrierModel: competition.firms.primary.model, escortJobs: competition.firms.primary.escorts }]));
  report.fleetCommand = (session.fleetCommand?.groups ?? []).map(({ name, delivered, income, costs }) => ({ name, delivered, income, costs }));
  const rival = session.reach?.rival;
  report.rival = rival ? (rival.status === 'gone' ? `${rival.outcome}@${rival.goneDay}` : `${rival.status} ${Math.round(rival.strength)}`) : '-';
  report.rivalSnipes = session.stats.rivalSnipes ?? 0;
  const service = session.serviceBook;
  report.service = {
    bidsWon: service.bidsWon, bidsLost: service.bidsLost, firstProvenDay: service.firstProvenDay,
    termsProven: service.termsProven, onTime: service.active?.onTime ?? service.lastTerm?.onTime ?? 0,
    trials: session.getServiceView().trial,
    lastAccounts: serviceAccounts(service.lastTerm), activeAccounts: serviceAccounts(service.active)
  };
  const { playerDeliveries, carrierDeliveries, yardOrdersFilled, oreRouteDeliveries } = session.supplyChain;
  report.cinder = { playerDeliveries, carrierDeliveries, yardOrdersFilled, oreRouteDeliveries };
  report.business = Object.values(session.firmBooks).reduce((out, firm) => {
    for (const field of Object.keys(out)) out[field] += firm[field];
    return out;
  }, {service:0, spent:0, bought:0, sold:0, recovered:0, raided:0, ore:0});
  report.industry = Object.values(session.mining.kilns).reduce((out, {line}) => {
    for (const key of Object.keys(out)) out[key] += line[key];
    return out;
  }, {made:0, stock:0, hull:0, service:0});
  report.mining = Object.values(session.mining.claims).reduce((out, claim) => {
    out.sold += claim.sold;
    out.converted+=claim.converted??0;
    out.processed+=(claim.works?.lots??0);
    out.metalSent+=claim.works?.shipped??0;
    out.standby+=claim.orders.standby;
    out.switches += claim.orders.switches;
    out.holds += claim.orders.holds;
    out.localJobs += claim.orders.jobs;
    out.localCash += claim.orders.income-claim.orders.costs;
    out.lost += claim.lost;
    out.receipts += claim.manual.receipts + claim.fleet.receipts;
    out.costs += claim.setup+(claim.works?.lots??0)*MILL.fee;
    out.hired += claim.manual.escort + claim.fleet.escort;
    for (const account of [claim.manual, claim.fleet, claim.companyEscort]) {
      out.costs += Object.entries(account).reduce((cost, [key, value]) => key === 'receipts' ? cost : cost + value, 0);
    }
    return out;
  }, { converted: 0, sold: 0, lost: 0, receipts: 0, costs: 0, hired: 0, processed: 0, metalSent: 0, standby: 0, switches: 0, holds: 0, localJobs: 0, localCash: 0 });
  report.miningWatch = Object.values(session.mining.patrols).reduce((out, watch) => {
    out.cost += Object.values(watch.accounts).reduce((sum, value) => sum + value, 0);
    for (const field of ['eligible', 'covered', 'quotes', 'raids', 'repelled']) out[field] += watch[field];
    return out;
  }, { cost: 0, eligible: 0, covered: 0, quotes: 0, raids: 0, repelled: 0 });
  report.gateJumps = session.stats.gateJumps ?? 0;
  report.licensed = Boolean(session.gateLicence);
  report.characters = Object.entries(session.characters ?? {}).map(([id, st]) => `${id}:${st.stage}${st.status === 'left' ? 'x' : ''}`).join(',');
  const roster = [...session.company.crew, ...(session.fleet ?? []).flatMap(({ crew }) => crew)];
  report.closeBonds = Object.values(session.crewRelations.pairs).filter(pair=>pair.affinity>6).length;
  report.careerXP = roster.reduce((sum, crew) => sum + careerExperience(crew), 0);
  report.commandQualified = roster.filter((person) => commandReadiness(person).ready).length;
  report.trainingCompleted = roster.reduce((sum, person) => sum + (person.career?.courses ?? 0), 0);
  report.endorsements = roster.reduce((sum, person) => sum + Object.values(person.career?.credentials ?? {}).filter(({ awarded }) => awarded).length, 0);
  report.maxCrewLevel = Math.max(0, ...roster.map(({ level }) => level));
  const teams=Object.values(session.exploration.reports);
  report.deep={searches:teams.length,blank:teams.filter(r=>r.kind==='empty').length,
    paid:teams.reduce((n,r)=>n+r.paid,0)};
  report.bodySurveys=Object.keys(session.bodySurveys).length;
  report.bodySamples=Object.values(session.bodySurveys).reduce((sum,r)=>sum+r.taken,0);
  report.uncharted = Object.fromEntries(Object.entries(session.uncharted.regions).map(([id, state]) => [id,
    { reached: state.charted, base: state.base, returned: state.returned, shortageDays: state.shortageDays, wreck: state.wreck }
  ]));
  const outpost = session.outposts.project;
  report.outpost = { port: outpost?.port ?? null, opened: outpost?.opened ?? null, deliveries: outpost?.deliveries ?? 0,
    workDays: outpost?.workDays ?? 0, spending: outpost?.spending ?? 0, rivalClaims: Object.values(session.outposts.races).filter(({ claimed }) => claimed).length };
  const station = outpost?.station;
  const powers = Object.values(session.powers.accounts);
  const concession=session.powers.concession;
  report.industrial = { supplyTrips:concession?.trips??0, supplyNet:(concession?.sales??0)-(concession?.freight??0),
    surveys:Object.keys(session.outposts.scouts.reports).length, failedSurveys:session.outposts.scouts.failures,
    closures:powers.reduce((n,a)=>n+a.failures,0), shortMonths:powers.reduce((n,a)=>n+a.shortMonths,0), partner:session.powers.pact?.id ?? 'none', active:powers.filter(a=>a.ships).length,
    settlements:powers.flatMap(towns).filter(t=>t.people).length, takeovers:powers.reduce((n,a)=>n+a.takeovers,0), supplied:powers.reduce((n,a)=>n+a.supplied,0),
    sold:powers.reduce((n,a)=>n+a.built,0) };
  const yards = Object.values(session.designOffice.yards);
  report.yard = { status: session.outposts.project?.station?.opened ? (session.designOfficeView().site?.work?.label ?? session.designOfficeView().choices?.[0]?.blocker ?? 'idle') : 'no station', built: yards.filter(y => y.built).length, studies: session.designOffice.tech.length,
    sold: yards.reduce((n,y)=>n+y.sold,0), collected: yards.reduce((n,y)=>n+y.collected,0),
    slips: yards.reduce((n,y)=>n+Number(y.built)+y.extra.filter(l=>l.built).length,0),
    drawings: session.designOffice.drawings.length, launched: yards.reduce((n,y) => n+y.launched,0) };
  report.frontierStation = { opened: station?.opened ?? null, made: station?.made ?? 0, sales: station?.sold ?? 0,
    income: station?.income ?? 0, repelled: station?.repelled ?? 0, breaches: station?.breaches ?? 0 };
  const colony = outpost?.colony;
  if(colony?.ecology){
    const {plants,picked,spread,damage,biome}=colony.ecology;
    report.flora={biome,stands:Object.keys(plants).length,picked,spread,damage};
  }
  report.frontierColony = { fuelMade:outpost?.industry?.fuelPlant?.made ?? 0, protected:Number(!!outpost?.protectStores),
    passage:Number((outpost?.passage?.until ?? 0) >= session.day), opened: colony?.opened ?? null, population: colony?.population ?? 0, health: colony?.health ?? 0,
    shortageDays: colony?.shortageDays ?? 0, produced: colony?.produced ?? 0, sold: colony?.sold ?? 0, income: colony?.income ?? 0 };
  const accounts = outpost ? accountsView(outpost, session.day) : null;
  report.frontierCommerce = { food: outpost?.commerce?.sold.food ?? 0, water: outpost?.commerce?.sold.water ?? 0,
    parts: outpost?.commerce?.sold.parts ?? 0, sales: accounts?.sales ?? 0, net: accounts?.net ?? 0 };
  report.surveyExpeditions = Object.values(session.surveyCharts.expeditions).map(({ outcome, cost }) => ({ outcome, cost }));
  report.surveyFixes = Object.values(session.surveyCharts.records).reduce((sum, record) => sum + record.fixes.length, 0);
  report.surveyCrossings = Object.values(session.surveyCharts.records).filter((record) => record.filed).length;
  report.hiringPlacements = { ...session.hiringBoard.totals };
  const outerFirms = OUTER_DEMAND_ROUTES.flatMap(({ id }) => Object.values(session.demand[id].competition.firms));
  report.outerFreight = {
    npcDeliveries: outerFirms.reduce((sum, firm) => sum + firm.full, 0),
    closures: outerFirms.filter(({ model }) => model === 'closed').length,
    pivots: outerFirms.filter(({ model }) => model === 'escort').length
  };
  report.officers = [...session.company.crew, ...(session.fleet ?? []).flatMap((e) => e.crew)].filter((c) => c.post).map((c) => `${c.post[0]}${Math.min(999, c.postDays?.[c.post] ?? 0)}`).join(',');
  report.reputation = session.reputation;
  const career = session.getCareer();
  report.score = career.score;
  report.grade = career.grade;
  const d = session.derelict;
  report.derelict = d ? `${d.status}${d.endedDay ? `@${d.endedDay}` : ` ${Math.max(0, d.deorbitDay - session.day)}d left`}${d.status === 'rescued' ? ` (${d.deorbitDay - d.endedDay} spare)` : ''} suite:${d.salvage.surveySuite[0]}` : null;
  report.heat = Math.round(session.heat ?? 0);
  report.shadowJobs = session.stats.shadowJobs ?? 0;
  report.fines = session.stats.fines ?? 0;
  report.remoteBattles = (session.stats.fleetCombatCompleted ?? 0) - report.startStats.fleetBattles;
  report.remoteDistress = (session.stats.fleetDistressCalls ?? 0) - report.startStats.fleetDistress;
  report.remoteRelief = (session.stats.fleetCombatRelief ?? 0) - report.startStats.fleetRelief;
  report.remoteSupport = (session.stats.fleetSupportDispatches ?? 0) - report.startStats.fleetSupport;
  report.publicRescues = publicRescues(session) - report.startPublicRescues;
  report.destroyedShips = session.stats.destroyedShips ?? 0;
  report.crewDeaths = session.stats.crewDeaths ?? 0;
  report.reliefJobs = session.comeback.jobs;
  report.heldJobs = session.comeback.heldJobs;
  report.portJobs = session.comeback.portJobs;
  report.rebuilt = session.comeback.rebuilt;
  report.ashore = session.comeback.ashore;
  report.captainRepairs = session.stats.captainRepairs;
  report.captainRepairCost = session.stats.captainRepairCost;
  report.flagshipsLost = session.stats.flagshipsLost ?? 0;
  report.fightLine = Object.entries(report.fights ?? {}).map(([k, n]) => `${k[0]}${n}`).join(',');
  const tr = session.stats.trade ?? {};
  report.tradeProfit = Math.round(tr.profit ?? 0);
  report.tradeLine = report.trades ? `${report.trades}x ${Math.round((tr.profit ?? 0) / 1000)}k` : '';
  const fac = session.factions;
  const copperhead = fac.crises.copperhead;
  report.copperhead = { side: copperhead.side, winner: copperhead.winner, aid: copperhead.aidForwarded, balance: copperhead.balance };
  report.factionLine = fac ? [
    Object.entries(fac.standing).map(([k, v]) => `${k[0].toUpperCase()}${Math.round(v)}`).join(' '),
    ...Object.entries(fac.crises).filter(([, c]) => c.status !== 'waiting').map(([id, c]) => `${id.slice(0, 3)}:${c.status === 'over' ? c.winner[0].toUpperCase() : 'open'}${c.side ? `/${c.side[0]}` : ''}`)
  ].join(' ') : '';
  report.points = `${session.stats.pointsPassed ?? 0}/${session.stats.pointsAvoided ?? 0}`;
  report.approachLine = Object.entries(report.approaches ?? {}).map(([k, n]) => `${k[0]}${n}`).join(',');
  report.kindsLine = Object.entries(report.kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k.split(' ')[0].slice(0, 5)}${n}`).join(',');
  report.last50EventLogEntries = company.eventLog.slice(0, 50);
  report.warnings = report.warnings.slice(-50);
  return report;
}
