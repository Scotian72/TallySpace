export const TASK_FLEET_RULES = {
  groupLimit: 5,
  shipsPerGroup: 5,
  basicHullLimit: 4,
  charterPrice: 65000,
  charterReputation: 40
};

export const operatorHullLimit = (chartered) => chartered
  ? TASK_FLEET_RULES.groupLimit * TASK_FLEET_RULES.shipsPerGroup : TASK_FLEET_RULES.basicHullLimit;

export const COMMAND_AUTHORITY = {
  approval: { label: 'Ask before taking work', description: 'The captain finds suitable offers. You choose which job to take.' },
  sector: { label: 'Work within one sector', description: 'The captain takes suitable work in the assigned sector.' },
  independent: { label: 'Work across licensed sectors', description: 'The captain takes suitable work throughout the licensed network.' }
};

export const DISPATCH_MODES = {
  hold: 'Hold at destination',
  port: 'Work from this port',
  sector: 'Find work in this sector',
  roam: 'Find work across the network'
};

export const BATTLE_POLICIES = {
  avoid: { label: 'Break contact', note: 'Disengage early and preserve the ships.' },
  protect: { label: 'Protect the convoy', note: 'Screen cargo and withdraw if the formation cannot hold.' },
  engage: { label: 'Stand and fight', note: 'Commit armed ships until the commander is forced to withdraw.' }
};

export const REMOTE_SHIP_ORDERS = {
  doctrine: 'Follow fleet order', hold: 'Hold formation', evade: 'Evade', screen: 'Screen freight', fire: 'Fire on hull', guns: 'Suppress weapons', drive: 'Disable drive'
};

export const FLEET_DISPATCH_MODES = { ...DISPATCH_MODES, patrol: 'Patrol this sector' };
export const PATROL_RESPONSE = { ask: 'Ask me first', auto: 'Answer nearby calls' };

export const REMOTE_FIGHT_RULES = { rounds: 4, reports: 6 };

export const CAPTAIN_SPENDING_LIMITS = [0, 1000, 2500, 5000, 10000];

export const PAY_GRADES = {
  crew: 'Crew',
  officer: 'Officers',
  pilot: 'Pilots',
  captain: 'Captains',
  commander: 'Fleet commanders'
};

export const MAX_DAILY_PAY_RATE = 2500;

export const FLEET_RELIEF_RULES = {
  responseDays: 5,
  tenderDays: 1,
  callout: 1500,
  overdueCallout: 3800,
  fuelMarkup: 3,
  fuelDays: 3,
  cooldown: 14
};

export const SHIP_RECOVERY_RULES = {
  coolOffDays: 45,
  moveEveryDays: 5,
  reportsEveryDays: 4,
  captainDays: 55,
  trustLimit: 15,
  loyaltyLimit: 35,
  moraleLimit: 35,
  securityLimit: 55,
  theftChance: 24,
  reportFee: 650,
  seizureFee: 2400,
  maxActive: 4,
  maxHistory: 12
};

export const FLEET_JOBS = {
  convoy: { name: 'Bulk freight convoy', type: 'Freight', payout: 18000, cargo: 160, escorts: 1 },
  patrol: { name: 'Contract patrol', type: 'Escort', payout: 15500, escorts: 2 },
  survey: { name: 'Deep survey', type: 'Survey', payout: 17200, sensorShips: 2 },
  science: { name: 'Field research', type: 'Survey', payout: 19600, sensorShips: 2, lab: true },
  relief: { name: 'Rescue and repair patrol', type: 'Emergency Delivery', payout: 18200, support: true, cargo: 50 },
  raid: { name: 'Pirate raid', type: 'Piracy', payout: 26500, escorts: 2, cargo: 70 }
};
