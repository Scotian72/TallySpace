// Game rules as data. Every bonus in the game comes from one of these tables,
// so balance changes happen here rather than inside engine code.
//
// Modifier keys:  *Mult keys multiply (1 = no change); all other keys add.
//   speedMult, fuelUseMult, damageMult, wearMult, fatigueMult, payoutMult,
//   repairCostMult, incidentMult, healMult, xpMult, restMult, injuryMult,
//   success (all contracts), success_<Type> (one contract type),
//   eventCheck (choice-event skill checks), cargo, fuelCap, quitMult (self only)
import { FRONTIER_STATIONS } from './frontierChart.js';
import { OUTER_YARD_MODULES } from './outerShipyards.js';
import { RESTRICTED_FITTINGS } from './fittingMarket.js';

export const DIFFICULTIES = {
  easy: {
    id: 'easy', label: 'Easy', tagline: 'Friendly bank',
    description: 'Smaller ship loan at 5% interest, 32k GT starting cash, four missed payments allowed, gentler events.',
    startCash: 32000, loanFactor: 0.65, apr: 0.05, creditLimit: 12000, strikeLimit: 4, eventSeverity: 0.75, overdraftRate: 0.0004
  },
  normal: {
    id: 'normal', label: 'Normal', tagline: 'Standard terms',
    description: 'Full ship loan at 8% interest, 26k GT starting cash, three missed payments and the bank takes the ship.',
    startCash: 26000, loanFactor: 1, apr: 0.08, creditLimit: 8000, strikeLimit: 3, eventSeverity: 1, overdraftRate: 0.0006
  },
  hard: {
    id: 'hard', label: 'Hard', tagline: 'Loan shark',
    description: 'Oversized loan at 11% interest, 20k GT starting cash, a thin overdraft, and harsher events.',
    startCash: 20000, loanFactor: 1.25, apr: 0.11, creditLimit: 5000, strikeLimit: 3, eventSeverity: 1.25, overdraftRate: 0.0009
  }
};

export const LOAN_TERM_WEEKS = 104;
export const BANKRUPTCY_GRACE_DAYS = 7;

