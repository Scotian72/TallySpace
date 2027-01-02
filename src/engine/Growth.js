// Growth by doing: practice, skill ceilings, specialties, earned traits,
// role ratings, market value and raise requests. Works for the flagship and
// for fleet ships (pass the ship's crew and ship).
import {practice as practiceProfession} from './Professions.js';
import { formatTallies } from '../currency.js';
import { SKILLS, ROLES, GROWTH_RULES as G, POST_JOBS, SPECIALTIES, EARNED_TRAITS, SKILL_LABELS } from '../data/growth.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { postOf, noteMilestone } from './Officers.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

export function recordOf(c) {
  const r = c.record ?? (c.record = {});
  r.wins = r.wins ?? 0;
  r.rough = r.rough ?? 0;
  r.flightDays = r.flightDays ?? 0;
  r.injuries = r.injuries ?? 0;
  r.mentorDays = r.mentorDays ?? 0;
  r.captainWins = r.captainWins ?? 0;
  r.decidedWins = r.decidedWins ?? {};
  r.jobs = r.jobs ?? {};
  r.earned = r.earned ?? [];
  return r;
}

export const skillCeiling = (c) => Math.round(G.ceilingBase + G.ceilingPerPotential * (c.hiddenPotential ?? 50));
export const practiceCost = (skill) => G.costBase + Math.max(0, skill - 40) * G.costPerPointAbove40;

// Adds practice to one skill and turns it into skill points. Returns the
// points gained (0 if they've reached what they can be).
export function practise(s, c, skill, points, { toLog = true } = {}) {
  if (!c || !SKILLS.includes(skill) || !(points > 0)) return 0;
  c.practice = c.practice ?? {};
  const cap = skillCeiling(c);
  let current = c.attributes[skill] ?? 40;
  if (current >= cap) { c.practice[skill] = 0; return 0; }
  let bank = (c.practice[skill] ?? 0) + points;
  let gained = 0;
  while (current < cap && bank >= practiceCost(current)) {
    bank -= practiceCost(current);
    current += 1;
    gained += 1;
  }
  c.attributes[skill] = current;
  c.practice[skill] = Math.round(bank * 100) / 100;
  if (gained && toLog) s.log(`${c.name}'s ${SKILL_LABELS[skill].toLowerCase()} improved with practice: ${current}.`);
  if (current >= cap && gained) noteMilestone(s, c, `${SKILL_LABELS[skill]} ${current}: as good as they're likely to get.`, false);
  return gained;
}

// Progress towards the next point, 0..1.
export function practiceProgress(c, skill) {
  return Math.min(1, (c.practice?.[skill] ?? 0) / practiceCost(c.attributes[skill] ?? 40));
}

// After a contract: who decided it, the officer who worked it and the captain
// learn from it; successes build each person's job record and specialties.
export function contractGrowth(s, crew, ship, contract, result, actor, { toLog = true, skill } = {}) {
  const rules = CONTRACT_TYPES[contract.type] ?? CONTRACT_TYPES.Freight;
  const leadSkill = skill ?? rules.skill;
  const won = result === 'SUCCESS';
  const fit = crew.filter((c) => c.isFit);
  const contributors = new Set();
  if (actor && crew.includes(actor)) {
    if(leadSkill==='geology')practiceProfession(actor,leadSkill,G.decided[result]??3);
    else practise(s, actor, leadSkill, G.decided[result] ?? 3, { toLog });
    contributors.add(actor);
    if (won) { const r = recordOf(actor); r.decidedWins[leadSkill] = (r.decidedWins[leadSkill] ?? 0) + 1; }
  }
  fit.forEach((c) => {
    const post = postOf(c);
    if (post && (POST_JOBS[c.post] ?? []).includes(contract.type)) {
      practise(s, c, post.skill, G.officerOnTheJob, { toLog });
      contributors.add(c);
    }
  });
  const captain = ship.captain;
  if (captain && crew.includes(captain) && captain.isFit) {
    practise(s, captain, 'command', G.captainPerJob, { toLog });
    if (won) recordOf(captain).captainWins += 1;
    if (leadSkill === 'command') contributors.add(captain);
  }
  fit.forEach((c) => {
    const r = recordOf(c);
    if (won) r.wins += 1; else r.rough += 1;
  });
  if (!won) return;
  contributors.forEach((c) => {
    const r = recordOf(c);
    r.jobs[contract.type] = (r.jobs[contract.type] ?? 0) + 1;
    const tier = G.specialtyTiers.filter((n) => r.jobs[contract.type] >= n).length;
    c.specialties = c.specialties ?? {};
    if (tier > (c.specialties[contract.type] ?? 0) && SPECIALTIES[contract.type]) {
      c.specialties[contract.type] = tier;
      const name = SPECIALTIES[contract.type][tier - 1];
      noteMilestone(s, c, `earned a specialty: ${name} (+${G.specialtyBonus[tier - 1]}% on ${contract.type} jobs).`, toLog);
    }
  });
}

