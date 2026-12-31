import { protectedDays } from '../data/fieldEquipment.js';
// Radio calls from fleet captains: picking a call, the captain's
// recommendation, skill checks, outcomes, trust, and follow-up calls.
// A pending call pauses the calendar the same way a choice event does.
import { formatTallies, formatSignedTallies } from '../currency.js';
import { FLEET_CALLS, fleetCallsById, TEMPERAMENTS, temperamentOf, DISPUTE_REASONS } from '../data/fleetCalls.js';
import { noteInjury, marketWage } from './Growth.js';
import { FLEET_RULES as F } from '../data/shipyard.js';
import { remainingSupplyFuel } from './FrontierOutpost.js';
import { DIFFICULTIES } from '../data/rules.js';
import { systemById } from '../data/systems.js';
import { modValue } from './Modifiers.js';
import { securityOf } from './Reach.js';
import { reserveBalance } from './CashPlan.js';
import { fleetView, getFleetShip, report, spend, earn, promoteCaptain, fundsToday, operatingSpend } from './Fleet.js';

import * as Dispatch from './Dispatches.js';
export function distressFuel(s, entry) {
  if (!entry?.ship.travelPlan) return null;
  const fx = fleetCallsById['fleet-distress'].options[0].effects;
  const burn = fleetView(s, entry).getDailyFuelBurn();
  const route = remainingSupplyFuel(s, entry);
  const cost = -Math.round(fx.fuel * DIFFICULTIES[s.difficulty].eventSeverity) + burn * fx.delay;
  const margin = (route?.aboard ?? entry.ship.fuel) - (route?.cost ?? entry.ship.travelPlan.daysRemaining * burn) - cost;
  return { margin, hint: cost + ' fuel including the delay · ' + (margin < 0 ? 'short by ' + -margin : margin + ' spare')
    + (route ? ' on return to staging' : ' at next stop') };
}

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

// Every fleet captain keeps a record of their time in command and how you've
// treated their calls. It lives on the crew member, so it follows them.
export function captainRecord(c, day = 1, entryId = null) {
  if (!c) return null;
  if (!c.captainRecord) {
    c.captainRecord = { since: day, shipId: entryId, trust: F.trustStart, calls: 0, backed: 0, overruled: 0, delegated: 0, jobs: 0, memories: [] };
  }
  return c.captainRecord;
}

export function trustLabel(trust) {
  if (trust >= F.trustedAt) return 'Trusts you';
  if (trust >= 40) return 'Working relationship';
  if (trust > F.resignAt + 10) return 'Strained';
  return 'Close to quitting';
}

function remember(rec, day, line) {
  rec.memories.unshift(`Day ${day}: ${line}`);
  if (rec.memories.length > F.memoriesKept) rec.memories.length = F.memoriesKept;
}

function buildContext(s, entry, origin) {
  const { ship } = entry;
  const plan = ship.travelPlan;
  const others = entry.crew.filter((c) => c !== ship.captain && c.isFit);
  const crewA = others.length ? s.rng.pick(others) : ship.captain;
  const from = systemById[plan ? plan.from : ship.location];
  const to = plan ? systemById[plan.to] : null;
  return {
    ship: ship.name,
    captain: ship.captain?.name ?? 'The captain',
    crewA: crewA?.name ?? 'a hand',
    here: from.short,
    dest: to?.short ?? null,
    contract: ship.activeContract?.type ?? null,
    lowSecurity: Math.min(securityOf(s, from.id), to ? securityOf(s, to.id) : 100) < 50,
    reason: s.rng.pick(DISPUTE_REASONS),
    origin: origin ?? null
  };
}