// Each contract type plays differently: which crew skill decides it, which
// ship system it needs, how long it runs, and what it pays.
export const CONTRACT_TYPES = {
  Freight: {
    skill: 'command', payMult: 1, days: [3, 7], usesCargo: true, xpMult: 1, damageMult: 1,
    blurb: 'Bulk cargo. Pay scales with your cargo hold.'
  },
  Passenger: {
    skill: 'command', payMult: 1.1, days: [2, 5], requires: { lifeSupport: 60 }, repBonus: 2, xpMult: 1, damageMult: 0.8,
    blurb: 'Paying passengers. Needs life support at 60+; builds reputation.'
  },
  Survey: {
    skill: 'navigation', payMult: 1.2, days: [3, 7], requires: { sensors: 55 }, xpMult: 1.4, damageMult: 1,
    blurb: 'Chart a region. Navigation decides it; sensors at 55+; extra crew XP.'
  },
  Escort: {
    skill: 'command', payMult: 1.18, days: [2, 5], riskShift: 10, requires: { weaponsBay: 50 }, xpMult: 1.2, damageMult: 1.35,
    blurb: 'Protect a convoy. Top pay, more damage; weapons bay at 50+.'
  },
  'Salvage Lead': {
    skill: 'engineering', payMult: 0.9, days: [3, 6], usesCargo: true, salvageBonus: 0.6, xpMult: 1.1, damageMult: 1.1,
    blurb: 'Recover a wreck. Engineering decides it; a good haul can pay up to 60% extra.'
  },
  'Emergency Delivery': {
    skill: 'navigation', payMult: 1.25, days: [1, 3], highModeBonus: 8, xpMult: 1, damageMult: 1,
    blurb: 'Rush job. Short and well paid; HIGH mode helps.'
  },
  // ---- v3.0: new kinds of work. `family` groups them on the board;
  // `offered(origin, security)` says where they're posted; `combat` jobs add
  // the ship's combat rating against the job's threat; `illegal` jobs bring
  // heat with the Patrol (see LAW below) and no reputation.
  'Bounty Hunt': {
    family: 'Security', skill: 'tactical', payMult: 1.32, days: [2, 6], riskShift: 15, requires: { weaponsBay: 55 }, combat: true, xpMult: 1.3, damageMult: 1.5, repBonus: 1,
    offered: (o, sec) => sec <= 75,
    blurb: 'Bring in a named target who would rather not come. Tactical decides it; weapons bay at 55+; your combat rating matters.'
  },
  Scouting: {
    family: 'Exploration', skill: 'navigation', payMult: 1.08, days: [2, 5], requires: { sensors: 50 }, highModeBonus: 5, xpMult: 1.2, damageMult: 0.8,
    offered: () => true,
    blurb: 'Find something and report back: a lost ship, a pirate den, a shorter lane. Navigation decides it; sensors at 50+.'
  },
  Prospecting: {
    family: 'Exploration', skill: 'engineering', payMult: 0.8, days: [3, 7], requires: { sensors: 60 }, strike: { chance: 0.25, bonus: 1.2 }, xpMult: 1.3, damageMult: 0.9,
    offered: (o, sec) => sec <= 55 || o.region === 'shoals',
    blurb: 'Look for ore bodies for a mining syndicate. A finder\'s fee, and one strike in four sells for more than double. Engineering reads the assays; sensors at 60+.'
  },
  Mining: {
    family: 'Extraction', skill: 'geology', payMult: 1.19, days: [4, 8], usesCargo: true, requiresModule: 'mining-rig', salvageBonus: 0.5, wear: { cargoBay: [1, 4], engineeringBay: [0, 3] }, xpMult: 1.1, damageMult: 0.9,
    offered: (o) => MINING_SITES.has(o.id),
    blurb: 'A geologist leads the cut. Bring a mining rig and room for the ore. Pay scales with the hold and the grade. Hard on the cargo bay.'
  },
  Scrapping: {
    family: 'Extraction', skill: 'engineering', payMult: 0.85, days: [3, 6], usesCargo: true, riskShift: -12, requires: { cargoBay: 50 }, wear: { cargoBay: [0, 3] }, xpMult: 1, damageMult: 0.7,
    offered: (o) => SCRAP_SITES.has(o.id),
    blurb: 'Break up a hulk for metal. Low risk, steady pay that scales with the hold.'
  },
  Smuggling: {
    family: 'Shadow', skill: 'navigation', payMult: 1.6, days: [2, 5], illegal: true, rep: 0, heat: { SUCCESS: 3, PARTIAL: 10, FAILURE: 25 }, caughtFine: 0.3, xpMult: 1.1, damageMult: 0.9,
    offered: (o, sec) => sec <= 40,
    blurb: 'Carry something past customs. Very well paid. If you\'re caught you\'re fined and the Patrol remembers you.'
  },
  Piracy: {
    family: 'Shadow', skill: 'tactical', payMult: 2.23, days: [2, 4], riskShift: 20, requires: { weaponsBay: 60 }, combat: true, illegal: true, rep: -3, heat: { SUCCESS: 22, PARTIAL: 15, FAILURE: 12 }, standingHit: -8, xpMult: 1.2, damageMult: 1.7,
    offered: (o, sec) => sec <= 25,
    blurb: 'Take a cargo ship\'s hold at gunpoint. The best money there is, and the fastest way to be wanted.'
  }
};

// Where ore and scrap work is posted.
export const MINING_SITES = new Set(['hollow-drift', 'blackline-expanse', 'arclight-yard', 'copperhead', 'pale-reef', 'wrens-edge', 'saltmarsh',
  ...FRONTIER_STATIONS.filter((station) => station.market.makes.includes('ore')).map((station) => station.id)]);
