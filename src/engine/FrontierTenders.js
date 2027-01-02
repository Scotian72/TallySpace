import { reliefOrder } from './ColonyWatch.js';
import * as Blockade from './Blockade.js';
import { FRONTIER_TENDERS as R, PASSAGE } from '../data/frontierTenders.js';
import { COMPANY_BY_ID, COMPANIES, COMPANY_CARRIERS } from '../data/companies.js';
import { laneDays, systemById } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { formatTallies } from '../currency.js';
import { carrierOperation, companyCanPost } from './CompanyMarket.js';
import { marketCashflow, marketRoute } from './Demand.js';
import { reserveBalance } from './CashPlan.js';
import { record } from './FrontierAccounts.js';
import { quote } from './Trade.js';

const amount = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 ? Math.min(value, max) : 0;
const name = (good) => GOODS[good].short.toLowerCase();
const carrierName = (t) => COMPANY_BY_ID[t.firm]?.name ?? t.shipName;
const lotLimit = Math.max(...R.lots);
const lotsFor = (space) => [...new Set([...R.lots.filter((units) => units <= space), Math.min(space, lotLimit)])]
  .filter((units) => units > 0).sort((a, b) => a - b);
const carriers = new Set(COMPANIES.filter(({ id, types }) => types.includes('Freight') || Object.hasOwn(COMPANY_CARRIERS, id)).map(({ id }) => id));
const traveling = (t) => t.phase === 'pickup' || t.phase === 'transit';
export const newTenderBook = () => ({ cash: 0, next: 1, active: [], history: [] });
export const findTender = (project, id) => project.tenders?.active.find((tender) => tender.id === id);

function restore(raw, today, routeLength, closed) {
  if (!raw || !R.goods.includes(raw.good) || !amount(raw.units) || raw.units > lotLimit || !amount(raw.id) || !amount(raw.posted, today)
    || raw.posted > today || !Number.isSafeInteger(raw.due) || raw.due < raw.posted || raw.due > today + 120) return null;
  const phase = closed ? 'closed' : ['open', 'own', 'pickup', 'transit'].includes(raw.phase) ? raw.phase : null;
  if (!phase) return null;
  const firm = carriers.has(raw.firm) ? raw.firm : null;
  if ((phase === 'pickup' || phase === 'transit') && !firm) return null;
  const owned = typeof raw.ship === 'string' && /^FS-\d+$/.test(raw.ship) ? raw.ship : null;
  if (phase === 'own' && !owned) return null;
  return { ...(firm && Object.hasOwn(PASSAGE.terms,raw.permit) ? { permit:raw.permit } : {}), ...(raw.governor === true ? { governor: true } : {}), id: raw.id, phase, good: raw.good, units: raw.units, posted: raw.posted, due: raw.due, firm, ship: owned,
    shipName: typeof raw.shipName === 'string' ? raw.shipName.slice(0, 70) : null,
    awarded: amount(raw.awarded, today), eta: amount(raw.eta, today + 120), step: amount(raw.step, routeLength - 1),
    cargo: amount(raw.cargo, raw.units), delivered: amount(raw.delivered, raw.units), spent: amount(raw.spent),
    landed: amount(raw.landed, today), escrow: closed || phase === 'open' || phase === 'own' ? 0 : amount(raw.escrow, R.maxBudget),
    fee: amount(raw.fee, R.maxBudget), pace: amount(raw.pace, R.bidders.length - 1),
    closed: closed ? amount(raw.closed, today) : 0, result: closed && typeof raw.result === 'string' ? raw.result.slice(0, 100) : null };
}

export function loadTenders(raw, project, today, path, room) {
  const book = newTenderBook();
  if (!raw) return book;
  const all = (list) => Array.isArray(list) ? list : [];
  book.cash = amount(raw.cash, R.maxBudget);
  book.history = all(raw.history).slice(0, R.history).map((row) => restore(row, today, path.length, true)).filter(Boolean);
  const seen = new Set(book.history.map(({ id }) => id));
  let held = 0;
  for (const item of all(raw.active).slice(0, R.maxOpen)) {
    const t = restore(item, today, path.length, false);
    if (!t || seen.has(t.id)) continue;
    if (t.escrow > R.maxBudget - held || (t.phase === 'own' && project.orders[t.ship]?.tender !== t.id)
      || (traveling(t) && (t.phase === 'pickup' ? t.units : t.cargo) > room(t.good) - inboundTender({ tenders: book }, t.good))) {
      book.cash = Math.min(R.maxBudget, book.cash + t.escrow);
      continue;
    }
    seen.add(t.id);
    book.active.push(t);
    held += t.escrow;
  }
  book.cash = Math.min(book.cash, R.maxBudget - held);
  book.next = Math.max(1, amount(raw.next, 1000000000), ...[...seen].map((id) => id + 1));
  return book;
}

