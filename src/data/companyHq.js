export const HQ_RULES = { rentDays: 7, depositWeeks: 2, missedRentLimit: 2, tuitionRate: 0.8, recoveryRate: 1.35, instructorSkill: 68, instructorLevel: 4, teachingPay: 80 };

import {districts} from './cluster.js';
export const COMPANY_HQ_SITES = {
  ...Object.fromEntries(districts.map(d=>[d.id+'-a',{name:d.name+' Offices',weeklyRent:2180,berths:7}])),
  'new-canaan': { name: 'Canaan Commercial Offices', weeklyRent: 2200, berths: 8 },
  'arclight-yard': { name: 'Arclight Dock Offices', weeklyRent: 1850, berths: 6 },
  'kejik-gate': { name: 'Kejik Approach Offices', weeklyRent: 1500, berths: 5 },
  'halvorsen-deep': { name: 'Halvorsen Foundry Offices', weeklyRent: 2100, berths: 6 },
  'penny-ferry': { name: 'Penny Ferry Aid Berths', weeklyRent: 1550, berths: 6 },
  'cinder-anchorage': { name: 'Kiln Anchorage Registry Offices', weeklyRent: 1350, berths: 6 },
  'bellows-station': { name: 'Bellows Works Offices', weeklyRent: 1800, berths: 6 },
  'prism-anchorage': { name: 'Prism Surveyor Rooms', weeklyRent: 1750, berths: 5 },
  'anchor-commons': { name: 'Anchor Commons Company Hall', weeklyRent: 1600, berths: 7 },
  'quorum-radio': { name: 'Quorum Watch Rooms', weeklyRent: 1750, berths: 4 },
  'ninefold-signal': { name: 'Ninefold Relay Quarters', weeklyRent: 1900, berths: 5 },
  'cairn-shield': { name: 'Cairn Transit Offices', weeklyRent: 2050, berths: 5 },
  'mooring-nine': { name: 'Exchange Registry Berths', weeklyRent: 1950, berths: 6 },
  'loam-crown-graft': { name: 'Graft House Cooperative Offices', weeklyRent: 1350, berths: 6 },
  'basalt-reaches-anvil': { name: 'Anvil Annex Company Row', weeklyRent: 1500, berths: 5 },
  'mirror-basin-facet': { name: 'Facet Laboratory Offices', weeklyRent: 1650, berths: 5 },
  'anchor-fens-fender': { name: 'Fender Quay Offices', weeklyRent: 1750, berths: 6 },
  'signal-reach-breadboard': { name: 'Breadboard Dispatch Offices', weeklyRent: 1450, berths: 5 },
  'winter-span-blanket': { name: 'Blanket Ward Service Offices', weeklyRent: 1700, berths: 6 },
  'juniper-sound-school': { name: 'Hartsail Berth Offices', weeklyRent: 1350, berths: 6 },
  'iron-choir-keel': { name: 'Bent Keel Workshop Offices', weeklyRent: 1900, berths: 6 },
  'gloam-tract-eye': { name: 'Black Eye Field Offices', weeklyRent: 1950, berths: 4 },
  'blue-terminus-bridge': { name: 'Far Bridge Industrial Offices', weeklyRent: 2400, berths: 8 },
  'brine-march-tide': { name: 'Tidewatch Relief Offices', weeklyRent: 1480, berths: 6 },
  'vane-chain-keel': { name: 'Lantern Freight Offices', weeklyRent: 1780, berths: 6 },
  'breakwater-bond': { name: 'Bond Gate Cooperative Offices', weeklyRent: 1680, berths: 6 }
};
