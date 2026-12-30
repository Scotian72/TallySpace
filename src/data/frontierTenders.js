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

export const PASSAGE = {
  drill:365, score:3, negotiationDays:7, discount:25,
  terms:{
    transit:{ label:'Short permit', days:14, fee:850, rep:0, premium:45, cover:0.35 },
    convoy:{ label:'Escorted pact', days:60, fee:3900, rep:25, premium:15, cover:0.85 }
  }
};
