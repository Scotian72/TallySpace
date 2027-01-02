import { NORTH_WORK } from './outerWorkNorth.js';
import { INDUSTRIAL_WORK } from './outerWorkIndustrial.js';
import { DEEP_WORK } from './outerWorkDeep.js';

// The public board replaces one normal slot with a rotating local brief.
// A brief carries the same deposits, expenses, risks and settlement as other work.
export const BRIEF_CYCLE_DAYS = 6;
const MARCH_WORK = {
  'brine-march': {
    lock: [
      ['tide', 'Emergency Delivery', 'refugees’ medicines cleared from the gate inspection queue'],
      ['seam', 'Escort', 'an assay barge carrying a replacement winch'],
      ['listen', 'Survey', 'the outbound tide clock that lost synchronisation'],
      ['tide', 'Passenger', 'a clinic shift returning from the Winter Span'],
      ['seam', 'Freight', 'marked pressure seals for the lower diggers'],
      ['listen', 'Scouting', 'a beacon heard in the industrial quiet gap']
    ],
    tide: [
      ['listen', 'Emergency Delivery', 'cold packs for surveyors treated on the approach'],
      ['baffle', 'Emergency Delivery', 'shelter supplies for the crews cut off by salt'],
      ['lock', 'Passenger', 'patients cleared for the first outbound crossing'],
      ['baffle', 'Freight', 'empty sterilised cases for replacement spare stock'],
      ['listen', 'Passenger', 'volunteer doctors joining the bearing survey'],
      ['lock', 'Freight', 'finished cold packs bound for the outbound inspection bay']
    ],
    seam: [
      ['baffle', 'Mining', 'assayed ferrite from the salt cut'],
      ['lock', 'Prospecting', 'a ledger recording the new seam under the ice marker'],
      ['flag', 'Escort', 'a loaded ore cutter whose pilot refuses the long lane'],
      ['baffle', 'Freight', 'replacement screens for the next assay batch'],
      ['lock', 'Emergency Delivery', 'damaged cold cases moved without losing their seals'],
      ['flag', 'Salvage Lead', 'an intact load terminal found near Flag Wake']
    ],
    baffle: [
      ['listen', 'Freight', 'castings for a replacement survey mounting'],
      ['tide', 'Emergency Delivery', 'sealed fittings for a failed colony pump'],
      ['seam', 'Escort', 'the shift tender taking empty hoppers back to the cut'],
      ['listen', 'Survey', 'the charged pocket near Clear Brine'],
      ['tide', 'Freight', 'new pressure doors for a temporary shelter'],
      ['seam', 'Passenger', 'assay workers returning after a mechanical training shift']
    ],
    listen: [
      ['tide', 'Survey', 'the buoy that transmitted from outside its assigned orbit'],
      ['baffle', 'Freight', 'pressure fittings and instruments waiting for calibration'],
      ['lock', 'Scouting', 'the return bearing for two overdue survey launches'],
      ['flag', 'Salvage Lead', 'a location log recovered from an unregistered radio'],
      ['tide', 'Emergency Delivery', 'replacement chart cards for the relief pilots'],
      ['baffle', 'Escort', 'a remote sampler bringing its valuable memory out']
    ],
    flag: [
      ['seam', 'Smuggling', 'unregistered auxiliary drives'],
      ['listen', 'Salvage Lead', 'the registered cargo left under Flag Wake'],
      ['listen', 'Emergency Delivery', 'sealed aid cargo awaiting someone who can still fly'],
      ['seam', 'Freight', 'retired deck gear sold after a public audit'],
      ['listen', 'Scouting', 'the last safe unmarked beacon on the return leg'],
      ['seam', 'Escort', 'a mining tender paying for cover in hard currency']
    ]
  },
  breakwater: {
    bond: [
      ['kettle', 'Freight', 'new pump seals booked by the Mutual'], ['truce', 'Emergency Delivery', 'refrigerated culture trays for the ward'],
      ['hook', 'Escort', 'a tug returning from a disputed recovery'], ['kettle', 'Passenger', 'plant staff going home between shifts'],
      ['hook', 'Salvage Lead', 'an insurance marker from the Hook Passage'], ['truce', 'Freight', 'beds for an expanded clinic']
    ],
    kettle: [
      ['truce', 'Freight', 'fresh water cleared under the hospital agreement'], ['barge', 'Emergency Delivery', 'nutrient mixing tanks before harvest'],
      ['bond', 'Escort', 'a convoy carrying its first full tanks'], ['barge', 'Passenger', 'tank operators hired to rig an irrigation pump'],
      ['bond', 'Survey', 'a pulsing return past the Bond Queue'], ['truce', 'Emergency Delivery', 'sterilizer water for a delayed relief ship']
    ],
    hook: [
      ['scuttle', 'Salvage Lead', 'engine mounts marked beside the Cutting Field'], ['barge', 'Freight', 'refitted tethers for the farm'],
      ['bond', 'Escort', 'a yard test departing with expensive parts aboard'], ['scuttle', 'Smuggling', 'retired ship fittings quietly leaving the register'],
      ['barge', 'Passenger', 'welders transferred onto shelter construction'], ['bond', 'Survey', 'the last healthy registry pulse before the drop']
    ],
    truce: [
      ['bond', 'Emergency Delivery', 'medicines for the outbound inspection post'], ['barge', 'Passenger', 'a clinic team returning after vaccination'],
      ['kettle', 'Freight', 'sterile containers for the water plant'], ['barge', 'Emergency Delivery', 'supplies for two pressure injuries'],
      ['bond', 'Escort', 'a small relief ferry with a worn engine'], ['kettle', 'Passenger', 'a specialist called in to treat a sick shift']
    ],
    barge: [
      ['truce', 'Freight', 'protein and greens reserved for the clinic'], ['kettle', 'Freight', 'staff rations for the peak shift'],
      ['hook', 'Passenger', 'a family with a booking in the yard ring'], ['scuttle', 'Escort', 'a broker offering cash for a protected ferry'],
      ['hook', 'Emergency Delivery', 'spare fabric for a cracked station shelter'], ['scuttle', 'Smuggling', 'perishable food released outside the dock schedule']
    ],
    scuttle: [
      ['hook', 'Salvage Lead', 'a hull section with its registry still visible'], ['barge', 'Freight', 'recovered couplings sold to the farm'],
      ['hook', 'Escort', 'a taped-up breaker tug going to trial'], ['barge', 'Smuggling', 'quiet freight booked during the relief watch'],
      ['hook', 'Scrapping', 'a tug frame cut out of an abandoned scaffold'], ['barge', 'Passenger', 'a no-questions berth for off-duty cutters']
    ]
  },
  'vane-chain': {
    shear: [
      ['keel', 'Freight', 'gate spares for the next inspection sweep'],
      ['flats', 'Escort', 'a hauler with enough ore tackle to attract trouble'],
      ['mercy', 'Passenger', 'a farm shift buying return passage in cash'],
      ['keel', 'Emergency Delivery', 'a flight recorder from an overweight tug'],
      ['flats', 'Prospecting', 'the second report of a bright pocket under Rattling Stones'],
      ['mercy', 'Freight', 'sealed nutrient stock for the lower greenhouses']
    ],
    flats: [
      ['press', 'Mining', 'assayed concentrate from Rattle Cut'],
      ['shear', 'Freight', 'a sorted lot of recovered hull plates'],
      ['toll', 'Emergency Delivery', 'water cartridges for the stranded tug'],
      ['press', 'Escort', 'a loaded carrier on its first run to the presses'],
      ['toll', 'Salvage Lead', 'a sample cutter broken off beside Cold Toll'],
      ['shear', 'Passenger', 'the shift due to take a week away from the drills']
    ],
    keel: [
      ['shear', 'Escort', 'a lightly crewed freighter making its first gate run'],
      ['mercy', 'Passenger', 'displaced maintenance crews returning from the yard'],
      ['press', 'Freight', 'gantry fittings for the next ore shift'],
      ['press', 'Emergency Delivery', 'a drive regulator for the ore queue tug'],
      ['mercy', 'Freight', 'landing gear for the food shuttles'],
      ['shear', 'Survey', 'signal drift on the yard approach receiver']
    ],
    press: [
      ['keel', 'Freight', 'fresh plate from the first reliable press run'],
      ['flats', 'Escort', 'a mine supply barge with an unfamiliar pilot'],
      ['mercy', 'Emergency Delivery', 'new brackets for a grounded relief craft'],
      ['keel', 'Passenger', 'fitters training on remote yard equipment'],
      ['flats', 'Prospecting', 'an unusual assay sample logged near the tailings'],
      ['mercy', 'Freight', 'food-shuttle counterweights from the casting shop']
    ],
    mercy: [
      ['shear', 'Freight', 'late season provisions promised to the gate watch'],
      ['keel', 'Emergency Delivery', 'supplies for displaced yard workers'],
      ['press', 'Freight', 'fresh rations for the next casting shift'],
      ['toll', 'Passenger', 'local dock crews returning to their pier'],
      ['shear', 'Escort', 'a refrigeration shuttle with an unreliable drive'],
      ['keel', 'Survey', 'changed winds in Farm Orbit after the last ferry turn']
    ],
    toll: [
      ['flats', 'Smuggling', 'an unmarked stack of restraint packs'],
      ['mercy', 'Freight', 'cold stores released under a public bond'],
      ['mercy', 'Salvage Lead', 'a cargo latch with the registry plate still attached'],
      ['flats', 'Escort', 'a salvage cutter that owes money to other crews'],
      ['flats', 'Emergency Delivery', 'a pump coupling recovered beside the outer pier'],
      ['mercy', 'Passenger', 'passengers who want their passage entered in the station ledger']
    ]
  }
};
import {districtWork} from './cluster.js';
export const OUTER_WORK = Object.fromEntries(Object.entries({ ...NORTH_WORK, ...INDUSTRIAL_WORK, ...DEEP_WORK, ...MARCH_WORK, ...districtWork })
  .flatMap(([region, ports]) => Object.entries(ports).map(([origin, briefs]) => {
    const port = region + '-' + origin;
    return [port, briefs.map(([to, kind, cargo], index) => ({ id: port + '-' + (index + 1), to: region + '-' + to, kind, cargo }))];
  })));
