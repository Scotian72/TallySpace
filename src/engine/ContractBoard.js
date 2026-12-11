// The local contract board. Jobs are posted at a station and only appear
// while you're docked there. Posted pay depends on risk, length, type and
// your reputation; ship-specific bonuses (cargo, modules) apply on top.
import { CONTRACT_TYPES, CONTRACT_TYPE_NAMES, CONTRACT_PAY as PAY } from '../data/rules.js';
import { laneDays } from '../data/systems.js';

const TYPE_FLAVOR = {
  Freight: ['machine parts', 'hydroponic stock', 'reactor shielding', 'medical supplies', 'water ice', 'prefab habitat panels'],
  Passenger: ['contract workers', 'a family relocating', 'a survey team', 'pilgrims', 'a touring band', 'station inspectors'],
  Survey: ['a gravity anomaly', 'an uncharted debris field', 'a dead beacon', 'a new jump corridor', 'a comet trail'],
  Escort: ['an ore convoy', 'a medical transport', 'a colony tender', 'a bonded cargo hauler'],
  'Salvage Lead': ['a gutted freighter', 'a lost mining drone swarm', 'an abandoned relay station', 'a wrecked yacht'],
  'Emergency Delivery': ['antivenom', 'a replacement reactor core', 'transplant organs', 'a coolant pump', 'emergency rations']
};

export default class ContractBoard {
  constructor({ rng, systemsById }) {
    this.rng = rng;
    this.systemsById = systemsById;
    this.contracts = [];
    this.lastRefreshDay = 0;
    this.nextId = 1;
  }

  // `world` (optional) is the living Reach: open lanes, current security,
  // booms, and pay changes from standing and conditions. See engine/Reach.js.
  refreshContracts(day, originSystemId, { reputation = 20, world = null } = {}) {
    this.contracts = this.contracts.filter((c) => c.expiryDay >= day && c.origin === originSystemId);
    if (day - this.lastRefreshDay < 5 && this.contracts.length >= 3) return;
    const origin = this.systemsById[originSystemId];
    if (!origin) return;
    this.lastRefreshDay = day;
    // Better-known carriers get offered more work.
    const targetCount = this.rng.int(3, 5) + (reputation >= 40 ? 1 : 0) + (reputation >= 70 ? 1 : 0) + (world?.boardDelta(origin.id) ?? 0);
    const needed = Math.max(0, targetCount - this.contracts.length);
    for (let i = 0; i < needed; i += 1) this.contracts.push(this.generateContract(day, origin, reputation, world));
  }

  generateContract(day, origin, reputation = 20, world = null) {
    const destination = this.systemsById[this.rng.pick(world ? world.destinations(origin) : origin.connectedSystems)];
    let type = this.rng.next() < 0.4 ? origin.contractBias : this.rng.pick(CONTRACT_TYPE_NAMES);
    const boom = world?.boomType(origin.id);
    if (boom && type !== boom && this.rng.next() < 0.35) type = boom;
    const rules = CONTRACT_TYPES[type];
    const security = world ? world.security(destination.id) : destination.security;
    const risk = Math.max(5, Math.min(95, Math.max(5, 100 - security) + this.rng.int(-8, 12) + (rules.riskShift ?? 0)));
    // A job can't be shorter than the lane it flies.
    const durationDays = Math.max(laneDays(origin, destination), this.rng.int(rules.days[0], rules.days[1]));
    const repMult = PAY.repBase + reputation * PAY.repSlope;
    const premium = reputation >= 50 && this.rng.next() < 0.2;
    const local = world ? world.pay(origin.id, destination.id, type) : { mult: 1, notes: [] };
    const payout = Math.round((PAY.base + durationDays * (PAY.perDay + risk * PAY.perDayRisk)) * rules.payMult * repMult * (premium ? 1.2 : 1) * local.mult * (1 + this.rng.int(-8, 10) / 100));
    const cargo = this.rng.pick(TYPE_FLAVOR[type]);
    return {
      id: `CT-${this.nextId++}`,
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
      notes: local.notes,
      description: describe(type, cargo, origin, destination)
    };
  }

  acceptContract(contractId) {
    const idx = this.contracts.findIndex((c) => c.id === contractId);
    if (idx < 0) return null;
    return this.contracts.splice(idx, 1)[0];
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
    default: return `Haul ${cargo} to ${to}.`;
  }
}
