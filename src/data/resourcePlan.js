// Claim-side contract mills take prepaid lots. Metal is freight, never cash.
export const MILL = { ore: 12, metal: 10, fee: 210, days: 3, storage: 60, lots: [1,2,3] };
export const STOCK_POLICIES = {
  market: { label: 'Trade normally', batches: 0 },
  workshop: { label: 'Protect two batches', batches: 2 },
  strategic: { label: 'Protect four batches', batches: 4 }
};