// The daily part: officers and captains practise, records grow, traits are
// earned. `flying` is true on a travel day.
export function dailyGrowth(s, crew, ship, flying, { toLog = true, portPractice = true } = {}) {
  crew.forEach((c) => {
    if (!c.isFit) return;
    const r = recordOf(c);
    if (flying) r.flightDays += 1;
    const post = postOf(c);
    if (post && (flying || portPractice)) practise(s, c, post.skill, flying ? G.officerPerFlightDay : G.officerPerPortDay, { toLog });
    if (c.apprentice) r.mentorDays += 1;
    if (ship.captain === c && flying) practise(s, c, 'command', G.captainPerFlightDay, { toLog });
    earnTraits(s, c, toLog);
  });
}

export function earnTraits(s, c, toLog = true) {
  const r = recordOf(c);
  EARNED_TRAITS.forEach((rule) => {
    if (r.earned.includes(rule.id) || !rule.test(c, r)) return;
    if (rule.add && (c.traits.includes(rule.add) || (rule.unless && c.traits.includes(rule.unless)))) return;
    if (rule.remove && !c.traits.includes(rule.remove)) return;
    r.earned.push(rule.id);
    if (rule.add) c.traits = [...c.traits, rule.add];
    if (rule.remove) c.traits = c.traits.filter((t) => t !== rule.remove);
    noteMilestone(s, c, `${rule.add ? `now ${rule.add}` : `no longer ${rule.remove}`}. ${rule.why}`, toLog);
  });
}

export function noteInjury(c) { recordOf(c).injuries += 1; }

// Success bonuses from specialties, for the ship this person serves on.
export function specialtyEffects(c) {
  if (!c.isFit || !c.specialties) return {};
  return Object.fromEntries(Object.entries(c.specialties)
    .filter(([type, tier]) => CONTRACT_TYPES[type] && tier > 0)
    .map(([type, tier]) => [`success_${type}`, G.specialtyBonus[Math.min(tier, G.specialtyBonus.length) - 1]]));
}

export function specialtyNames(c) {
  return Object.entries(c.specialties ?? {}).filter(([type, t]) => SPECIALTIES[type] && t > 0).map(([type, t]) => ({ type, tier: t, name: SPECIALTIES[type][t - 1] }));
}

// Role ratings, 1-99: the role's skill, seasoned by level and specialties.
export function roleRatings(c) {
  const seasoning = 1 + ((c.level ?? 1) - 1) * 0.02;
  return ROLES.map((role) => ({ ...role, rating: Math.max(1, Math.min(99, Math.round((c.attributes[role.skill] ?? 0) * seasoning))) }));
}

export function bestRole(c) {
  return roleRatings(c).reduce((a, b) => (b.rating > a.rating ? b : a));
}

// What this person could earn elsewhere, per day: their best role, a little
// for a strong second skill, and their specialties.
export function marketWage(c) {
  const ratings = roleRatings(c).map((r) => r.rating).sort((a, b) => b - a);
  const tiers = Object.values(c.specialties ?? {}).reduce((a, t) => a + t, 0);
  const v = 110 + 4.3 * (ratings[0] - 50) + 1.2 * Math.max(0, ratings[1] - 50) + 8 * tiers;
  return Math.max(80, Math.round(v));
}

export function valueLabel(c, rate = c.wage) {
  const ratio = marketWage(c) / Math.max(1, rate);
  return ratio >= 1.2 ? 'A bargain' : ratio >= 0.9 ? 'Fair pay' : 'Paid well';
}

