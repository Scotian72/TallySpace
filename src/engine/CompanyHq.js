import { COMPANY_HQ_SITES, HQ_RULES as RULES } from '../data/companyHq.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { chartKnown } from './Contacts.js';
import { commandReadiness, trainDay } from './CrewCareer.js';
import { TRAINING_PORTS } from '../data/crewCareer.js';
import { SKILL_LABELS } from '../data/growth.js';
import { departureReason, moraleDeparture } from './CrewDepartures.js';
import { DIFFICULTIES } from '../data/rules.js';
import { personalEffects, modValue } from './Modifiers.js';

const maxHistory = 12;
const validDay = (day, max) => Number.isSafeInteger(day) && day > 0 && day <= max;
const amount = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const validSite = (port) => typeof port === 'string' && Object.hasOwn(COMPANY_HQ_SITES, port);
const payroll = (s, crew) => crew.reduce((sum, person) => sum + s.crewDailyPay(person), 0);

export const newCompanyHq = () => ({ active: null, history: [] });

export function officeRoster(s) {
  const active = s.companyHq?.active;
  if (!active) return null;
  const site = COMPANY_HQ_SITES[active.port];
  return { entry: null, crew: active.crew, ship: { name: site.name, location: active.port, maxCrew: site.berths, crewCount: active.crew.length } };
}

export function officeCrewNames(s) {
  return (s.companyHq?.active?.crew ?? []).map(({ name }) => name);
}

function instructorBlocker(person, skill) {
  if (!person?.isFit) return 'Wait until this person is fit.';
  if (person.career?.course) return 'They are attending a course.';
  if ((person.attributes[skill] ?? 0) < RULES.instructorSkill) return SKILL_LABELS[skill] + ' ' + RULES.instructorSkill + ' is needed to teach.';
  const endorsed = Object.entries(person.career?.credentials ?? {}).some(([port, card]) => card.awarded && TRAINING_PORTS[port]?.skill === skill);
  const experienced = person.level >= RULES.instructorLevel || (skill === 'command' && commandReadiness(person).ready);
  return endorsed || experienced ? null : 'Needs relevant field certification or an experienced service record.';
}

function onDutyInstructor(lease) {
  const person = lease.crew.find(({ name }) => name === lease.instructor);
  return person && !lease.missed && !instructorBlocker(person, TRAINING_PORTS[lease.port].skill) ? person : null;
}

export function setOfficeInstructor(s, name) {
  const lease = s.companyHq.active;
  if (!lease) return s.say('Lease an office first.', false);
  if (!name) {
    lease.instructor = null;
    return s.say('The office will use the school’s regular classes.');
  }
  const person = lease.crew.find((member) => member.name === name);
  if (!person) return s.say('Choose a crew member posted to this office.', false);
  const blocker = instructorBlocker(person, TRAINING_PORTS[lease.port].skill);
  if (blocker) return s.say(blocker, false);
  lease.instructor = person.name;
  return s.say(person.name + ' will coach classes at ' + TRAINING_PORTS[lease.port].name + '.');
}

export function detachOfficeInstructor(s, person) {
  const lease = s.companyHq.active;
  if (lease?.instructor === person.name) lease.instructor = null;
}

export function officeDailyCosts(s) {
  const active = s.companyHq?.active;
  if (!active) return 0;
  const teaching = onDutyInstructor(active) && active.crew.some((person) => person.isFit && person.career?.course);
  return payroll(s, active.crew) + Math.round(active.weeklyRent / RULES.rentDays) + (teaching ? RULES.teachingPay : 0);
}

export function officeTuition(s, port, fee) {
  const active = s.companyHq?.active;
  return active?.port === port && !active.missed ? Math.round(fee * RULES.tuitionRate) : fee;
}

function leaseQuote(s, port) {
  const site = COMPANY_HQ_SITES[port];
  if (!site) return null;
  const deposit = site.weeklyRent * RULES.depositWeeks;
  const due = deposit + site.weeklyRent;
  const blocker = s.companyHq.active ? 'Close your current lease before opening another office.'
    : !s.fleetCommand.chartered ? 'Register a company charter first.'
    : !chartKnown(s, systemById[port].region) ? 'Confirm this chart first.'
    : s.ship.travelPlan || s.ship.location !== port ? 'Dock here with the flagship to sign.'
    : s.company.cash < due ? 'The company cannot cover the deposit and first week.' : null;
  return { ...site, port, deposit, due, blocker };
}

