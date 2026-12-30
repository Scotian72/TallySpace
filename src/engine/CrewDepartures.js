import { systemById } from '../data/systems.js';
import { bookCaptainPay, companyAccounts } from './CompanyEconomy.js';
import { COMPANIES, COMPANY_BY_ID } from '../data/companies.js';
import { formatTallies } from '../currency.js';
import { chartKnown } from './Contacts.js';
import { recordPosting } from './CrewCareer.js';
import { hiringHulls, placeWithCarrier } from './CrewHiringBoard.js';
import { marketWage } from './Growth.js';
import { carrierOperation } from './CompanyMarket.js';
import { friends, identifyCrew } from './CrewRelations.js';
import { careerAge, enrollCareer, retirementDue } from './Campaign.js';

import { rivalNotice, placeEmployee } from './Employment.js';

const reasons = {
  disputed: { label: 'Took a ship in an ownership dispute', wait: 18 },
  division: { label: 'Joined the breakaway firm', wait: 7 },
  graduate: { label: 'Family graduate', wait: 0 },
  founder: { label: 'Founded a shipping company', wait: 1 },
  rival: { label: 'Accepted a competing offer', wait: 5 },
  released: { label: 'Released with severance', wait: 5 },
  sale: { label: 'Laid off when their ship was sold', wait: 5 },
  morale: { label: 'Resigned over morale', wait: 7 },
  pay: { label: 'Resigned over pay', wait: 8 },
  arrears: { label: 'Resigned over unpaid wages', wait: 8 },
  surrender: { label: 'Released when their ship was surrendered', wait: 5 },
  theft: { label: 'Left ashore when their captain took the ship', wait: 5 },
  defection: { label: 'Turned a ship over for a bounty', wait: 18 },
  safety: { label: 'Resigned after unsafe work', wait: 14 },
  command: { label: 'Resigned from command', wait: 10 },
  rescued: { label: 'Recovered after a ship loss', wait: 1 },
  retired: { label: 'Retired from active service', wait: 1 }
};
const berthWindow = 18;
const safetyAgreementDays = 14;
const outsideTerm = 28;
const jobSearchInterval = 21;
const signingDays = { pay: 4, arrears: 4, safety: 4, command: 4 };
const validDay = (value, day) => Number.isSafeInteger(value) && value > 0 && value <= day;
const reasonsInclude = (kind) => typeof kind === 'string' && Object.hasOwn(reasons, kind);

export const newDepartures = () => ({ next: 1, cases: [] });

export function formerCrewNames(s) {
  return (s.crewDepartures?.cases ?? []).filter(({ person }) => person).map(({ name }) => name);
}

// A morale decision made in flight becomes notice. The person is aboard
// until there is a real port where they can leave.
export function moraleDeparture(s, person, docked, quitMult) {
  if (!person.leavingAtPort && person.shouldQuit(s.rng, quitMult)) {
    person.leavingAtPort = true;
    if (!docked) s.log(person.name + ' intends to leave at the next port.');
  }
}

export function departureReason(person, day, retirementPort = true) {
  if (person.isFounder || person.isPartner) return null;
  if (retirementPort && retirementDue(person, day)) return 'retired';
  if (person.dismissAtBerth) return 'released';
  if (person.safetyNoticeDay != null && day >= person.safetyNoticeDay) return 'safety';
  if (person.wageArrears?.notice && person.wageArrears.notice <= day) return 'arrears';
  if (person.leavingForPay) return 'pay';
  return person.leavingAtPort ? 'morale' : null;
}

export function portDeparture(s,c,ship) {
  return departureReason(c,s.day,!systemById[ship.location].wild) ??
    (rivalNotice(s,c,ship)?'rival':null);
}

