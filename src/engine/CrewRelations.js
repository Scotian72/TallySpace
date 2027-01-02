const friendship = 6;
const rivalry = -6;
const affinityLimit = 12;

export const newRelations = () => ({ next: 1, pairs: {} });

export function identifyCrew(s, person) {
  person.personnelId ??= s.crewRelations.next++;
  return person.personnelId;
}

function personality(a, b) {
  const has = (person, trait) => person.traits?.includes(trait);
  const opposite = (one, other) => (has(a, one) && has(b, other)) || (has(b, one) && has(a, other));
  if (opposite('Reckless', 'Cautious') || Math.abs(a.riskTolerance - b.riskTolerance) >= 40) {
    return { match: -1, reason: 'different ideas about acceptable risk' };
  }
  if (opposite('Idealist', 'Cynical') || Math.abs(a.discipline - b.discipline) >= 40) {
    return { match: -1, reason: 'different priorities on duty' };
  }
  if (Math.abs(a.riskTolerance - b.riskTolerance) <= 15 && Math.abs(a.discipline - b.discipline) <= 20) {
    return { match: 1, reason: 'a similar approach to the work' };
  }
  return { match: 0, reason: 'time working together' };
}

function remember(s, a, b, change, moment) {
  const key = `${a.id}:${b.id}`;
  const affinity = Math.max(-affinityLimit, Math.min(affinityLimit, (s.crewRelations.pairs[key]?.affinity ?? 0) + change));
  s.crewRelations.pairs[key] = { a: a.id, b: b.id, names: [a.person.name, b.person.name], affinity, day: s.day, moment: moment.slice(0, 180) };
}

export function recordCrewRelations(s, participants, result, work, risk = 0, moments = []) {
  const crew = [...new Set(participants.filter(Boolean))];
  if (crew.length < 2) return;
  const roster = crew.map((person) => ({ person, id: identifyCrew(s, person) })).sort((a, b) => a.id - b.id);
  for (const [i, a] of roster.entries()) {
    for (const b of roster.slice(i + 1)) {
      const key = `${a.id}:${b.id}`;
      const prior = s.crewRelations.pairs[key];
      const { match, reason } = personality(a.person, b.person);
      let change = result === 'SUCCESS' ? (match === -1 && !(prior?.affinity < 0) ? 0 : 1 + Number(match === 1))
        : match === -1 ? (result === 'FAILURE' ? -3 : -2) : 0;
      if (change > 0) {
        // Everyday work can make compatible colleagues friends. A harder
        // assignment or backing someone in a debrief can forge a deeper bond.
        // Risk alone cannot make lifelong friends. Both people must have
        // witnessed the same dangerous incident to remember it together.
        const shared = risk >= 60 && Array.isArray(moments) && moments.find(m => m?.danger &&
          m.witnesses?.includes(a.person.name) && m.witnesses.includes(b.person.name));
        const limit = shared ? affinityLimit : risk >= 60 ? 8 : match > 0 ? friendship : match < 0 ? 0 : 4;
        change = Math.min(change, limit - (prior?.affinity ?? 0));
        if (change <= 0) continue;
        if (shared && prior?.affinity >= 8) {
          remember(s,a,b,change,work+' · '+shared.text);
          continue;
        }
      }
      if (!change) continue;
      remember(s, a, b, change, `${work} ${result === 'SUCCESS' ? 'built rapport' : 'brought a disagreement to the surface'} · ${reason}`);
    }
  }
}

export function rememberConversation(s,person,listened) {
  const [a,b]=[s.founder,person].map(person=>({person,id:identifyCrew(s,person)})).sort((x,y)=>x.id-y.id);
  remember(s,a,b,listened?1:-1,listened?'You made time for '+person.name+' away from the watch.':'You cut short a conversation with '+person.name+'.');
}

export function rememberCrewDebrief(s, person, response, destination) {
  if (!s.founder || s.founder === person || !['backed', 'dismissed'].includes(response)) return;
  const [a, b] = [s.founder, person].map((member) => ({ person: member, id: identifyCrew(s, member) })).sort((one, other) => one.id - other.id);
  remember(s, a, b, response === 'backed' ? 2 : -2,
    `The owner ${response === 'backed' ? 'backed' : 'dismissed'} ${person.name} in the ${destination} debrief`);
}

export function friends(s, a, b) {
  if (!a?.personnelId || !b?.personnelId) return false;
  const ids = [a.personnelId, b.personnelId].sort((one, other) => one - other);
  return s.crewRelations.pairs[ids.join(':')]?.affinity >= friendship;
}

function trackedCrew(s) {
  return [...s.company.crew, ...s.fleet.flatMap(({ crew }) => crew), ...(s.officeRoster()?.crew ?? []),...(s.planetaryStaff?.()??[]), ...(s.shoreLeave??[]).map(l=>l.person),
    ...(s.derelict?.crew ?? []), ...(s.crewDepartures?.cases ?? []).map(({ person }) => person).filter(Boolean)];
}

export function crewRelationships(s, person) {
  if (!person.personnelId) return [];
  const names = new Map(trackedCrew(s).map((member) => [member.personnelId, member.name]));
  return Object.values(s.crewRelations.pairs).flatMap(({ a, b, names: recorded, affinity, day, moment }) => {
    if (person.personnelId !== a && person.personnelId !== b) return [];
    const first = person.personnelId === b;
    const name = names.get(first ? a : b) ?? recorded[first ? 0 : 1];
    const label = affinity >= friendship ? 'Friendship' : affinity <= rivalry ? 'Rivalry' : affinity > 0 ? 'Growing rapport' : affinity < 0 ? 'Strained' : 'Working acquaintance';
    return [{ name, affinity, day, moment, label }];
  }).sort((a, b) => Math.abs(b.affinity) - Math.abs(a.affinity) || b.day - a.day || a.name.localeCompare(b.name));
}

const validId = (id) => Number.isSafeInteger(id) && id > 0 && id < Number.MAX_SAFE_INTEGER;

export function loadCrewRelations(s, raw) {
  const book = newRelations();
  if (validId(raw?.next)) book.next = raw.next;
  for (const pair of Object.values(raw?.pairs ?? {})) {
    if (!validId(pair?.a) || !validId(pair.b) || pair.a >= pair.b || pair.b >= book.next
      || !Number.isInteger(pair.affinity) || Math.abs(pair.affinity) > affinityLimit
      || !Number.isInteger(pair.day) || pair.day < 1 || pair.day > s.day || typeof pair.moment !== 'string'
      || !Array.isArray(pair.names) || pair.names.length !== 2 || pair.names.some((name) => typeof name !== 'string' || !name)) continue;
    const { a, b, affinity, day } = pair;
    book.pairs[`${a}:${b}`] = { a, b, affinity, day, moment: pair.moment.slice(0, 180), names: pair.names.map((name) => name.slice(0, 96)) };
  }
  const seen = new Set();
  for (const person of trackedCrew(s)) {
    const id = person.personnelId;
    if (!validId(id) || id >= book.next || seen.has(id)) delete person.personnelId;
    else seen.add(id);
  }
  return book;
}
