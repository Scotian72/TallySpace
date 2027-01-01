import { FRONTIER_COMMERCE as R } from '../data/frontierCommerce.js';
import { assignedProject } from './FrontierOutpost.js';

const expenses = ['station', 'colony', 'repairs', 'supplies', 'freight', 'watch'];
const fields = ['sales', ...expenses, 'capital', 'upkeepPaid'];
const amount = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const row = (day, raw) => ({ day, ...Object.fromEntries(fields.map((field) => [field, amount(raw?.[field])])) });

export function loadAccounts(raw, today) {
  const first = Math.max(1, today - 364);
  const rows = [];
  const seen = new Set();
  for (const item of Array.isArray(raw?.rows) ? raw.rows.slice(-365) : []) {
    if (!Number.isSafeInteger(item?.day) || item.day < first || item.day > today || seen.has(item.day)) continue;
    seen.add(item.day);
    rows.push(row(item.day, item));
  }
  rows.sort((a, b) => a.day - b.day);
  const started = Number.isSafeInteger(raw?.started) && raw.started > 0 && raw.started <= today ? raw.started : today;
  const totals = row(started, raw?.totals);
  if (!raw?.totals) {
    for (const entry of rows) for (const field of fields) totals[field] += entry[field];
    totals.capital = Math.max(totals.capital, amount(raw?.capital));
  }
  const upkeepSince = Number.isSafeInteger(raw?.upkeepSince) && raw.upkeepSince > 0 && raw.upkeepSince <= today ? raw.upkeepSince : null;
  // Older saves kept only 56 days. Don't report missing months as zero costs.
  const historyFrom = Number.isSafeInteger(raw?.historyFrom) && raw.historyFrom>=started && raw.historyFrom<=today
    ? raw.historyFrom : Math.max(started,today-R.reportDays+1);
  return { started, totals, rows, upkeepSince, historyFrom };
}

export function trackUpkeep(project, day) {
  const book = project.accounts ??= loadAccounts(null, day);
  book.upkeepSince ??= day;
}

export function record(project, day, field, value) {
  if (!value) return;
  const book = project.accounts ??= loadAccounts(null, day);
  const first = day - 364;
  while (book.rows[0]?.day < first) book.rows.shift();
  if (book.rows.at(-1)?.day !== day) book.rows.push(row(day));
  book.rows.at(-1)[field] += value;
  book.totals[field] += value;
}

const operatingCosts = (totals) => expenses.reduce((sum, field) => sum + totals[field], 0);

export function recordShip(s, id, value, field) {
  const project = assignedProject(s, id);
  const duty = project?.orders[id]?.duty;
  if (!duty) return;
  record(project, s.day, field ?? (duty === 'guard' ? 'watch' : 'freight'), value);
  const tender = project.tenders?.active.find((t) => t.id === project.orders[id].tender && t.phase === 'own');
  if (tender) tender.spent += value;
}

// Two adjacent windows count days with no entries as well. Ignore capital
// purchases and upkeepPaid (the corresponding expense is already booked).
export function operatingTrend(project, today) {
  const book = project.accounts ?? loadAccounts(null, today);
  const period = end => {
    const first = Math.max(book.started, end - 27);
    if (end < first) return null;
    const a = row(first);
    for (const entry of book.rows) if (entry.day >= first && entry.day <= end) {
      for (const key of ['sales', ...expenses]) a[key] += entry[key];
    }
    const costs = operatingCosts(a);
    return { ...a, end, days: end - first + 1, costs, net: a.sales - costs };
  };
  const current = period(today);
  const previous = period(today - 28);
  return { current, previous, change: previous?.days === 28 ? current.net - previous.net : null };
}

// Additional units needed at the cooperative's current price, one product
// at a time. Never add the alternatives together against the same buyer cash.
export function breakEven(period, desk) {
  if (period.net >= 0 || !desk?.opened) return [];
  return desk.lines.map(({ good, price, available, packed }) => {
    const needed = Math.ceil(-period.net / price);
    const funded = Math.max(0, Math.min(available, Math.floor(desk.availableCash / price)));
    const ready = Math.min(funded, packed);
    return { good, needed, funded, ready, short: Math.max(0, -period.net - ready * price) };
  });
}

export function accountsView(project, today) {
  const book = project.accounts ?? loadAccounts(null, today);
  const first = Math.max(book.started, today - R.reportDays + 1);
  const totals = row(first);
  for (const entry of book.rows.filter(({ day }) => day >= first)) {
    for (const field of fields) totals[field] += entry[field];
  }
  const costs = operatingCosts(totals);
  const lifetimeNet = book.totals.sales - operatingCosts(book.totals);
  const since=Math.max(book.historyFrom??book.started,today-364);
  const annual={days:today-since+1,net:0,freight:0,watch:0,sales:0};
  for (const line of book.rows) if(line.day>=since && line.day<=today){
    annual.net+=line.sales-operatingCosts(line);
    for(const key of ['sales','freight','watch'])annual[key]+=line[key];
  }
  return { ...totals, today, annual, costs, net: totals.sales - costs, cashAfterCapital: totals.sales - costs - totals.capital,
    started: book.started, upkeepSince: book.upkeepSince, recordedBuild: book.totals.capital, lifetimeNet,
    lifetimeAfterCapital: lifetimeNet - book.totals.capital };
}
