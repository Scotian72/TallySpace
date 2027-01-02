import { reserveBalance } from './CashPlan.js';

export const budgetWindow = 7;
export const maximumBudget = 10000000;
const limit = (n) => Number.isSafeInteger(n) && n >= 0 && n <= maximumBudget;
const recent = (rows, day) => rows.filter(({ day: booked }) => booked > day - budgetWindow && booked <= day);

export function loadBudget(raw, day) {
  const rows = Array.isArray(raw?.spent) ? raw.spent.slice(-budgetWindow).filter((row) =>
    Number.isSafeInteger(row?.day) && limit(row.amount)) : [];
  return { floor: limit(raw?.floor) ? raw.floor : 0, ceiling: limit(raw?.ceiling) ? raw.ceiling : null, spent: recent(rows, day) };
}

export function changeBudget(s, payload) {
  const floor = Number(payload.floor);
  const ceiling = payload.ceiling === '' || payload.ceiling == null ? null : Number(payload.ceiling);
  if (!limit(floor) || (ceiling !== null && !limit(ceiling))) return null;
  return Object.assign(s.colonySupply.budget, { floor, ceiling });
}

export function spendRoutine(s, order, amount) {
  if (!order.standing || order.emergency || !amount) return;
  const budget = s.colonySupply.budget;
  budget.spent = recent(budget.spent, s.day);
  let row = budget.spent.find(({ day }) => day === s.day);
  if (!row) { row = { day: s.day, amount: 0 }; budget.spent.push(row); }
  row.amount += amount;
}

export function budgetView(s) {
  const { floor, ceiling, spent } = s.colonySupply.budget;
  const minimumCash = Math.max(floor, reserveBalance(s));
  const protectedCash = s.company.cash < minimumCash;
  const paid = recent(spent, s.day).reduce((sum, row) => sum + row.amount, 0);
  let own = 0;
  let escrow = 0;
  for (const t of s.frontierFreight.active) {
    if (!t.standing || t.emergency) continue;
    escrow += t.escrow;
    if (t.ship) own += Math.max(0, (t.quote?.cost ?? 0) - t.spent);
  }
  const room = ceiling === null ? Infinity : Math.max(0, ceiling - paid - escrow - own);
  const outside = protectedCash ? 0 : Math.min(room, s.frontierFreight.cash);
  const company = Math.max(0, s.company.cash - minimumCash - own);
  const ownCap = protectedCash ? 0 : Math.min(room, company);
  return { floor, minimumCash, ceiling, paid, escrow, own, room, outside, ownCap, protectedCash };
}