export function recordDeparture(s, person, ship, reason) {
  if (person.isFounder || person.isPartner && reason !== 'rescued' || !reasonsInclude(reason) || !s.crewDepartures) return;
  if (ship.travelPlan || !Object.hasOwn(systemById, ship.location)) return;
  const book = s.crewDepartures;
  const place = systemById[ship.location];
  const opens = s.day + reasons[reason].wait;
  const amicable = ['released', 'sale', 'surrender', 'rescued'].includes(reason);
  const willing = (person.loyalty >= 30 || (amicable && friends(s, person, s.founder)))
    && reason !== 'defection' && reason !== 'disputed' && (reason !== 'command' || (person.captainRecord?.trust ?? 50) >= 25);
  identifyCrew(s, person);
  recordPosting(s, person, ship, reasons[reason].label + ' at ' + place.short);
  person.setCaptainStatus(false);
  if(person.forgeAccount)delete person.forgeAccount.filed;
  delete person.request;
  delete person.objection;
  delete person.dismissAtBerth;
  person.post = null;
  delete person.mentorStudent;
  delete person.apprentice;
  delete person.leavingAtPort;
  if (person.career?.course) person.career.course = null;
  delete person.study;
  if (reason === 'retired') s.stats.crewRetired += 1;
  book.cases.unshift({
    id: 'CD-' + book.next++, port: place.id, person, name: person.name, reason, willing,
    day: s.day, opens, closes: opens + (reason==='graduate'?180:berthWindow), outcome: reason === 'retired' ? 'retired' : null,
    settled: reason === 'retired' ? s.day : null, employer: null, ...(reason === 'retired' ? { nextSearch: null } : {})
  });
  if(reason==='rival')placeEmployee(s,person,book.cases[0]);
  delete person.employment;
  delete person.outsideOffer;
}

function terms(record) {
  const person = record.person;
  const outside = record.outcome === 'placed';
  const wage = outside || record.reason === 'pay' ? Math.max(person.wage + 10, marketWage(person)) : person.wage;
  return { wage, signing: wage * (outside ? 7 : signingDays[record.reason] ?? 3), safeDays: record.reason === 'safety' ? safetyAgreementDays : 0 };
}

function contactPort(record) {
  return record.sighting?.port ?? record.port;
}

function nextJobPort(port) {
  const place = systemById[port];
  return place.connectedSystems.map((id) => systemById[id])
    .filter((next) => next.region === place.region && !next.wild && next.security >= place.security)
    .sort((a, b) => b.security - a.security || a.id.localeCompare(b.id))[0]?.id ?? port;
}

// Carrier vacancies dry up as lanes consolidate. A graduate can also take
// an entry-level job at a funded regional business, including a yard or clinic.
function graduateEmployer(s,port,signing) {
  const region=systemById[port].region;
  const ranked=[];
  for(const firm of COMPANIES){
    if(!firm.regions.includes(region)||!systemById[firm.home]||carrierOperation(s,firm.id))continue;
    const a=companyAccounts(s,firm.id);
    if(!a?.units||a.suspended||a.cash<signing+1200)continue;
    const occupied=s.crewDepartures.cases.filter(r=>r.employer===firm.id&&r.outcome==='placed').length;
    if(occupied<a.units*2)ranked.push({firm,score:(firm.home===port?1e6:0)+a.cash/(1+occupied)});
  }
  const best=ranked.sort((a,b)=>b.score-a.score)[0]?.firm;
  return best&&bookCaptainPay(s,best.id,signing)?best:null;
}

function findWork(s, record) {
  const port = contactPort(record);
  const signing=Math.max(1,record.person.wage)*3;
  const employer = placeWithCarrier(s, port, signing) ??
    (record.reason==='graduate'?graduateEmployer(s,port,signing):null);
  const destination = employer?.home ?? (record.outcome ? port : nextJobPort(port));
  if (employer || !record.outcome) {
    const place = systemById[destination];
    recordPosting(s, record.person, place, employer ? `Signed on with ${employer.name}` : 'Looking for a berth');
    s.log(employer ? `${record.name} signed with ${employer.name}. Their crew office is at ${place.short}.`
      : `${record.name} is looking for a berth at ${place.short}.`);
    Object.assign(record, { outcome: employer ? 'placed' : 'moved', settled: s.day, employer: employer?.id ?? null,
      sighting: { port: destination, day: s.day } });
  }
  record.nextSearch = employer ? null : s.day + jobSearchInterval;
}

