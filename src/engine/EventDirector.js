// Picks choice events, works out skill-check odds, and applies outcomes.
// Hazards pause the calendar. Opportunities can expire with a written outcome.
import { formatTallies, formatSignedTallies } from '../currency.js';
import { EVENTS } from '../data/events.js';
import { currentJob } from './Derelict.js';
import { DERELICT_SYSTEMS, DERELICT_SALVAGE } from '../data/derelict.js';
import { DIFFICULTIES } from '../data/rules.js';
import { modValue } from './Modifiers.js';
import * as Reach from './Reach.js';
import { systemById } from '../data/systems.js';
import { noteJobMoment } from './CrewJobMemory.js';
import { resolveSurvivorBond } from './SurvivorBonds.js';
import { identifyCrew } from './CrewRelations.js';
import { onHired, applyCharacterEffect, crewOf, recordRescue, recordWaypointRescue } from './Characters.js';
import { practise } from './Growth.js';
import { addHeat } from './Work.js';
import { PERKS } from '../data/characters.js';
import { RIVAL } from '../data/reach.js';
import { PLACES } from '../data/sectors.js';
import { ECHO_LINES, raiderThreat } from '../data/waypointEvents.js';
import { startCombat, estimateFight } from './Combat.js';
import { threatOf } from './Work.js';
import { ENEMIES } from '../data/combat.js';
import * as Trade from './Trade.js';
import * as Factions from './Factions.js';
import { relayDistress } from './Distress.js';

const eventsById = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
// Lower than before v3.2: action points on every voyage carry most of the drama now.
const TRANSIT_CHANCE = 0.1;
const DOCKED_CHANCE = 0.05;
const RECENT_WINDOW = 5;

export function getEventDefinition(id) {
  return Object.hasOwn(eventsById, id) ? eventsById[id] : null;
}

export function opportunity(s) {
  const pending = s.pendingEvent;
  const event = pending && getEventDefinition(pending.id);
  if (!event?.pass) return null;
  return { title: pending.title, hint: event.pass.hint, jobBound: Boolean(event.pass.jobBound) };
}

export function eventOptions(s) {
  const pending = s.pendingEvent;
  if (!pending) return [];
  const event = getEventDefinition(pending.id);
  if (!event?.pass) return pending.options;
  return pending.options.map((view, i) => ({ ...view, disabledReason: event.options[i]?.requires?.(s, pending.ctx) ?? null }));
}

export function letOpportunityPass(s) {
  const pending = s.pendingEvent;
  const event = pending && getEventDefinition(pending.id);
  const pass = event?.pass;
  if (!pass) return null;
  const resolution = Number.isInteger(pass.option) ? event.options[pass.option] : pass;
  const { ctx } = pending;
  const effects = typeof resolution.effects === 'function' ? resolution.effects(s, ctx) : resolution.effects;
  const text = resolution.text({ s, ctx });
  const job = s.ship.activeContract;
  const witnesses = job ? [...s.company.crew] : [];
  const changes = applyEffects(s, effects ?? {}, ctx);
  noteJobMoment(job, s.day, `${pending.title} passed. ${text}`, witnesses);
  s.pendingEvent = null;
  s.stats.opportunitiesPassed += 1;
  s.log(`${pending.title} passed. ${text}${changes.length ? ` (${changes.join(', ')})` : ''}`);
  return text;
}

function pickDistinct(rng, list, exclude = []) {
  const pool = list.filter((x) => !exclude.includes(x));
  return pool.length ? rng.pick(pool) : list[0];
}

