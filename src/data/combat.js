// Turn-based fights. Each round you pick a tactic, both ships shoot, and
// somebody's nerve or hull gives out. The numbers are on the screen: hit
// chances, damage ranges, and what each side has left.

export const TACTICS = {
  close: { label: 'Close and fire', blurb: 'Move in close. Both sides hit more often and harder.' },
  standoff: { label: 'Stand off and fire', blurb: 'Pull back to long range. Less damage both ways; good sensors help you aim.' },
  guns: { label: 'Target their guns', blurb: 'Aim for their weapons: less damage to the hull, but they hit back weaker every time.' },
  drive: { label: 'Target their drive', blurb: 'Aim for the engines. A ship that can\'t run has to surrender.' },
  evade: { label: 'Evasive', blurb: 'Throw her around. Little incoming, little outgoing. Your pilot decides it.' },
  hail: { label: 'Demand surrender', blurb: 'Command check. Easier once they\'re hurt; costs you a round of fire.' },
  run: { label: 'Break off', blurb: 'Navigation check. Easier at long range or if their drive is damaged.' },
  decoy: { label: 'Deploy decoy', blurb: 'Spend a defensive decoy to draw off guided volleys this round.' }
};

// Who you can end up fighting. guns are relative to your own (12 for a skiff,
// 25 for an old freighter, 45 for a corvette, 60 for heavy hardpoints).
export const ENEMIES = {
  raiders: {
    name: 'Raiders', ships: 'two light raiders', evasion: 10, armour: 15, breakAt: 70, morale: 55,
    gunsFromThreat: 0.9, longWeapon: 'missile', plating: 'light',
    win: { cash: 'bounty', rep: 3, xp: 25, morale: 5 },
    surrender: { cash: 'bounty+', rep: 4, xp: 30, morale: 6 },
    lose: { cashShare: 0.12, cashMax: 5000, goodsShare: 0.35, morale: -6 },
    blurb: 'They want your cargo, not a fight. Hurt them and they run.'
  },
  'crew-captors': {
    name: 'Captors’ cutter', ships: 'a pirate cutter carrying your crew', evasion: 7, armour: 15, breakAt: 73, morale: 53,
    gunsFromThreat: 0.85, longWeapon: 'cannon', plating: 'light',
    win: { xp: 12 }, surrender: { xp: 26 }, lose: { morale: -5 },
    blurb: 'The missing crew are aboard. Force a surrender before the cutter can escape.'
  },
  'convoy-hauler': {
    name: 'Convoy hauler', ships: 'a loaded transport', evasion: 2, armour: 11, breakAt: 58, morale: 48,
    gunsFromThreat: 0.65, longWeapon: 'cannon', plating: 'light',
    win: {}, surrender: {}, lose: { morale: -4 },
    blurb: 'Stop the drive or demand surrender. The cargo stays aboard until your team secures it.'
  },
  convoy: {
    name: 'Convoy escort', ships: 'a tired escort and three freighters', evasion: 5, armour: 20, breakAt: 65, morale: 45,
    guns: 38, longWeapon: 'cannon', plating: 'spaced',
    win: { cash: 'plunder', heat: 22, rep: -4, morale: -2, xp: 15 },
    surrender: { cash: 'plunder+', heat: 20, rep: -3, morale: -1, xp: 18 },
    lose: { heat: 12, rep: -3, morale: -4 },
    fled: { heat: 8 },
    blurb: 'The escort is outgunned and knows it, but it\'s paid to try.'
  },
  bounty: {
    name: 'Your bounty', ships: 'one fast, well-armed ship', evasion: 15, armour: 25, breakAt: 60, morale: 65,
    gunsFromThreat: 0.85, longWeapon: 'rail', plating: 'reactive',
    win: { contractAdj: 20, xp: 25, rep: 1 },
    surrender: { contractAdj: 35, xp: 30, rep: 2 },
    lose: { contractAdj: -15, morale: -4 },
    fled: { contractAdj: -10 },
    blurb: 'They know you\'re coming for them. Cripple the drive and they\'re yours.'
  },
  'orthean-picket': {
    name: 'Orthean picket', ships: 'a Directorate cutter', evasion: 11, armour: 21, breakAt: 63, morale: 68,
    gunsFromThreat: 0.9, longWeapon: 'pulse', plating: 'grounded',
    win: { xp: 20, morale: 3 },
    surrender: { xp: 25, morale: 4 },
    lose: { morale: -5 },
    blurb: 'The cutter rejects the civilian call sign and closes the crossing. Its orders are to turn away anyone without Directorate papers.'
  },
  'trade-patrol': {
    name: 'Regional trade patrol', ships: 'an armoured patrol cutter', evasion: 14, armour: 28, breakAt: 60, morale: 74,
    gunsFromThreat: 0.96, longWeapon: 'rail', plating: 'heavy',
    win: { xp: 20 }, surrender: { xp: 22 }, lose: { rep: -4, morale: -5 },
    blurb: 'The cutter reads your registry and invokes the regional warrant. It orders your ship to cut thrust.'
  },
  'trade-frigate': {
    name: 'Faction interdiction squadron', ships: 'a navy frigate with an armed picket', evasion: 14, armour: 31, breakAt: 56, morale: 81,
    gunsFromThreat: 1.04, longWeapon: 'missile', plating: 'heavy',
    win: { xp: 25 }, surrender: { xp: 30 }, lose: { rep: -6, morale: -5 },
    blurb: 'The frigate identifies your formation by registry and orders your ships off the trade lane.'
  }
};

export const COMBAT_RULES = {
  maxRounds: 8,
  enemyHull: 100,
  beatenAt: 25,          // your hull: below this you can't keep fighting
  disabledAt: 12,        // their hull: below this they can't fight or run
  hit: { base: 55, perGunner: 0.6, close: 10, long: -5, perSensor: 0.2, evade: -20, min: 10, max: 95 },
  enemyHit: { base: 50, perThreat: 0.3, close: 10, long: -5, evade: -25, perPilotEvade: 0.3, perPilot: 0.15, min: 8, max: 90 },
  damage: { close: 0.8, long: 0.55, spread: [0.7, 1.3] },
  enemyDamage: { close: 0.36, long: 0.24 },
  targetSplit: { hull: 0.5, part: 1.2 },
  compartmentHitChance: 0.3,
  injuryOver: 10,
  injuryChance: 0.15
};
