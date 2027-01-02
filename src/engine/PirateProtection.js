import { creditWork } from './CompanyRecord.js';
import { serviceExperience } from './CrewCareer.js';
import { formatTallies } from '../currency.js';
import { DEMAND_ROUTES } from '../data/demand.js';
import { FACTION_IDS, FACTIONS } from '../data/factions.js';
import { laneDays, systemById, systemsIn } from '../data/systems.js';
import { chartKnown } from './Contacts.js';
import { identifyCrew } from './CrewRelations.js';
import { ownerOf } from './Factions.js';
import { crewPay, fleetView, fleetCourse, workBlocker } from './Fleet.js';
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
const patrolThreshold = 6;
const dailySorties = 2;
const validMoney = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const groupAt = (s, id) => s.fleetCommand.groups.find((group) => group.id === id);
const short = (port) => systemById[port].short;
const returnToPort = (post) => post.base ?? byId[post.route].from;
const prep = (route) => `${short(route.from)} → ${short(route.to)}`;
const lanesOf = (post) => post.lanes ?? [post.route];
const covers = (route, base) => route.from === base || route.to === base;
const postsOn = (s, id) => Object.values(s.pirateProtection.posts).filter((post) => lanesOf(post).includes(id));
const watching = (s, id) => postsOn(s, id).find(({ watch }) => watch);
const emptyTraffic = () => ({ paid: 0, income: 0, diverted: 0, escorted: 0, refused: 0 });

export const newPirateProtection = () => ({
  posts: {}, treasury: Object.fromEntries(FACTION_IDS.map((id) => [id, { available: openingTreasury, spent: 0 }])), reports: []
});

function report(s, route, text, amount = 0) {
  const history = s.pirateProtection.reports;
  history.unshift({ day: s.day, route, text, amount });
  history.length = Math.min(24, history.length);
  s.log(text);
}

function ready(s, route, group, base = route.from) {
  if (!group || group.duty !== 'raid' || group.members.some(({ id }) => id === 'flagship')) return 'Choose a remote fleet with the Pirate raid duty.';
  if (group.run || group.order || group.patrol || !group.commander) return 'Gather the fleet and clear its movement or patrol orders first.';
  const entries = group.members.map(({ id }) => s.getFleetShip(id));
  if (entries.some((entry) => !entry || entry.ship.location !== base || workBlocker(s, entry))) return `Bring fit ships and captains to ${short(base)}.`;
  const refusal = entries.map(({ crew }) => jobBlocker(crew, 'Piracy')).find(Boolean);
  if (refusal) return refusal;
  const armed = group.members.filter(({ id, role }) => ['escort', 'strike'].includes(role)
    && fleetView(s, s.getFleetShip(id)).getCombatParts().guns >= 20);
  if (armed.length < 2) return 'A protection watch needs two armed escorts or strike ships.';
  if (!laneOpen(s, route.from, route.to)) return 'The trade lane is closed.';
  return null;
}

function startBlocker(s, route, group, base = route.from) {
  if (group && s.outlawPost?.group === group.id) return 'Suspend the outlaw post raids first.';
  if (s.day < route.starts || !chartKnown(s, systemById[route.from].region)) return 'This trade lane is unavailable.';
  if (s.demand[route.id].competition.owner === 'company') return 'Your company holds first call on this lane.';
  if (postsOn(s, route.id).some((post) => post.watch || post.hunt || post.pause > s.day)) return 'A watch or interdiction still holds this lane.';
  if (Object.values(s.pirateProtection.posts).some((row) => row.group === group?.id && (row.watch || row.hunt))) return 'This fleet already has a protection watch or is being pursued.';
  return ready(s, route, group, base);
}

