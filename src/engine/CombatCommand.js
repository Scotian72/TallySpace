import { COMBAT_RULES } from '../data/combat.js';
import { CONTROL, ORDERS, validOrder } from '../data/commandOrders.js';

export function setOrder(s, key, value) {
  if (!validOrder(key, value)) return s.say('Unknown standing order.', false);
  s.commandOrders[key] = value;
  return s.say(ORDERS[key][0] + ' · ' + ORDERS[key][1][value]);
}

function cutterAtShip(s, id) {
  return !s.ship.travelPlan && s.crewDisasters.cases.find(row => row.phase === 'boarding'
    && (id == null || Number(id) === row.id) && row.boarding?.stage === 'approach'
    && row.boarding.port === s.ship.location && row.boarding.due >= s.day);
}

// Contact overrides expire with the fight or the boarding window.
export function commandContext(s, id) {
  if (s.isOver) return null;
  if (s.pendingCombat?.boarding) return null;
  if (s.pendingCombat && id == null) return { kind: 'combat', contact: s.pendingCombat,
    mode: s.pendingCombat.control ?? s.commandOrders.combat };
  if (s.pendingCombat || s.hasBlockingEvent || s.pendingFleetCall) return null;
  const record = cutterAtShip(s, id);
  return record ? { kind: 'boarding', contact: record.boarding, id: record.id,
    mode: record.boarding.control ?? s.commandOrders.boarding } : null;
}

export function control(s, mode, id) {
  const ctx = commandContext(s, id);
  if (!ctx || !validOrder(ctx.kind, mode)) return s.say('No matching contact.', false);
  ctx.contact.control = mode;
  return s.say(ORDERS[ctx.kind][0] + ' · ' + CONTROL[mode]);
}

export function shipPlan(s, view = s.getCombatView()) {
  if (!view) return null;
  const { objective, retreat, air } = s.commandOrders;
  const { me, wing, tactics, enemyHull, enemyGuns, enemyGunsMax, rescueCase, round } = view;
  const option = id => tactics.find(t => t.id === id && !t.disabled && !t.masked);
  const withdraw = objective === 'avoid' || me.hull <= Number(retreat);
  const craft = !withdraw && round === 1 && air !== 'hold' && wing.find(w =>
    w.status === 'ready' && !w.blocker && (air === 'screen' || w.airframe === 'flint'));
  const pick = (id, reason) => ({ tactic: option(id), reason, craft, mission: air });
  if (withdraw) return pick('run', objective === 'avoid' ? 'Disengagement ordered' : `Hull at or below ${retreat}%`);
  if(view.raid&&option('drive'))return pick('drive','Disable the transport for boarding');
  const surrender = rescueCase || objective === 'disable';
  const odds = option('hail')?.chance ?? 0;
  if (surrender && (odds >= (rescueCase ? 55 : 35) || round >= (rescueCase ? 7 : 5) || enemyHull <= 32 || enemyGuns === 0))
    return pick('hail', `${odds}% chance of surrender · avoid further hull damage`);
  if (objective === 'disable' && !rescueCase && view.enemyDrive >= 40 && view.enemyDrive < 65 && option('drive'))
    return pick('drive', 'Prevent escape and improve surrender odds');
  if (objective === 'protect' && !surrender && round >= 6 && odds >= (round >= 7 ? 25 : 45))
    return pick('hail', 'Offer terms before the ships separate');
  if (objective !== 'engage' && enemyGuns > 0 && (surrender || enemyGuns >= enemyGunsMax / 2) && option('guns'))
    return pick('guns', surrender ? 'Weaken resistance before hailing' : 'Reduce incoming fire');
  if (objective === 'engage' && option('close') && me.hull > Number(retreat) + 15)
    return pick('close', 'Close for a stronger hit');
  if (option('standoff')) return pick('standoff', 'Fire from long range');
  if (option('drone-strike')) return pick('drone-strike', 'Send strike drones');
  if (surrender) return pick('hail', 'Seek release without gunfire');
  if (view.plot && me.guns > 0) return pick('hold', 'Turn guns toward the contact');
  return pick('run', 'No usable attack');
}

