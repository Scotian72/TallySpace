// The founder survives the loss of command. While ashore the zero-hull
// record is retained for old saves and mission history, never as an asset.
import { lose as loseDispatch } from './StreetWar.js';
import { lose as loseCrate } from './Underworld.js';
import { loseLot } from './BondedTrade.js';
import { BROKER as B } from '../data/comeback.js';
import { COMPANIES, COMPANY_BY_ID } from '../data/companies.js';
import { reservesLastBunk } from './Derelict.js';
import { survivorHireBlocker } from './Characters.js';
import { SKIFF } from '../data/derelict.js';
import { systemById } from '../data/systems.js';
import { DIFFICULTIES } from '../data/rules.js';
import { formatTallies as money } from '../currency.js';
import { bookCaptainPay, returnCaptainBonus } from './CompanyEconomy.js';
import { openNeighbours } from './Reach.js';
import { createLoan, amortizedWeeklyPayment } from './Loan.js';
import { inDefault, clearRecoveryHull, impoundBlocker } from './DebtRecovery.js';
import { withdrawRegistry } from './RecoveryPursuit.js';
import { recordPosting } from './CrewCareer.js';
import { makeCraft } from './Hangar.js';
import { detachLostShip } from './FleetCommand.js';
import { holdUsed } from './Trade.js';

const integer = (v, max = 1e9) => Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0;
const reasons = ['destroyed','surrendered','returned','foreclosed'];
const port = id => Object.hasOwn(systemById, id) && !systemById[id].wild;
const short = id => systemById[id].short;
const note = (s, message) => {
  const b = s.comeback;
  b.notes = ['Day ' + s.day + ' · ' + message, ...b.notes].slice(0, 10);
  s.log(message);
  return message;
};

export function loadCareer(raw, day) {
  const b = { ashore: raw?.ashore === true, reason: reasons.includes(raw?.reason) ? raw.reason : null,
    savings: integer(raw?.savings), paid: integer(raw?.paid), living: integer(raw?.living), jobs: integer(raw?.jobs),
    successes: integer(raw?.successes), rebuilt: integer(raw?.rebuilt), serial: integer(raw?.serial),
    lease: null, job: null, notes: Array.isArray(raw?.notes) ? raw.notes.filter(n=>typeof n==='string').slice(0,10).map(n=>n.slice(0,350)) : [] };
  b.successes = Math.min(b.successes,b.jobs);
  if (!b.ashore && raw?.lease && integer(raw.lease.until, day + B.days)) b.lease = { until: raw.lease.until };
  const j = raw?.job;
  b.heldJobs = Math.min(integer(raw?.heldJobs), b.jobs);
  b.portJobs = Math.min(integer(raw?.portJobs),b.jobs-b.heldJobs);
  if ((b.ashore || typeof j?.registry === 'string') && j && (j.firm === null || Object.hasOwn(COMPANY_BY_ID,j.firm)) &&
      port(j.to) && integer(j.start, day) && integer(j.days, 14) && j.start + j.days > day &&
      integer(j.wage, 1000) && integer(j.chance, 100) && integer(j.bonus, 5000) === j.bonus) {
    b.job = { ...(!b.ashore ? {registry:j.registry, held:j.held !== false} : {}), firm:j.firm, to:j.to, start:j.start, days:j.days, wage:j.wage, chance:j.chance, bonus:j.bonus, pilot:!!j.firm && j.pilot === true };
  }
  return b;
}

