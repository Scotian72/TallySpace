import { COMPANIES, COMPANY_BY_ID, COMPANY_CARRIERS } from '../data/companies.js';
import { CARRIER_KEYS, CARRIER_TIERS } from '../data/demand.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { chartKnown } from './Contacts.js';
import { carrierOperation } from './CompanyMarket.js';
import { recordPosting } from './CrewCareer.js';
import { characterNames, waypointSurvivorNames } from './Characters.js';
import { SPECIALISTS } from '../data/robotics.js';
import CrewGenerator from './CrewGenerator.js';
import RNG from './RNG.js';

export const HIRING_WINDOW = { escort: 10, closed: 14 };
const signingDays = 3;
const archiveLimit = 24;
const positions = [
  { name: 'Route engineer', archetype: 'Dockside Mechanic', skill: 'engineering' },
  { name: 'Relief navigator', archetype: 'Veteran Pilot', skill: 'navigation' },
  { name: 'Dispatch lead', archetype: 'Corporate Clerk', skill: 'command' }
];
const carrierIds = Object.keys(COMPANY_CARRIERS);
const operationKey = (company, change) => company + '.' + change;
const hasCarrier = (id) => typeof id === 'string' && Object.hasOwn(COMPANY_CARRIERS, id);
const validDay = (value, day) => Number.isInteger(value) && value > 0 && value <= day;

export const newHiringBoard = () => ({ opened: [], applicants: [], placements: [], totals: { hired: 0, placed: 0, left: 0 } });

function candidateCount(tier, change) {
  if (change === 'escort') return tier === 'interregional' ? 2 : 1;
  return tier === 'interregional' ? 3 : 2;
}

function hiringSeed(s, company, change) {
  const index = carrierIds.indexOf(company) + 1;
  return (s.rng.seed ^ Math.imul(index * 2 + (change === 'closed' ? 1 : 0), 0x9e3779b9) ^ s.day) >>> 0;
}

export function applicantNames(s) {
  return (s.hiringBoard?.applicants ?? []).map(({ person }) => person.name);
}

export function reservedNames(s) {
  const crew = [...s.company.crew, ...s.company.availableCrew, ...s.fleet.flatMap(({ crew }) => crew), ...(s.derelict?.crew ?? [])];
  return new Set([...crew.map(({ name }) => name), ...applicantNames(s), ...s.formerCrewNames(), ...s.officeCrewNames(), ...characterNames(), ...waypointSurvivorNames(s),
    ...SPECIALISTS.map(({ name }) => name)].map((name) => name.normalize('NFC').toLowerCase()));
}

export function carrierStaffReleased(s, route, key, tier, change) {
  const company = carrierIds.find((id) => COMPANY_CARRIERS[id].route === route.id && COMPANY_CARRIERS[id].key === key);
  const book = s.hiringBoard;
  if (!company || !book || !Object.hasOwn(HIRING_WINDOW, change) || !Object.hasOwn(CARRIER_TIERS, tier)) return;
  const cohort = operationKey(company, change);
  if (book.opened.includes(cohort)) return;
  book.opened.push(cohort);

  const employer = COMPANY_BY_ID[company];
  const names = reservedNames(s);
  const rng = new RNG(hiringSeed(s, company, change));
  const generator = new CrewGenerator({ rng, archetypes: s.crewGenerator.archetypes, traits: s.crewGenerator.traits });
  const start = rng.int(0, positions.length - 1);
  for (let i = 0; i < candidateCount(tier, change); i++) {
    const role = (start + i) % positions.length;
    const position = positions[role];
    const person = generator.generateCandidate([position.archetype],employer.home);
    const name = person.name;
    let suffix = 2;
    while (names.has(person.name.normalize('NFC').toLowerCase())) person.name = name + ' ' + suffix++;
    names.add(person.name.normalize('NFC').toLowerCase());
    person.level = tier === 'interregional' ? 4 : tier === 'regional' ? 3 : 2;
    person.rolePreference = position.skill;
    person.personalHistory = `${position.name} with ${employer.name}. ${change === 'closed' ? 'Their office has closed.' : 'Their freight berth was cut when the office switched to escort work.'}`;
    if (position.skill === 'command') {
      person.career.watches = 5;
      person.career.commandJobs = 1;
      person.career.reliability = 53;
    }
    book.applicants.push({ id: cohort + '.' + i, company, change, role, person, opened: s.day, closes: s.day + HIRING_WINDOW[change] });
  }
  s.log(`${employer.name} released crew. The hiring board at ${systemById[employer.home].short} has their applications through day ${s.day + HIRING_WINDOW[change]}.`);
}

