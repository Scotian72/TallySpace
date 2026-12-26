export const RECOVERY_TERMS = {
  noticeDays: 2,
  cureInstallments: 2,
  surrenderShare: 0.85,
  payrollShare: 0.20,
  releaseDays: 3,
  bribeHeat: 12,
  shadowCycleDays: 5
};

export const RECOVERY_PORTS = {
  'new-canaan': { counter: 'Canaan Mutual recovery desk', bribe: 0 },
  'arclight-yard': { counter: 'Arclight bonded repair docks', bribe: 1800 },
  'kejik-gate': { counter: 'Kejik commercial customs', bribe: 2400 },
  'halvorsen-deep': { counter: 'Halvorsen bonded shipyard', bribe: 2200 },
  'lantern-gate': { counter: 'Lantern trade registry', bribe: 2600 }
};

export const SHADOW_PORTS = {
  'hollow-drift': { broker: 'The Second Shift', to: 'blackline-expanse', cargo: 'unregistered pump seals' },
  'blackline-expanse': { broker: 'Raft Exchange', to: 'hollow-drift', cargo: 'untaxed emergency filters' },
  'pale-reef': { broker: 'Reef Night Desk', to: 'wrens-edge', cargo: 'unmarked clinic supplies' },
  'wrens-edge': { broker: 'Wren Salvage Exchange', to: 'pale-reef', cargo: 'unregistered salvage drives' },
  'ember-wells': { broker: 'The Last Hoist', to: 'slag-hook', cargo: 'bonded cutting packs' },
  'slag-hook': { broker: 'Hook Back Office', to: 'ember-wells', cargo: 'off-book furnace controls' },
  'brine-march-flag': { broker: 'Drowned Flag Brokerage', to: 'brine-march-seam', cargo: 'undeclared spare drives' },
  'vane-chain-toll': { broker: 'Toll Ash Dock Office', to: 'vane-chain-flats', cargo: 'bonded restraint packs' },
  'breakwater-scuttle': { broker: 'Scuttle Berth Office', to: 'breakwater-hook', cargo: 'unfiled yard machinery' },
  'breakwater-hook': { broker: 'Trace Tugs Exchange', to: 'breakwater-scuttle', cargo: 'closed-registry transponders' }
};
