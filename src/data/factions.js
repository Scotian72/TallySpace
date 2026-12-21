// Factions (v3.5). Three powers own the stations of the Reach and the Shoals.
// You have a standing with each, earned by the work you do at their stations
// and the sides you take. Twice in a career they come into open conflict over
// a station, and you can pick a side, or stay out of it.
import { FRONTIER_STATIONS } from './frontierChart.js';

export const FACTIONS = {
  union: {
    name: 'Union of Inner Worlds', short: 'the Union', label: 'Union', color: '#60a5fa',
    blurb: 'Won the Meridian War two hundred years ago and has run the Reach ever since. The Patrol is theirs, and so are the customs rings and the bank. Order, paperwork, and a long memory for anyone who breaks either.',
    start: 50, derelictStart: 45
  },
  consortium: {
    name: 'Halvorsen Consortium', short: 'the Consortium', label: 'Consortium', color: '#f59e0b',
    blurb: 'Owns the ore, the refinery contracts and most of the patrol cutters in the Shoals. Pays well, plans in decades, and buys whatever it can\'t beat.',
    start: 40, derelictStart: 40
  },
  freeholds: {
    name: 'the Freeholds', short: 'the Freeholds', label: 'Freeholds', color: '#34d399',
    blurb: 'Independent stations bound by the old Drift Compact: if one is in trouble, the rest send help. No navy, no bank, and no love for anyone who wants to own them.',
    start: 45, derelictStart: 52
  },
  orthean: {
    name: 'Orthean Directorate', short: 'the Directorate', label: 'Orthean', color: '#f49776',
    blurb: 'Controls the patrol routes of the Red Verge. Directorate officers deny that there is any public right of transit through their territory.',
    start: 16, derelictStart: 16, contactRegion: 'red-verge'
  },
  tessaran: {
    name: 'Tessaran Exchange', short: 'the Exchange', label: 'Tessaran', color: '#72d9b6',
    blurb: 'A federation of ports with a shared registry for deals and disputes. Foreign ships can register at Mooring Nine.',
    start: 46, derelictStart: 46, contactRegion: 'tessaran-roads'
  },
  breakwater: {
    name: 'Breakwater Port Mutual', short: 'the Mutual', label: 'Breakwater', color: '#6dd3bf',
    blurb: 'A network of ports that funds ships, clinics and claim surveys from dues on working freight. It has crews to protect its members and expects approved carriers to show up.',
    start: 44, derelictStart: 44, contactRegion: 'breakwater'
  },
  'keel-syndic': {
    name: 'Keel Syndic', short: 'the Syndic', label: 'Keel Syndic', color: '#e5aa69',
    blurb: 'Breaker crews that maintain their own truce, cash markets and repair yards. Their harbour welcomes wanted captains who honour the berth agreement.',
    start: 38, derelictStart: 38, contactRegion: 'breakwater'
  }
};

export const FACTION_IDS = Object.keys(FACTIONS);

// Who owns each station at the start. Conflicts can change this.
export const STATION_FACTION = {
  'new-canaan': 'union',
  'kejik-gate': 'union',
  'arclight-yard': 'union',
  'vesta-ring': 'union',
  'lantern-gate': 'union',
  'halvorsen-deep': 'consortium',
  'saltmarsh': 'consortium',
  'hollow-drift': 'freeholds',
  'blackline-expanse': 'freeholds',
  'copperhead': 'freeholds',
  'pale-reef': 'freeholds',
  'wrens-edge': 'freeholds',
  ...Object.fromEntries(FRONTIER_STATIONS.map(({ id, owner }) => [id, owner]))
};

