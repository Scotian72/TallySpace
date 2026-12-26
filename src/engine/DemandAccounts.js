import { CARRIER_KEYS, CARRIER_TIERS, DEMAND_RULES as RULES } from '../data/demand.js';

const deposit = (fee) => Math.round(fee * RULES.carrierDeposit);
export const maximumPlayerFee = (base) => Math.round(base * 1.15);
const held = (booking) => maximumPlayerFee(booking?.playerFee ?? 0) + (booking?.carrierFee ?? 0);
const validAmount = (amount, limit) => Number.isSafeInteger(amount) && amount >= 0 && amount <= limit;

export function openAccounts(route) {
  const firms = Object.fromEntries(CARRIER_KEYS.map((key, index) => [key, route.frontier?.carrierCash[index] ?? CARRIER_TIERS[route.carrierTiers[index]].openingCash]));
  return { cash: route.reserve, supplier: Math.round(route.reserve * 0.75), ...firms };
}

export function loadBooking(raw, route, tender) {
  if (!raw || !(raw.carrierAccount === null || CARRIER_KEYS.includes(raw.carrierAccount))) return null;
  for (const key of ['cargo', 'playerFee', 'carrierFee', 'carrierCost']) {
    if (!validAmount(raw[key], route.reserve)) return null;
  }
  if (raw.cargo + held(raw) > route.reserve - RULES.localPurchasesReserve || !raw.cargo) return null;
  if (Boolean(raw.carrierAccount) !== Boolean(raw.carrierFee) || Boolean(raw.carrierCost) !== Boolean(raw.carrierFee)) return null;
  if (Boolean(raw.playerFee) !== (tender.phase === 'player') || Boolean(raw.carrierFee) !== (tender.phase === 'carrier' || tender.role === 'escort')) return null;
  return { cargo: raw.cargo, playerFee: raw.playerFee, carrierFee: raw.carrierFee, carrierCost: raw.carrierCost, carrierAccount: raw.carrierAccount };
}

export function loadAccounts(raw, route, booking, patrol = 0) {
  const accounts = openAccounts(route);
  const balance = validAmount(raw?.cash, route.reserve) ? raw.cash : accounts.cash;
  accounts.cash = Math.min(balance, Math.max(0, route.reserve - held(booking) - patrol));
  if (validAmount(raw?.supplier, route.reserve)) accounts.supplier = raw.supplier;
  for (const key of CARRIER_KEYS) {
    if (validAmount(raw?.[key], Number.MAX_SAFE_INTEGER)) accounts[key] = raw[key];
  }
  return accounts;
}

export function receiveRevenue(accounts, route, booking, amount, patrol = 0) {
  accounts.cash = Math.min(route.reserve - held(booking) - patrol, accounts.cash + amount);
}

export function supplierCashflow(accounts, route, amount) {
  accounts.supplier = Math.min(route.reserve, accounts.supplier + amount);
}

export const canFundBooking = (accounts, booking) => accounts.cash - RULES.localPurchasesReserve >= booking.cargo + held(booking);

export function fundingBlocker(accounts, booking) {
  if (!canFundBooking(accounts, booking)) return 'The broker cannot yet fund the cargo and fees.';
  if (booking.carrierAccount && booking.carrierCost >= booking.carrierFee) return 'The carrier will not sail at a loss.';
  if (booking.carrierAccount && accounts[booking.carrierAccount] < booking.carrierCost) return 'The carrier cannot cover fuel, crew and protection.';
  return null;
}

export function commitBooking(accounts, booking) {
  accounts.cash -= booking.cargo + held(booking);
  if (booking.carrierAccount) accounts[booking.carrierAccount] -= booking.carrierCost;
}

export function settleBooking(accounts, booking, result, playerPaid) {
  if (!booking) return null;
  const fee = booking.carrierFee;
  const carrierPaid = result === 'delivered' ? fee : result === 'partial' ? Math.round(fee * 0.55) : deposit(fee);
  accounts.cash += held(booking) - playerPaid - carrierPaid;
  if (booking.carrierAccount) accounts[booking.carrierAccount] += carrierPaid;
  return { brokerSpent: booking.cargo + playerPaid + carrierPaid, carrierNet: booking.carrierAccount ? carrierPaid - booking.carrierCost : null };
}
