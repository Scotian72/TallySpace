import { formatTallies as money } from '../currency.js';
// Radio calls from fleet captains. Now and then a captain hits something they
// won't decide alone and radios the owner. Each captain has a temperament and
// recommends the option that fits it; backing or overruling them changes how
// much they trust you. Some answers come back weeks later as a follow-up call.
//
// ctx: ship, captain, crewA (another hand, or the captain), here, dest,
//      contract (type or null), reason, origin (the earlier call, follow-ups only)
//
// Option fields:
//   label, hint      button text and a short note
//   rec              temperaments that recommend this option
//   requires(s,e,ctx) returns a reason string when the option is unavailable
//   check            { skill: 'command'|'navigation'|'engineering'|'tactical', dc, owner? }
//                    owner: true means you make the check, not the fleet crew
//   effects / success / failure   (object, or function (s, e, ctx) => object)
//   text / successText / failureText  ({ s, e, ctx }) => string
//
// Effect keys: cash, fuel, hull, compartment{key:delta}, morale, fatigue, rep,
//   delay (days: lost in transit, or held in port), payoutMult,
//   injure{who,days:[a,b]}, dismiss ('crewA'), recruit{archetype,wage},
//   captainWage (multiplier), captainLoyalty, captainMorale, captainLeaves,
//   raiseAnswered / bonusPaid (stop the same request coming straight back),
//   trust (extra change on top of backing/overruling),
//   followUp{id,days:[a,b]}, memory (a line for the captain's record)

export const TEMPERAMENTS = {
  careful: { label: 'By the book', blurb: 'Avoids risk, avoids trouble with the law, keeps the ship whole.' },
  bold: { label: 'Opportunist', blurb: 'Takes the money and the chance, and expects the owner to back it.' },
  principled: { label: 'Principled', blurb: 'Does the decent thing, even when it costs.' }
};

const TRAIT_TEMPERAMENT = {
  Cautious: 'careful', Disciplined: 'careful', Fragile: 'careful', Claustrophobic: 'careful',
  Reckless: 'bold', Greedy: 'bold', Lucky: 'bold', Fixer: 'bold', 'Hard Drinker': 'bold',
  Idealist: 'principled', Loyal: 'principled', 'Natural Leader': 'principled'
};
const ARCHETYPE_TEMPERAMENT = {
  'Ex-Navy Officer': 'careful', 'Corporate Clerk': 'careful', 'Gate Technician': 'careful', 'Dockside Mechanic': 'careful',
  'Black Market Runner': 'bold', 'Salvage Rat': 'bold', 'Veteran Pilot': 'bold', 'Security Contractor': 'bold',
  'Frontier Medic': 'principled', 'Rookie Spacer': 'principled'
};

// A person's temperament: their first telling trait, else their background.
export function temperamentOf(c) {
  const fromTrait = (c?.traits ?? []).map((t) => TRAIT_TEMPERAMENT[t]).find(Boolean);
  return fromTrait ?? ARCHETYPE_TEMPERAMENT[c?.archetype] ?? 'careful';
}

export const DISPUTE_REASONS = [
  'asleep on watch twice this week',
  'a fight in the galley that put a hand in the medbay',
  'fuel money that doesn\'t add up',
  'refusing a direct order during docking'
];

const hasWeapons = (e) => typeof e.ship.compartments.weaponsBay === 'number';
const needCash = (n) => (s) => (s.company.cash >= n ? null : `Needs ${money(n)} in the account`);
const berth = (s, e) => (e.crew.length < e.ship.maxCrew ? null : 'No free bunk aboard');

