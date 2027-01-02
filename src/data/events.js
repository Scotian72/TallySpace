// Choice events. The EventDirector picks one now and then while the ship is
// in transit ("transit") or sitting in port ("docked").
//
// ctx gives every event the same cast to write about:
//   captain, crewA, crewB (two different crew members), engineer, navigator,
//   here / dest (system names), contract (active contract type or null)
//
// Option fields:
//   label, hint      button text and a one-line note under it
//   requires(s,ctx)  returns a reason string when the option is unavailable
//   check            { skill: 'engineering'|'navigation'|'command', dc }
//                    a d100 roll against the best qualified crew member
//   effects          applied when there is no check
//   success/failure  applied on a passed/failed check
//   text / successText / failureText  the outcome line shown to the player
//
// Effect keys: cash, fuel, hull, compartment{key:delta}, morale, fatigue,
//   loyalty, moraleOf{who,amount}, rep, xp, delay, injure{who,days:[a,b]},
//   recruit, payoutMult, heal
// Reach and rival keys: standing (current station), rivalStrength,
//   rivalRelation, loseCrew (who), raiseOf{who,pct}, rivalOutcome
//   ('bought'|'hired'|'folded'), hireRival, standingAt{id,amount} (a named station)
//
// `scripted: true` events never fire at random; the game starts them itself.

import { formatTallies } from '../currency.js';
import { INTRODUCTION_EVENTS } from './introductions.js';
import { SURVIVOR_SCENES } from '../engine/SurvivorBonds.js';
import { CHARACTER_EVENTS } from './characters.js';
import { WAYPOINT_EVENTS } from './waypointEvents.js';
import { FACTION_EVENTS } from './factions.js';

const rivalActive = (s) => s.reach?.rival && s.reach.rival.status !== 'gone';
const cashAtLeast = (n) => (s) => (s.company.cash >= n ? null : `Needs ${formatTallies(n)}`);
// Where the ship is, or is headed: Shoals events only happen beyond the gate.
const inShoals = (s) => s.region === 'shoals';
const at = (...ids) => (s) => !s.ship.travelPlan && ids.includes(s.ship.location);
const headingTo = (...ids) => (s) => Boolean(s.ship.travelPlan) && ids.includes(s.ship.travelPlan.to);

