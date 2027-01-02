// A power's industrial arm has its own treasury. It never draws on the
// accounts that underwrite private freight contracts or a company's loans.
const sector = (home, trade, cargo, cash, ships, output, specialty) =>
  ({ home, trade, cargo, cash, ships, output, specialty });

export const INDUSTRIES = {
  union: sector('arclight-yard', 'Naval construction', 'parts', 425000, 4, 18, 'cargo'),
  consortium: sector('halvorsen-deep', 'Mining and smelting', 'metals', 360000, 3, 40, 'cargo'),
  freeholds: sector('hollow-drift', 'Agriculture', 'food', 248000, 2, 30, 'cargo'),
  orthean: sector('vigil-foundry', 'Patrol command', 'parts', 395000, 4, 18, 'scout'),
  tessaran: sector('mooring-nine', 'Deep survey', 'metals', 315000, 3, 24, 'scout'),
  breakwater: sector('breakwater-bond', 'Relief shipping', 'food', 275000, 2, 24, 'cargo'),
  'keel-syndic': sector('breakwater-hook', 'Ship breaking', 'parts', 207000, 2, 22, 'cargo')
};
export const POLICY = {
  period: 28, lot: 12, pactAt: 65, lapseAt: 45, orderAt: 55,
  floor: 50000, ships: 7, transit: 6, smelt: 3, dispatch: 2200,
  outlay: 156000, settlementDays: 84, attack: 18500, truce: 12500,
  cover: { allied: 2600, standard: 4200, launch: 1800, stock: 6, travel: 3 },
  armistice: 180, inventory: 160, dockCapacity: 36
};

export const SURVEY_FUND = {
  start: 28*32+1, transit: 28*3, filing: 112, interval: 28*23, retry: 28*6,
  cost: 16500, stock: 12, price: 1800, allied: 900
};

// Costs are per 28-day industrial round. The original concession price
// includes a landing party, provisions and one period of contingency stock.
export const CONCESSION = {
  goods: ['food','water','medicine','parts'],
  landing: {food:8, water:8, medicine:2, parts:4},
  residents:200, workers:48, baseStaff:8, floor:6, wage:145,
  upkeep:1300, hiring:260, relief:550, cooling:6, population:18,
  // Established powers have limited relief on their home operating costs.
  // They still owe the full cost of every frontier payroll and shipment.
  charters:{union:12,consortium:8,orthean:12}, rebate:4000
};