function checkOdds(s, entry, check) {
  let actor;
  if (check.owner) actor = s.ship.captain ?? s.founder;
  else if (check.skill === 'command') actor = entry.ship.captain;
  else {
    const fit = entry.crew.filter((c) => c.isFit);
    actor = fit.length ? fit.reduce((a, c) => (c.effectiveSkill(check.skill) > a.effectiveSkill(check.skill) ? c : a)) : null;
  }
  const mods = check.owner ? s.getModifiers() : fleetView(s, entry).getModifiers();
  const skill = actor ? actor.effectiveSkill(check.skill) : 30;
  const chance = Math.round(50 + (skill - check.dc) * 1.5 + modValue(mods, 'eventCheck'));
  return { chance: clamp(chance, 10, 95), who: actor?.name ?? 'Nobody' };
}

const contextFits = (call, docked) => call.context === 'any' || call.context === (docked ? 'docked' : 'transit');
const payFits = (s, entry, call) => !call.paidCaptainOnly
  || (entry.ship.captain && s.crewDailyPay(entry.ship.captain, entry) > 0);
// A field camp has no berth where a dismissed crew member can sign off.
const atFrontierWithoutPort = (s, entry) => (s.getOutpostAssignment(entry.id) || s.getFrontierFreightAssignment(entry.id)
  || s.exploration?.runs.some(r=>r.id===entry.id&&systemById[r.port].wild))
  && (entry.ship.travelPlan || systemById[entry.ship.location].wild);

// Called once a day per fleet ship. Due follow-ups come first; otherwise a
// small chance of a fresh call. Only one call can wait for you at a time.
export function maybeFleetCall(s, entry) {
  const { ship } = entry;
  if (!ship.captain || s.pendingFleetCall || s.pendingEvent || s.isOver) return null;
  if (s.day - (entry.lastCallDay ?? -99) < F.callCooldown) return null;
  const docked = !ship.travelPlan && !atFrontierWithoutPort(s, entry);
  const due = (s.fleetFollowUps ?? []).find((f) => f.entryId === entry.id && f.dueDay <= s.day && contextFits(fleetCallsById[f.id], docked));
  if (due) {
    s.fleetFollowUps = s.fleetFollowUps.filter((f) => f !== due);
    return startFleetCall(s, entry, due.id, due.origin);
  }
  if (s.rng.next() >= F.callChance) return null;
  const recent = entry.callHistory ?? [];
  const ctxProbe = buildContext(s, entry, null);
  const candidates = FLEET_CALLS.filter((c) => !c.followUpOnly && contextFits(c, docked) && !recent.includes(c.id)
    && payFits(s, entry, c) && (!c.condition || c.condition(s, entry, ctxProbe)));
  if (!candidates.length) return null;
  const total = candidates.reduce((sum, c) => sum + c.weight, 0);
  let roll = s.rng.next() * total;
  const call = candidates.find((c) => (roll -= c.weight) < 0) ?? candidates[candidates.length - 1];
  return startFleetCall(s, entry, call.id, null, ctxProbe);
}

