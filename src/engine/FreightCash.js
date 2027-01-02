import { FRONTIER_COMMERCE } from '../data/frontierCommerce.js';

const fields = ['funded', 'withdrawn', 'reserved', 'released', 'cargo', 'carrier', 'lease'];
const oldest = (day) => Math.max(1, day - FRONTIER_COMMERCE.reportDays + 1);
const amount = (n) => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const blank = () => Object.fromEntries(fields.map((key) => [key, 0]));

export const heldCash = (book) => book.active.reduce((total, order) => total + order.escrow, 0);
export const availableCash = (book) => book.cash + book.emergencyCash;

export function recordCash(book, day, field, value) {
  if (!value) return;
  while (book.cashRows[0]?.day < oldest(day)) book.cashRows.shift();
  let row = book.cashRows.at(-1);
  if (row?.day !== day) {
    row = { day, free: availableCash(book), held: heldCash(book), ...blank() };
    book.cashRows.push(row);
  }
  row[field] += value;
}

export function loadCashRows(raw, day) {
  const rows = new Map();
  for (const entry of Array.isArray(raw) ? raw.slice(-FRONTIER_COMMERCE.reportDays) : []) {
    if (!Number.isSafeInteger(entry?.day) || entry.day < oldest(day) || entry.day > day) continue;
    rows.set(entry.day, { day: entry.day, free: amount(entry.free), held: amount(entry.held),
      ...Object.fromEntries(fields.map((key) => [key, amount(entry[key])])) });
  }
  return [...rows.values()].sort((a, b) => a.day - b.day);
}

export function cashReport(book, day) {
  const rows = book.cashRows.filter((row) => row.day >= oldest(day));
  const first = rows[0];
  if (!first) return null;
  const totals = blank();
  for (const row of rows) for (const key of fields) totals[key] += row[key];
  const free = first.free + totals.funded - totals.withdrawn - totals.lease - totals.reserved + totals.released;
  const held = first.held + totals.reserved - totals.released - totals.cargo - totals.carrier;
  const closingHeld = heldCash(book);
  return { from: first.day, through: day, openingFree: first.free, openingHeld: first.held, ...totals,
    closingFree: availableCash(book), closingHeld, unclassifiedFree: availableCash(book) - free, unclassifiedHeld: closingHeld - held };
}
