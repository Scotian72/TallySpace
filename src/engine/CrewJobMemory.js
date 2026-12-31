import { systemById } from '../data/systems.js';

const MAX_JOBS = 8;
const MAX_MOMENTS = 4;
const RESULTS = { SUCCESS: 'completed', PARTIAL: 'partly completed', FAILURE: 'failed', abandoned: 'abandoned' };
const RESPONSES = ['backed', 'heard', 'dismissed', 'ignored'];
const RESPONSIBILITY = { captain: 'In command at the close of the job.', lead: 'Handled the job’s skill check.' };
const short = (id) => systemById[id]?.short ?? id;
const trim = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const dayValid = (day, through) => Number.isSafeInteger(day) && day > 0 && day <= through;

export function noteJobMoment(contract, day, text, crew, danger = false) {
  if (!contract || !text || !crew.length) return;
  const history = Array.isArray(contract.crewMoments) ? contract.crewMoments : [];
  const moment = { day, text: trim(text, 240), witnesses: [...new Set(crew.map(({ name }) => name))], danger };
  const recent = [...history.slice(-(MAX_MOMENTS - 1)), moment];
  if (danger) contract.crewAtRisk = [...new Set([...(Array.isArray(contract.crewAtRisk) ? contract.crewAtRisk : []), ...moment.witnesses])];
  contract.crewMoments = recent;
}

function momentText(raw, day) {
  return dayValid(raw?.day, day) ? trim(raw.text, 240) : '';
}

export function loadCrewJobs(raw, day) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_JOBS).flatMap((record) => {
    if (!dayValid(record?.day, day) || !Object.hasOwn(RESULTS, record.result)
      || !Object.hasOwn(systemById, record.from) || !Object.hasOwn(systemById, record.to)) return [];
    const ship = trim(record.ship, 90);
    const type = trim(record.type, 55);
    if (!ship || !type) return [];
    const pressure = Number.isInteger(record.pressure) && record.pressure >= 0 && record.pressure <= 3 && trim(record.id, 96)
      ? { id: trim(record.id, 96), pressure: record.pressure } : {};
    const response = pressure.pressure > 0 && RESPONSES.includes(record.response) && dayValid(record.responseDay, day) && record.responseDay >= record.day
      ? { response: record.response, responseDay: record.responseDay } : {};
    return [{
      ...pressure, ...response,
      ...(/^review-FS-\d+-\d+$/.test(record.signal)?{signal:record.signal}:{}),day: record.day, from: record.from, to: record.to, ship, type, result: record.result,
      responsibility: Object.hasOwn(RESPONSIBILITY, record.responsibility) ? record.responsibility : null,
      moments: Array.isArray(record.moments) ? record.moments.slice(0, MAX_MOMENTS).flatMap((moment) => {
        const text = momentText(moment, record.day);
        return text ? [{ day: moment.day, text }] : [];
      }) : []
    }];
  });
}

export function rememberJob(day, crew, ship, contract, result, { abandoned = false, actor = null } = {}) {
  const { origin, destination, type } = contract;
  const moments = Array.isArray(contract.crewMoments) ? contract.crewMoments.slice(-MAX_MOMENTS) : [];
  for (const person of crew) {
    const memory = {
      id: trim(contract.id, 96) || `${day}:${origin}:${destination}:${type}`,
      pressure: (abandoned ? 0 : result === 'FAILURE' ? 2 : result === 'PARTIAL' ? 1 : 0)
        + Number(Array.isArray(contract.crewAtRisk) && contract.crewAtRisk.includes(person.name)),
      day, from: origin, to: destination, type, ship: ship.name, result: abandoned ? 'abandoned' : result,
      responsibility: ship.captain === person ? 'captain' : actor === person ? 'lead' : null,
      moments: moments.flatMap((moment) => {
        const text = momentText(moment, day);
        return text && Array.isArray(moment.witnesses) && moment.witnesses.includes(person.name) ? [{ day: moment.day, text }] : [];
      })
    };
    person.crewJobs = [memory, ...(person.crewJobs ?? [])].slice(0, MAX_JOBS);
  }
}

export function describeCrewJob(memory) {
  return `Day ${memory.day} aboard ${memory.ship} · ${memory.type}, ${short(memory.from)} → ${short(memory.to)} · ${RESULTS[memory.result]}`;
}

export function jobResponsibility(memory) {
  return RESPONSIBILITY[memory.responsibility] ?? '';
}

export function recallLastJob(person) {
  const job = person?.crewJobs?.[0];
  if (!job) return '';
  if (job.response === 'backed') return `“I remember you stood behind my report after the job to ${short(job.to)}. It made taking the next watch easier.”`;
  if (job.response === 'dismissed') return `“I tried to tell you what happened on the run to ${short(job.to)}. I’m still thinking about how that went.”`;
  if (job.result === 'abandoned') return `“I was aboard ${job.ship} when we called off the run to ${short(job.to)}. I'd like to know what you expect from me on the next one.”`;
  if (job.result === 'FAILURE' || job.result === 'PARTIAL') return `“That job aboard ${job.ship} to ${short(job.to)} was rough. Can I talk through the next watch before we cast off?”`;
  return `“We got the ${short(job.to)} job done aboard ${job.ship}. I’d like to know which part I can take on next time.”`;
}
