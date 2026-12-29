import { deadlineAlert } from './Solvency.js';
import { systemById } from '../data/systems.js';
import { reserveBalance } from './CashPlan.js';
import { specialistOf } from '../data/robotics.js';

export const DAYS_PER_YEAR = 365;
export const SCHEDULE_LENGTHS = [30, 90, DAYS_PER_YEAR];
export const ORBITAL_YEAR = 6;
export const SETTLEMENT_YEAR = 20;
export const STATION_WATCH_DAYS = 180;

export function careerDate(day) {
  const elapsed = Math.max(0, day - 1);
  return { year: Math.floor(elapsed / DAYS_PER_YEAR) + 1, dayOfYear: elapsed % DAYS_PER_YEAR + 1 };
}

export const careerDateLabel = (day) => {
  const { year, dayOfYear } = careerDate(day);
  return `Year ${year}, day ${dayOfYear}`;
};

export function loadScheduleReview(raw, today) {
  if (!raw || !Number.isSafeInteger(raw.start) || !Number.isSafeInteger(raw.end) || raw.start < 1 || raw.end > today
    || !SCHEDULE_LENGTHS.includes(raw.requested) || raw.end <= raw.start || raw.end - raw.start > raw.requested
    || ![raw.cashChange, raw.receipts, raw.expenses].every(Number.isSafeInteger) || typeof raw.stop !== 'string') return null;
  return { start: raw.start, end: raw.end, requested: raw.requested, cashChange: raw.cashChange, receipts: raw.receipts,
    expenses: raw.expenses, stop: raw.stop.slice(0, 280) };
}

export function orbitalPermit(s) {
  if (s.campaignPace !== 'long' || s.day >= ORBITAL_YEAR * DAYS_PER_YEAR + 1) return null;
  return `Orbital construction licence opens in year ${ORBITAL_YEAR + 1} (campaign day ${ORBITAL_YEAR * DAYS_PER_YEAR + 1}).`;
}

export function settlementPermit(s, project) {
  if (s.campaignPace !== 'long' || project.colony?.opened) return null;
  const date = SETTLEMENT_YEAR * DAYS_PER_YEAR + 1;
  if (s.day < date) return `Permanent settlement licence opens in year ${SETTLEMENT_YEAR + 1} (campaign day ${date}).`;
  const days = Math.max(0, STATION_WATCH_DAYS - (project.station?.operatingDays ?? 0));
  if (days) return `Prove the orbital supply line for ${days} more fully supplied operating day${days === 1 ? '' : 's'} before landing settlers.`;
  return null;
}

const noticeDays = 90;

const unansweredFights = (s) => s.getFleetCombatAlerts().filter((call) => !call.helped && (!call.assistance || call.assistance.redirected));
const canLand = (s, project) => Boolean(project.colony?.built && !project.colony.opened && !project.colony.landing && !settlementPermit(s, project));

function startingAge(person) {
  let hash = 0;
  for (const char of person.name) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  if (person.isFounder) return 33;
  if (person.isPartner) return 31;
  if (/veteran|retired|navy/i.test(person.archetype ?? '')) return 45 + hash % 9;
  return 24 + hash % 17;
}

export function enrollCareer(person, today) {
  const born = person.bornDay;
  if (!Number.isSafeInteger(born) || born > today - 18 * DAYS_PER_YEAR || born < -100 * DAYS_PER_YEAR) {
    person.bornDay = today - startingAge(person) * DAYS_PER_YEAR;
  }
}

function lifeCycleApplies(person) {
  return !person.isFounder && !person.isPartner && specialistOf(person)?.identity !== 'Android';
}

export function careerAge(s, person) {
  const born = person.bornDay;
  const age = Number.isSafeInteger(born) ? Math.floor((s.day - born) / DAYS_PER_YEAR) : startingAge(person);
  const retirement = lifeCycleApplies(person) && Number.isSafeInteger(born) && s.campaignPace === 'long'
    ? born + (63 + Math.abs(born) % 5) * DAYS_PER_YEAR : null;
  return { age, retirement, notice: retirement !== null && retirement - s.day <= noticeDays };
}

