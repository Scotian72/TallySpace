import { OUTER_DEMAND_CONNECTIONS, OUTER_DEMAND_ROUTES } from './outerDemand.js';

export const PIVOT_SUPPLY = {
  id: 'pivot', from: 'slag-hook', to: 'veil-pivot', good: 'parts', qty: 32, draw: 3, starts: 1,
  chart: 'cinder-veil', broker: 'Pivot Research Station', carrier: 'Veil Relay Freight',
  reliefCarrier: 'Red Winch Recovery', entrant: 'Hearthline Logistics', carrierTiers: ['regional', 'local', 'interregional'],
  base: 14200, reserve: 46000, incomePerUnit: 430, produce: 4,
  frontier: { setupDays: 3, startingStock: 14, reorder: 24, researchFund: 154800, escortPremium: 3200, escortProvider: 'replacement', carrierCash: [17200, 11800, 20500] }
};

export const DEMAND_ROUTES = [
  { id: 'vesta', from: 'new-canaan', to: 'vesta-ring', good: 'parts', qty: 40, draw: 4,
    starts: 4, broker: 'Vesta Farm Cooperative', carrier: 'Marrow Line', reliefCarrier: 'Vesta Freight Cooperative', entrant: 'Keelbridge Freight', carrierTiers: ['regional', 'local', 'interregional'], base: 8000, reserve: 28000, incomePerUnit: 315, produce: 5 },
  { id: 'pilgrim', from: 'little-haven', to: 'penny-ferry', good: 'medicine', qty: 28, draw: 3,
    starts: 18, broker: 'Penny Ferry Aid Station', carrier: 'Pilgrim Ferry Cooperative', reliefCarrier: 'Mercy Medical Freight', entrant: 'Haven Cold Lock Cartage', carrierTiers: ['regional', 'interregional', 'local'], base: 8600, reserve: 26000, incomePerUnit: 470, produce: 4 },
  { id: 'longward', from: 'coldstock', to: 'ninefold-signal', good: 'food', qty: 42, draw: 4,
    starts: 25, broker: 'Ninefold Relay Office', carrier: 'Longward Provisioners', reliefCarrier: 'Far Berth Carriers', entrant: 'Coldstock Ice Yards', carrierTiers: ['interregional', 'regional', 'local'], base: 7200, reserve: 23000, incomePerUnit: 245, produce: 5 },
  { id: 'tessara', from: 'tessara-ring', to: 'reed-chambers', good: 'parts', qty: 36, draw: 4,
    starts: 24, broker: 'Reed Chambers Clinic', carrier: 'Reed Cartage', reliefCarrier: 'Prism Cartage', entrant: 'Mooring Nine Couriers', carrierTiers: ['regional', 'interregional', 'local'], base: 9200, chart: 'tessaran-roads', reserve: 30000, incomePerUnit: 375, produce: 5 },
  ...OUTER_DEMAND_ROUTES,
  { id: 'kilnfood', from: 'cinder-pipeside', to: 'cinder-anchorage', good: 'food', qty: 36, draw: 4,
    starts: 15, broker: 'Anchorage Shift Kitchens', carrier: 'Pipe Garden Freight', reliefCarrier: 'Kiln Workboat Union',
    entrant: 'Sinter Line Foods', carrierTiers: ['local', 'regional', 'interregional'],
    base: 7400, reserve: 26000, incomePerUnit: 238, produce: 5 },
  { id: 'charore', from: 'cinder-charfield', to: 'furnace-nine', good: 'ore', qty: 48, draw: 5,
    starts: 20, broker: 'Furnace Nine Feed Office', carrier: 'Charfield Cutters', reliefCarrier: 'Gritwake Haulage',
    entrant: 'Belt Smelter Logistics', carrierTiers: ['local', 'regional', 'interregional'],
    base: 8400, reserve: 32000, incomePerUnit: 225, produce: 6 },
  PIVOT_SUPPLY
];

