const localPart = (name, yard, price, effects, blurb, stats = undefined) =>
  ({ name, yard, price, effects, blurb, ...(stats ? { stats } : {}) });

export const OUTER_SHIP_PARTS = {
  drive: {
    shuntCruise: localPart('Hooklight shunt drive', 'breakwater-hook', 31800,
      { fuelUseMult: 0.88, jumpFuelUseMult: 0.82, speedMult: 0.95 },
      'Lower cruise and jump fuel use for frequent stops, with a slower cruise.'),
    bridgeCruise: localPart('Far Bridge reserve drive', 'blue-terminus-bridge', 42000,
      { fuelUseMult: 0.95, speedMult: 0.89 }, '38 extra fuel capacity and 5% lower burn. Runs 11% slower.', { fuelCapacity: 38 }),
    tideCruise: localPart('Listening relief drive', 'brine-march-listen', 33500,
      { fuelUseMult: 0.88, speedMult: 0.98 }, 'Uses 12% less fuel and adds 18 fuel capacity. Runs 2% slower.', { fuelCapacity: 18 })
  },
  hold: {
    dewBaskets:localPart('Proti dew baskets','rainvault-d',23500,{cargo:35,'success_Emergency Delivery':5},'35 cargo and +5 emergency delivery odds.'),
    hermetic:localPart('Tendu sample wells','tidelens-d',16700,{cargo:-10,success_Prospecting:8},'Isolated sample wells. +8 prospecting odds for ten spaces.'),
    pinRack:localPart('Mubb grip rails','pinion-d',22700,{cargo:28,success_Scrapping:6},'Adds 28 hold spaces and +6 scrapping odds.'),
    recoveryBraces: localPart('Hooklight recovery braces', 'breakwater-hook', 25800,
      { cargo: 32, 'success_Salvage Lead': 9, success_Scrapping: 8, speedMult: 0.96 },
      '32 more cargo spaces and better salvage and scrapping odds. The braces slow the ship by 4%.'),
    oreCradles: localPart('Anvil ore cradles', 'basalt-reaches-anvil', 28000,
      { cargo: 45, speedMult: 0.94, success_Mining: 7, success_Prospecting: 4 },
      '+45 cargo, +7% mining and +4% prospecting odds. The extra bracing runs 6% slower.'),
    breakerRacks: localPart('Bent Keel breaker racks', 'iron-choir-keel', 34000,
      { cargo: 25, speedMult: 0.96, 'success_Salvage Lead': 9, success_Scrapping: 10 },
      '+25 cargo, +9% salvage and +10% scrapping odds. The cutting racks run 4% slower.'),
    reliefCages: localPart('Listening cold freight cages', 'brine-march-listen', 25200,
      { cargo: -8, 'success_Emergency Delivery': 12, healMult: 1.1 }, '+12% emergency delivery odds and 10% faster crew recovery. Takes eight cargo spaces.'),
    packetFrames: localPart('Keel Lantern pallet frames', 'vane-chain-keel', 30200,
      { cargo: 55, success_Freight: 5 }, '+55 cargo and +5% freight odds. The frames leave room for fast turnarounds.')
  },
  sensors: {
    convoyTrack: localPart('Fender convoy tracers', 'anchor-fens-fender', 39000,
      { success_Escort: 7, scan: 12, fuelUseMult: 1.05, incidentMult: 0.96 },
      '+7% escort odds and sharper forecasts. The powered array adds 5% fuel use.'),
    relayReceiver: localPart('Breadboard wideband receivers', 'signal-reach-breadboard', 36000,
      { success_Scouting: 8, 'success_Emergency Delivery': 5, scan: 20, fuelUseMult: 1.04 },
      '+8% scouting and +5% emergency delivery odds. Earlier contacts, 4% higher fuel use.'),
    brineArray: localPart('Brine rescue array', 'brine-march-listen', 47000,
      { success_Scouting: 7, success_Survey: 8, 'success_Emergency Delivery': 5, scan: 17, fuelUseMult: 1.05 },
      '+7% scouting, +8% survey and +5% emergency delivery odds. Earlier signals, 5% higher fuel burn.')
  },
  quarters: {
    quietCabins: localPart('Sawmill quiet cabins', 'juniper-sound-saw', 28000,
      { fatigueMult: 0.93, healMult: 1.18, success_Passenger: 5 },
      'Crew tire 7% more slowly and heal 18% faster. +5% passenger odds, one fewer bunk.', { maxCrew: -1 })
  },
  hardpoints: {
    hooklightScreen: { ...localPart('Hooklight twin autocannons', 'breakwater-hook', 34300,
      { cargo: -6, success_Escort: 4 }, 'Close-range screening for slow tows. Reduces incoming missile damage and costs six hold units.'), pointDefense: 0.82 }
  }
};

const classAt = (name, maker, yard, design, blurb) => ({ name, maker, yard, design, blurb });

