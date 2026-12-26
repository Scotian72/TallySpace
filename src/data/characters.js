import { formatTallies } from '../currency.js';
// Written characters turn up in the recruit
// pool at one station and stay there until you hire them. Once aboard your
// own ship, each one's story moves on in beats: scripted events that fire
// after enough days together (and sometimes only in the right place). Their
// stories pause while they serve on a fleet ship.
//
// Beat fields:
//   event      id of a scripted event below
//   after      days after signing on (first beat) / gap since the last beat
//   context    'docked' | 'transit' | 'any'
//   when(s, c, st)   extra condition (st is the story state)
//   onlyIf     a flag that must be set, otherwise the beat is skipped
//
// Character effects (option effects key `character`):
//   { id, morale, loyalty, xp, attrs{}, addTrait, removeTrait, offDuty,
//     offDutyReason, wageMult, rolePreference, flag, story, leaves, repeat }
// Other keys used here: standingAt{id,amount}, standingRegion{region,amount},
//   perk (a company perk from PERKS below).

import { systemById } from './systems.js';
import { OUTER_CREW, OUTER_CREW_EVENTS } from './outerCrew.js';

const flag = (s, id, f) => Boolean(s.characters?.[id]?.flags?.[f]);
const crewOf = (s, id) => s.company.crew.find((c) => c.characterId === id) ?? null;
const cash = (n) => (s) => (s.company.cash >= n ? null : `Needs ${formatTallies(n)}`);
const inRegion = (r) => (s) => s.region === r;

export const RESCUE_RECRUIT = {
  id: 'etta', ports: ['new-canaan', 'vesta-ring'], opens: 7, closes: 28,
  event: 'etta-distress', fuel: 5,
  boundary: 'Civilian work only. Will defend the ship, but refuses escort, bounty hunting and illicit contracts.'
};