// Independent industrial orders concentrated around Tin Horn. These run on a
// shorter procurement window because the port budgets for daily throughput.
const hornOrder = (id, from, to, good, broker, carrier, reliefCarrier, entrant, base) =>
  ({ id, from: 'iron-choir-' + from, to: 'iron-choir-' + to, good, broker, carrier, reliefCarrier, entrant,
    base, qty: 48, draw: 10, produce: 12, starts: 35, reserve: 65000, incomePerUnit: 410,
    carrierTiers: ['interregional', 'regional', 'local'], service: { offerDays: id === 'hornbreaker' ? 3 : 2, retryDays: 1 },
    ...(id === 'hornwater' ? { bondedEscort: 'replacement' } : {}) });

DEMAND_ROUTES.push(
  hornOrder('hornore', 'horn', 'mouth', 'ore', 'Choir Mouth Smelter', 'Tongue Furnace Haulage', 'Choir Mouth Bulk', 'Horn Pit Cartage', 17300),
  hornOrder('hornplate', 'horn', 'brace', 'metals', 'Brace Plate Exchange', 'Brace Plate Carrier', 'Brace Assembly Tugs', 'Soften Steel Freight', 15500),
  hornOrder('hornwater', 'choir', 'horn', 'water', 'Tin Horn Pump Cooperative', 'Redoubt Tank Service', 'Redoubt Convoy Watch', 'Tin Horn Tankers', 16500),
  hornOrder('hornbreaker', 'horn', 'chord', 'metals', 'Last Chord Breaker Board', 'Last Chord Plate Line', 'Breaker Bench Tugs', 'Chord Plate Mutual', 16200)
);

// Each receiver sells a byproduct or local export to the next lane's supplier.
export const DEMAND_CONNECTIONS = {
  pilgrim: { source: 'vesta', good: 'food', use: 'Hospital rations free up clinic staff to pack medical stock.' },
  longward: { source: 'pilgrim', good: 'water', use: 'Ferry water keeps Coldstock’s food vats running during ice cuts.' },
  tessara: { source: 'longward', good: 'salvage', use: 'Recovered electronics go into the Ring’s refurbished parts.' },
  vesta: { source: 'tessara', good: 'food', use: 'Reed protein supplies the extra shift at Canaan’s parts works.' },
  ...OUTER_DEMAND_CONNECTIONS,
  kilnfood: { source: 'charore', good: 'metals', use: 'Furnace plates line replacement grow beds at Pipeside.' },
  charore: { source: 'kilnfood', good: 'water', use: 'Anchorage reclaimed water cools the ore screens at Charfield.' }
};

export const DEMAND_RULES = {
  reorder: 54, lowDays: 2, offerDays: 6, priorityDays: 2, priorityRep: 40, priorityStanding: 65,
  delayLimit: 6, retryDays: 3, escortAt: 50, protectionRequired: 62,
  localPurchasesReserve: 1200, carrierOpeningCash: 9500, carrierDeposit: 0.2
};

export const CARRIER_KEYS = ['primary', 'replacement', 'entrant'];

export const CARRIER_TIERS = {
  local: { label: 'Local operator', openingCash: 6800, freightBill: 800, cost: 0.86, rate: 0.91, risk: -5,
    expansion: { tier: 'regional', cost: 2500, cash: 9600, deliveries: 2 } },
  regional: { label: 'Regional firm', openingCash: 9500, freightBill: 1250, cost: 1, rate: 1, risk: 0,
    expansion: { tier: 'interregional', cost: 4800, cash: 15700, deliveries: 4 } },
  interregional: { label: 'Interregional firm', openingCash: 14800, freightBill: 2050, cost: 1.15, rate: 1.05, risk: 6 }
};

export const CARRIER_RULES = {
  reviewDays: 14, freightOverhead: 1250, escortOverhead: 420, tightCash: 6000, pivotCash: 4600, highRisk: 57,
  creditDays: 2, bidInterval: 18, bidWindow: 5, termDays: 28, bidRetry: 6, minimumRep: 28,
  recordLength: 8, establishedRecord: 6, troubledRecord: 4, vacantRecord: 3, serviceAdvantage: 15,
  requiredOnTime: 2, maximumMisses: 2
};

export const CARRIER_BIDS = {
  standard: { label: 'Match the freight rate', rate: 1 },
  discount: { label: '12% below the freight rate', rate: 0.88 }
};
