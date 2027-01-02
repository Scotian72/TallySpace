import { formatTallies } from '../currency.js';
import { captainPlan } from './Professions.js';
import { businessCycle } from './BusinessCycle.js';
import { COMPANIES, COMPANY_BY_ID, COMPANY_CARRIERS } from '../data/companies.js';
import { BUSINESS } from '../data/companyEconomy.js';
import { partnerBid, settlePartner } from './CompanyEconomy.js';
import { SPECIALIST_CAREERS, SPECIALIST_FUNDS, SPECIALIST_ROTATION_DAYS } from '../data/specialistWork.js';
import { CONTRACT_TYPES, CONTRACT_TYPE_NAMES } from '../data/rules.js';
import { REGIONS, REGIONAL_WORK } from '../data/regions.js';
import { systems, systemById, laneDays } from '../data/systems.js';
import { SHADOW_PORTS } from '../data/debtRecovery.js';
import RNG from './RNG.js';
import ContractBoard from './ContractBoard.js';
import { contractWorld, openNeighbours, standingOf } from './Reach.js';
import { lanePlaces } from './Course.js';
import { needsCorridorFix } from './SurveyCharts.js';

const legalGroups = Object.fromEntries(Object.entries(SPECIALIST_CAREERS)
  .flatMap(([key, career]) => career.jobs.map(({ type }) => [type, key])));
const extraTypes = CONTRACT_TYPE_NAMES.filter((type) => !Object.hasOwn(legalGroups, type));
const publicPorts = systems.filter((port) => !port.wild
  && port.connectedSystems.some((id) => !systemById[id].wild && systemById[id].region === port.region));
const stations = new Set(publicPorts.map(({ id }) => id));
const byRegion = Object.fromEntries(Object.keys(REGIONS).map((region) => [region, publicPorts.filter((port) => port.region === region)])
  .filter(([, ports]) => ports.length));
const isShadow = (type) => CONTRACT_TYPES[type].illegal === true;
const bound = (value, min, max) => Math.max(min, Math.min(max, value));
const count = (value, max = 1e9) => Number.isSafeInteger(value) ? bound(value, 0, max) : 0;
const cycleAt = (day) => Math.floor((day - 1) / SPECIALIST_ROTATION_DAYS);
const slotKey = (port, kind, slot) => `${port}/${kind}/${slot}`;
const accountKey = (region, kind) => `${region}/${kind}`;
const candidatePorts = (region, type) => {
  const ports = byRegion[region] ?? [];
  const rule = CONTRACT_TYPES[type];
  if (isShadow(type)) return [...ports].sort((a, b) => a.security - b.security || a.id.localeCompare(b.id));
  return [...ports].sort((a, b) => brokerFit(b, type, rule) - brokerFit(a, type, rule) || a.id.localeCompare(b.id));
};

function brokerFit(port, type, rule) {
  return Number(port.contractBias === type) * 12
    + Number(rule.offered?.(port, port.security) ?? true) * 8
    + Number(port.yard && type === 'Mining') * 3
    + (type === 'Escort' ? (100 - port.security) : port.security) * 0.02;
}

const brokers = Object.fromEntries(Object.keys(byRegion).map((region) => {
  const assigned = {};
  const loads = {};
  for (const type of extraTypes) {
    const locations = candidatePorts(region, type);
    const port = isShadow(type) ? locations[0] : locations.find((item) => (loads[item.id] ?? 0) < 2) ?? locations[0];
    assigned[type] = port.id;
    loads[port.id] = (loads[port.id] ?? 0) + 1;
  }
  return [region, assigned];
}));

export function regionalJobDirectory(region) {
  if (!byRegion[region]) return [];
  return CONTRACT_TYPE_NAMES.map((type) => {
    const career = SPECIALIST_CAREERS[legalGroups[type]];
    return { type, office: career?.office ?? (isShadow(type) ? 'Off-book contacts' : 'Regional broker'),
      port: career ? null : brokers[region][type], shadow: isShadow(type) };
  });
}

export const newSpecialistWork = () => ({ accounts: {}, claimed: {}, reservation: null });
export const isCommission = (contract) => typeof contract?.id === 'string' && contract.id.startsWith('SW-');

function fundTerms(region, kind) {
  const rule = SPECIALIST_FUNDS[kind];
  const factor = Math.min(1.4, REGIONS[region]?.payMult ?? 1);
  return { capacity: Math.round(rule.capacity * factor), daily: Math.round(rule.daily * factor) };
}

