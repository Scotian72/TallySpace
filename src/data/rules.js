// Game rules as data. Every bonus in the game comes from one of these tables,
// so balance changes happen here rather than inside engine code.
//
// Modifier keys:  *Mult keys multiply (1 = no change); all other keys add.
//   speedMult, fuelUseMult, damageMult, wearMult, fatigueMult, payoutMult,
//   repairCostMult, incidentMult, healMult, xpMult, restMult, injuryMult,
//   success (all contracts), success_<Type> (one contract type),
//   eventCheck (choice-event skill checks), cargo, fuelCap, quitMult (self only)

export const DIFFICULTIES = {
  easy: {
    id: 'easy', label: 'Easy', tagline: 'Friendly bank',
    description: 'Smaller ship loan at 5% interest, $32k starting cash, four missed payments allowed, gentler events.',
    startCash: 32000, loanFactor: 0.65, apr: 0.05, creditLimit: 12000, strikeLimit: 4, eventSeverity: 0.75, overdraftRate: 0.0004
  },
  normal: {
    id: 'normal', label: 'Normal', tagline: 'Standard terms',
    description: 'Full ship loan at 8% interest, $26k starting cash, three missed payments and the bank takes the ship.',
    startCash: 26000, loanFactor: 1, apr: 0.08, creditLimit: 8000, strikeLimit: 3, eventSeverity: 1, overdraftRate: 0.0006
  },
  hard: {
    id: 'hard', label: 'Hard', tagline: 'Loan shark',
    description: 'Oversized loan at 11% interest, $20k starting cash, a thin overdraft, and harsher events.',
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
  }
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
  'sensor-suite': { name: 'Sensor Suite', price: 12000, effects: { success_Survey: 10, eventCheck: 5, incidentMult: 0.85 }, blurb: '+10% survey success, better event checks, fewer incidents.' },
  'crew-refit': { name: 'Crew Quarters Refit', price: 8000, effects: { fatigueMult: 0.85 }, blurb: 'Crew tire 15% slower.' },
  'turret-hardpoint': { name: 'Turret Hardpoint', price: 13000, effects: { success_Escort: 12, eventCheck: 2 }, blurb: '+12% escort success and a better answer to pirates.' }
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
  'Excellent navigation suite': { success_Survey: 6, fuelUseMult: 0.9 }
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
  Pragmatic: { effects: { repairCostMult: 0.93, fuelUseMult: 0.95 }, summary: 'Watch every credit: cheaper repairs and fuel.' }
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
