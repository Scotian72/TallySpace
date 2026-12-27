// What happens at an action point. These are scripted events: the course
// starts them when the ship reaches a place where something is waiting.
// ctx.point is the place's name ("the Static"), ctx.Point the same capitalised.
import { formatTallies } from '../currency.js';
import { CONTRACT_TYPES } from './rules.js';
import * as Trade from '../engine/Trade.js';
import { waypointRescueBlocker } from '../engine/Characters.js';
import { GOODS } from './trade.js';

const armed = (s) => (typeof s.ship.compartments.weaponsBay === 'number' ? null : 'No weapons aboard');
// Average security of the two ends of the lane you're on.
const laneSecurity = (s) => {
  const plan = s.ship.travelPlan;
  if (!plan) return s.securityOf(s.ship.location);
  return (s.securityOf(plan.from) + s.securityOf(plan.to)) / 2;
};
export const raiderThreat = (s) => Math.round(30 + (100 - laneSecurity(s)) * 0.45);
const illegalJob = (s) => !!CONTRACT_TYPES[s.ship.activeContract?.type]?.illegal;
const carryingContraband = (s) => illegalJob(s) || Trade.hasIllegal(s);
const heat = (s) => s.heat ?? 0;

// Original signals heard on the Free Fleet band before answering the Long Road watch.
export const ECHO_LINES = [
  'A handshake tone on a band nobody has used in two hundred years. It repeats three times and stops.',
  'The same tone, then a string of numbers the Kittiwake\'s navigation core knows: a heading, out past the charts.',
  'A voice this time, old recording or not, nobody can say: "Petrel, Petrel, this is Long Road. Porch light is on."',
  'The signal is stronger here, and closer. Whoever is sending it is listening for an answer.'
];