function accountView(book, region, kind, day) {
  const terms = fundTerms(region, kind);
  const saved = book.accounts[accountKey(region, kind)];
  const balance = saved ? Math.min(terms.capacity, saved.balance + Math.max(0, day - saved.day) * terms.daily) : terms.capacity;
  return { ...terms, ...saved, balance, paid: saved?.paid ?? 0, completed: saved?.completed ?? 0, failed: saved?.failed ?? 0, day };
}

// Short jobs use up the most accessible sites. One opportunity returns
// every six days. Track the last work day separately from the fund balance.
function pressure(fund,day){
  return Math.max(0,(fund.pressure??0)-Math.floor((day-(fund.workDay??day))/6));
}
const operators=COMPANIES.filter(c=>!COMPANY_CARRIERS[c.id]);
const competitive=kind=>kind==='salvager'||kind==='surveyor';
export function rivalWeek(s){
  if(s.day%7 || !s.setupChoices?.tiered)return;
  const committed=new Set();
  for(const [key,old] of Object.entries(s.specialistWork.accounts)){
    const [region,kind]=key.split('/');
    if(!competitive(kind) || old.completed<(kind==='salvager'?24:40) || pressure(old,s.day)<6 ||
        old.rivalDay===s.day || s.day-old.workDay>21)continue;
    const desk=accountView(s.specialistWork,region,kind,s.day);
    const type=kind==='surveyor'?'Survey':'Salvage Lead';
    const eligible=operators.filter(c=>{
      const r=s.firmBooks[c.id];
      return !committed.has(c.id) && r?.units>=2 && r.wear<BUSINESS.serviceAt &&
        r.cash>BUSINESS.reserve+6000 && (c.regions.includes(region)||c.tier==='interregional') &&
        (c.types.includes(type)||c.tier==='interregional');
    });
    if(!eligible.length)continue;
    const c=eligible[(s.day/7)%eligible.length],r=s.firmBooks[c.id];
    const value=Math.round((kind==='surveyor'?6000:8300)*(1-businessCycle(s).cut/100));
    if(desk.balance<value+12000)continue;
    // The desk pays for one rival order. No draw from the player's escrow.
    desk.balance-=value;
    desk.rivalDay=s.day;
    desk.rival=c.id;
    desk.rivalPaid=(desk.rivalPaid??0)+value;
    desk.rivalWins=(desk.rivalWins??0)+1;
    const cost=Math.round(value*.79);
    r.cash+=value-cost;
    r.sales+=value;
    r.overhead+=cost;
    r.wear=Math.min(100,r.wear+5);
    committed.add(c.id);
    if(old.rival!==c.id && !old.rivalWins)s.log(c.name+' won a competing '+kind+' order in '+REGIONS[region].name+'. Rest the district or try another region.');
    s.specialistWork.accounts[key]=desk;
  }
}
export function deskTerms(s,kind,fund){
  if(!competitive(kind)||!s.setupChoices?.tiered||fund.completed<(kind==='salvager'?24:40))return null;
  const active=pressure(fund,s.day);
  const rival=s.day-(fund.rivalDay??-30)<=7?COMPANY_BY_ID[fund.rival]?.name:null;
  const cut=businessCycle(s).cut;
  const discount=Math.min(kind==='surveyor'?5:10,Math.floor(active/3))+
    (rival?(kind==='salvager'?7:3):0)+Math.ceil(cut/3);
  return {active,rival,cut,discount};
}

function localRng(seed, port, kind, cycle, slot) {
  let code = seed ^ Math.imul(cycle + 1, 0x9e3779b1);
  for (const ch of `${port}/${kind}/${slot}`) code = Math.imul(code ^ ch.charCodeAt(0), 16777619);
  return new RNG(code >>> 0);
}

function officesAt(port) {
  const offices = [
    ...Object.entries(SPECIALIST_CAREERS).map(([kind, career]) => [kind, career.jobs]),
    ...['regional', 'shadow'].map((kind) => [kind, Object.entries(brokers[port.region] ?? {})
      .filter(([type, id]) => (id === port.id || (kind === 'shadow' && (Object.hasOwn(SHADOW_PORTS, port.id) || (type === 'Smuggling' && port.connectedSystems.some(id => Object.hasOwn(SHADOW_PORTS, id)))))) && isShadow(type) === (kind === 'shadow'))
      .map(([type]) => ({ type, title: kind === 'shadow' ? 'Off-book commission' : 'Regional commission' }))])
  ];
  // Append to keep the IDs of earlier regional bookings stable across saves.
  const regional = offices.find(([kind]) => kind === 'regional')[1];
  if (CONTRACT_TYPES.Mining.offered(port) && !regional.some(job => job.type === 'Mining'))
    regional.push({type:'Mining', title:'Local extraction contract'});
  return offices.filter(([, jobs]) => jobs.length);
}