export const FACTION_RULES = {
  payPerPoint: 0.003,       // pay on jobs from their stations: ±15% at 0 or 100
  tradePerPoint: 0.0016,    // their markets: about 8% better or worse prices at the ends
  hostileBelow: 20,         // double dock fees, one fewer job posted
  allyAt: 75,               // one more job posted
  fadeAbove: 55,            // standing slowly fades back toward here
  fadePerDay: 0.06,
  jobSuccess: 0.4,          // standing per job delivered, at each end's owner
  jobFailure: -1,
  illegalUnion: -2,         // the Union hears about every shadow job
  convoyRobbed: -6,
  raidersBeaten: 2,
  customsSeized: -4,
  reliefPerUnit: 1 / 40,    // selling goods a station needs: up to +2 a sale
  reliefMax: 2,
  lawPerPoint: 0.012,       // Union standing scales customs searches: ×0.4 at 100, ×1.6 at 0
  sideWinCash: 6000,
  withdrawStanding: 6,
  sideWinStanding: 10,
  sideLoseStanding: -8,
  crisisPushPerJob: 4,      // once you've picked a side, each job for it in that region pushes the balance
  crisisSupplyPush: 2       // any delivery to the contested station helps whoever holds it
};

export function factionLabel(v) {
  if (v >= FACTION_RULES.allyAt) return 'Ally';
  if (v >= 55) return 'Friendly';
  if (v >= 35) return 'Neutral';
  if (v >= FACTION_RULES.hostileBelow) return 'Wary';
  return 'Hostile';
}

// The conflicts. `sides[0]` is the power pushing for change: it wins when the
// balance ends above zero. Balance drifts its way each day (it has the money)
// and jobs, choices and events push it either way.
export const CRISES = {
  copperhead: {
    title: 'The Copperhead question',
    sides: ['consortium', 'freeholds'],
    station: 'copperhead',
    region: 'shoals',
    startDay: [50, 70],
    days: 45,
    drift: 0.25,
    noise: 3.5,
    open: 'fx-copperhead-open',
    mid: 'fx-copperhead-blockade',
    end: 'fx-copperhead-end',
    reachDispatch: 'fx-copperhead-dispatch',
    relay: { station: 'kejik-gate', aidCost: 2800, aidPush: -16 },
    startNews: 'The Halvorsen Consortium has offered to buy Copperhead outright. Tamsin Rook has sent a dispatch to Reach brokers asking for help.',
    results: {
      consortium: {
        news: 'Copperhead has sold. The Consortium owns the refinery, the berths and the claims. Fuel there will cost more; the docks will be quieter.',
        owner: { copperhead: 'consortium' }, security: { copperhead: 10 }, fuel: { copperhead: 1.25 }
      },
      freeholds: {
        news: 'Copperhead has held. The Consortium has withdrawn its offer, and the refinery is selling fuel at a loss to celebrate.',
        owner: {}, security: {}, fuel: { copperhead: 0.9 }
      }
    }
  },
  blackline: {
    title: 'The Drift registration',
    sides: ['union', 'freeholds'],
    station: 'hollow-drift',
    region: 'reach',
    startDay: [95, 115],
    days: 45,
    drift: 0.25,
    noise: 3.5,
    open: 'fx-blackline-open',
    mid: 'fx-blackline-raid',
    end: 'fx-blackline-end',
    startNews: 'The Reach Patrol will register, inspect and tax every ship and camp in Hollow Drift and the Blackline. The Drift camps say no.',
    results: {
      union: {
        news: 'Hollow Drift is registered. A Patrol station sits at the heart of the Drift now. Safer lanes, and nowhere left to sell what you shouldn\'t have.',
        owner: { 'hollow-drift': 'union' }, security: { 'hollow-drift': 15, 'blackline-expanse': 8 }, fuel: {}
      },
      freeholds: {
        news: 'The Patrol has pulled its inspectors out of the Drift. The camps are still unregistered, still untaxed, and still a little lawless.',
        owner: {}, security: { 'hollow-drift': -5 }, fuel: {}
      }
    }
  }
};

export const CRISIS_IDS = Object.keys(CRISES);

const noted = [{ label: 'Noted', hint: '', effects: {}, text: () => 'The Reach moves on. So do you.' }];

const outcomeOf = (s, id) => s.factions?.crises?.[id] ?? {};
const sidedWith = (s, id) => {
  const crisis = outcomeOf(s, id);
  return crisis.withdrawn ? null : crisis.side;
};
const missedCall = (s, id) => {
  const side = sidedWith(s, id);
  return side ? { faction: { [side]: -3 } } : {};
};