function archive(s, application, outcome, employer = null, paid = 0) {
  const book = s.hiringBoard;
  const { id, company, person } = application;
  book.applicants = book.applicants.filter((item) => item.id !== id);
  book.placements.unshift({ name: person.name, company, employer, day: s.day, outcome, paid });
  book.totals[outcome] += 1;
  book.placements.length = Math.min(archiveLimit, book.placements.length);
}

export function placeWithCarrier(s, port, signing, excluded = null) {
  const region = systemById[port].region;
  const employers = COMPANIES.filter((company) => company.id !== excluded && company.regions.includes(region)
    && hasCarrier(company.id)).flatMap((company) => {
    const current = carrierOperation(s, company.id);
    if (!current || current.model === 'closed' || current.cash < signing + 1200) return [];
    const { route, key } = COMPANY_CARRIERS[company.id];
    const firm = s.demand[route].competition.firms[key];
    return firm.review ? [{ company, cash: current.cash, route, key, signing }] : [];
  }).sort((a, b) => b.cash - a.cash || a.company.id.localeCompare(b.company.id));
  const best = employers[0];
  if (!best) return null;
  s.demand[best.route].accounts[best.key] -= best.signing;
  return best.company;
}

export function advanceHiringBoard(s) {
  for (const applicant of s.hiringBoard.applicants.filter(({ closes }) => s.day > closes)) {
    const signing = applicant.person.wage * signingDays;
    const employer = placeWithCarrier(s, COMPANY_BY_ID[applicant.company].home, signing, applicant.company);
    if (employer) {
      archive(s, applicant, 'placed', employer.id, signing);
      s.log(`${applicant.person.name} accepted a berth with ${employer.name} for a ${formatTallies(signing)} signing payment.`);
    } else archive(s, applicant, 'left');
  }
}

export function hiringHulls(s, port) {
  return [{ id: 'flagship', ship: s.ship, crew: s.company.crew, entry: null },
    ...s.fleet.map((entry) => ({ id: entry.id, ship: entry.ship, crew: entry.crew, entry }))]
    .filter(({ ship }) => !ship.travelPlan && ship.location === port);
}

// A rival's offer is independent of our reputation. The exchange shows
// our actual asking price, including the risk of joining a struggling crew.
function terms(s,person){
  const rate=s.reputation>=75?-15:s.reputation>=50?-8:s.reputation<15?15:0;
  const unrest=s.company.crew.length && s.company.crew.reduce((sum,c)=>sum+c.morale,0)<45*s.company.crew.length?10:0;
  return {standing:rate,unrest,signing:Math.round(person.wage*signingDays*(100+rate+unrest)/100)};
}

export function hiringBoardView(s) {
  const book = s.hiringBoard;
  return {
    placements: book.placements.filter(({ company }) => chartKnown(s, systemById[COMPANY_BY_ID[company].home].region)),
    applicants: book.applicants.flatMap((application) => {
      const company = COMPANY_BY_ID[application.company];
      const port = company.home;
      const person = application.person;
      if (s.day > application.closes || !chartKnown(s, systemById[port].region)) return [];
      const targets = hiringHulls(s, port).map(({ id, ship, crew, entry }) => ({
        id, name: ship.name, free: Math.max(0, ship.maxCrew - crew.length), wages: s.crewDailyPay(person, entry)
      }));
      return [{ ...application, companyName: company.name, port, targets, position: positions[application.role].name,
        ...terms(s,person) }];
    }).sort((a, b) => Number(Boolean(b.targets.length)) - Number(Boolean(a.targets.length)) || a.closes - b.closes)
  };
}