export function goAshore(s, reason, from, to) {
  const b = s.comeback, old = s.ship, founder = s.founder;
  const landing = [to, from, old.location, 'hollow-drift'].find(port);
  const rented = !!b.lease;
  b.ashore = true;
  b.reason = reason;
  b.lease = b.job = null;
  clearRecoveryHull(s, 'flagship');
  withdrawRegistry(s);
  detachLostShip(s, 'flagship');
  s.flagshipDeputy = null;
  for (const person of s.company.crew) {
    if (!person.isFounder && !person.isPartner) s.recordCrewDeparture(person, old, 'surrender');
    person.setCaptainStatus(false);
  }
  s.company.crew = s.company.crew.filter(c=>c.isFounder || c.isPartner);
  founder.post = null;
  founder.setCaptainStatus(true);
  old.assignCaptain(founder);
  old.crewCount = s.company.crew.length;
  old.location = landing;
  old.fuel = old.integrity = old.compartments.hull = 0;
  old.hangar = old.yardWork = old.activeContract = old.travelPlan = null;
  old.modules = [];
  delete old.hands;
  delete old.stores;
  s.course = s.selectedContractId = s.pendingEvent = null;
  loseDispatch(s);
  loseCrate(s);
  if(s.market.underworld)s.market.underworld.tip=null;
  if(s.market.broker?.lot)loseLot(s,1);
  s.market.hold = {};
  s.mining.hand = null;
  s.portHoldUntil = 0;
  s.contractBoard.contracts = [];
  s.recruitSystem = null;
  const what = {destroyed:'was destroyed', surrendered:'was surrendered', returned:'went back to the broker', foreclosed:'was repossessed'}[reason];
  return note(s, old.name + ' ' + what + '. ' + founder.name + ' is alive at ' + short(landing) + '.' +
    (rented && reason !== 'returned' ? ' The rental bond was forfeited.' : '') + ' Your company debts and outstanding wages remain.');
}

export function restoreCareer(s) {
  // Earlier releases marked living survivors as dead ends.
  if (s.status === 'lost' && ['destroyed','surrendered'].includes(s.endReason) && s.founder) {
    const reason = s.endReason;
    s.status = s.derelict?.endedDay ? 'freeplay' : 'playing';
    s.endReason = null;
    goAshore(s, reason, s.ship.location, s.crewDisasters.cases[0]?.to);
  }
  const b = s.comeback;
  if (s.ship.integrity > 0) {
    b.ashore = false;
    if (!dockedForWork(s) || !b.job?.registry || b.job.registry !== s.ship.registry ||
        (b.job.held && !heldForRecovery(s)) || dutyBlocker(s)) b.job = null;
  }
  if (s.ship.integrity === 0 && !s.isOver && !b.ashore) goAshore(s, 'destroyed', s.ship.location);
  if (s.ship.templateId !== SKIFF.id) b.lease = null;
}

export function heldForRecovery(s) {
  return !s.isFleetView && !s.comeback.ashore && !s.comeback.lease && inDefault(s) &&
    !s.ship.travelPlan && !!impoundBlocker(s,'flagship',s.ship);
}

// A relief voyage uses the employer's ship. The founder's own hull must
// stay in port, even when there are too few crew or too little fuel to fly.
export function dockedForWork(s) {
  return !s.isFleetView && !s.comeback.ashore && s.ship.integrity > 0 && !s.ship.travelPlan &&
    !s.currentSystem.wild && !!s.ship.registry;
}

function dutyBlocker(s) {
  if (s.ship.activeContract || s.taskFleetFor('flagship')?.run || s.mining.hand || s.course)
    return 'Finish the contract or cancel your sailing orders before signing on.';
  return null;
}

// A planning target, never a required loadout. All charges go through
// normal hiring, yard and fuel actions and are re-quoted after each one.
function launchPlan(s, funds) {
  const ship = s.ship;
  const missing = Math.max(0,ship.minCrew-s.activeCrew().length);
  const hires = missing && !reservesLastBunk(s) ? s.company.availableCrew
    .map((person,index)=>({person,index,price:s.crewDailyPay(person)}))
    .filter(({person})=>person.isFit && !survivorHireBlocker(s,person))
    .sort((a,b)=>a.price-b.price)
    .slice(0,Math.min(missing,Math.max(0,ship.maxCrew-s.company.crew.length))) : [];
  const signing = hires.reduce((n,c)=>n+c.price,0);
  const fuel = s.fuelPurchase(Math.min(s.getFuelCapacity(),s.getVoyageFuel(B.fuelDays)));
  const points = ship.yardWork ? 0 : Math.max(0,B.patchTo-ship.integrity);
  const repair = points ? points*s.getRepairQuote('HULL').costPerPoint : 0;
  const daily = s.getDockFee()+s.dailyWages+signing;
  const reserve = daily*B.reserveDays;
  const claims = s.getWageArrears().total;
  const bank = inDefault(s) ? s.getDebtRecovery().cure : s.loan.balance ? Math.min(s.loan.weeklyPayment,Math.ceil(s.loan.balance)) : 0;
  const total = claims+bank+reserve+signing+fuel.cost+repair;
  return {missing, hires, signing, fuel, points, repair, reserve, claims, bank, total,
    left:funds-total, complete:hires.length===missing};
}

