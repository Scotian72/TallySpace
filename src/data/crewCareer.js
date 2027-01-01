export const CAREER_RULES = {
  xpByResult: { SUCCESS: 22, PARTIAL: 12, FAILURE: 6 },
  postByResult: { SUCCESS: 3, PARTIAL: 2, FAILURE: 1 },
  dutyPerFlightDay: 0.25,
  recessDays: 30,
  xpLogSize: 6,
  serviceLogSize: 12,
  commander: { skill: 55, watches: 12, jobs: 5, reliability: 58 }
};

export const newCareer = () => ({ watches: 0, duties: {}, captains: [], commandJobs: 0, reliability: 50, xp: [], service: [], qualifiedOn: null, credentials: {}, courses: 0, trainedOn: null, course: null, lastCommand: null });

import {districts} from './cluster.js';
export const TRAINING_PORTS = {
  ...Object.fromEntries(districts.map(d=>[d.id+'-a',{name:d.name+' Technical College',skill:d.key==='tendu'?'navigation':'engineering',days:4,fee:1280}])),
  'new-canaan': { name: 'Canaan Dispatch School', skill: 'command', days: 3, fee: 900 },
  'arclight-yard': { name: 'Arclight Public Workshops', skill: 'engineering', days: 3, fee: 850 },
  'kejik-gate': { name: 'Kejik Approach School', skill: 'navigation', days: 3, fee: 950 },
  'halvorsen-deep': { name: 'Deep Furnace Institute', skill: 'engineering', days: 4, fee: 1420 },
  'penny-ferry': { name: 'Ferry Ward Training Pier', skill: 'command', days: 4, fee: 1250 },
  'bellows-station': { name: 'Bellows Fabrication Guild', skill: 'engineering', days: 4, fee: 1325 },
  'prism-anchorage': { name: 'Prism Flight and Debris School', skill: 'navigation', days: 4, fee: 1480 },
  'anchor-commons': { name: 'Commons Dispatch College', skill: 'command', days: 3, fee: 1150 },
  'quorum-radio': { name: 'Quorum Receiver School', skill: 'navigation', days: 5, fee: 1500 },
  'ninefold-signal': { name: 'Ninefold Range School', skill: 'navigation', days: 4, fee: 1425 },
  'cairn-shield': { name: 'Cairn Transit Watch School', skill: 'tactical', days: 4, fee: 1550 },
  'mooring-nine': { name: 'Mooring Nine Registry School', skill: 'command', days: 3, fee: 1350 },
  'loam-crown-graft': { name: 'Graft House Service College', skill: 'command', days: 3, fee: 950 },
  'basalt-reaches-anvil': { name: 'Anvil Field Workshop', skill: 'engineering', days: 3, fee: 1100 },
  'mirror-basin-facet': { name: 'Facet Instruments Lab', skill: 'navigation', days: 4, fee: 1300 },
  'anchor-fens-fender': { name: 'Fender Escort School', skill: 'tactical', days: 4, fee: 1350 },
  'signal-reach-breadboard': { name: 'Breadboard Radio Workshop', skill: 'engineering', days: 3, fee: 1150 },
  'winter-span-blanket': { name: 'Blanket Ward Rescue Service', skill: 'command', days: 3, fee: 1000 },
  'juniper-sound-school': { name: 'Hartsail Navigation School', skill: 'navigation', days: 3, fee: 880 },
  'iron-choir-keel': { name: 'Bent Keel Salvage School', skill: 'engineering', days: 4, fee: 1200 },
  'gloam-tract-eye': { name: 'Black Eye Survey Lab', skill: 'navigation', days: 4, fee: 1420 },
  'blue-terminus-bridge': { name: 'Far Bridge Damage Control', skill: 'tactical', days: 4, fee: 1450 },
  'cinder-anchorage': { name: 'Kiln Anchorage Dispatch School', skill: 'command', days: 3, fee: 1175 },
  'brine-march-tide': { name: 'Tidewatch Relief School', skill: 'command', days: 3, fee: 1075 },
  'vane-chain-keel': { name: 'Lantern Flight and Yard School', skill: 'engineering', days: 4, fee: 1440 },
  'breakwater-bond': { name: 'Bond Gate Dispatch School', skill: 'command', days: 4, fee: 1280 }
};

// Contract analogue, record label, proportion of a full contract, optional skill.
export const SERVICE_DUTIES = {
  cut: ['Mining', 'Extraction shift', 0.48],
  ore: ['Freight', 'Ore delivered', 0.65],
  screen: ['Escort', 'Ore interception', 0.70, 'tactical'],
  sweep: ['Survey', 'Wreck search', 0.65],
  tug: ['Salvage Lead', 'Recovery tow', 0.94],
  cover: ['Escort', 'Recovery escort', 0.85, 'tactical'],
  construction: ['Freight', 'Construction cargo', 0.75],
  supplies: ['Freight', 'Frontier supply', 0.85],
  returns: ['Freight', 'Return cargo', 0.65],
  guard: ['Escort', 'Station defence', 0.85, 'tactical'],
  toll: ['Piracy', 'Protection demand', 0.25, 'tactical']
};
