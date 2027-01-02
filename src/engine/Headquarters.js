import { leaveView } from './CrewRequests.js';
import { accountsView } from './FrontierAccounts.js';
import { weeklyReview } from './CivicLife.js';
import {pickupThrough} from '../data/accords.js';
import {review as supplyReview,recoveryView,lostLane} from './AccordDuty.js';
import { FLEET_JOBS } from '../data/fleetCommand.js';
import { resourceDesk, careerOptions } from './ResourceDesk.js';
import { orderStatus } from './MiningOrders.js';
import { ORE_FIELDS } from '../data/mining.js';
import { systemById } from '../data/systems.js';
import { CINDER_CHAIN } from '../data/supplyChain.js';
import { GROWTH_RULES } from '../data/growth.js';
import { GOODS } from '../data/trade.js';
import { formatTallies } from '../currency.js';
import { cashProjection } from './CashPlan.js';
import { fleetBerth, serviceBlocker } from './HullLifecycle.js';
import { REVIEW_DAYS, safetyView } from './CrewSafety.js';
import { fleetAssignment } from './Demand.js';
import { FLAGSHIP } from './FleetCommand.js';
import { impoundBlocker, inDefault } from './DebtRecovery.js';
import { operatingView, OPERATING_DAYS, workAccountsView } from './OperatingAccounts.js';
import { routeAssignment } from './ServiceRoutes.js';
import { onOreRoute } from './SupplyChain.js';
import { shipWatch, utilizationView } from './FleetUtilization.js';
import { incidentView } from './FrontierIncidents.js';
import { jobBoundary } from './Characters.js';
import { radioBlocker } from './FleetAuthority.js';

const short = (port) => systemById[port].short;
const issue = (level, text) => ({ level, text });

export function assignmentOf(s, unit, group) {
  if (group) return group.name;
  if (!unit.entry) return null;
  const { id, entry } = unit;
  if(s.accords?.watch?.cover?.entry===id)return 'Relief · '+s.accords.watch.note;
  if(s.accords?.watch?.entry===id)return (s.accords.watch.recovery?'Replacement · ':'Exclusive · ')+s.accords.watch.note;
  if(entry?.mill)return 'Processing · '+short(entry.mill.home)+(entry.orders.hold?' · held':'');
  const tug = s.getTugAssignment(id);
  if (tug) return (tug.tug === id ? 'Tug · ' : 'Tug escort · ') + tug.name;
  const circuit = s.getFreightCircuit(id);
  if (circuit) return circuit.name;
  const earned = fleetAssignment(s, entry);
  const field = s.getMiningAssignment(id);
  if (earned) return 'Standing freight · ' + short(earned.from) + ' → ' + short(earned.to);
  if (field && s.mining.claims[field].assignment.side) return 'Local contract · ' + (entry.ship.activeContract?.type ?? 'Returning');
  if (field) return (s.isMiningEscort(id) ? 'Mining escort · ' : 'Mining · ') + ORE_FIELDS[field].name;
  if (s.getSurveyAssignment(id)) return 'Survey expedition';
  const frontier = s.getOutpostAssignment(id);
  if (frontier) return frontier.duty === 'guard' ? 'Frontier station watch' : 'Frontier outpost supply';
  if (s.getFrontierFreightAssignment(id)) return 'Frontier freight';
  if (s.getDevelopmentAssignment(id)) return 'Company construction supply';
  if (onOreRoute(s, entry)) return CINDER_CHAIN.oreRoute.name ?? 'Cinder Ore Run';
  if (routeAssignment(s, entry)) return 'Arclight Supply Run';
  return null;
}

