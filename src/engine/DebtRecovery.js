import { cancelLostHaul } from './ShipmentLoss.js';
import { formatTallies } from '../currency.js';
import { CONTRACT_TYPES, DIFFICULTIES } from '../data/rules.js';
import { RECOVERY_PORTS, RECOVERY_TERMS as TERMS, SHADOW_PORTS } from '../data/debtRecovery.js';
import { systemById } from '../data/systems.js';
import { gateBlocker } from './Regions.js';
import { contractWorld, laneOpen } from './Reach.js';
import { addHeat } from './Work.js';
import { payBackWages, wageArrearsView } from './WageArrears.js';

const dayIn = (value, first, last) => Number.isSafeInteger(value) && value >= first && value <= last;
const money = (value) => Math.max(0, Math.ceil(value));
const hulls = (s) => [{ id: 'flagship', ship: s.ship }, ...s.fleet];
const releasesFor = (s, id) => s.debtRecovery.releases[id];

const recoveryDays = 28;
export const newDebtRecovery = () => ({ opened: null, deepDays: 0, cases: 0, holds: {}, releases: {}, shadowCycles: {}, surrendered: 0, bribes: 0 });
export const inDefault = (s) => s.debtRecovery?.opened != null;

export function loadDebtRecovery(s, raw) {
  const book = newDebtRecovery();
  if (!raw) return book;
  if (s.loan.balance > 0 && dayIn(raw.opened, 1, s.day)) book.opened = raw.opened;
  for (const key of ['cases', 'surrendered', 'bribes']) {
    if (dayIn(raw[key], 0, Number.MAX_SAFE_INTEGER)) book[key] = raw[key];
  }
  if (book.opened && dayIn(raw.deepDays, 0, recoveryDays)) book.deepDays = raw.deepDays;
  if (book.opened) book.cases = Math.max(1, book.cases);
  for (const { id, ship } of hulls(s)) {
    const hold = raw.holds?.[id];
    if (book.opened && RECOVERY_PORTS[hold?.port] && hold.port === ship.location && !ship.travelPlan
      && dayIn(hold.day, book.opened, s.day)) book.holds[id] = { port: hold.port, day: hold.day };
    const release = raw.releases?.[id];
    if (book.opened && RECOVERY_PORTS[release?.port]?.bribe && dayIn(release.through, s.day, s.day + TERMS.releaseDays)) {
      book.releases[id] = { port: release.port, through: release.through };
    }
  }
  for (const port of Object.keys(SHADOW_PORTS)) {
    const cycle = raw.shadowCycles?.[port];
    if (dayIn(cycle, 0, Math.floor((s.day - 1) / TERMS.shadowCycleDays))) book.shadowCycles[port] = cycle;
  }
  return book;
}

export function openDefault(s) {
  if (inDefault(s)) return;
  s.debtRecovery.opened = s.day;
  s.debtRecovery.deepDays = 0;
  s.debtRecovery.cases++;
  s.say(s.loan.lender + ' declared the company in default. Recovery ports can seize collateral from day '
    + (s.day + TERMS.noticeDays) + '. Find shadow work, sell collateral, or arrange a lender settlement.', false);
}

export function closeDefault(s) {
  if (!inDefault(s)) return;
  Object.assign(s.debtRecovery, { opened: null, deepDays: 0, holds: {}, releases: {} });
  s.overdraftDays = 0;
}

export function clearRecoveryHull(s, id) {
  // Every exit path (including theft, sale and command succession) releases the hull.
  cancelLostHaul(s, id);
  delete s.debtRecovery.holds[id];
  delete s.debtRecovery.releases[id];
}

function liableAtPort(s, id, ship) {
  if (id === 'flagship' && (s.comeback?.ashore || s.comeback?.lease)) return false;
  if (!inDefault(s) || ship.travelPlan || s.day < s.debtRecovery.opened + TERMS.noticeDays || !RECOVERY_PORTS[ship.location]) return false;
  const release = releasesFor(s, id);
  return release?.port !== ship.location || release.through < s.day;
}

export function impoundBlocker(s, id, ship) {
  if (!s.debtRecovery?.holds[id] && !liableAtPort(s, id, ship)) return null;
  return ship.name + ' is impounded at ' + systemById[ship.location].short + '. Open Debt recovery to choose a release.';
}

export function inspectHull(s, id, ship) {
  if (s.debtRecovery.holds[id] || !liableAtPort(s, id, ship)) return;
  const port = ship.location;
  s.debtRecovery.holds[id] = { port, day: s.day };
  s.log(RECOVERY_PORTS[port].counter + ' impounded ' + ship.name + ' under ' + s.loan.lender + '’s recovery case.');
}

export function shadowOffer(s) {
  const port = s.ship.location;
  const contact = SHADOW_PORTS[port];
  if (!contact || !inDefault(s) || s.ship.travelPlan || !laneOpen(s, port, contact.to) || gateBlocker(s, port, contact.to)) return;
  const cycle = Math.floor((s.day - 1) / TERMS.shadowCycleDays);
  if (s.debtRecovery.shadowCycles[port] === cycle) return;
  const board = s.contractBoard;
  if (board.contracts.some((job) => job.shadowBroker && job.origin === port && job.expiryDay >= s.day)) return;
  const job = board.generateContract(s.day, systemById[port], s.reputation, contractWorld(s),
    { to: contact.to, kind: 'Smuggling', cargo: contact.cargo });
  delete job.companyId;
  job.shadowBroker = contact.broker;
  job.notes.push(contact.broker + ' accepts carriers in default.');
  job.expiryDay = (cycle + 1) * TERMS.shadowCycleDays;
  board.contracts.unshift(job);
  s.debtRecovery.shadowCycles[port] = cycle;
}

