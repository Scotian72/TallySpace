import { CARRIER_KEYS, DEMAND_ROUTES } from './demand.js';
import { RIVAL } from './reach.js';
import { OUTER_CARRIER_COMPANIES, OUTER_CARRIER_KEYS } from './outerDemand.js';

export const COMPANY_TIERS = {
  local: { label: 'Local operator', reputation: 0 },
  regional: { label: 'Regional firm', reputation: 32 },
  interregional: { label: 'Interregional firm', reputation: 55 }
};

const firm = (id, name, tier, industry, home, regions, types = []) =>
  ({ id, name, tier, industry, home, regions, types });
const buyer = (id) => DEMAND_ROUTES.find((route) => route.id === id).broker;
const hornRoutes = DEMAND_ROUTES.filter(({ service }) => service);
const hornCarriers = hornRoutes.map((route) => [route.id, [route.carrier, route.reliefCarrier, route.entrant].map((name, index) => ({
  id: route.id + '-' + CARRIER_KEYS[index], name
}))]);

export const COMPANIES = [
  firm('arclight-refit', 'Arclight Refit Cooperative', 'local', 'Ship repair and salvage', 'arclight-yard', ['reach'], ['Freight', 'Salvage Lead', 'Scrapping']),
  firm('saltmarsh-launches', 'Saltmarsh Launch Service', 'local', 'Passenger ferries', 'saltmarsh', ['shoals'], ['Passenger', 'Freight']),
  firm('penny-aid', buyer('pilgrim'), 'local', 'Healthcare', 'penny-ferry', ['pilgrim-chain'], ['Emergency Delivery', 'Freight']),
  firm('ember-works', 'Ember Wells Extraction', 'local', 'Mining and ore supply', 'ember-wells', ['cinder-belt'], ['Mining', 'Prospecting', 'Freight']),
  firm('glasswake-survey', 'Refraction Survey Office', 'local', 'Survey and navigation', 'refraction', ['glasswake'], ['Survey', 'Scouting', 'Salvage Lead']),
  firm('wet-dock-trades', 'Wet Dock Trades Cooperative', 'local', 'Ship repair and parts', 'wet-dock', ['charter-marches'], ['Freight', 'Salvage Lead', 'Scrapping']),
  firm('line-three-recovery', 'Line Three Recovery', 'local', 'Archive recovery', 'line-three', ['quiet-meridian'], ['Survey', 'Scouting', 'Salvage Lead', 'Freight']),
  firm('coldstock-yards', 'Coldstock Ice Yards', 'local', 'Water and provisions', 'coldstock', ['longward'], ['Mining', 'Prospecting', 'Freight']),
  firm('vigil-foundry', 'Vigil Foundry Supply', 'local', 'Metals and fabrication', 'vigil-foundry', ['red-verge'], ['Mining', 'Prospecting', 'Freight']),
  firm('reed-clinic', buyer('tessara'), 'local', 'Healthcare', 'reed-chambers', ['tessaran-roads'], ['Emergency Delivery', 'Passenger', 'Freight']),
  firm('canaan-mutual', 'Canaan Mutual', 'regional', 'Ship finance', 'new-canaan', ['reach']),
  firm('marrow', RIVAL.full, 'regional', 'Freight and haulage', RIVAL.home, ['reach']),
  firm('vesta-farm', buyer('vesta'), 'regional', 'Agriculture and farm supply', 'vesta-ring', ['reach'], ['Freight', 'Passenger', 'Emergency Delivery']),
  firm('windlass', 'Windlass Freight', 'regional', 'Industrial logistics', 'windlass-gate', ['cinder-belt'], ['Freight', 'Escort']),
  firm('halvorsen', 'Halvorsen Consortium', 'regional', 'Extraction and minerals', 'halvorsen-deep', ['shoals'], ['Mining', 'Prospecting', 'Freight', 'Escort']),
  firm('pilgrim-ferry', 'Pilgrim Ferry Cooperative', 'regional', 'Passenger and medical transport', 'penny-ferry', ['pilgrim-chain'], ['Passenger', 'Emergency Delivery', 'Escort']),
  firm('ninefold', buyer('longward'), 'regional', 'Relay maintenance and provisions', 'ninefold-signal', ['longward'], ['Scouting', 'Survey', 'Freight', 'Emergency Delivery']),
  firm('reed-cartage', 'Reed Cartage', 'regional', 'Parts and bonded freight', 'tessara-ring', ['tessaran-roads'], ['Freight', 'Escort']),
  firm('charter-escorts', 'Charter Maritime Protection', 'regional', 'Commercial escort', 'charter-light', ['charter-marches', 'reach', 'cinder-belt'], ['Escort', 'Bounty Hunt', 'Scouting']),
  firm('gauge-observatory', 'Dawn Gauge Observatory', 'regional', 'Research and surveys', 'dawn-gauge', ['quiet-meridian', 'glasswake', 'longward'], ['Survey', 'Scouting', 'Passenger']),
  firm('blue-escrow-freight', 'Blue Escrow Exchange', 'interregional', 'Bonded freight', 'blue-escrow', ['tessaran-roads', 'reach', 'charter-marches', 'red-verge'], ['Freight', 'Escort']),
  firm('mercy-network', 'Mercy Medical Freight', 'interregional', 'Medical logistics', 'little-haven', ['pilgrim-chain', 'reach', 'shoals', 'longward'], ['Emergency Delivery', 'Passenger', 'Escort']),
  firm('glasswake-instruments', 'Glasswake Instruments', 'interregional', 'Navigation and research', 'lens-harbour', ['glasswake', 'quiet-meridian', 'longward', 'cinder-belt'], ['Survey', 'Scouting', 'Salvage Lead', 'Freight']),
  firm('vesta-coop', 'Vesta Freight Cooperative', 'local', 'Farm freight', 'vesta-ring', ['reach'], ['Freight']),
  firm('keelbridge', 'Keelbridge Freight', 'interregional', 'Parts and freight', 'new-canaan', ['reach', 'charter-marches'], ['Freight', 'Escort']),
  firm('haven-cartage', 'Haven Cold Lock Cartage', 'local', 'Cold-chain medicine', 'little-haven', ['pilgrim-chain'], ['Freight', 'Emergency Delivery']),
  firm('longward-provisions', 'Longward Provisioners', 'interregional', 'Food and remote logistics', 'ninefold-signal', ['longward', 'quiet-meridian'], ['Freight', 'Emergency Delivery']),
  firm('far-berth-carriers', 'Far Berth Carriers', 'regional', 'Remote port freight', 'far-berth', ['longward'], ['Freight', 'Escort']),
  firm('prism-cartage', 'Prism Cartage', 'interregional', 'Refurbished parts and freight', 'prism-wells', ['tessaran-roads', 'glasswake'], ['Freight', 'Escort']),
  firm('mooring-couriers', 'Mooring Nine Couriers', 'local', 'Courier freight', 'mooring-nine', ['tessaran-roads'], ['Freight', 'Passenger']),
  firm('scaffold-materials', 'Scaffold Materials Exchange', 'interregional', 'Industrial supply', 'scaffold-market', ['charter-marches', 'shoals', 'cinder-belt', 'red-verge'], ['Freight', 'Mining', 'Prospecting', 'Scrapping']),
  firm('bushel-carriage', 'Bushel Carriage', 'local', 'Grain freight', 'loam-crown-bushel', ['loam-crown'], ['Freight', 'Passenger']),
  firm('crown-water', 'Crown Water Board', 'regional', 'Irrigation', 'loam-crown-silt', ['loam-crown', 'juniper-sound'], ['Freight', 'Emergency Delivery']),
  firm('ash-vane-cartage', 'Ash Vane Cartage', 'local', 'Ore shuttle', 'basalt-reaches-ash', ['basalt-reaches'], ['Mining', 'Freight']),
  firm('basalt-lease', 'Basalt Lease Exchange', 'regional', 'Industrial refining', 'basalt-reaches-rill', ['basalt-reaches', 'cinder-belt'], ['Prospecting', 'Freight']),
  firm('facet-services', 'Facet Instrument Services', 'local', 'Survey instruments', 'mirror-basin-facet', ['mirror-basin'], ['Survey', 'Scouting']),
  firm('basin-union', 'Basin Instrument Union', 'regional', 'Field research', 'mirror-basin-lattice', ['mirror-basin', 'glasswake', 'gloam-tract'], ['Survey', 'Salvage Lead', 'Freight']),
  firm('cord-ferries', 'Cord Quay Ferries', 'local', 'Passenger ferries', 'anchor-fens-cord', ['anchor-fens'], ['Passenger', 'Freight']),
  firm('fens-tow', 'Fens Tow Association', 'regional', 'Convoy towing and escort', 'anchor-fens-fender', ['anchor-fens', 'charter-marches', 'juniper-sound'], ['Escort', 'Freight']),
  firm('breadboard-service', 'Breadboard Receiver Service', 'local', 'Radio repairs', 'signal-reach-breadboard', ['signal-reach'], ['Scouting', 'Freight']),
  firm('keepers-accord', 'Relay Keepers’ Accord', 'regional', 'Communications', 'signal-reach-watch', ['signal-reach', 'quiet-meridian', 'gloam-tract'], ['Scouting', 'Salvage Lead', 'Emergency Delivery']),
  firm('waxblock-service', 'Waxblock Flight Service', 'local', 'Cold weather transport', 'winter-span-wax', ['winter-span'], ['Passenger', 'Emergency Delivery']),
  firm('winter-prov', 'Winter Provisioning Board', 'regional', 'Fuel and provisions', 'winter-span-hearth', ['winter-span', 'longward', 'blue-terminus'], ['Freight', 'Emergency Delivery']),
  firm('east-wind-passenger', 'East Wind Passage', 'local', 'Ferry and relocation', 'juniper-sound-wind', ['juniper-sound'], ['Passenger', 'Freight']),
  firm('juniper-aid', 'Juniper Mutual Aid Council', 'regional', 'Medical logistics', 'juniper-sound-post', ['juniper-sound', 'loam-crown'], ['Emergency Delivery', 'Passenger']),
  firm('bent-keel-refit', 'Bent Keel Refit', 'local', 'Ship fitting and salvage', 'iron-choir-keel', ['iron-choir'], ['Salvage Lead', 'Scrapping']),
  firm('choir-salvage', 'Choir Salvage Board', 'regional', 'Salvaged metals', 'iron-choir-brace', ['iron-choir', 'basalt-reaches'], ['Salvage Lead', 'Escort', 'Freight']),
  firm('night-key-prospect', 'Night Key Prospectors', 'local', 'Ice and prospecting', 'gloam-tract-key', ['gloam-tract'], ['Prospecting', 'Mining']),
  firm('gloam-survey', 'Gloam Survey Commission', 'regional', 'Navigation research', 'gloam-tract-eye', ['gloam-tract', 'mirror-basin'], ['Survey', 'Prospecting', 'Freight']),
  firm('far-bridge-repair', 'Far Bridge Repair', 'local', 'Field engineering', 'blue-terminus-bridge', ['blue-terminus'], ['Scrapping', 'Freight']),
  firm('terminus-light', 'Terminus Light Office', 'interregional', 'Search and recovery', 'blue-terminus-proof', ['blue-terminus', 'winter-span', 'signal-reach'], ['Scouting', 'Emergency Delivery', 'Salvage Lead']),
  firm('anchorage-kitchens', buyer('kilnfood'), 'local', 'Construction catering', 'cinder-anchorage', ['cinder-belt'], ['Freight', 'Emergency Delivery']),
  firm('pipe-gardens', 'Pipe Garden Freight', 'local', 'Food freight', 'cinder-pipeside', ['cinder-belt']),
  firm('kiln-workboat', 'Kiln Workboat Union', 'regional', 'Worksite freight and cover', 'cinder-anchorage', ['cinder-belt']),
  firm('sinter-foods', 'Sinter Line Foods', 'interregional', 'Contract provisioning', 'furnace-nine', ['cinder-belt']),
  firm('furnace-feed', buyer('charore'), 'local', 'Ore processing', 'furnace-nine', ['cinder-belt'], ['Mining', 'Freight']),
  firm('charfield-cutters', 'Charfield Cutters', 'local', 'Ore haulage', 'cinder-charfield', ['cinder-belt']),
  firm('gritwake', 'Gritwake Haulage', 'regional', 'Bulk ore and escort', 'cinder-charfield', ['cinder-belt']),
  firm('belt-smelter', 'Belt Smelter Logistics', 'interregional', 'Industrial freight', 'furnace-nine', ['cinder-belt']),
  firm('pivot-research', buyer('pivot'), 'local', 'Frontier research', 'veil-pivot', ['cinder-veil']),
  firm('veil-relay', 'Veil Relay Freight', 'regional', 'Frontier logistics', 'slag-hook', ['cinder-veil']),
  firm('red-winch', 'Red Winch Recovery', 'local', 'Recovery and escort', 'slag-hook', ['cinder-veil']),
  firm('hearthline', 'Hearthline Logistics', 'interregional', 'Expedition supplies', 'slag-hook', ['cinder-veil']),
  ...OUTER_CARRIER_COMPANIES,
  ...hornRoutes.map((route) => firm(route.id + '-broker', route.broker, 'local', 'Industrial supply', route.to, ['iron-choir'])),
  ...hornCarriers.flatMap(([routeId, carriers]) => {
    const route = hornRoutes.find(({ id }) => id === routeId);
    return carriers.map(({ id, name }, index) => firm(id, name, route.carrierTiers[index],
      route.bondedEscort === CARRIER_KEYS[index] ? 'Convoy escorts' : 'Industrial freight', route.from, ['iron-choir']));
  })
];

