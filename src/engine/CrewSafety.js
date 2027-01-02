import { heard, live, shipReport, transmit } from './Dispatches.js';
import { formatTallies } from '../currency.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { systemById } from '../data/systems.js';
import { rememberCrewDebrief } from './CrewRelations.js';

export const REVIEW_DAYS = 4;
const STRAIN_DAYS = 24;
const NOTICE_DAYS = 2;
const PLAYER_RESPONSES = ['backed', 'heard', 'dismissed'];
const CHANGE = { backed: 8, heard: 2, dismissed: -6, ignored: -3 };
const RESULT = {
  backed: 'The captain backed their account and paid for relief cover.',
  heard: 'The captain listened and agreed to review the watch plan.',
  dismissed: 'The captain told them to get back on watch.',
  ignored: 'The captain let their request for a debrief lapse.'
};

const canReview = (person) => !person.isFounder;
const canLeave = (person) => !person.isFounder && !person.isPartner;
const port = (id) => systemById[id]?.short ?? id;
const clamp = (n) => Math.max(0, Math.min(100, n));

function refusalAt(person) {
  return (person.riskTolerance >= 72 ? 5 : 4) + (person.loyalty >= 80 ? 1 : 0);
}

export function crewStrain(person, day) {
  if (!canReview(person)) return 0;
  const jobs = person.crewJobs ?? [];
  let strain = 0;
  for (let i = jobs.length - 1; i >= 0; i--) {
    const job = jobs[i];
    if (!Object.hasOwn(job, 'pressure') || day - job.day >= STRAIN_DAYS) continue;
    const change = job.response === 'backed' ? -2 : job.response === 'heard' ? Math.max(0, job.pressure - 1)
      : job.response === 'dismissed' ? job.pressure + 1 : job.pressure || (job.result === 'SUCCESS' ? -1 : 0);
    strain = Math.max(0, strain + change);
  }
  return strain;
}

function latestHardJob(person, day) {
  return person.crewJobs?.find((job) => job.pressure > 0 && day - job.day < STRAIN_DAYS);
}

export function reviewOpen(job, day) {
  return job.pressure > 0 && !job.response && day <= job.day + REVIEW_DAYS;
}

function shouldGiveNotice(person, day) {
  return canLeave(person) && crewStrain(person, day) >= refusalAt(person) + 3;
}

// Only the watch aboard the ship knows about a bad crossing until it
// reaches the owner. A late report cannot extend the relief deadline.
export function sendDebrief(s,entry){
  if(!s.comms.enabled||live(s,entry.ship))return;
  const hands=entry.crew.filter(c=>canReview(c)&&c.crewJobs?.[0]?.day===s.day&&reviewOpen(c.crewJobs[0],s.day));
  if(!hands.length)return;
  const job=hands[0].crewJobs[0],signal='review-'+entry.id+'-'+s.day;
  for(const c of hands)c.crewJobs[0].signal=signal;
  const title=entry.ship.name+' · '+job.type+' to '+port(job.to)+'. '+hands.length+' crew requested a debrief. Reply must arrive by day '+(s.day+REVIEW_DAYS)+'.';
  shipReport(s,entry.id,title,{sender:hands[0].name,kind:'Crew',vessel:entry.id,expires:s.day+REVIEW_DAYS,urgent:true},signal);
}
export function jobKnown(s,job,entry){
  return !entry||!job.signal||s.day-job.day>45||heard(s,job.signal)||live(s,entry.ship);
}
export function safetyView(s, person, entry = null) {
  if (!canReview(person)) return null;
  if(entry&&person.crewJobs?.some(j=>!jobKnown(s,j,entry)))person={...person,crewJobs:person.crewJobs.filter(j=>jobKnown(s,j,entry))};
  const jobs = (person.crewJobs ?? []).filter((job) => reviewOpen(job, s.day));
  const strain = crewStrain(person, s.day);
  const refusing = strain >= refusalAt(person);
  const notice = shouldGiveNotice(person, s.day) ? person.safetyNoticeDay ?? null : null;
  if (!jobs.length && !refusing && !notice) return null;
  return { jobs, strain, refusing, notice, cost: Math.max(60, s.crewDailyPay(person, entry)), reason: latestHardJob(person, s.day) };
}

export function safetyBlocker(crew, ship, contract, day) {
  const type = contract.type;
  const unsafe = contract.risk >= 55 || ship.integrity < 45 || type === 'Escort' || CONTRACT_TYPES[type]?.combat || CONTRACT_TYPES[type]?.illegal;
  if (!unsafe) return null;
  const agreement = crew.find(({ civilDutiesThrough }) => civilDutiesThrough >= day);
  if (agreement) return `${agreement.name} agreed to civilian duties through day ${agreement.civilDutiesThrough}. Choose safer work for this ship.`;
  const person = crew.find((member) => crewStrain(member, day) >= refusalAt(member));
  if (!person) return null;
  const last = latestHardJob(person, day);
  const reason = last ? ` after the ${last.type.toLowerCase()} job to ${port(last.to)}` : '';
  return `${person.name} refuses risky work${reason}. Talk to them or choose safer work.`;
}

