// Officer posts. Every ship (yours and each fleet ship) has a captain and
// three posts. An officer's effect grows with their skill in the post's
// attribute and with how long they have served in that post.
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
  }
};
export const POST_IDS = Object.keys(POSTS);

// Rank comes from days served in a post (across a whole career, on any ship).
export const RANKS = [
  { id: 'acting', name: 'Acting', minDays: 0, strength: 0.5 },
  { id: 'seasoned', name: 'Seasoned', minDays: 20, strength: 1 },
  { id: 'veteran', name: 'Veteran', minDays: 120, strength: 1.4 }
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
