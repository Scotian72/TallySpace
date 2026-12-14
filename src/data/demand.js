export const DEMAND_ROUTES = [
  { id: 'vesta', from: 'new-canaan', to: 'vesta-ring', good: 'parts', qty: 40, draw: 4,
    starts: 4, broker: 'Vesta Farm Cooperative', carrier: 'Marrow Line', base: 8000, reserve: 28000, incomePerUnit: 315, produce: 5 },
  { id: 'pilgrim', from: 'little-haven', to: 'penny-ferry', good: 'medicine', qty: 28, draw: 3,
    starts: 18, broker: 'Penny Ferry Aid Station', carrier: 'Pilgrim Ferry Cooperative', base: 8600, reserve: 26000, incomePerUnit: 470, produce: 4 },
  { id: 'longward', from: 'coldstock', to: 'ninefold-signal', good: 'food', qty: 42, draw: 4,
    starts: 25, broker: 'Ninefold Relay Office', carrier: 'Longward Provisioners', base: 7200, reserve: 23000, incomePerUnit: 245, produce: 5 },
  { id: 'tessara', from: 'tessara-ring', to: 'reed-chambers', good: 'parts', qty: 36, draw: 4,
    starts: 24, broker: 'Reed Chambers Clinic', carrier: 'Reed Cartage', base: 9200, chart: 'tessaran-roads', reserve: 30000, incomePerUnit: 375, produce: 5 }
];

export const DEMAND_RULES = {
  reorder: 54, lowDays: 2, offerDays: 6, priorityDays: 2, priorityRep: 40, priorityStanding: 65,
  delayLimit: 6, retryDays: 3, escortAt: 50, protectionRequired: 62,
  localPurchasesReserve: 1200, carrierOpeningCash: 9500, carrierDeposit: 0.2
};
