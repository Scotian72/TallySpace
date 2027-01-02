import { captainPlan, practice } from './Professions.js';
import { lesson } from './Academy.js';
import { CAREER_RULES as RULES, TRAINING_PORTS, SERVICE_DUTIES, newCareer } from '../data/crewCareer.js';
import { RESCUE_DUTIES } from '../data/fleetCommand.js';
import { SKILLS, SKILL_LABELS, POST_JOBS } from '../data/growth.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { formatTallies } from '../currency.js';
import { MAX_LEVEL } from './CrewMember.js';
import { CREDENTIALS, FIELD_ASSESSMENT } from '../data/crewCredentials.js';
import { systemById } from '../data/systems.js';
import { loadCredentials, noteFieldwork, startFieldAssessment } from './CrewCredentials.js';
import * as Growth from './Growth.js';
import { earnDuty, noteMilestone, postOf } from './Officers.js';

const cap = (value, max) => Math.min(value, max);
const bounded = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const careerOf = (person) => person.career ??= newCareer();

export function loadCareer(raw, person, day) {
  const legacyJobs = Number.isFinite(person.record?.captainWins) ? Math.max(0, Math.floor(person.record.captainWins)) : 0;
  const legacyWatches = Number.isFinite(person.record?.flightDays) ? Math.min(legacyJobs * 4, Math.max(0, Math.floor(person.record.flightDays))) : 0;
  const data = newCareer();
  for (const key of [...Object.keys(CONTRACT_TYPES), ...Object.keys(SERVICE_DUTIES), 'rescue', 'support', 'fix']) {
    const row = raw?.duties?.[key];
    if (row && ['completed', 'partial', 'failed'].every(k => bounded(row[k], 0, 1e8))) {
      data.duties[key] = { completed: row.completed, partial: row.partial, failed: row.failed };
    }
  }
  data.captains = (Array.isArray(raw?.captains) ? raw.captains : []).slice(0, 8)
    .filter(r => typeof r?.name === 'string' && r.name.trim() && bounded(r.jobs, 1, 1e8))
    .map(r => ({ name: r.name.slice(0, 80), id: bounded(r.id, 1, 1e8) ? r.id : null, jobs: r.jobs }));
  data.watches = bounded(raw?.watches, 0, 1e8) ? raw.watches : legacyWatches;
  data.commandJobs = bounded(raw?.commandJobs, 0, 1e8) ? raw.commandJobs : legacyJobs;
  data.reliability = bounded(raw?.reliability, 0, 100) ? raw.reliability : Math.min(65, 50 + 2 * legacyJobs);
  data.courses = bounded(raw?.courses, 0, 1e8) ? raw.courses : 0;
  data.xp = (Array.isArray(raw?.xp) ? raw.xp : []).slice(0, RULES.xpLogSize)
    .filter((entry) => entry && bounded(entry.day, 1, day) && bounded(entry.amount, 1, 1e6) && typeof entry.source === 'string')
    .map(({ day, amount, source }) => ({ day, amount, source: source.slice(0, 120) }));
  data.service = (Array.isArray(raw?.service) ? raw.service : []).slice(0, RULES.serviceLogSize)
    .filter((entry) => entry && bounded(entry.day, 1, day) && typeof entry.ship === 'string' && typeof entry.detail === 'string')
    .map(({ day, ship, detail }) => ({ day, ship: ship.slice(0, 64), detail: detail.slice(0, 180) }));
  data.qualifiedOn = bounded(raw?.qualifiedOn, 1, day) ? raw.qualifiedOn : null;
  data.credentials = loadCredentials(raw?.credentials, data.service, day);
  data.trainedOn = bounded(raw?.trainedOn, 1, day) ? raw.trainedOn : null;
  const last = raw?.lastCommand;
  if (last && bounded(last.day, 1, day) && /^(flagship|FS-[1-9]\d{0,6})$/.test(last.shipId) && typeof last.work === 'string'
    && ['SUCCESS', 'PARTIAL', 'FAILURE'].includes(last.result)) {
    data.lastCommand = { day: last.day, shipId: last.shipId, work: last.work.slice(0, 90), result: last.result,
      review: ['backed', 'coached'].includes(last.review) ? last.review : null };
  }
  const course = raw?.course;
  if (course && Object.hasOwn(TRAINING_PORTS, course.port) && bounded(course.started, 1, day)
    && bounded(course.attended, 0, TRAINING_PORTS[course.port].days - 1)) {
    data.course = { port: course.port, started: course.started, attended: course.attended };
  }
  return data;
}

