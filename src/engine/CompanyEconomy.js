import { businessCycle } from './BusinessCycle.js';
import { COMPANIES, COMPANY_BY_ID, COMPANY_CARRIERS } from '../data/companies.js';
import { COMPANY_SCALE, BUSINESS as B } from '../data/companyEconomy.js';
import { WORKS, INDUSTRY } from '../data/industry.js';
import { MINING_RULES } from '../data/mining.js';
import { systemById } from '../data/systems.js';
import { fitHull, fitRepair, yardPlan } from './Industry.js';

const kit = MINING_RULES.orderValue * INDUSTRY.input;
const plants = {}, local = {};
for (const port of Object.keys(WORKS)) (plants[systemById[port].region] ??= []).push(port);
for (const c of COMPANIES) {
  if (!COMPANY_CARRIERS[c.id]) (local[systemById[c.home].region] ??= []).push(c.id);
}
const amount = (n, max = 1e12, fallback = 0) => Number.isSafeInteger(n) && n >= 0 ? Math.min(n, max) : fallback;
const reasons = ['Trading', 'Building', 'Expanded', 'Sold equipment', 'Local service', 'Outside service', 'Maintenance overdue', 'Holding cash'];
export function loadBooks(raw, day, legacy = {}) {
  return Object.fromEntries(COMPANIES.map((c,i) => {
    const carrier = COMPANY_CARRIERS[c.id], scale = COMPANY_SCALE[c.tier];
    const r = raw?.[c.id] ?? {};
    const units = carrier ? 0 : Math.max(1,amount(r.units,scale.capacity));
    const opening = legacy['firm:' + c.id]?.balance ?? scale.opening;
    return [c.id, {
      cash: carrier ? null : amount(r.cash,1e9,opening), units,
      wear: amount(r.wear,100,i % 49), reviewed: amount(r.reviewed,day),
      ready: !carrier && units < scale.capacity ? amount(r.ready,day+B.construction) : 0,
      decision: reasons.includes(r.decision) ? r.decision : 'Trading',
      service: amount(r.service), kits: amount(r.kits,amount(r.service)), spent: amount(r.spent),
      bought: amount(r.bought), sold: amount(r.sold), fees: amount(r.fees),
      recovered: amount(r.recovered), raided: amount(r.raided), ore: amount(r.ore), quota: amount(r.quota,B.oreLimit),
      sales: amount(r.sales), overhead: amount(r.overhead), streak: amount(r.streak,8)
    }];
  }));
}

// Carrier balances and expansion always belong to their lane. No second purse.
function laneOf(s, id) {
  const op = COMPANY_CARRIERS[id];
  if (!op) return null;
  const lane = s.demand[op.route], key = op.key;
  const firm = lane.competition.firms[key];
  const closed = firm.model === 'closed' || Boolean(firm.branch) || (id === 'marrow' && s.reach.rival.status === 'gone');
  return {lane, key, firm, closed};
}
export function companyAccounts(s,id) {
  const r = s.firmBooks?.[id];
  if (!r || !Object.hasOwn(COMPANY_BY_ID,id)) return null;
  const op = laneOf(s,id);
  return { ...r, cash: op ? op.lane.accounts[op.key] : r.cash,
    units: op ? op.closed ? 0 : op.firm.ships : r.units,
    invested: op ? op.firm.invested : r.bought * B.build,
    due: r.wear >= B.serviceAt, suspended: r.wear >= B.suspendAt,
    decision: op?.closed ? 'Closed' : r.ready ? 'Building' : r.decision };
}

// Reserve a relief captain's pay from the same ledger as the employer's
// other operating costs. Pay is held until the voyage settles.
export function bookCaptainPay(s, id, amount) {
  const account = companyAccounts(s, id);
  if (!account?.units || account.suspended || !Number.isSafeInteger(amount) || amount <= 0 || account.cash < amount) return false;
  postCaptainCost(s, id, amount);
  return true;
}

export function returnCaptainBonus(s, job) {
  if (job.firm && job.bonus) postCaptainCost(s, job.firm, -job.bonus);
}

