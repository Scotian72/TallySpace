import { ARTICLES } from '../data/partnership.js';
import { supportCost } from './Quartermaster.js';
import { serviceBill } from './Solvency.js';
import { salaries } from './PlanetaryOffice.js';
import * as Civic from './CivicLife.js';
import * as Watches from './ShipCompanies.js';
import { HQ_RULES } from '../data/companyHq.js';
import { COMPANY_SITE } from '../data/companyDevelopment.js';
import { OUTPOST_RULES } from '../data/frontierOutpost.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { COLONY_RULES } from '../data/frontierColony.js';
import { stationUpkeep } from './CompanyDevelopment.js';
import { coachedDays } from './Academy.js';
import { partyWages } from './Derelict.js';
import { weeklyLoanBill } from './Loan.js';
import { inDefault } from './DebtRecovery.js';
import { fleetBerth } from './HullLifecycle.js';

export const CASH_RESERVE_DAYS = [0, 7, 14];
const loanInterval = 7;

export function cashProjection(s, days = 14) {
  const lease = s.companyHq.active;
  const shoreWages = (lease?.crew ?? []).reduce((sum, person) => sum + s.crewDailyPay(person), 0);
  const wages = Watches.fleetPay(s) + s.dailyWages + s.fleetWages + partyWages(s) + shoreWages + (s.shoreLeave??[]).reduce((sum,l)=>sum+l.pay,0);
  const teacher=lease?.crew.find(c=>c.name===lease.instructor);
  const lessons=(lease?.crew??[]).map(c=>coachedDays(c,teacher));
  const teachingDays = Math.max(0, ...lessons);
  const hasTeachingPay = lease?.instructor && s.officeDailyCosts > shoreWages + Math.round(lease.weeklyRent / HQ_RULES.rentDays);
  const ships = [s.ship, ...s.fleet.map(({ ship }) => ship)].map((ship) => {
    const port = ship.travelPlan?.to ?? ship.location;
    return { dockFrom: s.day + (ship.travelPlan?.daysRemaining ?? 0) + 1,
      fee: ship === s.ship ? s.getDockFee(port) : s.getFleetDockFee(port),
      storedFee: ship.laidUp ? fleetBerth(s, ship) : null, serviceDay: ship.yardWork?.readyDay ?? Infinity };
  });
  let cash = s.company.cash;
  let dueDay = s.loan.nextDueDay;
  let balance = s.loan.balance;
  let rentDay = lease?.nextRent ?? null;
  let arrears = lease?.arrears ?? 0;
  let stationDue = s.development?.due;
  const projects = Object.values(s.outposts?.projects ?? {}).filter(({ opened }) => opened).map((project) => ({
    officials:salaries(project), weekly: Civic.payroll(project).weekly, opened: project.opened, colonyOpened: project.colony?.opened, arrears: project.arrears,
    stationOpening: project.station?.opened ?? (project.station?.started ? project.station.started + STATION_RULES.days : Infinity)
  }));
  let upkeepArrears = s.development?.arrears ?? 0;
  let earliestGap = cash < 0 ? s.day : null;
  let note=s.board?.note?.balance??0;
  let partnerPay=s.board?.salaryDue??0;
  const dailyPay=s.board?.stake?ARTICLES[s.board.pact].salary:0;
  const rows = [];
  for (let day = s.day + 1; day <= s.day + days; day++) {
    let loan = 0;
    let rent = 0;
    let station = 0;
    if (balance > 0 && day >= dueDay) {
      const bill = weeklyLoanBill(balance, s.loan.apr, s.loan.weeklyPayment);
      loan = inDefault(s) ? 0 : bill.payment;
      balance += bill.interest - loan;
      dueDay = day + loanInterval;
    }
    if(note&&day>=s.board.note.next&&(day-s.board.note.next)%7===0){
      const due=Math.min(note,s.board.note.weekly);
      loan+=due;note-=due;
    }
    if (lease && day >= rentDay) {
      rent = lease.weeklyRent + arrears;
      arrears = 0;
      rentDay = day + HQ_RULES.rentDays;
    }
    if (stationDue && day >= stationDue) {
      station = stationUpkeep(s) + upkeepArrears;
      upkeepArrears = 0;
      stationDue += COMPANY_SITE.cycle;
    }
    for (const { weekly, opened, stationOpening, colonyOpened, arrears: siteArrears, officials } of projects) {
      station += officials;
      if (day === s.day + 1) station += siteArrears;
      if (day <= opened || (day - opened) % OUTPOST_RULES.cycle !== 0) continue;
      station += day >= stationOpening ? weekly : OUTPOST_RULES.upkeep;
      if (colonyOpened && day >= colonyOpened) station += COLONY_RULES.upkeep;
    }
    const dockFees = supportCost(s) + ships.reduce((total, ship) => total + (day >= ship.dockFrom
      ? (day < ship.serviceDay ? ship.storedFee ?? ship.fee : ship.fee) : 0), 0);
    partnerPay+=dailyPay;
    const salary=(day-1)%7===0?partnerPay:0;
    partnerPay-=salary;
    const payroll = wages + salary + (hasTeachingPay && day <= s.day + teachingDays ? HQ_RULES.teachingPay : 0);
    const service=serviceBill(s,day);
    cash -= payroll + dockFees + loan + rent + station + service;
    if (cash < 0) earliestGap ??= day;
    rows.push({ day, ...(service?{service}:{}), wages: payroll, dockFees, loan, rent, ...(s.development?.due || projects.length ? { station } : {}), cash });
  }
  return { rows, closingCash: cash, total: s.company.cash - cash, earliestGap };
}

export function reserveBalance(s) {
  return s.cashReserveDays ? cashProjection(s, s.cashReserveDays).total : 0;
}

export function canSpendOnWork(s, cost) {
  return !s.cashReserveDays || cost <= 0 || s.company.cash - cost >= reserveBalance(s);
}