function offers(s) {
  const home = s.ship.location;
  const lanes = openNeighbours(s, home).filter(port);
  if (!lanes.length) return [];
  const local = c => c.regions.includes(s.currentSystem.region);
  const firms = COMPANIES.filter(c => {
    const a = s.getCompanyAccounts(c.id);
    return a?.units && !a.suspended && a.cash >= 12000;
  }).sort((a,b)=>Number(local(b))-Number(local(a)));
  const choices = [];
  const week = Math.floor((s.day-1)/7);
  const skill = s.founder.effectiveSkill('command');
  for (let i=0; i<Math.min(2,firms.length); i++) {
    const company = firms[(week+i)%Math.min(4,firms.length)];
    const to = lanes[(week+i)%lanes.length];
    const days = Math.min(14, Math.max(4, 2*s.laneDays(s.currentSystem,systemById[to]) + 1));
    const chance = Math.round(Math.max(30,Math.min(96,58 + skill*.28 + s.securityOf(to)*.22 - i*22)));
    const wage = Math.min(700,Math.max(280,Math.round(300 + skill*2 + s.reputation - i*85)));
    choices.push({firm:company.id,to,start:s.day,days,wage,chance,bonus:i ? 3100 : 800});
  }
  return choices;
}

export function brokerView(s) {
  const b = s.comeback, l = s.loan;
  const credit = Math.max(0,Math.min(100,Math.floor(60 + s.reputation/2 + Math.min(15,l.paymentsMade*2)
    - l.strikes*15 - Math.min(20,l.missedPayments*3) - 10*s.debtRecovery.cases)));
  const funds = s.company.cash + b.savings;
  const balance = Math.ceil(l.balance) + B.price - B.down;
  const apr = DIFFICULTIES[s.difficulty].apr + (credit < 70 ? .04 : 0);
  const weekly = amortizedWeeklyPayment(balance,apr,B.term);
  const financeIssue = inDefault(s) ? 'Clear the bank default first.' : s.getWageArrears().total ? 'Settle outstanding crew claims first.'
    : credit < B.credit ? 'The bank requires credit ' + B.credit + '.' : funds < B.down ? 'Save another ' + money(B.down-funds) + '.' : null;
  const refund = b.lease ? Math.max(0,B.bond - B.damageRate*Math.max(0,SKIFF.compartments.hull-s.ship.integrity)) : 0;
  const held = heldForRecovery(s);
  const docked = dockedForWork(s);
  const blocked = docked ? dutyBlocker(s) : null;
  const overhead = docked ? s.getDockFee() + s.dailyWages : 0;
  const plan = docked && !held ? launchPlan(s,funds) : null;
  return {credit, weekly, apr, funds, balance, financeIssue, refund, terms:B, held, docked, plan, blocked, overhead,
    offers:(b.ashore || docked) && !blocked && !b.job && s.founder.isFit ? offers(s) : [], due:b.lease && b.lease.until <= s.day};
}

export function beginDay(s) {
  const b = s.comeback;
  if (!b.ashore && !b.job?.registry) return;
  const personal = Math.min(B.room,b.savings);
  b.savings -= personal;
  b.living += B.room;
  s.company.cash -= B.room-personal;
  if (personal < B.room) s.trackFinance({ fees:B.room-personal });
}

export const pilotChance = job => Math.min(98,job.chance + 15);

