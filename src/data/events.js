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

export const EVENTS = [
  {
    id: 'distress-beacon',
    context: 'transit',
    weight: 10,
    title: 'Distress Beacon',
    text: ({ ctx }) => `A weak distress call pulses from a mining skiff drifting off the lane. ${ctx.navigator} reads two life signs and a dead reactor. Stopping will cost fuel and time.`,
    options: [
      { label: 'Answer the call', hint: 'Costs fuel and a day; the Reach will hear about it', effects: { fuel: -6, delay: 1, rep: 5, morale: 4 }, text: () => 'You tow the skiff to safety. The miners send word ahead, and the crew walks a little taller.' },
      { label: 'Strip the skiff for parts', hint: 'Engineering check', check: { skill: 'engineering', dc: 62 },
        success: { cash: 2200, rep: -2 }, successText: ({ ctx }) => `${ctx.engineer} pulls a working regulator worth $2,200. You leave the miners a beacon relay and a promise to report them. It doesn't feel great.`,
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
        failure: { delay: 2, cash: -600 }, failureText: () => 'The inspector takes it personally. Two days and a $600 "processing fee".' },
      { label: 'Pay the expedite fee', hint: '$450', requires: (s) => (s.company.cash >= 450 ? null : 'Not enough cash'), effects: { cash: -450 }, text: () => 'A $450 "priority processing" fee gets you waved straight through.' }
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
      { label: 'Pay the toll', hint: 'Costs money, nobody gets hurt', effects: (s) => ({ cash: -Math.max(800, Math.round((s.ship.activeContract?.payout ?? 6000) * 0.1)), morale: -3 }), text: () => 'You pay. They peel off. The crew is quiet and nobody looks at the cargo hold.' },
      { label: 'Stand and fight', hint: 'Command check; weapons bay and a turret help', requires: (s) => (typeof s.ship.compartments.weaponsBay === 'number' ? null : 'No weapons aboard'), check: { skill: 'command', dc: 72, bonus: (s) => (s.hasModule('turret-hardpoint') ? 15 : 0) + Math.round(((s.ship.compartments.weaponsBay ?? 50) - 60) / 3) },
        success: { rep: 6, cash: 1500, xp: 25, morale: 6 }, successText: () => 'Two warning shots and they decide you are not worth it. A $1,500 bounty from the lane authority comes through the next day.',
        failure: { hull: -16, injure: { who: 'random', days: [3, 6] }, morale: -4 }, failureText: () => 'You win, technically. The hull is scorched and someone is in the medical bay.' }
    ]
  },
  {
    id: 'stowaway',
    context: 'transit',
    weight: 5,
    title: 'Stowaway',
    text: ({ ctx }) => `${ctx.crewA} finds a teenager curled up behind the water recyclers, half-frozen and clutching a toolkit. They say they're good with engines and need to get out of ${ctx.here}.`,
    options: [
      { label: 'Offer them a job', hint: 'Adds a crew member', requires: (s) => (s.company.crew.length < s.ship.maxCrew ? null : 'No bunk free'), effects: { recruit: true, morale: 3 }, text: () => 'You hand them a jumpsuit and put them on the maintenance rota. They work harder than anyone aboard.' },
      { label: 'Drop them at the next station', hint: 'Small fuel cost, the kind thing to do', effects: { fuel: -2, rep: 2 }, text: () => 'You find them a bunk at the next stop and slip them enough credit for a week. They promise to pay you back.' },
      { label: 'Turn them in', hint: 'Bounty from station security', effects: { cash: 500, morale: -6 }, text: () => 'Station security pays a $500 finder\'s fee. The crew doesn\'t talk to you for a while.' }
    ]
  },
  {
    id: 'sensor-ghost',
    context: 'transit',
    weight: 6,
    title: 'Sensor Ghost',
    text: ({ ctx }) => `Something that isn't on any chart is reflecting your scans: a gravity shadow, maybe an uncharted rock. Survey data like this sells.`,
    options: [
      { label: 'Take readings', hint: 'Navigation check, costs a day', check: { skill: 'navigation', dc: 60, bonus: (s) => (s.hasModule('sensor-suite') ? 12 : 0) },
        success: { cash: 3200, delay: 1, xp: 15 }, successText: () => 'Clean data on an uncharted rock. The Kejik survey office pays $3,200 for it.',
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
      { label: 'Buy from a passing trader', hint: '$900', requires: (s) => (s.company.cash >= 900 ? null : 'Not enough cash'), effects: { cash: -900 }, text: () => 'A hauler sells you crates of noodles and dried fruit at robbery prices. Everyone eats.' },
      { label: 'Ration until port', hint: 'Morale and fatigue suffer', effects: { morale: -6, fatigue: 5 }, text: () => 'Half rations. The galley gets very quiet.' }
    ]
  },
  {
    id: 'family-news',
    context: 'any',
    weight: 5,
    title: 'News from Home',
    text: ({ ctx }) => `${ctx.crewA} got a message from home: a parent is sick and the family is short on money. They ask, awkwardly, for an advance on their pay.`,
    options: [
      { label: 'Send an advance', hint: '$1,200', requires: (s) => (s.company.cash >= 1200 ? null : 'Not enough cash'), effects: { cash: -1200, moraleOf: [{ who: 'crewA', amount: 15 }], loyalty: 3 }, text: ({ ctx }) => `You wire the money. ${ctx.crewA} doesn't say much, but they're first on shift every morning after that.` },
      { label: 'Cover it as a bonus', hint: '$1,200 and the whole crew notices', requires: (s) => (s.company.cash >= 1200 ? null : 'Not enough cash'), effects: { cash: -1200, morale: 4, moraleOf: [{ who: 'crewA', amount: 12 }] }, text: () => 'You call it a performance bonus. Word gets around the ship and everyone feels it.' },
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
    context: 'transit',
    weight: 6,
    title: 'Derelict Freighter',
    text: ({ ctx }) => `A dead freighter tumbles slowly near the lane. No transponder, hull breached, cargo doors open. Whatever happened was a long time ago.`,
    options: [
      { label: 'Send a salvage team', hint: 'Engineering check; someone could get hurt', check: { skill: 'engineering', dc: 66 },
        success: { cash: 4200, xp: 20 }, successText: ({ ctx }) => `${ctx.engineer}'s team cuts out a sealed crate of reactor parts. That's $4,200 at any yard.`,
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
      { label: 'Divert to the nearest clinic', hint: 'Lose two days, $700', effects: { delay: 2, cash: -700, injure: { who: 'crewB', days: [2, 3] } }, text: ({ ctx }) => `You burn hard for the nearest clinic. ${ctx.crewB} will be fine after a few days' rest.` },
      { label: 'Operate aboard', hint: 'Medical bay condition and a Frontier Medic aboard help', check: { skill: 'engineering', dc: 70, bonus: (s) => Math.round(((s.ship.compartments.medicalBay ?? 60) - 60) / 2) + (s.hasModule('med-bay') ? 20 : 0) + (s.activeCrew().some((c) => c.archetype === 'Frontier Medic') ? 15 : 0) },
        success: { injure: { who: 'crewB', days: [3, 4] }, loyalty: 4, morale: 3 }, successText: ({ ctx }) => `It isn't pretty, but the auto-surgeon and a steady pair of hands get it done. ${ctx.crewB} is up in four days.`,
        failure: { injure: { who: 'crewB', days: [8, 12] }, morale: -6 }, failureText: ({ ctx }) => `Complications. ${ctx.crewB} pulls through, but it will be a long recovery.` }
    ]
  },
  {
    id: 'rush-bonus',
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
      { label: 'Hire replacement loaders', hint: '$800, reputation hit', requires: (s) => (s.company.cash >= 800 ? null : 'Not enough cash'), effects: { cash: -800, rep: -4 }, text: () => 'You pay scab rates to get loaded. It works, and nobody in this port will forget it.' }
    ]
  },
  {
    id: 'old-contact',
    context: 'docked',
    weight: 5,
    title: 'An Old Contact',
    text: ({ ctx }) => `Someone from ${ctx.captain}'s past buys a round at the station bar. They know a broker who needs a reliable ship, if you can make a good impression.`,
    options: [
      { label: 'Make your pitch', hint: 'Command check', check: { skill: 'command', dc: 58 },
        success: { rep: 6 }, successText: () => 'The broker likes your numbers. Your name is moving up the call lists.',
        failure: { rep: -1, cash: -150 }, failureText: () => 'You talk too much and the broker leaves early. At least you bought the drinks: $150.' },
      { label: 'Just catch up', hint: 'Crew morale', effects: { morale: 3 }, text: () => 'You trade old stories until closing. Good for the soul.' }
    ]
  },
  {
    id: 'parts-dealer',
    context: 'docked',
    weight: 5,
    condition: (s) => s.currentSystem.repairCostModifier >= 1,
    title: 'Too-Good Parts Deal',
    text: ({ ctx }) => `A dealer offers engine and hull parts at half the yard price. No receipts, no questions. ${ctx.engineer} thinks they're probably real.`,
    options: [
      { label: 'Buy them', hint: '$1,800; engineering check on quality', requires: (s) => (s.company.cash >= 1800 ? null : 'Not enough cash'), check: { skill: 'engineering', dc: 55 },
        success: { cash: -1800, compartment: { engines: 12, hull: 8 } }, successText: ({ ctx }) => `${ctx.engineer} vets every part. They're genuine, and a bargain.`,
        failure: { cash: -1800, compartment: { engines: -4 } }, failureText: () => 'Counterfeit. One of the injectors fails on install and takes a seal with it.' },
      { label: 'Walk away', hint: 'Nothing happens', effects: {}, text: () => 'If it sounds too good to be true...' }
    ]
  },
  {
    id: 'shore-leave',
    context: 'docked',
    weight: 4,
    condition: (s) => s.averageFatigue() >= 45,
    title: 'Shore Leave Request',
    text: ({ ctx }) => `${ctx.crewA} speaks for the crew: they've been flying hard and want a night on the station. It's a fair ask.`,
    options: [
      { label: 'Approve and pay the tab', hint: '$600', requires: (s) => (s.company.cash >= 600 ? null : 'Not enough cash'), effects: { cash: -600, fatigue: -15, morale: 6 }, text: () => 'One good night ashore and the crew comes back recharged.' },
      { label: 'Approve, no tab', hint: 'Free, smaller boost', effects: { fatigue: -8, morale: 2 }, text: () => 'They go out on their own credit and come back in reasonable shape.' },
      { label: 'Deny it', hint: 'Morale drops', effects: { morale: -6 }, text: () => '"Not this time." You can feel the temperature drop.' }
    ]
  }
];