export function retirementDue(person, day) {
  return Number.isSafeInteger(person.retirementDay) && person.retirementDay <= day;
}

export function reviewRetirement(s, person) {
  const { notice, retirement } = careerAge(s, person);
  if (!notice || person.retirementDay === retirement) return;
  person.retirementDay = retirement;
  s.log(`${person.name} plans to retire at age ${Math.floor((retirement - person.bornDay) / DAYS_PER_YEAR)}, at a staffed port from day ${retirement}.`);
}

function changesToWatch(s) {
  const people = [...s.company.crew, ...s.fleet.flatMap(({ crew }) => crew), ...(s.officeRoster()?.crew ?? []),...(s.planetaryStaff?.()??[])];
  const posts = [['flagship', s.ship], ...s.fleet.map(({ id, ship }) => [id, ship])];
  return {
    notices: new Set(people.filter(({ retirementDay }) => retirementDay).map((person) => person)),
    commands: new Map(posts.map(([id, ship]) => [id, ship.captain])),
    recovery: s.debtRecovery.opened, balance: s.company.cash,
    relief: new Set(s.fleet.filter(({ rescue }) => rescue).map(({ id }) => id)),
    fights: new Set(unansweredFights(s).map(({ id }) => id)),
    routes: new Set(Object.entries(s.demand).filter(([, lane]) => lane.competition.owner === 'company').map(([id]) => id)),
    contests: new Set(s.getContestedRenewals().map(({ id, expiry }) => id + ':' + expiry)),
    circuits: Object.keys(s.freightCircuits).filter((id) => s.freightCircuits[id].active),
    bounties: new Set(Object.values(s.pirateProtection.posts).filter(({ offer }) => offer).map(({ route, offer }) => route + ':' + offer.due)),
    losses: s.stats.destroyedShips ?? 0,
    defections: s.stats.bountyDefections ?? 0,
    station: new Map(Object.values(s.outposts.projects).map((project) => [project.port, { online: project.online,
      raid: project.station?.threat?.due, incident: project.incidents?.local, opened: project.station?.opened, landed: project.colony?.opened, canLand: canLand(s, project),
      shortages: new Set(project.colony?.shortages ?? []) }])),
    serviceLoss: s.serviceBook.lastTerm?.outcome === 'lost' ? s.serviceBook.lastTerm.day : null,
    renew: s.serviceBook.renewal
  };
}

// Advancing a season runs the ordinary daily simulation. Stop on new decisions,
// not reminders that were already open when the owner authorized the wait.
const watchJobs = {
  freight: ['Freight','Passenger','Emergency Delivery','Courier'],
  survey: ['Survey','Scouting','Prospecting'],
  security: ['Patrol','Escort','Bounty Hunt','Pirate Hunt']
};