export function shipStatus(s, { ship, entry }, group) {
  if (group?.run?.contact?.fight) return { code: 'stuck', text: 'Under fire near ' + short(group.run.to) };
  if (entry) return s.fleetStatus(entry);
  if (serviceBlocker(ship)) return { code: 'yard', text: serviceBlocker(ship) };
  if (ship.travelPlan) {
    const task = ship.activeContract?.type ?? FLEET_JOBS[group?.run?.job?.kind]?.name ?? 'Passage';
    return { code: ship.activeContract ? 'contract' : 'transit', text: task + ' to ' + short(ship.travelPlan.to) };
  }
  return { code: 'hold', text: 'Docked at ' + short(ship.location) };
}

function summarizeShip(s, unit, captainRequests) {
  const { id, ship, crew, entry } = unit;
  const plan = ship.travelPlan;
  const group = s.taskFleetFor(id);
  const status = shipStatus(s, unit, group);
  const assignment = assignmentOf(s, unit, group);
  const operating = operatingView(ship, s.day);
  const docked = !plan;
  const view = entry ? s.fleetView(entry) : s;
  const offers = entry ? s.getShipJobOffers(id) : [];
  const request = captainRequests.get(id);
  const crewIssues = crew.flatMap((person, index) => {
    const safety = safetyView(s, person, entry);
    const review = Boolean(safety?.jobs.length || safety?.notice || safety?.refusing);
    return review || person.raiseAsk || person.leavingForPay || person.retirementDay ? [{ person, index, review, safety }] : [];
  });
  const fit = crew.filter(({ isFit }) => isFit).length;
  const minCrew = ship.minCrew ?? 1;
  const owed = crew.reduce((sum, person) => sum + (person.wageArrears?.owed ?? 0), 0);
  const issues = [];
  const impound = impoundBlocker(s, id, ship);
  if (impound) issues.push(issue('urgent', impound));
  else if (entry?.rescue) issues.push(issue(entry.rescue.tenderDay || entry.rescue.helperId ? 'watch' : 'urgent', status.text));
  else if (status.code === 'stuck') issues.push(issue(docked && (!ship.captain || fit < minCrew) ? 'decision' : 'urgent', status.text));
  else if (fit < minCrew) issues.push(issue('decision', `Needs ${minCrew} fit crew. ${fit} available.`));
  else if (!ship.captain) issues.push(issue('decision', 'Appoint a captain.'));
  const fuel = ship.fuel + (!entry && s.getExpeditionFuelCargo() ? s.uncharted.reserve : 0);
  if (plan && !entry?.rescue && fuel < plan.daysRemaining * view.getDailyFuelBurn())
    issues.push(issue('urgent', 'Fuel on board is below the remaining voyage burn.'));
  if (plan?.rationRate && Math.min(ship.stores?.food ?? 0, ship.stores?.water ?? 0) < plan.daysRemaining * plan.rationRate)
    issues.push(issue('urgent', 'Food or water is below the remaining voyage requirement.'));
  if (owed) issues.push(issue('urgent', formatTallies(owed) + ' owed in wages aboard.'));
  if (entry && s.fleetTheftRisk(entry)) issues.push(issue('urgent', 'The captain may try to take the ship. Review command authority.'));
  if (offers.length) issues.push(issue('decision', offers.length + (offers.length === 1 ? ' job awaits approval.' : ' jobs await approval.')));
  if (request) issues.push(issue('decision', 'The captain requested a change in authority.'));
  if (crewIssues.length) issues.push(issue('decision', crewIssues.map(({ person }) => person.name).join(', ') + ' · Crew decisions.'));
  const berth = docked ? (entry ? fleetBerth(s, ship) : s.getDockFee(ship.location)) : 0;
  if (docked && !assignment && status.code === 'hold' && operating.days >= 3 && operating.net < 0 && view.dailyWages + berth > 0)
    issues.push(issue('watch', 'Docked at ' + formatTallies(view.dailyWages + berth) + '/day in wages and berth fees.'));
  if (operating.days >= 3 && operating.net < 0 && !operating.income && assignment && !group)
    issues.push(issue('watch', 'Costs are booked with no direct receipts in this period.'));
  const sale = entry ? s.getFleetSaleQuote(entry) : null;
  const hold = entry && !assignment && !entry.rescue && !impound && !serviceBlocker(ship);
  const watch = shipWatch(s, id, ship, entry);
  const activity = status.code === 'yard' ? 'Yard'
    : status.code === 'stuck' || entry?.rescue || impound || docked && (fit < minCrew || !ship.captain) ? 'Blocked'
      : watch.kind === 'waiting' ? 'Waiting' : 'Running';
  const restrictions = crew.flatMap((person) => {
    const boundary = jobBoundary(person);
    if (person.civilDutiesThrough >= s.day) return [`${person.name} agreed to civilian duties through day ${person.civilDutiesThrough}.`];
    return boundary ? [`${person.name} · ${boundary}`] : [];
  });
  return {
    ...unit, group, assignment, status, issues, operating, activity, watch, utilization: utilizationView(ship, s.day),
    sale, hold, offers, crewIssues, restrictions, fit, minCrew, owed,
    radio: entry && !group && !s.comms?.enabled ? radioBlocker(s, ship) : null,
    payroll: view.dailyWages, berth, eta: plan && !entry?.rescue ? s.day + plan.daysRemaining : null,
    at: plan?.to ?? ship.location, docked
  };
}

