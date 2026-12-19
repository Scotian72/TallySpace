export const CINDER_CHAIN = {
  region: 'cinder-belt',
  name: 'Cinder Belt supply chain',
  client: 'Bellows Yard Cooperative',
  carrier: 'Windlass Freight',
  oreUnits: 48,
  orePerPlate: 2,
  partsPerPlate: 2,
  smeltDays: 2,
  offerDays: 7,
  deliveryGrace: 2,
  blockedPickupDays: 5,
  restDays: 9,
  lateFee: 900,
  oreRoute: { name: 'Cinder Ore Run', pay: 24000 },
  legs: {
    ore: { from: 'ember-wells', to: 'tern-kilns', cargo: 'ore', pay: 5600, risk: 18 },
    plates: { from: 'tern-kilns', to: 'bellows-station', cargo: 'rolled plates', pay: 6400, risk: 12 }
  }
};
