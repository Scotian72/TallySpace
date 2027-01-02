import { COMPANIES, COMPANY_BY_ID, COMPANY_CARRIERS } from '../data/companies.js';
import { SHIP_SALES as R } from '../data/yardTrade.js';
import { factionBids, deliverHull } from './PowerIndustry.js';
import { companyAccounts } from './CompanyEconomy.js';
import { record } from './FrontierAccounts.js';
import { formatTallies as money } from '../currency.js';
import { designStats, sanitizeShipName } from './ShipBuilder.js';

const active = sale => sale.paid < sale.total && !sale.failed;
const weekly = sale => Math.ceil((sale.total-sale.down)/R.weeks);
const wallet = (s,id) => {
  const op = COMPANY_CARRIERS[id];
  if (!op) return { account:s.firmBooks[id], key:'cash' };
  const lane = s.demand[op.route];
  return { account:lane.accounts, key:op.key, firm:lane.competition.firms[op.key] };
};

// Bids are indications until handover. No customer can spend a board escrow.
export function offers(s, design) {
  const stats = designStats(design);
  const bids = factionBids(s,stats);
  for (const c of COMPANIES) {
    const prev = s.designOffice.sales[c.id];
    if (prev && (active(prev) || s.day < prev.day + R.repeatDays)) continue;
    const a = companyAccounts(s,c.id);
    if (!a.units || a.suspended || a.ready || a.cash <= R.reserve) continue;
    const { firm } = wallet(s,c.id);
    if (firm && (firm.model !== 'freight' || firm.unpaid || firm.ships >= 4)) continue;
    const freight = firm || c.types.includes('Freight');
    const survey = c.types.includes('Survey') || c.types.includes('Prospecting');
    const support = c.types.includes('Salvage Lead') || c.types.includes('Mining');
    const match = survey && stats.probeCapacity ? 'Survey probes'
      : support && stats.droneCapacity ? 'Drone support'
      : freight && stats.cargoTotal >= 160 ? 'Bulk freight'
      : c.types.includes('Passenger') && stats.speed >= 1 ? 'Passenger service'
      : freight && stats.cargoTotal >= 70 ? 'Local freight' : null;
    if (!match) continue;
    const tier = firm?.tier ?? c.tier;
    const rate = (match === 'Local freight' ? .89 : match === 'Bulk freight' ? .96 : 1.02)
      + Math.min(.04,Math.max(0,s.reputation)/2500);
    const total = Math.round(stats.price*rate);
    const down = Math.min(total, a.cash-R.reserve);
    if (total > R.ceilings[tier] || down < Math.ceil(total*R.minimum)) continue;
    bids.push({ id:c.id, name:c.name, carrier:!!firm, match, tier, wear:a.wear, losses:firm?.lossPeriods ?? 0, total, down, weekly:weekly({total,down}) });
  }
  return bids.sort((a,b)=>b.down-a.down || b.total-a.total || a.id.localeCompare(b.id));
}

function collect(s,sale,amount) {
  const { account, key, firm } = wallet(s,sale.id);
  account[key] -= amount;
  if (firm) firm.invested += amount;
  s.company.cash += amount;
  s.trackFinance({ income:amount });
  const project = s.outposts.projects[sale.port];
  if (project) record(project,s.day,'sales',amount);
  const yard = s.designOffice.yards[sale.port];
  yard.collected += amount;
  sale.paid += amount;
}