function decisionQueue(s, ships, issues, requests, colonies, command, resources) {
  const decisions = [];
  const add = (level, title, deadline, consequence, label, target) => decisions.push({
    level, title, deadline, consequence, label, ...target
  });
  if(s.shoreLeave.length){
    const away=leaveView(s),due=away.filter(x=>x.until<=s.day);
    const cost=away.reduce((n,x)=>n+x.pay,0);
    const first=(due.find(x=>x.ships.length)??away.slice().sort((a,b)=>a.until-b.until)[0]);
    add(due.length?'decision':'watch',away.length+' away from watch · '+formatTallies(cost)+'/day',first.until,
      first.person.name+' · '+first.place+'. '+(first.ships.length?'A bunk is available here.':due.length?'Pay continues until a ship collects them.':'Keep a bunk open for their return.'),
      'Check pickups',{anchor:'crew-requests'});
  }
  const w=s.accords?.watch,deal=s.accords?.deal;
  const yard=w&&s.getFleetShip(w.entry)?.ship.yardWork;
  if(yard&&deal&&deal.open<deal.until&&!w.cover&&!s.accords.order)
    add('decision',w.ship+' · in the yard until day '+yard.readyDay,pickupThrough(deal),
      'Use another ship or hire a carrier for this collection.','Review cover',{tab:'market',anchor:'accord-desk'});
  const lost=lostLane(s);
  if(lost&&s.fleet.length)add('decision','Buyer switched carriers',s.accords.lines[lost].award,
    'Assign a free captain to find local work or choose another agreement.','Find replacement work',{tab:'market',anchor:'accord-desk'});
  if(w?.recovery&&!s.getFleetShip(w.entry)?.ship.travelPlan){
    const q=recoveryView(s),job=q?.offer;
    if(q)add('decision',w.ship+' · '+(job?'Replacement '+job.contract.type+' → '+short(job.plan.to):w.pair?'Return reserved':'Route lost'),
      job?s.day:w.pair?.due??w.recovery.until,job?(job.pair?formatTallies(job.pairedNet)+' expected round trip. ':formatTallies(job.net)+' expected one way. ')+(q.automatic?'Captain authorized to book at next check.':'Approval required.'):
      q.issue+' '+formatTallies(q.daily)+' per day at berth.',job?'Review job':'Review search',{tab:'market',anchor:'accord-desk'});
  }
  const lane=supplyReview(s);
  if(lane?.alert)add('decision',s.accords.watch.ship+' · '+lane.title,lane.deadline,
    lane.advice+' '+formatTallies(lane.daily)+' per day at berth.','Review agreement',{tab:'market',anchor:'accord-desk'});
  for (const entry of issues) {
    add(entry.level, entry.text, entry.deadline ?? null, entry.consequence, entry.label, { tab: entry.tab, anchor: entry.anchor });
  }
  const remoteSite=port=>s.comms?.enabled&&s.outposts.projects[port]?.colony?.opened&&
    (s.ship.travelPlan||s.ship.location!==port||s.ship.compartments.bridge<25);
  for (const site of resources.sites) {
    if(remoteSite(site.port))continue;
    const stopped=site.machines.filter(m=>m.running && m.short.length && m.next<=s.day);
    if (stopped.length || site.gaps.length || site.foundryShort)
      add(stopped.length?'decision':'watch',short(site.port)+' · '+(stopped.length?'Production short of inputs':'Reserve shortfall'),
        null,stopped.length?stopped.map(m=>m.label).join(', ')+' needs supplies.':'Review committed deliveries before exporting more.',
        'Inspect stock',{anchor:'hq-stock-'+site.port});
  }
  for (const row of resources.claims) {
    if (row.available && resources.sites.some(site=>site.gaps.some(g=>g.good==='metals')))
      add('watch',ORE_FIELDS[row.id].name+' · '+row.available+' metals ready',null,
        'A company site needs metals. Delivery still requires a carrier.','Plan shipment',{anchor:'hq-works-'+row.id});
  }
  for (const [id,c] of Object.entries(s.mining.claims)) {
    if (!c.assignment || !c.orders.waiting) continue;
    const e=s.getFleetShip(c.assignment.shipId);
    if (!e) continue;
    add('decision',e.ship.name+' · '+ORE_FIELDS[id].name+' on hold',null,
      c.orders.waiting+' Payroll continues.', 'Review mining orders',{anchor:'hq-mine-'+id});
  }
  for (const call of s.getFleetReliefView()) {
    if (call.tenderDay || call.helper) continue;
    add('urgent', `${call.ship} needs ${call.units} fuel`, call.due, 'If relief is late, the captain may buy an emergency tender at a higher rate.',
      'Choose fuel relief', { anchor: 'hq-relief' });
  }
  for (const call of s.getFleetCombatAlerts()) {
    if (call.helped || call.assistance && !call.assistance.redirected) continue;
    add('urgent', `${call.name} under fire`, call.deadline, 'The engagement can end before relief arrives.',
      'Review responders', { anchor: 'hq-radio' });
  }
  for (const call of s.getPublicDistressView()) {
    if (call.outcome || call.assistance && !call.assistance.redirected) continue;
    add('decision', `${call.ship} sent a distress call`, call.deadline, 'The rescue window closes and the local standing gain is lost.',
      'Review the call', { anchor: 'hq-radio' });
  }
  for (const item of s.getShipRecoveryView()) {
    if (!item.outcome) add('decision', `${item.name} is missing`, item.expires, 'The trail goes cold if no recovery is made.',
      'Open recovery case', { anchor: 'hq-recovery' });
  }
  for (const request of requests) {
    add('decision', `${request.ship} requests a change in authority`, request.expires, 'The captain will continue under existing orders if the request expires.',
      'Review authority', { anchor: 'hq-requests' });
  }
  for (const group of command.groups) {
    if (!group.requestedOffers.length) continue;
    add('decision', `${group.name} is waiting for a contract order`, null, 'The commander will hold for your approval.',
      'Review fleet work', { anchor: 'hq-command-' + group.id });
  }
  for (const row of ships) {
    const { id, ship, entry } = row;
    const mine=s.getMiningAssignment(id);
    if (mine && !s.isMiningEscort(id) && row.operating.days===OPERATING_DAYS && row.operating.net<0 && !s.mining.claims[mine].orders.waiting) {
      add('watch',ship.name+' · losing money over '+OPERATING_DAYS+' days',null,
        formatTallies(-row.operating.net)+' more spent than received. Check the buyer, standby costs and other work.',
        'Compare buyers',{anchor:'hq-mine-'+mine});
    }
    const anchor = 'hq-ship-' + id;
    if (entry?.mill && entry.orders.hold)
      add('decision',ship.name+' · processing paused',null,entry.mill.note+' Wages and fees continue.',
        'Review standing orders',{tab:'fleet'});
    if (row.offers.length) {
      const expires = Math.min(...row.offers.map(({ contract }) => contract.expiryDay));
      add('decision', `${ship.name} has ${row.offers.length} ${row.offers.length === 1 ? 'job' : 'jobs'} awaiting approval`, expires,
        'The earliest offer expires and the ship keeps waiting for orders.', 'Review jobs and crew', { anchor: 'hq-jobs-' + id });
    }
    for (const { person, safety } of row.crewIssues) {
      if (person.retirementDay) {
        const deputy = entry?.successor ?? (id === FLAGSHIP
          ? s.company.crew.find((mate) => mate.personnelId === s.flagshipDeputy)?.name : null);
        add('decision', `${person.name} plans to retire`, person.retirementDay,
          ship.captain === person ? (deputy ? `${deputy} is the named successor and must be fit at handover.`
            : 'Name a deputy or the ship will look for an available replacement.') : 'Plan for one fewer hand at the next staffed port.',
          'Open personnel', { tab: 'crew' });
      }
      if (safety?.jobs.length || safety?.notice || safety?.refusing) {
        const deadlines = [...(safety.jobs ?? []).map((job) => job.day + REVIEW_DAYS), safety.notice].filter(Number.isSafeInteger);
        add(safety.notice ? 'urgent' : 'decision', `${person.name} aboard ${ship.name}`, deadlines.length ? Math.min(...deadlines) : null,
          safety.notice ? 'They can leave at the next eligible berth after notice.' : safety.jobs.length
            ? 'Ignoring the debrief costs loyalty. Repeated pressure can lead to refusals.'
            : 'They are refusing risky work until strain eases or the assignment changes.',
          'Review crew options', { anchor: 'hq-crew-' + id });
      }
      if (person.raiseAsk) add('decision', `${person.name} requested a raise`, person.raiseAsk.day + GROWTH_RULES.raiseAnswerDays,
        'An unanswered request is treated as a refusal.', 'Review pay request', { anchor: 'hq-crew-' + id });
    }
    const action = row.issues.find(({ text, level }) => level !== 'watch' && !/Crew decisions|job awaits|jobs await|requested a change|owed in wages/.test(text));
    if (action && !entry?.rescue && !row.group?.run?.contact?.fight)
      add(action.level, `${ship.name} · ${action.text}`, null, 'The ship may be unable to complete its orders or take new work.',
        'Review ship', { anchor });
    else if (entry && !mine && !row.group && !row.assignment && !row.offers.length &&
        row.operating.days === OPERATING_DAYS && row.operating.net < 0 && !entry.orders.hold && !ship.laidUp)
      add('watch', ship.name + ' · independent work lost ' + formatTallies(-row.operating.net), null,
        'Last 28 days of ship accounts. Review job focus, broker fees and wages before adding another hull.',
        'Review work orders', { anchor });
    else if (row.activity === 'Waiting' && (row.operating.net < 0 || entry?.orders.hold && row.payroll > 0) && !row.offers.length && !row.assignment)
      add('watch', `${ship.name} is waiting`, null, `${formatTallies(row.payroll + row.berth)} per day in pay and berth costs.`,
        'Review idle ship', { anchor });
  }
  for (const site of colonies?.sites ?? []) {
    const project = s.outposts.projects[site.id];
    if(remoteSite(site.id))continue;
    const anchor = 'hq-colony-' + site.id;
    const siteForecast = site.projected.projected;
    const riskDays=siteForecast?.week?.filter(row=>!row.online)??[];
    const orbitWarning=riskDays.length&&(!s.comms.enabled||!s.ship.travelPlan&&s.ship.location===site.id)?
      riskDays.length+' of the next 7 days offline. First constraint · '+riskDays[0].cause+'. Check the supply schedule.':'';
    const risks = Object.entries(siteForecast?.shortages ?? {});
    if (siteForecast?.fuel) risks.push(['fuel', siteForecast.fuel]);
    const earliest = risks.sort((a, b) => a[1] - b[1])[0];
    if (earliest) {
      const [good, deadline] = earliest;
      const label = good === 'fuel' ? 'fuel drums' : GOODS[good].short.toLowerCase();
      const consequence = good === 'fuel' ? 'The shuttle can stop moving supplies from orbit to the surface.'
        : good === 'parts' || good === 'metals' ? 'Habitat maintenance can slip.' : 'Resident health can fall.';
      add(deadline - s.day <= 3 ? 'urgent' : 'decision', `${site.name} may run short of ${label}`, deadline,
        consequence+(orbitWarning?' '+orbitWarning:''), 'Review stock and routes', { anchor });
    }else if(orbitWarning)
      add(riskDays[0].day-s.day<=2?'urgent':'decision',site.name+' · orbital service at risk',riskDays[0].day,
        orbitWarning,'Review supply',{anchor});
    const raid=project.station?.threat;
    const st=project.station;
    if(st?.opened && (st.staff<36 || st.morale<=30)){
      const understaffed=st.staff<36;
      const review=s.day+7-(s.day-st.opened)%7;
      const action=st.morale<=30
        ?'Restore supplies and ease shifts to raise morale above 30. Workers can leave at the weekly review.'
        :'Hire station workers to restore machine shop production.';
      add('urgent',site.name+' · '+(understaffed?'Station understaffed':'Workers may resign'),
        understaffed?s.day:review,st.staff? action:'Guard repairs stopped. '+action,'Review station staffing',{anchor});
    }
    if (raid) add('urgent',site.name+' · '+raid.rival+' approaching',raid.due,
      'Strength '+raid.strength+'. Check the station watch and local relief offers.', 'Review station',{anchor});
    if (site.arrears) add('urgent', `${site.name} owes ${formatTallies(site.arrears)} in upkeep`, s.day,
      'The orbital depot stays offline while the bill is unpaid.', 'Review upkeep', { anchor });
    for (const incident of incidentView(project)?.active ?? []) {
      add('urgent', `${site.name} · ${incident.label}`, incident.overdue ? s.day : incident.due,
        incident.slot === 'local' ? 'An unresolved failure can disrupt production or resident services.' : 'Late relief can cost local standing and harm services.',
        'Review colony incident', { anchor });
    }
  }
  // The remote decision uses the newest report by issue date, not arrival order.
  for(const p of Object.values(s.outposts.projects)){
    if(!p.colony?.opened)continue;
    const local=!remoteSite(p.port);
    const c=p.colony,history=c.reviews?.[0],net=accountsView(p,s.day).net;
    const mail=s.cabin.letters.filter(m=>m.kind==='Colony'&&m.source===p.port).sort((a,b)=>b.sent-a.sent)[0];
    const risk=c.population<=1||c.approval<=30||c.shortages.length||!p.online;
    if(local?!risk&&net>=0:!mail?.alert)continue;
    const summary=local?c.population+(c.population===1?' resident · ':' residents · ')+c.approval+'% approval · '+formatTallies(net)+' operating result. '+(history?weeklyReview(history):'Review supplies and admissions.'):
      'Reported day '+Math.floor(mail.sent/1440)+' · '+mail.message;
    add((local?risk:mail.urgent)?'urgent':'decision',
      short(p.port)+' · settlement needs review',null,summary,'Review residents',{anchor:'residents-'+p.port});
  }
  const rank = { urgent: 0, decision: 1, watch: 2 };
  return decisions.sort((a, b) => rank[a.level] - rank[b.level] || (a.deadline ?? Infinity) - (b.deadline ?? Infinity)
    || a.title.localeCompare(b.title));
}

