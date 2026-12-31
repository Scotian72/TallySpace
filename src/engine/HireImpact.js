// Quote a hire on a shadow roster. Do not move a recruit, spend cash or roll
// the next job board just because a player opened the crew panel.
import { offerKnown } from './Fleet.js';
import { dailyPay } from './Payroll.js';
import { fleetBerth } from './HullLifecycle.js';
import { shortCrewEffects } from './Modifiers.js';

export function hireImpact(s, person, entry = null, terms = {}) {
  const before = entry ? s.fleetView(entry) : s;
  const view = Object.create(before);
  const captain = Boolean(entry && !before.ship.captain && person.isFit);
  const recruit = Object.assign(Object.create(person), { wage: terms.wage ?? person.wage });
  if (captain) Object.assign(recruit, { isCaptain: true, post: null });
  view.company = Object.assign(Object.create(before.company), { crew: [...before.company.crew, recruit] });
  view.ship = Object.assign(Object.create(before.ship), {
    captain: captain ? recruit : before.ship.captain, crewCount: view.company.crew.length
  });
  const free = view.ship.maxCrew - view.company.crew.length;
  const signing = terms.signing ?? s.crewDailyPay(person, entry);
  const pay = dailyPay(s, recruit, view.ship, entry?.id);
  const dock = entry ? fleetBerth(s, view.ship) : s.getDockFee();
  const fit = view.activeCrew().length;
  const staffing = v => shortCrewEffects(v.ship, v.activeCrew().length).success ?? 0;
  const skills = ['navigation', 'engineering', 'tactical', 'command'].map(skill=>{
    const best = v => v.getBestCrew(skill)?.effectiveSkill(skill) ?? 0;
    return {skill, gain: best(view) - best(before)};
  }).filter(row => row.gain > 0).sort((a,b)=>b.gain-a.gain);
  const board = entry && entry.ship.location !== s.ship.location ? entry.jobOffers : s.contractBoard.contracts;
  const jobs = [];
  if (free >= 0) for (const job of board ?? []) {
    if (job.origin !== view.ship.location || !Number.isFinite(job.risk) || job.expiryDay < s.day) continue;
    if (entry && !offerKnown(s, entry, job)) continue;
    const previous = before.getContractFitBlocker(job);
    const next = view.getContractFitBlocker(job);
    if (previous && next) continue;
    const start = previous ? null : before.getSuccessChance(job);
    const end = next ? null : view.getSuccessChance(job);
    if (start !== end) jobs.push({ type: job.type, destination: job.destination, start, end, reason: next });
  }
  return { free, captain, pay, signing, month: signing + 30 * pay, dock, skills, jobs, fit,
    needed: Math.max(0, view.ship.minCrew - fit), staffing: staffing(view) - staffing(before) };
}
