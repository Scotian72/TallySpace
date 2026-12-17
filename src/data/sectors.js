// The space between stations. Every lane passes named places, and each place
// has a kind that decides what tends to turn up there. A voyage stops at
// action points along the way; sensors forecast what waits at each one.
import { FRONTIER_PLACES, FRONTIER_LANES } from './frontierChart.js';

// Kinds of place, and the odds of each encounter there (weights; 'quiet'
// means nothing happens). Security, conditions and heat shift them in play.
export const PLACE_KINDS = {
  wild: { label: 'Unmaintained space', icon: '·', blurb: 'Raider pickets and wreck traffic far beyond the Patrol.',
    weights: { quiet: 38, pirates: 28, debris: 12, ion: 7, salvage: 8 } },
  traffic: { label: 'Traffic lane', icon: '⇄', blurb: 'Busy and watched. Patrols, convoys, and little else.',
    weights: { quiet: 52, patrol: 22, merchant: 20, pirates: 3, debris: 4, distress: 3 } },
  belt: { label: 'Rock belt', icon: '◌', blurb: 'Loose rock and slow ice. Good cover for anyone who wants it.',
    weights: { quiet: 40, debris: 24, pirates: 12, merchant: 7, salvage: 10, distress: 5 } },
  ion: { label: 'Ion field', icon: 'ϟ', blurb: 'Charged gas that blinds sensors and cooks electronics.',
    weights: { quiet: 42, ion: 34, distress: 7, pirates: 6, salvage: 9 } },
  wrecks: { label: 'Wreck field', icon: '⌁', blurb: 'Old hulls and older debris. Salvage, scavengers and the odd mine.',
    weights: { quiet: 36, salvage: 25, debris: 15, pirates: 11, distress: 8, patrol: 5 } },
  deep: { label: 'Open dark', icon: '·', blurb: 'Nothing for days. Help is a long way off.',
    weights: { quiet: 58, distress: 12, pirates: 8, salvage: 10, merchant: 10, echo: 2 } },
  ice: { label: 'Ice field', icon: '❄', blurb: 'Poor visibility around loose ice and tanker crews.',
    weights: { quiet: 38, debris: 28, merchant: 15, distress: 11, salvage: 8 } },
  signal: { label: 'Relay range', icon: '⌁', blurb: 'Old receivers pick up distress calls, salvage sweeps, and stray transmissions.',
    weights: { quiet: 42, distress: 20, salvage: 15, merchant: 10, ion: 4, echo: 9 } },
  gate: { label: 'Gate transit', icon: '◎', blurb: 'The gate throat: customs on both sides and a queue in between.',
    weights: { quiet: 56, patrol: 34, merchant: 10 } }
};

// What can wait at an action point. `ship` encounters can be slipped by
// running dark; hazards can't. `event` is the scripted event that plays out.
export const ENCOUNTERS = {
  quiet: { label: 'Nothing', short: 'Quiet', tone: 'good', ship: false, event: null },
  'raid-wreck': { label: 'Stricken freighter', short: 'Wreck beacon', tone: 'warn', ship: false, event: 'wp-raid-wreck' },
  pirates: { label: 'Raiders', short: 'Raiders', tone: 'bad', ship: true, event: 'wp-pirates' },
  debris: { label: 'Debris', short: 'Debris', tone: 'bad', ship: false, event: 'wp-debris' },
  ion: { label: 'Ion storm', short: 'Ion storm', tone: 'bad', ship: false, event: 'wp-ion' },
  patrol: { label: 'Patrol checkpoint', short: 'Patrol', tone: 'neutral', ship: true, event: 'wp-patrol' },
  merchant: { label: 'Trader convoy', short: 'Traders', tone: 'good', ship: true, event: 'wp-merchant' },
  distress: { label: 'Distress beacon', short: 'Distress', tone: 'neutral', ship: true, event: 'wp-distress' },
  salvage: { label: 'Drifting salvage', short: 'Salvage', tone: 'good', ship: false, event: 'wp-salvage' },
  echo: { label: 'Unknown signal', short: 'Signal', tone: 'neutral', ship: false, event: 'wp-echo' }
};