export const WAYPOINT_EVENTS = [
  {
    id: 'wp-pirates', scripted: true, context: 'transit', weight: 0,
    title: ({ ctx }) => `Raiders at ${ctx.point}`,
    text: ({ s, ctx }) => `Two hulls come out from behind cover at ${ctx.point}, running without transponders. Threat ${raiderThreat(s)} against your combat rating ${s.getCombatRating()}. A voice on the open channel: "Cut your drive and open the hold."`,
    options: [
      { label: 'Fight', hint: 'A fight, round by round. Win and the Patrol pays a bounty', requires: armed,
        effects: { combat: 'raiders' }, text: () => 'You bring the guns up and turn to meet them.' },
      { label: 'Run for it', hint: 'Navigation check; a faster ship helps', check: { skill: 'navigation', dc: 58, bonus: (s) => Math.round((s.getSpeed() - 1) * 40) },
        success: { fuel: -6, xp: 15, morale: 2 }, successText: ({ ctx }) => `${ctx.navigator} throws her into the rocks and out the far side. Expensive on fuel. Worth it.`,
        failure: { fuel: -6, hull: -10, compartment: { engines: -6 } }, failureText: () => 'They catch your drive section with a lucky shot before you get clear.' },
      { label: 'Pay them off', hint: ({ s }) => `Pay ${formatTallies(800 + raiderThreat(s) * 25)} · −3 morale · safe passage`, requires: (s) => (s.company.cash >= 800 + raiderThreat(s) * 25 ? null : 'Not enough cash'),
        effects: (s) => ({ cash: -(800 + raiderThreat(s) * 25), morale: -3 }), text: () => 'You pay. They take it and go. The crew doesn\'t say much for a while.' },
      { label: 'Open the hold and let them take the cargo', hint: ({ s }) => `Lose your trade goods (about ${formatTallies(Trade.holdValueAtCost(s))} at cost); nobody gets hurt`,
        requires: (s) => (Trade.holdUsed(s) ? null : 'No trade goods aboard'),
        effects: { goodsShare: 1, morale: -2 }, text: () => 'They match course, cut the cargo free and haul it away. Nobody fires a shot.' },
      { label: 'Bluff: claim a Patrol escort is a jump behind', hint: 'Command check', check: { skill: 'command', dc: 64 },
        success: { xp: 15, morale: 4 }, successText: ({ ctx }) => `${ctx.captain} says it flatly enough that they believe it. They're gone in a minute.`,
        failure: { hull: -12, cash: -600 }, failureText: () => 'They don\'t believe a word. They take what they can reach and leave you scorched.' }
    ]
  },
  {
    id: 'wp-debris', scripted: true, context: 'transit', weight: 0,
    title: ({ ctx }) => `Debris at ${ctx.point}`,
    text: ({ ctx }) => `${ctx.Point} is full of loose rock and older junk tonight, tumbling slowly across the lane.`,
    options: [
      { label: 'Thread it at speed', hint: 'Navigation check', check: { skill: 'navigation', dc: 52 },
        success: { xp: 12 }, successText: ({ ctx }) => `${ctx.navigator} finds a line through and doesn't lift off it once.`,
        failure: { hull: -9, compartment: { sensors: -5 } }, failureText: () => 'A tumbling chunk catches the sensor mast on the way through.' },
      { label: 'Slow down and pick through', hint: 'A day slower, a little fuel', effects: { delay: 1, fuel: -2 }, text: () => 'You crawl through on manoeuvring jets. Nothing touches you.' }
    ]
  },
  {
    id: 'wp-ion', scripted: true, context: 'transit', weight: 0,
    title: ({ ctx }) => `Ion storm in ${ctx.point}`,
    text: ({ ctx }) => `${ctx.Point} has flared up. The sensors are white noise and every panel aboard is crackling.`,
    options: [
      { label: 'Power down and ride it out', hint: 'A day slower; a long cold day', effects: { delay: 1, fatigue: 4 }, text: () => 'You sit dark and cold for a day while the storm burns itself out. Nothing breaks.' },
      { label: 'Push through on shielded systems', hint: 'Engineering check', check: { skill: 'engineering', dc: 54 },
        success: { xp: 12 }, successText: ({ ctx }) => `${ctx.engineer} reroutes everything through the shielded bus and you come out the far side with the lights still on.`,
        failure: { compartment: { sensors: -10, engines: -6 } }, failureText: () => 'Something arcs in the sensor array and the drive coughs. You get through, with repairs to pay for.' }
    ]
  },
  {
    id: 'wp-patrol', scripted: true, context: 'transit', weight: 0,
    title: ({ ctx }) => `Patrol checkpoint at ${ctx.point}`,
    text: ({ s, ctx }) => `A Patrol cutter at ${ctx.point} signals you to heave to for inspection.${carryingContraband(s) ? ' The hold has something in it that would not survive a close look.' : ''}${heat(s) >= 15 ? ' Your record is already on their screen.' : ''}`,
    options: [
      { label: 'Heave to and let them look', hint: 'Fine if your record or your cargo is bad',
        effects: (s) => {
          if (carryingContraband(s)) return { cash: -Math.round(1200 + heat(s) * 40), heat: 12, ...(illegalJob(s) ? { contractAdj: -40 } : {}), ...(Trade.hasIllegal(s) ? { seizeIllegal: true } : {}) };
          if (heat(s) >= 15) return { cash: -Math.round(heat(s) * 40), heat: -6 };
          return { rep: 1, heat: -2 };
        },
        text: ({ s }) => (carryingContraband(s) ? 'They find it. A fine, a mark on your record, and the cargo they don\'t seize is now much harder to deliver.'
          : heat(s) >= 15 ? 'They fine you for your record and let you go, with a lecture.' : 'Clean. They wave you on, and log it.') },
      { label: 'Run for it', hint: 'Navigation check; raises your record either way', check: { skill: 'navigation', dc: 60, bonus: (s) => Math.round((s.getSpeed() - 1) * 40) },
        success: { heat: 6, fuel: -4 }, successText: () => 'You\'re over the horizon before the cutter turns. They\'ll have your registry, though.',
        failure: { heat: 14, hull: -8, cash: -1000 }, failureText: () => 'The cutter is faster than it looks. A warning shot, a boarding, a fine and a bigger mark on your record.' },
      { label: 'Offer a "processing fee"', hint: 'Command check; 800 GT', requires: (s) => (s.company.cash >= 800 ? null : 'Needs 800 GT'), check: { skill: 'command', dc: 55 },
        success: { cash: -800 }, successText: () => 'The lieutenant pockets it and finds nothing worth finding.',
        failure: { cash: -800, heat: 10 }, failureText: () => 'Wrong lieutenant. You lose the money and gain a note on your record for trying.' }
    ]
  },
  {
    id: 'wp-merchant', scripted: true, context: 'transit', weight: 0,
    pass: { option: 4, hint: 'The convoy moves out of trading range.' },
    title: ({ ctx }) => `Convoy at ${ctx.point}`,
    text: ({ ctx }) => `Three slow freighters and one tired escort are crossing ${ctx.point}. Their lead hails you, friendly enough: fuel to sell, news to swap.`,
    options: [
      { label: 'Buy fuel from them', hint: 'Up to 20 units, at a quarter over the station price',
        requires: (s) => (s.ship.fuel >= s.getFuelCapacity() ? 'Tanks are full' : s.company.cash < 200 ? 'No cash' : null),
        effects: (s) => {
          const price = Math.round(s.fuelPriceAt(s.ship.travelPlan?.to ?? s.ship.location) * 1.25);
          const units = Math.max(0, Math.min(20, s.getFuelCapacity() - s.ship.fuel, Math.floor(Math.max(0, s.company.cash) / price)));
          return { fuel: units, cash: -units * price };
        },
        text: () => 'Hoses across, money across, and they\'re on their way.' },
      { label: 'Trade with them', labelFn: ({ s }) => (Trade.convoyOffer(s).mode === 'sell' ? 'Sell them your cargo' : `Buy their spare ${GOODS[Trade.convoyOffer(s).good].short.toLowerCase()}`),
        hint: ({ s }) => { const o = Trade.convoyOffer(s); return o.mode === 'sell' ? `${o.qty} units for ${formatTallies(o.total)} (you paid ${formatTallies(o.basis)}). A fair flat price, no haggling` : `${o.qty} units at ${formatTallies(o.price)} each, under most station prices`; },
        requires: (s) => { const o = Trade.convoyOffer(s); return o.mode === 'buy' && !o.qty ? 'No hold space or cash' : null; },
        effects: { convoyTrade: true }, text: () => 'Cargo across on a tether line, money across the net. Everyone is happy, or close enough.' },
      { label: 'Swap news about the lanes ahead', hint: 'A clearer forecast for the rest of the trip', effects: { intel: 0.85, morale: 2 }, text: () => 'They tell you what they saw on the way in. Some of it is even true.' },
      { label: 'Rob them', hint: 'A fight with their escort. Piracy: a big payday, a record, and a name', requires: armed,
        effects: { combat: 'convoy' }, text: () => 'You run out the guns and tell the convoy to heave to. Their escort turns to meet you.' },
      { label: 'Wave and fly on', hint: 'Nothing', effects: {}, text: () => 'A wave across the dark, and they\'re gone.' }
    ]
  },
  {
    id: 'wp-distress', scripted: true, context: 'transit', weight: 0,
    pass: { option: 1, hint: 'Station traffic assigns a rescue ship. Your crew would rather have answered.' },
    title: ({ ctx }) => `Distress call at ${ctx.point}`,
    text: ({ ctx }) => `A distress beacon is pulsing somewhere in ${ctx.point}: a small ship, a weak signal, nobody answering voice. Out here a beacon is either somebody in trouble or somebody setting a trap.`,
    options: [
      { label: 'Go in carefully and help', hint: 'Navigation check; good sensors help. A day either way', check: { skill: 'navigation', dc: 50, bonus: (s) => Math.round((s.getSensorProfile().score - 50) / 3) },
        success: { rep: 3, morale: 4, xp: 15, cash: 900, delay: 1 }, successText: () => 'A prospector with a dead reactor and two days of air. You tow them clear and they pay what they can. Word gets around.',
        failure: { hull: -10, delay: 1, rep: 1 }, failureText: () => 'It\'s a lure. Raiders are waiting behind the beacon. You get out with a scorched hull and a story.' },
      { label: 'Relay it to station traffic and fly on', hint: 'A rescue ship takes the call. Your crew loses a little morale.', effects: { morale: -2, relayDistress: true }, text: () => 'Traffic repeats the coordinates and puts out the call. Your crew leaves the channel open.' },
      { label: 'Bring a survivor aboard', hint: 'Navigation check · five fuel and a day on success. A survivor may sign at the next port.',
        requires: waypointRescueBlocker, check: { skill: 'navigation', dc: 52, bonus: (s) => Math.round((s.getSensorProfile().score - 50) / 3) },
        success: { waypointRescue: true, fuel: -5, delay: 1, rep: 2, morale: 3 },
        successText: () => 'The lock cycles and a survivor gets through. They ask you to take them ashore before anyone talks work.',
        failure: { delay: 1, fuel: -2, relayDistress: true },
        failureText: () => 'The docking collar will not hold. The survivor reads their beacon position back to you, and station traffic sends a tug.' }
    ]
  },
  {
    id: 'wp-raid-wreck', scripted: true, context: 'transit', weight: 0,
    title: ({ ctx }) => `One suit beacon at ${ctx.point}`,
    text: ({ ctx }) => `A freighter at ${ctx.point} has been shot through the cargo doors. Somebody switched the transponder off before they left. One person in a pressure suit is answering on the emergency band.`,
    pass: { option: 1, hint: 'Station traffic can send someone. The survivor’s suit air is already low.' },
    options: [
      { label: 'Bring the survivor aboard', hint: 'Navigation check · five fuel and a day on success',
        requires: waypointRescueBlocker, check: { skill: 'navigation', dc: 48, bonus: (s) => Math.round((s.getSensorProfile().score - 50) / 3) },
        success: { waypointRescue: 'raid', fuel: -5, delay: 1, morale: 3, rep: 2 },
        successText: () => 'You clip their suit line to the rail and the lock closes with both of you inside. They spend the first hour asking who else answered.',
        failure: { delay: 1, fuel: -2, relayDistress: true },
        failureText: () => 'The wreck rolls and you have to pull clear. You keep talking until station traffic has a bearing.' },
      { label: 'Relay the beacon and keep moving', effects: { relayDistress: true, morale: -2 },
        text: () => 'You pass the suit channel to station traffic. Somebody answers from a tug further up the lane.' }
    ]
  },
  {
    id: 'wp-salvage', scripted: true, context: 'transit', weight: 0,
    pass: { option: 1, hint: 'The pod drops out of reach.' },
    title: ({ ctx }) => `Something drifting at ${ctx.point}`,
    text: ({ ctx }) => `Sensors find a cargo pod drifting in ${ctx.point}, its beacon long dead. No markings anyone can read.`,
    options: [
      { label: 'Bring it aboard', hint: 'Engineering check', check: { skill: 'engineering', dc: 50 },
        success: (s) => ({ cash: 1200 + Math.round(s.getCargoCapacity() * 6), xp: 10 }), successText: () => 'Machine parts, still sealed. A broker at the next station will take the lot.',
        failure: { hull: -6, delay: 1 }, failureText: () => 'The pod tumbles at the wrong moment and dents the cargo doors. You leave it and lose most of a day.' },
      { label: 'Leave it', hint: 'Nothing', effects: {}, text: () => 'You log it and fly on.' }
    ]
  },
  {
    id: 'wp-echo', scripted: true, context: 'transit', weight: 0,
    pass: { hint: 'The signal goes quiet before you can answer or record it.',
      text: () => 'The old band falls silent. The log keeps only the time and frequency.' },
    title: () => 'A signal on an old band',
    text: ({ s }) => `Halfway across ${s.ship.travelPlan ? 'the lane' : 'the dark'}, the Kittiwake's old comms core wakes up on its own. ${ECHO_LINES[Math.min(ECHO_LINES.length - 1, (s.echoes ?? []).length)]}`,
    options: [
      { label: 'Answer with her old call sign', hint: 'Somebody might hear', effects: { echo: 'answered', morale: 3 }, text: () => 'You send it once, the way the logs say she used to. The band goes quiet. Then, very faintly, a single tone back.' },
      { label: 'Record it and stay silent', hint: 'Safer', effects: { echo: 'recorded' }, text: () => 'You record every second of it and keep your own transmitters cold.' }
    ]
  }
];