export const FACTION_EVENTS = [
  {
    id: CRISES.copperhead.reachDispatch, scripted: true, context: 'docked', weight: 0,
    pass: { option: 2, hint: 'You miss the Reach pledge. You can still visit the Shoals before the vote.' },
    title: 'A dispatch from Copperhead',
    text: () => 'Tamsin Rook sent the same cable to every broker in the Reach. “We can keep the refinery open if the winter spares get here. Ask your gate broker about a bonded load.” The Consortium has sent its own circular. It wants local carriers to file support for the sale before the vote.',
    options: [
      { label: 'Pledge support for Copperhead', hint: 'Help their side of the vote now and unlock one relief shipment from Kejik Gate. Freeholds up, Consortium down.',
        effects: { faction: { freeholds: 6, consortium: -6 }, crisisSide: 'copperhead:freeholds', crisisPush: { copperhead: -8 } },
        text: () => 'Rook replies with a consignment number. The broker at Kejik Gate can put the spares on his next licensed barge.' },
      { label: 'File support for the sale', hint: 'Help the Consortium in the vote. Consortium up, Freeholds down.',
        effects: { faction: { consortium: 6, freeholds: -6 }, crisisSide: 'copperhead:consortium', crisisPush: { copperhead: 10 } },
        text: () => 'The Consortium puts your company on its list of carriers backing the sale. Rook gets a copy by morning.' },
      { label: 'Decide later in the Shoals', hint: 'Keep your standing with both sides. You can still hear their offers in the Shoals while the vote is open.',
        effects: {}, text: () => 'You file the dispatch with the sailing notices. Both offers will be waiting if you get there in time.' }
    ]
  },
  {
    id: 'fx-copperhead-open', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'Both sides move on to other carriers. The vote continues.',
      text: () => 'The Consortium agent and the barge captain stop waiting. Both take their offers down the row of berths.' },
    title: 'The Copperhead offer',
    text: ({ ctx }) => `The talk on every dock in the Shoals is the same. The Halvorsen Consortium has offered to buy Copperhead outright: refinery, berths and claims. Tamsin Rook, who owns a third of the refinery and speaks for the rest, says Copperhead isn't for sale. The Consortium says everything is, eventually.\n\nBoth sides are hiring carriers. A Consortium agent and a Copperhead barge captain both find ${ctx.captain} in the same afternoon, and both want to know whose side you're on.`,
    options: [
      { label: 'Carry for the Consortium', hint: 'Consortium up, Freeholds down, a 5,000 GT signing fee. Every job you run for Consortium stations in the Shoals pushes the buyout',
        effects: { faction: { consortium: 8, freeholds: -8 }, cash: 5000, crisisSide: 'copperhead:consortium' },
        text: () => 'You sign. The agent is pleased, and pays on the spot. Word reaches Copperhead before you leave the dock.' },
      { label: 'Run supplies for Copperhead', hint: 'Freeholds up, Consortium down. Every job you run for Freehold stations in the Shoals helps Copperhead hold out',
        effects: { faction: { freeholds: 8, consortium: -8 }, morale: 3, crisisSide: 'copperhead:freeholds' },
        text: () => 'Rook shakes your hand like it means something. It probably does: nobody else has said yes.' },
      { label: 'Stay out of it', hint: 'Nobody is grateful, and nobody is angry. Yet', effects: {},
        text: () => 'You tell them both the same thing: you carry cargo, not causes. Neither of them looks surprised.' }
    ]
  },
  {
    id: 'fx-copperhead-blockade', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'The blockade carries on. If the side you backed called you, they remember your silence.',
      effects: (s) => missedCall(s, 'copperhead'),
      text: () => 'The barges stay at anchor. By the next traffic report, the ship that took the call already has their thanks.' },
    title: 'Blockade at Copperhead',
    text: ({ s }) => `Consortium cutters have parked across the approach to Copperhead and are turning back ore barges "for inspection." The barge crews are on the open channel, asking any free ship to run their ore out, or at least to stand with them.${sidedWith(s, 'copperhead') === 'consortium' ? ' The Consortium would like you to help with the inspections.' : sidedWith(s, 'copperhead') === 'freeholds' ? ' Rook is asking for you by name.' : ''}`,
    options: [
      { label: 'Run a barge\'s ore past the cutters', hint: 'Navigation check. Copperhead\'s side gains a lot; the Consortium will know it was you', check: { skill: 'navigation', dc: 58 },
        success: { faction: { freeholds: 6, consortium: -6 }, crisisPush: { copperhead: -15 }, cash: 3000, xp: 15 },
        successText: ({ ctx }) => `${ctx.navigator} takes you through a gap the cutters didn't think was a gap. The ore sells, the barge crews cheer, and the Consortium writes your registry down.`,
        failure: { faction: { consortium: -8 }, crisisPush: { copperhead: -5 }, heat: 6, hull: -8 },
        failureText: () => 'A cutter clips you on the way past. You get some of the ore out, a dent in the hull, and a complaint lodged with the Patrol.' },
      { label: 'Report the blockade to the Union', hint: 'The Patrol doesn\'t like private navies', effects: { faction: { union: 3, consortium: -3 }, crisisPush: { copperhead: -6 } },
        text: () => 'The Patrol sends a polite message to the Consortium. The cutters move a little further out. It helps a little.' },
      { label: 'Help the cutters "inspect"', hint: 'The Consortium pays and remembers. The crew won\'t like it', effects: { faction: { consortium: 6, freeholds: -8 }, cash: 2000, crisisPush: { copperhead: 12 }, morale: -3 },
        text: () => 'You spend two days holding barges while Consortium inspectors take their time. It pays. Nobody aboard talks about it.' },
      { label: 'Keep your head down', hint: 'Nothing', effects: {}, text: () => 'You dock, do your business, and leave by the far approach.' }
    ]
  },
  {
    id: 'fx-copperhead-end', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'The result stays in Regions and the news log.', text: () => 'The vote is settled. Business goes on.' },
    title: ({ s }) => (outcomeOf(s, 'copperhead').winner === 'consortium' ? 'Copperhead has sold' : 'Copperhead has held'),
    text: ({ s }) => {
      const c = outcomeOf(s, 'copperhead');
      const won = c.side && c.side === c.winner;
      const base = c.winner === 'consortium'
        ? 'The vote was close, and then it wasn\'t. Tamsin Rook signed the papers in the bar where Copperhead settles its claims, and the Consortium flag went up over the refinery the next morning.'
        : 'The Consortium withdrew its offer on a Tuesday, with a statement about "long-term value." Copperhead threw a party that used up most of a month\'s fuel and nobody minded.';
      if (c.withdrawn) return `${base}\n\nYou withdrew your backing before the vote. Rook still remembers your first answer.`;
      if (!c.side) return `${base}\n\nYou stayed out of it. Both sides noticed, and neither will hold it against you for long.`;
      return `${base}\n\n${won ? 'You backed the winning side, and it remembers its friends.' : 'You backed the losing side. The winners remember that too.'}`;
    },
    options: noted
  },
  {
    id: 'fx-blackline-open', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'The Patrol and the camps find other carriers.',
      text: () => 'The camps strike your ship from the short list. Okafor’s office marks the invitation unanswered.' },
    title: 'The Drift registration',
    text: ({ ctx }) => `Commissioner Adaeze Okafor of the Reach Patrol has announced that every ship, camp and still in Hollow Drift and the Blackline will be registered, inspected and taxed by the end of the quarter. The Drift camps have never paid anyone for anything, and say they won't start now.\n\nOkafor wants carriers to move her inspectors and their kit. The camps want carriers who will warn them, and keep running what they need. ${ctx.crewA} points out that you can't do both.`,
    options: [
      { label: 'Carry the Patrol\'s inspectors', hint: 'Union up, Freeholds down, your record cleaned a little and 4,000 GT. Every job you run for Union stations in the Reach pushes registration',
        effects: { faction: { union: 8, freeholds: -8 }, heat: -10, cash: 4000, crisisSide: 'blackline:union' },
        text: () => 'Okafor\'s office sends a contract and a stack of forms. Your record looks a little cleaner by the end of the week.' },
      { label: 'Stand with the Drift', hint: 'Freeholds up, Union down, and the Patrol will look at you harder. Every job you run for Freehold stations in the Reach helps the camps',
        effects: { faction: { freeholds: 8, union: -6 }, heat: 6, crisisSide: 'blackline:freeholds' },
        text: () => 'A camp boss you have never met sends a crate of something that is technically not whisky. The Patrol sends a note to your file.' },
      { label: 'Stay out of it', hint: 'Keep flying', effects: {},
        text: () => 'You keep flying. The Drift has a long memory, and so does the Union, but neither of them is thinking about you.' }
    ]
  },
  {
    id: 'fx-blackline-raid', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'The camp gets help from another ship. The side that asked you remembers.',
      effects: (s) => missedCall(s, 'blackline'),
      text: () => 'A Freehold tug heads in while you keep to your own work. The call sign on the rescue bulletin belongs to somebody else.' },
    title: 'The raid at Camp Seven',
    text: ({ s }) => `A Patrol raid on a Hollow Drift camp has gone wrong. A still exploded, a cutter was holed, and forty people are stuck in a camp with a dead air plant. The Patrol wants it sealed off until they've decided who to arrest.${sidedWith(s, 'blackline') === 'union' ? ' Okafor\'s office has asked for your help keeping the cordon.' : sidedWith(s, 'blackline') === 'freeholds' ? ' The camps are asking every friend they have.' : ''}`,
    options: [
      { label: 'Fly in air and pull people out', hint: 'Engineering check. The Drift will never forget it; the Patrol won\'t either', check: { skill: 'engineering', dc: 55 },
        success: { faction: { freeholds: 8, union: -2 }, rep: 3, morale: 5, crisisPush: { blackline: -12 }, xp: 15 },
        successText: ({ ctx }) => `${ctx.engineer} rigs a hose to the camp's dead plant and keeps it breathing while you bring people out four at a time. Okafor watches from the cordon and doesn't stop you.`,
        failure: { faction: { freeholds: 4, union: -4 }, hull: -8, crisisPush: { blackline: -5 } },
        failureText: () => 'The camp\'s docking collar tears loose with you on it. You get some of them out. Not all.' },
      { label: 'Help the Patrol hold the cordon', hint: 'The Union is grateful. The camps, and your crew, are not', effects: { faction: { union: 6, freeholds: -10 }, crisisPush: { blackline: 12 }, morale: -5 },
        text: () => 'You hold position for two days while the Patrol decides. They decide in the end, and the camp is evacuated. Everyone aboard knows what it cost.' },
      { label: 'Stay clear', hint: 'Nothing', effects: {}, text: () => 'You stay clear. Somebody else goes in. You hear later that it was a Freehold tug with three crew.' }
    ]
  },
  {
    id: 'fx-blackline-end', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'The result stays in Regions and the news log.', text: () => 'The dispute is settled. Business goes on.' },
    title: ({ s }) => (outcomeOf(s, 'blackline').winner === 'union' ? 'Hollow Drift is registered' : 'The Drift stays free'),
    text: ({ s }) => {
      const c = outcomeOf(s, 'blackline');
      const won = c.side && c.side === c.winner;
      const base = c.winner === 'union'
        ? 'The last camp signed on a Thursday. The Patrol has a station in the middle of Hollow Drift now, bright and clean and full of forms. The lanes are safer. The Drift is quieter, and not all of that is good.'
        : 'Commissioner Okafor has been "reassigned to the inner worlds." The inspectors have gone home, and the camps are exactly as unregistered as they were.';
      if (c.withdrawn) return `${base}\n\nYou withdrew your backing before it was settled. The side you left remembers.`;
      if (!c.side) return `${base}\n\nYou stayed out of it, and nobody holds it against you.`;
      return `${base}\n\n${won ? 'You were on the side that won. It pays its debts.' : 'You were on the side that lost. That will take a while to live down.'}`;
    },
    options: noted
  }
];
