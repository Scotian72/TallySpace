// The local contract board. Jobs are posted at a station and only appear
// while you're docked there. Posted pay depends on risk, length, type and
// your reputation; ship-specific bonuses (cargo, modules) apply on top.
import { companyForJob } from '../data/companies.js';
import { CONTRACT_TYPES, CONTRACT_TYPE_NAMES, CONTRACT_PAY as PAY } from '../data/rules.js';
import { laneDays } from '../data/systems.js';
import { BRIEF_CYCLE_DAYS, OUTER_WORK } from '../data/outerWork.js';
import { newFrontierWork } from './FrontierWork.js';

export function civilianCall(day,port) {
  const rotation=['Emergency Delivery','Survey','Salvage Lead','Prospecting','Passenger','Scrapping'];
  const offset=Array.from(port.id).reduce((n,c)=>n+c.charCodeAt(0),0);
  return rotation[(Math.floor(day/5)+offset)%rotation.length];
}

const TYPE_FLAVOR = {
  Freight: ['machine parts', 'hydroponic stock', 'reactor shielding', 'medical supplies', 'water ice', 'prefab habitat panels'],
  Passenger: ['contract workers', 'a family relocating', 'a survey team', 'pilgrims', 'a touring band', 'station inspectors'],
  Survey: ['a gravity anomaly', 'an uncharted debris field', 'a dead beacon', 'a new jump corridor', 'a comet trail'],
  Escort: ['an ore convoy', 'a medical transport', 'a colony tender', 'a bonded cargo hauler'],
  'Salvage Lead': ['a gutted freighter', 'a lost mining drone swarm', 'an abandoned relay station', 'a wrecked yacht'],
  'Emergency Delivery': ['antivenom', 'a replacement reactor core', 'transplant organs', 'a coolant pump', 'emergency rations'],
  'Bounty Hunt': ['a claim jumper with a price on her head', 'a deserter who stole a patrol cutter', 'a slaver crew', 'a fence who sold out his partners', 'a pirate captain called the Widow'],
  Scouting: ['a missing ore barge', 'a rumoured pirate den', 'a shorter lane through the debris', 'a beacon that started transmitting again', 'a rival survey team'],
  Prospecting: ['a nickel-iron cluster', 'an ice moonlet', 'a cobalt seam on a dead rock', 'rare-earth sands', 'a platinum-group anomaly'],
  Mining: ['an iron claim', 'a water-ice field', 'a copper vein', 'a cobalt claim', 'a titanium sands lease'],
  Scrapping: ['a decommissioned ore carrier', 'a burned-out freighter', 'a scrapped patrol cutter', 'an old station module', 'a hulk nobody claims'],
  Smuggling: ['untaxed medicine', 'unregistered weapons parts', 'stim cartridges', 'a passenger with no papers', 'bonded liquor'],
  Piracy: ['a lightly escorted ore barge', 'a Consortium payroll courier', 'a freighter running alone', 'a yacht with a careless owner']
};
// How often each kind of work turns up where it's offered.
const TYPE_WEIGHT = { Smuggling: 0.6, Piracy: 0.45, Mining: 0.9, Scrapping: 0.9, Prospecting: 0.8, 'Bounty Hunt': 0.8, Scouting: 0.8 };

export default class ContractBoard {
  constructor({ rng, systemsById }) {
    this.rng = rng;
    this.systemsById = systemsById;
    this.contracts = [];
    this.lastRefreshDay = 0;
    this.frontierCycles = {};
    this.frontierWork = newFrontierWork();
    this.nextId = 1;
  }

