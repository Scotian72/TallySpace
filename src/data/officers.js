// Officer posts. Every ship (yours and each fleet ship) has a captain and
// a set of posts. Skill and completed duty determine the officer's effect.
//
// `effects` are the full-strength values for a skilled Veteran; an Acting
// officer of middling skill gives a fraction of them. Keys are the same as
// in data/rules.js (see engine/Modifiers.js).

export const POSTS = {
  pilot: {
    id: 'pilot',
    name: 'Pilot',
    skill: 'navigation',
    blurb: 'Flies the approaches and plots the lanes: faster voyages, less fuel, better odds on Survey and Emergency work.',
    effects: { speedMult: 1.06, fuelUseMult: 0.92, success_Survey: 3, 'success_Emergency Delivery': 4 }
  },
  navigator: {
    id: 'navigator', name: 'Navigator', skill: 'navigation',
    blurb: 'Plots jumps, saves departure fuel and improves scouting odds.',
    effects: { jumpFuelUseMult: 0.88, eventCheck: 3, success_Scouting: 4 }
  },
  engineer: {
    id: 'engineer',
    name: 'Chief Engineer',
    skill: 'engineering',
    blurb: 'Keeps the ship together: less daily wear, cheaper repairs, better odds on Salvage.',
    effects: { wearMult: 0.85, repairCostMult: 0.88, 'success_Salvage Lead': 4 }
  },
  security: {
    id: 'security',
    name: 'Security Chief',
    skill: 'tactical',
    blurb: 'Watches the lanes and the airlocks: fewer incidents, less damage, better odds on Escort work.',
    effects: { incidentMult: 0.85, damageMult: 0.9, success_Escort: 5 }
  },
  executive: {
    id: 'executive', name: 'First Officer', skill: 'command',
    blurb: 'Runs watches and takes charge of cargo and passenger drills. Builds a command record before taking a ship.',
    effects: { incidentMult: 0.96, fatigueMult: 0.95, success_Freight: 2, success_Passenger: 3 }
  },
  science: {
    id: 'science', name: 'Science Officer', skill: 'navigation',
    blurb: 'Processes survey returns and sharpens sensor forecasts.',
    effects: { scan: 8, success_Survey: 4, success_Scouting: 3, success_Prospecting: 2 }
  },
  quartermaster: {
    id: 'quartermaster', name: 'Quartermaster', skill: 'engineering',
    blurb: 'Keeps stores accounted for, reduces waste and protects delicate loads.',
    effects: { fuelUseMult: 0.98, success_Freight: 4, success_Passenger: 2 }
  },
  negotiator: {
    id:'negotiator',name:'Negotiator',skill:'command',
    blurb:'Represents the ship in direct deals and handles passenger concerns.',
    effects:{success_Passenger:3,success_Freight:2}
  },
  boarding: {
    id:'boarding',name:'Boarding Chief',skill:'tactical',
    blurb:'Drills boarding parties for hostile inspections and captures.',
    effects:{'success_Bounty Hunt':4,success_Piracy:4}
  },
  rescue: {
    id:'rescue',name:'Rescue Lead',skill:'engineering',
    blurb:'Runs casualty drills and recovery watches.',
    effects:{'success_Emergency Delivery':5,injuryMult:0.95}
  },
  signals: {
    id:'signals',name:'Signals Officer',skill:'navigation',
    blurb:'Runs intelligence, protects manifests, reads transmissions and scouts approaches.',
    effects:{success_Smuggling:4,success_Scouting:4,scan:4}
  },
  steward: {
    id:'steward',name:'Chief Steward',skill:'command',
    blurb:'Manages passengers and rest rotations.',
    effects:{success_Passenger:5,fatigueMult:0.96}
  },
  medic: {
    id: 'medic', name: 'Medic', skill: 'engineering',
    blurb: 'Speeds recovery, reduces injuries, and handles medical employment.',
    effects: { healMult: 1.20, injuryMult: 0.90, 'success_Emergency Delivery': 4 }
  }
};
export const POST_IDS = Object.keys(POSTS);

// Days and duty credits accumulate across ships.
export const RANKS = [
  { id: 'acting', name: 'Acting', minDays: 0, minDuty: 0, strength: 0.5 },
  { id: 'seasoned', name: 'Seasoned', minDays: 20, minDuty: 8, strength: 1 },
  { id: 'veteran', name: 'Veteran', minDays: 120, minDuty: 32, strength: 1.4 }
];

export const OFFICER_RULES = {
  skillFloor: 45,          // no effect at or below this skill
  skillSpan: 40,           // full effect at skillFloor + skillSpan (85)
  mentorXpPerDay: 3,       // a Seasoned or Veteran officer teaches one crew member
  potentialRevealDays: 30, // you learn what someone could become by working with them
  milestoneDays: [100, 365, 730]
};

export function potentialLabel(p) {
  if (p >= 85) return 'Exceptional';
  if (p >= 65) return 'Gifted';
  if (p >= 40) return 'Promising';
  return 'Steady';
}
