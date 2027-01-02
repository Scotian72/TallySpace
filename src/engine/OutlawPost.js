import { SHADOW_PORTS } from '../data/debtRecovery.js';
import { systemById } from '../data/systems.js';
import { securityOf } from './Reach.js';

const cost = 18500;
const rent = 280;
const fenceLimit = 84000;
const ready = (s, p) => p && !p.closed && p.opens <= s.day;
const groupOf = (s, id) => s.fleetCommand.groups.find(g => g.id === id);
const eligible = (s, port) => Object.hasOwn(systemById, port) && !systemById[port].wild
  && (Object.hasOwn(SHADOW_PORTS, port) || securityOf(s, port) <= 45);

export function loadPost(raw) {
  if (!raw || !Object.hasOwn(systemById, raw.base) || systemById[raw.base].wild) return null;
  if (!['opens','spent','income','balance','alarm','runs','next','sweep','startCosts'].every(key =>
    Number.isSafeInteger(raw[key]) && raw[key] >= 0) || raw.balance > fenceLimit) return null;
  return { ...raw, closed: Boolean(raw.closed), group: typeof raw.group === 'string' ? raw.group : null,
    note: String(raw.note ?? '').slice(0, 350) };
}

function blocker(s, g, base) {
  if (!g || g.duty !== 'raid' || !g.commander || g.members.length < 2
    || g.members.some(m => !s.getFleetShip(m.id))) return 'Choose a remote raid fleet with a commander and two armed ships.';
  if (g.patrol || (g.order && (g.order.mode !== 'hold' || g.order.port !== base))
    || Object.values(s.pirateProtection.posts).some(row => row.group === g.id && (row.watch || row.hunt)))
    return 'Clear other patrol, dispatch or protection orders first.';
  return null;
}

export function view(s) {
  const p = s.outlawPost;
  const base = s.ship.location;
  const issue = s.ship.travelPlan || !eligible(s, base) ? 'Dock at a shadow broker or a station with security 45 or less.'
    : s.company.cash < cost ? 'Insufficient cash for conversion.' : null;
  const choices = ready(s, p) ? s.fleetCommand.groups.map(g => ({
    name: g.name, id: g.id, issue: blocker(s, g, p.base) || (g.run || g.members.some(m => {
      const ship = s.getFleetShip(m.id).ship;
      return ship.travelPlan || ship.location !== p.base;
    }) ? 'Assemble the fleet at the post.' : null)
  })) : [];
  const group = groupOf(s, p?.group);
  return { p, cost, rent, issue, choices, group, running: group ? Math.max(0, group.costs - p.startCosts) : 0 };
}

function stop(s, p, note, closed = false) {
  const g = groupOf(s, p.group);
  if (g) p.spent += Math.max(0, g.costs - p.startCosts);
  p.group = null;
  p.closed = closed;
  p.note = note;
  s.log(note);
}

export function action(s, input) {
  const guard = s.guard(); if (guard) return guard;
  const { p, issue, choices } = view(s);
  if (input === 'build' && (!p || p.closed)) {
    if (issue) return s.say(issue, false);
    s.company.cash -= cost;
    s.trackFinance({ otherExpense: cost });
    s.outlawPost = { base: s.ship.location, opens: s.day + 6, group: null, closed: false, spent: cost,
      income: 0, balance: fenceLimit, alarm: 0, runs: 0, next: 0, sweep: 0, startCosts: 0, note: 'Converting a freight lockup.' };
    return s.say('Outlaw post under construction. Six days to open.');
  }
  if (!p || p.closed) return s.say('No active post.', false);
  if (input === 'close' || input === 'pause') {
    stop(s, p, input === 'close' ? 'Post abandoned. No refund.' : 'Orders suspended. Current voyages continue.', input === 'close');
    return s.say(p.note);
  }
  const g = groupOf(s, input);
  const option = choices.find(c => c.id === input);
  if (!option || option.issue || p.group) return s.say(option?.issue || 'Suspend existing orders first.', false);
  p.group = g.id;
  p.startCosts = g.costs;
  g.order = { mode: 'hold', port: p.base, arrived: true };
  p.note = 'Raid the richest reachable lane and return to base.';
  return s.say(p.note);
}

export function tick(s) {
  const p = s.outlawPost;
  if (!ready(s, p)) return;
  if (p.sweep && s.day >= p.sweep) {
    if (p.alarm >= 4) {
      s.changeReputation(-6);
      stop(s, p, 'Patrol impounded the outlaw post and seized the fence books.', true);
      return;
    }
    p.sweep = 0;
    p.note = 'Patrol lost the trail.';
  }
  if (s.company.cash < rent) return stop(s, p, 'The landlord locked out the outlaw post for unpaid rent.', true);
  s.company.cash -= rent;
  s.trackFinance({ otherExpense: rent });
  p.spent += rent;
  p.balance = Math.min(fenceLimit, p.balance + 3600);
  if (p.opens === s.day) p.note = 'Post open. Assemble a raid fleet here.';
  if (p.group) {
    const fleet = groupOf(s, p.group);
    const reason = !fleet?.order ? 'Standing orders cleared. Raids suspended.' : blocker(s, fleet, p.base);
    if (reason) stop(s, p, reason);
  } else if (p.alarm) p.alarm--;
}

export function raidOrder(s, g, from, work, launch) {
  const p = s.outlawPost;
  if (!ready(s, p) || p.group !== g.id || from !== p.base) return false;
  if (s.day < p.next) return true;
  const { offers, blocked } = work();
  // The post can warehouse intact cargo and sell it to the fence directly.
  // Reserve the whole consignment against the same limited buyer.
  const offer = offers.map(o => {
    // A fence pays more while liquid. Repeated raids glut the depot.
    const extra = Math.round(11500 + 8500 * p.balance / fenceLimit);
    return { ...o, payout: o.payout + extra, net: o.net + Math.round(extra * o.chance / 100) };
  }).filter(o => !o.blocker && !o.waitingForReserve && !o.reason && o.payout <= p.balance
    && o.net > 0 && !systemById[o.to].wild).sort((a, b) => b.net / b.days - a.net / a.days)[0];
  if (!offer) {
    p.note = blocked || offers.find(o => o.reason)?.reason || offers.find(o => o.blocker)?.blocker
      || 'No profitable funded target. Check reserves, crew and fence balance.';
    return true;
  }
  if (launch(offer).ok) {
    p.balance -= offer.payout;
    p.next = s.day + offer.days + 1;
    p.note = g.name + ' hunting near ' + systemById[offer.to].short + '.';
    g.order.arrived = false;
  }
  return true;
}

export function record(s, g, run, result, paid) {
  const p = s.outlawPost;
  if (!p || p.closed || run.from !== p.base || run.leftOn < p.opens || run.job.kind !== 'raid' || !run.job.postRaid) return;
  p.balance = Math.min(fenceLimit, p.balance + run.job.payout - paid);
  p.income += paid;
  p.runs++;
  p.alarm += result === 'SUCCESS' ? 2 : 3;
  if (p.alarm >= 4 && !p.sweep) {
    p.sweep = s.day + 8;
    s.log('Post exposed. Patrol sweep on day ' + p.sweep + '. Stand down to lose the trail.');
  }
  p.note = g.name + ' · ' + result + ' near ' + systemById[run.to].short + ' · ' + paid + ' GT gross.';
  s.log(p.note);
}