export function buildContext(s) {
  const crew = s.activeCrew();
  const nonFounder = crew.filter((c) => !c.isFounder);
  const castPool = nonFounder.length >= 2 ? nonFounder : crew;
  const crewA = pickDistinct(s.rng, castPool);
  const crewB = pickDistinct(s.rng, castPool, [crewA]);
  const engineer = s.getBestCrew('engineering');
  const navigator = s.getBestCrew('navigation');
  const plan = s.ship.travelPlan;
  const point = PLACES[plan?.points?.[plan.activePoint]?.place]?.name ?? 'the lane';
  return {
    point,
    Point: point[0].toUpperCase() + point.slice(1),
    captain: s.ship.captain?.name ?? 'The captain',
    crewA: crewA?.name ?? 'A crew member',
    crewB: crewB?.name ?? crewA?.name ?? 'A crew member',
    engineer: engineer?.name ?? 'Your engineer',
    navigator: navigator?.name ?? 'Your navigator',
    here: s.currentSystem.short ?? s.currentSystem.name,
    dest: s.travelDestination()?.short ?? null,
    contract: s.ship.activeContract?.type ?? null,
    rival: RIVAL.name,
    rivalOwner: RIVAL.owner,
    rivalShip: RIVAL.shipNames[s.day % Math.max(1, Math.min(s.reach?.rival?.ships ?? 2, RIVAL.shipNames.length))]
  };
}

// Who makes a skill check, and their odds. Command checks always fall to the
// captain; engineering and navigation to the best fit crew member.
export function getCheckOdds(s, check) {
  const mods = s.getModifiers();
  // A character check is made by that character, if they're aboard and fit.
  const own = check.character ? crewOf(s, check.character) : null;
  const actor = own?.isFit ? own : check.skill === 'command' ? s.ship.captain ?? s.getBestCrew('command') : s.getBestCrew(check.skill);
  const assist = check.character ? 0 : s.getRobotAssist?.(check.skill) ?? 0;
  const skill = actor ? Math.min(100, actor.effectiveSkill(check.skill) + assist) : 30;
  const bonus = typeof check.bonus === 'function' ? check.bonus(s) : check.bonus ?? 0;
  const chance = Math.round(50 + (skill - check.dc) * 1.5 + modValue(mods, 'eventCheck') + bonus);
  return { chance: Math.max(10, Math.min(95, chance)), who: actor?.name ?? 'Nobody', actor };
}

export function maybeTriggerEvent(s, context) {
  if (s.pendingEvent || s.pendingFleetCall || s.status === 'lost') return null;
  const chance = context === 'transit' ? TRANSIT_CHANCE : DOCKED_CHANCE;
  if (s.rng.next() >= chance) return null;
  const recent = (s.eventHistory ?? []).slice(-RECENT_WINDOW);
  const candidates = EVENTS.filter((e) => !e.scripted && (e.context === context || e.context === 'any')
    && !recent.includes(e.id)
    && (!e.condition || e.condition(s)));
  if (!candidates.length) return null;
  const total = candidates.reduce((sum, e) => sum + e.weight, 0);
  let roll = s.rng.next() * total;
  const event = candidates.find((e) => (roll -= e.weight) < 0) ?? candidates[candidates.length - 1];
  return startEvent(s, event.id);
}

// Builds the pending event with all text resolved, so it can be saved.
export function startEvent(s, eventId, context = {}) {
  const event = eventsById[eventId];
  const ctx = { ...buildContext(s), ...context };
  s.pendingEvent = {
    id: event.id,
    day: s.day,
    title: typeof event.title === 'function' ? event.title({ s, ctx }) : event.title,
    text: event.text({ s, ctx }),
    ctx,
    options: event.options.map((opt) => {
      const disabledReason = opt.requires ? opt.requires(s, ctx) : null;
      const odds = opt.check ? getCheckOdds(s, opt.check) : null;
      return {
        label: opt.labelFn ? opt.labelFn({ s, ctx }) : opt.label,
        hint: typeof opt.hint === 'function' ? opt.hint({ s, ctx }) : opt.hint ?? '',
        disabledReason,
        check: odds ? { skill: opt.check.skill, chance: odds.chance, who: odds.who } : null
      };
    })
  };
  s.eventHistory = [...(s.eventHistory ?? []), event.id].slice(-20);
  s.log(`Event: ${s.pendingEvent.title}.`);
  return s.pendingEvent;
}