// Builds the call with all text resolved (so it can be saved), then either
// waits for you or, under "captain decides", is settled on the spot.
export function startFleetCall(s, entry, callId, origin = null, ctx = null) {
  const call = fleetCallsById[callId];
  if (!call || !payFits(s, entry, call)) return null;
  ctx = ctx ?? buildContext(s, entry, origin);
  if (origin) ctx.origin = origin;
  const captain = entry.ship.captain;
  const temperament = temperamentOf(captain);
  const options = call.options.map((opt) => {
    const disabledReason = opt.requires ? opt.requires(s, entry, ctx) : null;
    const odds = opt.check ? checkOdds(s, entry, opt.check) : null;
    return { label: opt.label, hint: opt.hint ?? '', disabledReason, check: odds ? { skill: opt.check.skill, chance: odds.chance, who: odds.who, owner: Boolean(opt.check.owner) } : null };
  });
  let recommended = call.options.findIndex((o, i) => !options[i].disabledReason && (o.rec ?? []).includes(temperament));
  if (recommended < 0) recommended = options.findIndex((o) => !o.disabledReason);
  if (callId === 'fleet-distress' && recommended === 0 && distressFuel(s, entry)?.margin < 0 && !options[1].disabledReason) recommended = 1;
  // A recommendation is advice to the owner, never permission to set one's own pay.
  if (call.paidCaptainOnly && s.crewDailyPay(captain,entry) >= marketWage(captain)) {
    recommended = callId === 'captain-raise' ? 2 : 1;
  }
  options.forEach((o, i) => { o.recommended = i === recommended; });
  entry.lastCallDay = s.day;
  entry.callHistory = [...(entry.callHistory ?? []), call.id].slice(-6);
  const pending = {
    id: call.id, entryId: entry.id, day: s.day, ship: entry.ship.name,
    title: call.title, text: call.text({ s, e: entry, ctx }), ctx,
    captain: captain.name, temperament, recommended, options,
    where: entry.ship.travelPlan ? `en route to ${systemById[entry.ship.travelPlan.to].short}` : `docked at ${systemById[entry.ship.location].short}`
  };
  s.pendingFleetCall = pending;
  if (entry.orders.calls === 'captain'||!Dispatch.live(s,entry.ship)) {
    resolveFleetCall(s, recommended, { delegated: true });
    return null;
  }
  s.log(`Radio call from the ${entry.ship.name}: ${call.title}.`);
  return pending;
}

