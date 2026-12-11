// Officers and growth: posts on each ship, rank from time served, mentoring,
// revealed potential and service milestones. Works on the flagship and, via a
// fleet view, on fleet ships: anything that takes `crew` takes either.
import { POSTS, RANKS, OFFICER_RULES as O, potentialLabel } from '../data/officers.js';
import { MAX_LEVEL } from './CrewMember.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export const postOf = (c) => (c?.post && POSTS[c.post] ? POSTS[c.post] : null);
export const daysInPost = (c, post = c?.post) => (post ? c.postDays?.[post] ?? 0 : 0);

export function rankOf(c, post = c?.post) {
  const days = daysInPost(c, post);
  return [...RANKS].reverse().find((r) => days >= r.minDays) ?? RANKS[0];
}

// How much of a post's full effect this officer delivers, 0 to 1.4.
export function officerStrength(c) {
  const post = postOf(c);
  if (!post || !c.isFit) return 0;
  const skill = clamp01((c.effectiveSkill(post.skill) - O.skillFloor) / O.skillSpan);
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
  if (postId && !POSTS[postId]) return { ok: false, message: 'Unknown post.' };
  if (postId && ship.captain === c) return { ok: false, message: `${c.name} is the captain: the captain holds no other post.` };
  if (!postId) {
    if (!c.post) return { ok: true, message: `${c.name} holds no post.` };
    const was = POSTS[c.post].name;
    c.post = null;
    return { ok: true, message: `${c.name} stands down as ${was}.` };
  }
  const current = holderOf(crew, postId);
  if (current === c) return { ok: true, message: `${c.name} is already ${POSTS[postId].name}.` };
  if (current) current.post = null;
  c.post = postId;
  c.postDays = c.postDays ?? {};
  const rank = rankOf(c);
  return { ok: true, message: `${c.name} is now ${rank.id === 'acting' ? 'acting ' : ''}${POSTS[postId].name}${current ? `, replacing ${current.name}` : ''}.` };
}

// Who a Seasoned or Veteran officer teaches: the fit crew member without a
// post who is weakest in the officer's skill and below the officer's level.
export function apprenticeOf(crew, officer, ship) {
  const post = postOf(officer);
  if (!post || !officer.isFit || rankOf(officer).id === 'acting') return null;
  const taken = new Set(officersOf(crew).map((o) => o.apprentice).filter(Boolean));
  return crew
    .filter((c) => c !== officer && c.isFit && !c.post && c !== ship.captain && !c.isFounder && c.level < Math.min(officer.level + 1, MAX_LEVEL) && !taken.has(c.name))
    .sort((a, b) => (a.attributes[post.skill] ?? 0) - (b.attributes[post.skill] ?? 0) || a.name.localeCompare(b.name))[0] ?? null;
}

export function noteMilestone(s, c, text, toLog = true) {
  c.milestones = c.milestones ?? [];
  c.milestones.unshift(`Day ${s.day}: ${text}`);
  if (c.milestones.length > 8) c.milestones.length = 8;
  if (toLog) s.log(`${c.name}: ${text}`);
}

// The daily tick for one ship's crew: time in post, rank-ups, mentoring,
// potential and long-service milestones. `grant(c, xp, focus)` adds XP.
export function officerDay(s, crew, ship, grant, { toLog = true } = {}) {
  officersOf(crew).forEach((c) => { c.apprentice = null; });
  officersOf(crew).forEach((c) => {
    if (!c.isFit) return;
    const before = rankOf(c);
    c.postDays = c.postDays ?? {};
    c.postDays[c.post] = (c.postDays[c.post] ?? 0) + 1;
    const after = rankOf(c);
    if (after !== before) noteMilestone(s, c, `now a ${after.name} ${POSTS[c.post].name}.`, toLog);
    const apprentice = apprenticeOf(crew, c, ship);
    if (apprentice) {
      c.apprentice = apprentice.name;
      grant(apprentice, O.mentorXpPerDay * (0.6 + (apprentice.hiddenPotential ?? 50) / 100), POSTS[c.post].skill);
    }
  });
  crew.forEach((c) => {
    const aboard = s.day - (c.joinedDay ?? 1);
    if (aboard === O.potentialRevealDays && !c.isFounder) noteMilestone(s, c, `after a month aboard, you can see what they could become: ${potentialLabel(c.hiddenPotential ?? 50).toLowerCase()}.`, false);
    if (O.milestoneDays.includes(aboard)) noteMilestone(s, c, `${aboard} days with the company.`, toLog && aboard >= 365);
  });
}

export function potentialKnown(s, c) {
  return c.isFounder || s.day - (c.joinedDay ?? 1) >= O.potentialRevealDays;
}

export { POSTS, RANKS };