export function watchQuote(s, role) {
  if (s.comeback?.ashore) return {issue:'Take command of a ship first.'};
  if (!Object.hasOwn(watchJobs,role)) return {issue:'Choose a watch.'};
  if (s.ship.travelPlan || s.ship.activeContract || s.taskFleetFor('flagship') || s.course || s.mining.hand)
    return {issue:'Finish existing orders and release the flagship from formation first.'};
  if (s.pendingEvent || s.pendingFleetCall || s.pendingCombat || s.isOver || s.status === 'won') return {issue:'Review the open decision first.'};
  if (s.getWageArrears().total || s.debtRecovery.opened)
    return {issue:'Watch paused. Pay overdue crew and clear default.'};
  if (s.ship.yardWork) return {issue:'Wait for the yard to release the ship.'};
  if (s.currentSystem.wild) return {issue:'Return to a staffed port before starting a watch.'};
  if (!s.ship.captain) return {issue:'Assign a flagship captain in Crew before starting a watch.'};
  const fit = s.activeCrew().length;
  if (fit < s.ship.minCrew) {
    return {issue:`Need ${s.ship.minCrew} fit crew to launch. Only ${fit} available. Hire, transfer or treat ${s.ship.minCrew - fit} more in Crew.`};
  }
  const options = [];
  const reserve = Math.max(reserveBalance(s), 7 * (s.dailyWages + s.fleetWages + s.officeDailyCosts));
  const scope = { freight: 'INDUSTRIAL', survey: 'SENSORS', security: 'WEAPONS' }[role];
  const repair = s.captainRepair(60, s.company.cash - reserve, [scope]);
  if (repair) {
    if (!repair.points) return {issue:repair.label + ' needed. No repair funds above the reserve.'};
    return {repair, days:repair.days};
  }
  for (const job of [...s.contractBoard.contracts,...s.getCommissionOffers()]) {
    if (!watchJobs[role].includes(job.type) || systemById[job.destination]?.region !== s.currentSystem.region) continue;
    const lead = s.recommendLead(job).name;
    const q = s.getContractQuote({...job, jobLead:lead});
    if (q.illegal || q.chance < 70 || (q.blocker && !/^Needs [0-9]+ fuel, have/.test(q.blocker))) continue;
    // Long voyages buy the full reserve inside launch. Only short legs need manual fuel.
    const topUp = q.provisions ? 0 : s.fuelPurchase(q.fuel).units;
    const cost = q.wages + q.fuelCost + q.toll + q.provisionCost + q.robotCost + q.outcomes.expectedFines;
    const margin = q.expected - cost;
    if (q.fuel > s.getFuelCapacity() || margin < 250*q.days) continue;
    const trip = s.roundTripCash(job, q);
    if (trip.beforeSettlement < reserve || s.company.cash - trip.departure.cost - q.toll - q.provisionCost < reserve) continue;
    options.push({job, lead, topUp, margin, days:q.days, chance:q.chance});
  }
  return options.sort((a,b)=>b.margin/b.days-a.margin/a.days)[0] ??
    {issue:'No local job clears the odds, margin and cash reserve. Review the board or change ports.'};
}

