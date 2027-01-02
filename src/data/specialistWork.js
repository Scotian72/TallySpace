export const SPECIALIST_CAREERS = {
  hunter: {
    title: 'Bounty hunter', office: 'Warrant office', port: 'halvorsen-deep', hull: 'old-corvette', background: 'ex-navy-officer',
    description: 'Take verified warrants from the local office. Use a rested gunner and start with targets your ship can handle.',
    jobs: [
      { type: 'Bounty Hunt', title: 'Local warrant', brief: ['a fleeing fence', 'an unlicensed boarding crew', 'a crooked convoy guard'] },
      { type: 'Bounty Hunt', title: 'Armed warrant', brief: ['a raider lieutenant', 'a stolen patrol cutter', 'a pirate crew wanted in two ports'] }
    ]
  },
  salvager: {
    title: 'Salvager', office: 'Recovery cooperative', port: 'breakwater-bond', hull: 'old-cutter', background: 'salvage-specialist',
    description: 'Work surveyed hulks and recovery leads. Scrap pays for steady engineering. A richer wreck can still turn into a costly mistake.',
    jobs: [
      { type: 'Scrapping', title: 'Cleared scrap claim', brief: ['a retired fuel lighter', 'a derelict ore cradle', 'a hulk cleared by the registry'] },
      { type: 'Salvage Lead', title: 'Unsecured wreck lead', brief: ['an intact drive section', 'a cold storage freighter', 'a missing yard tender'] }
    ]
  },
  surveyor: {
    title: 'Surveyor', office: 'Survey office', port: 'penny-ferry', hull: 'old-cutter', background: 'freight-runner',
    description: 'Run short navigation sweeps or work longer survey commissions. A successful survey can add real fixes to your charts.',
    jobs: [
      { type: 'Scouting', title: 'Local navigation sweep', brief: ['an unreliable traffic beacon', 'a safe passage through drifting ice', 'a missing maintenance launch'] },
      { type: 'Survey', title: 'Field survey', brief: ['a shifting debris field', 'a chain of weak gravimetric echoes', 'a disputed approach chart'] }
    ]
  }
};

export const SPECIALIST_FUNDS = {
  hunter: { capacity: 45000, daily: 4800 },
  salvager: { capacity: 50000, daily: 5150 },
  surveyor: { capacity: 42000, daily: 4300 },
  regional: { capacity: 46000, daily: 4600 },
  shadow: { capacity: 42000, daily: 3950 }
};

export const SPECIALIST_ROTATION_DAYS = 4;
