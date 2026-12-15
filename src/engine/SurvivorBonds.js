// Recruited waypoint survivors keep these decisions with their crew record.
import { recallLastJob } from './CrewJobMemory.js';
import { formatTallies } from '../currency.js';

export const trainingCost = 240;
const FIRST = 'survivor-first-watch';
const SECOND = 'survivor-suit-tags';
const choices = {
  mentored: 'helped them practice with a watch partner',
  duties: 'gave them a steady job on the watch roster',
  space: 'gave them time to find their footing'
};
const keepsakes = {
  kept: 'made space for a keepsake from the rescue',
  returned: 'helped return the keepsake to the people ashore'
};

export function loadSurvivorBond(raw, day, hasMemory) {
  if (!hasMemory || !raw || !Object.hasOwn(choices, raw.first) || !Number.isSafeInteger(raw.firstDay) || raw.firstDay < 1 || raw.firstDay > day) return null;
  const bond = { first: raw.first, firstDay: raw.firstDay };
  if (Object.hasOwn(keepsakes, raw.second) && Number.isSafeInteger(raw.secondDay) && raw.secondDay >= raw.firstDay && raw.secondDay <= day) {
    bond.second = raw.second;
    bond.secondDay = raw.secondDay;
  }
  return bond;
}

export function survivorBondNotes(person) {
  const record = person.rescueBond;
  if (!record) return [];
  const notes = [`Day ${record.firstDay}: The captain ${choices[record.first]}.`];
  if (record.second) notes.unshift(`Day ${record.secondDay}: The captain ${keepsakes[record.second]}.`);
  return notes;
}

export function dueSurvivorScene(s, context) {
  if (context !== 'docked') return null;
  for (const person of s.company.crew) {
    if (!person.rescueMemory || !person.isFit || !Number.isSafeInteger(person.rescueSeed) || !Number.isSafeInteger(person.joinedDay)) continue;
    const record = person.rescueBond;
    const next = !record && s.day - person.joinedDay >= 5 + person.rescueSeed % 5 ? FIRST
      : record && !record.second && s.day - record.firstDay >= 8 + person.rescueSeed % 4 ? SECOND : null;
    if (next) return { id: next, context: { rescueSeed: person.rescueSeed, survivor: person.name } };
  }
  return null;
}

const survivorOf = (s, ctx) => s.company.crew.find((c) => c.rescueMemory && c.rescueSeed === ctx.rescueSeed);
const meetsTrainingCost = (s) => s.company.cash < trainingCost ? `Training supplies cost ${formatTallies(trainingCost)}.` : null;
const add = (person, key, value) => { person[key] = Math.min(100, person[key] + value); };

export function resolveSurvivorBond(s, ctx, choice, changes) {
  const person = survivorOf(s, ctx);
  if (!person) return;
  if (Object.hasOwn(choices, choice) && !person.rescueBond) {
    if (choice === 'mentored') {
      if (meetsTrainingCost(s)) return;
      s.company.cash -= trainingCost;
      s.trackFinance({ otherExpense: trainingCost });
      const key = ['engineering', 'navigation', 'tactical', 'command'].includes(person.rolePreference) ? person.rolePreference : 'engineering';
      person.attributes[key] = Math.min(100, (person.attributes[key] ?? 30) + 3);
      add(person, 'loyalty', 8);
      changes.push(`${person.name}: ${key} +3, loyalty +8`, `Training supplies: ${formatTallies(trainingCost)}`);
    } else if (choice === 'duties') {
      add(person, 'morale', 5);
      changes.push(`${person.name} morale +5`);
    }
    person.rescueBond = { first: choice, firstDay: s.day };
  } else if (Object.hasOwn(keepsakes, choice) && person.rescueBond && !person.rescueBond.second) {
    const key = choice === 'kept' ? 'loyalty' : 'morale';
    const points = choice === 'kept' && person.rescueBond.first === 'mentored' ? 6 : 3;
    add(person, key, points);
    changes.push(`${person.name} ${key} +${points}`);
    person.rescueBond.second = choice;
    person.rescueBond.secondDay = s.day;
  }
}

function watchText(s, ctx) {
  const person = survivorOf(s, ctx);
  const line = person?.archetype === 'Rookie Spacer'
    ? 'They show you the checklist they copied by hand. Three entries are in the wrong order. “I get it right when somebody stays there with me.”'
    : person?.traits.includes('Cautious')
      ? 'They can do the work. It takes them three trips back to the lock before they believe it is sealed. “Can I do the next one with somebody?”'
      : 'They have been taking the worst watch so nobody can say you hired them out of pity. The next shift finds them asleep in their boots.';
  const recent = recallLastJob(person);
  return `${ctx.survivor} finds you after the watch. ${line}${recent ? ` ${recent}` : ''}`;
}

function keepsakeText(s, ctx) {
  const person = survivorOf(s, ctx);
  const place = person?.rescueMemory?.place ?? 'the lane';
  const object = person?.rescueMemory.profile === 'raid' ? 'a battered suit tag' : 'a water-stained watch list';
  return `${ctx.survivor} puts ${object} from ${place} on the mess table. “I used to think I’d leave this in the first port. Now I’m thinking I might want some room for it here.”`;
}

export const SURVIVOR_SCENES = [
  {
    id: FIRST, scripted: true, context: 'docked', weight: 0,
    title: ({ ctx }) => `A watch with ${ctx.survivor}`,
    text: ({ s, ctx }) => watchText(s, ctx),
    pass: { option: 2, hint: 'They keep to their usual duties for now.' },
    options: [
      { label: 'Give them a watch partner and training supplies', requires: meetsTrainingCost,
        hint: `${formatTallies(trainingCost)} · build skill and loyalty`, effects: { survivorBond: 'mentored' },
        text: () => 'By the second watch they start asking questions before the other hand can offer an answer.' },
      { label: 'Agree on a duty they can do steadily', hint: 'Improve morale', effects: { survivorBond: 'duties' },
        text: () => 'They ask you to put their name on the roster in ink. They want to know it will still be there tomorrow.' },
      { label: 'Give them space for now', effects: { survivorBond: 'space' },
        text: () => 'They take the late watch again. This time they ask another hand to relieve them halfway through.' }
    ]
  },
  {
    id: SECOND, scripted: true, context: 'docked', weight: 0,
    title: ({ ctx }) => `Something ${ctx.survivor} kept`,
    text: ({ s, ctx }) => keepsakeText(s, ctx),
    pass: { option: 1, hint: 'They take it ashore when the next shift docks.' },
    options: [
      { label: 'Find a place for it beside their berth', hint: 'Build loyalty', effects: { survivorBond: 'kept' },
        text: () => 'They pick the bracket over the bunk. The next morning a tally mark appears beside it for every safe crossing since.' },
      { label: 'Help send it ashore to the people who knew the crew', hint: 'Improve morale', effects: { survivorBond: 'returned' },
        text: () => 'They write the address and fold the wrapping themselves. Afterwards they ask what time you need them on watch.' }
    ]
  }
];