// One explicit order lasts only until the review or next interruption.
export function runSchedule(s, count, role = null) {
  if (!SCHEDULE_LENGTHS.includes(count)) return s.say('Choose 30, 90 or 365 days.', false);
  if (role && (!Object.hasOwn(watchJobs,role) || count > 90)) return s.say('Choose a 30 or 90 day watch.', false);
  const start = s.day;
  let dispatched = 0;
  const wreckReady = s.derelictReadyForLaunch;
  const before = changesToWatch(s);
  const ledger = { ...s.stats.lifetime };
  s.lastMessage = '';
  const risk = () => {
    if ((s.stats.destroyedShips ?? 0) > before.losses) return 'Ship destroyed. Check Crew emergencies now for pod signals.';
    if (s.pendingCombat || s.pendingFleetCall || s.hasBlockingEvent) return 'A decision needs your attention.';
    if (!wreckReady && s.derelictReadyForLaunch) return 'The Petrel is ready to fly. Open the Derelict tab.';
    if (s.isOver || s.status === 'won') return s.lastMessage || 'The company reached a career outcome.';
    const deadline=deadlineAlert(s);
    if(deadline)return deadline;
    if (s.debtRecovery.opened && s.debtRecovery.opened !== before.recovery) return 'The lender opened a recovery case.';
    if (s.company.cash < 0 && before.balance >= 0) return 'Cash went negative. Review your operating costs.';
    const fight = unansweredFights(s).find(({ id }) => !before.fights.has(id));
    if (fight) return `${fight.name} is under fire. Review the distress call in HQ.`;
    if ((s.stats.bountyDefections ?? 0) > before.defections) return 'A commander surrendered a hull for a bounty. Check Fleet and ship recovery.';
    const bounty = Object.values(s.pirateProtection.posts).find(({ route, offer }) => offer && !before.bounties.has(route + ':' + offer.due));
    if (bounty) return `A faction offered ${bounty.offer.name} a bounty for turning in your ship. Review the deadline in Fleet.`;
    for (const { id, ship, rescue } of s.fleet) {
      if (rescue && !before.relief.has(id)) return `${ship.name} called for fuel relief.`;
      if (before.commands.get(id) && !ship.captain) return `${ship.name} needs a captain.`;
    }
    for (const id of before.routes) {
      if (s.demand[id].competition.owner !== 'company') return s.demand[id].competition.update?.text ?? 'A regular route was lost.';
    }
    const contested = s.getContestedRenewals().find(({ id, expiry }) => !before.contests.has(id + ':' + expiry));
    if (contested) return `${contested.name} is challenging your ${contested.lane} route. Review the bid on the chart.`;
    const circuit = before.circuits.find((id) => !s.freightCircuits[id].active);
    if (circuit) return 'A multi-port freight circuit settled. Review the receipt and reassign the ship.';
    if (s.serviceBook.lastTerm?.outcome === 'lost' && s.serviceBook.lastTerm.day !== before.serviceLoss) return 'The Arclight sailing commitment was lost.';
    if (before.renew && !s.serviceBook.renewal) return s.serviceBook.renewalReport?.text ?? 'The route renewal order expired.';
    const people = [...s.company.crew, ...s.fleet.flatMap(({ crew }) => crew), ...(s.officeRoster()?.crew ?? []),...(s.planetaryStaff?.()??[])];
    const notice = people.find((person) => person.retirementDay && !before.notices.has(person));
    if (notice) return `${notice.name} gave retirement notice. Review succession in HQ.`;
    for (const project of Object.values(s.outposts.projects)) {
      const old = before.station.get(project.port);
      if (!old) continue;
      const threat=project.station?.threat;
      if (threat && threat.due!==old.raid) return threat.rival+' is approaching your station on day '+threat.due+'. Check the watch and local relief offers.';
      if (!old.landed && project.colony?.opened) return 'The founding party reached the surface.';
      if (!old.canLand && canLand(s, project)) return 'The orbital watch qualified this site for settlement. Check founding supplies.';
      if (!old.opened && project.station?.opened) return 'The orbital station has opened.';
      if (old.online && !project.online) return 'An orbital depot went on standby. Review its supplies and bills.';
      if (project.colony?.shortages.some((good) => !old.shortages.has(good))) return 'A surface colony is short on supplies. Review HQ logistics.';
      if (!old.incident && project.incidents?.local) return 'A frontier incident needs attention.';
    }
    return null;
  };
  let stop = null;
  for (let i = 0; i < count && s.canAdvance(); i += 1) {
    if (role && !s.ship.yardWork && (!s.ship.travelPlan || !dispatched)) {
      const quote = watchQuote(s, role);
      if (quote.issue) { stop = quote.issue; break; }
      if (quote.repair) {
        const booked = s.repairShip(quote.repair.scope, quote.repair.cost);
        if (!booked.ok) { stop = booked.message; break; }
        s.recordCaptainRepair(quote.repair.cost);
      } else {
        if (quote.topUp) {
          const result = s.refuel(quote.topUp);
          if (!result.ok) { stop = result.message; break; }
        }
        const order = s.acceptContract(quote.job.id, null, false, quote.lead);
        if (!order.ok) { stop = order.message; break; }
        dispatched++;
      }
    }
    const travelling = Boolean(s.ship.travelPlan);
    s.advanceDay();
    stop = risk() ?? (role && (s.pendingEvent || s.pendingReport || s.getWageArrears().total)
      ? 'Review the ship and incoming reports.' : null) ?? (!role && travelling && !s.ship.travelPlan ? 'Your flagship reached port.' : null);
    if (stop) break;
  }
  const elapsed = s.day - start;
  stop ??= elapsed ? 'Scheduled review reached.' : 'Resolve the open decision first.';
  if (role) stop = 'Flagship ' + role + ' watch · ' + dispatched + ' accepted. ' + stop;
  if (elapsed) {
    const delta = (key) => (s.stats.lifetime[key] ?? 0) - (ledger[key] ?? 0);
    s.scheduleReview = { start, end: s.day, requested: count, cashChange: s.company.cash - before.balance, receipts: delta('income') + delta('tradeSell'),
      expenses: ['wages', 'fuel', 'repair', 'loan', 'fees', 'otherExpense', 'tradeBuy'].reduce((total, key) => total + delta(key), 0), stop };
  }
  return s.say(`${careerDateLabel(s.day)} · ${elapsed} day${elapsed === 1 ? '' : 's'} advanced. ${stop}`, elapsed > 0);
}
