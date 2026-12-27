export const crewArchetypes = [
  { name: 'Rookie Spacer', names: ['Juno Vale', 'Kade Orr', 'Mina Sol'], baseAttributes: { command: 45, navigation: 50, engineering: 45, tactical: 35, resolve: 48 }, wage: 110 },
  { name: 'Veteran Pilot', names: ['Mara Quinn', 'Dain Kess', 'Rhea Sol'], baseAttributes: { command: 72, navigation: 80, engineering: 50, tactical: 58, resolve: 70 }, wage: 225 },
  { name: 'Dockside Mechanic', names: ['Niko Hale', 'Tess Morrow', 'Priya Doss'], baseAttributes: { command: 42, navigation: 48, engineering: 82, tactical: 38, resolve: 62 }, wage: 170 },
  { name: 'Ex-Navy Officer', names: ['Jonah Pike', 'Yara Vonn', 'Calder Nix'], baseAttributes: { command: 78, navigation: 68, engineering: 55, tactical: 72, resolve: 80 }, wage: 250 },
  { name: 'Salvage Rat', names: ['Rook Ember', 'Vela Knott', 'Gib Fen'], baseAttributes: { command: 44, navigation: 56, engineering: 72, tactical: 46, resolve: 58 }, wage: 145 },
  { name: 'Corporate Clerk', names: ['Edda Prim', 'Lio Grant', 'Arin Voss'], baseAttributes: { command: 58, navigation: 52, engineering: 42, tactical: 36, resolve: 54 }, wage: 135 },
  { name: 'Frontier Medic', names: ['Sera Lyn', 'Omri Cade', 'Talin Reeve'], baseAttributes: { command: 50, navigation: 46, engineering: 58, tactical: 40, resolve: 76 }, wage: 160 },
  { name: 'Black Market Runner', names: ['Kira Moss', 'Davin Oort', 'Pax Dray'], baseAttributes: { command: 55, navigation: 74, engineering: 48, tactical: 52, resolve: 50 }, wage: 180 },
  { name: 'Gate Technician', names: ['Asha Vale', 'Noel Kest', 'Iven Ro'], baseAttributes: { command: 48, navigation: 70, engineering: 66, tactical: 44, resolve: 60 }, wage: 175 },
  { name: 'Security Contractor', names: ['Brant Cole', 'Nyx Arden', 'Kellan Brant'], baseAttributes: { command: 62, navigation: 50, engineering: 45, tactical: 82, resolve: 68 }, wage: 200 },
  { name: 'Boarding Marine', names: ['Iona Wren', 'Sol Voss', 'Tala Orr'], baseAttributes: { command: 60, navigation: 44, engineering: 54, tactical: 84, resolve: 79 }, wage: 218, role: 'tactical', localOnly: true },
  { name: 'Relief Coordinator', names: ['Mila Dyer', 'Ash Park', 'Rian Veras'], baseAttributes: { command: 77, navigation: 61, engineering: 53, tactical: 38, resolve: 81 }, wage: 195, localOnly: true },
  { name: 'Pressure Technician', names: ['Toma Shan', 'Nia Banks', 'Remy Holt'], baseAttributes: { command: 51, navigation: 52, engineering: 84, tactical: 41, resolve: 74 }, wage: 205, localOnly: true },
  { name: 'Convoy Gunnery Chief', names: ['Kai Del', 'Lea Basri', 'Osa Lane'], baseAttributes: { command: 63, navigation: 66, engineering: 53, tactical: 86, resolve: 72 }, wage: 232, role: 'tactical', localOnly: true },
  { name: 'Expedition Quartermaster', names: ['Iris Kwok', 'Sam Adeyemi', 'Cai Singh'], baseAttributes: { command: 73, navigation: 67, engineering: 64, tactical: 45, resolve: 70 }, wage: 183, localOnly: true },
  { name: 'Circuit Dispatcher', names: ['Bina Choudhury', 'Elio Hahn', 'Nell Ortiz'], baseAttributes: { command: 76, navigation: 72, engineering: 47, tactical: 41, resolve: 64 }, wage: 192, localOnly: true },
  { name: 'Hull Rigger', names: ['Aman Cho', 'Ina Mbaye', 'Nadia Ek'], baseAttributes: { command: 48, navigation: 65, engineering: 83, tactical: 55, resolve: 72 }, wage: 195, localOnly: true }
];