export function commissionOffers(s, fullOnly = false) {
  const { ship, day } = s;
  if (ship.travelPlan || !stations.has(ship.location)) return [];
  const origin = systemById[ship.location];
  const lanes = openNeighbours(s, origin.id).filter((id) => stations.has(id) && systemById[id].region === origin.region);
  if (!lanes.length) return [];
  const cycle = cycleAt(day);
  const world = contractWorld(s);
  return officesAt(origin).flatMap(([kind, jobs]) => {
    const fund = accountView(s.specialistWork, origin.region, kind, day);
    const specialist = SPECIALIST_CAREERS[kind];
    const terms=deskTerms(s,kind,fund);
    return jobs.flatMap(({ type, title, brief }, slot) => {
      const key = slotKey(origin.id, kind, slot);
      if (s.specialistWork.claimed[key] === cycle) return [];
      // A funded competing recovery sometimes takes the nearer concession.
      // Keep the outer job available and leave already signed contracts alone.
      if(kind==='salvager' && terms?.rival && terms.active>=12 && slot===0 && jobs.length>1 &&
         (fund.rivalWins%3===0))return [];
      const rng = localRng(s.rng.seed, origin.id, kind, cycle, slot);
      const fixes = type === 'Survey'
        ? lanes.filter((id) => lanePlaces(origin.id, id).some((site) => needsCorridorFix(s, site))) : [];
      const shadows = kind === 'shadow' ? lanes.filter(id => Object.hasOwn(SHADOW_PORTS, id)) : [];
      const gates = type === 'Survey' && s.setupChoices?.tiered && cycle % 2 === 0
        ? openNeighbours(s, origin.id).filter(id => stations.has(id) && systemById[id].region !== origin.region) : [];
      const to = rng.pick([...(gates.length ? gates : shadows.length ? shadows : fixes.length ? fixes : lanes)].sort());
      const desk = new ContractBoard({ rng, systemsById: systemById });
      const job = desk.generateContract(day, origin, s.reputation, world, { to, kind: type, cargo: brief ? rng.pick(brief) : undefined });
      delete job.companyId;
      const partner = s.setupChoices?.tiered && partnerBid(s,origin.region,type);
      if (specialist || (kind === 'shadow' && s.setupChoices?.tiered)) {
        const long = slot === 1;
        job.risk = bound(job.risk + (long ? 5 : -17), long ? 40 : 12, long ? 85 : 53);
        job.durationDays = Math.max(laneDays(origin, systemById[to]), rng.int(long ? 3 : 2, long ? 5 : 3));
        job.requiredCrewMinimum = Math.max(2, Math.round(job.risk / 25));
        const specialtyRate = REGIONAL_WORK[origin.region]?.types.includes(type) ? 1.08 : 1;
        const standingRate = bound(1 + (standingOf(s, origin.id) - 50) * .004, .84, 1.18);
        const fee = kind === 'hunter' ? 5650 : kind === 'shadow' ? (type === 'Piracy' ? 8700 : 5450) : 4600;
        job.payout = Math.round((fee + job.durationDays * 1430 + job.risk * 53 + (long ? 1050 : 0))
          * specialtyRate * standingRate * (1 + rng.int(-5, 5) / 100));
        if (s.setupChoices?.tiered) {
          // Underwriters pay for new chart data. Recovery work includes a breaker yard commission.
          const rate = { salvager: .91, hunter: .97, surveyor: 1.06, shadow: type === 'Piracy' ? 1.34 : 1.19 }[kind] ?? 1;
          job.payout = Math.round(job.payout * rate) + (gates.length ? 4600 : 0);
        }
        job.notes = specialtyRate > 1 ? ['Local specialty funding · +8%'] : [];
      }
      if (s.setupChoices?.tiered && (kind === 'salvager' || type === 'Mining' || type === 'Piracy')) {
        // Repeat clients pay for proven work. The regional desk still has to
        // reserve the whole payment, including its largest possible bonus.
        const proven = kind === 'salvager' ? fund.completed : fund.specialtyWins ?? 0;
        const step = Math.min(3, Math.floor(proven / 50));
        const percent = step * (kind === 'salvager' ? 7 : 5);
        if (percent) {
          job.payout = Math.round(job.payout * (1 + percent/100));
          job.notes.push('Repeat client · +' + percent + '% included');
        }
      }
      if (partner) {
        job.payout += partner.fee;
        job.notes.push((partner.raid ? 'Target shipment · ' : 'Recovery buyer · ') + partner.name + ' · ' + partner.fee + ' GT included');
      }
      if (gates.length) job.notes.push('Cross-region survey · 4,600 GT premium included');
      if (s.setupChoices?.tiered && specialist && kind !== 'shadow') {
        // A regional desk has a limited backlog of premium work. A new market
        // keeps its own book. Freeze the actual offer before reserving funds.
        const crowded = Math.min(1, Math.max(0, (fund.completed - 35) / 80));
        const discount = Math.round(crowded * (kind === 'salvager' ? 24 : 10));
        if (discount) {
          job.payout = Math.round(job.payout * (1 - discount / 100));
          job.notes.push('Regional backlog thinning · −' + discount + '% included');
        }
        if (origin.region !== 'reach' && fund.completed < 20) {
          job.payout = Math.round(job.payout * 1.12);
          job.notes.push('New regional client · +12% included for the first 20 completions');
        }
        if (ship.templateId === 'skiff' && s.derelict?.status !== 'adrift') {
          const share = kind === 'salvager' ? 42 : 62;
          job.payout = Math.round(job.payout * share / 100);
          job.notes.push('Skiff support subcontract · ' + share + '% of the usual fee before hull scaling');
        }
      }
      if(terms?.discount){
        // The premium job travels farther out into uncleared territory.
        const remote=slot===1 && terms.active>=12 && !gates.length;
        const discount=remote?Math.floor(terms.discount/2):terms.discount;
        job.payout=Math.round(job.payout*(1-discount/100));
        if(remote){
          job.risk=Math.min(89,job.risk+7);
          job.requiredCrewMinimum=Math.max(job.requiredCrewMinimum,Math.round(job.risk/25));
        }
        job.notes.push((terms.rival?terms.rival+' bid here · ':'')+
          (terms.cut?'Downturn · ':'')+'Regional rate −'+discount+'% included'+
          (remote?' · outer site +7 risk':'')+' · unused sites recover every 6 days');
      }
      const rules = CONTRACT_TYPES[type];
      // Two quotes on the same booking. Taking either closes both. The
      // customer escrows a fixed fee instead of insuring a partial result.
      const atRisk = fullOnly && s.setupChoices?.tiered && ship.templateId !== 'skiff'
        && (type === 'Mining' || type === 'Piracy');
      if (atRisk) {
        const target = type === 'Mining' ? 6500 + job.durationDays*3800 + job.risk*55 : 0;
        job.payout = Math.min(fund.capacity,Math.max(target,Math.round(job.payout*1.55)));
        job.notes.push('Success only · No advance, partial pay or extra bonus');
      }
      // Quote once, before the customer reserves the whole payment. No
      // late re-pricing if the captain is injured or relieved in flight.
      const plan=captainPlan(s,type);
      if(plan&&!partner&&ship.templateId!=='skiff'){
        const adjustment=Math.round((plan.rating-50)*0.6)/10;
        const quoted=Math.min(fund.capacity,Math.round(job.payout*(1+adjustment/100)));
        const change=quoted-job.payout;
        if(change&&quoted>0&&job.payout<=fund.capacity){
          job.payout=quoted;
          job.notes.push(plan.label+' '+plan.rating+'/100 · '+(change>0?'+':'')+formatTallies(change)+' included');
        }
      }
      const reserved = atRisk ? job.payout : Math.ceil(job.payout * (1.1 + Math.max(rules.salvageBonus ?? 0, rules.strike?.bonus ?? 0)));
      return [{ ...job, id: `SW-${origin.id}-${kind}-${cycle}-${slot}${atRisk ? '-full' : ''}`, expiryDay: (cycle + 1) * SPECIALIST_ROTATION_DAYS,
        commission: { key, kind, region: origin.region, cycle, reserved, ...(atRisk ? {fullOnly:true} : {}), ...(partner ? {partner} : {}) }, office: specialist?.office ?? (kind === 'shadow' ? 'Off-book contacts' : 'Regional broker'),
        commissionTitle: title, fund: fund.balance, sponsorIssue: fund.balance < reserved ? 'The sponsor lacks the funds to cover this commission.' : null,
        ...(kind === 'shadow' ? { shadowBroker: 'Regional contacts' } : {}) }];
    });
  });
}