export const EVENTS = [
  {
    id: 'distress-beacon',
    pass: { option: 2, hint: 'The crew relays the call and loses morale.' },
    context: 'transit',
    weight: 10,
    title: 'Distress Beacon',
    text: ({ ctx }) => `A weak distress call pulses from a mining skiff drifting off the lane. ${ctx.navigator} reads two life signs and a dead reactor. Stopping will cost fuel and time.`,
    options: [
      { label: 'Answer the call', hint: 'Costs fuel and a day; the Reach will hear about it', effects: { fuel: -6, delay: 1, rep: 5, morale: 4 }, text: () => 'You tow the skiff to safety. The miners send word ahead, and the crew walks a little taller.' },
      { label: 'Strip the skiff for parts', hint: 'Engineering check', check: { skill: 'engineering', dc: 62 },
        success: { cash: 2200, rep: -2 }, successText: ({ ctx }) => `${ctx.engineer} pulls a working regulator worth 2,200 GT. You leave the miners a beacon relay and a promise to report them. It doesn't feel great.`,
        failure: { hull: -5, injure: { who: 'engineer', days: [2, 4] }, rep: -3 }, failureText: ({ ctx }) => `A pressure seal blows. ${ctx.engineer} is hurt and the hull takes a hit. Word gets around that you went looting.` },
      { label: 'Log it and keep course', hint: 'The crew will remember', effects: { morale: -4 }, text: () => 'You relay the coordinates to traffic control and keep going. Nobody says much at dinner.' }
    ]
  },
  {
    id: 'customs-inspection',
    context: 'transit',
    weight: 8,
    condition: (s) => Boolean(s.ship.activeContract),
    title: 'Customs Cutter',
    text: ({ ctx }) => `A customs cutter hails you and orders a full cargo inspection. That usually means a day sitting in a holding pattern while they open every crate.`,
    options: [
      { label: 'Comply and wait', hint: 'Lose a day', effects: { delay: 1, fatigue: 3 }, text: () => 'They find nothing and wave you on a day later.' },
      { label: 'Talk your way through', hint: 'Command check', check: { skill: 'command', dc: 60 },
        success: { rep: 1 }, successText: ({ ctx }) => `${ctx.captain}'s paperwork is perfect and the inspector is bored. You're cleared in an hour.`,
        failure: { delay: 2, cash: -600 }, failureText: () => 'The inspector takes it personally. Two days and a 600 GT "processing fee".' },
      { label: 'Pay the expedite fee', hint: '450 GT', requires: (s) => (s.company.cash >= 450 ? null : 'Not enough cash'), effects: { cash: -450 }, text: () => 'A 450 GT "priority processing" fee gets you waved straight through.' }
    ]
  },
  {
    id: 'micrometeoroids',
    context: 'transit',
    weight: 10,
    title: 'Micrometeoroid Shower',
    text: ({ ctx }) => `Proximity alarms. A debris stream is crossing your lane faster than the charts said it would. ${ctx.navigator} has about ninety seconds to decide.`,
    options: [
      { label: 'Thread the gap', hint: 'Navigation check', check: { skill: 'navigation', dc: 64 },
        success: { xp: 15, morale: 2 }, successText: ({ ctx }) => `${ctx.navigator} slides through without a scratch. Someone starts a slow clap on the bridge.`,
        failure: { hull: -9, compartment: { sensors: -6 } }, failureText: () => 'You clip the edge of the stream. Hull and sensor arrays take hits.' },
      { label: 'Go around it', hint: 'Safe, but costs fuel and a day', effects: { fuel: -5, delay: 1 }, text: () => 'The long way around costs fuel and a day, but the paint stays on.' },
      { label: 'Brace and push through', hint: 'Certain hull damage, no delay', effects: { hull: -6 }, text: () => 'You ride it out with the blast shields down. The hull rings like a bell.' }
    ]
  },
  {
    id: 'coolant-leak',
    context: 'transit',
    weight: 9,
    title: 'Coolant Leak',
    text: ({ ctx }) => `The reactor temperature is creeping up. ${ctx.engineer} traces it to a cracked coolant line behind a panel nobody has opened in ten years.`,
    options: [
      { label: 'Fix it in flight', hint: 'Engineering check', check: { skill: 'engineering', dc: 58 },
        success: { xp: 15, compartment: { reactor: 4 } }, successText: ({ ctx }) => `${ctx.engineer} welds a sleeve over the crack and replaces two rotten gaskets while in there. The reactor runs better than before.`,
        failure: { compartment: { reactor: -10 }, fatigue: 6 }, failureText: () => 'The patch fails twice. The reactor ends up limping and everyone pulls double shifts.' },
      { label: 'Throttle down and limp', hint: 'Lose a day, burn extra fuel', effects: { delay: 1, fuel: -4, compartment: { reactor: -3 } }, text: () => 'You run the reactor cold and crawl the rest of the way.' }
    ]
  },
  {
    id: 'crew-dispute',
    pass: { option: 2, hint: 'The dispute goes unresolved and morale falls.' },
    context: 'any',
    weight: 7,
    condition: (s) => s.activeCrew().length >= 3,
    title: 'Words in the Galley',
    text: ({ ctx }) => `${ctx.crewA} and ${ctx.crewB} have been sniping at each other for days over watch rotations. It boiled over at dinner and now half the crew has picked a side.`,
    options: [
      { label: 'Take a side', labelFn: ({ ctx }) => `Back ${ctx.crewA}`, hint: 'One wins, one sulks', effects: { moraleOf: [{ who: 'crewA', amount: 8 }, { who: 'crewB', amount: -12 }] }, text: ({ ctx }) => `You side with ${ctx.crewA}. ${ctx.crewB} goes quiet in a way you don't like.` },
      { label: 'Sit them both down', hint: 'Command check', check: { skill: 'command', dc: 60 },
        success: { morale: 4, loyalty: 2 }, successText: ({ ctx }) => `It takes an hour and a pot of terrible coffee, but ${ctx.crewA} and ${ctx.crewB} shake on a new rotation. The whole ship relaxes.`,
        failure: { morale: -5 }, failureText: () => 'The meeting turns into a shouting match. Now everyone is annoyed, including you.' },
      { label: 'Let them sort it out', hint: 'Morale slips', effects: { morale: -3, moraleOf: [{ who: 'crewA', amount: -4 }, { who: 'crewB', amount: -4 }] }, text: () => 'You stay out of it. It simmers.' }
    ]
  },
  {
    id: 'pirate-shadow',
    context: 'transit',
    weight: 8,
    condition: (s) => s.travelDestination()?.security < 60 || s.currentSystem.security < 60,
    title: 'Contact on the Long Scope',
    text: ({ ctx }) => `An unregistered corvette has matched your course for six hours. A tight-beam message arrives: "Toll lane. Ten percent of your cargo or we take it all."`,
    options: [
      { label: 'Run for it', hint: 'Navigation check, burns fuel', check: { skill: 'navigation', dc: 66 },
        success: { fuel: -8, xp: 20, morale: 4 }, successText: ({ ctx }) => `${ctx.navigator} pours on everything the engines have and loses them in a sensor shadow. Expensive, but you're free.`,
        failure: { fuel: -8, hull: -12, compartment: { engines: -6 } }, failureText: () => 'They catch you anyway and rake the hull before losing interest.' },
      { label: 'Pay the toll', hint: ({ s }) => `Pay ${formatTallies(Math.max(800, Math.round((s.ship.activeContract?.payout ?? 6000) * 0.1)))} · −3 morale · safe passage`, effects: (s) => ({ cash: -Math.max(800, Math.round((s.ship.activeContract?.payout ?? 6000) * 0.1)), morale: -3 }), text: () => 'You pay. They peel off. The crew is quiet and nobody looks at the cargo hold.' },
      { label: 'Stand and fight', hint: 'Command check; weapons bay and a turret help', requires: (s) => (typeof s.ship.compartments.weaponsBay === 'number' ? null : 'No weapons aboard'), check: { skill: 'command', dc: 72, bonus: (s) => (s.hasModule('turret-hardpoint') ? 15 : 0) + Math.round(((s.ship.compartments.weaponsBay ?? 50) - 60) / 3) },
        success: { rep: 6, cash: 1500, xp: 25, morale: 6 }, successText: () => 'Two warning shots and they decide you are not worth it. A 1,500 GT bounty from the lane authority comes through the next day.',
        failure: { hull: -16, injure: { who: 'random', days: [3, 6] }, morale: -4 }, failureText: () => 'You win, technically. The hull is scorched and someone is in the medical bay.' }
    ]
  },
  {
    id: 'stowaway',
    pass: { hint: 'The stowaway slips away at the next port. You miss a chance to hire them.',
      text: () => 'The crew leave out a blanket. At the next berth the blanket is folded and the stowaway is gone.' },
    context: 'transit',
    weight: 5,
    title: 'Stowaway',
    text: ({ ctx }) => `${ctx.crewA} finds a teenager curled up behind the water recyclers, half-frozen and clutching a toolkit. They say they're good with engines and need to get out of ${ctx.here}.`,
    options: [
      { label: 'Offer them a job', hint: 'Permanent hire · daily wages and a berth until they leave', requires: (s) => (s.hasOpenBunk() ? null : 'No bunk free'), effects: { recruit: true, morale: 3 }, text: () => 'You hand them a jumpsuit and put them on the maintenance rota. They work harder than anyone aboard.' },
      { label: 'Drop them at the next station', hint: 'Small fuel cost, the kind thing to do', effects: { fuel: -2, rep: 2 }, text: () => 'You find them a bunk at the next stop and slip them enough Galactic Tallies for a week. They promise to pay you back.' },
      { label: 'Turn them in', hint: 'Bounty from station security', effects: { cash: 500, morale: -6 }, text: () => 'Station security pays a 500 GT finder\'s fee. The crew doesn\'t talk to you for a while.' }
    ]
  },
  {
    id: 'sensor-ghost',
    pass: { option: 1, hint: 'The contact falls out of sensor range.' },
    context: 'transit',
    weight: 6,
    title: 'Sensor Ghost',
    text: ({ ctx }) => `Something that isn't on any chart is reflecting your scans: a gravity shadow, maybe an uncharted rock. Survey data like this sells.`,
    options: [
      { label: 'Take readings', hint: 'Navigation check, costs a day', check: { skill: 'navigation', dc: 60, bonus: (s) => (s.hasModule('sensor-suite') ? 12 : 0) },
        success: { cash: 3200, delay: 1, xp: 15 }, successText: () => 'Clean data on an uncharted rock. The Kejik survey office pays 3,200 GT for it.',
        failure: { delay: 1, fatigue: 4 }, failureText: () => 'A day of scans turns up nothing but noise.' },
      { label: 'Ignore it', hint: 'Nothing happens', effects: {}, text: () => 'Probably nothing. Probably.' }
    ]
  },
  {
    id: 'spoiled-stores',
    context: 'transit',
    weight: 6,
    title: 'Spoiled Stores',
    text: ({ ctx }) => `A freezer failed overnight. Half your food stores are ruined, and ${ctx.crewB} is already counting meals out loud.`,
    options: [
      { label: 'Buy from a passing trader', hint: '900 GT', requires: (s) => (s.company.cash >= 900 ? null : 'Not enough cash'), effects: { cash: -900 }, text: () => 'A hauler sells you crates of noodles and dried fruit at robbery prices. Everyone eats.' },
      { label: 'Ration until port', hint: 'Morale and fatigue suffer', effects: { morale: -6, fatigue: 5 }, text: () => 'Half rations. The galley gets very quiet.' }
    ]
  },
  {
    id: 'family-news',
    pass: { hint: 'The crew member gets no advance and loses morale.',
      effects: { moraleOf: [{ who: 'crewA', amount: -15 }] },
      text: ({ ctx }) => `${ctx.crewA} stops checking for a reply and sends what they can home.` },
    context: 'any',
    weight: 5,
    title: 'News from Home',
    text: ({ ctx }) => `${ctx.crewA} got a message from home: a parent is sick and the family is short on money. They ask, awkwardly, for an advance on their pay.`,
    options: [
      { label: 'Send an advance', hint: '1,200 GT', requires: (s) => (s.company.cash >= 1200 ? null : 'Not enough cash'), effects: { cash: -1200, moraleOf: [{ who: 'crewA', amount: 15 }], loyalty: 3 }, text: ({ ctx }) => `You wire the money. ${ctx.crewA} doesn't say much, but they're first on shift every morning after that.` },
      { label: 'Cover it as a bonus', hint: '1,200 GT and the whole crew notices', requires: (s) => (s.company.cash >= 1200 ? null : 'Not enough cash'), effects: { cash: -1200, morale: 4, moraleOf: [{ who: 'crewA', amount: 12 }] }, text: () => 'You call it a performance bonus. Word gets around the ship and everyone feels it.' },
      { label: 'Say no', hint: 'They will remember', effects: { moraleOf: [{ who: 'crewA', amount: -15 }] }, text: ({ ctx }) => `"Company can't afford it." ${ctx.crewA} nods and walks away.` }
    ]
  },
  {
    id: 'engine-misfire',
    context: 'transit',
    weight: 8,
    title: 'Engine Misfire',
    text: ({ ctx }) => `The main drive coughs, stutters, and drops to forty percent thrust. ${ctx.engineer} thinks it's an injector, but it could be worse.`,
    options: [
      { label: 'Tear it down now', hint: 'Engineering check', check: { skill: 'engineering', dc: 62 },
        success: { compartment: { engines: 5 }, xp: 15 }, successText: ({ ctx }) => `${ctx.engineer} swaps the injector and re-times the whole bank. Thrust is back to a hundred and two percent.`,
        failure: { compartment: { engines: -10 }, delay: 1 }, failureText: () => 'It was worse than an injector. You limp along a day behind schedule.' },
      { label: 'Nurse it to port', hint: 'Lose a day, some engine wear', effects: { delay: 1, compartment: { engines: -4 } }, text: () => 'You baby the drive and arrive late with a list of parts to buy.' }
    ]
  },
  {
    id: 'derelict',
    pass: { option: 2, hint: 'The freighter drifts out of reach.' },
    context: 'transit',
    weight: 6,
    title: 'Derelict Freighter',
    text: ({ ctx }) => `A dead freighter tumbles slowly near the lane. No transponder, hull breached, cargo doors open. Whatever happened was a long time ago.`,
    options: [
      { label: 'Send a salvage team', hint: 'Engineering check; someone could get hurt', check: { skill: 'engineering', dc: 66 },
        success: { cash: 4200, xp: 20 }, successText: ({ ctx }) => `${ctx.engineer}'s team cuts out a sealed crate of reactor parts. That's 4,200 GT at any yard.`,
        failure: { injure: { who: 'engineer', days: [3, 7] }, morale: -3 }, failureText: ({ ctx }) => `A strut gives way inside. ${ctx.engineer} comes back with a cracked suit and a broken arm.` },
      { label: 'Report it to the authorities', hint: 'Small reputation gain', effects: { rep: 3 }, text: () => 'You log the wreck with the lane authority. They thank you for doing it the right way.' },
      { label: 'Leave it alone', hint: 'Nothing happens', effects: {}, text: () => 'Some things are better left drifting.' }
    ]
  },
  {
    id: 'medical-emergency',
    context: 'transit',
    weight: 5,
    title: 'Medical Emergency',
    text: ({ ctx }) => `${ctx.crewB} collapses during a shift: fever, then shaking. The medical bay's scanner says appendix. It needs surgery.`,
    options: [
      { label: 'Divert to the nearest clinic', hint: 'Lose two days, 700 GT', effects: { delay: 2, cash: -700, injure: { who: 'crewB', days: [2, 3] } }, text: ({ ctx }) => `You burn hard for the nearest clinic. ${ctx.crewB} will be fine after a few days' rest.` },
      { label: 'Operate aboard', hint: 'Medical bay condition and a Frontier Medic aboard help', check: { skill: 'engineering', dc: 70, bonus: (s) => Math.round(((s.ship.compartments.medicalBay ?? 60) - 60) / 2) + (s.hasModule('med-bay') ? 20 : 0) + (s.activeCrew().some((c) => c.archetype === 'Frontier Medic') ? 15 : 0) },
        success: { injure: { who: 'crewB', days: [3, 4] }, loyalty: 4, morale: 3 }, successText: ({ ctx }) => `It isn't pretty, but the auto-surgeon and a steady pair of hands get it done. ${ctx.crewB} is up in four days.`,
        failure: { injure: { who: 'crewB', days: [8, 12] }, morale: -6 }, failureText: ({ ctx }) => `Complications. ${ctx.crewB} pulls through, but it will be a long recovery.` }
    ]
  },
  {
    id: 'rush-bonus',
    pass: { option: 1, jobBound: true, hint: 'The client drops the bonus and keeps the original delivery terms.' },
    context: 'transit',
    weight: 6,
    condition: (s) => Boolean(s.ship.activeContract) && s.ship.travelPlan?.daysRemaining >= 2,
    title: 'Client Wants It Sooner',
    text: ({ ctx }) => `Your ${ctx.contract} client calls: arrive a day early and they'll add fifteen percent to the fee. That means redlining the engines.`,
    options: [
      { label: 'Redline it', hint: 'Engineering check; engines at risk', check: { skill: 'engineering', dc: 58 },
        success: { delay: -1, payoutMult: 1.15, fuel: -5 }, successText: () => 'The drive holds. You shave a day off and the client adds 15% to the fee.',
        failure: { compartment: { engines: -12 }, fuel: -5 }, failureText: () => 'Something in the drive goes bang. No bonus, and the engines need a yard.' },
      { label: 'Decline politely', hint: 'Nothing happens', effects: {}, text: () => '"We\'ll be there when we said we would." They grumble, but fair is fair.' }
    ]
  },
  {
    id: 'dock-strike',
    context: 'docked',
    weight: 5,
    title: 'Dock Workers Walk Out',
    text: ({ ctx }) => `The ${ctx.here} dock workers' union calls a strike over safety conditions. Picket lines are up at every berth, including yours.`,
    options: [
      { label: 'Show support', hint: 'Lose a day; dockworkers remember', effects: { rep: 4, morale: 2, delay: 0, idle: 1 }, text: () => 'You bring the picket line coffee and sit tight. A day lost, but the dock crews will load you first for months.' },
      { label: 'Hire replacement loaders', hint: '800 GT, reputation hit', requires: (s) => (s.company.cash >= 800 ? null : 'Not enough cash'), effects: { cash: -800, rep: -4 }, text: () => 'You pay scab rates to get loaded. It works, and nobody in this port will forget it.' }
    ]
  },
  {
    id: 'old-contact',
    pass: { hint: 'The broker gives the work to another ship.', text: () => 'The broker booked another ship while you were away.' },
    context: 'docked',
    weight: 5,
    title: 'An Old Contact',
    text: ({ ctx }) => `Someone from ${ctx.captain}'s past buys a round at the station bar. They know a broker who needs a reliable ship, if you can make a good impression.`,
    options: [
      { label: 'Make your pitch', hint: 'Command check', check: { skill: 'command', dc: 58 },
        success: { rep: 6 }, successText: () => 'The broker likes your numbers. Your name is moving up the call lists.',
        failure: { rep: -1, cash: -150 }, failureText: () => 'You talk too much and the broker leaves early. At least you bought the drinks: 150 GT.' },
      { label: 'Just catch up', hint: 'Crew morale', effects: { morale: 3 }, text: () => 'You trade old stories until closing. Good for the soul.' }
    ]
  },
  {
    id: 'parts-dealer',
    pass: { option: 1, hint: 'The dealer sells the parts elsewhere.' },
    context: 'docked',
    weight: 5,
    condition: (s) => s.currentSystem.repairCostModifier >= 1,
    title: 'Too-Good Parts Deal',
    text: ({ ctx }) => `A dealer offers engine and hull parts at half the yard price. No receipts, no questions. ${ctx.engineer} thinks they're probably real.`,
    options: [
      { label: 'Buy them', hint: '1,800 GT; engineering check on quality', requires: (s) => (s.company.cash >= 1800 ? null : 'Not enough cash'), check: { skill: 'engineering', dc: 55 },
        success: { cash: -1800, compartment: { engines: 12, hull: 8 } }, successText: ({ ctx }) => `${ctx.engineer} vets every part. They're genuine, and a bargain.`,
        failure: { cash: -1800, compartment: { engines: -4 } }, failureText: () => 'Counterfeit. One of the injectors fails on install and takes a seal with it.' },
      { label: 'Walk away', hint: 'Nothing happens', effects: {}, text: () => 'If it sounds too good to be true...' }
    ]
  },
  {
    id: 'shore-leave',
    pass: { option: 2, hint: 'The crew loses morale if the request goes unanswered.' },
    context: 'docked',
    weight: 4,
    condition: (s) => s.averageFatigue() >= 45,
    title: 'Shore Leave Request',
    text: ({ ctx }) => `${ctx.crewA} speaks for the crew: they've been flying hard and want a night on the station. It's a fair ask.`,
    options: [
      { label: 'Approve and pay the tab', hint: '600 GT', requires: (s) => (s.company.cash >= 600 ? null : 'Not enough cash'), effects: { cash: -600, fatigue: -15, morale: 6 }, text: () => 'One good night ashore and the crew comes back recharged.' },
      { label: 'Approve, no tab', hint: 'Free, smaller boost', effects: { fatigue: -8, morale: 2 }, text: () => 'They go out on their own credit and come back in reasonable shape.' },
      { label: 'Deny it', hint: 'Morale drops', effects: { morale: -6 }, text: () => '"Not this time." You can feel the temperature drop.' }
    ]
  },
  // ------------------------------------------------------ Marrow Line
  {
    id: 'rival-undercut',
    pass: { option: 1, hint: 'Marrow Line picks up customers and your local standing drops.' },
    context: 'docked',
    weight: 6,
    condition: (s) => rivalActive(s) && s.rivalShareAt(s.ship.location) >= 0.3,
    title: 'Undercut',
    text: ({ ctx }) => `The brokers at ${ctx.here} tell you ${ctx.rival} has been quoting 15% under your rates. ${ctx.rivalOwner} is in the bar on the concourse, by the look of it waiting for you.`,
    options: [
      { label: 'Cut your rates to match', hint: '-1,500 GT in thinner margins; standing here', effects: { cash: -1500, standing: 6, rivalStrength: -5 },
        text: ({ ctx }) => `You match them, job for job. The brokers at ${ctx.here} notice who blinked last.` },
      { label: 'Hold your rates', hint: 'Lose some standing here', effects: { standing: -3, rivalStrength: 3 },
        text: ({ ctx }) => `You keep your prices. ${ctx.rival} picks up a few of your regulars at ${ctx.here}.` },
      { label: `Go and talk to her`, hint: 'Command check', check: { skill: 'command', dc: 58 },
        success: { rivalRelation: 15, standing: 2 }, successText: ({ ctx }) => `You and ${ctx.rivalOwner} agree the Reach is big enough if neither of you starts a price war. She almost smiles.`,
        failure: { rivalRelation: -12 }, failureText: ({ ctx }) => `${ctx.rivalOwner} hears you out, then tells you exactly where you can take your rates.` }
    ]
  },
  {
    id: 'rival-distress',
    pass: { hint: 'Marrow Line remembers who kept flying.', effects: { rivalRelation: -8, morale: -2 },
      text: ({ ctx }) => `You leave the ${ctx.rivalShip} to wait on the beacon. Their captain forwards the traffic log to Dessa.` },
    context: 'transit',
    weight: 5,
    condition: (s) => rivalActive(s),
    title: 'Marrow Line in Trouble',
    text: ({ ctx }) => `The ${ctx.rivalShip}, one of ${ctx.rival}'s haulers, is drifting on your lane with a cracked reactor shield. Her captain is asking anyone in range for a tow.`,
    options: [
      { label: 'Tow her in', hint: 'Fuel and a day', effects: { fuel: -8, delay: 1, rivalRelation: 25, rep: 3, morale: 3 },
        text: ({ ctx }) => `You tow the ${ctx.rivalShip} to the lane beacon. ${ctx.rivalOwner} sends a message the next day: "I owe you one." She doesn't sound happy about it.` },
      { label: 'Call it in to traffic control', effects: { rivalRelation: 5 },
        text: () => 'Traffic control sends a tug. It takes them a day and a half.' },
      { label: 'Claim salvage rights', hint: 'Engineering check; legal, but they will remember', check: { skill: 'engineering', dc: 60 },
        success: { cash: 4500, rivalRelation: -35, rep: -4, rivalStrength: -6 }, successText: ({ ctx }) => `Disabled ships are fair game under Reach salvage law. You strip 4,500 GT of parts from the ${ctx.rivalShip} before the tug arrives.`,
        failure: { hull: -6, rivalRelation: -25, rep: -3 }, failureText: ({ ctx }) => `The ${ctx.rivalShip}'s crew are still aboard and armed. You back off with a scorched hull and a reputation.` }
    ]
  },
  {
    id: 'rival-poach',
    pass: { option: 2, hint: 'The crew member takes Dessa’s offer.' },
    context: 'docked',
    weight: 4,
    condition: (s) => rivalActive(s) && s.company.crew.filter((c) => !c.isFounder).length >= 3,
    title: 'A Better Offer',
    text: ({ ctx }) => `${ctx.rivalOwner} has offered ${ctx.crewA} a job on a newer ship for better money. ${ctx.crewA} came to you before answering.`,
    options: [
      { label: 'Match it', hint: '+15% wage', effects: { raiseOf: { who: 'crewA', pct: 15 }, moraleOf: [{ who: 'crewA', amount: 8 }] },
        text: ({ ctx }) => `${ctx.crewA} stays. ${ctx.rival} will have to find someone else.` },
      { label: 'Remind them what Marrow Line is like', hint: 'Command check', check: { skill: 'command', dc: 60 },
        success: { moraleOf: [{ who: 'crewA', amount: 5 }] }, successText: ({ ctx }) => `${ctx.crewA} thinks about the stories from Arclight, the unpaid crews and the double shifts, and stays.`,
        failure: { loseCrew: 'crewA', rivalStrength: 3 }, failureText: ({ ctx }) => `${ctx.crewA} takes the job. The goodbye in the galley is awkward.` },
      { label: 'Wish them well', effects: { loseCrew: 'crewA', rivalStrength: 3, morale: -2 },
        text: ({ ctx }) => `${ctx.crewA} packs a bag and walks over to the Marrow Line berth.` }
    ]
  },
  {
    id: 'rival-sabotage',
    pass: { option: 3, hint: 'Your engineer splices the line quietly. The engines take the damage and the culprit gets away.' },
    context: 'docked',
    weight: 6,
    condition: (s) => rivalActive(s) && s.reach.rival.relation <= -30,
    title: 'Cut Lines',
    text: ({ ctx }) => `${ctx.engineer} finds a fuel line cut clean through overnight. The dock camera shows someone in a ${ctx.rival} jacket.`,
    options: [
      { label: 'Report it to station security', hint: 'Marrow Line pays for it', effects: { compartment: { engines: -4 }, rep: 2, standing: 3, rivalStrength: -8, rivalRelation: -5 },
        text: ({ ctx }) => `Security fines ${ctx.rival} and bans the dockhand. The brokers at ${ctx.here} hear about it by lunchtime.` },
      { label: 'Pay them back in kind', hint: 'Your reputation suffers', effects: { cash: -800, rep: -5, rivalStrength: -10, rivalRelation: -25 },
        text: ({ ctx }) => `800 GT buys a dockhand who "loses" ${ctx.rival}'s fuel order. Nobody can prove anything, and everybody knows.` },
      { label: 'Confront Dessa Marrow', hint: 'Command check: end it, or make it worse', check: { skill: 'command', dc: 62 },
        success: { compartment: { engines: -4 }, rivalRelation: 25 }, successText: ({ ctx }) => `${ctx.rivalOwner} swears she didn't order it, fires the dockhand in front of you, and pays for the line. It's the closest thing to an apology you'll get.`,
        failure: { compartment: { engines: -4 }, rivalRelation: -10 }, failureText: ({ ctx }) => `${ctx.rivalOwner} laughs in your face. "Prove it."` },
      { label: 'Fix it quietly', effects: { compartment: { engines: -8 } },
        text: ({ ctx }) => `${ctx.engineer} splices the line and says nothing. You start locking the service hatches.` }
    ]
  },
  {
    id: 'rival-truce',
    pass: { option: 1, hint: 'Dessa gives the run to someone else and takes the silence personally.' },
    context: 'docked',
    weight: 5,
    condition: (s) => rivalActive(s) && s.reach.rival.relation >= 25,
    title: 'A Joint Run',
    text: ({ ctx }) => `${ctx.rivalOwner} has a convoy contract too big for ${ctx.rival} alone and proposes splitting it with you: your ship flies the second leg, she keeps the client.`,
    options: [
      { label: 'Take the work', hint: '+5,000 GT', effects: { cash: 5000, rivalRelation: 10, rivalStrength: 3, standing: 2 },
        text: ({ ctx }) => `It goes smoothly. ${ctx.rivalOwner} pays on time, which is more than some clients manage.` },
      { label: 'Decline politely', effects: { rivalRelation: -5 },
        text: ({ ctx }) => `${ctx.rivalOwner} shrugs. "Your loss."` }
    ]
  },
  {
    id: 'rival-folding',
    pass: { hint: 'Dessa stops waiting for your answer. The company can still fold on its own.',
      effects: { rivalRelation: -5 }, text: () => 'Dessa leaves the berth without an agreement. The bank still holds the lien on her last ship.' },
    context: 'docked',
    weight: 0,
    scripted: true,
    condition: (s) => s.reach?.rival?.status === 'struggling',
    title: 'Marrow Line Is Going Under',
    text: ({ ctx }) => `${ctx.rivalOwner} asks to meet you at ${ctx.here}. ${ctx.rival} is weeks from folding: two crews unpaid, one ship left that the bank wants back. "I'd rather it went to someone who'll use it than to the scrapyard."`,
    options: [
      { label: `Buy Marrow Line's contracts`, hint: '40,000 GT: their regular clients become yours', requires: cashAtLeast(40000), effects: { cash: -40000, rep: 5, standing: 8, rivalOutcome: 'bought' },
        text: ({ ctx }) => `You sign for ${ctx.rival}'s client book and pay off her crews. ${ctx.rivalOwner} shakes your hand on the way out, and doesn't look back.` },
      { label: `Offer ${'her'} a job`, hint: 'She joins your crew', requires: (s) => (s.company.crew.length >= s.ship.maxCrew ? 'No free bunk aboard' : s.reach.rival.relation <= -40 ? 'She would never work for you' : null),
        effects: { hireRival: true, rivalOutcome: 'hired', morale: 2 },
        text: ({ ctx }) => `${ctx.rivalOwner} looks at you for a long time. "Fine. But I'm not making the coffee." She moves her kit aboard that night.` },
      { label: 'Let them fold', effects: { rivalOutcome: 'folded', standing: 3 },
        text: ({ ctx }) => `You tell ${ctx.rivalOwner} you can't help. ${ctx.rival} is gone within the week.` }
    ]
  },
  // ------------------------------------------------ the Ferrous Shoals
  {
    id: 'consortium-inspection',
    context: 'transit',
    weight: 7,
    condition: (s) => inShoals(s) && Boolean(s.ship.activeContract),
    title: 'Consortium Cutter',
    text: ({ ctx }) => `A Halvorsen Consortium patrol cutter matches course and asks to see your ore manifests. You aren't carrying ore. They want to look anyway. In the Shoals the Consortium is the closest thing to the law, and everyone knows it.`,
    options: [
      { label: 'Let them board', hint: 'Lose a day; the Consortium remembers cooperative carriers', effects: { delay: 1, standing: 2, fatigue: 2 }, text: () => 'Two inspectors spend a day opening crates and leave a Consortium clearance sticker on the airlock. It might help.' },
      { label: 'Cite the gate treaty', hint: 'Command check: Consortium cutters have no authority over transit traffic', check: { skill: 'command', dc: 64 },
        success: { rep: 2, morale: 3 }, successText: ({ ctx }) => `${ctx.captain} reads them the treaty clause, word for word. The cutter peels away. The crew enjoys that more than they should.`,
        failure: { delay: 2, standing: -3, cash: -800 }, failureText: () => 'They impound you for two days for "obstruction" and fine you 800 GT. The treaty is real. So is their cutter.' },
      { label: 'Pay the inspection fee', hint: '500 GT', requires: cashAtLeast(500), effects: { cash: -500 }, text: () => 'A 500 GT "inspection waiver" and they wave you on. Nobody writes a receipt.' }
    ]
  },
  {
    id: 'saltmarsh-fever',
    pass: { option: 2, hint: 'You miss the relief run and the crew loses morale.' },
    context: 'docked',
    weight: 6,
    condition: (s) => inShoals(s) && !s.ship.travelPlan && s.ship.location !== 'saltmarsh',
    title: 'Fever at Saltmarsh',
    text: ({ ctx }) => `A broadcast from Saltmarsh Colony: a fever is going through the children's ward and the colony's supply run is two weeks out. A medic at ${ctx.here} has crates of antiviral ready, if someone will fly them there for cost.`,
    options: [
      { label: 'Fly the medicine for cost', hint: '1,200 GT of your own fuel and time; Saltmarsh will not forget', requires: cashAtLeast(1200), effects: { cash: -1200, rep: 4, morale: 6, standingAt: { id: 'saltmarsh', amount: 15 } },
        text: () => 'You make the run on your own account. At Saltmarsh they meet the ship at the airlock, and somebody\'s grandmother insists on feeding your whole crew.' },
      { label: 'Fund another carrier', hint: '600 GT toward a hired run', requires: cashAtLeast(600), effects: { cash: -600, rep: 1, standingAt: { id: 'saltmarsh', amount: 5 } }, text: () => 'You put money toward a charter. The medicine gets there. Your name is on the list of donors, near the bottom.' },
      { label: "It's not your problem", hint: 'The crew heard the broadcast too', effects: { morale: -5 }, text: () => 'Nobody argues. Nobody talks much, either.' }
    ]
  },
  {
    id: 'reef-names',
    pass: { option: 2, hint: 'The crew logs the wreck’s position. No one takes down the names.' },
    context: 'transit',
    weight: 6,
    condition: (s) => headingTo('pale-reef', 'wrens-edge', 'copperhead')(s) && (s.ship.travelPlan.from === 'pale-reef' || s.ship.travelPlan.to === 'pale-reef'),
    title: 'A Ship With Names',
    text: ({ ctx }) => `${ctx.navigator} picks up an intact hull drifting off the Pale Reef: a colony transport from the first fleet, ninety years dead. Her name plate is readable. So is the passenger list, etched by the door, the way they did it then.`,
    options: [
      { label: 'Salvage her', hint: 'Engineering check; good money, and the families will hear', check: { skill: 'engineering', dc: 60 },
        success: { cash: 3800, standingAt: { id: 'pale-reef', amount: -6 }, morale: -2 }, successText: ({ ctx }) => `${ctx.engineer} strips a reactor housing worth 3,800 GT. It's legal. It doesn't feel it.`,
        failure: { hull: -6, injure: { who: 'engineer', days: [2, 4] } }, failureText: ({ ctx }) => `Ninety-year-old bulkheads don't hold. ${ctx.engineer} is hurt getting out.` },
      { label: 'Copy the passenger list for the families', hint: 'Lose a day; the Reef families keep a registry', effects: { delay: 1, rep: 3, morale: 4, standingAt: { id: 'pale-reef', amount: 12 } },
        text: () => 'It takes a day to photograph every name. At the Reef registry an old man finds his grandmother on it, and sits down on the floor.' },
      { label: 'Log the position and move on', effects: {}, text: () => 'You file the coordinates with the Reef registry and keep course.' }
    ]
  },
  {
    id: 'claim-jumpers',
    pass: { option: 2, hint: 'The prospectors fend for themselves. Local standing drops.' },
    context: 'docked',
    weight: 6,
    condition: at('copperhead', 'wrens-edge'),
    title: 'Claim Jumpers',
    text: ({ ctx }) => `Two prospectors at ${ctx.here} have a registered claim and a problem: a crew with guns is on the way to take it. They can't pay much, but they'll give you a share of the first barge if you'll sit on the claim until the Consortium registrar arrives.`,
    options: [
      { label: 'Sit on the claim', hint: 'Tactical check; a share of the ore if it holds', check: { skill: 'tactical', dc: 62 },
        success: { cash: 4200, rep: 3, xp: 20, standing: 6 }, successText: ({ ctx }) => `${ctx.captain} parks the ship over the claim with the running lights on and the weapons bay open. The jumpers think better of it. The prospectors pay you 4,200 GT from the first barge.`,
        failure: { hull: -9, injure: { who: 'crewA', days: [2, 5] }, standing: -2 }, failureText: ({ ctx }) => `They don't think better of it. ${ctx.crewA} is hurt in the exchange and the hull is scarred. The registrar arrives the next day, too late.` },
      { label: 'Sell them a ride out instead', hint: 'Safe; a small fee', effects: { cash: 600, standing: 1 }, text: () => "You fly the prospectors to safety for 600 GT. They'll file again somewhere else." },
      { label: 'Stay out of it', effects: { standing: -1 }, text: () => 'You leave the claim to the prospectors. They find someone else, or they don\'t.' }
    ]
  }
];

