import { CREDENTIALS, FIELD_ASSESSMENT } from '../data/crewCredentials.js';
import { TRAINING_PORTS } from '../data/crewCareer.js';
import { POST_JOBS } from '../data/growth.js';
import { CONTRACT_TYPES } from '../data/rules.js';

const validDay = (value, max) => Number.isSafeInteger(value) && value > 0 && value <= max;
const entries = Object.entries(CREDENTIALS);

export function loadCredentials(raw, service, day) {
  const records = {};
  for (const [school] of entries) {
    const saved = raw?.[school];
    const graduated = validDay(saved?.graduated, day) ? saved.graduated
      : service.find(({ detail }) => detail === 'Completed ' + TRAINING_PORTS[school].name)?.day;
    if (!graduated) continue;
    const fieldwork = [];
    for (const proof of (Array.isArray(saved?.fieldwork) ? saved.fieldwork : []).slice(0, FIELD_ASSESSMENT.required)) {
      if (!proof || !validDay(proof.day, day) || proof.day < graduated || typeof proof.action !== 'string'
        || typeof proof.key !== 'string' || !proof.key || fieldwork.some((item) => item.key === proof.key)) continue;
      fieldwork.push({ day: proof.day, action: proof.action.slice(0, 96), key: proof.key.slice(0, 128) });
    }
    const awarded = fieldwork.length === FIELD_ASSESSMENT.required && validDay(saved?.awarded, day)
      && saved.awarded >= Math.max(...fieldwork.map(({ day }) => day)) ? saved.awarded : null;
    if (!awarded && fieldwork.length === FIELD_ASSESSMENT.required) fieldwork.pop();
    records[school] = { graduated, fieldwork, awarded };
  }
  return records;
}

export function startFieldAssessment(person, school, day) {
  if (!Object.hasOwn(CREDENTIALS, school)) return;
  const records = person.career.credentials ??= {};
  records[school] ??= { graduated: day, fieldwork: [], awarded: null };
}

function fits(credential, kind, detail) {
  if (kind === 'sweep') return Boolean(credential.sweep);
  if (kind === 'rescue') return credential.rescue === detail;
  return kind === 'job' && credential.jobs.includes(detail);
}

// Each piece of fieldwork has a physical result and counts once per endorsement.
export function noteFieldwork(s, person, { kind, detail, key, action }) {
  const awarded = [];
  for (const [school, record] of Object.entries(person.career?.credentials ?? {})) {
    const credential = CREDENTIALS[school];
    if (!credential || record.awarded || !fits(credential, kind, detail) || record.fieldwork.some((proof) => proof.key === key)) continue;
    record.fieldwork.push({ day: s.day, key, action });
    if (record.fieldwork.length < FIELD_ASSESSMENT.required) continue;
    record.awarded = s.day;
    awarded.push({ school, ...credential });
  }
  return awarded;
}

export function credentialOdds(crew, contract, actor) {
  if (CONTRACT_TYPES[contract.type]?.illegal) return 0;
  return crew.some((person) => person.isFit && (person === actor || POST_JOBS[person.post]?.includes(contract.type))
    && Object.entries(person.career?.credentials ?? {}).some(([school, record]) => record.awarded
      && CREDENTIALS[school]?.jobs.includes(contract.type)))
    ? FIELD_ASSESSMENT.odds : 0;
}

export function credentialView(person) {
  return Object.entries(person.career?.credentials ?? {}).flatMap(([school, record]) => CREDENTIALS[school]
    ? [{ school, ...CREDENTIALS[school], ...record }] : []);
}