export function bookCommission(s, contract) {
  const { kind, region, key, cycle, reserved } = contract.commission;
  const account = accountView(s.specialistWork, region, kind, s.day);
  if (s.specialistWork.reservation || s.specialistWork.claimed[key] === cycle || account.balance < reserved) return false;
  s.specialistWork.accounts[accountKey(region, kind)] = { ...account, balance: account.balance - reserved };
  s.specialistWork.claimed[key] = cycle;
  s.specialistWork.reservation = { id: contract.id, kind, region, reserved };
  return true;
}

export function finishCommission(s, contract, result, paid) {
  const item = s.specialistWork.reservation;
  if (item?.id !== contract.id) return;
  const { region, kind, reserved } = item;
  const account = accountView(s.specialistWork, region, kind, s.day);
  const recovered = result === 'SUCCESS' ? settlePartner(s,contract,count(paid,reserved)) : 0;
  account.balance = Math.min(account.capacity, account.balance + reserved - count(paid, reserved) + recovered);
  account.paid += count(paid, reserved);
  if(competitive(kind) && s.setupChoices?.tiered){
    const elapsed=s.day-(account.workDay??s.day);
    // Preserve partial recovery intervals across frequent bookings.
    const accrued=Math.max(0,(account.pressure??0)*6+(account.carry??0)-elapsed);
    const days=Math.min(180,accrued+6);
    account.workDay=s.day;
    account.pressure=Math.floor(days/6);
    account.carry=days%6;
  }
  if (result === 'SUCCESS') {
    account.completed += 1;
    if (contract.type === 'Mining' || contract.type === 'Piracy') account.specialtyWins = (account.specialtyWins ?? 0) + 1;
  }
  if (result === 'FAILURE') account.failed += 1;
  s.specialistWork.accounts[accountKey(region, kind)] = account;
  s.specialistWork.reservation = null;
}