export const FLEET_CALLS = [
  // ---------------------------------------------------------- sealed cargo
  {
    id: 'sealed-cargo',
    context: 'docked',
    weight: 8,
    title: 'No Questions Asked',
    text: ({ ctx }) => `A broker on the ${ctx.here} concourse offers ${ctx.captain} a sealed container for the next run. Triple the going rate, no manifest, no questions. ${ctx.captain} radios it in before answering.`,
    options: [
      { label: 'Take the money', hint: '+6,500 GT now', rec: ['bold'],
        effects: { cash: 6500, followUp: { id: 'sealed-cargo-traced', days: [18, 40] }, memory: 'carried a sealed container out of {here}' },
        text: ({ ctx }) => `The container goes aboard the ${ctx.ship} without anyone looking inside. The money clears the same afternoon.` },
      { label: 'Open it first', hint: 'Captain\'s command check', check: { skill: 'command', dc: 58 },
        success: { cash: 3000, morale: 2 }, successText: ({ ctx }) => `${ctx.captain} insists on an inspection. Unlicensed medical stock, nothing worse. The broker grumbles and pays a fair rate instead.`,
        failure: { morale: -1 }, failureText: () => 'The broker takes the container and the deal somewhere else.' },
      { label: 'Report the broker', hint: 'Reputation, but the broker will know', rec: ['principled'],
        effects: { rep: 3, followUp: { id: 'broker-friends', days: [12, 30] }, memory: 'reported a broker at {here}' },
        text: () => 'Station security thanks you and seizes the container. The broker watches them do it, and sees who made the call.' },
      { label: 'Turn it down', rec: ['careful'], effects: { morale: -2 },
        text: ({ ctx }) => `${ctx.captain} says no. The crew watch someone else's ship take the money.` }
    ]
  },
  {
    id: 'sealed-cargo-traced',
    followUpOnly: true,
    context: 'any',
    weight: 0,
    title: 'Customs Remembers',
    text: ({ ctx }) => `Customs traced the sealed container the ${ctx.ship} carried out of ${ctx.origin.here} on day ${ctx.origin.day}. It held unregistered weapons parts. They want an explanation, and the ${ctx.ship} isn't going anywhere until they get one.`,
    options: [
      { label: 'Pay the fine', hint: '-5,000 GT', rec: ['careful'], effects: { cash: -5000, rep: -1 },
        text: ({ ctx }) => `5,000 GT and a note on the company file. The ${ctx.ship} is cleared to go.` },
      { label: 'Let the captain talk', hint: 'Captain\'s command check', rec: ['bold'], check: { skill: 'command', dc: 64 },
        success: { cash: -1200 }, successText: ({ ctx }) => `${ctx.captain} sticks to the paperwork: the container was sealed, the broker swore it was machine parts. The inspector believes it. 1,200 GT in fees.`,
        failure: { cash: -8000, rep: -4, delay: 2 }, failureText: () => 'The inspector doesn\'t buy it. 8,000 GT, a mark on your record and two days impounded.' },
      { label: 'Give them the broker', hint: 'Smaller fine, better standing', rec: ['principled'], effects: { cash: -2500, rep: 2 },
        text: () => 'You hand over everything you know about the broker. The fine drops to 2,500 GT and customs notes that you cooperated.' }
    ]
  },
  {
    id: 'broker-friends',
    followUpOnly: true,
    context: 'docked',
    weight: 0,
    title: 'The Broker Has Friends',
    text: ({ ctx }) => `The broker the ${ctx.ship} reported at ${ctx.origin.here} has friends. Overnight someone cut a coolant line on her engines, and a fuel order went missing.`,
    options: [
      { label: 'Hire a dock guard', hint: '-1,500 GT', rec: ['careful'], requires: needCash(1500), effects: { cash: -1500, compartment: { engines: -4 } },
        text: ({ ctx }) => `A guard watches the ${ctx.ship}'s airlock for the rest of her stay. Nothing else goes wrong.` },
      { label: 'Ask station security to act', hint: 'Your command check', rec: ['principled'], check: { skill: 'command', dc: 55, owner: true },
        success: { rep: 2, morale: 3 }, successText: () => 'Security pulls the dock footage and arrests the man with the cutters. Word gets around that your crews don\'t scare easily.',
        failure: { compartment: { engines: -10 }, morale: -4 }, failureText: () => 'Security shrugs. The next night someone gets to the engines again.' },
      { label: 'Fix it and move on', rec: ['bold'], effects: { compartment: { engines: -8 }, fuel: -10 },
        text: ({ ctx }) => `${ctx.captain} patches the line and buys fuel elsewhere. Nobody sleeps well until they're off the station.` }
    ]
  },

  // ------------------------------------------------------- distress call
  {
    id: 'fleet-distress',
    context: 'transit',
    weight: 10,
    title: 'Distress Call',
    text: ({ ctx }) => `The ${ctx.ship} picks up a distress call: a mining skiff with a dead reactor and two people aboard, half a day off the lane.${ctx.contract ? ` The ${ctx.contract} client is expecting her on time.` : ''} ${ctx.captain} wants your call.`,
    options: [
      { label: 'Answer it', hint: 'Fuel and a day', rec: ['principled'],
        effects: { fuel: -8, delay: 1, rep: 3, morale: 4, followUp: { id: 'miners-remember', days: [25, 60] }, memory: 'pulled two miners off a dead skiff' },
        text: ({ ctx }) => `The ${ctx.ship} tows the skiff to the lane and a tug takes it from there. The miners make a point of learning the ship's name.` },
      { label: 'Relay it to traffic control', rec: ['careful'], effects: { morale: -3 },
        text: () => 'Traffic control promises a tug within two days. The crew hope the miners last that long.' },
      { label: 'Keep course', rec: ['bold'], effects: { morale: -6 },
        text: ({ ctx }) => `The ${ctx.ship} keeps course. Nobody says much on the bridge for the rest of the watch.` }
    ]
  },
  {
    id: 'miners-remember',
    followUpOnly: true,
    context: 'docked',
    weight: 0,
    title: 'The Miners Remember',
    text: ({ ctx }) => `The two miners the ${ctx.ship} pulled off a dead skiff on day ${ctx.origin.day} tracked her down at ${ctx.here}. They've brought what they can: some money, and an offer.`,
    options: [
      { label: 'Take the money', hint: '+2,000 GT', rec: ['bold', 'careful'], effects: { cash: 2000, morale: -2 },
        text: () => 'It isn\'t much, and it\'s most of what they have. The crew notice.' },
      { label: 'Hire one of them', hint: 'A loyal hand, cheap', requires: berth, effects: { recruit: { archetype: 'Salvage Rat', wage: 115 }, morale: 3 },
        text: ({ ctx }) => `One of them signs on aboard the ${ctx.ship} for a deckhand's wage and won't hear a word against her.` },
      { label: 'Tell them to keep it', hint: 'Reputation and morale', rec: ['principled'], effects: { rep: 3, morale: 5 },
        text: () => 'They tell everyone on the concourse. By evening the story has the ship towing the skiff through a meteor storm.' }
    ]
  },

  // --------------------------------------------------------- pirate toll
  {
    id: 'pirate-toll',
    context: 'transit',
    weight: 8,
    condition: (s, e, ctx) => ctx.lowSecurity,
    title: 'Toll on the Lane',
    text: ({ ctx }) => `A gunship drops out of the dark and hails the ${ctx.ship}: 3,000 GT to pass, or they take it out of the hull.`,
    options: [
      { label: 'Fight', hint: 'Tactical check by the crew', rec: ['bold'], requires: (s, e) => (hasWeapons(e) ? null : 'No weapons bay'), check: { skill: 'tactical', dc: 60 },
        success: { rep: 4, cash: 2500, morale: 5, memory: 'fought off a toll gunship' }, successText: () => 'Two hits and the gunship breaks off. The patrol pays a 2,500 GT bounty for the sensor logs.',
        failure: { hull: -18, injure: { who: 'crewA', days: [4, 8] }, morale: -5 }, failureText: ({ ctx }) => `The gunship has better guns. ${ctx.crewA} is hurt and the hull is torn before they get clear.` },
      { label: 'Run for it', hint: 'Navigation check', rec: ['bold', 'principled'], check: { skill: 'navigation', dc: 62 },
        success: { morale: 3 }, successText: () => 'A hard burn into the traffic lane and the gunship loses interest.',
        failure: { hull: -12, morale: -4 }, failureText: () => 'They get a few shots off before she reaches the lane.' },
      { label: 'Pay the toll', hint: '-3,000 GT', rec: ['careful'], requires: needCash(3000),
        effects: { cash: -3000, followUp: { id: 'toll-again', days: [20, 50] }, memory: 'paid a pirate toll' },
        text: ({ ctx }) => `They take the money and wave the ${ctx.ship} through. They also write down her registry.` }
    ]
  },
  {
    id: 'toll-again',
    followUpOnly: true,
    context: 'transit',
    weight: 0,
    title: 'They Remember Who Pays',
    text: ({ ctx }) => `The same gunship finds the ${ctx.ship} again. They remember she paid last time. This time it's 5,000 GT.`,
    options: [
      { label: 'Fight', hint: 'Tactical check by the crew', rec: ['bold'], requires: (s, e) => (hasWeapons(e) ? null : 'No weapons bay'), check: { skill: 'tactical', dc: 62 },
        success: { rep: 5, cash: 3000, morale: 6 }, successText: () => 'This time the crew are ready. The gunship limps off and the patrol pays 3,000 GT for the kill report.',
        failure: { hull: -20, injure: { who: 'crewA', days: [4, 8] }, morale: -6 }, failureText: ({ ctx }) => `It goes badly. ${ctx.crewA} is hurt and the ship barely makes the lane.` },
      { label: 'Refuse and run', hint: 'Navigation check', rec: ['principled'], check: { skill: 'navigation', dc: 64 },
        success: { morale: 4 }, successText: () => 'She runs, and they don\'t follow. Maybe they\'ll find someone easier.',
        failure: { hull: -14, morale: -4 }, failureText: () => 'They chase her halfway to the beacon, firing all the way.' },
      { label: 'Pay again', hint: '-5,000 GT, and they\'ll be back', rec: ['careful'], requires: needCash(5000),
        effects: { cash: -5000, morale: -3, followUp: { id: 'toll-again', days: [30, 60] } },
        text: () => 'You pay. The crew start calling it the ship\'s second loan.' }
    ]
  },

  // ---------------------------------------------------------- crew & pay
  {
    id: 'fleet-crew-dispute',
    context: 'any',
    weight: 7,
    condition: (s, e) => e.crew.length >= 3,
    title: 'Captain Wants Someone Off',
    text: ({ ctx }) => `${ctx.captain} wants ${ctx.crewA} off the ${ctx.ship} at the next port: ${ctx.reason}. ${ctx.crewA} says the captain has had it in for them since day one.`,
    options: [
      { label: 'Back the captain', hint: 'Severance plus any remaining contract premium', rec: ['careful', 'bold', 'principled'], effects: { dismiss: 'crewA', morale: -2 },
        text: ({ ctx }) => `${ctx.crewA} collects severance and leaves the ship at the next port. ${ctx.captain}'s orders carry a little more weight now.` },
      { label: 'Give them a final warning', effects: { moraleOf: { who: 'crewA', amount: 6 } },
        text: ({ ctx }) => `${ctx.crewA} stays on a final warning. ${ctx.captain} acknowledges the order and says nothing else.` }
    ]
  },
  {
    id: 'captain-raise',
    context: 'docked',
    weight: 6,
    paidCaptainOnly: true,
    condition: (s, e) => {
      const r = e.ship.captain?.captainRecord;
      return Boolean(r) && r.jobs >= 6 && s.day - r.since >= 60 && s.day - (r.lastRaiseDay ?? r.since) >= 120;
    },
    title: 'A Word About Pay',
    text: ({ s, e, ctx }) => {
      const captain = e.ship.captain;
      const rate = s.crewDailyPay(captain, e);
      return `${ctx.captain} has run the ${ctx.ship} for ${s.day - captain.captainRecord.since} days and delivered ${captain.captainRecord.jobs} contracts. ${ctx.captain} is asking for a 15% raise, from ${money(rate)} to ${money(rate * 1.15)} a day.`;
    },
    options: [
      { label: 'Agree', hint: '+15% wage', rec: ['careful', 'bold', 'principled'], effects: { captainWage: 1.15, captainLoyalty: 10, raiseAnswered: true, memory: 'got a raise' },
        text: ({ ctx }) => `${ctx.captain} thanks you, and means it.` },
      { label: 'One-off bonus instead', hint: '-2,000 GT', requires: needCash(2000), effects: { cash: -2000, captainLoyalty: 3, trust: 3, raiseAnswered: true },
        text: ({ ctx }) => `${ctx.captain} takes the 2,000 GT. It isn't what they asked for, but it isn't nothing.` },
      { label: 'Say no', effects: { captainMorale: -12, raiseAnswered: true },
        text: ({ ctx }) => `${ctx.captain} says "understood" in the flat voice people use when they've started looking at job boards.` }
    ]
  },
  {
    id: 'captain-poached',
    context: 'docked',
    weight: 4,
    paidCaptainOnly: true,
    condition: (s, e) => (e.ship.captain?.captainRecord?.jobs ?? 0) >= 8 || (e.ship.captain?.level ?? 1) >= 4,
    title: 'Another Offer',
    text: ({ ctx }) => `A rival outfit at ${ctx.here} has offered ${ctx.captain} a ship of their own. ${ctx.captain} is telling you first, which says something.`,
    options: [
      { label: 'Match it', hint: '+25% wage', rec: ['careful', 'bold', 'principled'], effects: { captainWage: 1.25, captainLoyalty: 12, memory: 'turned down a rival\'s ship' },
        text: ({ ctx }) => `${ctx.captain} stays with the ${ctx.ship}.` },
      { label: 'Ask them to stay for the crew', hint: 'Your command check', check: { skill: 'command', dc: 60, owner: true },
        success: { captainLoyalty: 8 }, successText: ({ ctx }) => `It works. ${ctx.captain} stays, for the crew more than for you.`,
        failure: { captainLeaves: true }, failureText: ({ ctx }) => `${ctx.captain} hears you out, then takes the other job.` },
      { label: 'Wish them well', effects: { captainLeaves: true, rep: 1 },
        text: ({ ctx }) => `${ctx.captain} leaves on good terms. The next most senior hand takes command of the ${ctx.ship}.` }
    ]
  },
  {
    id: 'crew-bonus',
    context: 'docked',
    weight: 5,
    condition: (s, e) => {
      const r = e.ship.captain?.captainRecord;
      return Boolean(r) && r.jobs >= 8 && r.trust >= 60 && s.day - (r.lastBonusDay ?? 0) >= 120;
    },
    title: 'A Good Run',
    text: ({ e, ctx }) => `${ctx.captain} reports the ${ctx.ship}'s best run yet and asks for 250 GT a head for the crew: ${money(250 * e.crew.length)} in all.`,
    options: [
      { label: 'Pay it', rec: ['careful', 'bold', 'principled'], requires: (s, e) => needCash(250 * e.crew.length)(s),
        effects: (s, e) => ({ cash: -250 * e.crew.length, morale: 10, bonusPaid: true }),
        text: ({ ctx }) => `The crew of the ${ctx.ship} drink to the company that night.` },
      { label: 'Not this time', effects: { morale: -4, bonusPaid: true },
        text: ({ ctx }) => `${ctx.captain} passes the news on. The crew take it about as well as you'd expect.` }
    ]
  },

  // ------------------------------------------------------------ the job
  {
    id: 'client-renegotiate',
    context: 'transit',
    weight: 7,
    condition: (s, e) => Boolean(e.ship.activeContract),
    title: 'The Client Wants a Better Price',
    text: ({ ctx }) => `The ${ctx.contract} client radios the ${ctx.ship} mid-lane: the market has moved and they'll pay 80% of the agreed fee. Take it or leave it.`,
    options: [
      { label: 'Accept 80%', rec: ['careful'], effects: { payoutMult: 0.8, rep: 1 },
        text: () => 'The client is grateful, in a way that suggests they\'ll try it again.' },
      { label: 'Hold them to the contract', hint: 'Captain\'s command check', rec: ['bold', 'principled'], check: { skill: 'command', dc: 58 },
        success: { rep: 1 }, successText: ({ ctx }) => `${ctx.captain} reads the contract back to them, clause by clause. They pay in full.`,
        failure: { payoutMult: 0.7, rep: -2 }, failureText: () => 'The client digs in and the lawyers get involved. You settle at 70%.' }
    ]
  },
  {
    id: 'salvage-find',
    context: 'transit',
    weight: 7,
    title: 'Hulk Off the Lane',
    text: ({ ctx }) => `Sensors on the ${ctx.ship} pick up a drifting freighter hulk a few hours off the lane. No beacon, no life signs, and a cargo bay that looks intact.`,
    options: [
      { label: 'Claim it', hint: 'Engineering check, a day', rec: ['bold'], check: { skill: 'engineering', dc: 60 },
        success: { cash: 5500, delay: 1, memory: 'brought in a salvage claim' }, successText: () => 'The cargo is industrial filters, sealed and dry. A salvage buyer pays 5,500 GT for the lot.',
        failure: { hull: -8, delay: 1, injure: { who: 'crewA', days: [3, 6] } }, failureText: ({ ctx }) => `The hulk's hold is unstable. A bulkhead gives way and ${ctx.crewA} is hurt getting out.` },
      { label: 'Sell the coordinates', hint: '+900 GT', rec: ['careful'], effects: { cash: 900 },
        text: () => 'A salvage crew at the next station pays 900 GT for the location.' },
      { label: 'Report it as a possible wreck', hint: 'Someone may be looking for it', rec: ['principled'], effects: { rep: 2 },
        text: () => 'Traffic control logs it. A week later, a family in the Reach gets an answer they had stopped expecting.' }
    ]
  },
  {
    id: 'medical-divert',
    context: 'transit',
    weight: 6,
    condition: (s, e) => e.crew.length >= 2,
    title: 'Hurt Aboard',
    text: ({ ctx }) => `${ctx.crewA} was crushed by shifting cargo aboard the ${ctx.ship}. The medic kit can stabilise but not fix it. The nearest clinic is a day off course.`,
    options: [
      { label: 'Divert to the clinic', hint: 'A day and 900 GT', rec: ['principled', 'careful'], effects: { delay: 1, cash: -900, morale: 4, injure: { who: 'crewA', days: [3, 5] } },
        text: ({ ctx }) => `${ctx.crewA} is patched up properly and back on light duty within the week.` },
      { label: 'Keep going', rec: ['bold'], effects: { morale: -6, injure: { who: 'crewA', days: [9, 14] } },
        text: ({ ctx }) => `${ctx.crewA} spends the rest of the trip in a bunk, in a lot of pain. The crew notice who made that call.` }
    ]
  }
];

export const fleetCallsById = Object.fromEntries(FLEET_CALLS.map((c) => [c.id, c]));
