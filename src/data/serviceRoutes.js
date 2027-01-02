export const SERVICE_ROUTE = {
  name: 'Arclight Supply Run',
  client: 'New Canaan Dock Cooperative',
  ports: ['new-canaan', 'arclight-yard'],
  cargo: ['sealed medical and life-support supplies', 'refurbished pumps and empty coolant racks'],
  minimumReputation: 32,
  trialWindow: 8,
  trialsAgainstIncumbent: 4,
  trialsOnOpenRoute: 2,
  trialReliability: 80,
  packetTrials: 3,
  packetReliability: 70,
  trialRequestDays: 3,
  mobilisationDays: 8,
  interval: 4,
  sailings: 10,
  onTimeTarget: 6,
  departureGrace: 1,
  retryDays: 12,
  standbyBooking: 300,
  standbySailing: 700,
  missedCredit: 1400,
  missedStanding: -2,
  lateCredit: 600,
  withdrawalFee: 3200,
  firstTermBonus: 8000,
  careerScore: 80
};

export const BID_TERMS = {
  discount: { label: 'Discount freight', rate: 5000, transit: 3, edge: 26 },
  standard: { label: 'Standard service', rate: 6250, transit: 3, edge: 13 },
  priority: { label: 'Priority service', rate: 7250, transit: 1, edge: 24 },
  packet: { label: 'Medical packet service', rate: 3800, transit: 3, edge: 23, cargoUnits: 18, type: 'Emergency Delivery' }
};

export const isCorridorTrial = (contract) => ['Freight', 'Emergency Delivery'].includes(contract.type)
  && SERVICE_ROUTE.ports.includes(contract.origin) && SERVICE_ROUTE.ports.includes(contract.destination)
  && contract.origin !== contract.destination && typeof contract.id === 'string' && !contract.id.startsWith('SR-');
