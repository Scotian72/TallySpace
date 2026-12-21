import { formatTallies } from '../currency.js';
import { DEMAND_ROUTES } from '../data/demand.js';
import { FACTION_IDS, FACTIONS } from '../data/factions.js';
import { laneDays, systemById, systemsIn } from '../data/systems.js';
import { chartKnown } from './Contacts.js';
import { identifyCrew } from './CrewRelations.js';
import { ownerOf } from './Factions.js';
import { fleetView, fleetCourse, workBlocker } from './Fleet.js';
import { launchInterdiction, receiveProtectionPay } from './FleetCommand.js';
import { laneOpen } from './Reach.js';
import { recordRaid } from './RaidResponse.js';
import { surrenderForBounty } from './ShipRecovery.js';
import { jobBlocker } from './Characters.js';
import { recordPosting } from './CrewCareer.js';

const routes = DEMAND_ROUTES.filter((route) => !route.frontier && systemById[route.from].region === systemById[route.to].region);
const byId = Object.fromEntries(routes.map((route) => [route.id, route]));
const rates = { measured: 0.24, heavy: 0.38 };
const openingTreasury = 62000;
const sortieCost = 10500;
const muster = 4;
const cooldown = 18;
const validMoney = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const groupAt = (s, id) => s.fleetCommand.groups.find((group) => group.id === id);
const short = (port) => systemById[port].short;
const returnToPort = (post) => byId[post.route].from;
const prep = (route) => `${short(route.from)} → ${short(route.to)}`;

export const newPirateProtection = () => ({
  posts: {}, treasury: Object.fromEntries(FACTION_IDS.map((id) => [id, { available: openingTreasury, spent: 0 }])), reports: []
});

function report(s, route, text, amount = 0) {
  const history = s.pirateProtection.reports;
  history.unshift({ day: s.day, route, text, amount });
  history.length = Math.min(24, history.length);
  s.log(text);
}

function ready(s, route, group) {
  if (!group || group.duty !== 'raid' || group.members.some(({ id }) => id === 'flagship')) return 'Choose a remote fleet with the Pirate raid duty.';
  if (group.run || group.order || group.patrol || !group.commander) return 'Gather the fleet and clear its movement or patrol orders first.';
  const entries = group.members.map(({ id }) => s.getFleetShip(id));
  if (entries.some((entry) => !entry || entry.ship.location !== route.from || workBlocker(s, entry))) return `Bring fit ships and captains to ${short(route.from)}.`;
  const refusal = entries.map(({ crew }) => jobBlocker(crew, 'Piracy')).find(Boolean);
  if (refusal) return refusal;
  const armed = group.members.filter(({ id, role }) => ['escort', 'strike'].includes(role)
    && fleetView(s, s.getFleetShip(id)).getCombatParts().guns >= 20);
  if (armed.length < 2) return 'A protection watch needs two armed escorts or strike ships.';
  if (!laneOpen(s, route.from, route.to)) return 'The trade lane is closed.';
  return null;
}

function startBlocker(s, route, group) {
  const post = s.pirateProtection.posts[route.id];
  if (s.day < route.starts || !chartKnown(s, systemById[route.from].region)) return 'This trade lane is unavailable.';
  if (s.demand[route.id].competition.owner === 'company') return 'Your company holds first call on this lane.';
  if (post && (post.watch || post.hunt || post.pause > s.day)) return 'A watch or interdiction still holds this lane.';
  if (Object.values(s.pirateProtection.posts).some((row) => row.group === group?.id && (row.watch || row.hunt))) return 'This fleet already has a protection watch or is being pursued.';
  return ready(s, route, group);
}

export function protectionAction(s, routeId, groupId, policy) {
  const guard = s.guard();
  if (guard) return guard;
  const route = Object.hasOwn(byId, routeId) && byId[routeId];
  if (!route) return s.say('Choose a published freight lane.', false);
  const prior = s.pirateProtection.posts[route.id];
  if (policy === 'end') {
    if (!prior?.watch || prior.group !== groupId) return s.say('This fleet has no protection watch here.', false);
    stop(s, prior, 'called off the watch');
    return s.say('Watch ended. A squadron already dispatched can still reach the lane.');
  }
  if (!Object.hasOwn(rates, policy)) return s.say('Choose a protection rate.', false);
  const group = groupAt(s, groupId);
  const reason = startBlocker(s, route, group);
  if (reason) return s.say(reason, false);
  s.pirateProtection.posts[route.id] = { route: route.id, group: group.id, name: group.name, policy, watch: true,
    opened: s.day, pause: 0, incidents: 0, income: 0, openingCosts: group.costs, hunt: null, offer: null };
  report(s, route.id, `${group.name} took up a protection watch on ${prep(route)}.`);
  return s.say(`${group.name} is demanding passage payments on ${prep(route)}.`);
}