export function resolveFleetCall(s, optionIndex, { delegated = false } = {}) {
  const pending = s.pendingFleetCall;
  if (!pending) return { ok: false, message: 'No radio call waiting.' };
  const entry = getFleetShip(s, pending.entryId);
  const call = fleetCallsById[pending.id];
  if (!entry || !call) { s.pendingFleetCall = null; return { ok: false, message: 'That ship is no longer in your fleet.' }; }
  if (!payFits(s, entry, call)) {
    s.pendingFleetCall = null;
    return { ok: true, message: 'The call is closed. The captain has no daily wage to renegotiate.' };
  }
  let index = Number(optionIndex);
  if (delegated) {
    // Keep the actual decision local, including when the owner is out of contact.
    // Test the worst outcome before attempting a check. No rerolls on a bad result.
    const available = Math.min(fundsToday(s,entry), s.company.cash -
      Math.max(F.cashReserve, reserveBalance(s)) - s.getWageArrears().total);
    const eligible = i => {
      const o = call.options[i];
      if (!o || pending.options[i]?.disabledReason || o.check?.owner || call.paidCaptainOnly) return false;
      return (o.check ? [o.failure,o.success] : [o.effects]).every(effect => {
        const fx = typeof effect === 'function' ? effect(s,entry,pending.ctx) : effect;
        if (fx?.captainWage) return false;
        if (fx?.dismiss) {
          const c=entry.crew.find(person=>person.name===pending.ctx[fx.dismiss]);
          return entry.orders.dismissals==='captain' && c && c!==entry.ship.captain &&
            s.crewDailyPay(c,entry)*s.severanceDays(c,F.severanceDays)<=available;
        }
        const cost = -Math.round((fx?.cash ?? 0) * DIFFICULTIES[s.difficulty].eventSeverity);
        return cost <= 0 || cost <= available;
      });
    };
    if (!eligible(index)) index = call.options.findIndex((_,i)=>eligible(i));
    if (index < 0) {
      s.pendingFleetCall = null;
      const c = entry.ship.captain;
      if (call.paidCaptainOnly && c) {
        const rec = captainRecord(c,s.day,entry.id);
        rec.lastRaiseDay = s.day;
        remember(rec,s.day,'Referred pay to the owner.');
        const message = pending.title+' · '+pending.text+' Terms unchanged. Review pay in Crew.';
        report(s,entry,message);
        return {ok:true,message,changes:[]};
      }
      // No affordable settlement (e.g. customs). Detention costs time instead.
      entry.holdUntil = Math.max(entry.holdUntil??0,s.day+3);
      const message = pending.title+' · beyond authority. Held for three days without payment.';
      report(s,entry,message);
      return {ok:true,message,changes:[]};
    }
  }
  const option = call.options[index];
  const view = pending.options[index];
  if (!option || !view) return { ok: false, message: 'Unknown option.' };
  if (view.disabledReason) return { ok: false, message: view.disabledReason };

  const { ctx } = pending;
  const captain = entry.ship.captain;
  let effects;
  let text;
  let outcome = null;
  if (option.check) {
    const { chance } = checkOdds(s, entry, option.check);
    const passed = s.rng.int(1, 100) <= chance;
    outcome = passed ? 'success' : 'failure';
    effects = passed ? option.success : option.failure;
    text = (passed ? option.successText : option.failureText)({ s, e: entry, ctx });
  } else {
    effects = option.effects;
    text = option.text({ s, e: entry, ctx });
  }
  if (typeof effects === 'function') effects = effects(s, entry, ctx);
  effects = effects ?? {};

  // Trust: backing the captain's call builds it, overruling costs it, and
  // overruling them into a bad outcome costs more.
  const rec = captain && captain.name === pending.captain ? captainRecord(captain, s.day, entry.id) : null;
  let trustDelta = 0;
  if (rec) {
    rec.calls += 1;
    if (delegated) { rec.delegated += 1; trustDelta = 1; }
    else if (index === pending.recommended) { rec.backed += 1; trustDelta = 4; }
    else { rec.overruled += 1; trustDelta = outcome === 'failure' ? -7 : -4; }
    trustDelta += effects.trust ?? 0;
    rec.trust = clamp(rec.trust + trustDelta);
    const how = delegated ? 'their call' : index === pending.recommended ? 'you backed them' : 'you overruled them';
    const what = effects.memory ? effects.memory.replace('{here}', ctx.here) : `${pending.title}: ${view.label.toLowerCase()}`;
    remember(rec, s.day, `${what[0].toUpperCase()}${what.slice(1)} (${how}${outcome ? `, ${outcome}` : ''}).`);
  }
  const changes = applyFleetEffects(s, entry, effects, ctx, rec, delegated);
  if (rec && trustDelta) changes.push(`${pending.captain}'s trust ${trustDelta > 0 ? '+' : ''}${trustDelta}`);
  if (rec && rec.trust <= F.resignAt && entry.ship.captain === captain && !captain.resigning) {
    captain.resigning = true;
    changes.push(`${pending.captain} will resign at the next port`);
  }

  s.pendingFleetCall = null;
  s.stats.fleetCalls = (s.stats.fleetCalls ?? 0) + 1;
  const who = delegated ? `${pending.captain} decided` : 'Your call';
  if(delegated&&!Dispatch.live(s,entry.ship)){
    Dispatch.report(s,Dispatch.address(entry.ship),pending.ship+' · '+pending.captain+' decided · '+view.label+'. '+text);
    return {ok:true,message:text,outcome,changes};
  }
  report(s, entry, `${pending.title}: ${view.label}${outcome ? ` (${outcome})` : ''}. ${text}`, false);
  s.log(`${pending.ship}: ${pending.title}. ${who}: ${view.label}${outcome ? ` (${outcome})` : ''}. ${text}`);
  if (!delegated) s.lastEventResult = { title: `${pending.ship} · ${pending.title}`, choice: view.label, outcome, text, changes };
  return { ok: true, message: text, outcome, changes };
}