export function leaseOffice(s, port) {
  const quote = validSite(port) ? leaseQuote(s, port) : null;
  if (!quote || quote.blocker) return s.say(quote?.blocker ?? 'Choose a port with company office space.', false);
  s.company.cash -= quote.due;
  s.trackFinance({ otherExpense: quote.due });
  s.companyHq.active = {
    port, opened: s.day, nextRent: s.day + RULES.rentDays, weeklyRent: quote.weeklyRent, deposit: quote.deposit,
    rentPaid: quote.weeklyRent, payroll: 0, missed: 0, arrears: 0, crew: [], instructor: null, lessons: 0
  };
  return s.say(`Opened ${quote.name} with ${quote.berths} shore berths. First week paid, rent due again on day ${s.day + RULES.rentDays}.`);
}

export function closeOffice(s, reason = 'closed') {
  const lease = s.companyHq.active;
  if (!lease) return s.say('There is no company office lease.', false);
  const { ship, crew } = officeRoster(s);
  const rentFromBond = Math.min(lease.deposit, lease.arrears);
  const refund = lease.deposit - rentFromBond;
  const severance = payroll(s, crew) * 3;
  if (reason === 'closed' && s.company.cash + refund - severance < -DIFFICULTIES[s.difficulty].creditLimit) {
    return s.say(`Closing now requires ${formatTallies(severance)} in severance. Transfer staff to docked ships or raise cash first.`, false);
  }
  if (refund) {
    s.company.cash += refund;
    s.trackFinance({ income: refund });
  }
  if (severance) {
    s.company.cash -= severance;
    s.trackFinance({ otherExpense: severance });
  }
  for (const employee of crew) s.recordCrewDeparture(employee, ship, 'released');
  const { port, opened, payroll: wagesPaid } = lease;
  const rentPaid = lease.rentPaid + rentFromBond;
  const book = s.companyHq;
  book.history.unshift({ port, opened, day: s.day, rentPaid, payroll: wagesPaid, refund, severance, released: crew.length, reason });
  book.history.length = Math.min(maxHistory, book.history.length);
  book.active = null;
  s.reconcileCharacters();
  const released = crew.length ? ` ${crew.length} shore crew released at ${systemById[port].short} with ${formatTallies(severance)} in severance.` : '';
  const text = reason === 'evicted' ? 'Lease ended after two unpaid rent notices.' : 'Company office lease closed.';
  return s.say(text + ` Deposit refund ${formatTallies(refund)}.` + released);
}

export function advanceCompanyHq(s) {
  const lease = s.companyHq.active;
  if (!lease) return;
  if (s.day >= lease.nextRent) {
    const due = lease.weeklyRent + lease.arrears;
    lease.nextRent += RULES.rentDays;
    if (s.company.cash >= due) {
      s.company.cash -= due;
      s.trackFinance({ otherExpense: due });
      lease.rentPaid += due;
      lease.arrears = 0;
      lease.missed = 0;
      s.log(`Paid company office rent of ${formatTallies(due)} at ${systemById[lease.port].short}.`);
    } else {
      lease.arrears = due;
      lease.missed += 1;
      if (lease.missed >= RULES.missedRentLimit) {
        closeOffice(s, 'evicted');
        return;
      }
      s.log(`Office rent overdue at ${systemById[lease.port].short}. ${formatTallies(due)} is outstanding.`);
    }
  }

  const wages = payroll(s, lease.crew);
  s.company.cash -= wages;
  s.trackFinance({ wages });
  lease.payroll += wages;
  const { ship } = officeRoster(s);
  for (const person of [...lease.crew]) {
    person.updateDaily(s.rng, { isOperating: false, shipIntegrity: 100, fatigueRange: [0, 2] });
    if (s.company.cash < 0) {
      person.morale = Math.max(0, person.morale - 3);
      person.loyalty = Math.max(0, person.loyalty - 1);
    }
    if (person.recoverDay(RULES.recoveryRate)) s.log(person.name + ' recovered while posted at the company office.');
    moraleDeparture(s, person, true, modValue(personalEffects(person), 'quitMult'));
    const reason = departureReason(person, s.day);
    if (reason) {
      s.recordCrewDeparture(person, ship, reason);
      lease.crew.splice(lease.crew.indexOf(person), 1);
      detachOfficeInstructor(s, person);
      s.log(`${person.name} left the company at ${systemById[lease.port].short}.`);
    }
  }
  const instructor = onDutyInstructor(lease);
  const taught = trainDay(s, lease.crew, ship, (person, xp, skill, source) => s.grantXp(person, xp, skill, source, { shore: true }), { instructor });
  if (taught) {
    s.company.cash -= RULES.teachingPay;
    s.trackFinance({ wages: RULES.teachingPay });
    lease.payroll += RULES.teachingPay;
    lease.lessons++;
  }
}

