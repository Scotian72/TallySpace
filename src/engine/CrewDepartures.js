import { systemById } from '../data/systems.js';
import { COMPANY_BY_ID } from '../data/companies.js';
import { formatTallies } from '../currency.js';
import { chartKnown } from './Contacts.js';
import { recordPosting } from './CrewCareer.js';
import { hiringHulls, placeWithCarrier } from './CrewHiringBoard.js';
import { marketWage } from './Growth.js';

const reasons = {
  released: { label: 'Released with severance', wait: 5 },
  sale: { label: 'Laid off when their ship was sold', wait: 5 },
  morale: { label: 'Resigned over morale', wait: 7 },
  pay: { label: 'Resigned over pay', wait: 8 },
  arrears: { label: 'Resigned over unpaid wages', wait: 8 },
  surrender: { label: 'Released when their ship was surrendered', wait: 5 },
  theft: { label: 'Left ashore when their captain took the ship', wait: 5 },
  safety: { label: 'Resigned after unsafe work', wait: 14 },
  command: { label: 'Resigned from command', wait: 10 }
};
const berthWindow = 18;
const safetyAgreementDays = 14;
const recordLimit = 48;
const signingDays = { pay: 4, arrears: 4, safety: 4, command: 4 };
const validDay = (value, day) => Number.isSafeInteger(value) && value > 0 && value <= day;
const reasonsInclude = (kind) => typeof kind === 'string' && Object.hasOwn(reasons, kind);

export const newDepartures = () => ({ next: 1, cases: [] });

export function formerCrewNames(s) {
  return (s.crewDepartures?.cases ?? []).filter(({ outcome }) => !outcome).map(({ name }) => name);
}

// A morale decision made in flight becomes notice. The person is aboard
// until there is a real port where they can leave.
export function moraleDeparture(s, person, docked, quitMult) {
  if (!person.leavingAtPort && person.shouldQuit(s.rng, quitMult)) {
    person.leavingAtPort = true;
    if (!docked) s.log(person.name + ' intends to leave at the next port.');
  }
}

export function departureReason(person, day) {
  if (person.isFounder || person.isPartner) return null;
  if (person.dismissAtBerth) return 'released';
  if (person.safetyNoticeDay != null && day >= person.safetyNoticeDay) return 'safety';
  if (person.wageArrears?.notice && person.wageArrears.notice <= day) return 'arrears';
  if (person.leavingForPay) return 'pay';
  return person.leavingAtPort ? 'morale' : null;
}

export function recordDeparture(s, person, ship, reason) {
  if (person.isFounder || person.isPartner || !reasonsInclude(reason) || !s.crewDepartures) return;
  if (ship.travelPlan || !Object.hasOwn(systemById, ship.location)) return;
  const book = s.crewDepartures;
  const place = systemById[ship.location];
  const opens = s.day + reasons[reason].wait;
  const willing = person.loyalty >= 30 && (reason !== 'command' || (person.captainRecord?.trust ?? 50) >= 25);
  recordPosting(s, person, ship, reasons[reason].label + ' at ' + place.short);
  person.setCaptainStatus(false);
  delete person.dismissAtBerth;
  person.post = null;
  delete person.mentorStudent;
  delete person.apprentice;
  delete person.leavingAtPort;
  if (person.career?.course) person.career.course = null;
  book.cases.unshift({
    id: 'CD-' + book.next++, port: place.id, person, name: person.name, reason, willing,
    day: s.day, opens, closes: opens + berthWindow, outcome: null, settled: null, employer: null
  });
  if (book.cases.length > recordLimit) {
    const expired = book.cases.findLastIndex(({ outcome }) => outcome !== null);
    if (expired >= 0) book.cases.splice(expired, 1);
  }
}

function terms(record) {
  const person = record.person;
  const wage = record.reason === 'pay' ? Math.max(person.wage + 10, marketWage(person)) : person.wage;
  return { wage, signing: wage * (signingDays[record.reason] ?? 3), safeDays: record.reason === 'safety' ? safetyAgreementDays : 0 };
}

function close(record, day, outcome, employer = null) {
  Object.assign(record, { outcome, settled: day, employer, person: null });
}

export function advanceDepartures(s) {
  const book = s.crewDepartures;
  for (const record of book.cases) {
    if (record.outcome || s.day <= record.closes) continue;
    const fee = Math.max(1, record.person.wage) * 3;
    const employer = placeWithCarrier(s, record.port, fee);
    close(record, s.day, employer ? 'placed' : 'moved', employer?.id ?? null);
    s.log(employer ? `${record.name} signed with ${employer.name} at ${systemById[record.port].short}.`
      : `${record.name} left ${systemById[record.port].short} to look for work elsewhere.`);
  }
  let archived = 0;
  book.cases = book.cases.filter((record) => !record.outcome || archived++ < recordLimit);
}

