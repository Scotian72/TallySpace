export const COMPANY_SITE = {
  port: 'cinder-anchorage',
  name: 'Kiln Anchorage',
  filingFee: 6500,
  work: [
    { name: 'Company depot', fee: 8500, days: 4, needs: { metals: 54, parts: 36 } },
    { name: 'Company station', fee: 16000, days: 8, needs: { metals: 90, parts: 56, food: 32 } },
    { name: 'Private shipyard', fee: 42000, days: 12, needs: { metals: 128, parts: 96, food: 48 } }
  ],
  suppliers: { metals: 'tern-kilns', parts: 'bellows-station', food: 'cinder-pipeside' },
  lot: 32,
  stationStaff: 72, yardStaff: 120, signing: 28,
  upkeep: 1550,
  yardUpkeep: 2600,
  stationStage: 2,
  cycle: 7
};
