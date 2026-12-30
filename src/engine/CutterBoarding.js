import { loadControl } from '../data/commandOrders.js';
import { systemById } from '../data/systems.js';
import { holdFree } from './Trade.js';
import { practise } from './Growth.js';
import { custodyCapacityBlocker, secureCutterHull, takeCutterPrisoners } from './SalvageRegistry.js';
import { BOARDING_ARMOUR, BOARDING_MODES } from '../data/boardingGear.js';
import { boardingKit } from './BoardingArmory.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const short = (port) => systemById[port].short;
const held = (record) => record.people.filter(({ person }) => person);

export function disabledCutter(s, fight) {
  const hull = clamp(Math.round(fight.enemyHull), 0, 100);
  return { stage: 'approach', port: s.ship.location, hull, guns: fight.enemyGuns, threat: fight.threat,
    drive: fight.enemyDrive, weapons: clamp(Math.round(fight.enemyGuns * 100 / Math.max(1, fight.enemyGunsMax)), 0, 100),
    due: s.day + (hull < 25 ? 1 : 2), pirates: hull < 25 ? 1 : 2 };
}

import { effective, practice as drill } from './Professions.js';
export function boardingQuote(s, record, selected = [], mode = 'stun') {
  const cutter = record.boarding;
  const gear = boardingKit(s.ship);
  const approach = Object.hasOwn(BOARDING_MODES, mode) ? BOARDING_MODES[mode] : null;
  const able = new Set(s.activeCrew());
  const candidates = s.company.crew.map((person, index) => ({ index, name: person.name, fit: able.has(person),
    tactical: Math.round(person.effectiveSkill('tactical')*.65+effective(person,'boarding')*.35), engineering: Math.round(person.effectiveSkill('engineering')),
    command: Math.round(person.effectiveSkill('command')), marine: person.archetype === 'Boarding Marine' }));
  const available = candidates.filter(({ fit }) => fit);
  const maximum = Math.max(0, Math.min(3, available.length - 1));
  const rating = (person) => person.tactical * 0.56 + person.engineering * 0.28 + person.command * 0.16;
  const recommended = [...available].sort((a, b) => rating(b) - rating(a)).slice(0, Math.min(2, maximum)).map(({ index }) => index);
  const team = Array.isArray(selected) ? selected.map((index) => /^(0|[1-9]\d*)$/.test(index) ? candidates[Number(index)] : null) : [];
  const passengers = held(record).length;
  const blocker = !cutter || cutter.stage !== 'approach' ? 'There is no cutter ready to board.'
    : s.ship.travelPlan || s.ship.location !== cutter.port ? `Bring the flagship to ${short(cutter.port)}.`
    : s.day > cutter.due ? 'The boarding window has closed.'
    : !approach ? 'Choose a boarding approach.'
    : approach.cells > gear.cells ? 'Buy a surge cartridge at the armory first.'
    : holdFree(s) < passengers * 2 ? `Free ${passengers * 2} hold units for the survivors.`
    : !maximum ? 'At least two fit crew are needed, including one to stay aboard the flagship.'
    : !team.length || team.length > maximum ? `Choose ${maximum === 1 ? 'one' : `one to ${maximum}`} fit crew and leave one aboard the flagship.`
    : team.some((person) => !person?.fit) || new Set(team).size !== team.length ? 'Select distinct fit crew from the flagship.' : null;
  if (blocker) return { candidates, recommended, maximum, gear, blocker, chance: null, injury: null };
  const hazard = Math.max(0, 62 - cutter.hull) * 0.53;
  const resistance = cutter.guns * 0.34 + cutter.threat * 0.20 + cutter.pirates * 3;
  const tactical = team.reduce((sum, person) => sum + person.tactical, 0) / team.length;
  const engineer = Math.max(...team.map(({ engineering }) => engineering));
  const command = Math.max(...team.map((person) => person.command));
  const poweredSuits = cutter.threat >= 65;
  const leader=team.find(({index})=>s.company.crew[index].post==='boarding');
  const marineBonus = (team.some(({ marine }) => marine) ? 6 : 0)
    +(leader && leader.tactical>=60?3:0);
  let method = approach.odds ?? 0;
  if (mode === 'surge') method = poweredSuits ? 13 : 5;
  if (mode === 'overcharge') method = 12;
  if (mode === 'stun' && poweredSuits) method -= 4;
  if (mode === 'close' && poweredSuits) method -= 8;
  if (mode === 'knife' && team.length <= 2 && hazard > 0) method += 12;
  if (mode === 'sword' && marineBonus) method += 6;
  const suit = BOARDING_ARMOUR[gear.armour];
  const backfeed = poweredSuits && suit.sealed ? 9 : 0;
  const chance = clamp(Math.round(32 + tactical * 0.48 + engineer * 0.27 + command * 0.18 + (team.length - 1) * 9
    - hazard - resistance + method + marineBonus), 12, 93);
  const injury = clamp(Math.round(11 + hazard * 0.62 + resistance * 0.64 - (team.length - 1) * 4
    + backfeed - suit.protection + (approach.injury ?? 0)), 5, 65);
  return { candidates, recommended, maximum, blocker: null, chance, injury, gear, mode, poweredSuits,
    team: team.map(({ index }) => s.company.crew[index]) };
}