export function recordXp(s, person, amount, source) {
  if (person.level >= MAX_LEVEL || !source || !Number.isFinite(amount) || amount <= 0) return;
  const history = careerOf(person).xp;
  history.unshift({ day: s.day, amount, source });
  history.length = Math.min(history.length, RULES.xpLogSize);
}

export function recordPosting(s, person, ship, detail) {
  const service = careerOf(person).service ??= [];
  if (service[0]?.day === s.day && service[0].ship === ship.name && service[0].detail === detail) return;
  service.unshift({ day: s.day, ship: ship.name, detail });
  service.length = Math.min(service.length, RULES.serviceLogSize);
}

export function commandReadiness(person) {
  const career = person?.career ?? newCareer();
  const { skill, watches, jobs, reliability } = RULES.commander;
  const met = {
    skill: (person?.attributes.command ?? 0) >= skill,
    watches: career.watches >= watches,
    jobs: career.commandJobs >= jobs,
    reliability: career.reliability >= reliability
  };
  return { ready: person?.isFit && Object.values(met).every(Boolean), met, ...career, required: RULES.commander };
}

function noteQualification(s, person, ship, before, toLog) {
  if ((before && person.career?.qualifiedOn) || !commandReadiness(person).ready) return;
  const career = careerOf(person);
  if (!career.qualifiedOn) {
    career.qualifiedOn = s.day;
    recordPosting(s, person, ship, 'Qualified for independent ship command');
  }
  noteMilestone(s, person, 'qualified for independent ship command.', toLog);
}

function noteCommandWork(s, person, ship, result, toLog, command = null) {
  const before = commandReadiness(person).ready;
  const career = careerOf(person);
  career.commandJobs++;
  if (command) career.lastCommand = { day: s.day, ...command, result, review: null };
  const change = result === 'SUCCESS' ? 3 : result === 'PARTIAL' ? 1 : -2;
  career.reliability = Math.max(0, cap(career.reliability + change, 100));
  noteQualification(s, person, ship, before, toLog);
}

export function keepCommandWatch(s, crew, ship, { toLog = true, shipId = 'flagship' } = {}) {
  if (!ship.travelPlan) return;
  const assignment = s.taskFleetFor(shipId)?.run?.job?.witnesses?.find(({ id }) => id === shipId);
  const work = ship.activeContract ?? (assignment ? { jobLead: assignment.lead, type: assignment.type } : null);
  for (const person of crew) {
    const lead = work?.jobLead === person.name && CONTRACT_TYPES[work.type]?.skill === 'command';
    if (!person.isFit || (person !== ship.captain && person.post !== 'executive' && !lead)) continue;
    const before = commandReadiness(person).ready;
    careerOf(person).watches++;
    noteQualification(s, person, ship, before, toLog);
  }
}

export function fieldAssessment(s, ship, person, activity, grant, toLog = true) {
  for (const card of noteFieldwork(s, person, activity)) {
    recordPosting(s, person, ship, 'Earned ' + card.title + ' endorsement');
    noteMilestone(s, person, 'earned the ' + card.title + ' endorsement.', toLog);
    grant(person, FIELD_ASSESSMENT.xp, TRAINING_PORTS[card.school].skill, 'Endorsement · ' + card.title);
  }
}

// A ship's assigned complement rotates through the watch. Specialists and
// command always serve. Don't train spare passengers on an overstaffed ship.
export function serviceExperience(s, view, duty, result = 'SUCCESS') {
  const [type, label, scale, skill] = SERVICE_DUTIES[duty];
  const { ship } = view;
  const fit = view.activeCrew();
  if (!fit.length) return;
  const specialty = skill ?? CONTRACT_TYPES[type].skill;
  const actor = specialty === 'command' && fit.includes(ship.captain) ? ship.captain : view.getBestCrew(specialty);
  const team = fit.filter(p => p === actor || p === ship.captain || p.post === 'executive' || POST_JOBS[p.post]?.includes(type));
  const reserve = fit.filter(p => !team.includes(p));
  // Give the next watch to those with the least practice in this duty.
  const count = p => Object.values(p.career?.duties?.[duty] ?? {}).reduce((sum, n) => sum + n, 0);
  reserve.sort((a, b) => count(a) - count(b));
  team.push(...reserve.slice(0, Math.max(0, (ship.optimalCrew ?? ship.minCrew) - team.length)));
  const shipId = view.fleetEntryId ?? 'flagship';
  const task = { type, id: [shipId, duty, s.day].join(':'), destination: ship.location };
  jobExperience(s, team, ship, task, result, actor, (...args) => view.grantXp(...args),
    { toLog: view === s, shipId, duty, label, scale, skill: specialty });
  Growth.contractGrowth(s, team, ship, task, result, actor, { toLog: view === s, skill: specialty });
}

