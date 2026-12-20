export const FRONTIER_TENDERS = {
  goods: ['food', 'water', 'medicine', 'parts', 'metals'],
  lots: [6, 12, 24],
  maxOpen: 3,
  history: 10,
  openDays: 12,
  funds: [5000, 15000],
  maxBudget: 150000,
  pickupDays: 5,
  overdueDays: 16,
  bidders: [
    { speed: 1.18, fee: 0.86, protection: 0.2 },
    { speed: 1, fee: 1, protection: 0.5 },
    { speed: 0.88, fee: 1.27, protection: 0.78 }
  ]
};