// A couple of working berths shape the local pool. The rest can be anyone.
export const PORT_RECRUITMENT = {
  'arclight-yard': ['Dockside Mechanic', 'Salvage Rat'],
  'hollow-drift': ['Salvage Rat', 'Security Contractor'],
  'kejik-gate': ['Ex-Navy Officer', 'Veteran Pilot', 'Boarding Marine'],
  'halvorsen-deep': ['Security Contractor', 'Boarding Marine'],
  'penny-ferry': ['Gate Technician', 'Frontier Medic'],
  'little-haven': ['Frontier Medic', 'Corporate Clerk'],
  'ember-wells': ['Salvage Rat', 'Dockside Mechanic'],
  'coldstock': ['Dockside Mechanic', 'Salvage Rat'],
  'ninefold-signal': ['Veteran Pilot', 'Gate Technician'],
  'last-survey': ['Veteran Pilot', 'Salvage Rat'],
  'loam-crown-graft': ['Frontier Medic', 'Corporate Clerk'],
  'basalt-reaches-anvil': ['Dockside Mechanic', 'Salvage Rat'],
  'mirror-basin-facet': ['Gate Technician', 'Veteran Pilot'],
  'anchor-fens-fender': ['Ex-Navy Officer', 'Security Contractor'],
  'signal-reach-breadboard': ['Dockside Mechanic', 'Gate Technician'],
  'winter-span-blanket': ['Frontier Medic', 'Veteran Pilot'],
  'juniper-sound-school': ['Veteran Pilot', 'Rookie Spacer'],
  'iron-choir-keel': ['Salvage Rat', 'Dockside Mechanic'],
  'gloam-tract-eye': ['Gate Technician', 'Salvage Rat'],
  'blue-terminus-bridge': ['Dockside Mechanic', 'Ex-Navy Officer'],
  'brine-march-lock': ['Expedition Quartermaster', 'Gate Technician'],
  'brine-march-tide': ['Relief Coordinator', 'Frontier Medic'],
  'brine-march-seam': ['Pressure Technician', 'Salvage Rat'],
  'brine-march-listen': ['Expedition Quartermaster', 'Relief Coordinator'],
  'brine-march-flag': ['Convoy Gunnery Chief', 'Black Market Runner'],
  'vane-chain-keel': ['Pressure Technician', 'Convoy Gunnery Chief'],
  'vane-chain-mercy': ['Relief Coordinator', 'Expedition Quartermaster'],
  'vane-chain-toll': ['Black Market Runner', 'Convoy Gunnery Chief'],
  'breakwater-bond': ['Circuit Dispatcher', 'Gate Technician'],
  'breakwater-kettle': ['Hull Rigger', 'Pressure Technician'],
  'breakwater-hook': ['Hull Rigger', 'Salvage Rat'],
  'breakwater-truce': ['Relief Coordinator', 'Frontier Medic'],
  'breakwater-barge': ['Expedition Quartermaster', 'Circuit Dispatcher'],
  'breakwater-scuttle': ['Black Market Runner', 'Convoy Gunnery Chief']
};

export const SURVIVOR_PROFILES = {
  raid: { vessel: 'raided freighter', professions: ['Salvage Rat', 'Veteran Pilot', 'Dockside Mechanic'], boundary: 'civilian' },
  belt: { vessel: 'ore tender', professions: ['Salvage Rat', 'Dockside Mechanic'], boundary: 'civilian' },
  wrecks: { vessel: 'salvage tug', professions: ['Salvage Rat', 'Dockside Mechanic'], boundary: 'civilian' },
  ice: { vessel: 'water tanker', professions: ['Dockside Mechanic', 'Veteran Pilot'], boundary: 'legal' },
  traffic: { vessel: 'passenger tender', professions: ['Frontier Medic', 'Gate Technician'], boundary: 'legal' },
  deep: { vessel: 'survey cutter', professions: ['Veteran Pilot', 'Gate Technician'], boundary: 'civilian' }
};

export const SURVIVOR_TERMS = {
  civilian: 'Civilian work only. Will defend the ship, but refuses escort, bounty hunting and illicit contracts.',
  legal: 'Licensed jobs only. Refuses illicit contracts.'
};

export const SURVIVOR_BERTH_DAYS = 14;