export function logDuty(person, ship, duty, result) {
  const career = careerOf(person);
  if (!Object.hasOwn(CONTRACT_TYPES, duty) && !Object.hasOwn(SERVICE_DUTIES, duty) && !['rescue','support','fix'].includes(duty)) return;
  const row = career.duties[duty] ??= { completed: 0, partial: 0, failed: 0 };
  const key = result === 'SUCCESS' ? 'completed' : result === 'PARTIAL' ? 'partial' : 'failed';
  row[key] = cap(row[key] + 1, 1e8);
  const captain = ship.captain;
  if (!captain) return;
  const id = captain.personnelId ?? null;
  const found = career.captains.findIndex(r => id && r.id ? r.id === id : r.name === captain.name);
  const previous = found < 0 ? 0 : career.captains.splice(found, 1)[0].jobs;
  career.captains.unshift({ id, name: captain.name, jobs: cap(previous + 1, 1e8) });
  career.captains.length = Math.min(8, career.captains.length);
}

// Early levels teach the job. On the long calendar, veteran watches pay
// less XP, with extra credit for fresh work and dangerous assignments.
// No change to paid courses, command qualification, or permanent practice.
export function watchLearning(s, person, duty, challenge) {
  if (s.campaignPace !== 'long' || person.level < 4) return 1;
  const familiar = (person.career?.duties?.[duty]?.completed ?? 0) > 5;
  const rate = person.level < 5 ? 0.55 : person.level < 7 ? 0.24 : familiar ? 0.045 : 0.10;
  return Math.min(1, rate * (1 + (familiar ? 0 : 0.5) + challenge / 16));
}

// Use existing service records. Renaming a crew member or moving them
// to another ship never resets their personal goal.
export function dutyGoal(p) {
  if (!p || p.robot) return null;
  const types = ['Survey','Emergency Delivery','Salvage Lead','Passenger','Prospecting','Escort'];
  const work = p.traits?.includes('Idealist') ? 'Emergency Delivery'
    : p.riskTolerance >= 80 ? 'Bounty Hunt'
    : types[Math.abs(Math.trunc((p.discipline ?? 50) + (p.greed ?? 50)*3 + (p.riskTolerance ?? 50))) % types.length];
  const done=p.career?.duties?.[work]?.completed ?? 0;
  return { work, done, next:[1,5,20].find(n=>n>done) };
}

