// The Derelict (v3.1): a story start. You and your best friend sank
// everything into a five-berth skiff and went out to look around. In orbit
// round Tessel, a moon of the gas giant Carrow near Hollow Drift, you find a
// Petrel-class ship from the Meridian War, two hundred years adrift. Make her
// fly before her orbit decays and she's yours.
//
// Everything here is data: names, lore, prices and timings can all be changed
// without touching the engine (src/engine/Derelict.js).

export const DERELICT_LORE = {
  war: 'the Meridian War',
  yearsAgo: 200,
  victors: 'the Union of Inner Worlds',
  victorsShort: 'the Union',
  defeated: 'the Meridian Free Fleet',
  defeatedShort: 'the Free Fleet',
  exodus: 'the Long Withdrawal',
  shipClass: 'Petrel-class',
  gasGiant: 'Carrow',
  moon: 'Tessel',
  plate: 'K_TT_WAKE',
  trueName: 'Kittiwake',
  summary: 'The Kittiwake began as a Whalom vessel. The Xeyvox defeated the Whalom 317 years ago. They fled and have never returned. The Free Fleet later refitted this hull. Two hundred years ago the Meridian War ended with the Free Fleet outnumbered and outbuilt. Their ships were better than the Union\'s, but there were never enough of them. The survivors left on the Long Withdrawal, out past the Shoals, and were never heard from again. The Patrol still flies the Union\'s colours.',
  classBlurb: 'The Petrel was the Free Fleet\'s workhorse: an 18-berth hull with modular bays that could be refit from survey ship to escort in days, armour so heavy Union crews called them "bricks", and the smallest hangar bay ever put on a ship. Old tech, but every bay can be swapped out.'
};

// Pronouns for the best friend (and anyone else who needs them in text).
export const PRONOUNS = {
  she: { id: 'she', label: 'she/her', subj: 'she', obj: 'her', poss: 'her', Subj: 'She', is: 'is' },
  he: { id: 'he', label: 'he/him', subj: 'he', obj: 'him', poss: 'his', Subj: 'He', is: 'is' },
  they: { id: 'they', label: 'they/them', subj: 'they', obj: 'them', poss: 'their', Subj: 'They', is: 'are' }
};
export const pronounsOf = (c) => PRONOUNS[c?.pronouns] ?? PRONOUNS.they;

// What the best friend is good at. They take the matching officer post.
export const FRIEND_SPECIALTIES = {
  pilot: { label: 'Pilot', post: 'pilot', attributes: { command: 50, navigation: 68, engineering: 50, tactical: 48 }, blurb: 'Can fly anything with a drive and a stick. Takes the Pilot post.' },
  engineer: { label: 'Engineer', post: 'engineer', attributes: { command: 48, navigation: 50, engineering: 70, tactical: 46 }, blurb: 'Kept the skiff alive this far. Takes the Chief Engineer post and works faster on the derelict.' },
  security: { label: 'Security', post: 'security', attributes: { command: 52, navigation: 48, engineering: 48, tactical: 68 }, blurb: 'Ex-dock security who takes charge at the airlock.' },
  navigator: { label: 'Navigator', post: 'navigator', attributes: { command: 48, navigation: 70, engineering: 51, tactical: 44 }, blurb: 'Reads lane charts and keeps jump fuel in reserve.' },
  science: { label: 'Survey technician', post: 'science', attributes: { command: 48, navigation: 67, engineering: 60, tactical: 43 }, blurb: 'Turns sensor contacts into useful survey data.' },
  medic: { label: 'Medic', post: 'medic', attributes: { command: 50, navigation: 49, engineering: 66, tactical: 44 }, blurb: 'Keeps the crew fit and knows how to handle urgent medical freight.' }
};

export const DERELICT_RULES = {
  station: 'hollow-drift',          // the nearest port: you work on her while docked here
  timer: { easy: 90, normal: 75, hard: 62 }, // days until the orbit decays
  startCash: { easy: 19000, normal: 15000, hard: 11000 },
  computerDays: 2,
  recoveryFuel: 84,
  orbitBoostDays: 12,               // a working drive raises the orbit once
  warnDays: [20, 10, 3],
  partyMax: 8,                      // emergency bunks aboard the derelict
  crewToFly: 8,                     // skiff crew + work party needed to fly her home
  workPerHand: 1.5,                 // work points a day for a hand with 50 engineering
  skiffCrewShare: 0.8,              // your own crew helps while docked at Hollow Drift
  partyWageShare: 0.6,              // Drift labourers working a wreck cost less than ship's crew
  yardPartsDiscount: 0.85,          // parts are cheaper at a shipyard
  recoveryPartsRate: { easy: 0.48, normal: 0.57, hard: 0.72 },
  scrapAtDeorbit: { base: 8000, partsShare: 0.35 },
  stripNow: { base: 14000, partsShare: 0.5 },
  fragmentEveryDays: 4
};

