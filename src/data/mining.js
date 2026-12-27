// Prospect coordinates are charted from the named port. Reserves are measured
// in units of assayed concentrate, the cargo that actually arrives at the works.
const field = (name, port, refinery, reserve, grade, hazard) => ({ name, port, refinery, reserve, grade, hazard });

export const ORE_FIELDS = {
  carrow: field('Carrow Tailings', 'hollow-drift', 'arclight-yard', 480, 53, 43),
  blackline: field('Blackline Nickel Pocket', 'blackline-expanse', 'arclight-yard', 760, 67, 67),
  wrens: field('Wren’s Iron Shoal', 'wrens-edge', 'copperhead', 840, 65, 66),
  reef: field('Pale Reef Ferrite Vein', 'pale-reef', 'halvorsen-deep', 950, 69, 52),
  ember: field('Ember Face', 'ember-wells', 'tern-kilns', 1200, 76, 54),
  hook: field('Hook Dark Nodules', 'slag-hook', 'furnace-nine', 940, 82, 68),
  cinders: field('Rolling Cinders', 'ember-wells', 'furnace-nine', 1500, 60, 61),
  charter: field('Tamarack Iron Lace', 'tamarack-station', 'wet-dock', 980, 64, 43),
  glass: field('Prism Anchorage Nickel Dust', 'prism-anchorage', 'debris-court', 1050, 72, 57),
  verge: field('Stonefall Nickel Ridge', 'tally-of-stone', 'vigil-foundry', 1880, 84, 73),
  basalt: field('Ash Sill Ore Shelf', 'basalt-reaches-ash', 'basalt-reaches-rill', 1960, 80, 59),
  mirror: field('Veil Ferrite Vein', 'mirror-basin-veil', 'mirror-basin-lip', 1350, 74, 51),
  fens: field('Sink Anchor Nodules', 'anchor-fens-sink', 'anchor-fens-rush', 1420, 77, 71),
  winter: field('Cut Glacier Iron', 'winter-span-cut', 'winter-span-hearth', 1600, 67, 52),
  choir: field('Horn Seam', 'iron-choir-horn', 'iron-choir-mouth', 2200, 86, 63),
  gloam: field('Night Key Nickel', 'gloam-tract-key', 'gloam-tract-lee', 1750, 79, 66),
  saltglass: field('Glass Salt Ferrite', 'brine-march-seam', 'brine-march-baffle', 1640, 78, 56),
  vane: field('Rattle Flats Nodules', 'vane-chain-flats', 'vane-chain-press', 2150, 85, 74),
};

// Local works turn the purchased concentrate into stock that can be traded.
// Orders are the factory buying limit. Fitted kits restore purchasing cash.
const works = (bin, smelt, cash, orders, product = 'metals') => ({ bin, smelt, cash, orders, product });
export const ORE_REFINERIES = {
  'arclight-yard': works(148, 10, 25000, 105000),
  copperhead: works(160, 10, 26000, 120000),
  'halvorsen-deep': works(216, 18, 42000, 195000),
  'tern-kilns': works(240, 20, 42000, 235000),
  'furnace-nine': works(208, 18, 39000, 185000),
  'wet-dock': works(188, 14, 35000, 160000, 'parts'),
  'debris-court': works(172, 14, 30000, 148000),
  'vigil-foundry': works(240, 20, 43000, 215000),
  'basalt-reaches-rill': works(224, 18, 39000, 218000),
  'mirror-basin-lip': works(184, 14, 34500, 175000, 'parts'),
  'anchor-fens-rush': works(200, 16, 35000, 189000),
  'winter-span-hearth': works(188, 14, 36000, 180000, 'parts'),
  'iron-choir-mouth': works(264, 22, 47000, 255000),
  'gloam-tract-lee': works(204, 16, 37500, 202000),
  'brine-march-baffle': works(208, 16, 37000, 192000, 'parts'),
  'vane-chain-press': works(238, 19, 41000, 227000),
};

export const MINE_POLICIES = {
  fixed: 'Fixed buyer',
  review: 'Ask before changing',
  switch: 'Switch buyers',
  flex: 'Switch or take local work'
};
export const MINE_MARGINS = [0, 100, 250, 500, 1000];
export const MINE_EXPOSURE = [25, 40, 60, 100];

export const MINING_RULES = {
  scanFuel: 4,
  sensorFloor: 55,
  scanDays: 1,
  shiftDays: 2,
  shiftCost: 525,
  yardLimit: 180,
  loadedDelay: 1,
  escortDispatch: 285,
  escortCrewPerDay: 145,
  escortFuelPerDay: 2,
  escortRiskRate: 8,
  escortMargin: 0.18,
  escortQuoteStep: 25,
  orePerProduct: 2,
  processCost: 20,
  orderValue: 345,
  maxReceipts: 6,
};