// ---- v3.0: events for the new kinds of work.
const onJob = (...types) => (s) => types.includes(s.ship.activeContract?.type) && s.ship.travelPlan?.daysRemaining >= 2;
EVENTS.push(
  {
    id: 'customs-sweep',
    context: 'transit',
    weight: 14,
    condition: onJob('Smuggling'),
    title: 'Customs Sweep',
    text: ({ ctx }) => `A Patrol customs cutter lights you up on the lane to ${ctx.dest}. "Heave to for inspection." The cargo you're carrying is under the deck plates of the hold, and not very far under.`,
    options: [
      { label: 'Dump the cargo before they board', hint: 'No trouble with the law; the job is mostly lost', effects: { contractAdj: -45 }, text: () => 'The crates go out the lock and tumble off into the dark. The inspectors find a clean, empty hold and a crew that looks very bored.' },
      { label: 'Bluff it out', hint: 'Command check', check: { skill: 'command', dc: 60 },
        success: { xp: 15 }, successText: ({ ctx }) => `${ctx.captain} meets the inspectors at the lock with the manifest, coffee and a lot of patience. They look at the paperwork, not the deck plates.`,
        failure: { heat: 15, cash: -2500, contractAdj: -35 }, failureText: () => 'One of the inspectors taps a deck plate and smiles. The cargo is seized and you\'re fined on the spot.' },
      { label: 'Run for it', hint: 'Navigation check; the Patrol will remember', check: { skill: 'navigation', dc: 64 },
        success: { heat: 6, fuel: -6 }, successText: ({ ctx }) => `${ctx.navigator} kills the transponder and dives into the debris shadow. The cutter loses you, and writes down your hull number.`,
        failure: { heat: 20, hull: -8, contractAdj: -40 }, failureText: () => 'The cutter is faster than it looks. A disabling shot scorches the hull, and the cargo goes out the lock while they close in.' }
    ]
  },
  {
    id: 'target-turns',
    context: 'transit',
    weight: 14,
    condition: onJob('Bounty Hunt'),
    title: 'The Target Turns',
    text: ({ ctx }) => `Your bounty knows someone is coming. Halfway to ${ctx.dest} a ship drops out of a sensor shadow with its guns already hot.`,
    options: [
      { label: 'Fight', hint: 'A fight, round by round. Cripple their drive and the job is as good as done', requires: (s) => (typeof s.ship.compartments.weaponsBay === 'number' ? null : 'No weapons aboard'),
        effects: { combat: 'bounty' }, text: ({ ctx }) => `${ctx.captain} turns into the attack instead of away from it.` },
      { label: 'Break off and track them', hint: 'Safer; the hunt gets harder', effects: { contractAdj: -8, fuel: -4 }, text: () => 'You pull back out of range and follow the drive trail. It costs fuel and time, and the target knows you\'re there.' }
    ]
  },
  {
    id: 'rich-seam',
    context: 'transit',
    weight: 12,
    condition: onJob('Mining', 'Prospecting'),
    title: 'A Better Seam',
    text: ({ ctx }) => `${ctx.engineer} comes up from the hold with an assay strip and a look you've learned to like. "There's a richer seam a few kilometres down-rock. It's in a fracture zone. It could pay double. It could also cave in on the cutting head."`,
    options: [
      { label: 'Follow the seam', hint: 'Engineering check', check: { skill: 'engineering', dc: 58 },
        success: { contractAdj: 10, cash: 2500, xp: 15 }, successText: ({ ctx }) => `${ctx.engineer} reads the fracture lines like a map and the cutting head goes straight through to the good stuff. The hopper fills fast.`,
        failure: { compartment: { cargoBay: -8 }, contractAdj: -10 }, failureText: () => 'The rock shifts. The cutting head is buried for a day and the hopper is dented. You get it back out, eventually.' },
      { label: 'Stick to the safe claim', effects: { xp: 5 }, text: () => 'Steady work, steady ore. Nobody gets hurt.' }
    ]
  },
  {
    id: 'hunters-come',
    context: 'transit',
    weight: 10,
    condition: (s) => (s.heat ?? 0) >= 40 && s.ship.travelPlan?.daysRemaining >= 2,
    title: 'Bounty Hunters',
    text: () => 'Your name is on a board somewhere. A pair of fast ships with no transponders fall in behind you and hail on an open channel: "Heave to. Nobody has to get hurt. We only want the bounty."',
    options: [
      { label: 'Fight them off', hint: 'Tactical check', check: { skill: 'tactical', dc: 62 },
        success: { xp: 25, cash: 1500 }, successText: ({ ctx }) => `${ctx.captain} lets them close, then opens up. One limps away; the other surrenders its cargo pod to be let go.`,
        failure: { hull: -14, injure: { who: 'crewA', days: [3, 7] } }, failureText: ({ ctx }) => `They knew what they were doing. ${ctx.crewA} is hurt and the hull is torn open before you break away.` },
      { label: 'Pay them to go away', hint: '3,000 GT', requires: (s) => (s.company.cash >= 3000 ? null : 'Needs 3,000 GT'), effects: { cash: -3000 }, text: () => 'Bounty hunters are business people. For three thousand they remember they were looking for someone else.' },
      { label: 'Run', hint: 'Navigation check', check: { skill: 'navigation', dc: 62 },
        success: { fuel: -8 }, successText: ({ ctx }) => `${ctx.navigator} burns hard into the nearest debris field and loses them.`,
        failure: { hull: -9, fuel: -8 }, failureText: () => 'They are faster. You take a few hits before you reach the station\'s guns.' }
    ]
  },
  {
    id: 'piracy-witness',
    pass: { option: 1, hint: 'The witness files the report. Heat rises.' },
    context: 'docked',
    weight: 6,
    condition: (s) => (s.heat ?? 0) >= 15 && (s.reach?.stations?.[s.ship.location]?.security ?? s.currentSystem.security) >= 50,
    title: 'Someone Recognises the Ship',
    text: ({ ctx }) => `A dock worker at ${ctx.here} stops and stares at your hull number, then walks quickly towards the harbourmaster's office.`,
    options: [
      { label: 'Leave a generous tip with the harbourmaster', hint: '1,500 GT; lowers heat', requires: (s) => (s.company.cash >= 1500 ? null : 'Needs 1,500 GT'), effects: { cash: -1500, heat: -8 }, text: () => 'The harbourmaster decides the dock worker was mistaken. It happens all the time.' },
      { label: 'Do nothing', effects: { heat: 4 }, text: () => 'Nothing happens today. A report gets filed somewhere, though.' }
    ]
  }
);

