import { creditContract } from './CompanyRecord.js';
// Recent work receipts and incurred costs for each hull. Fleet jobs and
// patrol sponsors pay formations directly, so their receipts stay separate.
import { COMPANY_WORK } from '../data/companyWork.js';
import { CONTRACT_TYPE_NAMES } from '../data/rules.js';

export const OPERATING_DAYS = 28;

const amount = (value) => Number.isSafeInteger(value) && value > 0 ? value : 0;
const oldestDay = (day) => Math.max(1, day - OPERATING_DAYS + 1);

export function loadOperations(raw, day) {
  if (!Number.isSafeInteger(raw?.since) || raw.since < 1 || raw.since > day) return null;
  const since = raw.window === OPERATING_DAYS ? raw.since : Math.max(raw.since, day - 13);
  const rows = {};
  for (let d = Math.max(oldestDay(day), since); d <= day; d++) {
    const value = raw.rows?.[d];
    if (value) rows[d] = { income: amount(value.income), costs: amount(value.costs) };
  }
  return { since, window: OPERATING_DAYS, rows };
}

export function recordOperations(holder, day, { income = 0, costs = 0 }) {
  const book = holder.operations ??= { since: day, window: OPERATING_DAYS, rows: {} };
  const row = book.rows[day] ??= { income: 0, costs: 0 };
  row.income += income;
  row.costs += costs;
  const floor = oldestDay(day);
  for (const key of Object.keys(book.rows)) if (Number(key) < floor) delete book.rows[key];
}

export function operatingView(holder, day) {
  const book = holder.operations;
  if (!book) return { from: null, days: 0, income: 0, costs: 0, net: 0 };
  const from = Math.max(book.since, oldestDay(day));
  let income = 0;
  let costs = 0;
  for (let d = from; d <= day; d++) {
    income += book.rows[d]?.income ?? 0;
    costs += book.rows[d]?.costs ?? 0;
  }
  return { from, days: day - from + 1, income, costs, net: income - costs };
}

export function bookFlagshipFinance(s, entries) {
  s.trackFinance?.(entries);
  recordOperations(s.ship, s.day, {
    income: (entries.income ?? 0) + (entries.tradeSell ?? 0),
    costs: (entries.fuel ?? 0) + (entries.repair ?? 0) + (entries.fees ?? 0)
      + (entries.otherExpense ?? 0) + (entries.tradeBuy ?? 0)
  });
}
const settlementCounts = { SUCCESS: 'full', PARTIAL: 'partial', FAILURE: 'failed' };
const emptySettlement = () => ({ receipts: 0, full: 0, partial: 0, failed: 0 });

export function loadWorkAccounts(raw, day) {
  const accounts = {};
  for (const [key, types] of Object.entries(raw ?? {})) {
    const date = Number(key);
    if (!types || !Number.isSafeInteger(date) || date < oldestDay(day) || date > day) continue;
    const rows = CONTRACT_TYPE_NAMES.filter((type) => types[type]).map((type) => [type,
      Object.fromEntries(Object.keys(emptySettlement()).map((field) => [field, amount(types[type][field])]))]);
    if (rows.length) accounts[date] = Object.fromEntries(rows);
  }
  return accounts;
}

export function bookWorkSettlement(s, type, paid, result) {
  if (!CONTRACT_TYPE_NAMES.includes(type) || !Object.hasOwn(settlementCounts, result)) return;
  const book = s.stats.workAccounts ??= {};
  const rows = book[s.day] ??= {};
  const account = rows[type] ??= emptySettlement();
  account.receipts += amount(paid);
  account[settlementCounts[result]]++;
  if (result === 'SUCCESS') creditContract(s, type);
  for (const key of Object.keys(book)) if (Number(key) < oldestDay(s.day)) delete book[key];
}

export function workAccountsView(s) {
  const from = oldestDay(s.day);
  const days = Object.entries(s.stats.workAccounts).filter(([day]) => Number(day) >= from).map(([, rows]) => rows);
  const accounts = Object.entries(COMPANY_WORK).flatMap(([id, { label, types }]) => {
    const total = emptySettlement();
    for (const rows of days) {
      for (const type of types) {
        const row = rows[type];
        if (row) for (const field of Object.keys(total)) total[field] += row[field];
      }
    }
    return total.full + total.partial + total.failed ? [{ id, label, ...total }] : [];
  });
  return { from, accounts };
}

export function operationsProblems(s) {
  const holders = [s.ship, ...s.fleet.map(({ ship }) => ship), ...s.fleetCommand.groups];
  return holders.flatMap(({ name, operations }) => {
    if (!operations) return [];
    const rows = Object.entries(operations.rows);
    const valid = Number.isSafeInteger(operations.since) && operations.since >= 1 && operations.since <= s.day
      && rows.length <= OPERATING_DAYS && rows.every(([key, { income, costs }]) => {
        const day = Number(key);
        return Number.isSafeInteger(day) && day >= operations.since && day <= s.day
          && Number.isSafeInteger(income) && income >= 0 && Number.isSafeInteger(costs) && costs >= 0;
      });
    return valid ? [] : [`Invalid operating accounts on ${name}`];
  });
}

export function workAccountProblems(s) {
  const rows = Object.entries(s.stats.workAccounts);
  const valid = rows.length <= OPERATING_DAYS && rows.every(([day, types]) =>
    Number.isSafeInteger(Number(day)) && Number(day) >= 1 && Number(day) <= s.day
      && Object.entries(types).every(([type, line]) => CONTRACT_TYPE_NAMES.includes(type)
        && Object.keys(emptySettlement()).every((key) => line[key] === amount(line[key]))));
  return valid ? [] : ['Invalid settled contract accounts'];
}