export const COMPANY_BY_ID = Object.fromEntries(COMPANIES.map((company) => [company.id, company]));

const CARRIER_ROSTERS = [
  ['vesta', ['marrow', 'vesta-coop', 'keelbridge']],
  ['pilgrim', ['pilgrim-ferry', 'mercy-network', 'haven-cartage']],
  ['longward', ['longward-provisions', 'far-berth-carriers', 'coldstock-yards']],
  ['tessara', ['reed-cartage', 'prism-cartage', 'mooring-couriers']],
  ['kilnfood', ['pipe-gardens', 'kiln-workboat', 'sinter-foods']],
  ['charore', ['charfield-cutters', 'gritwake', 'belt-smelter']],
  ['pivot', ['veil-relay', 'red-winch', 'hearthline']],
  ...OUTER_CARRIER_KEYS,
  ...hornCarriers.map(([routeId, carriers]) => [routeId, carriers.map(({ id }) => id)])
];

export const COMPANY_CARRIERS = Object.fromEntries(CARRIER_ROSTERS.flatMap(([route, ids]) =>
  ids.map((id, index) => [id, { route, key: CARRIER_KEYS[index] }])));

export function companyForJob(serial, region, type, reputation, canPost = () => true) {
  const candidates = COMPANIES.filter((company) => company.regions.includes(region)
    && company.types.includes(type) && reputation >= COMPANY_TIERS[company.tier].reputation && canPost(company.id, type));
  return candidates.length ? candidates[serial % candidates.length].id : null;
}