function stop(s, post, reason, delay = cooldown) {
  const group = groupAt(s, post.group);
  post.runningCosts = Math.max(0, (group?.costs ?? post.openingCosts) - post.openingCosts);
  post.watch = false;
  post.pause = s.day + delay;
  report(s, post.route, `${post.name} ${reason}. The watch on ${prep(byId[post.route])} is closed.`);
}

function startHunt(s, route, post, group) {
  const faction = ownerOf(s, route.to);
  const cash = s.pirateProtection.treasury[faction];
  if (!cash || cash.available < sortieCost) return;
  if (Object.values(s.pirateProtection.posts).some(({ hunt }) => hunt?.faction === faction)) return;
  const sector = systemById[route.to].region;
  const home = systemsIn(sector).filter((port) => !port.wild && ownerOf(s, port.id) === faction && s.securityOf(port.id) >= 50)
    .sort((a, b) => Number(Boolean(b.yard)) - Number(Boolean(a.yard)) || b.security - a.security)[0]?.id ?? route.to;
  cash.available -= sortieCost;
  cash.spent += sortieCost;
  post.hunt = { faction, port: home, next: null, due: s.day + muster, closes: s.day + 24, phase: 'muster' };
  report(s, route.id, `A ${FACTIONS[faction].label} frigate squadron musters at ${short(home)} to pursue ${group.name}. It sails from day ${post.hunt.due}.`);

  const leader = s.getFleetShip(group.commander);
  const captain = leader?.ship.captain;
  const reward = 12500 + post.incidents * 1800;
  if (!captain || cash.available < reward) return;
  cash.available -= reward;
  post.offer = { faction, ship: leader.id, person: identifyCrew(s, captain), name: captain.name, reward, due: s.day + 3 };
  report(s, route.id, `${FACTIONS[faction].label} put up ${formatTallies(reward)} for the registry and custody of ${leader.ship.name}. The offer to ${captain.name} expires on day ${post.offer.due}.`);
}

// A booked NPC voyage pays out of its own uncommitted cash. The committed
// freight fee and buyer reserves are untouched. Armed refusals still sail.
export function collectProtection(s, route, state, booking, carrier, escorted) {
  const post = s.pirateProtection.posts[route.id];
  if (!post?.watch || state.competition.owner === 'company') return null;
  const group = groupAt(s, post.group);
  if (ready(s, route, group)) return null;
  const lead = s.getFleetShip(group.commander);
  if (lead.ship.fuel < 3) return null;
  lead.ship.fuel -= 3;
  const price = Math.round(booking.carrierFee * rates[post.policy]);
  const key = booking.carrierAccount;
  const willing = !escorted && s.securityOf(route.from) < (post.policy === 'heavy' ? 58 : 76);
  const paid = willing && state.accounts[key] >= price && booking.carrierFee - booking.carrierCost > price ? price : 0;
  post.incidents = Math.min(100, post.incidents + (post.policy === 'heavy' ? 2 : 1));
  if (paid) {
    state.accounts[key] -= paid;
    booking.carrierCost += paid;
    post.income += paid;
    receiveProtectionPay(s, group, paid);
    s.stats.protectionIncome = (s.stats.protectionIncome ?? 0) + paid;
  }
  report(s, route.id, paid ? `${carrier} paid ${formatTallies(paid)} to ${group.name} for passage.` : `${carrier} refused ${group.name}'s protection demand and sailed.`, paid);
  recordRaid(s, route.to, lead.id);
  if (post.incidents >= 2 && !post.hunt && !post.offer) startHunt(s, route, post, group);
  return { paid, risk: paid || escorted ? 0 : post.policy === 'heavy' ? 12 : 6 };
}

