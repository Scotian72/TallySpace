import { ASHFALL } from './ashfall.js';

export const SURVEY_RULES = { fixesRequired: 2, sensorFloor: 50, scanFuel: 2, filingFee: 650 };

export const SURVEY_CORRIDORS = [
  {
    id: ASHFALL.crossing, name: 'Ashfall Bearing', from: ASHFALL.staging, to: ASHFALL.entry, days: 3, wild: true,
    exits: [[38, 290, 'Ashfall'], [64, 183, 'Far Berth']],
    sites: ['pressure-keel', 'cold-shoal', 'ashfall-dust'],
    lead: 'Two Longward watches heard an echo from beyond the maintained network. Survey it before committing to a jump.'
  },
  {
    id: 'bellows-spur', name: 'Bellows Spur', from: 'bellows-station', to: 'penny-ferry', days: 2,
    exits: [[559, 233, 'Penny Ferry'], [434, 199, 'Bellows']],
    sites: ['slag-rain', 'tern-formation', 'ferry-crossing'],
    lead: 'The Bellows yard and a ferry pilot heard the same departure ping a watch apart.'
  },
  {
    id: 'cold-thread', name: 'Cold Thread', from: 'mirror-basin-umbra', to: 'winter-span-shelf', days: 2,
    exits: [[570, 318, 'Winter Span'], [526, 202, 'Mirror Basin']],
    sites: ['mirror-basin-cold-return', 'mirror-basin-shadow-register', 'winter-span-sheared-shelf'],
    lead: 'Two ice observations share the same sudden drop in background returns.'
  },
  {
    id: 'fallow-arc', name: 'Fallow Arc', from: 'loam-crown-rack', to: 'iron-choir-choir', days: 2,
    exits: [[553, 346, 'Iron Choir'], [537, 87, 'Loam Crown']],
    sites: ['loam-crown-orchard-lantern', 'loam-crown-counting-buoy', 'iron-choir-bent-rib'],
    lead: 'A crop survey repeated an old coast guard bearing without recognizing the return signal.'
  },
  {
    id: 'terminus-cut', name: 'Terminus Cut', from: 'gloam-tract-key', to: 'blue-terminus-here', days: 3,
    exits: [[214, 348, 'Terminus'], [231, 356, 'Gloam']],
    sites: ['gloam-tract-starless-talus', 'gloam-tract-cooled-shale', 'blue-terminus-long-ice'],
    lead: 'Unclaimed telemetry puts two distant ice fields at the same elapsed distance.'
  },
  {
    id: 'keepers-loop', name: 'Keepers’ Loop', from: 'signal-reach-cable', to: 'anchor-fens-sink', days: 2,
    exits: [[548, 300, 'Anchor Fens'], [572, 309, 'Signal Reach']],
    sites: ['signal-reach-dead-receiver', 'signal-reach-scrap-cable', 'anchor-fens-sunken-yard'],
    lead: 'An orphaned receiver hears a tug watch from a sector outside its rated range.'
  },
  {
    id: 'relief-line', name: 'Relief Line', from: 'juniper-sound-wind', to: 'winter-span-wax', days: 2,
    exits: [[558, 273, 'Winter Span'], [352, 315, 'Juniper']],
    sites: ['juniper-sound-home-signal', 'juniper-sound-blue-crossing', 'winter-span-blue-drift'],
    lead: 'Two notice boards disagree on how long a relief shuttle was actually missing.'
  },
  {
    id: 'breaker-turn', name: 'Breaker’s Turn', from: 'basalt-reaches-sump', to: 'gloam-tract-lee', days: 3,
    exits: [[560, 303, 'Gloam'], [386, 303, 'Basalt']],
    sites: ['basalt-reaches-discard-road', 'basalt-reaches-magnetite-teeth', 'gloam-tract-lost-finder'],
    lead: 'The same scrapped transponder was filed by two breakers years apart.'
  }
];

export const SURVEY_BY_ID = Object.fromEntries(SURVEY_CORRIDORS.map((entry) => [entry.id, entry]));
export const SURVEY_BY_SITE = Object.fromEntries(SURVEY_CORRIDORS.flatMap((entry) => entry.sites.map((site) => [site, entry])));
export const isSurveyCharted = (s, id) => Boolean(s.surveyCharts?.records?.[id]?.filed);