export function inboundTender(project, good, except) {
  return (project.tenders?.active ?? []).reduce((sum, t) => sum + (t !== except && t.good === good && traveling(t)
    ? t.phase === 'pickup' ? t.units : t.cargo : 0), project.networkInbound?.[good] ?? 0);
}

function laneTime(path, step, pace) {
  return Math.max(1, Math.ceil(laneDays(systemById[path[step]], systemById[path[step + 1]]) * R.bidders[pace].speed));
}

const tripTime = (path, pace) => path.slice(1).reduce((sum, _, i) => sum + laneTime(path, i, pace), 0);

// A commissioned governor plans for an ordinary loaded crossing plus four
// days for bids, loading and the next surface shuttle. Budgets, warehouse
// capacity, prior bookings and the owner's reserve still limit every order.
export function reliefDays(project,path) {
  if(!project.cabinet?.staff.governor||!project.cabinet.supplies.limit)return 6;
  return Math.min(21,Math.max(10,tripTime(path,1)+4));
}

export function tradingPartners(s, project, path) {
  const depot = systemById[path[0]];
  const preferred = COMPANIES.filter((company) => company.home === depot.id || company.regions.includes(systemById[project.port].region)
    || company.regions.includes(depot.region));
  return preferred.filter(({ id }) => carriers.has(id) && companyCanPost(s, id, 'Freight')
    && !s.frontierFreightCarrierBusy(id))
    .sort((a, b) => Number(b.home === depot.id) - Number(a.home === depot.id))
    .slice(0, R.bidders.length);
}

function bidsFor(s, project, t, path) {
  if (t.phase !== 'open' || s.day <= t.posted) return [];
  const restricted = Blockade.closed(s,project);
  const deal = restricted && Blockade.permitted(s,project);
  if (restricted && !deal) return [];
  const terms = deal && PASSAGE.terms[deal.term];
  const stockCost = quote(s, path[0], t.good, t.units, 'buy').total;
  return tradingPartners(s,project,path).map(({ id }, pace) => {
      if (deal && deal.firm !== id) return null;
      const days = tripTime(path, pace);
      const fee = Math.ceil((days * 295 + 45 * t.units) * R.bidders[pace].fee * (1 + (terms?.premium ?? 0) / 100));
      return { id, firm: COMPANY_BY_ID[id].name, pace, fee, days, escrow: fee + Math.ceil(stockCost * 1.25),
        protected: Math.max(R.bidders[pace].protection,terms?.cover ?? 0), quote: fee + stockCost };
    }).filter(Boolean);
}

export function settleTender(s, project, t, outcome, note) {
  const book = project.tenders;
  book.cash += t.escrow;
  t.escrow = 0;
  t.closed = s.day;
  t.phase = 'closed';
  t.result = outcome;
  book.active = book.active.filter((row) => row !== t);
  book.history.unshift(t);
  book.history.length = Math.min(R.history, book.history.length);
  note(`Tender ${t.id} · ${outcome} · delivered ${t.delivered}/${t.units} ${name(t.good)} · ${formatTallies(t.spent)} spent.`);
}

function awardBlocker(bid, cash, space, units) {
  if (!bid) return 'That carrier is no longer bidding.';
  if (bid.escrow > cash) return 'Fund the freight account first.';
  if (space < units) return 'Not enough warehouse space.';
  return null;
}