// One open request per person. Fleet captains negotiate through the radio.
export function checkRaises(s, entry = null) {
  const crew = entry?.crew ?? s.company.crew;
  crew.forEach((c) => {
    if (c.isFounder || c.isPartner || c.raiseAsk || !c.isFit) return;
    if (entry && (c === entry.ship.captain || c.leavingForPay)) return;
    if (s.day - (c.joinedDay ?? 1) < G.raiseFirstAfterDays) return;
    if (c.lastRaiseDay != null && s.day - c.lastRaiseDay < G.raiseEveryDays) return;
    const worth = marketWage(c);
    const current = s.crewDailyPay(c, entry);
    // Long-serving hands can recover trust after a difficult stretch.
    // Review once a quarter, and only with a paid and safe watch.
    if(s.day%91===0 && s.day-(c.joinedDay??s.day)>=365 && c.morale>=55 &&
       !c.wageArrears && !c.safetyNoticeDay && current>=worth*.9 && c.loyalty<80)
      c.loyalty+=1;
    const settled=c.loyalty>=65&&c.morale>=55&&!c.wageArrears&&s.day-(c.joinedDay??s.day)>=365;
    const threshold = 1.25 + (settled ? .08 : 0) - ((c.greed ?? 50) - 50) / 250;
    if (worth < current * threshold || worth <= current) return;
    const amount = Math.round(current + (worth - current) * G.raiseShare);
    c.raiseAsk = { day: s.day, amount };
    s.log(`${c.name} asks for a raise${entry ? ` aboard ${entry.ship.name}` : ''}: ${formatTallies(amount)}/day (now ${formatTallies(current)}). They know what they're worth: about ${formatTallies(worth)}.`);
  });
  crew.forEach((c) => {
    if (c.raiseAsk && s.day - c.raiseAsk.day >= G.raiseAnswerDays) answerRaise(s, c, false, { ignored: true, entry });
  });
}

export function answerRaise(s, c, agree, { ignored = false, entry = null, counter = null } = {}) {
  const ask = c.raiseAsk;
  if (!ask) return { ok: false, message: `${c?.name ?? 'They'} haven't asked for a raise.` };
  const current = s.crewDailyPay(c, entry);
  if (counter !== null) {
    if (!Number.isSafeInteger(counter) || counter <= current || counter > ask.amount) {
      return { ok: false, message: `Offer a whole daily rate above ${formatTallies(current)} and up to ${formatTallies(ask.amount)}.` };
    }
    const share = Math.max(0.3, Math.min(0.85, 0.68 - (c.loyalty - 50) / 250 + ((c.greed ?? 50) - 50) / 300));
    const minimum = current + Math.ceil((ask.amount - current) * share);
    if (counter < minimum) return { ok: false, message: `${c.name} is holding out for ${formatTallies(minimum)}/day. The request stays open.` };
  }
  c.raiseAsk = null;
  c.lastRaiseDay = s.day;
  if (agree) {
    // Later level-up raises build on the new pay.
    const rate = Math.max(c.wage, counter ?? ask.amount);
    c.baseWage = Math.round(rate / (1 + 0.04 * ((c.level ?? 1) - 1)));
    c.wage = rate;
    c.raiseRefusals = 0;
    c.morale = clamp(c.morale + 8);
    c.loyalty = Math.max(c.loyalty, Math.min(90, c.loyalty + 5));
    return { ok: true, message: `${c.name} accepts and now earns ${formatTallies(s.crewDailyPay(c, entry))}/day.` };
  }
  c.morale = clamp(c.morale - (ignored ? 12 : 10));
  c.loyalty = clamp(c.loyalty - (ignored ? 10 : 8));
  c.raiseRefusals = (c.raiseRefusals ?? 0) + 1;
  const worth = marketWage(c);
  if (c.raiseRefusals >= G.leaveAfterRefusals && worth >= current * G.leaveIfWorthRatio && !c.isFounder) {
    if (entry || s.ship.travelPlan) {
      const ship = entry?.ship ?? s.ship;
      c.leavingForPay = true;
      return { ok: true, message: s.log(`${c.name} plans to leave ${ship.name} at the next port to look for ${formatTallies(worth)}/day.`) };
    }
    s.recordCrewDeparture(c, s.ship, 'pay');
    s.removeCrewMember(c);
    s.stats.crewQuit += 1;
    const gone = `${c.name} left to look for a berth paying ${formatTallies(worth)}/day after three unsuccessful pay talks.`;
    s.log(gone);
    return { ok: true, message: gone, left: true };
  }
  const message = ignored ? `${c.name} gave up waiting for an answer about a raise. They took it as a no.` : `You turned down ${c.name}'s raise. They aren't happy.`;
  s.log(message);
  return { ok: true, message };
}
