import { breakPassage } from './Blockade.js';
import { REGIONS } from '../data/regions.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';

const musterDays = 6;
const activeDays = 60;
const minimumIncidents = 3;
const limit = 30;
const keyOf = (ship) => ship.registry ?? ship.name;
const regionOf = (port) => systemById[port]?.region;
const pursues = (row, day) => row.score >= minimumIncidents && row.until >= day;
const actionCost = (row) => 4500 + row.score * 2400;

export function recordRaid(s, destination, id = 'flagship', severity = 1, observed = null) {
  const region = regionOf(destination);
  const ship = observed ?? (id === 'flagship' ? s.ship : s.getFleetShip(id)?.ship);
  if (!ship || !region) return;
  breakPassage(s,region);
  const key = keyOf(ship);
  s.raidResponse = s.raidResponse.filter((row) => row.until >= s.day);
  let row = s.raidResponse.find((item) => item.key === key && item.region === region);
  if (!row) {
    row = { key, name: ship.name, region, score: 0, until: s.day, patrol: 0, retry: 0 };
    if (s.raidResponse.length >= limit) return;
    s.raidResponse.push(row);
  }
  const prior = row.score;
  row.score = Math.min(8, row.score + severity);
  row.until = s.day + activeDays;
  row.name = ship.name;
  if (prior < minimumIncidents && row.score >= minimumIncidents) {
    row.patrol = s.day + musterDays;
    s.log(`${REGIONS[region].name} posted a warrant on ${ship.name} after repeated raids. An armed cutter starts checking approaches on day ${row.patrol}.`);
  }
}

export function expireWarrants(s) {
  if (s.raidResponse.some(({ until }) => until < s.day)) s.raidResponse = s.raidResponse.filter(({ until }) => until >= s.day);
}

function approachWarrant(s, ship, to) {
  if (!to || systemById[to].wild || s.securityOf(to) < 45) return null;
  const row = s.raidResponse.find((warrant) => warrant.key === keyOf(ship) && warrant.region === regionOf(to) && pursues(warrant, s.day));
  if (!row || s.day < Math.max(row.patrol, row.retry) || s.rng.int(1, 100) > 20 + row.score * 8) return null;
  row.retry = s.day + 12;
  return row;
}

export function approachPatrol(s) {
  const { ship } = s;
  if (s.pendingEvent || s.pendingCombat || s.pendingFleetCall) return false;
  const row = approachWarrant(s, ship, ship.travelPlan?.to);
  if (!row) return false;
  s.startContactCombat('trade-patrol', 44 + row.score * 5);
  return true;
}

function levy(s, row, spend) {
  const price = actionCost(row);
  const fine = Math.min(price, Math.max(0, s.company.cash));
  spend(fine);
  const cleared = fine >= price;
  if (cleared) s.raidResponse.splice(s.raidResponse.indexOf(row), 1);
  return `The patrol levied ${formatTallies(fine)}.${cleared ? ' This warrant is cleared.' : ' The warrant remains open.'}`;
}

export function resolvePatrol(s, outcome) {
  const region = regionOf(s.ship.travelPlan?.to ?? s.ship.location);
  const row = s.raidResponse.find((item) => item.region === region && item.key === keyOf(s.ship) && pursues(item, s.day));
  if (!row) return null;
  return outcome === 'beaten' ? levy(s, row, (fine) => {
    s.company.cash -= fine;
    s.trackFinance({ fees: fine });
  }) : 'The regional warrant remains open.';
}

export function remotePatrol(s, ship, destination, navigation, spend) {
  const row = approachWarrant(s, ship, destination);
  if (!row) return null;
  if (s.rng.int(1, 100) <= Math.max(15, navigation - row.score * 5)) {
    const damage = ship.applyDamage(Math.min(4, Math.max(0, ship.integrity - 15)));
    return `Evaded the regional patrol on approach to ${systemById[destination].short}${damage ? ` · hull −${damage}` : ''}. The warrant is still open.`;
  }
  return levy(s, row, spend);
}

export function payWarrant(s, region) {
  const guard = s.guard();
  if (guard) return guard;
  const rows = s.raidResponse;
  const index = rows.findIndex((row) => row.region === region && row.key === keyOf(s.ship) && pursues(row, s.day));
  if (index < 0 || s.ship.travelPlan || region !== regionOf(s.ship.location) || s.securityOf(s.ship.location) < 65)
    return s.say('Dock your wanted flagship at a secure port in that region to settle the warrant.', false);
  const price = actionCost(rows[index]);
  if (s.company.cash < price) return s.say(`Clearing the warrant costs ${formatTallies(price)}.`, false);
  s.company.cash -= price;
  s.trackFinance({ fees: price });
  rows.splice(index, 1);
  return s.say(`Paid ${formatTallies(price)} to clear the regional warrant.`);
}

export function raidResponseView(s, region) {
  const key = keyOf(s.ship);
  return s.raidResponse.filter((row) => (!region || row.region === region) && pursues(row, s.day)).map((row) => ({
    ...row, name: [s.ship, ...s.fleet.map(({ ship }) => ship)].find((ship) => keyOf(ship) === row.key)?.name ?? row.name,
    fine: actionCost(row), canPay: row.key === key && !s.ship.travelPlan && regionOf(s.ship.location) === row.region
      && s.securityOf(s.ship.location) >= 65 && s.company.cash >= actionCost(row)
  }));
}

export function loadRaidResponse(raw, day) {
  return (Array.isArray(raw) ? raw : []).filter((row) => row && typeof row.key === 'string' && typeof row.name === 'string'
    && Object.hasOwn(REGIONS, row.region) && Number.isInteger(row.score) && row.score > 0 && row.score <= 8
    && [row.until, row.patrol, row.retry].every((value) => Number.isInteger(value) && value >= 0 && value <= day + activeDays)
    && row.until >= day).slice(0, limit).map((row) => ({ key: row.key.slice(0, 60), name: row.name.slice(0, 60),
    region: row.region, score: row.score, until: row.until, patrol: row.patrol, retry: row.retry }));
}
