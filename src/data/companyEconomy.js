// Operating divisions outside the scheduled carrier network.
export const COMPANY_SCALE = {
  local: { opening: 42000, clients: 7800, overhead: 4850, capacity: 2 },
  regional: { opening: 64500, clients: 10400, overhead: 6500, capacity: 3 },
  interregional: { opening: 86000, clients: 12800, overhead: 8250, capacity: 4 }
};
export const BUSINESS = {
  week: 7, serviceAt: 70, suspendAt: 95, contractor: 1120,
  build: 24500, construction: 28, liquidation: 9800, reserve: 16000,
  oreRate: 36, oreLimit: 180, demand: [120, 110, 95, 75, 50, 45, 85, 115]
};