export function tenderAction(s, project, action, value, path, room, assign, note) {
  const book = project.tenders ??= newTenderBook();
  const [first, second] = String(value ?? '').split(':');
  if (action === 'tender-fund') {
    const cash = Number(first);
    const held = book.active.reduce((sum, t) => sum + t.escrow, 0);
    if (!R.funds.includes(cash) || book.cash + held + cash > R.maxBudget || s.company.cash - cash < reserveBalance(s))
      return s.say('The transfer exceeds the company reserve or the tender account limit.', false);
    s.company.cash -= cash;
    book.cash += cash;
    return s.say(`${formatTallies(cash)} moved to the frontier freight account.`);
  }
  if (action === 'tender-withdraw') {
    s.company.cash += book.cash;
    book.cash = 0;
    return s.say('Uncommitted freight funds returned to the company account.');
  }
  if (action === 'tender-post') {
    const units = Number(second);
    if (!R.goods.includes(first) || !lotsFor(room(first)).includes(units))
      return s.say('Choose a freight lot that fits the site’s current manifest.', false);
    if (book.active.length >= R.maxOpen) return s.say('Close a tender before posting another.', false);
    const t = { id: book.next++, phase: 'open', good: first, units, posted: s.day, due: s.day + R.openDays + tripTime(path, 0) + R.pickupDays,
      firm: null, ship: null, shipName: null, awarded: 0, eta: 0, step: 0, cargo: 0, delivered: 0, spent: 0, landed: 0, escrow: 0, fee: 0, pace: 0 };
    book.active.push(t);
    note(`Tender ${t.id} posted for ${units} ${name(first)} from ${systemById[path[0]].short}.`);
    return s.say('Tender posted. Choose a company bid when they arrive or assign one of your ships.');
  }
  const t = findTender(project, Number(first));
  if (action === 'tender-cancel' && (t?.phase === 'open' || t?.phase === 'pickup')) {
    settleTender(s, project, t, 'Canceled by owner', note);
    return s.say('Tender canceled.');
  }
  if (!t || t.phase !== 'open') return s.say('Choose an open tender.', false);
  if (action === 'tender-own') return assign(t, second);
  const bid = action === 'tender-award' && bidsFor(s, project, t, path).find(({ id }) => id === second);
  const issue = awardBlocker(bid, book.cash, room(t.good), t.units);
  if (issue) return s.say(issue, false);
  Object.assign(t, { phase: 'pickup', firm: bid.id, fee: bid.fee, pace: bid.pace, escrow: bid.escrow, awarded: s.day, eta: s.day + 1 });
  if (Blockade.closed(s,project)) t.permit = project.passage.term;
  book.cash -= bid.escrow;
  note(`${bid.firm} accepted tender ${t.id} with ${formatTallies(bid.escrow)} in escrow.`);
  return s.say(`${bid.firm} will buy the freight at ${systemById[path[0]].short} and run it to ${systemById[project.port].short}.`);
}

// A distinct mandate. Never spend against the player's own open postings.
// Count the full escrow once at award, including the price buffer. Residual
// funds return to this world's freight account on settlement, as usual.
export function governorSupply(s, project, path, room, note) {
  const { cabinet, tenders: book } = project;
  const plan = cabinet?.supplies;
  if (!cabinet?.staff.governor || !plan?.limit || !project.colony?.opened) return;
  if (Blockade.closed(s,project) && !Blockade.permitted(s,project)) { plan.status = Blockade.hold; return; }
  const floor = Math.max(cabinet.floor, reserveBalance(s));
  const actor = Object.create(s);
  actor.say = (message, ok = true) => ({ message, ok });
  const order = (action, value) => tenderAction(actor, project, action, value, path, room, null, note);
  const remaining = () => Math.max(0, plan.limit - plan.committed);
  const waiting = [];
  for (const t of book.active.slice()) {
    if (!t.governor || t.phase !== 'open') continue;
    if (room(t.good) < t.units) {
      settleTender(s, project, t, 'Inbound supply changed', note);
      continue;
    }
    const bid = bidsFor(s, project, t, path).sort((a,b) => a.escrow - b.escrow)[0];
    if (!bid) { waiting.push('Awaiting bids for ' + name(t.good)); continue; }
    if (bid.escrow > remaining()) {
      waiting.push(name(t.good) + ' needs ' + formatTallies(bid.escrow) + ' of authority');
      continue;
    }
    const transfer = Math.max(0, bid.escrow - book.cash);
    const held = book.active.reduce((total, row) => total + row.escrow, 0);
    if (book.cash + held + transfer > R.maxBudget || (transfer && s.company.cash - transfer < floor)) {
      waiting.push('Cash reserve or freight account limit reached');
      continue;
    }
    book.cash += transfer;
    const accepted = order('tender-award', t.id + ':' + bid.id);
    if (!accepted.ok) {
      book.cash -= transfer;
      waiting.push(accepted.message);
      continue;
    }
    s.company.cash -= transfer;
    plan.committed += bid.escrow;
  }
  // Include domestic supply flights and incoming cargo in room(). Keep
  // one posting per good and at most one new invitation per day.
  const inbound=good=>Object.values(project.orders).reduce((sum,o)=>sum+o.manifest[good],inboundTender(project,good));
  const wanted=reliefOrder(project,room,inbound,lotsFor,reliefDays(project,path));
  if (wanted && book.active.length < R.maxOpen && remaining() > 0) {
    const {good,units}=wanted;
    if (order('tender-post', good + ':' + units).ok) {
      book.active.at(-1).governor = true;
      waiting.push((wanted.urgent?'Urgent request · ':'Requested ') + units + ' ' + name(good));
    }
  }
  plan.status = waiting[0] ?? (!remaining() ? 'Limit reached' : book.active.length ? 'Watching deliveries' : 'Essential reserves covered');
}

