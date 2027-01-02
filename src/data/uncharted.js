import { ASHFALL, ASHFALL_RIVALS, ASHFALL_SITES } from './ashfall.js';

export const EXPEDITION_RULES = {
  returnBuffer: 2, reserveFuel: 16, fuelPerBerth: 4, repairParts: 2, repairPoints: 10
};

const approach = (id, name, short, x, y, security, text) => ({ id, name, short, x, y, security, text });
const site = (name, water, material, approachNotes, needs, report) => ({ name, water, material, approach: approachNotes, needs, report });

export const UNCHARTED = [
  {
    ...ASHFALL, id: ASHFALL.region, name: 'Ashfall Verge', short: 'Ashfall', atlas: [65, 4], nebula: ['#632b28', '#272d4d'],
    blurb: 'Unmaintained crossings, abandoned hulls and worlds with no berths.',
    description: 'Far Berth is the only way back into the maintained network. The loudest signals draw salvage crews and raiders.',
    cacheFuel: 12, threat: 60, rivalDays: [10, 17], rivals: ASHFALL_RIVALS,
    bearing: { name: 'Ashfall Bearing', days: 3, exits: [[38, 290, 'Ashfall'], [64, 183, 'Far Berth']],
      sites: ['pressure-keel', 'cold-shoal', 'ashfall-dust'],
      lead: 'Two Longward watches heard an echo from beyond the maintained network. Survey it before committing to a jump.' },
    approaches: [
      approach(ASHFALL.entry, 'Dead Repeater', 'Repeater', 105, 181, 22, 'A silent transponder marks the jump back to Far Berth. A sealed reserve tank hangs beneath its aerial.'),
      approach(ASHFALL.wreck, 'Pale Vault', 'Pale Vault', 287, 68, 9, 'A broken convoy is shedding cargo in slow rotation. Other recovery crews are on their way.'),
      approach(ASHFALL.spring, 'Stillwater Moon', 'Stillwater', 313, 277, 18, 'A cold moon with dark terraces below the dust line.'),
      approach(ASHFALL.shelf, 'Rook Shelf', 'Rook Shelf', 491, 171, 13, 'A spread of metallic rock in a steep orbit. No beacon has been erected.')
    ],
    sites: {
      [ASHFALL.spring]: { ...ASHFALL_SITES[ASHFALL.spring], water: 'Buried ice', material: 'Basalt and aggregate', approach: 'Short landing windows', needs: ['parts', 'food'] },
      [ASHFALL.shelf]: { ...ASHFALL_SITES[ASHFALL.shelf], water: 'None detected', material: 'Nickel', approach: 'Easy approach to a stable shelf', needs: ['water', 'parts', 'food'] }
    },
    areas: [
      ['ashfall-dust', 'Repeater Dust', 'wild'], ['ashfall-tugs', 'Broken Tugs', 'wild'],
      ['ashfall-shadow', 'Stillwater Shadow', 'wild'], ['ashfall-rim', 'Rook Rim', 'wild']
    ],
    lanes: [
      [ASHFALL.entry, ASHFALL.wreck, 'ashfall-dust', 'ashfall-tugs'], [ASHFALL.entry, ASHFALL.spring, 'ashfall-dust', 'ashfall-shadow'],
      [ASHFALL.wreck, ASHFALL.shelf, 'ashfall-tugs', 'ashfall-rim'], [ASHFALL.spring, ASHFALL.shelf, 'ashfall-shadow', 'ashfall-rim']
    ]
  },
  {
    id: 'cinder-veil', name: 'Cinder Veil', short: 'Cinder Veil', atlas: [46, 45], nebula: ['#944322', '#34304d'],
    crossing: 'veil-drift', staging: 'slag-hook', entry: 'veil-pivot', wreck: 'veil-wreck',
    packedDays: 15, cacheFuel: 8, threat: 66, rivalDays: [8, 13], rivals: ['Red Winch Recovery', 'Bent Rail Salvage'],
    salvageUnits: 22, towFee: 12000,
    blurb: 'Metal-rich rocks, close raider patrols and a short way back to Slag Hook.',
    description: 'Raiders watch the warm exhaust of ships coming through the Veil. Here, a claim can be close to the Cinder market and still be hard to supply.',
    bearing: { name: 'Veil Drift', days: 2, exits: [[558, 317, 'Veil'], [63, 177, 'Slag Hook']],
      sites: ['hook-dark', 'stood-chain', 'veil-dust'],
      lead: 'The Hook tugs keep hearing an engine echo behind the Standing Chain. A second bearing would put it on the chart.' },
    approaches: [
      approach('veil-pivot', 'Pivot Beacon', 'Pivot', 106, 176, 24, 'A tumbling beacon marks the return bearing. Its fuel bladder is nearly empty.'),
      approach('veil-wreck', 'Cutlass Grave', 'Cutlass', 283, 71, 8, 'An ore hauler was cut in two along the hold. The cut edges still glow in infrared.'),
      approach('veil-basin', 'Silt Basin', 'Silt', 291, 280, 19, 'Dust pools in the basin, but the high ridges hold frozen brine.'),
      approach('veil-ridge', 'Hammer Ridge', 'Hammer', 482, 188, 12, 'Iron and cobalt are visible in the exposed ridge. The return approach is in plain view.'),
      approach('veil-sluice', 'Lark Sluice', 'Lark', 152, 333, 28, 'Three ice-rich moons orbit a quiet brown dwarf. The innermost has a broad, sheltered approach.'),
      approach('veil-bench', 'Hearth Bench', 'Hearth', 524, 333, 16, 'A chain of rocky bodies skirts a narrow debris corridor. The smallest moon has intact caverns.')
    ],
    sites: {
      'veil-basin': site('Silt Basin', 'Salty ice', 'Clay and aggregate', 'Low visibility on final approach', ['parts', 'medicine'],
        'The brine will keep a small camp supplied after filtration. Dust eats bearings and blocks sight of traffic on approach.'),
      'veil-ridge': site('Hammer Ridge', 'None detected', 'Iron and cobalt', 'Straight approach exposed to raiders', ['water', 'food', 'parts'],
        'An ore loader could work here with little excavation. Every tank of water would have to come through the Veil.'),
      'veil-sluice': site('Lark Sluice', 'Accessible clean ice', 'Loose stone and very little metal', 'Sheltered, with a clear return bearing', ['metals', 'food', 'parts'],
        'The ice is close to the surface and easy to cut. Bring finished steel for the pads and enough food to keep the cutters working.'),
      'veil-bench': site('Hearth Bench', 'No usable ice', 'Iron rubble and sheltered caverns', 'A long approach through loose debris', ['water', 'food', 'medicine'],
        'The caverns cut down on pressure hull work, but every shift will need imported water. Bulk freight must take the marked corridor.')
    },
    areas: [['veil-dust', 'Veil Dust', 'wild'], ['veil-coal', 'Coal Wake', 'wild'], ['veil-cut', 'The Cut', 'wrecks'], ['veil-blind', 'Blind Ridge', 'wild'],
      ['veil-lark-ice', 'Lark Ice', 'ice'], ['veil-hearth-pass', 'Hearth Passage', 'wild']],
    lanes: [['veil-pivot', 'veil-wreck', 'veil-dust', 'veil-cut'], ['veil-pivot', 'veil-basin', 'veil-coal'],
      ['veil-wreck', 'veil-ridge', 'veil-cut', 'veil-blind'], ['veil-basin', 'veil-ridge', 'veil-blind'],
      ['veil-basin', 'veil-sluice', 'veil-lark-ice'], ['veil-ridge', 'veil-bench', 'veil-hearth-pass']]
  },
  {
    id: 'vesper-static', name: 'Vesper Static', short: 'Vesper', atlas: [47, 88], nebula: ['#4b4390', '#0d6871'],
    crossing: 'vesper-thread', staging: 'refraction', entry: 'vesper-chime', wreck: 'vesper-archive',
    packedDays: 18, cacheFuel: 0, threat: 53, rivalDays: [11, 17], rivals: ['Prism Recovery', 'Two Lamps Survey'],
    salvageUnits: 34, towFee: 18000,
    blurb: 'Charged dust swallows radio bearings. Caves promise refuge from the storms.',
    description: 'The region has no emergency fuel cache. Ion damage can cost a scout its readings, and scavengers use the quiet gaps to cross between wrecks.',
    bearing: { name: 'Vesper Thread', days: 3, exits: [[548, 97, 'Vesper'], [67, 193, 'Refraction']],
      sites: ['blind-meridian', 'prism-lines', 'vesper-rattle'],
      lead: 'Refraction recorded a dead interval that repeats on the Prism weather feed. Find out which side of the storm it comes from.' },
    approaches: [
      approach('vesper-chime', 'Dead Chime', 'Chime', 95, 189, 20, 'A row of cracked ceramic masts catches the return signal. No fuel was left behind.'),
      approach('vesper-archive', 'Broken Archive', 'Archive', 290, 68, 14, 'Data canisters drift among hulls that were burned from the inside.'),
      approach('vesper-vault', 'Shelter Vault', 'Shelter', 303, 270, 26, 'The basalt is cut with caves wide enough to land a tug. Low light masks inbound ships.'),
      approach('vesper-spine', 'Coil Spine', 'Spine', 500, 183, 18, 'The exposed ridge holds a belt of conductive minerals.')
    ],
    sites: {
      'vesper-vault': site('Shelter Vault', 'Ice inside the caves', 'Basalt and ceramics', 'Sheltered landing with a blind final turn', ['food', 'parts'],
        'A small crew could shelter in the basalt. A beacon and redundant sensors would be the first major delivery.'),
      'vesper-spine': site('Coil Spine', 'Trace ice', 'Conductive copper salts', 'Ion fronts cross the only broad landing strip', ['water', 'parts', 'medicine'],
        'The salts have industrial value. Unshielded incoming ships would need to wait out the static or risk their instruments.')
    },
    areas: [['vesper-rattle', 'Mast Rattle', 'ion'], ['vesper-breach', 'Blue Breach', 'ion'], ['vesper-pocket', 'Quiet Pocket', 'wild'],
      ['vesper-sparks', 'Sheet Sparks', 'ion']],
    lanes: [['vesper-chime', 'vesper-archive', 'vesper-rattle', 'vesper-breach'], ['vesper-chime', 'vesper-vault', 'vesper-rattle', 'vesper-pocket'],
      ['vesper-vault', 'vesper-spine', 'vesper-pocket', 'vesper-sparks']]
  },
  {
    id: 'rime-expanse', name: 'Rime Expanse', short: 'Rime', atlas: [90, 40], nebula: ['#354671', '#8d9db9'],
    crossing: 'rime-passage', staging: 'blue-terminus-proof', entry: 'rime-loom', wreck: 'rime-debris',
    packedDays: 22, cacheFuel: 18, threat: 69, rivalDays: [13, 21], rivals: ['Latchkey Recovery', 'Blue Glass Salvage'],
    salvageUnits: 42, towFee: 24000,
    blurb: 'Long crossings, deep ice and cold refuges at the edge of the far chart.',
    description: 'The return to Last Proof takes a long burn. Ice can sustain a camp, but food, heat exchangers and medicine would have to make the crossing.',
    bearing: { name: 'Rime Passage', days: 4, exits: [[541, 113, 'Rime'], [55, 202, 'Last Proof']],
      sites: ['blue-terminus-proof-chain', 'blue-terminus-first-return-wreck', 'rime-needles'],
      lead: 'Last Proof logged a propulsion echo beyond the old return wreck. Verify the beacon before charging the drive.' },
    approaches: [
      approach('rime-loom', 'Loom Beacon', 'Loom', 108, 189, 17, 'Curved rods still mark the return. A buried tanker pod reads half-full.'),
      approach('rime-debris', 'Glass Reliquary', 'Reliquary', 278, 70, 9, 'A wrecked courier convoy has good containers and no live transponders.'),
      approach('rime-well', 'Frostwell', 'Frostwell', 287, 279, 23, 'Clean ice is visible in deep blue gullies. Sunlight barely reaches the surface.'),
      approach('rime-moraine', 'Cinder Moraine', 'Moraine', 486, 182, 11, 'Dark rock has collected around an old impact basin. Pirates could watch both approaches.')
    ],
    sites: {
      'rime-well': site('Frostwell', 'Extensive clean ice', 'Ice and workable silicates', 'Wind and poor light on descent', ['food', 'medicine', 'parts'],
        'There is enough water for a sizeable settlement. The people living here would need imported food and long-lived heating gear.'),
      'rime-moraine': site('Cinder Moraine', 'Thin frost', 'Iron and broken alloy', 'Approaches are visible from the wreck corridor', ['water', 'parts', 'food'],
        'Scrap and raw metal are plentiful. Any extraction camp would have to budget for water convoys and a regular escort.')
    },
    areas: [['rime-needles', 'Needle Ice', 'wild'], ['rime-rubble', 'Opaque Rubble', 'wild'],
      ['rime-mist', 'Gully Mist', 'ice'], ['rime-dark', 'Deep Frost', 'wild'], ['rime-cross', 'Lost Bearing', 'signal']],
    lanes: [['rime-loom', 'rime-debris', 'rime-needles', 'rime-rubble'], ['rime-loom', 'rime-well', 'rime-needles', 'rime-mist'],
      ['rime-debris', 'rime-moraine', 'rime-rubble', 'rime-dark'], ['rime-well', 'rime-moraine', 'rime-mist', 'rime-cross'],
      ['rime-debris', 'rime-well', 'rime-cross']]
  },
  {
    id: 'hush-deep', name: 'The Hush Deep', short: 'Hush Deep', atlas: [96, 11], nebula: ['#134e4a', '#44305a'],
    crossing: 'hush-bearing', staging: 'brine-march-listen', entry: 'hush-chime', wreck: 'hush-plate',
    packedDays: 20, cacheFuel: 6, threat: 63, rivalDays: [12, 19], rivals: ['Shoal Bell Recovery', 'Harrow Survey Union'],
    salvageUnits: 29, towFee: 15000,
    blurb: 'Three claim candidates beyond an abandoned brine survey beacon.',
    description: 'There is no fuel depot. A low-signature approach shelters the Tarn, while the exposed plateau has better ore and no workable ice.',
    bearing: { name: 'Hush Bearing', days: 3, exits: [[550, 60, 'Hush Deep'], [37, 207, 'Listening House']],
      sites: ['brine-march-listening-drift', 'brine-march-unreturned-bearings', 'hush-cold-string'],
      lead: 'Listening House has two logs of a transmitter that should be outside the range of the maintained chart.' },
    approaches: [
      approach('hush-chime', 'Spent Chime', 'Chime', 90, 174, 22, 'An abandoned survey beacon marks the crossing back to the March.'),
      approach('hush-plate', 'Amber Plate Wreck', 'Amber Plate', 279, 65, 10, 'A wrecked ore ferry shelters below a sheet of stone.'),
      approach('hush-tarn', 'Sparrow Tarn', 'Tarn', 292, 286, 31, 'Frost coats the landing ridges and the approach is sheltered from most traffic.'),
      approach('hush-lamp', 'Underlamp Plateau', 'Underlamp', 495, 127, 13, 'Exposed mineral flats and dry lava chambers sit below the marked approach.'),
      approach('hush-trestle', 'Trestle Moraine', 'Trestle', 514, 309, 20, 'Pockets of ice punctuate a belt of broken rock.')
    ],
    sites: {
      'hush-tarn': site('Sparrow Tarn', 'Sheltered clean ice', 'Low-grade aggregate', 'Concealed behind ridge shadows', ['metals', 'parts', 'medicine'],
        'The ice could support a town. The nearby geology offers little for a metal shop.'),
      'hush-lamp': site('Underlamp Plateau', 'No workable ice', 'Dense ore and shelter cavities', 'Long, exposed approach', ['water', 'food', 'medicine'],
        'The plateau gives a builder shelter and a miner ore. Water would travel through the same exposed corridor as the freight.'),
      'hush-trestle': site('Trestle Moraine', 'Thin ice lenses', 'Mixed iron and stone', 'Debris crosses the last burn', ['parts', 'water'],
        'A colony here could work both ice and aggregate. A dropped pump fitting might sit in the wrong orbit for days.')
    },
    areas: [['hush-cold-string', 'Cold String', 'signal'], ['hush-amber-stone', 'Amber Stone', 'wrecks'],
      ['hush-flint-lane', 'Flint Lane', 'belt'], ['hush-tarn-shadow', 'Tarn Shadow', 'ice'], ['hush-broken-rib', 'Broken Rib', 'wild']],
    lanes: [['hush-chime', 'hush-plate', 'hush-cold-string', 'hush-amber-stone'],
      ['hush-chime', 'hush-tarn', 'hush-tarn-shadow'], ['hush-plate', 'hush-lamp', 'hush-flint-lane'],
      ['hush-tarn', 'hush-trestle', 'hush-broken-rib'], ['hush-lamp', 'hush-trestle', 'hush-flint-lane', 'hush-broken-rib']]
  },
  {
    id: 'mercury-sound', name: 'Mercury Sound', short: 'Mercury', atlas: [89, 84], nebula: ['#285f65', '#85595b'],
    crossing: 'mercury-bearing', staging: 'breakwater-kettle', entry: 'mercury-buoy', wreck: 'mercury-hulk',
    packedDays: 18, cacheFuel: 10, threat: 57, rivalDays: [13, 23], rivals: ['Mercury Claims Trust', 'Hooklight Recovery'],
    salvageUnits: 31, towFee: 18800, blurb: 'A sheltered water moon and a metalliferous ridge off the Breakwater line.',
    description: 'The Sound has clean ice under its shaded terraces. An old registry hull marks the other approach, with an exposed haul to the ridge.',
    bearing: { name: 'Mercury Bearing', days: 3, exits: [[541, 279, 'Mercury'], [52, 168, 'Brine Kettle']],
      sites: ['breakwater-kettle-bloom', 'breakwater-clinic-channel', 'mercury-dust'],
      lead: 'Brine Kettle logged two radar dropouts with the same curved return. Survey the haul out of the refinery.' },
    approaches: [
      approach('mercury-buoy', 'Dented Boundary Buoy', 'Boundary', 101, 144, 26, 'The buoy points home and carries a sealed tug reserve.'),
      approach('mercury-hulk', 'Silver Manifest', 'Manifest', 280, 75, 12, 'A snapped fleet freighter carries sealed equipment lockers.'),
      approach('mercury-tarn', 'Glass Tarn', 'Glass Tarn', 287, 293, 34, 'Clean ice fills two narrow troughs beneath stable landing terraces.'),
      approach('mercury-ridge', 'Counterweight Ridge', 'Counterweight', 494, 191, 17, 'Veins of workable ore are exposed along an approach watched from the wreck.'),
      approach('mercury-apron', 'Drift Apron', 'Apron', 492, 328, 22, 'A broad incline makes landing simple. Construction will need imported pressure stock.')
    ],
    sites: {
      'mercury-tarn': site('Glass Tarn', 'Clean shallow ice', 'Stone and sand', 'Sheltered, steep approach', ['metals', 'parts'],
        'The water could support a town. A factory needs imported feedstock.'),
      'mercury-ridge': site('Counterweight Ridge', 'Bare rock', 'Rich exposed ore', 'Open to the wreck approach', ['water', 'food', 'medicine'],
        'Mining starts easily. Maintaining an escort and hauling water determine whether a town can afford to stay.'),
      'mercury-apron': site('Drift Apron', 'Small heat-shaded deposits', 'Unstable regolith', 'Straight landing approach', ['metals', 'water'],
        'Landing and resupply are easy. The anchors use more finished metal than a rock-built camp.')
    },
    areas: [['mercury-dust', 'Mercury Dust', 'signal'], ['mercury-wakes', 'Silver Wake', 'wrecks'], ['mercury-drift', 'Terrace Drift', 'ice'],
      ['mercury-ribs', 'Ridge Ribs', 'belt'], ['mercury-clear', 'Clear Apron', 'deep']],
    lanes: [['mercury-buoy', 'mercury-hulk', 'mercury-dust', 'mercury-wakes'], ['mercury-buoy', 'mercury-tarn', 'mercury-drift'],
      ['mercury-hulk', 'mercury-ridge', 'mercury-ribs'], ['mercury-tarn', 'mercury-apron', 'mercury-clear'], ['mercury-ridge', 'mercury-apron', 'mercury-ribs']]
  },
  {
    id: 'foundry-shadow', name: 'Foundry Shadow', short: 'Shadow', atlas: [77, 96], nebula: ['#492b34', '#a17748'],
    crossing: 'foundry-shadow-bearing', staging: 'breakwater-hook', entry: 'shadow-repeater', wreck: 'shadow-tug',
    packedDays: 20, cacheFuel: 0, threat: 75, rivalDays: [9, 19], rivals: ['Ashbeam Tow', 'Keel Entry Cooperative'],
    salvageUnits: 36, towFee: 22400, blurb: 'A scrap corridor with a defended belt refuge and a remote industrial site.',
    description: 'There is no fuel cache. Crews hiding from the Syndic use the dark side of the old register station.',
    bearing: { name: 'Foundry Shadow Bearing', days: 4, exits: [[560, 102, 'Shadow'], [26, 147, 'Hooklight']],
      sites: ['breakwater-hook-passage', 'breakwater-cutting-field', 'shadow-reach'],
      lead: 'Hooklight cutters carried back a cargo seal dated after the station went dark. Map the lanes around their yard.' },
    approaches: [
      approach('shadow-repeater', 'Dead Register', 'Register', 98, 171, 17, 'A decrepit register beacon still broadcasts the home bearing.'),
      approach('shadow-tug', 'Cinder Tug', 'Cinder Tug', 299, 66, 8, 'An old breaker has a scaffold around multiple salvageable compartments.'),
      approach('shadow-cove', 'Lampblack Cove', 'Lampblack', 285, 275, 25, 'Stone ribs conceal the landing hangars. A little dirty ice remains below them.'),
      approach('shadow-hearth', 'Anchor Hearth', 'Hearth', 492, 180, 14, 'Ore and slag packed together in a rock that takes a skilled pilot to approach.')
    ],
    sites: {
      'shadow-cove': site('Lampblack Cove', 'Dirty pocket ice', 'Dense shelter rock', 'Hidden final approach', ['water', 'parts', 'food'],
        'A concealed station could live here. Rate the haul for water and provisions before inviting settlers.'),
      'shadow-hearth': site('Anchor Hearth', 'None detected', 'Reclaimable slag and iron', 'Rough run through old debris', ['water', 'food', 'medicine'],
        'Scrapped hulls offer feedstock for a repair or industrial station. A functioning shuttle will need regular imported water.')
    },
    areas: [['shadow-reach', 'Register Reach', 'signal'], ['shadow-scaffold', 'Broken Scaffold', 'wrecks'],
      ['shadow-dust', 'Soot Channel', 'belt'], ['shadow-lamp', 'Lampblack Slope', 'deep']],
    lanes: [['shadow-repeater', 'shadow-tug', 'shadow-reach', 'shadow-scaffold'], ['shadow-repeater', 'shadow-cove', 'shadow-lamp'],
      ['shadow-tug', 'shadow-hearth', 'shadow-dust'], ['shadow-cove', 'shadow-hearth', 'shadow-dust', 'shadow-lamp']]
  }
];

export const UNCHARTED_BY_REGION = Object.fromEntries(UNCHARTED.map((sector) => [sector.id, sector]));
export const UNCHARTED_BY_STAGING = Object.fromEntries(UNCHARTED.map((sector) => [sector.staging, sector]));
