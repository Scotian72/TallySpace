const localPart = (name, yard, price, effects, blurb, stats = undefined) =>
  ({ name, yard, price, effects, blurb, ...(stats ? { stats } : {}) });

export const OUTER_SHIP_PARTS = {
  drive: {
    bridgeCruise: localPart('Far Bridge reserve drive', 'blue-terminus-bridge', 42000,
      { fuelUseMult: 0.95, speedMult: 0.89 }, '38 extra fuel capacity and 5% lower burn. Runs 11% slower.', { fuelCapacity: 38 })
  },
  hold: {
    oreCradles: localPart('Anvil ore cradles', 'basalt-reaches-anvil', 28000,
      { cargo: 45, speedMult: 0.94, success_Mining: 7, success_Prospecting: 4 },
      '+45 cargo, +7% mining and +4% prospecting odds. The extra bracing runs 6% slower.'),
    breakerRacks: localPart('Bent Keel breaker racks', 'iron-choir-keel', 34000,
      { cargo: 25, speedMult: 0.96, 'success_Salvage Lead': 9, success_Scrapping: 10 },
      '+25 cargo, +9% salvage and +10% scrapping odds. The cutting racks run 4% slower.')
  },
  sensors: {
    convoyTrack: localPart('Fender convoy tracers', 'anchor-fens-fender', 39000,
      { success_Escort: 7, scan: 12, fuelUseMult: 1.05, incidentMult: 0.96 },
      '+7% escort odds and sharper forecasts. The powered array adds 5% fuel use.'),
    relayReceiver: localPart('Breadboard wideband receivers', 'signal-reach-breadboard', 36000,
      { success_Scouting: 8, 'success_Emergency Delivery': 5, scan: 20, fuelUseMult: 1.04 },
      '+8% scouting and +5% emergency delivery odds. Earlier contacts, 4% higher fuel use.')
  },
  quarters: {
    quietCabins: localPart('Sawmill quiet cabins', 'juniper-sound-saw', 28000,
      { fatigueMult: 0.93, healMult: 1.18, success_Passenger: 5 },
      'Crew tire 7% more slowly and heal 18% faster. +5% passenger odds, one fewer bunk.', { maxCrew: -1 })
  }
};

const classAt = (name, maker, yard, design, blurb) => ({ name, maker, yard, design, blurb });

export const OUTER_SHIP_CLASSES = {
  anvilLift: classAt('Anvil ore lighter', 'Anvil Field Workshop', 'basalt-reaches-anvil',
    { frame: 'heavy', drive: 'economy', hold: 'oreCradles', armor: 'standard', sensors: 'nav', hardpoints: 'light', quarters: 'bunks' },
    'Reinforced cradles let a small crew run ore without hauling an entire refinery around.'),
  fenderScreen: classAt('Fender screen frigate', 'Fender Escort Yard', 'anchor-fens-fender',
    { frame: 'medium', drive: 'standard', hold: 'standard', armor: 'spaced', sensors: 'convoyTrack', hardpoints: 'missiles', mission: 'jammer', quarters: 'standard' },
    'Tracks a crowded convoy, screens incoming missiles and keeps room for replacement crew.'),
  circuitReader: classAt('Circuit signal cutter', 'Breadboard Radio Works', 'signal-reach-breadboard',
    { frame: 'light', drive: 'economy', hold: 'standard', armor: 'light', sensors: 'relayReceiver', hardpoints: 'none', mission: 'lab', quarters: 'standard' },
    'A small signals lab that can hear a faint distress relay but has no gun turret.'),
  juniperPacket: classAt('Juniper mail packet', 'Sawmill Slipways', 'juniper-sound-saw',
    { frame: 'medium', drive: 'economy', hold: 'cabins', armor: 'standard', sensors: 'nav', hardpoints: 'light', quarters: 'quietCabins' },
    'Regular passenger and post runs pay for the quiet cabins. The reduced hold keeps freight work small.'),
  keelBreaker: classAt('Keel salvage breaker', 'Bent Keel Refit', 'iron-choir-keel',
    { frame: 'heavy', drive: 'standard', hold: 'breakerRacks', armor: 'heavy', sensors: 'nav', hardpoints: 'light', mission: 'drones', quarters: 'bunks' },
    'Armoured against worksite debris, with powered cutting racks and shared mining and repair drones.'),
  farBridgeAuxiliary: classAt('Far Bridge flight auxiliary', 'Far Bridge Frame Works', 'blue-terminus-bridge',
    { frame: 'flight', drive: 'bridgeCruise', hold: 'standard', armor: 'spaced', sensors: 'nav', hardpoints: 'rail', mission: 'drones', quarters: 'standard' },
    'A long-watch flight deck with extra fuel and a railgun. Its steady cruise gives the formation longer legs.')
};