export function resolveEvent(s, optionIndex) {
  const pending = s.pendingEvent;
  if (!pending) return { ok: false, message: 'No event to resolve.' };
  const event = getEventDefinition(pending.id);
  const option = event?.options[optionIndex];
  const view = pending.options[optionIndex];
  if (!option || !view) return { ok: false, message: 'Unknown option.' };
  const blocker = event.pass ? option.requires?.(s, pending.ctx) : view.disabledReason;
  if (blocker) return { ok: false, message: blocker };

  const { ctx } = pending;
  let effects;
  let text;
  let outcome = null;
  if (option.check) {
    // Re-roll the odds now: crew state may have changed since it was shown.
    const { chance, actor } = getCheckOdds(s, option.check);
    const passed = s.rng.int(1, 100) <= chance;
    outcome = passed ? 'success' : 'failure';
    // Whoever made the call learns from it, either way.
    if (actor && s.company.crew.includes(actor)) practise(s, actor, option.check.skill, passed ? 3 : 2);
    effects = passed ? option.success : option.failure;
    text = (passed ? option.successText : option.failureText)({ s, ctx });
  } else {
    effects = option.effects;
    text = option.text({ s, ctx });
  }
  if (typeof effects === 'function') effects = effects(s, ctx);
  const job = s.ship.activeContract;
  const witnesses = job ? [...s.company.crew] : [];
  const changes = applyEffects(s, effects ?? {}, ctx);
  const harm = effects && (effects.hull <= -6 || effects.fuel <= -7);
  noteJobMoment(job, s.day, `${pending.title}. ${text}`, witnesses, Boolean(harm));

  s.pendingEvent = null;
  s.stats.eventsResolved += 1;
  s.log(`${pending.title}: ${view.label}${outcome ? ` (${outcome})` : ''}. ${text}`);
  // A choice that starts a fight goes straight to the fight; its story opens it.
  if (s.pendingCombat) s.pendingCombat.lines = [text, ...s.pendingCombat.lines];
  else s.lastEventResult = { title: pending.title, choice: view.label, outcome, text, changes };
  return { ok: true, message: text, outcome, changes };
}

function findCrew(s, ctx, who) {
  if (who === 'random') return s.rng.pick(s.activeCrew().filter((c) => !c.isFounder)) ?? s.rng.pick(s.activeCrew());
  const name = ctx[who];
  return s.company.crew.find((c) => c.name === name) ?? null;
}

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

// How dangerous the other side is in a fight an event starts.
export function combatThreat(s, enemy) {
  if (enemy === 'raiders') return raiderThreat(s);
  if (enemy === 'bounty' && s.ship.activeContract) return threatOf(s.ship.activeContract);
  return 40;
}