export function headquartersView(s) {
  const horizon = Math.max(7, s.cashReserveDays);
  const cash = cashProjection(s, horizon);
  const lease = s.companyHq.active;
  const ready = s.shipOrder && s.shipOrder.readyDay <= s.day ? s.shipOrder : null;
  const requests = s.getCaptainRequests();
  const requestByShip = new Map(requests.map((request) => [request.id, request]));
  const ships = [
    { id: FLAGSHIP, ship: s.ship, crew: s.company.crew, entry: null },
    ...s.fleet.map((entry) => ({ id: entry.id, ship: entry.ship, crew: entry.crew, entry }))
  ].map((unit) => summarizeShip(s, unit, requestByShip));
  const formations = s.fleetCommand.groups.map((group) => ({ id: group.id, name: group.name, operating: operatingView(group, s.day) }))
    .filter(({ operating }) => operating.income > 0);
  const issues = [];
  if (inDefault(s)) issues.push({ ...issue('urgent', 'Company loan is in default.'), tab: 'finances', deadline: s.loan.nextDueDay,
    consequence: 'New financing is suspended and registered ports may impound a hull.', label: 'Review loan' });
  if (cash.earliestGap) issues.push({ ...issue('urgent', 'Cash forecast falls short'), tab: 'finances', deadline: cash.earliestGap,
    consequence: 'Fixed bills exceed company cash if no further receipts arrive.', label: 'Review finances' });
  const wages = s.getWageArrears().total;
  if (wages) issues.push({ ...issue('urgent', formatTallies(wages) + ' in outstanding wage claims'), tab: 'finances', deadline: s.day,
    consequence: 'Crew may resign or lose confidence in command.', label: 'Review wage claims' });
  if (lease?.arrears) issues.push({ ...issue('urgent', formatTallies(lease.arrears) + ' in overdue office rent'), anchor: 'hq-office', deadline: s.day,
    consequence: 'Shore staff can lose access to their office.', label: 'Review office rent' });
  if (s.development.arrears) issues.push({ ...issue('urgent', formatTallies(s.development.arrears) + ' in station maintenance arrears'), anchor: 'hq-project',
    deadline: s.day, consequence: 'Station services can go offline.', label: 'Review company project' });
  if (ready) issues.push({ ...issue('decision', ready.name + ' is ready at ' + short(ready.yard)), tab: 'shipyard',
    consequence: 'The ship stays in the yard until you take delivery.', label: 'Review delivery' });
  const orders = ships.filter(({ issues: current }) => current.length);
  const watching = new Set(orders.filter(({ issues: current }) => current.some(({ level }) => level === 'urgent')).map(({ id }) => id));
  const queue = [...orders.filter(({ id }) => watching.has(id)), ...orders.filter(({ id }) => !watching.has(id))];
  const colonies = Object.keys(s.outposts.projects).length ? s.getColonySupplyView() : null;
  const command = s.getFleetCommandView();
  const mines=Object.keys(s.mining.claims).flatMap(id=>{
    const status=orderStatus(s,id);
    if (!status) return [];
    const {entry}=status;
    return [{...status,id,name:ORE_FIELDS[id].name,assignment:s.mining.claims[id].assignment,
      options:careerOptions(s,id,entry),operating:operatingView(entry.ship,s.day)}];
  }).sort((a,b)=>Number(Boolean(b.orders.waiting))-Number(Boolean(a.orders.waiting)));
  const month=cashProjection(s,30);
  const fixed=key=>month.rows.reduce((n,row)=>n+(row[key]??0),0);
  const monthly={cash:month.closingCash,gap:month.earliestGap,wages:fixed('wages'),dock:fixed('dockFees'),
    loan:fixed('loan'),sites:fixed('rent')+fixed('station'),total:month.total};
  const resources=resourceDesk(s);
  return { resources,mines,monthly,horizon, cash, ships, formations, issues, queue, requests, colonies, command, work: workAccountsView(s),
    decisions: decisionQueue(s, ships, issues, requests, colonies, command, resources), window: OPERATING_DAYS,
    clockStart: Math.max(1, s.day - OPERATING_DAYS + 1) };
}
