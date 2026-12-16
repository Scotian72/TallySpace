export const CAREER_RULES = {
  xpByResult: { SUCCESS: 22, PARTIAL: 12, FAILURE: 6 },
  postByResult: { SUCCESS: 3, PARTIAL: 2, FAILURE: 1 },
  dutyPerFlightDay: 0.25,
  recessDays: 30,
  xpLogSize: 6,
  serviceLogSize: 12,
  commander: { skill: 55, watches: 12, jobs: 5, reliability: 58 }
};

export const newCareer = () => ({ watches: 0, commandJobs: 0, reliability: 50, xp: [], service: [], qualifiedOn: null, credentials: {}, courses: 0, trainedOn: null, course: null, lastCommand: null });

export const TRAINING_PORTS = {
  'new-canaan': { name: 'Canaan Dispatch School', skill: 'command', days: 3, fee: 900 },
  'arclight-yard': { name: 'Arclight Public Workshops', skill: 'engineering', days: 3, fee: 850 },
  'kejik-gate': { name: 'Kejik Approach School', skill: 'navigation', days: 3, fee: 950 },
  'loam-crown-graft': { name: 'Graft House Service College', skill: 'command', days: 3, fee: 950 },
  'basalt-reaches-anvil': { name: 'Anvil Field Workshop', skill: 'engineering', days: 3, fee: 1100 },
  'mirror-basin-facet': { name: 'Facet Instruments Lab', skill: 'navigation', days: 4, fee: 1300 },
  'anchor-fens-fender': { name: 'Fender Escort School', skill: 'tactical', days: 4, fee: 1350 },
  'signal-reach-breadboard': { name: 'Breadboard Radio Workshop', skill: 'engineering', days: 3, fee: 1150 },
  'winter-span-blanket': { name: 'Blanket Ward Rescue Service', skill: 'command', days: 3, fee: 1000 },
  'juniper-sound-school': { name: 'Hartsail Navigation School', skill: 'navigation', days: 3, fee: 880 },
  'iron-choir-keel': { name: 'Bent Keel Salvage School', skill: 'engineering', days: 4, fee: 1200 },
  'gloam-tract-eye': { name: 'Black Eye Survey Lab', skill: 'navigation', days: 4, fee: 1420 },
  'blue-terminus-bridge': { name: 'Far Bridge Damage Control', skill: 'tactical', days: 4, fee: 1450 }
};
