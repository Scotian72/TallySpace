// The first expedition beyond maintained routes. These are orbital approach
// points with no regular services or contract boards.
export const ASHFALL = {
  region: 'ashfall-verge', crossing: 'ashfall-bearing', staging: 'far-berth', entry: 'ashfall-echo',
  wreck: 'ashfall-wreck', spring: 'ashfall-spring', shelf: 'ashfall-shelf',
  packedDays: 16, returnBuffer: 2, reserveFuel: 16, fuelPerBerth: 4,
  repairParts: 2, repairPoints: 10, salvageUnits: 28, towFee: 14000
};

export const ASHFALL_SITES = {
  [ASHFALL.spring]: {
    name: 'Stillwater Moon',
    report: 'The rim shields a broad bench from debris. Buried ice will support a depot. The ascent is steep and the windows for landing are short.'
  },
  [ASHFALL.shelf]: {
    name: 'Rook Shelf',
    report: 'A stable rock shelf takes an easy approach and has workable nickel. No potable ice was detected. A base here would depend on regular water shipments.'
  }
};

export const ASHFALL_RIVALS = ['Oxbow Salvage', 'Ravel Recovery', 'Last Watch Expedition'];