export const OUTER_SHIP_CLASSES = {
  dewHauler:classAt('Dew tender','Canopy Cooperative','rainvault-d',
    {frame:'medium',drive:'economy',hold:'dewBaskets',armor:'light',sensors:'nav',hardpoints:'none',quarters:'standard'},'Proti crop tender. Low fuel bills, little protection.'),
  reefReader:classAt('Reef reader','Carapace Works','tidelens-d',
    {frame:'light',drive:'economy',hold:'hermetic',armor:'light',sensors:'nav',hardpoints:'none',mission:'lab',quarters:'standard'},'Tendu laboratory cutter built for long survey watches.'),
  pinVise:classAt('Pin vise','Visor Mechanical','pinion-d',
    {frame:'medium',drive:'economy',hold:'pinRack',armor:'standard',sensors:'nav',hardpoints:'none',mission:'towWinch',quarters:'bunks'},'Mubb recovery ship. Independent latches let a single operator adjust the tow.'),
  shoalTractor: classAt('Shoal tractor', 'Hooklight Refit', 'breakwater-hook',
    { frame: 'tractor', drive: 'shuntCruise', hold: 'recoveryBraces', armor: 'standard', sensors: 'nav', hardpoints: 'none', mission: 'towWinch', quarters: 'bunks' },
    'A lean freighter that suits repeated pickup runs or an inexpensive breaker expedition.'),
  leeGuard: classAt('Lee guard cutter', 'Hooklight Refit', 'breakwater-hook',
    { frame: 'leeguard', drive: 'shuntCruise', hold: 'standard', armor: 'spaced', sensors: 'nav', hardpoints: 'hooklightScreen', mission: 'jammer', quarters: 'bunks' },
    'Built to cover a slower hull on an exposed lane. Its weapons and jamming draw power away from freight service.'),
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
    'A long-watch flight deck with extra fuel and a railgun. Its steady cruise gives the formation longer legs.'),
  lanternPacket: classAt('Lantern frontier packet', 'Keel Lantern Yard', 'vane-chain-keel',
    { frame: 'packet', drive: 'economy', hold: 'packetFrames', armor: 'standard', sensors: 'nav', hardpoints: 'none', quarters: 'bunks' },
    'A two-person packet with a long return leg and room for mixed pallets.'),
  brineMercy: classAt('Brine Mercy relief tender', 'Listening House Works', 'brine-march-listen',
    { frame: 'relief', drive: 'tideCruise', hold: 'reliefCages', armor: 'light', sensors: 'brineArray', hardpoints: 'screen', mission: 'probes', quarters: 'standard' },
    'A rescue ship that can chart the approach, carry medical cargo and defend against a guided salvo.'),
  flagPicket: classAt('Drowned Flag picket', 'Drowned Flag Yard', 'brine-march-flag',
    { frame: 'picket', drive: 'standard', hold: 'standard', armor: 'ablative', sensors: 'nav', hardpoints: 'rackBank', mission: 'jammer', quarters: 'bunks' },
    'A high-payroll convoy defender with a seven-volley magazine and very little freight space.'),
  vaneCutter: classAt('Vane line cutter', 'Keel Lantern Yard', 'vane-chain-keel',
    { frame: 'light', drive: 'economy', hold: 'standard', armor: 'laminate', sensors: 'nav', hardpoints: 'needle', quarters: 'bunks' },
    'An economical two-crew cutter for a captain who wants stand-off reach on a short route.')
};

const fittedAt = (name, port, price, effects, blurb, fieldInstall = false) =>
  ({ name, yard: port, price, effects, blurb, fieldInstall });

export const OUTER_YARD_MODULES = {
  dewTrap:fittedAt('Proti dew condenser','rainvault-d',14800,{success_Freight:3,cargo:-3},'Damp storage for farm cargo. +3 freight odds, −3 hold.'),
  silkSeal:fittedAt('Silkfen clean cabinet','silkfen-d',17600,{'success_Emergency Delivery':6,cargo:-6},'Isolated clinic transport. +6 emergency odds, −6 hold.'),
  tideScope:fittedAt('Tendu rangefinder','tidelens-d',22100,{success_Survey:6,cargo:-5},'Calibrated in deep water. +6 survey odds, −5 hold.'),
  microJaw:fittedAt('Mubb precision claw','pinion-d',17800,{'success_Salvage Lead':5,cargo:-3},'Extra fine control for wrecks. +5 salvage lead odds, −3 hold.'),
  latchFrame:fittedAt('Mubb repair cradle','latchkey-d',24600,{wearMult:0.86,cargo:-7},'Mobile frame service. 14% less wear, −7 hold.'),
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
    { fuelUseMult: 0.96, repairCostMult: 0.9 }, 'Spare pumps and seals reduce fuel use by 4% and repair cost by 10%.'),
  'tidewatch-aid-locker': fittedAt('Tidewatch aid locker', 'brine-march-tide', 16200,
    { 'success_Emergency Delivery': 6, healMult: 1.12, cargo: -4 }, 'Better emergency delivery odds and crew recovery. Takes four cargo spaces.', true),
  'listening-bearing-recorder': fittedAt('Listening bearing recorder', 'brine-march-listen', 19100,
    { success_Survey: 5, success_Scouting: 4, scan: 12 }, 'Logs weak sightings for survey and scouting work.'),
  'vane-pressure-spares': fittedAt('Vane pressure spares', 'vane-chain-keel', 20800,
    { wearMult: 0.87, repairCostMult: 0.94, cargo: -6 }, 'Less routine wear and lower repair costs. Spares occupy six cargo spaces.'),
  'flag-gun-director': fittedAt('Flag gunnery director', 'brine-march-flag', 24000,
    { success_Escort: 6, 'success_Bounty Hunt': 3, fuelUseMult: 1.03 }, 'Aids convoy interception and draws 3% more fuel.'),
  'crown-assay-locker': fittedAt('Crown assay locker', 'vane-chain-press', 14900,
    { success_Mining: 4, success_Prospecting: 5 }, 'Separates concentrate and records sample mass for mining and prospecting.', true),
  'truce-medical-rack': fittedAt('Truce medical rack', 'breakwater-truce', 12300,
    { 'success_Emergency Delivery': 4, healMult: 1.15, cargo: -5 }, 'Keeps emergency packs cold and helps crew recover. Takes five hold units.', true)
};