function charge(s, project, t, cost, field) {
  t.escrow -= cost;
  t.spent += cost;
  project.spending += cost;
  record(project, s.day, field, cost);
  s.trackFinance({ otherExpense: cost });
}

function pickup(s, project, t, path, note) {
  const depot = path[0];
  const stock = s.market.stations[depot][t.good];
  const buying = (units) => quote(s, depot, t.good, units, 'buy').total;
  let units = Math.min(stock.stock, t.units);
  while (units && buying(units) + t.fee > t.escrow) units--;
  if (!units || !s.laneOpen(depot, path[1])) {
    if (s.day >= t.awarded + R.pickupDays) settleTender(s, project, t, 'Pickup failed', note);
    return;
  }
  const price = buying(units);
  stock.stock -= units;
  const route = marketRoute(s, depot, t.good);
  if (route) marketCashflow(s, route, depot, price);
  charge(s, project, t, price, 'supplies');
  Object.assign(t, { phase: 'transit', cargo: units, eta: s.day + laneTime(path, 0, t.pace) });
  note(`${COMPANY_BY_ID[t.firm].name} loaded ${units} ${name(t.good)} for tender ${t.id}.`);
}

export function advanceTenders(s, project, path, room, onDelivery, note) {
  for (const t of [...(project.tenders?.active ?? [])]) {
    if (t.phase === 'open' && s.day > t.posted + R.openDays) settleTender(s, project, t, 'Expired without award', note);
    if (t.phase === 'own' && !project.orders[t.ship]) settleTender(s, project, t, t.delivered ? 'Delivered before the carrier left' : 'Company carrier unavailable', note);
    if (!traveling(t) || s.day < t.eta) continue;
    if (t.phase === 'pickup') { pickup(s, project, t, path, note); continue; }
    if (s.day > t.due + R.overdueDays) { settleTender(s, project, t, 'Carrier turned back after delays', note); continue; }
    const from = path[t.step], to = path[t.step + 1];
    if (!to || !s.laneOpen(from, to)) continue;
    t.step++;
    if (t.step < path.length - 1) { t.eta = s.day + laneTime(path, t.step, t.pace); continue; }
    const exposure = Math.max(0, (65 - systemById[project.port].security) / 100) * (1 - Math.max(R.bidders[t.pace].protection, PASSAGE.terms[t.permit]?.cover ?? 0));
    if (s.rng.next() < exposure) {
      t.cargo = Math.max(0, t.cargo - s.rng.int(1, Math.max(1, Math.ceil(t.cargo * 0.65))));
      note(`${COMPANY_BY_ID[t.firm].name} lost freight to raiders on the approach.`);
    }
    t.delivered = Math.min(t.cargo, room(t.good, t));
    if (t.delivered) {
      const late = s.day > t.due;
      const fee = Math.floor(t.fee * t.delivered / t.units * (late ? 0.8 : 1));
      charge(s, project, t, fee, 'freight');
      const op = carrierOperation(s, t.firm);
      if (op?.model === 'freight') {
        const { route, key } = COMPANY_CARRIERS[t.firm];
        s.demand[route].accounts[key] += Math.floor(fee * 0.25);
      }
      onDelivery(t.good, t.delivered);
      t.landed = s.day;
    }
    settleTender(s, project, t, !t.delivered ? 'Cargo lost' : t.delivered < t.units ? 'Partial delivery' : s.day > t.due ? 'Late delivery' : 'Delivered', note);
  }
}

export function tenderView(s, project, path, room) {
  const book = project.tenders ?? newTenderBook();
  return { cash: book.cash, held: book.active.reduce((sum, t) => sum + t.escrow, 0),
    history: book.history.map((t) => ({ ...t, carrier: carrierName(t) })), funds: R.funds,
    origin: systemById[path[0]].short, posting: R.goods.map((good) => ({ good, lots: lotsFor(room(good)) })),
    active: book.active.map((t) => {
      const space = room(t.good, t);
      const bids = bidsFor(s, project, t, path).map(b => ({ ...b, blocker: awardBlocker(b, book.cash, space, t.units) }));
      return { ...t, bids, room: space, carrier: carrierName(t), location: systemById[path[t.step]]?.short };
    }) };
}

export function tenderProblems(project) {
  if (!project.tenders) return [];
  const { active, cash } = project.tenders;
  return active.length > R.maxOpen || new Set(active.map(({ id }) => id)).size !== active.length
    || cash < 0 || cash + active.reduce((sum, { escrow }) => sum + escrow, 0) > R.maxBudget
    || active.some((t) => t.delivered > t.units || t.escrow < 0 || (t.phase === 'own' && project.orders[t.ship]?.tender !== t.id))
    ? ['Invalid colony tender assignment, cargo or escrow'] : [];
}
