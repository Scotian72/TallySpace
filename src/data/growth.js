// Growth by doing (v2.8). People get better at the things they actually do:
// whoever decides a job practises that skill, officers practise their post's
// skill every day they serve, and the captain practises leadership. Practice
// turns into skill points slowly, and more slowly the better someone is.
// Potential sets how far practice can take them.
//
// The four working skills and the roles they fill:
//   command (leadership)  -> Captain
//   navigation            -> Pilot
//   engineering           -> Chief Engineer
//   tactical              -> Security Chief

export const SKILLS = ['command', 'navigation', 'engineering', 'tactical'];
export const SKILL_LABELS = { command: 'Leadership', navigation: 'Piloting', engineering: 'Engineering', tactical: 'Tactical' };
export const SKILL_SHORT = { command: 'CMD', navigation: 'NAV', engineering: 'ENG', tactical: 'TAC' };

export const ROLES = [
  { id: 'captain', name: 'Captain', skill: 'command' },
  { id: 'pilot', name: 'Pilot', skill: 'navigation' },
  { id: 'engineer', name: 'Engineer', skill: 'engineering' },
  { id: 'security', name: 'Security', skill: 'tactical' }
];

export const EMPLOYMENT_RULES = {
  notice: 14, reviewInterval: 84, minimumService: 90, replacementDays: 90,
  reserve: 1800, signingDays: 3, releaseDays: 5, rivalSigningDays: 7
};

export const GROWTH_RULES = {
  // Practice points needed for the next skill point: 12 at skill 40,
  // 30 at skill 70, 39 at skill 85.
  costBase: 12,
  costPerPointAbove40: 0.6,
  // How high practice can take someone: 55 + 0.45 x potential
  // (Steady 50 -> about 77, Exceptional 94 -> about 97).
  ceilingBase: 55,
  ceilingPerPotential: 0.45,
  // Practice from a contract, for whoever decided it.
  decided: { SUCCESS: 5, PARTIAL: 3, FAILURE: 3 },
  // An officer whose post fits the job (a Pilot on a survey) also learns from it.
  officerOnTheJob: 2,
  // The captain learns leadership from every job they command.
  captainPerJob: 3,
  // Every day in the post: more in flight than tied up in port.
  officerPerFlightDay: 0.3,
  officerPerPortDay: 0.1,
  captainPerFlightDay: 0.2,
  // Whoever makes an event's skill check.
  eventCheck: { success: 3, failure: 2 },
  // Specialties: successful jobs of one type that someone decided or worked
  // as the matching officer.
  specialtyTiers: [6, 15],
  specialtyBonus: [3, 6],
  // Raises: people who are worth a lot more than they're paid ask for more.
  raiseFirstAfterDays: 60,
  raiseEveryDays: 90,
  raiseAnswerDays: 14,
  raiseShare: 0.6, // they ask for 60% of the gap between their pay and their worth
  // Turned down this many times while worth this much more than their pay,
  // they take a better offer elsewhere.
  leaveAfterRefusals: 3,
  leaveIfWorthRatio: 1.4
};

// Which jobs each officer post works on, beyond the skill that decides them.
export const POST_JOBS = {
  pilot: ['Survey', 'Emergency Delivery', 'Scouting', 'Smuggling'],
  navigator: ['Survey', 'Scouting', 'Emergency Delivery', 'Prospecting'],
  engineer: ['Salvage Lead', 'Mining', 'Scrapping', 'Prospecting'],
  security: ['Escort', 'Bounty Hunt', 'Piracy'],
  executive: ['Freight', 'Passenger', 'Escort', 'Emergency Delivery'],
  science: ['Survey', 'Scouting', 'Prospecting', 'Salvage Lead'],
  quartermaster: ['Freight', 'Passenger', 'Mining'],
  negotiator:['Passenger','Freight'],
  boarding:['Bounty Hunt','Piracy'],
  rescue:['Emergency Delivery'],
  signals:['Smuggling','Scouting'],
  steward:['Passenger'],
  medic: ['Emergency Delivery', 'Passenger']
};

// Names for specialties by contract type: [first tier, second tier].
export const SPECIALTIES = {
  Freight: ['Cargo Hand', 'Cargo Master'],
  Passenger: ['Purser', 'Chief Purser'],
  Survey: ['Surveyor', 'Master Surveyor'],
  Escort: ['Convoy Hand', 'Convoy Veteran'],
  'Salvage Lead': ['Salvager', 'Master Salvager'],
  'Emergency Delivery': ['Fast Runner', 'Blockade Runner'],
  'Bounty Hunt': ['Tracker', 'Bounty Hunter'],
  Scouting: ['Scout', 'Pathfinder'],
  Prospecting: ['Prospector', 'Rockhound'],
  Mining: ['Miner', 'Master Miner'],
  Scrapping: ['Breaker', 'Master Breaker'],
  Smuggling: ['Runner', 'Ghost'],
  Piracy: ['Raider', 'Corsair']
};

// Traits people earn (or lose) through what happens to them. Each rule is
// checked against the person's record once a day.
//   add: the trait gained; remove: a trait that fades instead
export const EARNED_TRAITS = [
  { id: 'calm', add: 'Calm', why: 'Four hundred and fifty days in flight. Nothing much rattles them now.', test: (c, r) => r.flightDays >= 450 },
  { id: 'claustro', remove: 'Claustrophobic', why: 'Two hundred days in a tin can. The walls stopped closing in.', test: (c, r) => r.flightDays >= 200 },
  { id: 'hard', add: 'Hard to Kill', why: 'Hurt three times and back on duty every time.', test: (c, r) => r.injuries >= 3, unless: 'Fragile' },
  { id: 'route', add: 'Routewise', why: 'Twenty jobs flown and won. They know the lanes.', test: (c, r) => (r.decidedWins.navigation ?? 0) >= 20 },
  { id: 'steadfast', add: 'Steadfast', why: 'Came through twenty jobs that went wrong.', test: (c, r) => r.rough >= 20 },
  { id: 'mentor', add: 'Mentor', why: 'A hundred and fifty days of teaching. People listen to them.', test: (c, r) => r.mentorDays >= 150 },
  { id: 'leader', add: 'Natural Leader', why: 'Fifty jobs won in command. The crew would follow them anywhere.', test: (c, r) => r.captainWins >= 50 && (c.attributes.command ?? 0) >= 70 },
  { id: 'reckless', remove: 'Reckless', why: 'Forty good jobs later, they\'ve learned when not to push.', test: (c, r) => r.wins >= 40 && c.level >= 5 }
];