export function hireApplicant(s, id, target, sign) {
  const application = s.hiringBoard.applicants.find((item) => item.id === id && s.day <= item.closes);
  if (!application) return s.say('That crew member has left the hiring board.', false);
  const company = COMPANY_BY_ID[application.company];
  const hull = hiringHulls(s, company.home).find(({ id }) => id === target);
  if (!hull || !chartKnown(s, systemById[company.home].region)) return s.say('Dock the hiring ship at ' + systemById[company.home].short + ' first.', false);
  const {signing}=terms(s,application.person);
  const result = sign(application.person, hull.entry, signing);
  if (!result.ok) return result;
  recordPosting(s, application.person, hull.ship, `Former ${positions[application.role].name.toLowerCase()} with ${company.name}`);
  archive(s, application, 'hired', null, signing);
  return result;
}

export function loadHiringBoard(raw, toCrew, day) {
  const book = newHiringBoard();
  const cohorts = carrierIds.flatMap((company) => Object.keys(HIRING_WINDOW).map((change) => operationKey(company, change)));
  book.opened = Array.isArray(raw?.opened) ? [...new Set(raw.opened.filter((name) => cohorts.includes(name)))] : [];
  const seen = new Set();
  for (const item of (Array.isArray(raw?.applicants) ? raw.applicants : []).slice(0, cohorts.length * 3)) {
    if (!item || !hasCarrier(item.company) || !Object.hasOwn(HIRING_WINDOW, item.change) || !Number.isInteger(item.role) || !positions[item.role]
      || !validDay(item.opened, day) || item.closes !== item.opened + HIRING_WINDOW[item.change]
      || typeof item.person?.name !== 'string' || !item.person.name) continue;
    const cohort = operationKey(item.company, item.change);
    if (![0, 1, 2].some((i) => item.id === cohort + '.' + i) || seen.has(item.id)) continue;
    seen.add(item.id);
    if (!book.opened.includes(cohort)) book.opened.push(cohort);
    book.applicants.push({ id: item.id, company: item.company, change: item.change, role: item.role,
      opened: item.opened, closes: item.closes, person: toCrew(item.person) });
  }
  book.placements = (Array.isArray(raw?.placements) ? raw.placements : []).slice(0, archiveLimit).filter((item) => item
    && typeof item.name === 'string' && hasCarrier(item.company) && validDay(item.day, day)
    && ['hired', 'placed', 'left'].includes(item.outcome) && (item.outcome !== 'placed' || hasCarrier(item.employer)))
    .map(({ company, day, name, employer, outcome, paid }) => ({ company, day, name: name.slice(0, 48),
      employer: outcome === 'placed' ? employer : null, outcome, paid: Number.isSafeInteger(paid) ? Math.max(0, paid) : 0 }));
  for (const outcome of Object.keys(book.totals)) {
    const recorded = book.placements.filter((item) => item.outcome === outcome).length;
    const total = raw?.totals?.[outcome];
    book.totals[outcome] = Number.isSafeInteger(total) ? Math.max(recorded, Math.min(cohorts.length * 3, total)) : recorded;
  }
  return book;
}

export function hiringProblems(s) {
  const { applicants, placements, opened } = s.hiringBoard;
  const ids = applicants.map(({ id }) => id);
  const names = applicantNames(s).map((name) => name.normalize('NFC').toLowerCase());
  if (ids.length !== new Set(ids).size || names.length !== new Set(names).size) return ['Hiring exchange has duplicate candidates'];
  if (applicants.some(({ company, change, opened: day, closes }) => !opened.includes(operationKey(company, change))
    || closes !== day + HIRING_WINDOW[change])) return ['Hiring exchange has inconsistent opening dates'];
  if (placements.some(({ outcome, employer, paid }) => !Number.isSafeInteger(paid) || paid < 0
    || (outcome === 'placed' && !hasCarrier(employer)))) return ['Hiring exchange has an invalid placement'];
  return [];
}
