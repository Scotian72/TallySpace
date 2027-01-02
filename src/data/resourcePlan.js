// Claim-side contract mills take prepaid lots. Metal is freight, never cash.
export const MILL = { ore: 12, metal: 10, fee: 210, days: 3, storage: 60, lots: [1,2,3] };
// Depot safety stock. Maintenance, defence and the surface shuttle may draw on it.
export const ESSENTIALS = { food: 18, water: 16, medicine: 5, parts: 12, metals: 10, fuel: 12 };
export const STOCK_POLICIES = {
  market: { label: 'Trade normally', batches: 0 },
  workshop: { label: 'Protect two batches', batches: 2 },
  strategic: { label: 'Protect four batches', batches: 4 }
};