export function loadSpecialistWork(raw, day, active) {
  const book = newSpecialistWork();
  for (const region of Object.keys(byRegion)) for (const kind of Object.keys(SPECIALIST_FUNDS)) {
    const key = accountKey(region, kind);
    const saved = raw?.accounts?.[key];
    if (!saved || !Number.isInteger(saved.day) || saved.day < 1 || saved.day > day) continue;
    const terms = fundTerms(region, kind);
    const recent=competitive(kind) && saved.workDay>0 && count(saved.workDay,day)===saved.workDay;
    const won=recent && Object.hasOwn(COMPANY_BY_ID,saved.rival) && saved.rivalDay>0 && count(saved.rivalDay,day)===saved.rivalDay;
    book.accounts[key] = { ...terms,
      ...(recent?{workDay:saved.workDay,pressure:count(saved.pressure,30),carry:count(saved.carry,5)}:{}),
      ...(won?{rival:saved.rival,rivalDay:saved.rivalDay,rivalWins:count(saved.rivalWins,day),rivalPaid:count(saved.rivalPaid)}:{}), balance: count(saved.balance, terms.capacity), paid: count(saved.paid),
      completed: count(saved.completed), ...(saved.specialtyWins ? {specialtyWins:count(saved.specialtyWins,count(saved.completed))} : {}), failed: count(saved.failed), day: saved.day };
  }
  const cycle = cycleAt(day);
  for (const port of publicPorts) for (const [kind, jobs] of officesAt(port)) jobs.forEach((_, slot) => {
    const key = slotKey(port.id, kind, slot);
    if (raw?.claimed?.[key] === cycle) book.claimed[key] = cycle;
  });
  const held = raw?.reservation;
  const terms = active?.commission;
  if (isCommission(active) && held?.id === active.id && terms?.reserved === held.reserved
    && terms.region === held.region && terms.kind === held.kind
    && byRegion[held.region] && Object.hasOwn(SPECIALIST_FUNDS, held.kind)
    && Object.hasOwn(book.accounts, accountKey(held.region, held.kind))
    && Number.isInteger(held.reserved) && held.reserved >= active.payout && held.reserved <= fundTerms(held.region, held.kind).capacity) {
    book.reservation = { id: held.id, kind: held.kind, region: held.region, reserved: held.reserved };
  }
  return book;
}

export function saveSpecialistWork(s) {
  const { accounts, claimed, reservation } = s.specialistWork;
  return { accounts, claimed: Object.fromEntries(Object.entries(claimed).filter(([, cycle]) => cycle === cycleAt(s.day))), reservation };
}

export function specialistProblems(s) {
  const { reservation, accounts } = s.specialistWork;
  if (isCommission(s.ship.activeContract) && reservation?.id !== s.ship.activeContract.id) return ['Active work commission has no escrow'];
  if (reservation && reservation.id !== s.ship.activeContract?.id) return ['A regional sponsor has an orphaned commission reservation'];
  if (Object.values(accounts).some(({ balance, capacity }) => !Number.isSafeInteger(balance) || balance < 0 || balance > capacity))
    return ['Regional commission funds are out of bounds'];
  return [];
}