function settleOffer(s, post, group) {
  const offer = post.offer;
  if (!offer || s.day < offer.due) return;
  const account = s.pirateProtection.treasury[offer.faction];
  post.offer = null;
  const entry = group?.commander === offer.ship ? s.getFleetShip(offer.ship) : null;
  const person = entry?.ship.captain;
  if (!person?.isFit || person.personnelId !== offer.person || !post.watch || entry.ship.location !== returnToPort(post) || entry.ship.travelPlan) {
    account.available += offer.reward;
    report(s, post.route, `The offer to ${offer.name} lapsed. No hull was handed over.`);
    return;
  }
  const trust = person.captainRecord?.trust ?? 50;
  const grievance = person.wageArrears?.notice ? 18 : 0;
  const temptation = person.greed * 0.42 + Math.min(24, offer.reward / Math.max(1, person.wage * 4)) + grievance;
  const commitment = trust * 0.55 + person.loyalty * 0.45;
  if (temptation > commitment && surrenderForBounty(s, entry, entry.ship.location)) {
    account.spent += offer.reward;
    recordPosting(s, person, entry.ship, `Collected a ${formatTallies(offer.reward)} ${FACTIONS[offer.faction].label} bounty`);
    report(s, post.route, `${person.name} turned in the command ship and took the ${formatTallies(offer.reward)} bounty. The other hulls stayed with the company.`);
    stop(s, post, 'lost its commander');
  } else {
    account.available += offer.reward;
    report(s, post.route, `${person.name} stayed with the company and turned down the ${formatTallies(offer.reward)} bounty.`);
  }
}

function advanceHunt(s, post, group) {
  const hunt = post.hunt;
  if (!hunt || s.day < hunt.due) return;
  const route = byId[post.route];
  if (hunt.phase === 'contact') {
    const result = group?.battleReports.find(({ day, interdiction }) => interdiction && day >= hunt.due);
    if (group?.run?.contact && !result && s.day <= hunt.closes + 12) return;
    post.hunt = null;
    if (post.watch) {
      const droveOffNavy = ['won', 'surrendered'].includes(result?.outcome);
      stop(s, post, droveOffNavy ? 'cleared the lane and is free to re-form' : 'broke off after the squadron contact', droveOffNavy ? 0 : cooldown);
    }
    const outcome = { won: 'repelled the squadron', surrendered: 'forced the squadron to surrender', fled: 'escaped the squadron',
      beaten: 'was driven off by the squadron', drawn: 'disengaged after an unresolved fight' };
    report(s, post.route, result ? `${post.name} ${outcome[result.outcome]}.`
      : `The squadron lost contact with ${post.name}.`);
    return;
  }
  if (hunt.next) {
    hunt.port = hunt.next;
    hunt.next = null;
  }
  if (s.day > hunt.closes) {
    post.hunt = null;
    report(s, post.route, `${FACTIONS[hunt.faction].label} recalled the squadron after the pursuit window closed.`);
    return;
  }
  if (hunt.port === route.to) {
    if (post.watch && group && !ready(s, route, group) && launchInterdiction(s, group, route.to, 79 + Math.min(13, post.incidents))) {
      hunt.phase = 'contact';
      hunt.due = s.day + 1;
      report(s, post.route, `${FACTIONS[hunt.faction].label} frigates intercepted ${post.name} on ${prep(route)}.`);
      return;
    }
    post.hunt = null;
    if (post.watch) stop(s, post, 'lost access to the lane when the squadron arrived');
    else report(s, post.route, `The squadron reached ${short(route.to)} after ${post.name} stood down.`);
    return;
  }
  const region = systemById[route.to].region;
  const path = fleetCourse(hunt.port, route.to, (a, b) => systemById[b].region === region && laneOpen(s, a, b));
  hunt.phase = 'sailing';
  hunt.next = path?.[0] ?? null;
  hunt.due = s.day + (hunt.next ? Math.max(1, laneDays(systemById[hunt.port], systemById[hunt.next])) : 1);
}

export function advanceProtection(s) {
  for (const post of Object.values(s.pirateProtection.posts)) {
    const group = groupAt(s, post.group);
    if (post.watch && post.hunt?.phase !== 'contact'
      && (!group?.commander || group.members.length < 2 || group.duty !== 'raid' || group.order
      || s.demand[post.route].competition.owner === 'company'
      || (!group.run && group.members.some(({ id }) => s.getFleetShip(id)?.ship.location !== returnToPort(post))))) {
      stop(s, post, 'abandoned its station');
    }
    settleOffer(s, post, group);
    advanceHunt(s, post, group);
  }
}