export function creditTransfer(s,id,fee) {
  const op=laneOf(s,id);
  if(!op||!Number.isSafeInteger(fee)||fee<=0)return;
  op.lane.accounts[op.key]+=fee;
  op.firm.flow+=fee;
}

// The public registry is a receipt history. Post each award once to the
// operating book that also pays maintenance and finances expansion.
export function publicAward(s,id,gross,direct){
  const r=s.firmBooks[id],net=gross-direct;
  if(!r||![gross,direct,net].every(n=>Number.isSafeInteger(n)&&n>=0))return false;
  if(laneOf(s,id))creditTransfer(s,id,net);
  else r.cash+=net;
  r.sales+=gross;
  r.overhead+=direct;
  return true;
}

function postCaptainCost(s, id, amount) {
  const op = laneOf(s, id);
  if (op) {
    op.lane.accounts[op.key] -= amount;
    op.firm.flow -= amount;
  } else s.firmBooks[id].cash -= amount;
  s.firmBooks[id].overhead = Math.max(0,s.firmBooks[id].overhead + amount);
}

function service(s,c,r,op) {
  if (r.wear < B.serviceAt) return;
  const candidates = plants[systemById[c.home].region] ?? [];
  const port = candidates.find(p => s.mining.kilns[p]?.line.stock);
  const cash = op ? op.lane.accounts[op.key] : r.cash;
  const bill = port ? kit : B.contractor;
  if (cash < bill || (!port && candidates.length && r.wear < B.suspendAt)) {
    r.decision = 'Maintenance overdue';
    return;
  }
  if (port && !fitRepair(s,WORKS[port],kit)) return;
  if (op) {
    op.lane.accounts[op.key] -= bill;
    op.firm.flow -= bill;
  } else r.cash -= bill;
  r.wear = 0;
  r.service++;
  r.spent += bill;
  if (port) r.kits++;
  r.decision = port ? 'Local service' : 'Outside service';
}

// A week represents sales to local customers. Demand is seasonal, limited by
// working capacity, and reduced when machinery is overdue for maintenance.
export function reviewCompanies(s) {
  if (s.day % B.week) return;
  const week = s.day / B.week;
  const demand = 1-businessCycle(s).cut/200;
  for (let i=0; i<COMPANIES.length; i++) {
    const c = COMPANIES[(i+week) % COMPANIES.length], r = s.firmBooks[c.id];
    if (r.reviewed >= s.day) continue;
    r.reviewed = s.day;
    const op = laneOf(s,c.id);
    if (op) {
      if (op.closed || (!op.firm.review && r.wear < B.serviceAt) || op.lane.tender?.booking?.carrierAccount === op.key) continue;
      r.wear = Math.min(100,r.wear + 3 + op.firm.ships + (op.firm.flow > 0 ? 4 : 0));
      service(s,c,r,op);
      continue;
    }
    const scale = COMPANY_SCALE[c.tier];
    if (r.ready && r.ready <= s.day) {
      r.ready = 0;
      r.units++;
      r.decision = 'Expanded';
    }
    const season = B.demand[(week + c.id.length + s.rng.seed % 7) % B.demand.length];
    const ban=s.accords?.sanction;
    const access=ban?.target===c.id&&ban.until>s.day ? .55 : 1;
    const sales = Math.round(access * demand * scale.clients * (1 + .46*(r.units-1)) * season/100 *
      (r.wear >= B.suspendAt ? .32 : r.wear >= B.serviceAt ? .74 : 1));
    const bill = Math.round(scale.overhead * (s.designOffice?.sales?.[c.id] ? .85 : 1)) + (r.units-1)*3050;
    const opening = r.cash;
    r.cash += sales;
    r.sales += sales;
    const paid = Math.min(bill,r.cash);
    r.cash -= paid;
    r.overhead += paid;
    r.quota = B.oreLimit;
    r.wear = Math.min(100,r.wear + 6 + r.units*2);
    service(s,c,r,null);
    r.streak = r.cash > opening ? Math.min(8,r.streak+1) : 0;
    if (!r.ready && r.units > 1 && r.cash < B.reserve) {
      r.units--;
      r.sold++;
      r.cash += B.liquidation;
      r.decision = 'Sold equipment';
    } else if (!r.ready && r.units < scale.capacity && r.wear < B.serviceAt &&
        r.streak >= 3 && r.cash >= scale.opening + B.build && season >= 100) {
      const port = plants[systemById[c.home].region]?.find(p=>s.mining.kilns[p]?.line.stock >= 3);
      const plan = port && yardPlan(s,WORKS[port],B.construction,3*kit);
      if (plan) fitHull(s,plan);
      r.cash -= B.build;
      r.ready = s.day + (plan?.days ?? B.construction);
      r.bought++;
      r.streak = 0;
      r.decision = 'Building';
    } else if (r.cash < B.reserve && r.wear < B.serviceAt) r.decision = 'Holding cash';
    // Surplus operating cash leaves the local division as dividends.
    r.cash = Math.min(r.cash,scale.opening*2);
  }
}