export function sellHull(s, port, line, input) {
  const job = line.work;
  if (job?.kind !== 'ship' || job.days !== job.elapsed || job.registry !== input.registry)
    return s.say('Choose a completed hull at this slip.',false);
  const bid = offers(s,job.design).find(o=>o.id === input.buyer);
  if (!bid || input.total !== bid.total || input.down !== bid.down)
    return s.say('The offer changed. Review current bids before signing.',false);
  if (bid.power) return deliverHull(s,port,line,bid);
  const yard = s.designOffice.yards[port];
  const sale = { id:bid.id, port, day:s.day, name:job.name, registry:job.registry,
    hull:job.design.pattern.hull.name, cost:job.total, total:bid.total, down:bid.down,
    paid:0, missed:0, next:s.day+7, failed:false };
  s.designOffice.sales[bid.id] = sale;
  const { firm } = wallet(s,bid.id);
  if (firm) {
    if (!firm.yardHull) firm.ships++;
    firm.yardHull = true;
  }
  yard.sold++;
  yard.soldCost += job.total;
  line.work = null;
  collect(s,sale,bid.down);
  const text = bid.name + ' took ' + job.name + ' for ' + money(bid.total) + '. Received ' + money(bid.down) + ' today.';
  s.log(text);
  return s.say(text);
}

export function collectSales(s) {
  for (const id in s.designOffice.sales) {
    const sale = s.designOffice.sales[id];
    if (!active(sale) || s.day < sale.next) continue;
    const a = companyAccounts(s,sale.id);
    const name = COMPANY_BY_ID[sale.id].name;
    const due = Math.min(weekly(sale),sale.total-sale.paid);
    const paid = a.units ? Math.min(due,Math.max(0,a.cash-R.reserve)) : 0;
    if (paid) collect(s,sale,paid);
    sale.next = s.day + 7;
    sale.missed = paid < due ? sale.missed + 1 : 0;
    if (sale.paid === sale.total) s.log(name + ' finished paying for ' + sale.name + '.');
    else if (!a.units || sale.missed >= R.missed || s.day-sale.day >= R.maturity*7) {
      sale.failed = true;
      s.designOffice.yards[sale.port].lost += sale.total-sale.paid;
      s.log(name + ' defaulted on ' + sale.name + '. Wrote off ' + money(sale.total-sale.paid) + '.');
    } else if (sale.missed === 1) s.log(name + ' paid only ' + money(paid) + ' of ' + money(due) + ' on ' + sale.name + '.');
  }
}

export function salesView(s,port) {
  return Object.values(s.designOffice.sales).filter(r=>r.port===port).map(r=>({
    ...r, buyer:COMPANY_BY_ID[r.id].name, balance:r.total-r.paid, weekly:weekly(r), active:active(r)
  })).sort((a,b)=>b.day-a.day);
}

const valid = (n,max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
export function loadSales(office, raw, day) {
  const used = new Set();
  for (const yard of Object.values(office.yards)) for (const line of [yard,...yard.extra]) {
    if (line.work?.registry) used.add(line.work.registry);
  }
  for (const {id} of COMPANIES) {
    const r = raw?.[id];
    if (!r || !Object.hasOwn(office.yards,r.port) || !office.yards[r.port].built ||
      !valid(r.day,day) || !r.day || !valid(r.total,R.ceilings.interregional) || !r.total ||
      !valid(r.paid,r.total) || !valid(r.down,r.paid) || r.down < Math.ceil(r.total*R.minimum) ||
      !valid(r.cost,5000000) || !r.cost || !valid(r.missed,R.missed) ||
      !valid(r.next,day+7) || r.next <= r.day || !/^CY-\d{6}$/.test(r.registry) || used.has(r.registry) ||
      !office.drawings.some(p=>p.kind==='hull' && p.name===r.hull)) continue;
    used.add(r.registry);
    office.sales[id] = { id, port:r.port, day:r.day, name:sanitizeShipName(r.name), registry:r.registry,
      hull:r.hull, cost:r.cost, total:r.total, down:r.down, paid:r.paid, missed:r.missed, next:r.next, failed:r.failed===true };
  }
}

export function tradeProblems(s) {
  const check = { ...s.designOffice, sales:{} };
  loadSales(check,s.designOffice.sales,s.day);
  return Object.keys(check.sales).length === Object.keys(s.designOffice.sales).length ? [] : ['Invalid shipyard sale'];
}
