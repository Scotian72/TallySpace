// Recent work receipts and incurred costs for each hull. Fleet jobs and
// patrol sponsors pay formations directly, so their receipts stay separate.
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
