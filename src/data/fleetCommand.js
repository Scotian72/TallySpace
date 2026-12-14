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

export const FLEET_JOBS = {
  convoy: { name: 'Bulk freight convoy', type: 'Freight', payout: 18000, cargo: 160, escorts: 1 },
  patrol: { name: 'Contract patrol', type: 'Escort', payout: 15500, escorts: 2 },
  survey: { name: 'Deep survey', type: 'Survey', payout: 17200, sensorShips: 2 }
};
