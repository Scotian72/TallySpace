import { CARRIER_KEYS, DEMAND_ROUTES } from './demand.js';
import { RIVAL } from './reach.js';

export const COMPANY_TIERS = {
  local: { label: 'Local operator', reputation: 0 },
  regional: { label: 'Regional firm', reputation: 32 },
  interregional: { label: 'Interregional firm', reputation: 55 }
};

const firm = (id, name, tier, industry, home, regions, types = []) =>
  ({ id, name, tier, industry, home, regions, types });
const buyer = (id) => DEMAND_ROUTES.find((route) => route.id === id).broker;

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
  firm('scaffold-materials', 'Scaffold Materials Exchange', 'interregional', 'Industrial supply', 'scaffold-market', ['charter-marches', 'shoals', 'cinder-belt', 'red-verge'], ['Freight', 'Mining', 'Prospecting', 'Scrapping'])
];

export const COMPANY_BY_ID = Object.fromEntries(COMPANIES.map((company) => [company.id, company]));

export const COMPANY_CARRIERS = Object.fromEntries(Object.entries({
  vesta: ['marrow', 'vesta-coop', 'keelbridge'],
  pilgrim: ['pilgrim-ferry', 'mercy-network', 'haven-cartage'],
  longward: ['longward-provisions', 'far-berth-carriers', 'coldstock-yards'],
  tessara: ['reed-cartage', 'prism-cartage', 'mooring-couriers']
}).flatMap(([route, ids]) => ids.map((id, i) => [id, { route, key: CARRIER_KEYS[i] }])));

export function companyForJob(serial, region, type, reputation, canPost = () => true) {
  const candidates = COMPANIES.filter((company) => company.regions.includes(region)
    && company.types.includes(type) && reputation >= COMPANY_TIERS[company.tier].reputation && canPost(company.id, type));
  return candidates.length ? candidates[serial % candidates.length].id : null;
}