export function startProtectionPatrol(s, base, groupId, policy, selected) {
  const guard = s.guard();
  if (guard) return guard;
  if (!Object.hasOwn(systemById, base) || !Object.hasOwn(rates, policy) || !Array.isArray(selected))
    return s.say('Choose a port, fleet and protection rate.', false);
  const lanes = [...new Set(selected)];
  if (lanes.length < 2 || lanes.length > 4 || !lanes.every((id) => Object.hasOwn(byId, id) && covers(byId[id], base)))
    return s.say('Choose two to four freight lanes that touch the patrol port.', false);
  const group = groupAt(s, groupId);
  for (const id of lanes) {
    const why = startBlocker(s, byId[id], group, base);
    if (why) return s.say(`${prep(byId[id])} · ${why}`, false);
  }
  const [route] = lanes;
  s.pirateProtection.posts[route] = { route, base, lanes, group: group.id, name: group.name, policy,
    watch: true, opened: s.day, pause: 0, incidents: 0, income: 0, openingCosts: group.costs, hunt: null, offer: null,
    traffic: Object.fromEntries(lanes.map((id) => [id, emptyTraffic()])), fuelCost: 0, sortieDay: 0, sorties: 0 };
  report(s, route, `${group.name} took up a ${lanes.length}-lane protection patrol at ${short(base)}.`);
  return s.say(`${group.name} is watching ${lanes.length} freight lanes from ${short(base)}.`);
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
  report(s, post.route, `${post.name} ${reason}. ${post.lanes ? 'The shared patrol' : 'The watch on ' + prep(byId[post.route])} is closed.`);
}

function startHunt(s, route, post, group) {
  const faction = ownerOf(s, route.to);
  const cash = s.pirateProtection.treasury[faction];
  if (!cash || cash.available < sortieCost) return;
  if (Object.values(s.pirateProtection.posts).some(({ hunt }) => hunt?.faction === faction)) return;
  const sector = systemById[route.to].region;
  const intercept = route.to === returnToPort(post) ? route.from : route.to;
  const home = systemsIn(sector).filter((port) => !port.wild && ownerOf(s, port.id) === faction && s.securityOf(port.id) >= 50)
    .sort((a, b) => Number(Boolean(b.yard)) - Number(Boolean(a.yard)) || b.security - a.security)[0]?.id ?? route.to;
  cash.available -= sortieCost;
  cash.spent += sortieCost;
  post.hunt = { faction, port: home, next: null, due: s.day + muster, closes: s.day + 24, phase: 'muster', ...(post.lanes ? { to: intercept } : {}) };
  report(s, route.id, `A ${FACTIONS[faction].label} frigate squadron musters at ${short(home)} to pursue ${group.name}. It sails from day ${post.hunt.due}.`);

  const leader = s.getFleetShip(group.commander);
  const captain = leader?.ship.captain;
  const reward = 12500 + Math.min(8, post.incidents) * 1800;
  if (!captain || cash.available < reward) return;
  cash.available -= reward;
  post.offer = { faction, ship: leader.id, person: identifyCrew(s, captain), name: captain.name, reward, due: s.day + 3 };
  report(s, route.id, `${FACTIONS[faction].label} put up ${formatTallies(reward)} for the registry and custody of ${leader.ship.name}. The offer to ${captain.name} expires on day ${post.offer.due}.`);
}

// A booked NPC voyage pays out of its own uncommitted cash. The committed
// freight fee and buyer reserves are untouched. Armed refusals still sail.
export function collectProtection(s, route, state, booking, carrier, escorted) {
  const post = watching(s, route.id);
  if (!post?.watch || state.competition.owner === 'company') return null;
  const group = groupAt(s, post.group);
  if (ready(s, route, group, returnToPort(post))) return null;
  const lead = s.getFleetShip(group.commander);
  if (lead.ship.fuel < 3) return null;
  if (post.lanes) {
    if (post.sortieDay !== s.day) { post.sortieDay = s.day; post.sorties = 0; }
    if (post.sorties >= dailySorties) return null;
    post.sorties += 1;
    post.fuelCost += 3 * s.fuelPriceAt(returnToPort(post));
  }
  lead.ship.fuel -= 3;
  const price = Math.round(booking.carrierFee * rates[post.policy]);
  const key = booking.carrierAccount;
  const willing = !escorted && s.securityOf(returnToPort(post)) < (post.policy === 'heavy' ? 58 : 76);
  const paid = willing && state.accounts[key] >= price && booking.carrierFee - booking.carrierCost > price ? price : 0;
  post.incidents = Math.min(100, post.incidents + (post.policy === 'heavy' ? 2 : 1));
  if (paid) {
    state.accounts[key] -= paid;
    booking.carrierCost += paid;
    post.income += paid;
    creditWork(s, 'shadow', paid);
    receiveProtectionPay(s, group, paid);
    s.stats.protectionIncome = (s.stats.protectionIncome ?? 0) + paid;
  }
  if (post.traffic) {
    const row = post.traffic[route.id];
    row[paid ? 'paid' : escorted ? 'escorted' : 'refused']++;
    row.income += paid;
  }
  report(s, route.id, paid ? `${carrier} paid ${formatTallies(paid)} to ${group.name} for passage.` : `${carrier} refused ${group.name}'s protection demand and sailed.`, paid);
  serviceExperience(s, s.fleetView(lead), 'toll', paid ? 'SUCCESS' : 'FAILURE');
  recordRaid(s, route.to, lead.id);
  if (post.incidents >= (post.lanes ? patrolThreshold : 2) && !post.hunt && !post.offer) startHunt(s, route, post, group);
  return { paid, risk: paid || escorted ? 0 : post.policy === 'heavy' ? 12 : 6 };
}