export function jobExperience(s, crew, ship, contract, result, actor, grant, { toLog = true, shipId = 'flagship', duty = contract.type, label = contract.type, scale = 1, skill } = {}) {
  const rules = CONTRACT_TYPES[contract.type] ?? CONTRACT_TYPES.Freight;
  const plan=duty===contract.type?captainPlan(s,contract.type,ship):null;
  if(plan&&ship.captain.isFit&&crew.includes(ship.captain)&&!(actor===ship.captain&&rules.skill===plan.key))
    practice(ship.captain,plan.key,result==='SUCCESS'?6:3);
  const trial=s.legacy?.trial;
  if(trial && !s.legacy.judged && trial.length<5 && ship.captain?.isPartner &&
    crew.includes(ship.captain) && ['SUCCESS','PARTIAL','FAILURE'].includes(result)){
    trial.push(result);
  }
  const challenge = Math.max(0, Math.min(12, Math.round(((contract.risk ?? 25) - 25) / 4)));
  for (const person of crew) {
    if (!person.isFit) continue;
    const goal=dutyGoal(person);
    logDuty(person, ship, duty, result);
    if(person.life&&result==='SUCCESS'&&duty===goal?.work)person.life.worked=s.day;
    if (s.campaignPace==='long' && result==='SUCCESS' && duty===goal?.work && goal.done+1===goal.next) {
      const lead=person===actor;
      person.loyalty=Math.min(100,person.loyalty+(lead?4:1));
      grant(person,lead?45:15,skill ?? rules.skill,'Personal goal · '+duty);
      if (toLog) s.log(person.name+' reached a goal aboard '+ship.name+' · '+goal.next+' × '+duty+(lead?' as lead.':' on watch.'));
    }
    const command = person === ship.captain || person.post === 'executive' || (person === actor && (skill ?? rules.skill) === 'command');
    const post = postOf(person);
    const onDuty = Boolean(post && POST_JOBS[person.post]?.includes(contract.type));
    const focus = person === actor ? (skill ?? rules.skill) : onDuty ? post.skill : command ? 'command' : null;
    const dutyBonus = (person === actor ? 8 : 0) + (onDuty ? 5 : 0) + (command ? 3 : 0);
    const xp = (RULES.xpByResult[result] + dutyBonus + (result === 'SUCCESS' ? challenge : challenge / 2)) * rules.xpMult;
    const reason = result === 'SUCCESS' ? 'completed' : result === 'PARTIAL' ? 'partial' : 'lessons from failure';
    const learning = watchLearning(s, person, duty, challenge);
    grant(person, Math.max(1, xp * scale * learning), focus, label + ' · ' + reason);
    if (onDuty) earnDuty(s, person, RULES.postByResult[result] * scale, { toLog, ship });
    if (result === 'SUCCESS' && (person === actor || onDuty)) {
      const destination = systemById[contract.destination]?.short;
      fieldAssessment(s, ship, person, { kind: 'job', detail: contract.type,
        key: `job:${contract.id ?? [shipId, contract.origin, contract.destination, s.day].join(':')}`,
        action: contract.type + (destination ? ' to ' + destination : '') }, grant, toLog);
    }
    if (command) noteCommandWork(s, person, ship, result, toLog, person === ship.captain ? { shipId, work: label } : null);
  }
}

export function rescueExperience(s, view, call, duty) {
  const { skill, label } = RESCUE_DUTIES[duty];
  const lead = duty === 'tow' || duty === 'screen';
  const source = lead ? 'Public rescue' : 'Rescue support';
  const actor = view.getBestCrew(skill);
  for (const person of view.activeCrew()) {
    logDuty(person, view.ship, lead ? 'rescue' : 'support', 'SUCCESS');
    const captain = person === view.ship.captain;
    const officer = postOf(person)?.skill === skill;
    const focus = person === actor || officer ? skill : captain ? 'command' : null;
    view.grantXp(person, (person === actor ? 18 : 10) * (lead ? 1 : 0.5), focus, source);
    if (focus) Growth.practise(s, person, focus, lead ? 3 : 2, { toLog: false });
    if (officer) earnDuty(s, person, lead ? 2 : 1, { toLog: false, ship: view.ship });
    if (focus || captain) recordPosting(s, person, view.ship, label + ' · ' + call.ship);
    if (lead && (person === actor || captain || officer)) {
      fieldAssessment(s, view.ship, person, { kind: 'rescue', detail: call.kind, key: 'rescue:' + call.id,
        action: label + ' · ' + call.ship }, (...args) => view.grantXp(...args), false);
    }
    if (lead && (captain || person.post === 'executive')) {
      noteCommandWork(s, person, view.ship, 'SUCCESS', false, captain ? { shipId: view.fleetEntryId, work: source } : null);
    }
  }
}

export function availableCommandReview(s, entry) {
  const captain = entry?.ship.captain;
  const operation = captain?.career?.lastCommand;
  return operation && operation.shipId === entry.id && !operation.review && s.day - operation.day <= 14 ? operation : null;
}

function trainingBlocker(s, ship, person) {
  if (ship.travelPlan) return 'Dock at a training port first.';
  const school = TRAINING_PORTS[ship.location];
  if (!school) return 'There is no school at this port.';
  if (!person.isFit) return 'Wait until they are fit for duty.';
  if (person.career?.course || person.study) return 'They are already attending a course.';
  const fleet = s.fleet.find((entry) => entry.ship === ship);
  if (fleet && (!fleet.orders.hold || fleet.orders.sendTo || s.getOtherRegularDuty(fleet.id)
    || s.taskFleetFor(fleet.id) || s.getMiningAssignment(fleet.id) || s.getSurveyAssignment(fleet.id)))
    return 'Put the ship on hold and release its standing orders before paying for training.';
  const next = (person.career?.trainedOn ?? -RULES.recessDays) + RULES.recessDays;
  if (s.day < next) return 'They can take another course from day ' + next + '.';
  if (s.company.cash < s.officeTuition(ship.location, school.fee)) return 'The company cannot cover tuition.';
  return null;
}