export function defaultContractBlocker(s, contract) {
  if (!inDefault(s) || CONTRACT_TYPES[contract.type]?.illegal) return null;
  return RECOVERY_PORTS[contract.origin] ? 'Bonded contracts at this port require a current lender account.' : null;
}

// A lien allows the owner to keep trading, not an unlimited bank advance.
export function recoveryWindow(s) {
  const limit = 2 * DIFFICULTIES[s.difficulty].creditLimit;
  const gap = Math.max(0, -limit - s.company.cash);
  const days = Math.max(0, recoveryDays - (s.debtRecovery.deepDays ?? 0));
  return { limit, gap, days, warning: gap && !s.comeback.ashore && inDefault(s)
    ? 'Overdraft emergency · ' + days + ' days until closure. Bring company cash up to −' +
      formatTallies(limit) + ' (' + formatTallies(Math.ceil(gap)) + ' short) before further bills.'
    : '' };
}

export function checkRecoveryCash(s) {
  const book = s.debtRecovery;
  if (!recoveryWindow(s).gap) { book.deepDays = 0; return; }
  book.deepDays = (book.deepDays ?? 0) + 1;
  const {days, warning} = recoveryWindow(s);
  if (!days) s.endGame('bankrupt', 'The company spent ' + recoveryDays + ' consecutive days beyond twice its overdraft allowance while in default.');
  else if ([recoveryDays - 1, 7, 1].includes(days)) s.log(warning);
}

export function recoveryView(s) {
  const book = s.debtRecovery;
  const cure = Math.min(money(s.loan.balance), s.loan.weeklyPayment * TERMS.cureInstallments);
  const holds = hulls(s).flatMap(({ id, ship }) => {
    if (!book.holds[id] && !liableAtPort(s, id, ship)) return [];
    const { counter, bribe } = RECOVERY_PORTS[ship.location];
    return [{ id, name: ship.name, port: ship.location, counter, bribe: bribe
      ? Math.round(bribe + s.loan.weeklyPayment * 0.2 + (s.heat ?? 0) * 12) : 0 }];
  });
  return { window: recoveryWindow(s), active: inDefault(s), opened: book.opened, enforceOn: book.opened == null ? null : book.opened + TERMS.noticeDays,
    cure, holds, shadow: SHADOW_PORTS[s.ship.location] ?? null, surrendered: book.surrendered };
}

export function settleDefault(s) {
  const view = recoveryView(s);
  if (!view.active) return s.say('There is no open loan default.', false);
  if (s.company.cash < view.cure) return s.say('The lender requires ' + formatTallies(view.cure) + ' to resume installments.', false);
  const result = s.payLoanExtra(view.cure);
  if (!result.ok) return result;
  closeDefault(s);
  s.loan.strikes = Math.min(s.loan.strikes, Math.max(0, DIFFICULTIES[s.difficulty].strikeLimit - 2));
  s.loan.onTimeStreak = 0;
  s.loan.nextDueDay = s.day + 7;
  return s.say(s.loan.lender + ' closed the recovery case and released the held ships. New payment date is day ' + s.loan.nextDueDay + '.');
}

export function bribeRelease(s, id) {
  const hold = recoveryView(s).holds.find((item) => item.id === id);
  if (!hold) return s.say('That ship is free to leave.', false);
  if (!hold.bribe) return s.say(hold.counter + ' refuses informal release.', false);
  if (s.company.cash < hold.bribe) return s.say('The dock contact wants ' + formatTallies(hold.bribe) + '.', false);
  s.company.cash -= hold.bribe;
  s.trackFinance({ otherExpense: hold.bribe });
  s.debtRecovery.bribes++;
  delete s.debtRecovery.holds[id];
  s.debtRecovery.releases[id] = { port: hold.port, through: s.day + TERMS.releaseDays };
  addHeat(s, TERMS.bribeHeat, 'a dockside bribe');
  return s.say(hold.name + ' was released through day ' + (s.day + TERMS.releaseDays) + '. The lender’s recovery case is still active.');
}

export function assetProceeds(s, appraisal, surrender) {
  const value = surrender ? Math.floor(appraisal * TERMS.surrenderShare) : appraisal;
  const forWages = !surrender && inDefault(s) && s.loan.balance > 0
    ? Math.min(wageArrearsView(s).total, Math.floor(value * TERMS.payrollShare)) : 0;
  const toLender = Math.min(value - forWages, money(s.loan.balance));
  return { value, toLender, forWages, cash: value - toLender - forWages };
}

export function bookAssetProceeds(s, { value, toLender, forWages }, surrender) {
  s.company.cash += value - toLender;
  s.loan.balance = Math.max(0, s.loan.balance - toLender);
  s.loan.paidTotal += toLender;
  s.trackFinance({ loan: toLender, income: value });
  if (forWages) {
    // Pay the assigned share out of sale proceeds even when the cash account
    // was already overdrawn. It is escrowed for crew at the yard.
    const shortfall = Math.max(0, forWages - s.company.cash);
    s.company.cash += shortfall;
    payBackWages(s, forWages);
    s.company.cash -= shortfall;
  }
  if (surrender) s.debtRecovery.surrendered++;
}

export function debtProblems(s) {
  const ships = new Map(hulls(s).map(({ id, ship }) => [id, ship]));
  const invalid = Object.entries(s.debtRecovery.holds).some(([id, { port }]) =>
    !inDefault(s) || !ships.has(id) || ships.get(id).travelPlan || ships.get(id).location !== port);
  return invalid ? ['Impound references a ship outside its recovery berth'] : [];
}