export function boardingView(s, record) {
  const cutter = record.boarding;
  if (!cutter) return null;
  const at = !s.ship.travelPlan && s.ship.location === cutter.port;
  const choiceBlocker = !at ? `Bring the flagship to ${short(cutter.port)}.`
    : s.day > cutter.due ? 'The cutter has already been cleared.' : null;
  if (cutter.stage === 'custody') return { ...cutter, at, choiceBlocker,
    prisonerBlocker: choiceBlocker ?? custodyCapacityBlocker(s, cutter.pirates) };
  const { recommended } = boardingQuote(s, record);
  const { team, ...quote } = boardingQuote(s, record, recommended);
  return { ...cutter, at, ...quote };
}

function cleared(s, record, resolution, { close }) {
  const cutter = record.boarding;
  let disposition;
  if (resolution === 'detain-pirates') {
    const prisoners = takeCutterPrisoners(s, record.id, cutter.port, cutter.pirates);
    if (prisoners.blocker) return { blocker: prisoners.blocker };
    disposition = `${prisoners.names.join(' and ')} ${prisoners.names.length === 1 ? 'was' : 'were'} taken aboard in custody.`;
  } else {
    disposition = resolution === 'expire'
      ? `A harbor shuttle cleared the cutter and released its pirate crew ashore at ${short(cutter.port)}.`
      : `You released the ${cutter.pirates === 1 ? 'pirate' : `${cutter.pirates} pirates`} ashore at ${short(cutter.port)}.`;
  }
  const site = secureCutterHull(s, record.id, cutter);
  const text = `${disposition} ${site ? `${site.name} secured. See Wrecks and prizes on the Bridge.`
    : 'The salvage register is full. No claim was stored for this cutter.'}`;
  close(text);
  return { text };
}

function lostContact(record, reason, { report, close }) {
  const people = held(record);
  if (!people.length) { close(reason); return; }
  for (const row of people) row.fate = 'missing';
  Object.assign(record, { boarding: null, phase: 'untraced', due: null });
  report(reason);
}

export function advanceBoarding(s, record, callbacks) {
  if (s.day <= record.boarding.due) return;
  if (record.boarding.stage === 'custody') cleared(s, record, 'expire', callbacks);
  else lostContact(record, 'The boarding window closed. The cutter’s transponder went dark with crew still unaccounted for.', callbacks);
}

