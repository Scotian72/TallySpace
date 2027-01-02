export const FREIGHT_SEASONS = [
  { name: 'Restocking', quantity: 1, fee: 1, draw: 0 },
  { name: 'Peak dispatch', quantity: 1.4, fee: 1.17, draw: 1 },
  { name: 'Maintenance lull', quantity: 0.75, fee: 0.86, draw: -1 },
  { name: 'End-of-year reserve', quantity: 1.15, fee: 1.1, draw: 0 }
];

export function freightSeason(day, offset = 0) {
  return FREIGHT_SEASONS[Math.floor(((day - 1 + offset) % 365) * 4 / 365)];
}

const circuit = (id, name, ports, cargo, offset, budget = 46000) => ({ id, name, ports, cargo, offset, budget });

// Each port hands off the next customer's cargo. The final consignment earns
// a separate freight payment back at the first port.
export const FREIGHT_CIRCUITS = [
  circuit('reach-clinics', 'Reach Clinic Stores', ['new-canaan', 'vesta-ring', 'hollow-drift', 'arclight-yard'],
    [['medicine', 15, 5600], ['food', 22, 5950], ['salvage', 14, 5900], ['parts', 18, 5350]], 30, 55000),
  circuit('drift-spares', 'Drift Spares Circuit', ['kejik-gate', 'hollow-drift', 'blackline-expanse'],
    [['parts', 16, 4100], ['salvage', 12, 4600], ['metals', 18, 3950]], 0),
  circuit('reef-foundries', 'Reef Foundry Exchange', ['halvorsen-deep', 'copperhead', 'pale-reef'],
    [['ore', 25, 5500], ['parts', 17, 5150], ['food', 19, 4850]], 46),
  circuit('pilgrim-provisions', 'Pilgrim Cold Stores', ['little-haven', 'penny-ferry', 'mercy-relay'],
    [['medicine', 12, 4900], ['food', 23, 5000], ['water', 16, 4250]], 180),
  circuit('kiln-stores', 'Kiln Stores Exchange', ['tern-kilns', 'bellows-station', 'furnace-nine'],
    [['metals', 28, 6150], ['parts', 19, 5725], ['food', 23, 5450]], 18, 52000),
  circuit('glass-labs', 'Glasswake Instrument Relay', ['lens-harbour', 'prism-anchorage', 'fault-bell'],
    [['parts', 16, 5400], ['food', 20, 5450], ['salvage', 15, 5700]], 90),
  circuit('longward-heat', 'Longward Winter Stores', ['coldstock', 'ninefold-signal', 'far-berth'],
    [['food', 26, 6100], ['parts', 20, 6000], ['water', 24, 5900]], 205, 50000),
  circuit('exchange-manifest', 'Exchange Medical Loop', ['tessara-ring', 'reed-chambers', 'blue-escrow'],
    [['parts', 18, 5750], ['medicine', 14, 5700], ['food', 22, 5520]], 260),
  circuit('choir-plate', 'Choir Plate and Stores', ['iron-choir-brace', 'iron-choir-choir', 'iron-choir-horn'],
    [['metals', 19, 6300], ['water', 24, 6400], ['ore', 28, 6400]], 145, 53000),
  circuit('breakwater-relief', 'Breakwater Mutual Freight', ['breakwater-bond', 'breakwater-kettle', 'breakwater-truce'],
    [['parts', 23, 5950], ['water', 26, 5250], ['medicine', 14, 6350]], 124, 50000)
];