export function advanceDepartures(s) {
  for (const record of s.crewDepartures.cases) {
    if (!record.person || record.outcome === 'retired'||record.outcome==='owner'||record.outcome==='seconded') continue;
    if (s.campaignPace === 'long') {
      enrollCareer(record.person, record.day);
      const { retirement } = careerAge(s, record.person);
      if (retirement !== null && s.day >= retirement) {
        const port = contactPort(record);
        const detail = record.employer ? `Retired from ${COMPANY_BY_ID[record.employer]?.name ?? 'carrier service'}` : 'Retired from active service';
        recordPosting(s, record.person, systemById[port], detail);
        Object.assign(record, { outcome: 'retired', settled: s.day, employer: null, sighting: { port, day: s.day }, nextSearch: null });
        s.log(`${record.name} retired at ${systemById[port].short}.`);
        continue;
      }
    }
    if (record.outcome === 'placed' && carrierOperation(s, record.employer)?.model === 'closed') {
      recordPosting(s, record.person, systemById[contactPort(record)], `${COMPANY_BY_ID[record.employer].name} ceased operations`);
      Object.assign(record, { outcome: 'moved', settled: s.day, employer: null,
        sighting: { port: contactPort(record), day: s.day }, nextSearch: s.day + jobSearchInterval });
    } else if ((!record.outcome && (s.day > record.closes || record.reason==='graduate'&&!record.willing)) || (record.outcome === 'moved' && s.day >= record.nextSearch)) {
      findWork(s, record);
    }
  }
}

function returnDay(record) {
  if (record.outcome === 'placed') return record.settled + outsideTerm;
  return Math.max(record.opens, record.sighting?.day ?? 0);
}

export function departuresView(s) {
  return s.crewDepartures.cases.filter((record) => chartKnown(s, systemById[record.port].region)).map((record) => {
    const contact = contactPort(record);
    const charted = chartKnown(s, systemById[contact].region);
    const availableFrom = returnDay(record);
    const ready = Boolean(record.person && record.outcome !== 'retired' && record.outcome !== 'seconded' && record.willing && s.day >= availableFrom);
    const targets = ready && charted ? hiringHulls(s, contact).map(({ id, ship, crew }) => ({ id, name: ship.name, free: ship.maxCrew - crew.length })) : [];
    return { ...record, contact: charted ? contact : null, availableFrom, targets, ready, label: reasons[record.reason].label, terms: ready ? terms(record) : null };
  });
}

export function rehireCrew(s, id, target, sign) {
  const record = s.crewDepartures.cases.find((item) => item.id === id);
  if(record?.outcome==='seconded')return s.say('This employee signed with the breakaway company.',false);
  if(record?.outcome==='owner')return s.say('They command their own company now. See the Forge.',false);
  if (!record?.person) return s.say('There is no active contact for that former crew member.', false);
  if (record.outcome === 'retired') return s.say(record.name + ' retired from active service.', false);
  if (!record.willing) return s.say(record.name + ' declined a return to your company.', false);
  const availableFrom = returnDay(record);
  if (s.day < availableFrom) return s.say(`${record.name} will discuss a new berth from day ${availableFrom}.`, false);
  const port = contactPort(record);
  const hull = hiringHulls(s, port).find(({ id }) => id === target);
  if (!hull || !chartKnown(s, systemById[port].region)) return s.say('Dock the hiring ship at ' + systemById[port].short + '.', false);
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
  Object.assign(record, { outcome: 'returned', settled: s.day, employer: null, person: null, nextSearch: null });
  return result;
}