export function endDay(s) {
  const b = s.comeback, j = b.job;
  if (!j || s.day < j.start+j.days) return;
  b.job = null;
  const success = !j.firm || s.rng.int(1,100) <= (j.pilot ? pilotChance(j) : j.chance);
  if (!success) returnCaptainBonus(s,j);
  const pay = j.wage*j.days + (success ? Math.floor(j.bonus / (j.pilot ? 2 : 1)) : 0);
  b.savings += pay;
  b.paid += pay;
  if (!j.firm) return note(s, 'Dock shift paid ' + money(pay) + '.');
  b.jobs++;
  if (j.held) b.heldJobs++;
  else if (j.registry) b.portJobs++;
  if (success) b.successes++;
  s.changeReputation(success ? 1 : -2);
  s.grantXp(s.founder, success ? 38 : 12, 'command', 'Relief captain', {shore:true});
  const employer = COMPANY_BY_ID[j.firm].name;
  recordPosting(s,s.founder,s.ship,'Relief captain for ' + employer + ' on the ' + short(j.to) + ' run');
  return note(s, employer + ' · ' + short(j.to) + ' and back. ' +
    (success ? (j.pilot ? 'On time, bonus split with the local pilot.' : 'On time, bonus earned.') : 'Late delivery. Bonus lost and reputation −2.') +
    ' Paid ' + money(pay) + ' to personal savings. Lodging and meals ' + money(j.days*B.room) + '.');
}

function debit(s, cost) {
  const personal = Math.min(cost,s.comeback.savings);
  s.comeback.savings -= personal;
  s.company.cash -= cost-personal;
  if (cost > personal) s.trackFinance({otherExpense:cost-personal});
}

function install(s, rent) {
  const b = s.comeback;
  const registry = 'RC-' + s.day + '-' + (++b.serial);
  const ship = makeCraft(s, {registry, name:'Turnstone ' + b.serial, fuel:SKIFF.startingFuel, acquiredDay:s.day,
    compartments:{...SKIFF.compartments}, modules:[], historyLog:[], quirks:[...SKIFF.quirks]}, SKIFF);
  s.company.fleet[0] = s.ship = ship;
  s.stats.missionsOnEarlierShips = s.stats.missionsSucceeded + s.stats.missionsPartial + s.stats.missionsFailed;
  ship.assignCaptain(s.founder);
  ship.crewCount = s.company.crew.length;
  b.ashore = false;
  b.lease = rent ? {until:s.day+B.days} : null;
  if (!rent) own(s);
  s.generateRecruitmentPool();
  s.contractBoard.refreshContracts(s.day,ship.location,{reputation:s.reputation});
  recordPosting(s,s.founder,ship,rent ? 'Took command of a rental' : 'Returned to ownership');
  return s.say(note(s, ship.name + ' ready at ' + short(ship.location) + '. ' +
    (ship.crewCount < ship.minCrew ? 'Hire a second hand in Crew before launch.' : 'Ready for orders.')));
}

function own(s) {
  s.stats.shipsOwned = (s.stats.shipsOwned ?? 1)+1;
  s.comeback.rebuilt++;
  s.comeback.lease = null;
}

export function leaseBlocker(s) {
  if (!s.comeback.lease || s.isFleetView) return null;
  if (s.ship.travelPlan || s.ship.activeContract || s.ship.yardWork || s.currentSystem.wild) return 'Finish the voyage or yard work at a staffed port.';
  if (impoundBlocker(s,'flagship',s.ship)) return 'Resolve the impound first.';
  return null;
}

