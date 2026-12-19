export const RESTRICTED_FITTINGS = {
  'tideglass-receiver': {
    name: 'Tideglass Passive Array', family: 'Sensors', tier: 2, price: 21500, yard: 'kejik-gate', fieldInstall: true,
    seller: 'Kejik Survey Office', standing: 60, faction: 'union', clearance: 55,
    replaces: ['sensor-suite'], black: { port: 'blackline-expanse', price: 32000, heat: 13 },
    effects: { scan: 24, success_Survey: 13, success_Scouting: 8, eventCheck: 4 },
    blurb: 'Passive imaging for survey and scouting. Replaces the standard Sensor Suite.',
  },
  'halvorsen-recovery-rig': {
    name: 'Halvorsen Recovery Rig', family: 'Extraction', tier: 2, price: 28500, yard: 'halvorsen-deep',
    seller: 'Halvorsen Industrial Works', standing: 59, faction: 'consortium', clearance: 56,
    replaces: ['mining-rig'], capabilities: ['mining-rig'], black: { port: 'wrens-edge', price: 42800, heat: 15 },
    effects: { success_Mining: 9, success_Prospecting: 6, wearMult: 0.94 },
    blurb: 'Certified cutting and assay tools. Qualifies a hull for mining contracts and replaces the basic Mining Rig.',
  },
  'exchange-closed-cycle': {
    name: 'Exchange Closed-cycle Plant', family: 'Engineering', tier: 3, price: 39500, yard: 'tessara-ring', fieldInstall: true,
    seller: 'Tessaran Exchange Boiler Guild', standing: 68, faction: 'tessaran', clearance: 72,
    replaces: ['engine-tune', 'longward-baffles'], black: { port: 'hollow-drift', price: 59500, heat: 20 },
    effects: { fuelUseMult: 0.78, repairCostMult: 0.88, wearMult: 0.88 },
    blurb: 'Recovers reaction mass and stabilizes the drive. Replaces engine tunes and Longward baffles.',
  },
};

export const SHADOW_FITTING_RESTOCK = 21;
