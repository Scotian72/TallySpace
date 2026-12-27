// A regional works contract belongs to one dock. Ports without a public
// construction yard have a repair slip, but cannot take new hull orders.
export const WORKS = {
  'arclight-yard': 'arclight-yard',
  copperhead: 'halvorsen-deep', 'halvorsen-deep': 'halvorsen-deep',
  'tern-kilns': 'bellows-station', 'furnace-nine': 'bellows-station',
  'wet-dock': 'wet-dock', 'debris-court': 'lens-harbour',
  'vigil-foundry': 'vigil-foundry', 'basalt-reaches-rill': 'basalt-reaches-anvil',
  'mirror-basin-lip': 'mirror-basin-lip', 'anchor-fens-rush': 'anchor-fens-fender',
  'winter-span-hearth': 'winter-span-hearth', 'iron-choir-mouth': 'iron-choir-keel',
  'gloam-tract-lee': 'gloam-tract-lee', 'brine-march-baffle': 'brine-march-listen',
  'vane-chain-press': 'vane-chain-keel'
};
export const INDUSTRY = {
  week: 7, input: 2, buffer: 24, racks: 16, fabrication: 12,
  reserved: 2, extraJobs: 10, localLot: 8, localPrice: 118,
  kitsPerDaySaved: 3, maxDaysSaved: 3, reserveWeeks: 2
};