// Compare real legal teams, giving specialists a chance to lead.
// Lethal force and prisoner disposition always require a player decision.
export function boardingPlan(s, id) {
  const { minimum, approach } = s.commandOrders;
  const quote = team => s.getCutterBoardingQuote(id, team, 'stun');
  const base = quote([]);
  if (!base.candidates || !base.maximum) return base;
  const ready = base.candidates.filter(c => c.fit);
  const rank = c => c.tactical * 0.56 + c.engineering * 0.28 + c.command * 0.16;
  const ranked = ready.sort((a, b) => rank(b) - rank(a));
  const engineer = ranked.reduce((a,b) => a.engineering >= b.engineering ? a : b);
  const teams = [ranked, [...ranked].sort((a,b) => Number(b.marine) - Number(a.marine)),
    [engineer, ...ranked.filter(c => c !== engineer)]];
  let best;
  for (const roster of teams) {
    const team = roster.slice(0, base.maximum).map(c => c.index);
    for (const mode of approach === 'surge' ? ['stun', 'surge'] : ['stun']) {
      const q = s.getCutterBoardingQuote(id, team, mode);
      if (!q.blocker && (!best || q.chance > best.chance || (q.chance === best.chance && q.injury < best.injury)))
        best = { ...q, indices: team };
    }
  }
  if (!best) return quote(base.recommended);
  if (best.chance < Number(minimum)) best.blocker = `Rescue chance ${best.chance}% falls below the ${minimum}% order. Decide personally.`;
  return best;
}

function board(s, ctx) {
  const plan = boardingPlan(s, ctx.id);
  if (plan.blocker) {
    ctx.contact.control = 'manual';
    if (s.lastEventResult?.boardingId === ctx.id) s.lastEventResult.changes.push(plan.blocker);
    return s.say(plan.blocker, false);
  }
  const record = cutterAtShip(s, ctx.id);
  const previous = record.notes[0];
  const fight = s.lastEventResult?.boardingId === ctx.id ? s.lastEventResult : null;
  const result = s.crewDisasterAction('board-cutter', ctx.id, { team: plan.indices, mode: plan.mode });
  if (!result.ok) return result;
  const saved = record.boarding?.stage === 'custody';
  const notes = record.notes.slice(0, previous && record.notes.includes(previous) ? record.notes.indexOf(previous) : 8);
  s.lastEventResult = { title: 'Boarding report · ' + plan.mode, choice: saved ? 'Cutter secured' : 'Team withdrew',
    outcome: saved ? 'success' : 'failure', text: result.message,
    changes: [plan.team.map(p => p.name).join(', ') + ` · ${plan.chance}% rescue`,
      ...notes.map(n => n.text).filter(t => t !== result.message), ...(fight ? ['Cutter surrendered', fight.text, ...fight.changes.filter(line => !line.includes('Choose a boarding team'))] : [])] };
  return { ...result, over: true, outcome: saved ? 'secured' : 'failed' };
}

export function captainStep(s, id) {
  const ctx = commandContext(s, id);
  if (!ctx) return s.say('No matching contact.', false);
  if (ctx.kind === 'boarding') return board(s, ctx);
  const { tactic, craft, mission } = shipPlan(s);
  const launch = craft && s.launchCombatSortie(craft.id, mission, craft.carrier);
  const entry = `${ctx.contact.round}. ${launch?.ok ? craft.name + ' · ' + mission + ' / ' : ''}${tactic.label}`;
  (ctx.contact.captainLog ??= []).push(entry);
  return s.combatRound(tactic.id);
}

// No timers or randomness in previews. Instant play consumes the same actions as watching.
export function runInstant(s) {
  let result;
  for (let step = 0; step <= COMBAT_RULES.maxRounds; step++) {
    const ctx = commandContext(s);
    if (ctx?.mode !== 'instant') break;
    result = captainStep(s, ctx.id);
    if (!result.ok || ctx.kind === 'boarding') break;
  }
  return result;
}
