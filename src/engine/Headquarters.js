import { FLEET_JOBS } from '../data/fleetCommand.js';
import { ORE_FIELDS } from '../data/mining.js';
import { systemById } from '../data/systems.js';
import { CINDER_CHAIN } from '../data/supplyChain.js';
import { formatTallies } from '../currency.js';
import { cashProjection } from './CashPlan.js';
import { fleetBerth, serviceBlocker } from './HullLifecycle.js';
import { safetyView } from './CrewSafety.js';
import { fleetAssignment } from './Demand.js';
import { FLAGSHIP } from './FleetCommand.js';
import { impoundBlocker, inDefault } from './DebtRecovery.js';
import { operatingView, OPERATING_DAYS } from './OperatingAccounts.js';
import { routeAssignment } from './ServiceRoutes.js';
import { onOreRoute } from './SupplyChain.js';

const short = (port) => systemById[port].short;
const issue = (level, text) => ({ level, text });

function assignmentOf(s, unit, group) {
  if (group) return group.name;
  if (!unit.entry) return null;
  const { id, entry } = unit;
  const earned = fleetAssignment(s, entry);
  const field = s.getMiningAssignment(id);
  if (earned) return 'Standing freight · ' + short(earned.from) + ' → ' + short(earned.to);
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

function shipStatus(s, { ship, entry }, group) {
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
    return review || person.raiseAsk || person.leavingForPay ? [{ person, index, review }] : [];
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
  return {
    ...unit, group, assignment, status, issues, operating, sale, hold, offers, crewIssues, fit, minCrew, owed,
    payroll: view.dailyWages, berth, eta: plan && !entry?.rescue ? s.day + plan.daysRemaining : null,
    at: plan?.to ?? ship.location, docked
  };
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
  if (inDefault(s)) issues.push({ ...issue('urgent', 'Company loan is in default.'), tab: 'finances' });
  if (cash.earliestGap) issues.push({ ...issue('urgent', `Without new receipts, fixed bills exceed cash on day ${cash.earliestGap}.`), tab: 'finances' });
  const wages = s.getWageArrears().total;
  if (wages) issues.push({ ...issue('urgent', formatTallies(wages) + ' in outstanding company wage claims.'), tab: 'finances' });
  if (lease?.arrears) issues.push({ ...issue('urgent', formatTallies(lease.arrears) + ' in overdue office rent.'), anchor: 'hq-office' });
  if (s.development.arrears) issues.push({ ...issue('urgent', formatTallies(s.development.arrears) + ' in station maintenance arrears.'), anchor: 'hq-project' });
  if (ready) issues.push({ ...issue('decision', ready.name + ' is ready for delivery at ' + short(ready.yard) + '.'), tab: 'shipyard' });
  const orders = ships.filter(({ issues: current }) => current.length);
  const watching = new Set(orders.filter(({ issues: current }) => current.some(({ level }) => level === 'urgent')).map(({ id }) => id));
  const queue = [...orders.filter(({ id }) => watching.has(id)), ...orders.filter(({ id }) => !watching.has(id))];
  return { horizon, cash, ships, formations, issues, queue, requests, window: OPERATING_DAYS,
    clockStart: Math.max(1, s.day - OPERATING_DAYS + 1) };
}
