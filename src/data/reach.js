// The living Reach: station security that drifts, conditions that come and go
// on stations and lanes, your standing at each station, and a rival company.
// Balance numbers live here; the engine is src/engine/Reach.js.

export const REACH_RULES = {
  // Security drift. Stations below `pirateLine` slowly lose security to pirate
  // pressure; safe stations recover. Escort jobs flown there push it back up.
  pirateLine: 50,
  pressureFloor: -15,      // the most security a station can lose to drift
  pressureCeiling: 10,     // the most it can gain from your escorts
  driftPerDay: 0.08,       // how fast pressure moves toward its resting point
  escortLift: 3,           // security regained per Escort delivered to or from a station
  surveyLift: 1,

  // Conditions
  conditionChance: 0.06,   // daily chance a new condition starts
  maxConditions: 3,

  // Standing: how a station's brokers and dockmasters see you (0–100).
  standingStart: 40,
  homeStanding: 50,        // New Canaan, where your bank is
  rivalHomeStanding: 30,   // the rival's home yard
  preferredAt: 70,         // preferred carrier: an extra job posted, and the best job is held for you
  distrustedBelow: 20,     // one fewer job posted
  payPerPoint: 0.001,      // pay +/-0.1% per point of standing away from 50 (so -5%..+5%)
  standingFade: 0.05,      // standing above 55 fades this much a day without work
  // Gains shrink as standing climbs: full below 40, half at 70, little near 100.
  standingOnSuccess: 3,    // at the destination (+1 at the origin)
  standingOnPartial: 1,
  standingOnFailure: -4,

  // The rival
  rivalStart: 55,          // strength, 0–100
  rivalGrowth: 0.02,       // a day, as long as they're in business
  rivalLossPerJob: 0.45,   // per job you deliver where they compete, times their share there
  rivalGainPerSnipe: 0.4,
  rivalGainPerFailure: 0.5,
  snipeChance: 0.2,        // daily chance, times their share, that they take a job off your board
  arrivalSnipe: 1.5,       // the same check, stronger, as you dock: their ship got there first
  grudgeFade: 0.04,        // relations drift back toward zero this much a day
  shareCap: 0.75,
  buyShipAt: 72,           // checked every 30 days
  sellShipBelow: 30,
  strugglingBelow: 15,
  maxRivalShips: 5,
  buyoutPrice: 40000,
  newsKept: 24
};

export const RIVAL = {
  name: 'Marrow Line',
  full: 'Marrow Line Haulage',
  owner: 'Dessa Marrow',
  home: 'arclight-yard',
  founded: 'Founded at Arclight Yard by Dessa Marrow with a salvaged hauler and a reputation for never turning down a job.',
  shipNames: ['Marrow Gull', 'Marrow Tern', 'Marrow Kite', 'Marrow Heron', 'Marrow Petrel', 'Marrow Shrike']
};

// How strongly the rival competes at each station: home, next door, further out.
export const RIVAL_REACH = { home: 1.4, near: 1, far: 0.7, otherRegion: 0.12 };

// Conditions. `kind` is 'station' or 'lane'. Station conditions can move
// security, fuel price, voyage time and pay for some job types (when the
// station is either end of the job). Lane conditions close a lane or slow it.
export const CONDITIONS = {
  'pirate-surge': {
    kind: 'station', label: 'Pirate surge', tone: 'bad', weight: 5, days: [8, 16],
    canHit: (sys, sec) => sec < 65,
    securityShift: -20, pay: { Escort: 1.2 },
    start: (n) => `Pirates are working the approaches to ${n}. Security is down and escort rates are up.`,
    end: (n) => `The pirate surge around ${n} has died down.`
  },
  'patrol-sweep': {
    kind: 'station', label: 'Patrol sweep', tone: 'good', weight: 4, days: [8, 14],
    canHit: (sys, sec) => sec >= 25 && sec < 85,
    securityShift: 15,
    start: (n) => `A Reach patrol squadron is sweeping the lanes around ${n}. Safer approaches for a while.`,
    end: (n) => `The patrol squadron has moved on from ${n}.`
  },
  'fuel-shortage': {
    kind: 'station', label: 'Fuel shortage', tone: 'bad', weight: 4, days: [6, 12],
    canHit: () => true,
    fuelMult: 1.6,
    start: (n) => `A tanker is late at ${n}. Fuel prices there are up 60%.`,
    end: (n) => `Fuel at ${n} is back to normal prices.`
  },
  boom: {
    kind: 'station', label: 'Boom', tone: 'good', weight: 4, days: [8, 15],
    canHit: () => true,
    boom: true, boomPay: 1.2,
    start: (n, d) => `${d.type} work is booming at ${n}: more of it, and 20% better pay.`,
    end: (n, d) => `The ${d.type.toLowerCase()} boom at ${n} is over.`
  },
  'customs-crackdown': {
    kind: 'station', label: 'Customs crackdown', tone: 'bad', weight: 3, days: [6, 12],
    canHit: (sys) => ['kejik-gate', 'new-canaan', 'vesta-ring', 'lantern-gate', 'halvorsen-deep'].includes(sys.id)
      || (sys.owner === 'union' && sys.security >= 70),
    extraDays: 1, pay: { Passenger: 1.1, Freight: 1.05 },
    start: (n) => `Customs at ${n} are inspecting every arrival. Expect a day's delay; clean carriers are paid a little more.`,
    end: (n) => `The customs crackdown at ${n} is over.`
  },
  'ore-strike': {
    kind: 'station', label: 'Ore strike', tone: 'good', weight: 3, days: [10, 18],
    canHit: (sys) => (sys.region === 'shoals' && sys.id !== 'lantern-gate') || sys.market?.makes.includes('ore'),
    pay: { Freight: 1.25, 'Salvage Lead': 1.15 },
    start: (n) => `Prospectors have hit a rich seam near ${n}. Ore haulers are paid 25% more there, salvage crews 15%.`,
    end: (n) => `The ore rush at ${n} has settled down.`
  },
  blockade: {
    kind: 'lane', label: 'Blockade', tone: 'bad', weight: 2, days: [4, 8],
    closed: true,
    start: (a, b) => `The lane between ${a} and ${b} is blockaded. Nobody is getting through.`,
    end: (a, b) => `The ${a}–${b} lane is open again.`
  },
  'lane-storm': {
    kind: 'lane', label: 'Ion storm', tone: 'bad', weight: 3, days: [3, 7],
    extraDays: 1,
    start: (a, b) => `An ion storm is crossing the ${a}–${b} lane. Voyages there take a day longer.`,
    end: (a, b) => `The storm on the ${a}–${b} lane has passed.`
  }
};

export function standingLabel(v) {
  if (v >= 70) return 'Preferred carrier';
  if (v >= 50) return 'Well regarded';
  if (v >= 35) return 'Known';
  if (v >= 20) return 'Barely known';
  return 'Distrusted';
}

export function relationLabel(v) {
  if (v >= 40) return 'Friendly';
  if (v >= 10) return 'Cordial';
  if (v > -10) return 'Wary';
  if (v > -40) return 'Hostile';
  return 'Bitter enemies';
}

export function rivalMood(strength) {
  if (strength >= 70) return 'Expanding';
  if (strength >= 40) return 'Holding steady';
  if (strength >= 15) return 'Feeling the squeeze';
  return 'Going under';
}