// Character story beats (data/characters.js) are scripted events too.
EVENTS.push(...CHARACTER_EVENTS, ...SURVIVOR_SCENES);

// ---- v3.1: the derelict start.
const derelictAdrift = (s) => s.derelict?.status === 'adrift';
EVENTS.push(
  {
    id: 'derelict-scavengers',
    context: 'any',
    weight: 9,
    condition: (s) => derelictAdrift(s) && s.derelict.crew.length >= 1 && s.ship.location !== 'hollow-drift',
    title: 'Company at the Wreck',
    text: ({ s }) => `The work party calls on the long-range set. A scavenger tug has matched orbit with the derelict and is shining lights into her open bays. ${s.derelict?.crew?.[0]?.name ?? 'The foreman'} wants to know what to do.`,
    options: [
      { label: 'Tell the party to seal the airlocks and stare them down', hint: 'Command check', check: { skill: 'command', dc: 56 },
        success: { xp: 10 }, successText: () => 'The party seals every hatch and keeps the floodlights on the tug. After an hour of it the scavengers decide there are easier wrecks.',
        failure: { derelictWork: -8 }, failureText: () => 'The scavengers get a cutting crew into a side bay before they leave. They take a junction box and a day\'s worth of the party\'s work with it.' },
      { label: 'Wire them 1,500 GT to go and find another wreck', hint: '1,500 GT', requires: (s) => (s.company.cash >= 1500 ? null : 'Needs 1,500 GT'), effects: { cash: -1500 }, text: () => 'The money arrives, the tug leaves. Nobody on the party likes it, but nobody gets hurt.' },
      { label: 'Let them take the lab stores and go', hint: 'Lose the science lab stores', requires: (s) => (s.derelict?.salvage?.labStores === 'aboard' ? null : 'The lab stores are already gone'),
        effects: { derelictLose: 'labStores' }, text: () => 'The scavengers load the old lab cases onto the tug, wave, and burn away. The party goes back to work.' }
    ]
  },
  {
    id: 'derelict-locker',
    pass: { hint: 'The work party stows the locker while you attend to other work.',
      text: () => 'The work party closes the locker and puts it back where it belongs.' },
    context: 'docked',
    weight: 8,
    condition: (s) => derelictAdrift(s) && s.derelict.crew.length >= 1 && s.ship.location === 'hollow-drift',
    title: 'A Sealed Locker',
    text: () => 'Cutting through a jammed bulkhead, the work party finds a crew locker that was sealed two hundred years ago: a Free Fleet service medal, a hand-drawn star chart, and a bundle of letters nobody ever sent.',
    options: [
      { label: 'Sell the medal to a collector at the Drift', hint: '+2,500 GT', effects: { cash: 2500 }, text: () => 'A collector at the Drift pays well and asks too many questions. You keep the letters.' },
      { label: 'Leave it all aboard: it belongs to her', hint: 'The party works harder', effects: { derelictWork: 6, morale: 4 }, text: () => 'You put the medal back in the locker and close it. The work party doesn\'t say much, but they work late that night.' }
    ]
  }
);

// Action-point encounters on a course (see engine/Course.js).
EVENTS.push(...WAYPOINT_EVENTS, ...FACTION_EVENTS, ...INTRODUCTION_EVENTS);
