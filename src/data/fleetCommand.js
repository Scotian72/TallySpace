export const TASK_FLEET_RULES = {
  groupLimit: 5,
  charterHullLimit: 25,
  basicFormationPoints: 6,
  charterFormationPoints: 12,
  basicHullLimit: 4,
  charterPrice: 65000,
  charterReputation: 40
};

export const operatorHullLimit = (chartered) => chartered
  ? TASK_FLEET_RULES.charterHullLimit : TASK_FLEET_RULES.basicHullLimit;

const commandPointsByFrame = { light: 1, ferry: 1, packet: 1, picket: 1, tractor: 1, medium: 2, tender: 2, relief: 2, leeguard: 2,
  heavy: 2, bulk: 3, flight: 3, petrel: 2, cruiser: 3, line: 4, charter: 4, carrier: 3, 'old-cutter': 1, skiff: 1, flint: 1, gull: 1 };
export const hullCommandPoints = (ship) => commandPointsByFrame[ship?.design?.frame ?? ship?.templateId] ?? 2;

export const COMMAND_MANDATES = {
  ask: { label: 'Ask first', detail: 'Request clearance for new jobs and distress diversions.' },
  limits: { label: 'Within limits', detail: 'Work in the assigned sector and take distress diversions of up to two days within your limits.' },
  discretion: { label: 'Discretion', detail: 'Choose work across licensed sectors when ordered to roam, and answer local distress calls that fit the deadline and your limits.' }
};
export const COMMAND_RISK_LIMITS = [30, 45, 60, 75, 90];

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

export const PUBLIC_DISTRESS = {
  initialDelay: [2, 4], interval: [8, 12], responseDays: { raiders: 5, drive: 6 }, reports: 12,
  securityPerRescue: 2.5, securityLimit: 12, securityFade: 0.08, portStanding: 5, sectorStanding: 2,
  names: ['Salt Finch', 'Morning Weir', 'Common Thread', 'Barge Light', 'Plover', 'Cairn Bell',
    'Low Lantern', 'Three Lines', 'Foundry Jack', 'Grey Mallow', 'Wayward Post', 'Silver Tern']
};

export const RESCUE_DUTIES = {
  tow: { label: 'Recovered the disabled ship', skill: 'engineering' },
  screen: { label: 'Screened the civilian ship', skill: 'tactical' },
  guard: { label: 'Guarded the recovery', skill: 'tactical' },
  standby: { label: 'Stood by to recover survivors', skill: 'engineering' }
};

export const REMOTE_FIGHT_RULES = { rounds: 4, reports: 6 };

export const FLEET_LOSS_POLICIES = { continue: 'Keep working', review: 'Hold after two consecutive losses' };

export const CAPTAIN_SPENDING_LIMITS = [0, 1000, 2500, 5000, 10000, 20000];
export const TRAINING_ODDS_FLOORS = [70, 80, 90];
export const DEFAULT_TRAINING_ODDS = 80;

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