export const SCRAP_SITES = new Set(['arclight-yard', 'hollow-drift', 'new-canaan', 'pale-reef', 'halvorsen-deep', 'copperhead',
  ...FRONTIER_STATIONS.filter((station) => station.market.makes.includes('salvage') && (station.yard || station.security < 45)).map((station) => station.id)]);

// Families of work, for the board and the guide.
export const CONTRACT_FAMILIES = {
  Transport: ['Freight', 'Passenger', 'Emergency Delivery'],
  Security: ['Escort', 'Bounty Hunt'],
  Exploration: ['Survey', 'Scouting', 'Prospecting'],
  Extraction: ['Salvage Lead', 'Mining', 'Scrapping'],
  Shadow: ['Smuggling', 'Piracy']
};
export const familyOf = (type) => Object.keys(CONTRACT_FAMILIES).find((f) => CONTRACT_FAMILIES[f].includes(type)) ?? 'Transport';

// Combat: the ship's rating (weapons, armour and the best tactical hand)
// against the job's threat, which grows with its risk.
export const COMBAT = {
  weaponBase: { heavy: 60, light: 35, rail: 57, missiles: 61, needle: 44, rackBank: 66, screen: 31, pulse: 42, none: 0 },
  starterWeapons: { 'old-corvette': 45, 'old-freighter': 25, 'old-cutter': 18, skiff: 12, petrel: 52 },
  turretBonus: 15,
  threatBase: 20,
  threatPerRisk: 0.6,
  oddsPerPoint: 0.4,     // per point of rating above or below the threat
  escortWeight: 0.5      // escorts are mostly about deterrence
};

// The law. Heat is how much the Patrol wants a word with you, 0-100.
export const LAW = {
  decayPerDay: 0.35,
  suspect: 15,
  wanted: 40,
  notorious: 70,
  highSecurity: 70,          // stations where the Patrol boards wanted ships
  finePerHeat: 80,
  fineHeatDrop: 15,
  settlePerHeat: 150,        // clearing your name at a Patrol office
  settleAtSecurity: 80,
  respectableTypes: ['Passenger', 'Escort']   // won't hire a wanted ship
};
// Posted pay = (base + days × (perDay + risk × perDayRisk)) × type × reputation.
// Pay is mostly per day, so short rush jobs aren't a money printer. Bigger
// hulls are offered bigger jobs (each starter ship has a contractScale).
// Share of a contract's pay the client hands over as a deposit on acceptance.
export const CONTRACT_ADVANCE_SHARE = 0.2;

export const CONTRACT_PAY = { base: 300, perDay: 860, perDayRisk: 14, repBase: 0.9, repSlope: 1 / 400 };

export const CONTRACT_TYPE_NAMES = Object.keys(CONTRACT_TYPES);

export const REPUTATION_TIERS = [
  { min: 80, label: 'Renowned' },
  { min: 60, label: 'Respected' },
  { min: 40, label: 'Reliable' },
  { min: 20, label: 'Known' },
  { min: 0, label: 'Unknown' }
];
export const reputationTier = (rep) => REPUTATION_TIERS.find((t) => rep >= t.min).label;