  // `world` (optional) is the living Reach: open lanes, current security,
  // booms, and pay changes from standing and conditions. See engine/Reach.js.
  refreshContracts(day, originSystemId, { reputation = 20, world = null } = {}) {
    this.contracts = this.contracts.filter((c) => c.expiryDay >= day && c.origin === originSystemId && world?.companyCanPost?.(c.companyId, c.type) !== false);
    if (day - this.lastRefreshDay < 5 && this.contracts.length >= 3) return;
    const origin = this.systemsById[originSystemId];
    if (!origin) return;
    if (world && !world.destinations(origin).length) return;
    this.lastRefreshDay = day;
    const listed = this.frontierWork.offers[origin.id];
    if (listed?.expiryDay >= day && !this.contracts.some(({ id }) => id === listed.id)) this.contracts.unshift(listed);
    // Better-known carriers get offered more work.
    const targetCount = this.rng.int(3, 5) + (reputation >= 40 ? 1 : 0) + (reputation >= 70 ? 1 : 0) + (world?.boardDelta(origin.id) ?? 0);
    const needed = Math.max(0, targetCount - this.contracts.length);
    const featured = needed && this.frontierBrief(day, origin, reputation, world);
    if (featured) this.contracts.unshift(featured);
    for (let i = Number(Boolean(featured)); i < needed; i += 1) {
      // Reserve one existing public slot for a rotating civilian specialty.
      // Keep regional briefs, local prices, sponsor checks and finite funds.
      const specialty=world?.regionalDispatch && i===needed-1 && !this.contracts.some(c=>c.civilianCall)
        ? civilianCall(day,origin) : null;
      const job=this.generateContract(day,origin,reputation,world,specialty ? {kind:specialty} : {});
      if (specialty) {
        job.civilianCall=true;
        job.notes=[...job.notes,'Civilian rotation · '+specialty];
      }
      this.contracts.push(job);
    }
    if (world?.regionalDispatch && needed) {
      // A short feeder sailing to a maintained neighbour. It competes for
      // the same port funds as other public postings, including the advance.
      const ports = world.destinations(origin).map(id => this.systemsById[id])
        .filter(p => p && !p.wild && p.region === origin.region)
        .sort((a,b) => laneDays(origin,a) - laneDays(origin,b));
      const inSeason = (Math.floor(day / 5) + origin.id.length) % 3 !== 0;
      if (ports.length && inSeason && !this.contracts.some(c => c.feeder)) {
        const to = ports[Math.floor(day / 5) % Math.min(2,ports.length)];
        const job = this.generateContract(day, origin, reputation, world, {to:to.id, kind:'Freight'});
        delete job.companyId;
        job.feeder = true;
        job.durationDays = laneDays(origin,to);
        const rate=world.freightRate?.(origin.id,to.id,job.cargo)??0;
        job.payout = Math.round((1+rate/100)*(1550 + job.durationDays * 1750 + job.risk * 22) * (0.9 + reputation / 400) * (1-(world?.freightCut??0)/100));
        job.notes = [...job.notes, 'Regional feeder · public port budget'];
        this.contracts.push(job);
      }
    }
  }

  frontierBrief(day, origin, reputation, world) {
    const briefs = OUTER_WORK[origin.id];
    if (!briefs) return null;
    const cycle = Math.floor((day - 1) / BRIEF_CYCLE_DAYS);
    if (this.frontierCycles[origin.id] === cycle || this.contracts.some((contract) => contract.briefId)) return null;
    const start = cycle % briefs.length;
    const brief = [...briefs.slice(start), ...briefs.slice(0, start)]
      .find(({ to }) => world?.laneOpen?.(origin.id, to) !== false);
    if (!brief) return null;
    const contract = this.generateContract(day, origin, reputation, world, brief);
    contract.briefId = brief.id;
    contract.expiryDay = Math.min(contract.expiryDay, (cycle + 1) * BRIEF_CYCLE_DAYS);
    this.frontierCycles[origin.id] = cycle;
    this.frontierWork.offers[origin.id] = contract;
    return contract;
  }

  loadFrontierCycles(raw, day) {
    const cycle = Math.floor((day - 1) / BRIEF_CYCLE_DAYS);
    this.frontierCycles = Object.fromEntries(Object.entries(raw ?? {}).filter(([key, value]) =>
      Object.hasOwn(OUTER_WORK, key) && Number.isSafeInteger(value) && value >= 0 && value <= cycle));
  }