export function departuresView(s) {
  return s.crewDepartures.cases.filter(({ port }) => chartKnown(s, systemById[port].region)).map((record) => {
    const ready = Boolean(record.willing && !record.outcome && s.day >= record.opens && s.day <= record.closes);
    const targets = ready ? hiringHulls(s, record.port).map(({ id, ship, crew }) => ({ id, name: ship.name, free: ship.maxCrew - crew.length })) : [];
    return { ...record, targets, ready, label: reasons[record.reason].label, terms: ready ? terms(record) : null };
  });
}

export function rehireCrew(s, id, target, sign) {
  const record = s.crewDepartures.cases.find((item) => item.id === id);
  if (!record || record.outcome || s.day > record.closes) return s.say('That former crew member has moved on.', false);
  if (!record.willing) return s.say(record.name + ' declined a return to your company.', false);
  if (s.day < record.opens) return s.say(`${record.name} will discuss a new berth from day ${record.opens}.`, false);
  const hull = hiringHulls(s, record.port).find(({ id }) => id === target);
  if (!hull || !chartKnown(s, systemById[record.port].region)) return s.say('Dock the hiring ship at ' + systemById[record.port].short + '.', false);
  const person = record.person;
  const { wage, signing, safeDays } = terms(record);
  const oldWage = person.wage;
  const oldInjury = person.injuredDays;
  person.wage = wage;
  person.injuredDays = Math.max(0, oldInjury - (s.day - record.day));
  const result = sign(person, hull.entry, signing);
  if (!result.ok) {
    person.wage = oldWage;
    person.injuredDays = oldInjury;
    return result;
  }

  person.morale = Math.max(58, person.morale);
  person.fatigue = Math.min(25, person.fatigue);
  delete person.safetyNoticeDay;
  delete person.resigning;
  delete person.leavingForPay;
  person.raiseAsk = null;
  person.raiseRefusals = 0;
  person.lastRaiseDay = s.day;
  person.baseWage = Math.round(wage / (1 + 0.04 * (person.level - 1)));
  if (safeDays) person.civilDutiesThrough = s.day + safeDays - 1;
  recordPosting(s, person, hull.ship, 'Returned on ' + formatTallies(wage) + ' base daily pay');
  close(record, s.day, 'returned');
  return result;
}

export function loadDepartures(raw, day, toCrew) {
  const book = newDepartures();
  const ids = new Set();
  for (const record of (Array.isArray(raw?.cases) ? raw.cases : []).slice(0, 800)) {
    if (!record || typeof record.id !== 'string' || !/^CD-[1-9]\d{0,7}$/.test(record.id) || ids.has(record.id)
      || !Object.hasOwn(systemById, record.port) || !reasonsInclude(record.reason) || !validDay(record.day, day)
      || typeof record.name !== 'string' || !record.name || record.opens !== record.day + reasons[record.reason].wait
      || record.closes !== record.opens + berthWindow) continue;
    const outcome = ['returned', 'placed', 'moved'].includes(record.outcome) ? record.outcome : null;
    if (!outcome && (record.person?.name !== record.name || record.person.isFounder || record.person.isPartner)) continue;
    if (outcome && (!validDay(record.settled, day) || record.settled < record.day)) continue;
    book.cases.push({ id: record.id, port: record.port, name: Array.from(record.name).slice(0, 48).join(''), reason: record.reason, day: record.day,
      opens: record.opens, closes: record.closes, willing: record.willing === true, outcome,
      person: outcome ? null : toCrew(record.person), settled: outcome ? record.settled : null,
      employer: outcome === 'placed' && Object.hasOwn(COMPANY_BY_ID, record.employer) ? record.employer : null });
    ids.add(record.id);
    book.next = Math.max(book.next, Number(record.id.slice(3)) + 1);
  }
  if (validDay(raw?.next, 99999999)) book.next = Math.max(book.next, raw.next);
  return book;
}

export function departureProblems(s) {
  const cases = s.crewDepartures.cases;
  const active = cases.filter(({ outcome }) => !outcome);
  const aboard = new Set([...s.company.crew.map(({ name }) => name), ...s.fleet.flatMap(({ crew }) => crew.map(({ name }) => name)), ...s.officeCrewNames()]);
  if (new Set(cases.map(({ id }) => id)).size !== cases.length || active.some(({ name }) => aboard.has(name))) {
    return ['Former crew records conflict with a current roster or each other'];
  }
  return [];
}