export function act(s, action, id) {
  const b = s.comeback;
  const no = msg => s.say(msg,false);
  if (s.isOver || s.status==='won' || s.pendingCombat || s.hasBlockingEvent || s.pendingFleetCall) return no('Resolve the open decision first.');
  if (action==='deposit' && b.savings) {
    const amount = b.savings;
    s.company.cash += amount;
    b.savings = 0;
    return s.say(note(s,money(amount) + ' transferred from savings to company cash.'));
  }
  if (!b.ashore && !dockedForWork(s)) return no('Dock at a staffed port first.');
  if (action === 'pilot' && b.job?.firm && b.job.start === s.day && !b.job.pilot) {
    b.job.pilot = true;
    return s.say(note(s,'Local pilot aboard. You split the bonus if you arrive on time.'));
  }
  if (b.job && action === 'finish') {
    const end = b.job.start + b.job.days;
    while (s.day < end && s.canAdvance() && b.job) {
      const day = s.day;
      s.advanceDay();
      if (s.day === day || s.pendingReport || s.pendingEvent) break;
    }
    return {ok:true,message:b.job ? 'Posting in progress. Review incoming messages.' : b.notes[0]};
  }
  if (b.job) return no('Finish your current posting first.');
  const v = brokerView(s);
  if (b.lease && ['return','renew','buyout'].includes(action)) {
    const blocked = leaseBlocker(s);
    if (blocked) return no(blocked);
    if (action==='return') {
      if (holdUsed(s) || s.taskFleetFor('flagship') || s.mining.hand || s.ship.hangar || s.ship.modules.length)
        return no('Unload cargo, remove fittings and release any formation or mining duty first.');
      s.company.cash += v.refund;
      return s.say(goAshore(s,'returned',s.ship.location) + ' Bond returned ' + money(v.refund) + '.');
    }
    if (action==='renew' && v.due && v.funds >= B.rent) {
      debit(s,B.rent);
      b.lease.until = s.day+B.days;
      return s.say(note(s,'Rental renewed through day ' + b.lease.until + '.'));
    }
    if (action==='buyout' && v.funds >= B.price-B.bond) {
      debit(s,B.price-B.bond);
      own(s);
      return s.say(note(s,'Bond credited. You own ' + s.ship.name + '.'));
    }
    return no('Check the rental term and available funds.');
  }
  if (action==='release' && v.held) {
    const cure = s.getDebtRecovery().cure;
    if (v.funds < cure) return no('Earn another ' + money(cure-v.funds) + ' to cover the shortfall.');
    // Move only the amount agreed on at the counter. Keep the rest as personal pay.
    const transfer = Math.max(0,cure-s.company.cash);
    s.company.cash += transfer;
    const result = s.debtAction('settle');
    if (!result.ok) { s.company.cash -= transfer; return result; }
    b.savings -= transfer;
    return s.say(note(s,s.ship.name + ' released. Transferred ' + money(transfer) +
      ' from savings and paid ' + money(cure) + ' to ' + s.loan.lender + '. ' +
      (s.loan.balance ? 'Next payment on day ' + s.loan.nextDueDay + '.' : 'Loan paid off.')));
  }
  if (action==='sign' || action==='shift') {
    if (v.blocked) return no(v.blocked);
    const j = action==='shift' ? {firm:null,to:s.ship.location,start:s.day,days:1,wage:B.shift,chance:100,bonus:0}
      : v.offers.find(o=>o.firm===id);
    if (!j || !s.founder.isFit) return no('No posting available. Check fitness and the current offers.');
    if (j.firm && !bookCaptainPay(s,j.firm,j.wage*j.days+j.bonus)) return no('The employer cannot fund this voyage.');
    b.job = v.docked ? {...j, registry:s.ship.registry, held:v.held} : j;
    return s.say(note(s,j.firm ? 'Signed with ' + COMPANY_BY_ID[j.firm].name + ' until day ' + (s.day+j.days) + '.' : 'Signed for one dock shift.'));
  }
  if (v.plan && !v.blocked) {
    const plan = v.plan;
    if (action === 'stock' && plan.fuel.units) return s.refuel(plan.fuel.units);
    if (action === 'patch' && plan.points && s.company.cash >= plan.repair)
      return s.repairShip('HULL',plan.repair);
    if (action === 'hire' && plan.hires.length) {
      const first = plan.hires[0];
      if (first.person.name !== id) return no('Recruitment changed. Check the latest signing offer.');
      return s.hireCrew(first.index);
    }
  }
  if (!b.ashore) return no('Check your current orders, ship and available company cash.');
  if (!['rent','buy','finance'].includes(action)) return no('Choose an available offer.');
  if (action==='finance' && v.financeIssue) return no(v.financeIssue);
  const cost = action==='rent' ? B.rent+B.bond : action==='finance' ? B.down : B.price;
  if (v.funds < cost) return no('Save another ' + money(cost-v.funds) + ' first.');
  debit(s,cost);
  if (action==='finance') {
    const previous = s.loan;
    const loan = createLoan({principal:v.balance,apr:v.apr,startDay:s.day});
    loan.weeklyPayment = v.weekly;
    if (previous.balance>0) loan.nextDueDay = previous.nextDueDay;
    if (previous.deferral) loan.deferral = previous.deferral;
    for (const k of ['strikes','paymentsMade','paidTotal','missedPayments','interestTotal','onTimeStreak']) loan[k] = previous[k];
    s.loan = loan;
    note(s,'The Forge financed ' + money(v.balance) + ' including previous principal. Weekly bill ' + money(v.weekly) + '.');
  }
  return install(s,action==='rent');
}