export function trainingView(s, ship, person) {
  const course = person.career?.course;
  const port = course?.port ?? ship.location;
  const school = TRAINING_PORTS[port];
  if (!school || (!course && ship.travelPlan)) return null;
  return { ...school, fee: s.officeTuition(port, school.fee), port, course, credential: CREDENTIALS[port], blocker: trainingBlocker(s, ship, person) };
}

export function trainingAction(s, roster, index, action) {
  const office = roster === 'office' ? s.officeRoster() : null;
  const entry = roster === 'flagship' || roster === 'office' ? null : s.getFleetShip(roster);
  if (roster !== 'flagship' && !entry && !office) return s.say('That ship or office is unavailable.', false);
  const crew = office?.crew ?? entry?.crew ?? s.company.crew;
  const person = crew[Number(index)];
  if (!person) return s.say('Choose a crew member.', false);
  const ship = office?.ship ?? entry?.ship ?? s.ship;
  if (action === 'leave' && person.career?.course) {
    person.career.course = null;
    return s.say(person.name + ' left the course and kept the practice already earned.');
  }
  if (action !== 'enroll') return s.say('Choose whether to start or leave the course.', false);
  const issue = trainingBlocker(s, ship, person);
  if (issue) return s.say(issue, false);
  const school = TRAINING_PORTS[ship.location];
  const fee = s.officeTuition(ship.location, school.fee);
  s.company.cash -= fee;
  s.trackFinance({ otherExpense: fee });
  if (entry) {
    entry.totals.costs += fee;
    s.recordTaskFleetCost(entry.id, fee);
  }
  careerOf(person).course = { port: ship.location, started: s.day, attended: 0 };
  return s.say(person.name + ' enrolled at ' + school.name + ' for ' + formatTallies(fee) + '.');
}

export function trainDay(s, crew, ship, grant, { instructor = null } = {}) {
  let taught = false;
  for (const person of crew) {
    if(person.study && lesson(s,person,ship,instructor))taught=true;
    const course = person.career?.course;
    if (!course || s.day <= course.started) continue;
    if (ship.travelPlan || ship.location !== course.port) {
      person.career.course = null;
      s.log(person.name + ' left training when ' + ship.name + ' departed.');
      continue;
    }
    if (!person.isFit) continue;
    const school = TRAINING_PORTS[course.port];
    course.attended++;
    const coached = instructor && instructor !== person;
    if (coached) taught = true;
    Growth.practise(s, person, school.skill, coached ? 7 : 4, { toLog: false });
    grant(person, coached ? 8 : 6, school.skill, coached ? school.name + ' · coached by ' + instructor.name : school.name);
    if (course.attended < school.days) continue;
    const career = person.career;
    career.course = null;
    career.trainedOn = s.day;
    career.courses++;
    recordPosting(s, person, ship, 'Completed ' + school.name);
    if (coached) recordPosting(s, instructor, ship, 'Taught ' + person.name + ' at ' + school.name);
    startFieldAssessment(person, course.port, s.day);
    Growth.practise(s, person, school.skill, 10, { toLog: false });
    grant(person, 16, school.skill, 'Completed ' + school.name);
    if (postOf(person)?.skill === school.skill) earnDuty(s, person, 2, { ship });
    noteMilestone(s, person, 'completed ' + school.name + ' training in ' + SKILL_LABELS[school.skill].toLowerCase() + '.');
  }
  if (taught) {
    Growth.practise(s, instructor, 'command', 2, { toLog: false });
    grant(instructor, 4, 'command', 'Coached a shore class');
  }
  return taught;
}

export function mentorAction(s, roster, teacher, student, setStudent) {
  const entry = roster === 'flagship' ? null : s.getFleetShip(roster);
  if (roster !== 'flagship' && !entry) return s.say('That ship is no longer in the fleet.', false);
  const crew = entry?.crew ?? s.company.crew;
  const apprentice = student === '' ? '' : crew[Number(student)]?.name;
  if (apprentice === undefined) return s.say('Choose a trainee.', false);
  const result = setStudent(crew, crew[Number(teacher)], entry?.ship ?? s.ship, apprentice);
  return s.say(result.message, result.ok);
}

export function xpFocus(person, ship, focus) {
  if (person.isFounder && SKILLS.includes(person.disciplineFocus)) return person.disciplineFocus;
  return SKILLS.includes(focus) ? focus : postOf(person)?.skill ?? (person === ship.captain ? 'command' : null);
}