export function patrolTerms(s, route, fee) {
  const post = watching(s, route.id);
  if (!post?.lanes || s.demand[route.id].competition.owner === 'company') return null;
  const group = groupAt(s, post.group);
  if (ready(s, route, group, post.base) || s.getFleetShip(group.commander).ship.fuel < 3
    || (post.sortieDay === s.day && post.sorties >= dailySorties)) return null;
  return { fee: Math.round(fee * rates[post.policy]),
    willDemand: s.securityOf(post.base) < (post.policy === 'heavy' ? 58 : 76) };
}

export function watchedPassage(s, from, to) {
  return routes.some((route) => ((from === route.from && to === route.to) || (from === route.to && to === route.from))
    && Boolean(patrolTerms(s, route, 0)));
}

export function recordDiversion(s, route, carrier, path, cost) {
  const post = watching(s, route.id);
  if (!post?.traffic) return;
  post.traffic[route.id].diverted++;
  report(s, route.id, `${carrier} diverted through ${path.slice(0, -1).map(({ port }) => short(port)).join(', ')} for ${formatTallies(cost)} more and paid no protection fee.`);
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
  const intercept = hunt.to ?? route.to;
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
  if (hunt.port === intercept) {
    const lane = lanesOf(post).map((id) => byId[id]).find((lane) => covers(lane, intercept)) ?? route;
    if (post.watch && group && !ready(s, lane, group, returnToPort(post)) && launchInterdiction(s, group, intercept, 79 + Math.min(13, post.incidents))) {
      hunt.phase = 'contact';
      hunt.due = s.day + 1;
      report(s, post.route, `${FACTIONS[hunt.faction].label} frigates intercepted ${post.name} on ${prep(lane)}.`);
      return;
    }
    post.hunt = null;
    if (post.watch) stop(s, post, 'lost access to the lane when the squadron arrived');
    else report(s, post.route, `The squadron reached ${short(intercept)} after ${post.name} stood down.`);
    return;
  }
  const region = systemById[route.to].region;
  const path = fleetCourse(hunt.port, intercept, (a, b) => systemById[b].region === region && laneOpen(s, a, b));
  hunt.phase = 'sailing';
  hunt.next = path?.[0] ?? null;
  hunt.due = s.day + (hunt.next ? Math.max(1, laneDays(systemById[hunt.port], systemById[hunt.next])) : 1);
}