// A local customer can underwrite a shortfall. Bids are per actual ore unit,
// drawn from cash still free after board escrows and protected operating funds.
export function oreBid(s, port, plant) {
  if (plant.feed >= 50 || plant.line?.stock >= 12) return null;
  const ids = local[systemById[port].region] ?? [];
  const id = ids.find(key => {
    const r = s.firmBooks?.[key];
    return r?.quota && r.cash >= B.reserve + B.oreRate && r.wear < B.suspendAt;
  });
  if (!id) return null;
  const r = s.firmBooks[id];
  return {id, name:COMPANY_BY_ID[id].name, rate:B.oreRate,
    units:Math.min(r.quota,Math.floor((r.cash-B.reserve)/B.oreRate))};
}
export function payOreBid(s,bid,units) {
  if (!bid) return;
  const r = s.firmBooks[bid.id];
  const count = Math.min(units,bid.units);
  r.cash -= count * bid.rate;
  r.ore += count * bid.rate;
  r.quota -= count;
}

// A fence or breaker can recover part of an already-funded fee from a
// regional operator. Failure and partial delivery never release this money.
export function partnerBid(s,region,type) {
  const raid = type === 'Piracy';
  if (!raid && type !== 'Salvage Lead' && type !== 'Scrapping') return null;
  const ids = local[region] ?? [];
  if (!ids.length) return null;
  const id = ids[(Math.floor((s.day-1)/4) + (raid ? 1 : 0)) % ids.length];
  const r = s.firmBooks?.[id];
  if (!r) return null;
  const cap = raid ? 4200 : type === 'Salvage Lead' ? 2600 : 1700;
  const fee = Math.min(cap,Math.max(0,r.cash - (raid ? 0 : B.reserve)));
  return fee ? {id,fee,raid,name:COMPANY_BY_ID[id].name} : null;
}

export function settlePartner(s,contract,paid) {
  const bid = contract.commission?.partner;
  if (!bid || !Object.hasOwn(COMPANY_BY_ID,bid.id) || COMPANY_CARRIERS[bid.id]) return 0;
  const raid = contract.type === 'Piracy';
  if (!raid && !['Salvage Lead','Scrapping'].includes(contract.type)) return 0;
  const r = s.firmBooks[bid.id];
  const charge = Math.min(paid,amount(bid.fee,raid ? 4200 : 2600),Math.max(0,r.cash-(raid ? 0 : B.reserve)));
  if (charge <= 0) return 0;
  r.cash -= charge;
  if (raid) {
    r.raided += charge;
    r.wear = Math.min(100,r.wear+15);
  } else {
    r.recovered += charge;
    r.wear = Math.max(0,r.wear-12);
  }
  return charge;
}

export function businessProblems(s) {
  for (const c of COMPANIES) {
    const r = s.firmBooks[c.id];
    if (!r || !Number.isSafeInteger(r.wear) || r.wear < 0 || r.reviewed > s.day || r.wear > 100 ||
        r.kits > r.service || r.ready > s.day + B.construction || r.quota < 0 || r.quota > B.oreLimit ||
        (COMPANY_CARRIERS[c.id] ? r.cash !== null : !Number.isSafeInteger(r.cash) || r.cash < 0 ||
          r.units < 1 || r.units > COMPANY_SCALE[c.tier].capacity)) return ['Invalid business accounts at '+c.id];
  }
  return [];
}