export function attemptBoarding(s,target,quote,report){
  if (BOARDING_MODES[quote.mode].cells) {
    s.ship.boardingKit = { ...quote.gear, cells: quote.gear.cells - 1 };
    target.drive = Math.max(0, (target.drive ?? 55) - 9);
    target.weapons = Math.max(0, (target.weapons ?? 40) - (quote.mode === 'overcharge' ? 23 : 12));
    report('A surge damaged the target’s drive controls and weapons systems.');
  }
  const roll = s.rng.int(1, 100);
  const saved = roll <= quote.chance;
  const injuries = [];
  for (const person of quote.team) {
    if (s.rng.int(1, 100) <= quote.injury + (saved ? 0 : 34)) {
      const days = s.injureCrew(person, saved ? s.rng.int(2, 4) : s.rng.int(4, 8));
      injuries.push(`${person.name} (${days} days)`);
    }
    drill(person,'boarding',saved?10:5);
    practise(s, person, 'tactical', saved ? 2 : 1);
  }
  if (injuries.length) report(`Injured in boarding: ${injuries.join(', ')}.`);
  return {saved,roll};
}

export function cutterAction(s, record, action, selection, callbacks) {
  const cutter = record.boarding;
  if (!cutter) return { blocker: 'There is no cutter to board.' };
  if (action === 'abandon-cutter' && cutter.stage === 'approach') {
    const text = 'You broke off the boarding attempt. The captives remain missing.';
    lostContact(record, text, callbacks);
    return { text };
  }
  if (action !== 'board-cutter') {
    if (cutter.stage !== 'custody') return { blocker: 'Secure the cutter before deciding what to do with its crew.' };
    const { choiceBlocker } = boardingView(s, record);
    return choiceBlocker ? { blocker: choiceBlocker } : cleared(s, record, action, callbacks);
  }
  const mode = Array.isArray(selection) ? 'stun' : selection?.mode;
  const quote = boardingQuote(s, record, Array.isArray(selection) ? selection : selection?.team, mode);
  if (quote.blocker) return { blocker: quote.blocker };
  const { report, release, death } = callbacks;
  const {saved,roll}=attemptBoarding(s,cutter,quote,report);
  if (saved) {
    if (quote.mode === 'overcharge' && cutter.pirates > 1) {
      cutter.pirates--;
      report('A pirate died from the overcharged shot.');
    }
    if (quote.mode === 'overcharge' && s.rng.int(1, 100) <= 25 && held(record).length) {
      death(held(record)[0], 'during the overcharged boarding attack');
    }
    const people = held(record);
    for (const row of people) release(row, cutter.port);
    Object.assign(cutter, { stage: 'custody', due: s.day + 2 });
    const text = `The boarding team brought ${people.length} ${people.length === 1 ? 'survivor' : 'survivors'} ashore at ${short(cutter.port)}. Decide what to do with the pirates.`;
    report(text);
    return { text };
  }
  const risk = clamp(Math.round(18 + (100 - cutter.hull) * 0.20 + Math.max(0, roll - quote.chance) * 0.55), 18, 68);
  for (const row of held(record)) {
    if (s.rng.int(1, 100) <= risk) death(row, 'during the failed boarding');
  }
  const outstanding = held(record).length;
  const text = `Boarding failed. The team withdrew without rescuing anyone. ${outstanding
    ? `${outstanding} ${outstanding === 1 ? 'crew member remains' : 'crew members remain'} missing.` : 'None of the captives survived.'}`;
  lostContact(record, text, callbacks);
  return { text };
}

export function loadBoarding(raw, day) {
  const numeric = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  if (!raw || !['approach', 'custody'].includes(raw.stage) || !Object.hasOwn(systemById, raw.port) || systemById[raw.port].wild
    || !numeric(raw.hull, 0, 100) || !numeric(raw.guns, 0, 100) || !numeric(raw.threat, 0, 100)
    || !numeric(raw.due, 1, day + 2) || !numeric(raw.pirates, 1, 2)) return null;
  const { stage, port, hull, guns, threat, due, pirates } = raw;
  const drive = numeric(raw.drive, 0, 100) ? raw.drive : 55;
  const weapons = numeric(raw.weapons, 0, 100) ? raw.weapons : clamp(Math.round(guns * 100 / Math.max(1, Math.round(threat * 0.85))), 0, 100);
  return { stage, port, hull, guns, threat, due, pirates, drive, weapons, ...loadControl(raw) };
}
