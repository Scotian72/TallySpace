import { bargain, practice } from './Professions.js';
import { COMPANY_CARRIERS } from '../data/companies.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { systemById } from '../data/systems.js';

// Ring-fence the maximum bill before departure. Ordinary company jobs draw
// directly on their operating accounts. Only anonymous public postings
// and legacy sponsors outside the company register use capped grants.
const limit = 90000;
export const dailyGrant=2400;
export const projectedBalance=(cash,days)=>Math.min(limit,cash+dailyGrant*days);
export function loadFunds(raw, day) {
  return Object.fromEntries(Object.entries(raw ?? {}).filter(([key, fund]) =>
    /^(firm|port):[\w-]+$/.test(key) && Number.isInteger(fund?.balance) && fund.balance >= 0
    && fund.balance <= limit && Number.isInteger(fund.day) && fund.day >= 1 && fund.day <= day));
}

function balance(s,key) {
  const fund=s.boardFunds[key];
  return fund ? projectedBalance(fund.balance,s.day-fund.day) : limit;
}
export const regionalCash=(s,region)=>balance(s,'port:'+region);

// A deep survey competes for the same regional funds as public work.
export function payDiscovery(s,region,price){
  const cash=regionalCash(s,region);
  if(!Number.isSafeInteger(price)||price<=0||cash<price)return false;
  s.boardFunds['port:'+region]={balance:cash-price,day:s.day};
  return true;
}

export function quote(s, c, view = s) {
  const mill=!!c?.depot||c?.id?.startsWith?.('POST-')||c?.id?.startsWith?.('MP-')||c?.id?.startsWith?.('FG-');
  if (!mill && (!s.setupChoices?.tiered || !/^CT-\d+$/.test(c?.id) || c.commission)) return null;
  const key = c.companyId ? 'firm:' + c.companyId : 'port:' + systemById[c.origin].region;
  const carrier = Object.hasOwn(COMPANY_CARRIERS, c.companyId) && COMPANY_CARRIERS[c.companyId];
  const accounts = carrier && s.demand?.[carrier.route]?.accounts;
  const firm = Object.hasOwn(s.firmBooks ?? {}, c.companyId) ? s.firmBooks[c.companyId] : null;
  const cash = accounts ? accounts[carrier.key] : firm ? firm.cash : balance(s,key);
  const rule = CONTRACT_TYPES[c.type];
  const reserved = mill ? c.payout : Math.ceil(view.getContractPayout(c) * 1.15 * (1 + Math.max(rule?.salvageBonus ?? 0, rule?.strike?.bonus ?? 0)));
  return { key, cash, reserved, blocked: cash < reserved, change(delta) {
    if (accounts) accounts[carrier.key] += delta;
    else if (firm) firm.cash += delta;
    else s.boardFunds[key] = { balance: Math.min(limit, cash + delta), day: s.day };
  } };
}

// A regional clearance desk can tender the same recovery at a discount.
// Keep the original client and terms untouched until the new bid is chosen.
// Public work competes with discovery payments and every other public job.
export const clearanceNote = 'Regional clearance · 15% discount';
export function clearanceBid(s, c, view) {
  if (!c.companyId || !['Scrapping','Salvage Lead'].includes(c.type) ||
      !/^CT-\d+$/.test(c.id) || c.commission || c.boardHold || !quote(s,c,view)?.blocked) return null;
  const bid = {...c,payout:Math.floor(c.payout*0.85),
    notes:[...(c.notes??[]),clearanceNote]};
  delete bid.companyId;
  return quote(s,bid,view)?.blocked ? null : bid;
}

export function reserve(s, c, view = s) {
  const q = quote(s, c, view);
  if (!q) return;
  if (q.blocked) throw new Error('Unfunded board departure');
  if(view.isFleetView && !c.depot && /^CT-\d+$/.test(c.id) && !CONTRACT_TYPES[c.type]?.illegal){
    const {speaker,bonus}=bargain(view.activeCrew(),view.ship.captain);
    c.brokerPremium=bonus;
    if(speaker)practice(speaker,'negotiation',4);
  }
  q.change(-q.reserved);
  c.boardHold = q.reserved;
}

export function cap(c, amount) {
  return Number.isSafeInteger(c.boardHold) && c.boardHold > 0 ? Math.min(c.boardHold, amount) : amount;
}

export function settle(s, c, paid) {
  if (!Number.isSafeInteger(c.boardHold) || c.boardHold <= 0) return;
  quote(s, c)?.change(Math.max(0, c.boardHold - paid));
  if (Object.hasOwn(s.firmBooks ?? {}, c.companyId)) {
    const r = s.firmBooks[c.companyId];
    r.fees += Math.max(0,Math.min(paid,c.boardHold));
    r.wear = Math.min(100,r.wear+2);
  }
  delete c.boardHold;
}