// Ship modules, sold at yard stations. Each takes one utility slot.
export const MODULES = {
  'cargo-pods': { name: 'Cargo Pods', price: 16000, effects: { cargo: 90 }, blurb: '+90 cargo. Freight and salvage pay more.' },
  'extended-tanks': { name: 'Extended Tanks', price: 8000, effects: { fuelCap: 35 }, blurb: '+35 fuel capacity for longer routes.' },
  'engine-tune': { name: 'Engine Tune', price: 14000, effects: { speedMult: 1.15, fuelUseMult: 0.92 }, blurb: 'Voyages about 15% faster and 8% less fuel.' },
  'armor-plating': { name: 'Armor Plating', price: 15000, effects: { damageMult: 0.65 }, blurb: 'Hull damage cut by 35%.' },
  'med-bay': { name: 'Medical Bay Upgrade', price: 9000, effects: { healMult: 2, restMult: 1.3 }, blurb: 'Injuries heal twice as fast; rest works better.' },
  'sensor-suite': { name: 'Sensor Suite', price: 12000, effects: { success_Survey: 10, eventCheck: 5, incidentMult: 0.85, scan: 15 }, blurb: '+10% survey success, better event checks, fewer incidents, sharper forecasts.' },
  'crew-refit': { name: 'Crew Quarters Refit', price: 8000, effects: { fatigueMult: 0.85 }, blurb: 'Crew tire 15% slower.' },
  'turret-hardpoint': { name: 'Turret Hardpoint', price: 13000, effects: { success_Escort: 12, eventCheck: 2 }, blurb: '+12% escort success, a better answer to pirates, and +15 combat rating.' },
  'reed-trauma-kit': { name: 'Reed Trauma Kit', yard: 'tessara-ring', price: 14500, effects: { healMult: 1.65, 'success_Emergency Delivery': 5 }, blurb: 'Injuries heal 65% faster, with +5% emergency delivery success.' },
  'longward-baffles': { name: 'Longward Engine Baffles', yard: 'drift-anchor', price: 16500, effects: { fuelUseMult: 0.88, wearMult: 0.9, speedMult: 0.96 }, blurb: '12% less fuel and 10% less wear, at 4% lower speed.' },
  'mining-rig': { name: 'Mining Rig', price: 22000, effects: { 'success_Mining': 4 }, blurb: 'Cutting lasers and an ore hopper. Needed for mining contracts.' },
  'mixed-habitat': { name:'Mixed-species habitat', price:19600, effects:{cargo:-6}, blurb:'Humidity controls, brine tanks and frame chargers. Reduces Svryns, Tendu and Proti fatigue by 1 per duty day and doubles Mubb frame service life while powered. Uses six cargo units.' },
  ...OUTER_YARD_MODULES,
  ...RESTRICTED_FITTINGS
};

// Starter-ship quirks finally do something.
export const QUIRK_EFFECTS = {
  'Slow acceleration': { speedMult: 0.9 },
  'Weak combat posture': { success_Escort: -8 },
  'Maintenance hungry': { wearMult: 1.5 },
  'Reliable armor': { damageMult: 0.85 },
  'Tight berthing': { fatigueMult: 1.1 },
  'Legacy targeting bus': { success_Escort: -4 },
  'High sprint speed': { speedMult: 1.15 },
  'Fragile frame': { damageMult: 1.25 },
  'Excellent navigation suite': { success_Survey: 6, fuelUseMult: 0.9 },
  // The derelict start (v3.1): the skiff, and the Petrel-class ship you rescue.
  'Barely holding together': { wearMult: 1.25 },
  'Nimble': { speedMult: 1.05 },
  'Heavy armour': { damageMult: 0.7 },
  'Modular bays': { repairCostMult: 0.9 },
  'Two-century-old systems': { wearMult: 1.35, repairCostMult: 1.15 },
  'Hangar bay': { success_Scouting: 4, success_Survey: 3, scan: 6 },
  'Free Fleet survey suite': { success_Survey: 8, success_Scouting: 5, success_Prospecting: 5, scan: 18 },
  'Main computer down': { speedMult: 0.95, success: -2, scan: -8 }
};

// Captain archetype perks (the founder's background).
export const ARCHETYPE_PERKS = {
  'salvage-specialist': { effects: { 'success_Salvage Lead': 10, repairCostMult: 0.95 }, summary: '+10% salvage success, 5% cheaper repairs' },
  'ex-navy-officer': { effects: { success_Escort: 8, success: 2 }, summary: '+8% escort success, +2% on every contract' },
  'freight-runner': { effects: { success_Freight: 6, fuelUseMult: 0.88 }, summary: '+6% freight success, 12% less fuel' },
  'dockside-engineer': { effects: { repairCostMult: 0.8, wearMult: 0.8 }, summary: '20% cheaper repairs, 20% less wear' },
  'patrol-survivor': { effects: { damageMult: 0.85, eventCheck: 6 }, summary: '15% less hull damage, +6% on event checks' },
  'corporate-defector': { effects: { payoutMult: 1.08 }, startRep: -5, summary: '+8% contract pay, but you start with a worse reputation' }
};

