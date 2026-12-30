// Officers and growth: posts on each ship, rank from time served, mentoring,
// revealed potential and service milestones. Works on the flagship and, via a
// fleet view, on fleet ships: anything that takes `crew` takes either.
import { POSTS, RANKS, OFFICER_RULES as O, potentialLabel } from '../data/officers.js';
import { practice, suitability, WATCH } from './Professions.js';
import { MAX_LEVEL } from './CrewMember.js';
import { CAREER_RULES } from '../data/crewCareer.js';
import { recordPosting } from './CrewCareer.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export const postOf = (c) => (c?.post && POSTS[c.post] ? POSTS[c.post] : null);
export const daysInPost = (c, post = c?.post) => (post ? c.postDays?.[post] ?? 0 : 0);

export function rankOf(c, post = c?.post) {
  const days = daysInPost(c, post);
  const duty = c?.dutyCredits?.[post] ?? 0;
  return [...RANKS].reverse().find((r) => days >= r.minDays && duty >= r.minDuty) ?? RANKS[0];
}

export function officerProgress(c) {
  if (!postOf(c)) return null;
  const rank = rankOf(c);
  const next = RANKS[RANKS.indexOf(rank) + 1] ?? null;
  const days = daysInPost(c);
  const duty = c.dutyCredits?.[c.post] ?? 0;
  return { rank, next, days, duty, daysNeeded: next ? Math.max(0, next.minDays - days) : 0,
    dutyNeeded: next ? Math.max(0, next.minDuty - duty) : 0 };
}

export function earnDuty(s, c, credits, { toLog = true, serviceDay = false, ship = null } = {}) {
  const post = postOf(c);
  if (!post || !c.isFit) return;
  if(credits>0)for(const key of WATCH[c.post])practice(c,key,credits);
  const before = rankOf(c);
  if (serviceDay) {
    c.postDays ??= {};
    c.postDays[c.post] = daysInPost(c) + 1;
  }
  if (credits > 0) {
    c.dutyCredits ??= {};
    c.dutyCredits[c.post] = Math.min(300, (c.dutyCredits[c.post] ?? 0) + credits);
  }
  const after = rankOf(c);
  if (after !== before) {
    if (ship) recordPosting(s, c, ship, 'Promoted to ' + after.name + ' ' + post.name);
    noteMilestone(s, c, `now a ${after.name} ${post.name}.`, toLog);
  }
}

// How much of a post's full effect this officer delivers, 0 to 1.4.
export function officerStrength(c) {
  const post = postOf(c);
  if (!post || !c.isFit) return 0;
  const skill = clamp01((suitability(c,c.post) - O.skillFloor) / O.skillSpan);
  return skill * rankOf(c).strength;
}

// The scaled effects one officer gives their ship.
export function officerEffects(c) {
  const post = postOf(c);
  const k = officerStrength(c);
  if (!post || k <= 0) return {};
  return Object.fromEntries(Object.entries(post.effects).map(([key, v]) => [key,
    key.endsWith('Mult') ? Math.round((1 + (v - 1) * k) * 1000) / 1000 : Math.round(v * k * 10) / 10]));
}

export const officersOf = (crew) => crew.filter((c) => postOf(c));
export const holderOf = (crew, postId) => crew.find((c) => c.post === postId) ?? null;

// Appoint someone to a post on their ship (or clear it with postId = null).
// One officer per post, one post per person; the captain holds none.
export function assignPost(s, crew, c, postId, ship) {
  if (!c) return { ok: false, message: 'Crew member not found.' };
  if (postId && !Object.hasOwn(POSTS, postId)) return { ok: false, message: 'Unknown post.' };
  if (postId && !c.isFit) return { ok: false, message: c.name + ' is off duty until they recover.' };
  if (postId && ship.captain === c) return { ok: false, message: `${c.name} is the captain: the captain holds no other post.` };
  if (!postId) {
    if (!c.post) return { ok: true, message: `${c.name} holds no post.` };
    const was = POSTS[c.post].name;
    recordPosting(s, c, ship, 'Stood down as ' + was);
    c.post = null;
    return { ok: true, message: `${c.name} stands down as ${was}.` };
  }
  const current = holderOf(crew, postId);
  if (current === c) return { ok: true, message: `${c.name} is already ${POSTS[postId].name}.` };
  if (current) {
    current.post = null;
    recordPosting(s, current, ship, 'Relieved as ' + POSTS[postId].name + ' by ' + c.name);
  }
  c.post = postId;
  c.postDays = c.postDays ?? {};
  const rank = rankOf(c);
  recordPosting(s, c, ship, 'Appointed ' + (rank.id === 'acting' ? 'acting ' : '') + POSTS[postId].name);
  return { ok: true, message: `${c.name} is now ${rank.id === 'acting' ? 'acting ' : ''}${POSTS[postId].name}${current ? `, replacing ${current.name}` : ''}.` };
}