export const CHARACTERS = [
  {
    id: 'juno',
    name: 'Juno Okafor',
    species: 'human',
    archetype: 'Rookie Spacer',
    station: 'kejik-gate',
    from: 8,
    attributes: { command: 41, navigation: 63, engineering: 44, tactical: 40, resolve: 52 },
    traits: ['Fast Learner', 'Reckless'],
    wage: 115,
    hiddenPotential: 94,
    rolePreference: 'navigation',
    personalHistory: 'Washed out of Reach Patrol flight school after a training crash. She says the instructor was flying. Nobody asked her twice.',
    pitch: 'Nineteen, quick, and banned from every Patrol flight deck. She wants a pilot\'s seat badly enough to take a rookie\'s wage.',
    beats: [
      { event: 'juno-approach', after: 20, context: 'transit' },
      { event: 'juno-inquiry', after: 40, context: 'docked', when: inRegion('reach') },
      { event: 'juno-wings', after: 30, context: 'docked', onlyIf: 'cleared' }
    ]
  },
  {
    id: 'teo',
    name: 'Teodor Brannock',
    species: 'human',
    archetype: 'Dockside Mechanic',
    station: 'arclight-yard',
    from: 1,
    attributes: { command: 46, navigation: 44, engineering: 86, tactical: 36, resolve: 50 },
    traits: ['Hard Drinker', 'Fixer'],
    wage: 150,
    hiddenPotential: 40,
    rolePreference: 'engineering',
    personalHistory: 'Thirty years keeping the worst hulls in the Reach flying. Fired from his last three ships. He\'ll tell you why if you ask.',
    pitch: 'Everyone calls him Teo. The best engineer you can afford, because nobody else will hire him.',
    beats: [
      { event: 'teo-watch', after: 25, context: 'any' },
      { event: 'teo-clinic', after: 40, context: 'docked', when: inRegion('reach') },
      { event: 'teo-after', after: 35, context: 'any' }
    ]
  },
  {
    id: 'mira',
    name: 'Mira Hale',
    species: 'human',
    archetype: 'Gate Technician',
    station: 'lantern-gate',
    from: 1,
    attributes: { command: 50, navigation: 72, engineering: 68, tactical: 38, resolve: 58 },
    traits: ['Idealist', 'Spacer Born'],
    wage: 165,
    hiddenPotential: 86,
    rolePreference: 'navigation',
    personalHistory: 'Knows the Shoals\' lanes better than anyone her age should. Pays for everything in cash and doesn\'t talk about home.',
    pitch: 'Twenty-two, a gate technician with a navigator\'s instincts, and in a hurry to sign on with anyone heading away from Halvorsen Deep.',
    beats: [
      { event: 'mira-name', after: 15, context: 'transit', when: inRegion('shoals') },
      { event: 'mira-mother', after: 30, context: 'docked', when: inRegion('shoals') }
    ]
  },
  {
    id: 'nadia',
    name: 'Nadia Voss',
    species: 'human',
    archetype: 'Security Contractor',
    station: 'hollow-drift',
    from: 25,
    attributes: { command: 64, navigation: 48, engineering: 44, tactical: 82, resolve: 74 },
    traits: ['Disciplined', 'Cynical'],
    wage: 205,
    hiddenPotential: 60,
    rolePreference: 'command',
    personalHistory: 'Walked off a Cordite Security contract when she was ordered to clear a picket line with stun rounds. Cordite has been blacklisting her ever since.',
    pitch: 'Ex-Cordite Security. The best shot on Hollow Drift and the hardest to hire: nobody wants Cordite\'s attention.',
    beats: [
      { event: 'nadia-blacklist', after: 30, context: 'docked' },
      { event: 'nadia-squad', after: 50, context: 'transit' }
    ]
  },
  {
    id: 'pip',
    name: 'Pip Sandoval',
    species: 'human',
    archetype: 'Rookie Spacer',
    station: 'vesta-ring',
    from: 1,
    attributes: { command: 32, navigation: 38, engineering: 41, tactical: 30, resolve: 60 },
    traits: ['Fast Learner', 'Idealist'],
    wage: 60,
    hiddenPotential: 99,
    rolePreference: 'engineering',
    personalHistory: 'Grew up on the Vesta farm rings fixing irrigation pumps. Sixteen, all elbows, and certain that space is where life actually happens.',
    pitch: 'Sixteen and will work for almost nothing. Skills: not many yet. Enthusiasm: considerable.',
    beats: [
      { event: 'pip-pump', after: 15, context: 'any' },
      { event: 'pip-mother', after: 45, context: 'docked', when: inRegion('reach') },
      { event: 'pip-trade', after: 20, context: 'docked', when: (s) => (crewOf(s, 'pip')?.level ?? 0) >= 4 }
    ]
  },
  {
    id: 'hask',
    name: 'Old Hask',
    species: 'rock',
    archetype: 'Veteran Pilot',
    station: 'wrens-edge',
    from: 1,
    attributes: { command: 58, navigation: 90, engineering: 52, tactical: 40, resolve: 80 },
    traits: ['Spacer Born', 'Cautious'],
    wage: 190,
    hiddenPotential: 30,
    rolePreference: 'navigation',
    personalHistory: 'A rock-born navigator older than the Consortium. He charts lanes nobody else will fly, slowly, and is never wrong.',
    pitch: 'Ninety-seven, and he has flown every lane in the Shoals. He wants one more ship before he stops.',
    beats: [
      { event: 'hask-stories', after: 20, context: 'docked' },
      { event: 'hask-reef', after: 20, context: 'docked', when: (s) => s.ship.location === 'pale-reef' }
    ]
  },
  {
    id: 'sela',
    name: 'Sela Mercer',
    species: 'human',
    archetype: 'Gate Technician',
    station: 'penny-ferry',
    attributes: { command: 76, navigation: 57, engineering: 71, tactical: 39, resolve: 67 },
    traits: ['Disciplined', 'Fixer'],
    wage: 188,
    hiddenPotential: 65,
    rolePreference: 'command',
    personalHistory: 'Signed too few ferries off the slips during a winter fuel shortage. Still has the names of everyone stranded in the waiting room.',
    pitch: 'A former ferry dispatcher who can run a mixed passenger and freight watch. She wants a ship with enough budget to keep its promises.',
    beats: [{ event: 'sela-board', after: 12, context: 'docked' }]
  },
  {
    id: 'iren',
    name: 'Iren Vale',
    species: 'human',
    archetype: 'Veteran Pilot',
    station: 'ninefold-signal',
    attributes: { command: 61, navigation: 87, engineering: 62, tactical: 42, resolve: 73 },
    traits: ['Cautious', 'Spacer Born'],
    wage: 208,
    hiddenPotential: 55,
    rolePreference: 'navigation',
    personalHistory: 'Spent a decade making films of faint repeaters and selling the charts to pay for repairs. Keeps the recordings even when nobody wants them.',
    pitch: 'A survey navigator who has brought more than one underfuelled ship back. They would like to fly one with a working passive array.',
    beats: [{ event: 'iren-watch', after: 14, context: 'transit', when: inRegion('longward') }]
  },
  {
    id: 'remy',
    name: 'Remy Calder',
    species: 'human',
    archetype: 'Former Navy Rigging Tech',
    station: 'kejik-gate',
    from: 5,
    attributes: { command: 44, navigation: 58, engineering: 72, tactical: 34, resolve: 67 },
    traits: ['Disciplined', 'Cautious'],
    wage: 152,
    hiddenPotential: 58,
    rolePreference: 'engineering',
    personalHistory: 'Worked refueling booms on a navy tender. At Kejik, Remy helps decommission the training rigs and picks up civilian maintenance shifts.',
    pitch: 'I can rig a fuel line with the lights out. I’d rather sail with people who talk about what went wrong afterwards.',
    beats: [{ event: 'remy-after-action', after: 3, context: 'docked', when: (s, c) => Boolean(c.crewJobs?.length) }]
  },
  {
    id: 'alma',
    name: 'Alma Jeong',
    species: 'human',
    archetype: 'Former Navy Stores Chief',
    station: 'arclight-yard',
    from: 6,
    attributes: { command: 72, navigation: 28, engineering: 52, tactical: 47, resolve: 73 },
    traits: ['Disciplined', 'Cynical'],
    wage: 165,
    hiddenPotential: 55,
    rolePreference: 'command',
    personalHistory: 'Kept the naval stores ledgers through two cutbacks. Retired when a captain asked her to record missing rations as delivered.',
    pitch: 'You’ll find me at the chandlery counting fittings. I can keep a ship supplied if I’m allowed to tell the captain when the books don’t add up.',
    beats: [{ event: 'alma-short-manifest', after: 8, context: 'docked' }]
  },
  {
    id: RESCUE_RECRUIT.id,
    name: 'Etta Idris',
    species: 'human',
    archetype: 'Recovery Technician',
    station: null,
    attributes: { command: 48, navigation: 61, engineering: 79, tactical: 34, resolve: 69 },
    traits: ['Fixer', 'Cautious'],
    wage: 155,
    hiddenPotential: 62,
    rolePreference: 'engineering',
    personalHistory: 'Repaired the pumps on a relief cutter until a patrol contractor took it into a fight. Her next berth will be aboard a civilian ship.',
    pitch: 'You got me out. I can keep a cargo ship running, and I’ll defend this crew if I have to. I don’t sign for escort work, bounty jobs or anything off the manifest.',
    beats: [{ event: 'etta-remembers', after: 9, context: 'docked' }]
  },
  ...OUTER_CREW
];
export const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

// Company perks a story can leave behind.
export const PERKS = {
  'hask-charts': { name: 'Hask\'s Reef charts', effects: { success_Survey: 4, 'success_Salvage Lead': 3, incidentMult: 0.95 }, summary: 'Eighty years of the Shoals, hand-drawn' }
};

// ------------------------------------------------------------------ events