export const COMMAND_STYLES = {
  Measured: { effects: { fatigueMult: 0.95 }, summary: 'Steady watch rotations: crew tire 5% slower.' },
  Aggressive: { effects: { payoutMult: 1.05, incidentMult: 1.15 }, summary: 'Push hard: +5% pay, 15% more travel incidents.' },
  Defensive: { effects: { damageMult: 0.85, speedMult: 0.95 }, summary: 'Play it safe: 15% less damage, 5% slower voyages.' },
  Pragmatic: { effects: { repairCostMult: 0.93, fuelUseMult: 0.95 }, summary: 'Watch every Galactic Tally: cheaper repairs and fuel.' }
};

// Traits. `ship` effects apply to the whole ship while that crew member is
// aboard and fit for duty; `captain` effects only when they command;
// `self` effects only change that person.
export const TRAIT_EFFECTS = {
  Reckless: { ship: { payoutMult: 1.04, incidentMult: 1.08 } },
  'Risk-Tolerant': { ship: { payoutMult: 1.03, incidentMult: 1.05 } },
  Risky: { ship: { payoutMult: 1.03, incidentMult: 1.05 } },
  Cautious: { ship: { incidentMult: 0.92, payoutMult: 0.98 } },
  Fixer: { ship: { repairCostMult: 0.92 } },
  Mentor: { ship: { xpMult: 1.1 } },
  Steadfast: { ship: { damageMult: 0.95 } },
  'Systems Thinker': { ship: { wearMult: 0.9 } },
  Resourceful: { ship: { repairCostMult: 0.95 } },
  Routewise: { ship: { fuelUseMult: 0.95 } },
  Connected: { ship: { payoutMult: 1.03 } },
  Lucky: { ship: { eventCheck: 4, success: 1 } },
  Precise: { ship: { success: 1 } },
  'Natural Leader': { captain: { success: 5 } },
  'Command Presence': { captain: { success: 4 } },
  Disciplined: { self: { fatigueMoraleMult: 0.6 } },
  Calm: { self: { fatigueMult: 0.9 } },
  'Spacer Born': { self: { fatigueMult: 0.85 } },
  Claustrophobic: { self: { fatigueMult: 1.15 } },
  'Hard to Kill': { self: { injuryMult: 0.5 } },
  Fragile: { self: { injuryMult: 2 } },
  'Fast Learner': { self: { xpMult: 1.5 } },
  Steady: { self: { fatigueMoraleMult: 0.8 } },
  // Traits that used to be flavour only now do something small.
  Loyal: { self: { quitMult: 0.6 } },
  Greedy: { self: { quitMult: 1.4 }, ship: { payoutMult: 1.01 } },
  Cynical: { ship: { incidentMult: 0.97 }, self: { fatigueMoraleMult: 1.15 } },
  Idealist: { ship: { success_Passenger: 3 }, self: { fatigueMoraleMult: 0.9 } },
  'Hard Drinker': { self: { fatigueMult: 1.1, injuryMult: 1.25 } },
  Patient: { ship: { success_Survey: 2 } },
  Stubborn: { self: { fatigueMoraleMult: 0.85 } },
  Alert: { ship: { incidentMult: 0.95 } },
  Empathetic: { ship: { restMult: 1.1 } },
  Practical: { ship: { repairCostMult: 0.97 } },
  Demanding: { captain: { success: 2 }, ship: { fatigueMult: 1.04 } },
  Eager: { self: { xpMult: 1.25 } },
  Methodical: { ship: { wearMult: 0.93 } },
  Quiet: { self: { fatigueMoraleMult: 0.9 } },
  Sharp: { ship: { eventCheck: 2 } },
  Distrusted: { ship: { success_Passenger: -3 } }
};

export const STARTING_REPUTATION = 20;