export function officeView(s) {
  const lease = s.companyHq.active;
  const active = lease ? { ...COMPANY_HQ_SITES[lease.port], ...lease, payrollDay: payroll(s, lease.crew),
    rentDaily: Math.round(lease.weeklyRent / RULES.rentDays), lessonPay: RULES.teachingPay,
    instructorOptions: lease.crew.map((person) => ({ name: person.name, blocker: instructorBlocker(person, TRAINING_PORTS[lease.port].skill) })) } : null;
  const sites = Object.keys(COMPANY_HQ_SITES).filter((port) => chartKnown(s, systemById[port].region))
    .map((port) => leaseQuote(s, port));
  return { active, sites, here: sites.find(({ port }) => port === s.ship.location) ?? null, history: s.companyHq.history };
}

export function officeProblems(s) {
  const lease = s.companyHq.active;
  if (!lease) return [];
  const site = COMPANY_HQ_SITES[lease.port];
  if (!s.fleetCommand.chartered || !site || lease.crew.length > site.berths) return ['Invalid company office or shore berth count'];
  const names = new Set([...s.company.crew, ...s.fleet.flatMap(({ crew }) => crew), ...(s.derelict?.crew ?? [])].map(({ name }) => name));
  for (const person of lease.crew) {
    if (names.has(person.name) || person.isFounder || person.isPartner || person.post || (person.career?.course && person.career.course.port !== lease.port)) {
      return ['Invalid person or duplicate name at company office'];
    }
    names.add(person.name);
  }
  if ((lease.instructor && !lease.crew.some(({ name }) => name === lease.instructor)) || lease.lessons > s.day - lease.opened
    || !validDay(lease.opened, s.day) || !validDay(lease.nextRent, s.day + RULES.rentDays)
    || lease.missed >= RULES.missedRentLimit || lease.arrears !== lease.missed * lease.weeklyRent || lease.deposit > lease.weeklyRent * RULES.depositWeeks) {
    return ['Invalid company office rent schedule or deposit'];
  }
  return [];
}

export function loadCompanyHq(raw, day, toCrew, onboardNames) {
  const book = newCompanyHq();
  const saved = raw?.active;
  if (saved && validSite(saved.port) && validDay(saved.opened, day) && validDay(saved.nextRent, day + RULES.rentDays)) {
    const site = COMPANY_HQ_SITES[saved.port];
    const names = new Set(onboardNames);
    const crew = [];
    for (const person of (Array.isArray(saved.crew) ? saved.crew : []).slice(0, site.berths)) {
      if (!person || typeof person.name !== 'string' || names.has(person.name) || person.isFounder || person.isPartner) continue;
      names.add(person.name);
      const member = toCrew(person);
      member.setCaptainStatus(false);
      member.post = null;
      if (member.career.course?.port !== saved.port) member.career.course = null;
      crew.push(member);
    }
    const weeklyRent = Math.min(50000, amount(saved.weeklyRent)) || site.weeklyRent;
    const missed = Math.min(RULES.missedRentLimit - 1, amount(saved.missed));
    book.active = { port: saved.port, opened: saved.opened, nextRent: saved.nextRent,
      weeklyRent, deposit: Math.min(weeklyRent * RULES.depositWeeks, amount(saved.deposit)),
      rentPaid: amount(saved.rentPaid), payroll: amount(saved.payroll), missed, arrears: weeklyRent * missed, crew,
      instructor: crew.some(({ name }) => name === saved.instructor) ? saved.instructor : null,
      lessons: Math.min(day - saved.opened, amount(saved.lessons)) };
  }
  book.history = (Array.isArray(raw?.history) ? raw.history : []).slice(0, maxHistory).filter((record) => record && validSite(record.port)
    && validDay(record.day, day) && validDay(record.opened, record.day) && ['closed', 'evicted'].includes(record.reason))
    .map(({ port, opened, day, reason, rentPaid, payroll, refund, severance, released }) => ({
      port, opened, day, reason, rentPaid: amount(rentPaid), payroll: amount(payroll), refund: amount(refund), severance: amount(severance), released: amount(released)
    }));
  return book;
}