const fittedAt = (name, port, price, effects, blurb, fieldInstall = false) =>
  ({ name, yard: port, price, effects, blurb, fieldInstall });

export const OUTER_YARD_MODULES = {
  'graft-cold-lock': fittedAt('Graft cold-lock cabinet', 'loam-crown-graft', 13000,
    { cargo: -6, 'success_Emergency Delivery': 5 }, 'Keeps emergency supplies stable. +5% emergency delivery odds, six units less cargo.', true),
  'anvil-debris-baffles': fittedAt('Anvil debris baffles', 'basalt-reaches-anvil', 15500,
    { success_Mining: 4, wearMult: 0.91 }, '+4% mining odds and 9% less routine wear. The baffles use a utility slot.'),
  'facet-ice-calibrator': fittedAt('Facet ice calibrator', 'mirror-basin-facet', 14800,
    { scan: 10, success_Survey: 4 }, 'Earlier forecasts and +4% survey odds from a colder sensor reference.', true),
  'fender-sightline': fittedAt('Fender sightline computer', 'anchor-fens-fender', 17500,
    { success_Escort: 6, eventCheck: 2 }, 'Correlates the escorts’ radar returns. +6% escort odds and better encounter checks.'),
  'breadboard-emergency-relay': fittedAt('Breadboard emergency relay', 'signal-reach-breadboard', 14000,
    { scan: 8, 'success_Emergency Delivery': 4, success_Scouting: 3 }, 'Earlier contacts, +4% emergency delivery and +3% scouting odds.'),
  'blanket-rescue-restraints': fittedAt('Blanket rescue restraints', 'winter-span-blanket', 11900,
    { healMult: 1.18, success_Passenger: 4 }, 'Patient restraint frames keep injured crew steadier. 18% faster recovery and +4% passenger odds.', true),
  'sawmill-quiet-scrubber': fittedAt('Sawmill quiet scrubber', 'juniper-sound-saw', 12200,
    { fatigueMult: 0.93, success_Passenger: 3, fuelUseMult: 1.02 }, 'Crew tire 7% more slowly and passengers travel better. The quieter fans draw 2% more fuel.'),
  'keel-salvage-clamps': fittedAt('Bent Keel salvage clamps', 'iron-choir-keel', 15800,
    { cargo: 16, 'success_Salvage Lead': 4, success_Scrapping: 3 }, '+16 cargo, +4% salvage and +3% scrapping odds. External clamps leave the cutting bay clear.'),
  'black-eye-assay-tray': fittedAt('Black Eye assay tray', 'gloam-tract-eye', 13600,
    { success_Prospecting: 5, success_Survey: 3 }, 'Catalogues remote samples in flight. +5% prospecting and +3% survey odds.', true),
  'far-bridge-service-spares': fittedAt('Far Bridge service spares', 'blue-terminus-bridge', 16900,
    { fuelUseMult: 0.96, repairCostMult: 0.9 }, 'Spare pumps and seals reduce fuel use by 4% and repair cost by 10%.')
};