export const CHARACTER_EVENTS = [
  {
    id: 'remy-after-action', scripted: true, context: 'docked', weight: 0,
    pass: { option: 1, hint: 'Remy leaves the report on the captain’s desk.' },
    title: 'Back Through the Run',
    text: ({ s }) => {
      const job = crewOf(s, 'remy')?.crewJobs?.[0];
      if (!job) return 'Remy leaves a blank after-action sheet on the mess table and asks if anyone uses one here.';
      const port = systemById[job.to]?.short ?? job.to;
      const apart = job.response === 'backed' ? '“You put your name beside my account. I’d like to make sure the next shift gets some use out of it.”'
        : job.result === 'SUCCESS' ? '“We got it done. I still want to know which parts we’d change.”'
        : '“I want to go through where the plan stopped fitting what we had in front of us.”';
      return `Remy has laid out the log for the ${job.type.toLowerCase()} job to ${port}. ${apart}`;
    },
    options: [
      { label: 'Go through the job with Remy', hint: 'Build loyalty and practice a better rigging routine',
        effects: { character: { id: 'remy', attrs: { engineering: 2 }, loyalty: 7, story: 'The captain made time to go through a real job together and change our checks.' } },
        text: () => 'Remy changes a line in the checklist and puts the new copy beside the fuel panel.' },
      { label: 'Ask them to leave the report for the next watch',
        effects: { character: { id: 'remy', story: 'Left a report with the next watch after a job.' } },
        text: () => 'They write down where the log is filed. Whoever takes the next watch can bring their own questions.' }
    ]
  },
  {
    id: 'alma-short-manifest', scripted: true, context: 'docked', weight: 0,
    pass: { option: 1, hint: 'Alma logs the count and leaves the books on your desk.' },
    title: 'One Crate Short',
    text: () => 'Alma puts an old ration chit beside a miscounted box of filters. “Used to be one of these for every meal we never got. I still keep the first one. Will you sign the numbers I counted or the numbers we were meant to have?”',
    options: [
      { label: 'Sign Alma’s count and check the next delivery together', hint: 'Alma gains loyalty and command skill',
        effects: { character: { id: 'alma', attrs: { command: 2 }, loyalty: 8, story: 'The captain signed my count and helped check the next delivery.' } },
        text: () => 'She makes two copies. This time the second copy is for the crew noticeboard.' },
      { label: 'Have Alma log the discrepancy and keep the watch moving',
        effects: { character: { id: 'alma', story: 'Logged a short delivery and kept her own copy.' } },
        text: () => 'She files the short count. The old ration chit goes back into her jacket.' }
    ]
  },
  {
    id: 'sela-board', scripted: true, context: 'docked', weight: 0,
    pass: { option: 2, hint: 'Sela keeps the berth board for her own watch.' },
    title: 'The Names on the Board',
    text: () => 'Sela has ruled a sheet of metal into departures, relief crews and promised berths. “At Penny we crossed names off for fuel we never got. I want the person who makes the promise to own the list.”',
    options: [
      { label: 'Put Sela in charge of the board', hint: 'She gains command experience and loyalty.',
        effects: { character: { id: 'sela', attrs: { command: 2 }, loyalty: 8, story: 'Took responsibility for the company’s berth board.' } },
        text: () => 'She paints her own name at the bottom so everyone knows where to take a mistake.' },
      { label: 'Have her teach the next relief watch', hint: 'Crew morale improves and Sela practises.',
        effects: { morale: 3, character: { id: 'sela', xp: 20, story: 'Showed the relief watch how to keep track of its promises.' } },
        text: () => 'By the next bell, two hands can take calls without walking the whole ship to find her.' },
      { label: 'Keep the current watch arrangements',
        effects: { character: { id: 'sela', story: 'Kept the berth list for her own watch.' } },
        text: () => 'Sela hangs the list beside her bunk. The next watch keeps its usual roster.' }
    ]
  },
  {
    id: 'iren-watch', scripted: true, context: 'transit', weight: 0,
    pass: { option: 1, hint: 'Iren stores the recording and keeps watch.' },
    title: 'The Quiet Watch',
    text: () => 'Iren plays two short recordings of the same repeater. One includes a tanker that nobody saw on the display. “I’d like to teach the next watch what the instruments leave out.”',
    options: [
      { label: 'Give the next watch a lesson', hint: 'Iren gains navigation skill and the crew practises.',
        effects: { xp: 10, character: { id: 'iren', attrs: { navigation: 2 }, loyalty: 6, story: 'Taught the crew to listen past the relay noise.' } },
        text: () => 'Iren puts the youngest hand at the receiver. By the end of the watch they can hear the tanker, too.' },
      { label: 'Save the recording for shore leave',
        effects: { character: { id: 'iren', story: 'Filed a tanker’s approach recording for later.' } },
        text: () => 'Iren labels the reel and slides it into the cabinet.' }
    ]
  },

  {
    id: RESCUE_RECRUIT.event, scripted: true, context: 'transit', weight: 0,
    pass: { option: 1, hint: 'Relay the beacon to a passing rescue tug and keep course.' },
    title: 'Return Signal',
    text: () => 'A relief cutter is venting air on the Vesta lane. Etta Idris answers on a suit radio. The people who hired her fitted guns to a medical ship. She was inside a pump cabinet when the shooting started. She can reach the lock if you hold close enough.',
    options: [
      { label: 'Match course and take Etta aboard', hint: '5 fuel and one day. Etta will recover at your destination and can talk about a civilian berth there.',
        requires: (s) => s.ship.fuel >= RESCUE_RECRUIT.fuel ? null : 'The rescue approach needs five units of fuel.',
        effects: { rescueRecruit: 'rescued', fuel: -RESCUE_RECRUIT.fuel, delay: 1, rep: 1 },
        text: ({ ctx }) => `You get Etta through the lock. She gives ${ctx.captain} the dead cutter’s call sign so the tug can find it. She asks about work on a civilian ship once the clinic clears her.` },
      { label: 'Relay her beacon to the rescue tug', hint: 'Keep your fuel and schedule. The tug takes her straight to its own yard.',
        effects: { rescueRecruit: 'relayed' },
        text: () => 'A tug answers the relay. Etta reads the coordinates back, twice. By the time you dock, the tug has taken her aboard.' }
    ]
  },
  {
    id: 'etta-remembers', scripted: true, context: 'docked', weight: 0,
    pass: { option: 1, hint: 'Etta files the record herself.' },
    title: 'The Cutter’s Call Sign',
    text: ({ s }) => `Etta sets an old repair tag on the table. Day ${s.rescueRecruit?.day ?? s.characters.etta?.joinedDay ?? s.day} is written on the back in grease pencil. “The insurer asked me to sign it as a routine reactor loss. Would you sign a correction with me?”`,
    options: [
      { label: 'Add the company’s account to the record', hint: 'Etta remembers that you stood behind her.', effects: { character: { id: 'etta', loyalty: 10, morale: 8, flag: 'signedReport', story: 'The captain backed my account of the cutter’s loss.' } },
        text: () => 'You sign your name below hers. Etta asks for a copy to keep in her bunk.' },
      { label: 'Give her your log and let her file it', effects: { character: { id: 'etta', story: 'Filed the cutter report herself with the ship’s log attached.' } },
        text: () => 'She takes the record to the port office herself. The clerk keeps the repair tag in the case file.' }
    ]
  },
  // ---------------------------------------------------------------- Juno
  {
    id: 'juno-approach', scripted: true, context: 'transit', weight: 0,
    pass: { option: 1, hint: 'Juno takes the silence as a refusal and loses morale.' },
    title: 'Juno Asks for the Stick',
    text: ({ ctx }) => `A few hours out from ${ctx.dest ?? 'port'}, Juno turns up on the bridge in a clean jumpsuit, which is how you know she's nervous. "Let me fly the approach. I've run it forty times in the sim. I know what you've heard about me."`,
    options: [
      { label: 'Give her the approach', hint: 'Navigation check: Juno flies', check: { skill: 'navigation', dc: 60, character: 'juno' },
        success: { character: { id: 'juno', loyalty: 10, morale: 8, xp: 40, story: 'Flew her first real approach. It was perfect, and she pretended not to care.' } },
        successText: () => 'She brings the ship in so gently the docking clamps barely register. Afterwards she goes very quiet and very red, and the whole crew pretends not to notice how happy she is.',
        failure: { hull: -4, character: { id: 'juno', morale: -10, xp: 15, story: 'Clipped the docking ring on her first approach.' } },
        failureText: () => 'She comes in a little hot and a little wide and scrapes the docking ring. Nobody is hurt. Juno skips dinner.' },
      { label: 'Not this time', hint: 'She may ask again. She may not.', effects: { character: { id: 'juno', morale: -6, flag: 'notYet', story: 'Asked to fly an approach. You said not yet.' } },
        text: () => '"Sure. Fine. Not this time." She says it lightly. She doesn\'t ask again for a while.' }
    ]
  },
  {
    id: 'juno-inquiry', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'Juno misses the inquiry and remembers that you never answered.',
      effects: { character: { id: 'juno', flag: 'buried', morale: -12, loyalty: -12, story: 'Missed the inquiry. You never answered her.' } },
      text: () => 'The inquiry went ahead without Juno. She takes the summons off the galley noticeboard herself.' },
    title: 'The Inquiry',
    text: () => 'A Reach Patrol courier finds Juno on the concourse with a summons. The inquiry into her training crash has been reopened: someone finally pulled the flight recorder, and her old instructor is up for promotion. She has to testify at Kejik Gate. She asks, not quite looking at you, whether you would come and speak for her.',
    options: [
      { label: 'Go with her and speak for her', hint: 'Command check: you testify. Two days ashore.', check: { skill: 'command', dc: 58 },
        success: { cash: -600, rep: 3, character: { id: 'juno', flag: 'cleared', loyalty: 15, morale: 15, attrs: { navigation: 4 }, removeTrait: 'Reckless', addTrait: 'Disciplined', story: 'Cleared by the Patrol inquiry. You spoke for her.' } },
        successText: ({ ctx }) => `${ctx.captain} tells the board what Juno is like on a bridge. The recorder does the rest: the instructor was flying. Juno is cleared. On the way back she says thank you exactly once, and means it.`,
        failure: { cash: -600, character: { id: 'juno', flag: 'notCleared', loyalty: 10, morale: -10, story: 'The inquiry upheld her washout. You stood up for her anyway.' } },
        failureText: () => 'The board takes the instructor\'s word over a recorder it calls "inconclusive". Juno\'s record stands. "You came," she says. "Nobody came last time."' },
      { label: 'Write a statement; she goes alone', hint: 'Command check, harder on paper. She is off the ship three days.', check: { skill: 'command', dc: 68 },
        success: { character: { id: 'juno', flag: 'cleared', offDuty: 3, offDutyReason: 'at the inquiry', loyalty: 5, morale: 10, attrs: { navigation: 4 }, removeTrait: 'Reckless', addTrait: 'Disciplined', story: 'Cleared by the Patrol inquiry, with your written statement.' } },
        successText: () => 'Your statement is read into the record. With the recorder, it is enough. Juno comes back cleared and a little taller.',
        failure: { character: { id: 'juno', flag: 'notCleared', offDuty: 3, offDutyReason: 'at the inquiry', morale: -12, story: 'The inquiry upheld her washout.' } },
        failureText: () => 'A statement on paper is easy to set aside. The washout stands. Juno comes back and goes straight to her bunk.' },
      { label: 'Tell her to let it go', effects: { character: { id: 'juno', flag: 'buried', morale: -15, loyalty: -20, story: 'You told her to let the inquiry go.' } },
        text: () => '"It was two years ago. You have a job here." She nods. She doesn\'t go. Something in her goes quiet and doesn\'t come back.' }
    ]
  },
  {
    id: 'juno-wings', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'Juno makes her own decision and takes the Patrol berth.',
      effects: { character: { id: 'juno', leaves: true, story: 'Accepted the Patrol berth without a goodbye.' } },
      text: () => 'Juno takes the Patrol berth. Her locker is empty when you go to look for her.' },
    title: 'Her Wings Back',
    text: () => 'A letter with a Patrol seal. With her record cleared, Juno Okafor is offered her place back at flight school, and a commission at the end of it. She reads it four times. Then she brings it to you.',
    options: [
      { label: 'Tell her to take it', hint: 'She leaves. The Patrol remembers who trained her.', effects: { rep: 4, morale: 3, character: { id: 'juno', leaves: true, story: 'Went back to the Patrol. You told her to go.' } },
        text: () => 'You tell her to go. She hugs you, which surprises you both. Months later a Patrol cutter flashes your ship a greeting on the Kejik lane. The pilot\'s call sign is OKAFOR.' },
      { label: 'Ask her to stay', hint: 'Command check, easier the more loyal she is', check: { skill: 'command', dc: 55, bonus: (s) => Math.round(((crewOf(s, 'juno')?.loyalty ?? 50) - 60) / 2) },
        success: { character: { id: 'juno', attrs: { navigation: 3 }, morale: 10, loyalty: 10, story: 'Turned down the Patrol to stay with the ship.' } },
        successText: () => '"I already have a ship," she says, and folds the letter into her pocket. She keeps it there for a long time.',
        failure: { character: { id: 'juno', leaves: true, story: 'Went back to the Patrol. She asked you to understand. You did.' } },
        failureText: () => '"I have to," she says. "I\'ve wanted it since I was eight." You can\'t argue with that, and you don\'t.' },
      { label: 'Offer her a raise to stay', hint: '+25% wage', effects: { character: { id: 'juno', wageMult: 1.25, morale: 6, story: 'Stayed, with a raise. She says it isn\'t about the money.' } },
        text: () => 'She stays. She says it isn\'t about the money, and you mostly believe her.' }
    ]
  },

  // ----------------------------------------------------------------- Teo
  {
    id: 'teo-watch', scripted: true, context: 'any', weight: 0,
    pass: { hint: 'The crew remembers who covered the alarm.',
      effects: { morale: -3, character: { id: 'teo', story: 'Missed an alarm. The watch covered it without hearing from you.' } },
      text: () => 'The next watch clears the alarm. They remember who had to get out of bed.' },
    title: 'Asleep on Watch',
    text: ({ ctx }) => `The coolant alarm rings for four minutes before anyone answers it. When ${ctx.captain} gets to the engine room, Teo is asleep in the chair with an empty flask by his boot. He fixes the leak in ten minutes, steady as a rock, without meeting anyone's eye.`,
    options: [
      { label: 'Cover for him', hint: 'The rest of the crew will notice', effects: { morale: -3, character: { id: 'teo', loyalty: 8, flag: 'covered', story: 'Slept through a coolant alarm. You covered for him.' } },
        text: () => 'You log it as a sensor fault. Teo knows what you did. So does everyone else.' },
      { label: 'Write him up', hint: 'A formal warning', effects: { character: { id: 'teo', morale: -8, loyalty: -4, flag: 'warned', story: 'Written up for sleeping on watch.' } },
        text: () => 'He signs the warning without reading it. "Fair," he says.' },
      { label: 'Ask him what\'s going on', hint: 'Command check', check: { skill: 'command', dc: 55 },
        success: { character: { id: 'teo', loyalty: 12, flag: 'talked', story: 'Told you about the drinking. Nobody had asked him before.' } },
        successText: () => 'It takes an hour and most of a pot of coffee. It started when his wife left, he says, and it has been twenty years. Nobody ever asked. They just fired him.',
        failure: { character: { id: 'teo', morale: -5, story: 'You asked. He told you it was none of your business.' } },
        failureText: () => '"With respect, captain, the ship flies. That\'s your business." He goes back to work.' }
    ]
  },
  {
    id: 'teo-clinic', scripted: true, context: 'docked', weight: 0,
    pass: { option: 2, hint: 'Teo misses his chance at the clinic. His morale and loyalty drop.' },
    title: 'Two Weeks',
    text: () => 'Teo asks to talk somewhere private. There is a clinic at New Canaan with a two-week program for spacers. "I\'ve tried before. Last time I had no ship to come back to, so I didn\'t." He wants to know whether his bunk will still be his.',
    options: [
      { label: 'Keep his bunk and pay for the clinic', hint: '2,500 GT; off duty for two weeks', requires: cash(2500), effects: { cash: -2500, character: { id: 'teo', offDuty: 14, offDutyReason: 'at the clinic', loyalty: 20, flag: 'clinicPaid', story: 'Went to the clinic at New Canaan. You paid.' } },
        text: () => 'He doesn\'t say anything. He shakes your hand for slightly too long, and goes.' },
      { label: 'Keep his bunk; he pays his own way', hint: 'Off duty for two weeks', effects: { character: { id: 'teo', offDuty: 14, offDutyReason: 'at the clinic', loyalty: 10, flag: 'clinic', story: 'Went to the clinic at New Canaan. You kept his bunk.' } },
        text: () => '"That\'s more than I\'ve had before," he says.' },
      { label: 'You need him at work', effects: { character: { id: 'teo', morale: -15, loyalty: -10, flag: 'refused', story: 'Asked for two weeks at the clinic. You said no.' } },
        text: () => '"Right," he says. "Course." He goes back to the engine room.' }
    ]
  },
  {
    id: 'teo-after', scripted: true, context: 'any', weight: 0,
    pass: { hint: 'Teo stops asking you for help. His loyalty and morale drop.',
      effects: { character: { id: 'teo', loyalty: -12, morale: -12, story: 'Waited for you to talk. You never did.' } },
      text: () => 'Teo clears his mug from the table. The next time you pass the galley, he is already back on watch.' },
    title: 'Teo, After',
    text: ({ s }) => (flag(s, 'teo', 'refused')
      ? 'Teo has been worse since you told him no. Nothing you could write up: he is just slower, quieter, gone somewhere behind his eyes. One night you find him in the galley, staring at a full flask he hasn\'t opened.'
      : 'Teo has been back from the clinic for a while. He is quieter than before and gets up earlier. Some days are clearly harder than others. Tonight he is sitting in the galley with a full flask he hasn\'t opened.'),
    options: [
      { label: 'Sit down with him', hint: 'His resolve against the bottle. Everything you\'ve done for him counts.', check: { skill: 'resolve', dc: 60, character: 'teo', bonus: (s) => (flag(s, 'teo', 'clinicPaid') ? 18 : 0) + (flag(s, 'teo', 'clinic') ? 10 : 0) + (flag(s, 'teo', 'talked') ? 10 : 0) + (flag(s, 'teo', 'covered') ? 3 : 0) - (flag(s, 'teo', 'refused') ? 30 : 0) },
        success: { character: { id: 'teo', removeTrait: 'Hard Drinker', addTrait: 'Mentor', attrs: { engineering: 3 }, loyalty: 15, morale: 15, story: 'Poured the flask down the sink. He has started teaching the others.' } },
        successText: () => 'He pours it down the sink while you watch. He says sobriety is like a weather report: one day, then the next. He has started teaching whoever hangs around the engine room, and he is good at it.',
        failure: { character: { id: 'teo', leaves: true, story: 'Left the ship. A note on his bunk said sorry.' } },
        failureText: () => 'In the morning his bunk is stripped and there\'s a note: "Sorry. You were good to me. Watch the port injector." Nobody knows where he went.' }
    ]
  },

  // ---------------------------------------------------------------- Mira
  {
    id: 'mira-name', scripted: true, context: 'transit', weight: 0,
    pass: { option: 0, hint: 'Mira answers the Consortium herself.' },
    title: 'Mira Hale',
    text: ({ ctx }) => `A Consortium cutter hails you and asks, very politely, whether a Mira Halvorsen is aboard. Mira Hale is standing behind ${ctx.captain} on the bridge. She goes white, then very straight. "That's me. Halvorsen. My mother runs the Consortium. I should have told you."`,
    options: [
      { label: 'Let her answer them herself', effects: { character: { id: 'mira', loyalty: 12, flag: 'spoke', story: 'Told the Consortium herself that she was staying aboard.' } },
        text: () => 'Mira takes the comm and tells the cutter, in a voice you haven\'t heard from her before, that she is crew on a licensed carrier and they can log that. They log it.' },
      { label: 'Tell them she isn\'t aboard', hint: 'Command check', check: { skill: 'command', dc: 60 },
        success: { character: { id: 'mira', loyalty: 8, story: 'You lied to a Consortium cutter for her.' } },
        successText: () => 'The cutter accepts your manifest and peels away. Mira lets out a breath she seems to have been holding for a year.',
        failure: { standingAt: { id: 'halvorsen-deep', amount: -8 }, cash: -1500, character: { id: 'mira', loyalty: 10, story: 'You lied for her and were fined for it.' } },
        failureText: () => 'They scan the ship, find her, and fine you 1,500 GT for a false manifest. They don\'t take her. Mira looks at you as if you\'d done something brave.' },
      { label: 'Hand her over', hint: 'The Consortium will be grateful. The crew will not.', effects: { standingRegion: { region: 'shoals', amount: 6 }, morale: -8, character: { id: 'mira', leaves: true, story: 'Handed over to a Consortium cutter.' } },
        text: () => 'Mira doesn\'t argue. She packs one bag. At the airlock she says, "I liked it here," and that is the worst part.' }
    ]
  },
  {
    id: 'mira-mother', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'The offer expires. The Consortium takes the snub personally.',
      effects: { standingAt: { id: 'halvorsen-deep', amount: -5 }, character: { id: 'mira', story: 'Her mother withdrew the deal after you left it unanswered.' } },
      text: () => 'The reservation goes unused. By the time Mira asks about it, her mother has stopped calling.' },
    title: 'Dinner at Halvorsen Deep',
    text: () => 'Ingrid Halvorsen, chair of the Consortium, sends a car for you. Over a very good dinner she offers your company preferred terms at every Consortium dock, if her daughter comes home. "She\'s twenty-two. She thinks running away is the same thing as choosing."',
    options: [
      { label: 'Take the deal', hint: 'Mira leaves; standing across the Shoals', effects: { cash: 8000, standingRegion: { region: 'shoals', amount: 15 }, morale: -10, character: { id: 'mira', leaves: true, story: 'Sent home in exchange for a Consortium contract.' } },
        text: () => 'Mira goes home. The contract is generous. Nobody aboard mentions her name for a long time.' },
      { label: 'Refuse', hint: 'The Consortium will remember', effects: { standingAt: { id: 'halvorsen-deep', amount: -10 }, character: { id: 'mira', loyalty: 20, morale: 10, story: 'You turned down her mother\'s offer.' } },
        text: () => 'Ingrid Halvorsen thanks you for your time, exactly as warmly as before. You don\'t get dessert.' },
      { label: '"Ask her yourself"', hint: 'Command check: bring Mira to the table', check: { skill: 'command', dc: 62 },
        success: { standingRegion: { region: 'shoals', amount: 5 }, character: { id: 'mira', loyalty: 20, morale: 15, addTrait: 'Connected', flag: 'reconciled', story: 'Had dinner with her mother. They are talking again.' } },
        successText: () => 'You send for Mira. It is an awful hour, then a better one. At the end Ingrid says, "Write to me," and Mira says, "I will." Somehow the Consortium is friendlier to your ships after that.',
        failure: { standingAt: { id: 'halvorsen-deep', amount: -5 }, character: { id: 'mira', loyalty: 10, story: 'Her mother walked out of dinner.' } },
        failureText: () => 'Ingrid Halvorsen stands, says, "I see," and leaves before the main course. Mira says it went better than last time.' }
    ]
  },

  // --------------------------------------------------------------- Nadia
  {
    id: 'nadia-blacklist', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'Cordite posts the bounty and Nadia loses loyalty.',
      effects: { character: { id: 'nadia', flag: 'bounty', loyalty: -6, story: 'Cordite posted the bounty while you kept out of it.' } },
      text: () => 'Cordite files the bounty. Nadia forwards you a copy, with nothing added.' },
    title: 'Breach of Contract',
    text: () => 'A Cordite Security agent finds you at the dock with a tablet. Nadia Voss is in breach of contract: she walked off a job two years ago. The penalty is 6,000 GT. "Or we post it as a bounty. Your call, captain. Hers too, I suppose." Nadia is standing behind you. She doesn\'t say anything.',
    options: [
      { label: 'Pay it', hint: '6,000 GT', requires: cash(6000), effects: { cash: -6000, character: { id: 'nadia', loyalty: 25, morale: 10, flag: 'paid', story: 'You paid off her Cordite penalty.' } },
        text: () => 'You pay. Nadia says nothing until the agent has gone. Then: "I\'ll pay you back." You both know she means more than the money.' },
      { label: 'Call their bluff', hint: 'Command check', check: { skill: 'command', dc: 62 },
        success: { rep: 2, character: { id: 'nadia', loyalty: 12, story: 'You called Cordite\'s bluff. They backed down.' } },
        successText: () => 'You point out that a bounty means a court, and a court means the picket line goes on the record. The agent decides this is above his pay grade.',
        failure: { character: { id: 'nadia', loyalty: 8, flag: 'bounty', story: 'Cordite posted a bounty on her.' } },
        failureText: () => 'The agent shrugs and taps his tablet. By evening there is a bounty on Nadia Voss on every board in the Reach.' },
      { label: 'Let Nadia handle it', hint: 'Tactical check: Nadia', check: { skill: 'tactical', dc: 58, character: 'nadia' },
        success: { character: { id: 'nadia', loyalty: 10, morale: 10, story: 'Handled the Cordite agent herself. Quietly.' } },
        successText: () => 'Nadia walks the agent to the end of the dock and talks to him for two minutes. He leaves. She never says what she told him.',
        failure: { character: { id: 'nadia', offDuty: 4, offDutyReason: 'injured', morale: -5, flag: 'bounty', story: 'The Cordite agent brought friends.' } },
        failureText: () => 'The agent brought friends. Nadia walks away from it, mostly. Cordite posts the bounty anyway.' }
    ]
  },
  {
    id: 'nadia-squad', scripted: true, context: 'transit', weight: 0,
    pass: { option: 1, hint: 'The crew relays the call. Nadia remembers that you kept flying.' },
    title: 'An Old Squad',
    text: ({ s }) => (flag(s, 'nadia', 'bounty')
      ? 'A ship has been shadowing you for a day. When it finally hails, it is bounty hunters after Nadia, and with them, under guard, is Ari Teller: the other contractor who walked off the Cordite job. "Hand her over and you can have him back," they say.'
      : 'A distress call on a Cordite band: a freighter being boarded mid-lane. Nadia goes very still. "That\'s Ari Teller\'s ship. We walked off that job together." Cordite is collecting.'),
    options: [
      { label: 'Go in', hint: 'Tactical check: Nadia leads', check: { skill: 'tactical', dc: 62, character: 'nadia' },
        success: { rep: 5, xp: 25, character: { id: 'nadia', loyalty: 15, morale: 15, addTrait: 'Steadfast', story: 'Pulled her old squad-mate out of a Cordite boarding.' } },
        successText: () => 'Nadia plans it in four minutes and it goes exactly as she says. Teller is aboard your ship within the hour, thin and grinning. Nadia doesn\'t grin. She checks everybody twice, then sleeps for fourteen hours.',
        failure: { hull: -10, injure: { who: 'random', days: [2, 5] }, character: { id: 'nadia', loyalty: 10, story: 'Tried to save her old squad-mate. It went badly. She hasn\'t forgotten that you tried.' } },
        failureText: () => 'It goes wrong fast. You get your people out, not Teller\'s. Nadia says, "You tried. Most people don\'t." She means it as thanks.' },
      { label: 'Relay it to the Patrol and keep going', effects: { character: { id: 'nadia', morale: -10, loyalty: -6, story: 'You left her old squad-mate to the Patrol.' } },
        text: () => 'Nadia doesn\'t argue with the order. She doesn\'t talk to you for a week either.' }
    ]
  },

  // ----------------------------------------------------------------- Pip
  {
    id: 'pip-pump', scripted: true, context: 'any', weight: 0,
    pass: { hint: 'A deckhand takes over. Pip gets no training from it.',
      effects: { character: { id: 'pip', morale: -3, story: 'A deckhand put the pump back together before you came down.' } },
      text: () => 'The next deckhand on shift reassembles the pump. Pip watches from the doorway.' },
    title: 'Pip Fixed Something',
    text: () => 'Pip has taken the number two fuel pump apart. Nobody asked them to. "It was making a noise," Pip says, holding a part you are fairly sure is important. "I fixed the same kind on the irrigation rigs at home. Mostly the same kind."',
    options: [
      { label: 'Let Pip finish', hint: 'Engineering check: Pip', check: { skill: 'engineering', dc: 52, character: 'pip' },
        success: { compartment: { engines: 5 }, character: { id: 'pip', xp: 30, morale: 10, story: 'Rebuilt a fuel pump without being asked. It runs better than new.' } },
        successText: () => 'It takes Pip all night. In the morning the pump runs quieter than it has in years, and Pip is asleep on the deck plates with grease up to the elbows.',
        failure: { compartment: { engines: -6 }, character: { id: 'pip', xp: 15, morale: -6, story: 'Took a fuel pump apart and couldn\'t get it back together.' } },
        failureText: () => 'There is one part left over at the end. There shouldn\'t be. Pip is mortified.' },
      { label: 'Tell Pip to ask first, then teach them', hint: 'Slower, but they learn', effects: { character: { id: 'pip', xp: 20, loyalty: 6, story: 'Learned to ask before taking things apart. Mostly.' } },
        text: () => 'You and Pip put the pump back together slowly, and you explain every part. Pip asks forty questions and remembers all the answers.' }
    ]
  },
  {
    id: 'pip-mother', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'Elena takes Pip home. The berth opens and crew morale falls.',
      effects: { morale: -4, character: { id: 'pip', leaves: true, story: 'Went home with Elena when the company did not reply.' } },
      text: () => 'Elena takes Pip home before the gangway closes. Pip leaves the loaned tools in a neat row.' },
    title: 'Elena Sandoval',
    text: () => 'Pip\'s mother has come up from the Vesta farm rings on a cargo shuttle, with a school enrolment form and the look of someone who has rehearsed this conversation. "They\'re sixteen. They should be in school, not hauling crates for a stranger." Pip is standing in the hatchway, pretending not to listen.',
    options: [
      { label: 'Send Pip home to school', effects: { morale: -4, rep: 1, character: { id: 'pip', leaves: true, story: 'Went home to finish school.' } },
        text: () => 'Pip goes. They write every week for a while: long letters, mostly about engines.' },
      { label: 'Pay for distance schooling', hint: '2,000 GT', requires: cash(2000), effects: { cash: -2000, character: { id: 'pip', loyalty: 20, morale: 10, flag: 'schooled', story: 'Stayed aboard, studying by correspondence. You paid.' } },
        text: () => 'Elena reads the course list twice and signs. "They do their lessons," she tells you. "Every one." Pip does.' },
      { label: 'Let Pip decide', hint: 'Command check: convince Elena', check: { skill: 'command', dc: 56 },
        success: { character: { id: 'pip', loyalty: 15, story: 'Chose the ship. Their mother came round, eventually.' } },
        successText: () => 'Pip makes their case, badly and then well. Elena cries a bit, and hugs everyone, including you.',
        failure: { character: { id: 'pip', leaves: true, story: 'Chose to go home. It was a close thing.' } },
        failureText: () => 'In the end Pip chooses home. It is a close thing. They leave you a drawing of the fuel pump, labelled.' }
    ]
  },
  {
    id: 'pip-trade', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'The chance to help Pip pick a trade slips by.',
      effects: { character: { id: 'pip', story: 'Kept working odd jobs aboard without picking a trade.' } },
      text: () => 'Pip returns the training prospectus to the broker and goes back to the same odd jobs.' },
    title: 'Pip Picks a Trade',
    text: () => 'Pip has been everywhere on this ship: under the reactor, on the bridge, in the weapons bay with whoever would let them. Tonight they ask you, seriously, what you think they should be.',
    options: [
      { label: 'A pilot', hint: 'Navigation +8; they\'ll train toward the pilot\'s chair', effects: { character: { id: 'pip', attrs: { navigation: 8 }, rolePreference: 'navigation', morale: 8, story: 'Chose to train as a pilot.' } }, text: () => 'Pip spends the next week asleep in the co-pilot\'s seat.' },
      { label: 'An engineer', hint: 'Engineering +8; the engine room is theirs', effects: { character: { id: 'pip', attrs: { engineering: 8 }, rolePreference: 'engineering', morale: 8, story: 'Chose to train as an engineer.' } }, text: () => 'Pip moves a hammock into the engine room. Nobody is surprised.' },
      { label: 'Security', hint: 'Tactical +8', effects: { character: { id: 'pip', attrs: { tactical: 8 }, rolePreference: 'command', morale: 8, story: 'Chose to train for security.' } }, text: () => 'Pip starts running laps of the cargo hold at six every morning.' }
    ]
  },

  // ---------------------------------------------------------------- Hask
  {
    id: 'hask-stories', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'You miss the chance to hear Hask’s story.',
      effects: { character: { id: 'hask', story: 'Started a story about the Long Patience, then went back to work.' } },
      text: () => 'The galley empties. Hask folds his old chart and puts it away.' },
    title: 'The Long Patience',
    text: () => 'Old Hask doesn\'t talk much, so when he starts talking in the galley the whole crew stops eating. He was nine when the first colony fleet came through the Shoals. His family\'s ship was the Long Patience. The fleet broke up in a storm off what everyone now calls the Pale Reef. He was in a lifeboat. His family wasn\'t.',
    options: [
      { label: 'Let him tell it his way', effects: { morale: 5, character: { id: 'hask', loyalty: 10, story: 'Told the crew about the Long Patience.' } },
        text: () => 'It takes all evening. Nobody leaves.' },
      { label: 'Ask whether he ever looked for her', effects: { character: { id: 'hask', loyalty: 6, flag: 'asked', story: 'Admitted he has never gone looking for the Long Patience.' } },
        text: () => '"Eighty-eight years," he says. "I chart everything else."' }
    ]
  },
  {
    id: 'hask-reef', scripted: true, context: 'docked', weight: 0,
    pass: { hint: 'You miss this chance to look for the Long Patience.',
      effects: { character: { id: 'hask', morale: -5, story: 'Never went looking for the Long Patience with you.' } },
      text: () => 'The tide of debris turns over the reef. Hask stops bringing up the survey.' },
    title: 'Looking for the Long Patience',
    text: () => 'Docked at the Pale Reef, Hask asks you for a favour, the first one in all the time you have known him. He has charts of the Reef nobody else has, drawn over eighty years. He thinks he knows where the Long Patience lies. He would like to look.',
    options: [
      { label: 'Take him out to look', hint: 'Navigation check: Hask. Costs fuel.', check: { skill: 'navigation', dc: 58, character: 'hask' },
        success: { fuel: -10, perk: 'hask-charts', character: { id: 'hask', loyalty: 20, morale: 20, story: 'Found the Long Patience, and his mother\'s name on the door.' } },
        successText: () => 'On the second day the sensors find her, broken in two, her name plate still readable. Hask asks to go across alone. When he comes back he gives you his charts. "I don\'t need them now."',
        failure: { fuel: -10, character: { id: 'hask', repeat: true, morale: -5, story: 'Searched the Reef for the Long Patience and found nothing. Yet.' } },
        failureText: () => 'Two days of empty wreckage. Hask is calm about it. "Eighty-eight years. She isn\'t going anywhere." He will want to try again.' },
      { label: 'Not now', hint: 'He will ask again next time you dock here', effects: { character: { id: 'hask', repeat: true, story: 'Asked to search the Reef. You said not now.' } },
        text: () => '"Next time," he says, and goes back to his charts.' }
    ]
  },
  ...OUTER_CREW_EVENTS
];