  generateContract(day, origin, reputation = 20, world = null, { to, kind, cargo: requestedCargo } = {}) {
    const destination = this.systemsById[to ?? this.rng.pick(world ? world.destinations(origin) : origin.connectedSystems)];
    let type = kind ?? (this.rng.next() < 0.4 ? origin.contractBias : this.pickType(origin, world));
    const boom = world?.boomType(origin.id);
    if (!kind && boom && type !== boom && this.rng.next() < 0.35) type = boom;
    const rules = CONTRACT_TYPES[type];
    const security = world ? world.security(destination.id) : destination.security;
    const risk = Math.max(5, Math.min(95, Math.max(5, 100 - security) + this.rng.int(-8, 12) + (rules.riskShift ?? 0)));
    // A job can't be shorter than the lane it flies.
    const durationDays = Math.max(laneDays(origin, destination), this.rng.int(rules.days[0], rules.days[1]));
    const repMult = PAY.repBase + reputation * PAY.repSlope;
    const premium = reputation >= 50 && this.rng.next() < 0.2;
    const local = world ? world.pay(origin.id, destination.id, type) : { mult: 1, notes: [] };
    let payout = Math.round((PAY.base + durationDays * (PAY.perDay + risk * PAY.perDayRisk)) * rules.payMult * repMult * (premium ? 1.2 : 1) * local.mult * (1 + this.rng.int(-8, 10) / 100));
    const cargo = requestedCargo ?? this.rng.pick(TYPE_FLAVOR[type]);
    const rate=type==='Freight'?world?.freightRate?.(origin.id,destination.id,cargo)??0:0;
    if(rate){
      payout=Math.round(payout*(100+rate)/100);
      local.notes.push('Consolidated freight · standing and demand +'+rate+'%');
    }
    const serial = this.nextId++;
    const companyId = companyForJob(serial, origin.region, type, reputation, world?.companyCanPost);
    return {
      id: `CT-${serial}`,
      ...(companyId ? { companyId } : {}),
      type,
      origin: origin.id,
      destination: destination.id,
      payout,
      durationDays,
      risk,
      premium,
      requiredCrewMinimum: Math.max(2, Math.round(risk / 25)),
      requires: rules.requires ?? {},
      expiryDay: day + this.rng.int(4, 9),
      cargo,
      ...(type === 'Emergency Delivery' && cargo === 'transplant organs' ? { temperatureControlled: true } : {}),
      notes: local.notes,
      description: describe(type, cargo, origin, destination)
    };
  }

  // A weighted pick among the kinds of work posted at this station.
  pickType(origin, world) {
    const security = world ? world.security(origin.id) : origin.security;
    const types = CONTRACT_TYPE_NAMES.filter((t) => !CONTRACT_TYPES[t].offered || CONTRACT_TYPES[t].offered(origin, security));
    const total = types.reduce((a, t) => a + (TYPE_WEIGHT[t] ?? 1), 0);
    let roll = this.rng.next() * total;
    for (const t of types) { roll -= TYPE_WEIGHT[t] ?? 1; if (roll <= 0) return t; }
    return types[types.length - 1];
  }

  acceptContract(contractId) {
    const idx = this.contracts.findIndex((c) => c.id === contractId);
    if (idx < 0) return null;
    const contract = this.contracts.splice(idx, 1)[0];
    if (this.frontierWork.offers[contract.origin]?.id === contract.id) delete this.frontierWork.offers[contract.origin];
    return contract;
  }
}

function describe(type, cargo, origin, destination) {
  const to = destination.short ?? destination.name;
  switch (type) {
    case 'Passenger': return `Carry ${cargo} to ${to}.`;
    case 'Survey': return `Chart ${cargo} on the way to ${to}.`;
    case 'Escort': return `Escort ${cargo} to ${to}.`;
    case 'Salvage Lead': return `Recover ${cargo} near ${to}.`;
    case 'Emergency Delivery': return `Rush ${cargo} to ${to}.`;
    case 'Bounty Hunt': return `Bring in ${cargo}, last seen near ${to}.`;
    case 'Scouting': return `Find ${cargo} out past ${to} and report back.`;
    case 'Prospecting': return `Prospect ${cargo} on the way to ${to}.`;
    case 'Mining': return `Work ${cargo} and deliver the ore to ${to}.`;
    case 'Scrapping': return `Break up ${cargo} and sell the metal at ${to}.`;
    case 'Smuggling': return `Get ${cargo} to ${to} without customs noticing.`;
    case 'Piracy': return `Take ${cargo} on the lane to ${to}.`;
    default: return `Haul ${cargo} to ${to}.`;
  }
}
