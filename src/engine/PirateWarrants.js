import { formatTallies } from '../currency.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { laneDays, systemById } from '../data/systems.js';

const warrants = {
  'PW-COPPER': { target: 'Copper Jackals', sponsor: 'Arclight berth cooperatives', from: 'arclight-yard',
    to: 'hollow-drift', issued: 6, expires: 32, reward: 6400, risk: 48 },
  'PW-LONG': { target: 'Long Wake raiders', sponsor: 'Halvorsen convoy office', from: 'halvorsen-deep',
    to: 'pale-reef', issued: 25, expires: 86, reward: 9200, risk: 60 },
  'PW-CINDER': { target: 'Grindstone crew', sponsor: 'Cinder insurers’ pool', from: 'slag-hook',
    to: 'ember-wells', issued: 40, expires: 116, reward: 11400, risk: 68 },
};

const byId = (id) => Object.hasOwn(warrants, id) ? warrants[id] : null;
const short = (id) => systemById[id].short;
export const isWarrant = (contract) => Boolean(byId(contract?.id));
export const rewardFor = (contract) => byId(contract?.id)?.reward ?? 0;

export function loadWarrants(raw, day) {
  return Object.fromEntries(Object.entries(warrants).flatMap(([id, { issued }]) => {
    const result = raw?.[id];
    return result && ['SUCCESS', 'PARTIAL', 'FAILURE', 'abandoned'].includes(result.outcome)
      && Number.isSafeInteger(result.day) && result.day >= issued && result.day <= day ? [[id, { outcome: result.outcome, day: result.day }]] : [];
  }));
}

export function refreshWarrants(s) {
  const board = s.contractBoard.contracts;
  for (const [id, warrant] of Object.entries(warrants)) {
    const { target, sponsor, from, to, issued, expires, reward, risk } = warrant;
    if (s.ship.location !== from || s.ship.travelPlan || s.day < issued || s.day > expires
      || s.pirateWarrants[id] || s.ship.activeContract?.id === id || board.some((job) => job.id === id)) continue;
    board.unshift({
      id, type: 'Bounty Hunt', cargo: target, origin: from, destination: to, risk, payout: reward,
      durationDays: Math.max(2, laneDays(systemById[from], systemById[to])),
      requiredCrewMinimum: 2, requires: CONTRACT_TYPES['Bounty Hunt'].requires, expiryDay: expires,
      description: `Bring in the ${target}, last reported on approach to ${short(to)}.`,
      notes: [`Warrant posted by ${sponsor}`, 'Escrowed reward on confirmed capture'],
    });
  }
}

export function warrantBlocker(s, contract) {
  const warrant = byId(contract?.id);
  if (!warrant) return null;
  if (s.pirateWarrants[contract.id] || s.day < warrant.issued || s.day > warrant.expires) return 'This warrant is closed.';
  if (s.voyageDaysFor(warrant.to, contract.durationDays) + s.day > warrant.expires) return 'You cannot reach the last sighting before the warrant closes.';
  return null;
}

export function arrivalResult(s, contract, result) {
  const warrant = byId(contract.id);
  return warrant && s.day > warrant.expires && result === 'SUCCESS' ? 'PARTIAL' : result;
}

export function finishWarrant(s, contract, result, abandoned) {
  const warrant = byId(contract.id);
  if (!warrant || s.pirateWarrants[contract.id]) return;
  const outcome = abandoned ? 'abandoned' : result;
  s.pirateWarrants[contract.id] = { outcome, day: s.day };
  const { target, sponsor } = warrant;
  const message = result === 'SUCCESS' && !abandoned
    ? `${target} confirmed in custody. ${sponsor} released ${formatTallies(warrant.reward)} from escrow.`
    : `${target} remained at large. ${sponsor} reclaimed the escrowed reward.`;
  s.say(message);
}

export function warrantReport(s) {
  return Object.entries(warrants).map(([id, { target, sponsor, expires, reward }]) => {
    const outcome = s.pirateWarrants[id]?.outcome ?? (s.day > expires && s.ship.activeContract?.id !== id ? 'expired' : null);
    return { id, target, sponsor, outcome, expires, disbursed: outcome === 'SUCCESS' ? reward : 0 };
  });
}