export function loadDepartures(raw, day, toCrew) {
  const book = newDepartures();
  const ids = new Set();
  for (const record of Array.isArray(raw?.cases) ? raw.cases : []) {
    if (!record || typeof record.id !== 'string' || !/^CD-[1-9]\d{0,7}$/.test(record.id) || ids.has(record.id)
      || !Object.hasOwn(systemById, record.port) || !reasonsInclude(record.reason) || !validDay(record.day, day)
      || typeof record.name !== 'string' || !record.name || record.opens !== record.day + reasons[record.reason].wait
      || record.closes !== record.opens + (record.reason==='graduate'?180:berthWindow)) continue;
    const outcome = ['returned', 'placed', 'moved', 'retired','owner','seconded'].includes(record.outcome) ? record.outcome : null;
    if (!outcome && (record.person?.name !== record.name || record.person.isFounder || record.person.isPartner && record.reason !== 'rescued')) continue;
    if (outcome && (!validDay(record.settled, day) || record.settled < record.day)) continue;
    const person = outcome !== 'returned' && record.person?.name === record.name && !record.person.isFounder && (!record.person.isPartner || record.reason === 'rescued')
      && Number.isFinite(record.person.wage) && record.person.wage >= 0 && record.person.attributes ? toCrew(record.person) : null;
    if (!outcome && !person) continue;
    const sighting = Object.hasOwn(systemById, record.sighting?.port) && validDay(record.sighting.day, day)
      && record.sighting.day >= record.day ? { port: record.sighting.port, day: record.sighting.day } : null;
    book.cases.push({ id: record.id, port: record.port, name: person?.name ?? Array.from(record.name).slice(0, 48).join(''), reason: record.reason, day: record.day,
      opens: record.opens, closes: record.closes, willing: record.willing === true, outcome,
      ...(record.invited===true?{invited:true}:{}),
      ...(typeof record.followed==='string'&&/^CD-[1-9]\d{0,7}$/.test(record.followed)?{followed:record.followed}:{}),
      person, settled: outcome ? record.settled : null,
      employer: outcome === 'placed' && Object.hasOwn(COMPANY_BY_ID, record.employer) ? record.employer : null,
      ...(sighting ? { sighting } : {}), ...(outcome === 'moved' && person ? { nextSearch: validDay(record.nextSearch, day + jobSearchInterval)
        ? record.nextSearch : day + jobSearchInterval } : outcome ? { nextSearch: null } : {}) });
    ids.add(record.id);
    book.next = Math.max(book.next, Number(record.id.slice(3)) + 1);
  }
  if (validDay(raw?.next, 99999999)) book.next = Math.max(book.next, raw.next);
  return book;
}

// Older stowaways could reuse an off-ship name. Preserve both identities and
// the active duty references. Returning employees keep the disambiguator.
export function disambiguateFormerCrew(s) {
  const active = new Set([...s.company.crew, ...s.fleet.flatMap(e => e.crew), ...(s.derelict?.crew ?? [])].map(p => p.name));
  s.officeCrewNames().forEach(name => active.add(name));
  for (const record of s.crewDepartures.cases) {
    if (!record.person) continue;
    if (active.has(record.name)) {
      const id = identifyCrew(s, record.person);
      let suffix = 0;
      let name;
      do {
        name = record.name.slice(0, 32) + ' ' + id + (suffix ? '-' + suffix : '');
        suffix++;
      } while (active.has(name));
      record.person.name = record.name = name;
    }
    active.add(record.name);
  }
}

export function departureProblems(s) {
  const cases = s.crewDepartures.cases;
  const active = cases.filter(({ person }) => person);
  const aboard = new Set([...s.company.crew.map(({ name }) => name), ...s.fleet.flatMap(({ crew }) => crew.map(({ name }) => name)), ...s.officeCrewNames()]);
  if (new Set(cases.map(({ id }) => id)).size !== cases.length || new Set(active.map(({ name }) => name)).size !== active.length
    || active.some(({ name }) => aboard.has(name))) {
    return ['Former crew records conflict with a current roster or each other'];
  }
  return [];
}