// Applies an outcome and returns short labels for the result screen.
export function applyEffects(s, fx, ctx) {
  const changes = [];
  const severity = DIFFICULTIES[s.difficulty]?.eventSeverity ?? 1;
  const mods = s.getModifiers();
  const crew = s.company.crew;

  if (fx.relayDistress) {
    const carrier = relayDistress(s, ctx.point);
    if (carrier) changes.push(`${carrier} took the call`);
  }
  if (fx.survivorBond) resolveSurvivorBond(s, ctx, fx.survivorBond, changes);
  if (fx.waypointRescue) {
    const survivor = recordWaypointRescue(s, ctx, fx.waypointRescue);
    if (survivor) changes.push(`Rescued ${survivor.name} · berth lead at ${ctx.dest}`);
  }
  if (fx.cash) {
    const amount = Math.round(fx.cash < 0 ? fx.cash * severity : fx.cash);
    s.company.cash += amount;
    s.trackFinance(amount >= 0 ? { income: amount } : { otherExpense: -amount });
    changes.push(formatSignedTallies(amount));
  }
  if (fx.fuel) {
    const before = s.ship.fuel;
    s.ship.fuel = clamp(s.ship.fuel + Math.round(fx.fuel * (fx.fuel < 0 ? severity : 1)), 0, s.getFuelCapacity());
    changes.push(`${s.ship.fuel - before >= 0 ? '+' : ''}${s.ship.fuel - before} fuel`);
  }
  if (fx.hull) {
    if (fx.hull < 0) {
      const dmg = s.ship.applyDamage(Math.max(1, Math.round(-fx.hull * severity * modValue(mods, 'damageMult'))));
      changes.push(`hull -${dmg}`);
    } else {
      s.ship.repairCompartments(fx.hull, ['hull']);
      changes.push(`hull +${fx.hull}`);
    }
  }
  Object.entries(fx.compartment ?? {}).forEach(([key, delta]) => {
    if (typeof s.ship.compartments[key] !== 'number') return;
    if (delta < 0) {
      const dmg = s.ship.applyCompartmentDamage(key, Math.round(-delta * severity));
      changes.push(`${key} -${dmg}`);
    } else {
      s.ship.repairCompartments(delta, [key]);
      changes.push(`${key} +${delta}`);
    }
  });
  if (fx.morale) { crew.forEach((c) => { c.morale = clamp(c.morale + fx.morale); }); changes.push(`crew morale ${fx.morale > 0 ? '+' : ''}${fx.morale}`); }
  if (fx.fatigue) { crew.forEach((c) => { c.fatigue = clamp(c.fatigue + fx.fatigue); }); changes.push(`crew fatigue ${fx.fatigue > 0 ? '+' : ''}${fx.fatigue}`); }
  if (fx.loyalty) { crew.forEach((c) => { c.loyalty = Math.min(Math.max(92,c.loyalty),clamp(c.loyalty + fx.loyalty)); }); changes.push(fx.loyalty>0 ? `crew loyalty up to +${fx.loyalty} (up to 92)` : `loyalty ${fx.loyalty}`); }
  (fx.moraleOf ?? []).forEach(({ who, amount }) => {
    const c = findCrew(s, ctx, who);
    if (!c) return;
    c.morale = clamp(c.morale + amount);
    changes.push(`${c.name} morale ${amount > 0 ? '+' : ''}${amount}`);
  });
  if (fx.rep) {
    const d = s.changeReputation(fx.rep);
    changes.push(`reputation ${d >= 0 ? '+' : ''}${d}`);
    // What happens at a station is remembered there.
    Reach.changeStanding(s, s.ship.travelPlan?.to ?? s.ship.location, fx.rep);
  }
  if (fx.standing) {
    const here = s.ship.travelPlan?.to ?? s.ship.location;
    const d = Reach.changeStanding(s, here, fx.standing);
    if (d) changes.push(`standing at ${systemById[here]?.short ?? here} ${d > 0 ? '+' : ''}${Math.round(d)}`);
  }
  if (fx.heat) {
    const d = addHeat(s, fx.heat);
    changes.push(`heat ${d >= 0 ? '+' : ''}${Math.round(d)}`);
  }
  if (fx.derelictWork && s.derelict?.status === 'adrift') {
    // Work gained or lost on the derelict, on the system being worked (or the last one with parts).
    const key = currentJob(s) ?? Object.keys(s.derelict.systems).reverse().find((k) => s.derelict.systems[k].parts && s.derelict.systems[k].work > 0);
    if (key) {
      const sys = s.derelict.systems[key];
      const before = sys.work;
      sys.work = Math.max(0, Math.min(DERELICT_SYSTEMS[key].work - (fx.derelictWork > 0 ? 0.1 : 0), sys.work + fx.derelictWork));
      const d = Math.round(sys.work - before);
      if (d) changes.push(`${DERELICT_SYSTEMS[key].name.toLowerCase()} work ${d > 0 ? '+' : ''}${d}`);
    }
  }
  if (fx.derelictLose && s.derelict?.salvage?.[fx.derelictLose] === 'aboard') {
    s.derelict.salvage[fx.derelictLose] = 'sold';
    changes.push(`lost the ${DERELICT_SALVAGE[fx.derelictLose].name.toLowerCase()}`);
  }
  if (fx.contractAdj && s.ship.activeContract) {
    s.ship.activeContract.successAdj = (s.ship.activeContract.successAdj ?? 0) + fx.contractAdj;
    changes.push(`job odds ${fx.contractAdj > 0 ? '+' : ''}${fx.contractAdj}%`);
  }
  if (fx.standingRegion) {
    const { region, amount } = fx.standingRegion;
    Object.keys(s.reach?.stations ?? {}).filter((id) => systemById[id]?.region === region).forEach((id) => Reach.changeStanding(s, id, amount));
    changes.push(`standing across ${region === 'shoals' ? 'the Shoals' : 'the Reach'} ${amount > 0 ? '+' : ''}${amount}`);
  }
  if (fx.perk && PERKS[fx.perk] && !(s.perks ?? []).includes(fx.perk)) {
    s.perks = [...(s.perks ?? []), fx.perk];
    changes.push(PERKS[fx.perk].name);
  }
  if (fx.character) applyCharacterEffect(s, fx.character, changes);
  if (fx.standingAt) {
    const { id, amount } = fx.standingAt;
    const d = Reach.changeStanding(s, id, amount);
    if (d) changes.push(`standing at ${systemById[id]?.short ?? id} ${d > 0 ? '+' : ''}${Math.round(d)}`);
  }
  if (fx.rivalStrength) {
    if (fx.rivalStrength > 0) Reach.helpRival(s, fx.rivalStrength); else Reach.hurtRival(s, -fx.rivalStrength);
    changes.push(`${RIVAL.name} ${fx.rivalStrength > 0 ? 'stronger' : 'weaker'}`);
  }
  if (fx.rivalRelation) {
    const d = Reach.changeRelation(s, fx.rivalRelation);
    if (d) changes.push(`${RIVAL.owner} ${d > 0 ? '+' : ''}${d}`);
  }
  if (fx.raiseOf) {
    const c = findCrew(s, ctx, fx.raiseOf.who);
    if (c && !c.isFounder) {
      c.wage = Math.round(c.wage * (1 + fx.raiseOf.pct / 100));
      c.baseWage = Math.round((c.baseWage ?? c.wage) * (1 + fx.raiseOf.pct / 100));
      c.loyalty = clamp(c.loyalty + 10);
      changes.push(`${c.name} now earns ${formatTallies(c.wage)}/day`);
    }
  }
  if (fx.loseCrew) {
    const c = findCrew(s, ctx, fx.loseCrew);
    if (c && !c.isFounder && c !== s.ship.captain) {
      s.removeCrewMember(c);
      s.stats.crewQuit += 1;
      changes.push(`${c.name} leaves`);
    }
  }
  if (fx.hireRival && s.company.crew.length < s.ship.maxCrew) {
    const taken = new Set([...s.company.crew, ...s.company.availableCrew].map((c) => c.name));
    const dessa = s.crewGenerator.generateUniqueBatch(1, taken)[0];
    if (dessa) {
      Object.assign(dessa, {
        name: RIVAL.owner, uniqueName: true, archetype: 'Veteran Pilot', wage: 260, baseWage: 260, morale: 70, loyalty: 60,
        traits: ['Natural Leader', 'Greedy'],
        personalHistory: `Built ${RIVAL.full} from one salvaged hauler at Arclight Yard, and lost it to you.`
      });
      dessa.attributes = { ...dessa.attributes, command: 78, navigation: 80, engineering: 62, tactical: 60, resolve: 72 };
      s.company.addCrewMember(dessa);
      s.ship.crewCount = s.company.crew.length;
      changes.push(`${RIVAL.owner} joins the crew`);
    }
  }
  if (fx.rivalOutcome) {
    Reach.retireRival(s, fx.rivalOutcome);
    if (fx.rivalOutcome === 'bought') Reach.changeStanding(s, RIVAL.home, 10);
    changes.push(`${RIVAL.name} is gone`);
  }
  if (fx.xp) {
    s.activeCrew().forEach((c) => s.grantXp(c, fx.xp));
    changes.push(`+${fx.xp} XP each`);
  }
  if (fx.delay && s.ship.travelPlan) {
    const plan = s.ship.travelPlan;
    const before = plan.daysRemaining;
    plan.daysRemaining = Math.max(1, plan.daysRemaining + fx.delay);
    plan.totalDays = Math.max(plan.totalDays + Math.max(0, plan.daysRemaining - before), 1);
    const delta = plan.daysRemaining - before;
    if (delta) changes.push(delta > 0 ? `+${delta} day(s) delay` : `${-delta} day(s) faster`);
  }
  if (fx.idle) { s.portHoldUntil = s.day + fx.idle; changes.push(`grounded ${fx.idle} day`); }
  if (fx.injure) {
    const c = findCrew(s, ctx, fx.injure.who);
    if (c) {
      const days = s.injureCrew(c, s.rng.int(fx.injure.days[0], fx.injure.days[1]));
      if (days) changes.push(`${c.name} injured ${days} days`);
    }
  }
  if (fx.rescueRecruit && recordRescue(s, fx.rescueRecruit)) changes.push(fx.rescueRecruit === 'rescued' ? 'Etta will meet you at the destination' : 'Distress call relayed');
  if (fx.recruit && s.hasOpenBunk()) {
    const taken = s.reservedCrewNames();
    s.company.availableCrew.forEach(c => taken.add(c.name));
    const recruit = s.crewGenerator.generateUniqueBatch(1, taken)[0] ?? s.crewGenerator.generateCandidate();
    const original = recruit.name;
    for (let n = 2; taken.has(recruit.name); n++) recruit.name = original + ' ' + n;
    recruit.joinedDay = s.day;
    recruit.wage = 95;
    recruit.baseWage = 95;
    recruit.morale = 80;
    recruit.loyalty = 85;
    recruit.archetype = 'Rookie Spacer';
    recruit.personalHistory = 'Stowed away on your ship and talked their way into a job.';
    identifyCrew(s, recruit);
    onHired(s, recruit);
    s.company.addCrewMember(recruit);
    s.ship.crewCount = crew.length;
    changes.push(`${recruit.name} joins the crew`);
  }
  if (fx.goodsShare) {
    const lost = Trade.loseGoods(s, fx.goodsShare);
    if (lost.length) changes.push(`lost ${lost.join(', ')}`);
  }
  if (fx.seizeIllegal) {
    const lost = Trade.loseGoods(s, 1, true);
    if (lost.length) changes.push(`seized: ${lost.join(', ')}`);
  }
  if (fx.faction || fx.crisisSide || fx.crisisPush) Factions.applyFx(s, fx, changes);
  if (fx.convoyTrade) {
    const done = Trade.convoyTrade(s);
    if (done) changes.push(done);
  }
  if (fx.combat && ENEMIES[fx.combat]) {
    const contract = s.ship.activeContract;
    startCombat(s, fx.combat, { threat: combatThreat(s, fx.combat), contract });
    changes.push('a fight');
  }
  if (fx.intel && s.ship.travelPlan?.points) {
    // Someone who has just flown the lane tells you what they saw.
    let told = 0;
    s.ship.travelPlan.points.forEach((pt) => {
      if (pt.done || pt.readings.length >= 6) return;
      let t = pt.truth;
      if (s.rng.next() >= fx.intel) {
        const others = Object.keys(pt.weights).filter((k) => k !== pt.truth);
        if (others.length) t = s.rng.pick(others);
      }
      pt.readings.push({ t, a: fx.intel });
      told += 1;
    });
    if (told) changes.push(`news on ${told} point${told > 1 ? 's' : ''} ahead`);
  }
  if (fx.echo) {
    s.echoes = [...(s.echoes ?? []), { day: s.day, choice: fx.echo, line: ECHO_LINES[Math.min(ECHO_LINES.length - 1, (s.echoes ?? []).length)] }].slice(-20);
    changes.push(fx.echo === 'answered' ? 'you answered' : 'signal recorded');
  }
  if (fx.payoutMult && s.ship.activeContract) {
    const c = s.ship.activeContract;
    c.bonusMult = (c.bonusMult ?? 1) * fx.payoutMult;
    changes.push(`contract pay +${Math.round((fx.payoutMult - 1) * 100)}%`);
  }
  return changes;
}