export function safetyUpdate(person, day) {
  const expired = [];
  if (!canReview(person)) return { expired, notice: false, leaves: false };
  for (const job of person.crewJobs ?? []) {
    if (job.pressure > 0 && !job.response && day > job.day + REVIEW_DAYS) {
      addressJob(person, job, 'ignored', day);
      expired.push(job);
    }
  }
  if (!shouldGiveNotice(person, day)) {
    delete person.safetyNoticeDay;
    return { expired, notice: false, leaves: false };
  }
  const notice = person.safetyNoticeDay == null;
  if (notice) person.safetyNoticeDay = day + NOTICE_DAYS;
  return { expired, notice, leaves: day >= person.safetyNoticeDay };
}

export function safetyUpdateLines(person, update, station, day) {
  const lines = update.expired.map((job) => `${person.name} stopped asking for a debrief about the ${job.type.toLowerCase()} job to ${port(job.to)}. Loyalty -3.`);
  if (update.notice) lines.push(`${person.name} gave notice after repeated rough jobs. They plan to leave at a port on or after day ${person.safetyNoticeDay}.`);
  if (update.leaves) {
    const last = latestHardJob(person, day);
    lines.push(`${person.name} resigned at ${port(station)}${last ? ` after the ${last.type.toLowerCase()} job to ${port(last.to)} and earlier rough runs` : ''}.`);
  }
  return lines;
}

function addressJob(person, job, response, day) {
  job.response = response;
  job.responseDay = day;
  // Routine debriefs relieve strain, but repeating a dangerous assignment
  // and paying for cover cannot manufacture perfect loyalty. Preserve
  // higher trust already earned through personal actions and rescues.
  const ceiling = Math.max(95, person.loyalty);
  person.loyalty = Math.min(ceiling, clamp(person.loyalty + CHANGE[response]));
  if (response === 'backed') person.morale = clamp(person.morale + 4);
  if (response === 'dismissed') person.morale = clamp(person.morale - 3);
}

export function reviewStatement(job) {
  return job.response ? `Day ${job.responseDay} · ${RESULT[job.response]}` : '';
}

// The officer hears the watch in person. The owner's delayed reply remains
// necessary for the captain's own grievance and any request left to HQ.
export function localReview(s, entry, available, charge) {
  const policy=entry.orders.debrief;
  const captain=entry.ship.captain;
  if (!captain?.isFit || !['listen','relief'].includes(policy)) return [];
  const lines=[];
  for(const person of entry.crew){
    const job=person.crewJobs?.[0];
    if(person===captain || !canReview(person) || job?.day!==s.day || !reviewOpen(job,s.day))continue;
    const cost=Math.max(60,s.crewDailyPay(person,entry));
    const cover=policy==='relief' && cost<=available;
    if(cover){ charge(cost); available-=cost; }
    const response=cover?'backed':'heard';
    addressJob(person,job,response,s.day);
    rememberCrewDebrief(s,person,response,port(job.to));
    if(!shouldGiveNotice(person,s.day))delete person.safetyNoticeDay;
    lines.push(person.name+(cover?' · relief '+formatTallies(cost):policy==='relief'?' · heard, cover over limit':' · heard'));
  }
  return lines;
}

export function answerCrewReview(s, shipId, name, jobId, response) {
  const blocked = s.guard();
  if (blocked) return blocked;
  const entry = shipId === 'flagship' ? null : s.getFleetShip(shipId);
  if (shipId !== 'flagship' && !entry) return s.say('That ship is no longer in the fleet.', false);
  const crew = entry?.crew ?? s.company.crew;
  const person = crew.find((member) => member.name === name);
  if (!person || !canReview(person)) return s.say('That crew member is unavailable.', false);
  const job = person.crewJobs?.find((record) => record.id === jobId && reviewOpen(record, s.day));
  if (!job || !PLAYER_RESPONSES.includes(response)) return s.say('That debrief is no longer open.', false);
  if(entry&&!s.readingDispatch){
    if(!jobKnown(s,job,entry))return s.say('No debrief received yet.',false);
    const queued=transmit(s,'debrief',[shipId,name,jobId,response]);
    if(queued)return queued;
  }
  if (response === 'backed') {
    const cost = Math.max(60, s.crewDailyPay(person, entry));
    if (s.company.cash < cost) return s.say(`Relief cover costs ${formatTallies(cost)}.`, false);
    s.company.cash -= cost;
    s.trackFinance({ otherExpense: cost });
  }
  const before = person.loyalty;
  addressJob(person, job, response, s.day);
  rememberCrewDebrief(s, person, response, port(job.to));
  const notice = person.safetyNoticeDay != null;
  if (notice && !shouldGiveNotice(person, s.day)) delete person.safetyNoticeDay;
  const delta = person.loyalty - before;
  return s.say(`${person.name} · ${port(job.to)} debrief. ${RESULT[response]} Loyalty ${delta > 0 ? '+' : ''}${delta}.${notice && person.safetyNoticeDay == null ? ' They withdrew their notice.' : ''}`);
}
