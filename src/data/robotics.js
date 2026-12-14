export const ROBOT_MODELS = {
  'rig-1': { name: 'Rig-1', tier: 'Utility', duty: 'Engineering', skill: 'engineering', assist: 3, cost: 4400, daily: 14, wear: 2, reputation: 0,
    patch: { points: 1, interval: 2 }, description: 'A repair crawler. Stabilizes one worn ship system every other day in flight.' },
  'rig-3': { name: 'Rig-3', tier: 'Industrial', duty: 'Engineering', skill: 'engineering', assist: 8, cost: 17900, daily: 42, wear: 1, reputation: 22,
    patch: { points: 2, interval: 1 }, description: 'A sealed damage-control unit. Makes stronger repairs every day in flight.' },
  'ward-1': { name: 'Ward-1', tier: 'Utility', duty: 'Security', skill: 'tactical', assist: 3, cost: 6800, daily: 19, wear: 2, reputation: 0,
    coverWear: 24, description: 'An access guard. It can take damage to shield a crew member from injury.' },
  'ward-3': { name: 'Ward-3', tier: 'Defense', duty: 'Security', skill: 'tactical', assist: 9, cost: 24800, daily: 55, wear: 1, reputation: 30,
    coverWear: 15, description: 'A reinforced guard. It shields crew repeatedly before it needs to stand down.' }
};

export const ROBOT_RULES = {
  inventoryLimit: 3, minimumCondition: 35, servicePerPoint: 35, fieldRepairLimit: 76,
  fieldRepairSystems: ['engines', 'lifeSupport', 'reactor', 'sensors']
};

export const ANDROID_PETITION = { port: 'arclight-yard', nextPort: 'new-canaan', days: 6, releaseCost: 4200 };

export const SPECIALISTS = [
  { id: 'sable', name: 'Sable Renn', port: 'new-canaan', identity: 'Android', pronouns: 'they', role: 'Security',
    attributes: { command: 45, navigation: 49, engineering: 51, tactical: 73 }, wage: 220,
    pitch: 'I used to inspect pressure doors at a refinery. I qualified for security on my own time. I want my name on the crew manifest.' },
  { id: 'lina', name: 'Lina Correia', port: 'arclight-yard', identity: 'Augmented human', pronouns: 'she', role: 'Engineer',
    attributes: { command: 47, navigation: 52, engineering: 76, tactical: 43 }, wage: 205,
    pitch: 'Two prosthetic hands and a yard licence. I can teach somebody else how to keep the old engines in trim.' },
  { id: 'nacre', name: 'Nacre Sen', port: 'arclight-yard', identity: 'Android', pronouns: 'she', role: 'Navigator',
    attributes: { command: 54, navigation: 74, engineering: 61, tactical: 40 }, wage: 215,
    pitch: 'I want one contract I can read, sign, and leave when it ends. If that’s what you’re offering, let’s talk.' }
];

export const specialistOf = (crew) => SPECIALISTS.find(({ id }) => id === crew?.specialistId);