// Rough value of an option for the autoplay bot (in Galactic Tallies).
export function estimateOptionValue(s, optionIndex, allowPiracy = true) {
  const pending = s.pendingEvent;
  const event = eventsById[pending.id];
  const option = event.options[optionIndex];
  if (pending.options[optionIndex].disabledReason) return -Infinity;
  // A profitable attack on a friendly convoy is still piracy. Defensive
  // fights remain available regardless of the test captain's profession.
  if (!allowPiracy && option.effects?.combat === 'convoy') return -Infinity;
  const repairRate = s.getRepairQuote('HULL').costPerPoint;
  const fuelPrice = s.fuelPriceAt(s.ship.location);
  const crewCount = Math.max(1, s.company.crew.length);
  const value = (fx) => {
    if (!fx) return 0;
    if (typeof fx === 'function') fx = fx(s, pending.ctx);
    let v = (fx.cash ?? 0) + (fx.fuel ?? 0) * fuelPrice + (fx.hull ?? 0) * repairRate + (fx.rep ?? 0) * 250
      + (fx.morale ?? 0) * 60 * crewCount - (fx.fatigue ?? 0) * 25 * crewCount + (fx.loyalty ?? 0) * 40 * crewCount
      - (fx.delay ?? 0) * (s.dailyWages + 150) + (fx.xp ?? 0) * 3 * crewCount;
    Object.values(fx.compartment ?? {}).forEach((d) => { v += d * repairRate * 0.6; });
    (fx.moraleOf ?? []).forEach(({ amount }) => { v += amount * 60; });
    if (fx.injure) v -= 1500;
    if (fx.recruit) {
      const target = Math.max(s.ship.minCrew + 2, Math.ceil((s.ship.optimalCrew ?? s.ship.minCrew) * .7));
      v += s.company.crew.length >= target ? -5000 : 300;
    }
    if (fx.payoutMult && s.ship.activeContract) v += s.ship.activeContract.payout * (fx.payoutMult - 1);
    if (fx.idle) v -= s.dailyWages;
    v += (fx.standingAt?.amount ?? 0) * 80 + (fx.standing ?? 0) * 120 - (fx.rivalStrength ?? 0) * 150 + (fx.rivalRelation ?? 0) * 15;
    if (fx.loseCrew) v -= 2500;
    if (fx.character?.leaves) v -= 3000;
    v -= (fx.heat ?? 0) * 150;
    v += (fx.contractAdj ?? 0) * 150;
    v += (fx.derelictWork ?? 0) * 400;
    if (fx.derelictLose) v -= DERELICT_SALVAGE[fx.derelictLose]?.value ?? 0;
    v += (fx.character?.loyalty ?? 0) * 40 + (fx.character?.morale ?? 0) * 20 + (fx.standingRegion?.amount ?? 0) * 300 + (fx.perk ? 2000 : 0);
    if (fx.raiseOf) v -= 600;
    if (fx.hireRival) v += 1500;
    if (fx.intel) v += 250;
    if (fx.goodsShare) v -= Trade.holdValueAtCost(s) * fx.goodsShare;
    if (fx.seizeIllegal) v -= Object.entries(s.market?.hold ?? {}).filter(([g]) => Trade.isIllegal(g)).reduce((a, [, h]) => a + h.cost, 0);
    v += Factions.estimateFx(fx);
    if (fx.convoyTrade) { const o = Trade.convoyOffer(s); v += o.mode === 'sell' ? o.total - o.basis : Math.round(o.total * 0.12); }
    if (fx.combat) v += estimateFight(s, fx.combat, combatThreat(s, fx.combat));
    return v;
  };
  if (option.check) {
    const p = getCheckOdds(s, option.check).chance / 100;
    return p * value(option.success) + (1 - p) * value(option.failure);
  }
  return value(option.effects);
}
