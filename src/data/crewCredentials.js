export const FIELD_ASSESSMENT = { required: 2, odds: 2, xp: 12 };

import {districts} from './cluster.js';
export const CREDENTIALS = {
  ...Object.fromEntries(districts.map(d=>[d.id+'-a',{title:d.name+' Logistics',jobs:['Freight',d.key==='tendu'?'Survey':d.key==='proti'?'Emergency Delivery':'Salvage Lead']}])),
  'new-canaan': { title: 'Civil Freight Dispatch', jobs: ['Freight', 'Passenger'] },
  'arclight-yard': { title: 'Yard Recovery and Cutting', jobs: ['Salvage Lead', 'Scrapping'] },
  'kejik-gate': { title: 'Gate Approach Navigation', jobs: ['Scouting', 'Survey'], sweep: true },
  'halvorsen-deep': { title: 'Vacuum Foundry Recovery', jobs: ['Mining', 'Salvage Lead'] },
  'penny-ferry': { title: 'Patient Transfer Watch', jobs: ['Emergency Delivery', 'Passenger'], rescue: 'drive' },
  'cinder-anchorage': { title: 'Construction Dispatch', jobs: ['Freight', 'Emergency Delivery'] },
  'bellows-station': { title: 'Plate Handling and Hull Work', jobs: ['Freight', 'Scrapping'] },
  'prism-anchorage': { title: 'Debris Lane Forecasting', jobs: ['Survey', 'Salvage Lead'], sweep: true },
  'anchor-commons': { title: 'Common Carrier Handovers', jobs: ['Freight', 'Passenger'] },
  'quorum-radio': { title: 'Long-Baseline Signal Survey', jobs: ['Survey', 'Scouting'], sweep: true },
  'ninefold-signal': { title: 'Deep Frontier Watchkeeping', jobs: ['Scouting', 'Prospecting'], sweep: true },
  'cairn-shield': { title: 'Defensive Transit Readiness', jobs: ['Escort', 'Bounty Hunt'], rescue: 'raiders' },
  'mooring-nine': { title: 'Exchange Brokerage and Dispatch', jobs: ['Freight', 'Emergency Delivery'] },
  'loam-crown-graft': { title: 'Provisioning and Cold Chain', jobs: ['Freight', 'Emergency Delivery'] },
  'basalt-reaches-anvil': { title: 'Extraction Rig Safety', jobs: ['Mining', 'Prospecting'] },
  'mirror-basin-facet': { title: 'Ice-Field Instruments', jobs: ['Survey', 'Scouting'], sweep: true },
  'anchor-fens-fender': { title: 'Armed Convoy Watch', jobs: ['Escort', 'Bounty Hunt'], rescue: 'raiders' },
  'signal-reach-breadboard': { title: 'Signal and Wreck Recovery', jobs: ['Salvage Lead', 'Scouting'], sweep: true },
  'winter-span-blanket': { title: 'Civilian Rescue Operations', jobs: ['Emergency Delivery', 'Passenger'], rescue: 'drive' },
  'juniper-sound-school': { title: 'Remote Route Piloting', jobs: ['Scouting', 'Emergency Delivery'] },
  'iron-choir-keel': { title: 'Salvage Rigging', jobs: ['Salvage Lead', 'Scrapping'] },
  'gloam-tract-eye': { title: 'Prospecting Survey', jobs: ['Survey', 'Prospecting'], sweep: true },
  'blue-terminus-bridge': { title: 'Convoy Damage Control', jobs: ['Escort', 'Emergency Delivery'], rescue: 'raiders' },
  'brine-march-tide': { title: 'Frontier Relief Logistics', jobs: ['Emergency Delivery', 'Passenger'], rescue: 'drive' },
  'vane-chain-keel': { title: 'Remote Yard and Ore Handling', jobs: ['Freight', 'Mining', 'Scrapping'] },
  'breakwater-bond': { title: 'Multi-Port Dispatch', jobs: ['Freight', 'Emergency Delivery', 'Passenger'] }
};
