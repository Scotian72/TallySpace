import { COMMAND_AUTHORITY } from '../data/fleetCommand.js';
import { FLEET_RULES } from '../data/shipyard.js';
import { commandReadiness, recordPosting } from './CrewCareer.js';
import { captainRecord, temperamentOf } from './FleetCalls.js';

const windowDays = 6;
const reviewGap = 28;
const reportAge = 14;
const initiative = {
  bold: { trust: 58, local: 2, network: 6 },
  principled: { trust: 64, local: 3, network: 8 },
  careful: { trust: 70, local: 4, network: 10 }
};
const responses = { approved: 'agreed to the new authority', declined: 'kept the standing orders',
  expired: 'left the request unanswered', superseded: 'changed the standing orders separately' };
const trustChange = { approved: 4, declined: -1, expired: -2, superseded: 0 };
const dayIn = (day, max) => Number.isSafeInteger(day) && day > 0 && day <= max;
const authority = (value) => typeof value === 'string' && Object.hasOwn(COMMAND_AUTHORITY, value);

function close(s, entry, request, result) {
  request.closed = s.day;
  request.result = result;
  const captain = entry.ship.captain;
  const record = captainRecord(captain, s.day, entry.id);
  record.trust = Math.max(0, Math.min(100, record.trust + trustChange[result]));
  const change = trustChange[result];
  const detail = 'You ' + responses[result] + ' after the ' + request.work.toLowerCase() + ' operation.'
    + (change ? ` Trust ${change > 0 ? '+' : ''}${change}.` : '');
  record.memories.unshift('Day ' + s.day + ': ' + detail);
  record.memories.length = Math.min(record.memories.length, FLEET_RULES.memoriesKept);
  if (result === 'approved') recordPosting(s, captain, entry.ship, COMMAND_AUTHORITY[request.target].label + ' · captain’s request accepted');
  return detail;
}

function desiredOrders(s, entry, person, record, operation) {
  const current = entry.orders.authority;
  if (operation.result === 'FAILURE') {
    if (current === 'independent') return 'sector';
    if (current === 'sector' && (person.morale <= 53 || person.career.reliability < 58)) return 'approval';
    return null;
  }
  const preference = initiative[temperamentOf(person)];
  if (operation.result !== 'SUCCESS' || !commandReadiness(person).ready || record.trust < preference.trust) return null;
  if (current === 'approval' && record.jobs >= preference.local) return 'sector';
  if (current === 'sector' && record.jobs >= preference.network && record.trust >= preference.trust + 10 && s.gateLicence) return 'independent';
  return null;
}

export function advanceCaptainAuthority(s, entry) {
  const { ship } = entry;
  const person = ship.captain;
  const previous = entry.authorityReview;
  if (previous && (!person || previous.captain !== person.name)) entry.authorityReview = null;
  if (!person || person.resigning) return;
  const current = entry.authorityReview;
  if (current && !current.closed) {
    if (entry.orders.authority !== current.prior) {
      const result = entry.orders.authority === current.target ? 'approved' : 'superseded';
      s.log(person.name + ': ' + close(s, entry, current, result));
    } else if (s.day > current.expires) s.log(person.name + ': ' + close(s, entry, current, 'expired'));
    return;
  }
  const group = s.taskFleetFor(entry.id);
  if ((group && group.commander !== entry.id) || !person.isFit) return;
  const operation = person.career?.lastCommand;
  if (!operation || operation.shipId !== entry.id || s.day - operation.day > reportAge
    || (current && (s.day - current.closed < reviewGap || operation.day <= current.sourceDay))) return;
  const record = captainRecord(person, s.day, entry.id);
  const target = desiredOrders(s, entry, person, record, operation);
  if (!target) return;
  entry.authorityReview = {
    captain: person.name, prior: entry.orders.authority, target, work: operation.work, sourceDay: operation.day,
    widened: operation.result === 'SUCCESS', opened: s.day, expires: s.day + windowDays, closed: null, result: null
  };
  s.log(person.name + ' requested a change to their work authority aboard ' + ship.name + '.');
}

export function authorityRequest(s, entry) {
  const request = entry?.authorityReview;
  if (!request || request.closed || s.day > request.expires || entry.ship.captain?.resigning
    || entry.ship.captain?.name !== request.captain || entry.orders.authority !== request.prior) return null;
  return request;
}

export function answerAuthorityRequest(s, id, answer) {
  const entry = s.getFleetShip(id);
  const request = authorityRequest(s, entry);
  if (!request || !['approve', 'decline'].includes(answer)) return s.say('There is no current request from this captain.', false);
  if (answer === 'approve') {
    const order = s.setFleetOrder(id, 'authority', request.target);
    if (!order.ok) return order;
  }
  const result = answer === 'approve' ? 'approved' : 'declined';
  const detail = close(s, entry, request, result);
  return s.say(request.captain + ': ' + detail);
}

export function loadAuthorityReview(raw, through) {
  if (!raw || typeof raw.captain !== 'string' || !raw.captain || typeof raw.work !== 'string' || !raw.work
    || !authority(raw.prior) || !authority(raw.target) || raw.prior === raw.target
    || !dayIn(raw.opened, through) || !dayIn(raw.sourceDay, raw.opened) || raw.expires !== raw.opened + windowDays) return null;
  const closed = dayIn(raw.closed, through) && raw.closed >= raw.opened && Object.hasOwn(responses, raw.result) ? raw.closed : null;
  if (raw.closed != null && !closed) return null;
  return {
    captain: raw.captain.slice(0, 96), prior: raw.prior, target: raw.target, work: raw.work.slice(0, 90),
    sourceDay: raw.sourceDay, opened: raw.opened, expires: raw.expires, widened: raw.widened === true,
    closed, result: closed ? raw.result : null
  };
}