// A mentor can train a fitter person of the same level if they know that
// specialty better. Senior trainees can still gain practice beyond max XP.
export function mentorshipOptions(crew, officer, ship) {
  const post = postOf(officer);
  if (!post || !officer.isFit || rankOf(officer).id === 'acting') return [];
  const skill = post.skill;
  return crew.filter((c) => c !== officer && c.isFit && !c.post && c !== ship.captain && !c.isFounder
    && (c.level < Math.min(officer.level + 1, MAX_LEVEL) || c.attributes[skill] < officer.attributes[skill] - 4))
    .sort((a, b) => a.attributes[skill] - b.attributes[skill] || a.name.localeCompare(b.name));
}

export function apprenticeOf(crew, officer, ship) {
  const taken = new Set(officersOf(crew).map((person) => person.apprentice).filter(Boolean));
  const options = mentorshipOptions(crew, officer, ship).filter((person) => !taken.has(person.name));
  return officer.mentorStudent ? options.find(({ name }) => name === officer.mentorStudent) ?? null : options[0] ?? null;
}

export function setMentorStudent(crew, officer, ship, name) {
  if (!postOf(officer)) return { ok: false, message: 'Choose an officer with a post.' };
  if (!name) {
    delete officer.mentorStudent;
    return { ok: true, message: officer.name + ' will choose a trainee as needed.' };
  }
  if (!mentorshipOptions(crew, officer, ship).some((person) => person.name === name)) {
    return { ok: false, message: 'Choose a fit trainee aboard who can benefit from this officer’s instruction.' };
  }
  if (crew.some((person) => person !== officer && postOf(person) && person.mentorStudent === name)) {
    return { ok: false, message: name + ' already has an assigned mentor.' };
  }
  officer.mentorStudent = name;
  return { ok: true, message: officer.name + ' will mentor ' + name + '.' };
}

export function noteMilestone(s, c, text, toLog = true) {
  c.milestones = c.milestones ?? [];
  c.milestones.unshift(`Day ${s.day}: ${text}`);
  if (c.milestones.length > 8) c.milestones.length = 8;
  if (toLog) s.log(`${c.name}: ${text}`);
}

// The daily tick for one ship's crew: time in post, rank-ups, mentoring,
// potential and long-service milestones. `grant(c, xp, focus)` adds XP.
export function officerDay(s, crew, ship, grant, { toLog = true, mentoring = true } = {}) {
  const officers = officersOf(crew);
  for (const c of officers) {
    c.apprentice = null;
    earnDuty(s, c, ship.travelPlan ? CAREER_RULES.dutyPerFlightDay : 0, { toLog, serviceDay: true, ship });
  }
  const mentors = [...officers].sort((a, b) => Number(Boolean(b.mentorStudent)) - Number(Boolean(a.mentorStudent)));
  for (const c of mentors) {
    if (!mentoring) break;
    const apprentice = apprenticeOf(crew, c, ship);
    if (!apprentice || (ship.travelPlan && apprentice.fatigue > 85)) continue;
    c.apprentice = apprentice.name;
    for(const key of WATCH[c.post])if(suitability(c,c.post)>suitability(apprentice,c.post))practice(apprentice,key,1);
    grant(apprentice, O.mentorXpPerDay * (0.6 + (apprentice.hiddenPotential ?? 50) / 100), POSTS[c.post].skill, c);
  }
  crew.forEach((c) => {
    const aboard = s.day - (c.joinedDay ?? 1);
    if (aboard === O.potentialRevealDays && !c.isFounder) noteMilestone(s, c, `after a month aboard, you can see what they could become: ${potentialLabel(c.hiddenPotential ?? 50).toLowerCase()}.`, false);
    if (O.milestoneDays.includes(aboard)) noteMilestone(s, c, `${aboard} days with the company.`, toLog && aboard >= 365);
  });
}

// Only vacancies are candidates. A captain cannot overrule a manual
// appointment or remove an existing officer in order to cover another post.
export function recommendations(crew,ship){
  if(!ship.captain?.isFit)return [];
  const free=crew.filter(c=>c!==ship.captain && !c.post && c.isFit && !c.leavingAtPort);
  const jobs=Object.keys(POSTS).filter(k=>!holderOf(crew,k));
  const pairs=free.flatMap(person=>jobs.map(post=>({person,post,rating:suitability(person,post)})));
  const result=[];
  for(const pair of pairs.sort((a,b)=>b.rating-a.rating)){
    if(pair.rating<=O.skillFloor)break;
    if(!result.some(x=>x.person===pair.person||x.post===pair.post))result.push(pair);
  }
  return result;
}

export function fillWatch(s,roster){
  const entry=roster==='flagship'?null:s.getFleetShip(roster);
  if(!entry && roster!=='flagship')return s.say('Choose an active ship.',false);
  const crew=entry?.crew??s.company.crew, ship=entry?.ship??s.ship;
  const picks=recommendations(crew,ship);
  if(!picks.length)return s.say('No suitable candidates for open posts.',false);
  for(const {person,post} of picks)assignPost(s,crew,person,post,ship);
  return s.say(ship.name+' · '+picks.map(x=>x.person.name+' as '+POSTS[x.post].name).join(', ')+'.');
}

export function potentialKnown(s, c) {
  return c.isFounder || s.day - (c.joinedDay ?? 1) >= O.potentialRevealDays;
}

export { POSTS, RANKS };