// What has to work before she flies. `required: false` systems can wait.
export const DERELICT_SYSTEMS = {
  reactor: { name: 'Reactor', parts: 14000, work: 40, required: true, blurb: 'Cold for two centuries. New coolant loops and a control rod drive.', compartment: 'reactor' },
  drive: { name: 'Thrusters and drive', parts: 10000, work: 30, required: true, blurb: 'Once the thrusters work, one burn raises her orbit and buys 12 more days.', compartment: 'engines' },
  lifeSupport: { name: 'Life support', parts: 7000, work: 22, required: true, blurb: 'Scrubbers, water reclamation and heat. Nobody flies her home in a pressure suit.', compartment: 'lifeSupport' },
  hullSeals: { name: 'Hull seals', parts: 5500, work: 18, required: true, blurb: 'Two hundred years of micrometeorites. Every hatch and seam needs resealing.', compartment: 'hull' },
  computer: { name: 'Main computer', parts: 7000, work: 15, required: false, blurb: 'Down, and every log scrubbed. Not needed to fly, but it might remember something.', compartment: 'bridge' }
};
export const SYSTEM_ORDER = ['hullSeals', 'lifeSupport', 'reactor', 'drive', 'computer'];

// Equipment aboard that you can sell for parts money, or keep.
export const DERELICT_SALVAGE = {
  surveySuite: { name: 'Survey suite', value: 16000, keep: 'Keep the suite and navigation sensors for 18 more survey points, +5 scouting and prospecting, +28 scan and 5% lower fuel use compared with selling. Odds are capped. Its buffer may hold data.', quirk: 'Free Fleet survey suite' },
  labStores: { name: 'Science lab stores', value: 7000, keep: 'Kept, the lab and its sick bay stores give her a better medical bay.', quirk: null }
};

// The ship you rescue.
export const PETREL = {
  templateId: 'petrel', hullClass: 'Petrel-class Survey Cruiser', role: 'survey / escort / anything you refit her for',
  minCrew: 6, optimalCrew: 12, maxCrew: 18, fuelCapacity: 150, dailyFuel: 4, cargoCapacity: 180, utilitySlots: 6,
  shipValue: 420000, contractScale: 1.58,
  quirks: ['Heavy armour', 'Modular bays', 'Two-century-old systems', 'Hangar bay'],
  compartments: { bridge: 58, reactor: 0, engines: 0, lifeSupport: 0, cargoBay: 70, crewQuarters: 66, engineeringBay: 62, sensors: 60, weaponsBay: 74, medicalBay: 52, hull: 0 }
};

// The skiff you arrive in. It ends up in her hangar.
export const SKIFF = {
  id: 'skiff', defaultName: 'Shoestring', registry: 'HD-0915', hullClass: 'Five-berth Skiff', role: 'whatever pays',
  minCrew: 2, optimalCrew: 4, maxCrew: 5, fuelCapacity: 60, startingFuel: 44, dailyFuel: 2, cargoCapacity: 32, utilitySlots: 2,
  shipValue: 32000, contractScale: 0.46, quirks: ['Barely holding together', 'Nimble'],
  compartments: { bridge: 68, reactor: 60, engines: 64, lifeSupport: 70, cargoBay: 72, crewQuarters: 62, engineeringBay: 58, sensors: 66, weaponsBay: 45, medicalBay: 55, hull: 66 }
};

// Recovered logs. The main computer gives up the first four; the survey
// suite's sample buffer holds the rest (lost if you sell the suite).
export const LOG_FRAGMENTS = [
  { id: 'maint', source: 'computer', title: 'Maintenance log, cycle 4471', text: 'Port thruster bank re-gimballed. Chief says Union yard parts don\'t fit our mounts and never will. We print our own.' },
  { id: 'orders', source: 'computer', title: 'Captain\'s log (partial)', text: 'Orders from Admiral Oyelaran: survey the Carrow approaches and hold. No fleet traffic on open channels. If they find us here, they find the road.' },
  { id: 'notice', source: 'computer', title: 'Crew notice', text: 'Rations at two-thirds. Anyone with family on the inner worlds may take the cutter to the Drift camp and go home. No one will think less of you. Capt. Ines Varga.' },
  { id: 'final', source: 'computer', title: 'Captain\'s log, last entry (scrubbed, partly recovered)', text: 'The fleet is past the Shoals. We stay one more week so the Union watches us and not them. Then we scrub the core, seal the bay and let Carrow keep her. Whoever finds this: she was a good ship. Be kind to her.' },
  { id: 'gravimetric', source: 'suite', title: 'Survey buffer 01', text: 'A gravimetric sweep of the Carrow system. In the margin, by hand: "not here."' },
  { id: 'lane', source: 'suite', title: 'Survey buffer 02', text: 'A lane survey past Wren\'s Edge, deeper than any chart of the Shoals. Most of the numbers are corrupt. The bearing isn\'t.' },
  { id: 'beacon', source: 'suite', title: 'Survey buffer 03', text: 'A beacon schedule: seven pings, silence, seven pings, repeating every 211 days. The last entry is two hundred years old. One word: "listening."' },
  { id: 'porch', source: 'suite', title: 'Survey buffer 04', text: 'A personal note saved into the wrong file. "Ama, if this reaches you, the porch light is still on."' }
];
