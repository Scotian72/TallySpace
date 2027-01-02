import { systemById, laneDays } from '../data/systems.js';
import { CONDITIONS, RIVAL } from '../data/reach.js';
import * as Reach from './Reach.js';

const short = (id) => systemById[id].short;

export function loadRelays(raw, day) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r) => Object.hasOwn(systemById, r?.from) && systemById[r.from].connectedSystems.includes(r.to)
    && Number.isSafeInteger(r.due) && r.due >= day - 3 && r.due <= day + 7
    && typeof r.place === 'string' && typeof r.carrier === 'string')
    .map(({ from, to, due, place, carrier }) => ({ from, to, due, place: place.slice(0, 80), carrier: carrier.slice(0, 80) }));
}

export function relayDistress(s, place) {
  const plan = s.ship.travelPlan;
  if (!plan) return null;
  const { from, to } = plan;
  const responsePort = s.securityOf(from) >= s.securityOf(to) ? from : to;
  const patrol = systemById[responsePort].region === 'reach' && s.securityOf(responsePort) >= 70;
  const marrow = systemById[responsePort].region === 'reach' && s.reach.rival.status === 'active';
  const carrier = patrol ? 'Reach Patrol rescue' : marrow ? RIVAL.full : `${short(responsePort)} rescue tug`;
  s.distressRelays.push({ from, to, place, carrier, due: s.day + Math.max(1, laneDays(systemById[from], systemById[to])) });
  return carrier;
}

export function relayDay(s) {
  s.distressRelays = s.distressRelays.filter((relay) => {
    if (s.day < relay.due) return true;
    const closed = Reach.conditionsOnLane(s, relay.from, relay.to).some(({ type }) => CONDITIONS[type].closed);
    if (closed && s.day < relay.due + 3) return true;
    const text = closed
      ? `${relay.carrier} called off the search at ${relay.place} after the lane stayed closed. The crew’s fate is unconfirmed.`
      : `${relay.carrier} reached the beacon at ${relay.place} and took the survivor aboard. Station traffic struck the signal from its rescue board.`;
    Reach.news(s, text, closed ? 'bad' : 'good');
    s.log(text);
    return false;
  });
}