// Named places. Some lie on more than one lane, so the same place turns up
// wherever you cross it.
export const PLACES = {
  'canaan-approach': { name: 'Canaan Approach', kind: 'traffic' },
  'tollmarker': { name: 'the Tollmarker Buoys', kind: 'traffic' },
  'slipway': { name: 'the Slipway Lanes', kind: 'traffic' },
  'breakers-shelf': { name: "Breaker's Shelf", kind: 'wrecks' },
  'grain-road': { name: 'the Grain Road', kind: 'deep' },
  'kejik-outbound': { name: 'Kejik Outbound', kind: 'traffic' },
  'long-dark': { name: 'the Long Dark', kind: 'deep' },
  'carrows-shadow': { name: "Carrow's Shadow", kind: 'belt' },
  'tessel-reach': { name: 'Tessel Reach', kind: 'belt' },
  'the-static': { name: 'the Static', kind: 'ion' },
  'blackline-verge': { name: 'Blackline Verge', kind: 'deep' },
  'gate-throat': { name: 'the Gate Throat', kind: 'gate' },
  'beacon-run': { name: 'the Beacon Run', kind: 'traffic' },
  'consortium-picket': { name: 'the Consortium Picket', kind: 'traffic' },
  'cold-mile': { name: 'the Cold Mile', kind: 'deep' },
  'ore-barge-lane': { name: 'the Ore Barge Lane', kind: 'traffic' },
  'rubble-sea': { name: 'the Rubble Sea', kind: 'belt' },
  'bone-shoals': { name: 'the Bone Shoals', kind: 'wrecks' },
  'slag-drift': { name: 'Slag Drift', kind: 'belt' },
  'the-hum': { name: 'the Hum', kind: 'ion' },
  'edge-dark': { name: 'Edge Dark', kind: 'deep' },
  'open-lane': { name: 'open space', kind: 'deep' },
  ...FRONTIER_PLACES
};

// Places along each lane, listed from the first station to the second.
export const LANE_PLACES = [
  ['new-canaan', 'kejik-gate', ['canaan-approach', 'tollmarker']],
  ['new-canaan', 'arclight-yard', ['slipway', 'breakers-shelf']],
  ['new-canaan', 'vesta-ring', ['canaan-approach', 'grain-road']],
  ['kejik-gate', 'hollow-drift', ['kejik-outbound', 'long-dark', 'carrows-shadow']],
  ['kejik-gate', 'blackline-expanse', ['kejik-outbound', 'the-static', 'blackline-verge']],
  ['kejik-gate', 'lantern-gate', ['gate-throat']],
  ['arclight-yard', 'hollow-drift', ['breakers-shelf', 'carrows-shadow']],
  ['vesta-ring', 'hollow-drift', ['grain-road', 'tessel-reach']],
  ['hollow-drift', 'blackline-expanse', ['carrows-shadow', 'the-static', 'blackline-verge']],
  ['lantern-gate', 'halvorsen-deep', ['beacon-run', 'consortium-picket']],
  ['lantern-gate', 'saltmarsh', ['beacon-run', 'cold-mile']],
  ['halvorsen-deep', 'copperhead', ['ore-barge-lane', 'rubble-sea']],
  ['halvorsen-deep', 'pale-reef', ['consortium-picket', 'bone-shoals']],
  ['saltmarsh', 'copperhead', ['cold-mile', 'slag-drift']],
  ['copperhead', 'pale-reef', ['rubble-sea', 'bone-shoals']],
  ['copperhead', 'wrens-edge', ['slag-drift', 'the-hum', 'edge-dark']],
  ['pale-reef', 'wrens-edge', ['bone-shoals', 'edge-dark']],
  ...FRONTIER_LANES
];

// How you take an action point. Set ahead of time; it can change until you're there.
export const APPROACHES = {
  steady: { label: 'Steady', blurb: 'Fly straight through and deal with whatever is there.' },
  around: { label: 'Go around', blurb: 'Swing wide. Costs a day and fuel; usually misses whatever is there.' },
  dark: { label: 'Run dark', blurb: 'Cold and quiet. Ships often miss you; rocks and storms don\'t. A patrol that spots you will wonder why.' }
};

export const COURSE_RULES = {
  maxPoints: 3,
  maxReadings: 4,
  // Sensor score (0-100) from the sensor array's condition, the best
  // navigator, and gear: range in days ahead, and how often a contact is right.
  sensorCondWeight: 0.45,
  sensorNavWeight: 0.35,
  rangeSteps: [45, 75],
  accuracyBase: 0.45,
  accuracyPerPoint: 0.004,
  accuracyClose: 0.05,
  accuracyMax: 0.93,
  aroundAvoidBase: 0.6,
  darkAvoidBase: 0.45,
  darkFatigue: 3,
  darkSpottedHeat: 4
};