export function advanceProtection(s) {
  for (const post of Object.values(s.pirateProtection.posts)) {
    const group = groupAt(s, post.group);
    if (post.watch && post.hunt?.phase !== 'contact'
      && (!group?.commander || group.members.length < 2 || group.duty !== 'raid' || group.order
      || lanesOf(post).every((id) => s.demand[id].competition.owner === 'company')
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
    const post = row && { ...row,
      lanes: row.lanes?.map((id) => ({ id, lane: prep(byId[id]), ...row.traffic[id] })),
      runningCosts: (row.watch && group ? Math.max(0, group.costs - row.openingCosts) : row.runningCosts ?? 0) + (row.fuelCost ?? 0) };
    const candidates = s.fleetCommand.groups.filter((group) => group.duty === 'raid' && group.members.some(({ id }) =>
      s.getFleetShip(id)?.ship.location === route.from)).map((group) => ({
        id: group.id, name: group.name, blocker: startBlocker(s, route, group)
      }));
    return { id: route.id, from: route.from, to: route.to, lane: prep(route), post, candidates,
      reports: book.reports.filter(({ route: id }) => (row ? lanesOf(row) : [route.id]).includes(id)).slice(0, 7) };
  }).filter(({ post, reports, candidates }) => post || reports.length || candidates.length);
}

export function protectionPatrolOptions(s, region = null) {
  return s.fleetCommand.groups.flatMap((group) => {
    if (group.duty !== 'raid') return [];
    const base = s.getFleetShip(group.commander)?.ship.location;
    if (!base || (region && systemById[base].region !== region)) return [];
    const options = routes.filter((route) => s.day >= route.starts && covers(route, base)).map((route) => {
      const { tender } = s.demand[route.id];
      return { id: route.id, lane: prep(route), blocker: startBlocker(s, route, group, base),
        traffic: tender?.phase === 'open' ? `Offers close day ${tender.closes}`
          : tender?.phase === 'waiting' ? 'Carrier arranging pickup' : tender ? `Shipment due day ${tender.due}` : 'No load posted' };
    });
    if (options.length < 2) return [];
    const daily = group.members.reduce((total, { id }) => {
      const entry = s.getFleetShip(id);
      return total + (entry ? crewPay(s, entry) + s.getFleetDockFee(base) : 0);
    }, 0);
    return [{ group: group.id, name: group.name, base, options, daily }];
  });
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
    const lanes = Array.isArray(row.lanes) ? [...new Set(row.lanes)].filter((id) =>
      Object.hasOwn(byId, id) && covers(byId[id], row.base)).slice(0, 4) : [];
    const shared = lanes.length >= 2 && lanes.includes(route.id);
    const pursuitPort = shared && lanes.some((id) => covers(byId[id], hunt?.to)) && hunt.to !== row.base ? hunt.to : null;
    const travel = hunt && Object.hasOwn(book.treasury, hunt.faction) && systemById[hunt.port]?.region === sector
      && (hunt.next === null || (systemById[hunt.port].connectedSystems.includes(hunt.next) && systemById[hunt.next]?.region === sector))
      && ['muster', 'sailing', 'contact'].includes(hunt.phase) && validMoney(hunt.due, day + 30) && validMoney(hunt.closes, day + 24)
      ? { faction: hunt.faction, port: hunt.port, next: hunt.next, due: hunt.due, closes: hunt.closes, phase: hunt.phase, ...(pursuitPort ? { to: pursuitPort } : {}) } : null;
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
      ...(validMoney(row.runningCosts) ? { runningCosts: row.runningCosts } : {}), hunt: travel, offer: reserved,
      ...(shared ? { base: row.base, lanes, traffic: Object.fromEntries(lanes.map((id) => [id,
        Object.fromEntries(Object.keys(emptyTraffic()).map((field) => [field, validMoney(row.traffic?.[id]?.[field]) ? row.traffic[id][field] : 0]))])),
        fuelCost: validMoney(row.fuelCost) ? row.fuelCost : 0,
        sortieDay: validMoney(row.sortieDay, day) ? row.sortieDay : 0,
        sorties: validMoney(row.sorties, dailySorties) ? row.sorties : 0 } : {}) };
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
  const active = Object.values(posts).filter(({ watch }) => watch);
  const problem = new Set(active.flatMap(lanesOf)).size !== active.flatMap(lanesOf).length
    || new Set(active.map(({ group }) => group)).size !== active.length
    || Object.values(posts).some((post) => post.traffic && Object.values(post.traffic).reduce((sum, { income }) => sum + income, 0) !== post.income);
  return [...(problem ? ['Inconsistent shared protection patrol'] : []), ...FACTION_IDS.flatMap((id) => {
    const { available, spent } = treasury[id];
    const held = Object.values(posts).filter(({ offer }) => offer?.faction === id).reduce((sum, { offer }) => sum + offer.reward, 0);
    return available >= 0 && spent >= 0 && available + spent + held === openingTreasury ? [] : [`Unbalanced protection response budget for ${id}`];
  })];
}