export function protectionView(s, region = null) {
  const book = s.pirateProtection;
  const visible = routes.filter((route) => (!region || systemById[route.from].region === region) && chartKnown(s, systemById[route.from].region));
  return visible.map((route) => {
    const row = book.posts[route.id];
    const group = row && groupAt(s, row.group);
    const post = row && { ...row, runningCosts: row.watch && group ? Math.max(0, group.costs - row.openingCosts) : row.runningCosts ?? 0 };
    const candidates = s.fleetCommand.groups.filter((group) => group.duty === 'raid' && group.members.some(({ id }) =>
      s.getFleetShip(id)?.ship.location === route.from)).map((group) => ({
        id: group.id, name: group.name, blocker: startBlocker(s, route, group)
      }));
    return { id: route.id, from: route.from, to: route.to, lane: prep(route), post, candidates,
      reports: book.reports.filter((row) => row.route === route.id).slice(0, 5) };
  }).filter(({ post, reports, candidates }) => post || reports.length || candidates.length);
}

export function loadProtection(raw, day) {
  const book = newPirateProtection();
  for (const id of FACTION_IDS) {
    const saved = raw?.treasury?.[id];
    if (validMoney(saved?.available, openingTreasury) && validMoney(saved?.spent, openingTreasury - saved.available)) {
      book.treasury[id] = { available: saved.available, spent: saved.spent };
    }
  }
  for (const route of routes) {
    const row = raw?.posts?.[route.id];
    if (!row || typeof row.group !== 'string' || !/^FG-\d{1,7}$/.test(row.group)
      || !Object.hasOwn(rates, row.policy) || typeof row.name !== 'string' || !validMoney(row.opened, day)) continue;
    const hunt = row.hunt;
    const sector = systemById[route.to].region;
    const travel = hunt && Object.hasOwn(book.treasury, hunt.faction) && systemById[hunt.port]?.region === sector
      && (hunt.next === null || (systemById[hunt.port].connectedSystems.includes(hunt.next) && systemById[hunt.next]?.region === sector))
      && ['muster', 'sailing', 'contact'].includes(hunt.phase) && validMoney(hunt.due, day + 30) && validMoney(hunt.closes, day + 24)
      ? { faction: hunt.faction, port: hunt.port, next: hunt.next, due: hunt.due, closes: hunt.closes, phase: hunt.phase } : null;
    const offer = row.offer;
    const account = offer && Object.hasOwn(book.treasury, offer.faction) ? book.treasury[offer.faction] : null;
    const reserved = account && offer.reward > 0 && validMoney(offer.reward, openingTreasury - account.available - account.spent)
      && validMoney(offer.due, day + 3) && validMoney(offer.person) && offer.person > 0
      && typeof offer.ship === 'string' && /^FS-\d{1,7}$/.test(offer.ship) && typeof offer.name === 'string'
      && !Object.values(book.posts).some((post) => post.offer?.faction === offer.faction)
      ? { faction: offer.faction, ship: offer.ship, person: offer.person, name: offer.name.slice(0, 70), reward: offer.reward, due: offer.due } : null;
    book.posts[route.id] = { route: route.id, group: row.group, name: row.name.slice(0, 32), policy: row.policy,
      watch: row.watch === true, opened: row.opened, pause: validMoney(row.pause, day + cooldown) ? row.pause : 0,
      incidents: validMoney(row.incidents, 100) ? row.incidents : 0, income: validMoney(row.income) ? row.income : 0,
      openingCosts: validMoney(row.openingCosts) ? row.openingCosts : 0,
      ...(validMoney(row.runningCosts) ? { runningCosts: row.runningCosts } : {}), hunt: travel, offer: reserved };
  }
  book.reports = (Array.isArray(raw?.reports) ? raw.reports : []).slice(0, 24).filter((row) => row && Object.hasOwn(byId, row.route)
    && validMoney(row.day, day) && validMoney(row.amount) && typeof row.text === 'string').map(({ day, route, amount, text }) => ({
      day, route, amount, text: text.slice(0, 240)
    }));
  for (const id of FACTION_IDS) {
    const held = Object.values(book.posts).filter(({ offer }) => offer?.faction === id).reduce((sum, { offer }) => sum + offer.reward, 0);
    book.treasury[id].available = openingTreasury - book.treasury[id].spent - held;
  }
  return book;
}

export function protectionProblems(s) {
  const { treasury, posts } = s.pirateProtection;
  return FACTION_IDS.flatMap((id) => {
    const { available, spent } = treasury[id];
    const held = Object.values(posts).filter(({ offer }) => offer?.faction === id).reduce((sum, { offer }) => sum + offer.reward, 0);
    return available >= 0 && spent >= 0 && available + spent + held === openingTreasury ? [] : [`Unbalanced protection response budget for ${id}`];
  });
}