function applyFleetEffects(s, entry, fx, ctx, rec, delegated) {
  const changes = [];
  const { ship } = entry;
  const severity = DIFFICULTIES[s.difficulty]?.eventSeverity ?? 1;
  const mods = fleetView(s, entry).getModifiers();
  const captain = ship.captain;
  const byName = (name) => entry.crew.find((c) => c.name === name) ?? null;

  if (fx.cash) {
    const amount = Math.round(fx.cash < 0 ? fx.cash * severity : fx.cash);
    if (amount >= 0) earn(s, entry, amount); else (delegated ? operatingSpend : spend)(s, entry, -amount, 'otherExpense');
    changes.push(formatSignedTallies(amount));
  }
  if (fx.fuel) {
    const before = ship.fuel;
    ship.fuel = clamp(ship.fuel + Math.round(fx.fuel * (fx.fuel < 0 ? severity : 1)), 0, fleetView(s, entry).getFuelCapacity());
    changes.push(`${ship.fuel - before >= 0 ? '+' : ''}${ship.fuel - before} fuel`);
  }
  if (fx.hull) {
    const dmg = ship.applyDamage(Math.max(1, Math.round(-fx.hull * severity * modValue(mods, 'damageMult'))));
    changes.push(`hull -${dmg}`);
  }
  Object.entries(fx.compartment ?? {}).forEach(([key, delta]) => {
    if (typeof ship.compartments[key] !== 'number') return;
    const dmg = ship.applyCompartmentDamage(key, Math.round(-delta * severity));
    changes.push(`${key} -${dmg}`);
  });
  if (fx.morale) { entry.crew.forEach((c) => { c.morale = clamp(c.morale + fx.morale); }); changes.push(`crew morale ${fx.morale > 0 ? '+' : ''}${fx.morale}`); }
  if (fx.moraleOf) {
    const c = byName(ctx[fx.moraleOf.who]);
    if (c) { c.morale = clamp(c.morale + fx.moraleOf.amount); changes.push(`${c.name} morale ${fx.moraleOf.amount > 0 ? '+' : ''}${fx.moraleOf.amount}`); }
  }
  if (fx.rep) { const d = s.changeReputation(fx.rep); changes.push(`reputation ${d >= 0 ? '+' : ''}${d}`); }
  if (fx.delay) {
    if (ship.travelPlan) {
      ship.travelPlan.daysRemaining += fx.delay;
      ship.travelPlan.totalDays += fx.delay;
    } else {
      entry.holdUntil = Math.max(entry.holdUntil ?? 0, s.day + fx.delay);
    }
    changes.push(`+${fx.delay} day(s) delay`);
  }
  if (fx.payoutMult && ship.activeContract) {
    ship.activeContract.bonusMult = (ship.activeContract.bonusMult ?? 1) * fx.payoutMult;
    changes.push(`contract pay ${fx.payoutMult >= 1 ? '+' : ''}${Math.round((fx.payoutMult - 1) * 100)}%`);
  }
  if (fx.injure) {
    const c = byName(ctx[fx.injure.who]);
    if (c) {
      const days = protectedDays(c, s.rng.int(fx.injure.days[0], fx.injure.days[1]));
      c.injuredDays = Math.max(c.injuredDays, days);
      noteInjury(c);
      s.stats.injuries += 1;
      changes.push(`${c.name} injured ${days} days`);
    }
  }
  if (fx.dismiss) {
    const c = byName(ctx[fx.dismiss]);
    if (c && c !== captain && !c.dismissAtBerth) {
      const severance = s.crewDailyPay(c, entry) * s.severanceDays(c,F.severanceDays);
      (delegated ? operatingSpend : spend)(s, entry, severance, 'otherExpense');
      if (atFrontierWithoutPort(s, entry)) {
        c.dismissAtBerth = true;
        changes.push(`${c.name} will sign off at a serviced port (${formatTallies(severance)} severance paid)`);
      } else {
        entry.crew = entry.crew.filter((m) => m !== c);
        ship.crewCount = entry.crew.length;
        changes.push(`${c.name} let go (${formatTallies(severance)})`);
      }
    }
  }
  if (fx.recruit && entry.crew.length < ship.maxCrew) {
    const taken = new Set([...s.company.crew, ...s.company.availableCrew, ...s.fleet.flatMap((e) => e.crew)].map((c) => c.name));
    const hand = s.crewGenerator.generateUniqueBatch(1, taken)[0];
    if (hand) {
      Object.assign(hand, { wage: fx.recruit.wage, baseWage: fx.recruit.wage, archetype: fx.recruit.archetype, morale: 85, loyalty: 90 });
      hand.personalHistory = `Pulled off a dead mining skiff by the ${ship.name}, and signed on to repay it.`;
      entry.crew.push(hand);
      ship.crewCount = entry.crew.length;
      s.stats.hires += 1;
      changes.push(`${hand.name} joins the ${ship.name}`);
    }
  }
  if (captain) {
    if (fx.captainWage) {
      const current = s.crewDailyPay(captain, entry);
      const base = captain.baseWage ?? captain.wage;
      const contracted = captain.wage;
      captain.wage = Math.round(current * fx.captainWage);
      captain.baseWage = current === contracted ? Math.round(base * fx.captainWage)
        : Math.round(captain.wage / (1 + 0.04 * ((captain.level ?? 1) - 1)));
      changes.push(`${captain.name} now earns ${formatTallies(captain.wage)}/day`);
    }
    if (fx.captainLoyalty) { captain.loyalty = clamp(captain.loyalty + fx.captainLoyalty); changes.push(`${captain.name} loyalty +${fx.captainLoyalty}`); }
    if (fx.captainMorale) { captain.morale = clamp(captain.morale + fx.captainMorale); changes.push(`${captain.name} morale ${fx.captainMorale}`); }
    if (fx.raiseAnswered && rec) rec.lastRaiseDay = s.day;
    if (fx.bonusPaid && rec) rec.lastBonusDay = s.day;
    if (fx.captainLeaves && atFrontierWithoutPort(s, entry)) {
      captain.leavingAtPort = true;
      changes.push(`${captain.name} will leave at a serviced port`);
    } else if (fx.captainLeaves) {
      entry.crew = entry.crew.filter((m) => m !== captain);
      captain.setCaptainStatus(false);
      const next = promoteCaptain(s, entry);
      changes.push(`${captain.name} leaves${next ? `; ${next.name} takes command` : ''}`);
      report(s, entry, `${captain.name} left the company.${next ? ` ${next.name} takes command.` : ' Nobody is left to command her.'}`);
    }
  }
  if (fx.followUp) {
    const [a, b] = fx.followUp.days;
    s.fleetFollowUps = [...(s.fleetFollowUps ?? []), {
      id: fx.followUp.id, entryId: entry.id, dueDay: s.day + s.rng.int(a, b),
      origin: { day: s.day, here: ctx.here, captain: ctx.captain }
    }];
  }
  return changes;
}

// A captain who has been overruled too often leaves at the next port.
export function handleResignation(s, entry) {
  const c = entry.ship.captain;
  if (!c?.resigning || entry.ship.travelPlan) return;
  entry.crew = entry.crew.filter((m) => m !== c);
  c.setCaptainStatus(false);
  s.recordCrewDeparture(c, entry.ship, 'command');
  entry.ship.crewCount = entry.crew.length;
  const next = promoteCaptain(s, entry);
  s.stats.crewQuit += 1;
  report(s, entry, `${c.name} resigned: "You hired a captain. Let me be one." ${next ? `${next.name} takes command.` : 'Nobody is left to command her.'}`);
}

// Follow-ups for ships you no longer own, or long overdue, are dropped.
export function pruneFollowUps(s) {
  s.fleetFollowUps = (s.fleetFollowUps ?? []).filter((f) => fleetCallsById[f.id] && s.fleet.some((e) => e.id === f.entryId) && s.day - f.dueDay <= F.followUpExpiry);
}

// What the bot (and "captain decides") picks: the captain's recommendation.
export const recommendedOption = (s) => s.pendingFleetCall?.recommended ?? 0;

export { TEMPERAMENTS, temperamentOf };
