import {aimEscort,covering,escortOrders,escortRound,escortState} from './ConvoyEscort.js';
import { PURSUIT } from '../data/fieldOps.js';
import { raidTarget, raidBrief, openFire, resolveRaid } from './FieldOps.js';
import { boardingQuote, disabledCutter, attemptBoarding } from './CutterBoarding.js';
import { holdFree } from './Trade.js';
import { BREAKUP_HULL, settleBattleLosses } from './BattleLoss.js';
import { frame, project, applyProjection, commitMotion, loadPlot } from './TacticalPlot.js';
import { loadControl } from '../data/commandOrders.js';
// Turn-based fights (v3.3). A fight is a pending decision like an event: the
// calendar waits while you pick a tactic each round. Your side is the real
// ship: its hull, its weapons bay, its drive, its gunner and pilot. Damage
// lands on the ship as it happens. No DOM.
import { noteJobMoment } from './CrewJobMemory.js';
import { holdValueAtCost } from './Trade.js';
import { onFight } from './Factions.js';
import { TACTICS, ENEMIES, COMBAT_RULES as R } from '../data/combat.js';
import { COMBAT, DIFFICULTIES } from '../data/rules.js';
import { combatParts, threatOf } from './Work.js';
import { modValue } from './Modifiers.js';
import { applyEffects } from './EventDirector.js';
import { practise } from './Growth.js';
import * as Sorties from './CarrierSorties.js';
import { assembleFormation, battleRoster, battlePlan, cleanFormation, finishFormation, formationView, orderBlocker } from './BattleFormation.js';
import { supportsPoweredEquipment } from './ShipPower.js';
import { armourFactor, armourName, droneBlocker, droneTasks, jammerReady, pointDefense, repairTargets, spendStore, stores, weaponKind } from './FlightEquipment.js';
import { shieldCrewMember } from './Robotics.js';
import { noteDisabledHull } from './SalvageRegistry.js';
import * as Street from './StreetWar.js';
import { recordRaid, resolvePatrol } from './RaidResponse.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Whoever did the shooting or the flying learns from it.
const train = (s, c, skill, n) => { if (c && s.company.crew.includes(c)) practise(s, c, skill, n); };
const round1 = (v) => Math.round(v * 10) / 10;

const weapons = {
  cannon: { label: 'Autocannons', type: 'kinetic', longHit: 0, closeHit: 0, longDamage: 1, closeDamage: 1 },
  rail: { label: 'Railguns', type: 'penetrator', longHit: 7, closeHit: -6, longDamage: 1.17, closeDamage: 0.86 },
  missile: { label: 'Guided missiles', type: 'blast', longHit: 4, closeHit: 0, longDamage: 1.25, closeDamage: 1 },
  pulse: { label: 'Disruption canisters', type: 'surge', longHit: 3, closeHit: 0, longDamage: 0.6, closeDamage: 0.5 },
  drone: { label: 'Strike drones', type: 'kinetic', longHit: 8, closeHit: 8, longDamage: 1, closeDamage: 1 }
};
const combatActions = { ...TACTICS, ...droneTasks, hold: { label: 'Hold the flagship', blurb: 'Stay in formation while the other ships carry out their orders.' } };
const pausesFire = new Set(['hail', 'run', 'hold', 'decoy']);
const guided = (weapon) => weapon === weapons.missile || weapon === weapons.pulse;
const rangeFor = (c, tactic) => tactic === 'close' ? 'close' : tactic === 'standoff' ? 'long' : c.range;

const PART_NAMES = { weaponsBay: 'weapons bay', engines: 'drive', sensors: 'sensor array', reactor: 'reactor' };

export const isFighting = (s) => !!s.pendingCombat;

// ------------------------------------------------------------- your side

function combatCrew(s, skill, wing) {
  if (!wing.away.size) return s.getBestCrew(skill);
  const remaining = s.activeCrew().filter((crew) => !wing.away.has(crew));
  return remaining.reduce((best, crew) => !best || crew.effectiveSkill(skill) > best.effectiveSkill(skill) ? crew : best, null);
}

function mine(s, wing, id = 'flagship') {
  const parts = combatParts(s);
  const pilotC = combatCrew(s, 'navigation', wing);
  const gunnerC = combatCrew(s, 'tactical', wing);
  const commander = s.ship.captain ?? s.getBestCrew('command');
  return {
    guns: parts.guns,
    mount: s.ship.design?.hardpoints,
    plating: s.ship.design?.armor,
    platingName: armourName(s.ship),
    poweredPlates: s.ship.compartments.reactor >= 55 && supportsPoweredEquipment(s.ship),
    jamming: jammerReady(s.ship),
    pointDefense: pointDefense(s.ship),
    missiles: stores(s.ship, 'missiles'),
    drones: stores(s.ship, 'drones'),
    armour: parts.armour,
    gunner: gunnerC ? Math.round(Math.min(100, gunnerC.effectiveSkill('tactical') + (s.getRobotAssist?.('tactical') ?? 0))) : 40,
    pilot: pilotC?.effectiveSkill('navigation') ?? 40,
    pilotName: pilotC?.name ?? 'Nobody',
    gunnerName: gunnerC?.name ?? 'Nobody',
    command: commander?.effectiveSkill('command') ?? 40,
    commandName: commander?.name ?? 'Nobody',
    hull: s.ship.integrity,
    drive: typeof s.ship.compartments.engines === 'number' ? s.ship.compartments.engines : 70,
    speed: s.getSpeed(),
    sensors: s.getSensorProfile(pilotC).score + wing.sensors,
    wingCover: wing.coverFor(id),
    wingSensors: wing.sensors,
    damageMult: modValue(s.getModifiers(), 'damageMult')
  };
}

// --------------------------------------------------------------- start

export function startCombat(s, enemyId, { threat = 50, contract = null, formation = assembleFormation(s), rescueCase = null } = {}) {
  const e = ENEMIES[enemyId];
  if (!e) return null;
  if (s.pendingCombat) return s.pendingCombat;
  const guns = Math.round(e.guns ?? threat * (e.gunsFromThreat ?? 0.9));
  const bounty = Math.round(800 + threat * 25);
  const plunder = Math.round(3000 + s.getCargoCapacity() * 12);
  s.pendingCombat = {
    enemy: enemyId,
    name: e.name,
    ships: e.ships,
    threat,
    round: 1,
    range: 'long',
    enemyHull: R.enemyHull,
    enemyGuns: guns,
    enemyGunsMax: guns,
    enemyDrive: 100,
    startHull: s.ship.integrity,
    stakes: { bounty, plunder },
    contractId: contract?.id ?? null,
    ...(rescueCase ? { rescueCase } : {}),
    ...(formation ? { formation } : {}),
    lines: [`${e.ships[0].toUpperCase()}${e.ships.slice(1)}, closing. ${e.blurb}`],
    over: false
  };
  s.pendingCombat.launchStores=battleRoster(s).map(({id,view})=>({
    id,missiles:stores(view.ship,'missiles'),drones:stores(view.ship,'drones'),decoys:stores(view.ship,'decoys'),injuries:[]
  }));
  s.stats.fights = s.stats.fights ?? { won: 0, surrendered: 0, fled: 0, beaten: 0, drawn: 0 };
  if (formation) s.stats.formationBattles = (s.stats.formationBattles ?? 0) + 1;
  s.log(`Fight: ${e.name} (threat ${threat}).`);
  return s.pendingCombat;
}

// ------------------------------------------------------------- the odds

function playerWeapon(me, tactic, range) {
  if (tactic === 'drone-strike') return weapons.drone;
  const kind = weaponKind(me.mount);
  if (kind === 'rail') return weapons.rail;
  if (kind === 'pulse' && me.missiles && range === 'long') return weapons.pulse;
  if (kind === 'missile' && me.missiles && range === 'long') return weapons.missile;
  return weapons.cannon;
}

const enemyWeapon = (c, range) => weapons[range === 'long' ? ENEMIES[c.enemy].longWeapon : 'cannon'];

function yourHit(c, me, tactic, weapon, range = rangeFor(c, tactic)) {
  const H = R.hit;
  const e = ENEMIES[c.enemy];
  let hit = H.base + (me.gunner - 50) * H.perGunner + (range === 'close' ? H.close : H.long + (me.sensors - 50) * H.perSensor) - e.evasion;
  hit += weapon[range + 'Hit'];
  if(escortOrders(c)==='screen'&&!aimEscort(c))hit-=13;
  if (tactic === 'evade') hit += H.evade;
  return clamp(Math.round(hit), H.min, H.max);
}

function yourDamage(c, me, tactic, weapon, range = rangeFor(c, tactic)) {
  const e = ENEMIES[c.enemy];
  const guns = weapon === weapons.drone ? 38 : weapon === weapons.cannon && weaponKind(me.mount) === 'missile' && me.missiles
    ? me.guns * COMBAT.weaponBase.light / COMBAT.weaponBase[me.mount] : me.guns;
  const base = guns * R.damage[range] * weapon[range + 'Damage'] * (1 - e.armour / 100)
    * armourFactor(e.plating, weapon.type, c.enemyHull >= 55) * (tactic === 'evade' ? 0.5 : 1);
  return [Math.round(base * R.damage.spread[0]), Math.round(base * R.damage.spread[1])];
}

function theirHit(c, me, tactic, weapon, stance, plan, range = rangeFor(c, tactic)) {
  const H = R.enemyHit;
  let hit = H.base + (c.threat - 50) * H.perThreat + (range === 'close' ? H.close : H.long) - (me.pilot - 50) * H.perPilot - me.wingCover;
  if (guided(weapon) && me.jamming) hit -= 20;
  if (guided(weapon) && stance === 'decoy') hit -= 34;
  if (stance === 'drone-screen' || plan.screens.length) hit -= weapon.type === 'blast' ? 28 : 12;
  if (plan.guard) hit -= weapon.type === 'blast' ? 11 : 5;
  if (stance === 'evade') hit += H.evade - (me.pilot - 50) * H.perPilotEvade;
  return clamp(Math.round(hit), H.min, H.max);
}

function theirDamage(s, c, me, tactic, weapon, range = rangeFor(c, tactic)) {
  const severity = DIFFICULTIES[s.difficulty]?.eventSeverity ?? 1;
  const base = c.enemyGuns * R.enemyDamage[range] * (1 - me.armour / 150) * me.damageMult * severity
    * armourFactor(me.plating, weapon.type, me.poweredPlates) * (guided(weapon) ? me.pointDefense : 1);
  return [Math.round(base * R.damage.spread[0]), Math.round(base * R.damage.spread[1])];
}

function hailChance(c, me) {
  const e = ENEMIES[c.enemy];
  if(aimEscort(c))return clamp(Math.round(5+(me.command-50)*.6+(64-c.escort.enemyHull)*.6+(22-c.escort.enemyGuns)*1.5),3,85);
  const hurt = R.enemyHull - c.enemyHull;
  const disarmed = (1 - c.enemyGuns / Math.max(1, c.enemyGunsMax)) * 40;
  const stuck = c.enemyDrive < 40 ? 20 : 0;
  return clamp(Math.round(10 + (me.command - 50) * 0.8 + hurt * 0.5 + disarmed + stuck - e.morale * 0.3), 3, 95);
}

function runChance(c, me) {
  const slow = c.enemyDrive < 50 ? 30 : 0;
  const lame = me.drive < 50 ? -25 : 0;
  return clamp(Math.round(40 + (me.pilot - 50) * 0.8 + (me.speed - 1) * 60 + slow + lame + (c.range === 'long' ? 10 : -10)
    + Math.round(me.wingSensors * 0.7)), 5, 95);
}

// What each tactic offers this round, for the screen and the bot.
export function combatView(s, wing = Sorties.wingSupport(s), plan = s.pendingCombat && battlePlan(s, wing)) {
  const c = s.pendingCombat;
  if (!c) return null;
  const me = mine(s, wing);
  const basis = c.plot ? frame(c, plan) : null;
  const battle = formationView(plan);
  const sides = new Map([['flagship', me]]);
  const tactics = Object.entries(combatActions).filter(([id]) => id === 'hold' ? basis || battle || s.delegatedCombat : !droneTasks[id] || s.ship.design?.mission === 'drones').map(([id, t]) => {
    const drone = Object.hasOwn(droneTasks, id);
    const fires = id === 'drone-strike' || (!drone && !pausesFire.has(id) && me.guns > 0);
    const projection = basis && project(basis, id);
    const actual = projection ? applyProjection(plan, projection) : plan;
    const lead = projection?.ships[0];
    const recipient = projection?.ships.find(r => r.id === projection.target);
    const range = lead?.range ?? rangeFor(c,id);
    const inRange = recipient?.range ?? range;
    const target = actual.target;
    if (!sides.has(target.id)) sides.set(target.id, mine(target.view, wing, target.id));
    const incomingSide = sides.get(target.id);
    const wingShots = Sorties.wingTactic(c, id, wing, projection);
    const masked = fires && !drone && lead && !lead.bears;
    const firing = fires && !masked;
    const disabled = id === 'decoy' && !stores(s.ship, 'decoys') ? 'No decoys left.' : drone ? droneBlocker(s.ship) ?? (id === 'drone-repair' && !repairTargets(s.ship).length ? 'No eligible systems need a patch.' : null)
      : (!fires && id !== 'evade' && !pausesFire.has(id) && !wingShots.length) ? 'No working guns' : null;
    const weapon = playerWeapon(me, id, range);
    const incomingWeapon = enemyWeapon(c, inRange);
    const stance = target.id === 'flagship' ? id : target.action;
    const inbound = theirHit(c, incomingSide, id, incomingWeapon, stance, actual, inRange);
    const evasion = recipient?.dodge ?? 0;
    const hitOdds = Math.max(R.enemyHit.min, inbound - evasion);
    const incoming = c.stopped || c.enemyGuns <= 0 ? 0 : id === 'run' ? Math.min(R.enemyHit.max,hitOdds+10) : hitOdds;
    const incomingDamage=theirDamage(s,c,incomingSide,id,incomingWeapon,inRange);
    const targetHull=target.view.ship.integrity;
    return {
      id, label: t.label, blurb: t.blurb, disabled,
      ...(c.raid&&id==='drive'&&firing?{driveLoss:yourDamage(c,me,id,weapon,range).map(d=>
        Math.min(aimEscort(c)?c.escort.enemyDrive:c.enemyDrive,Math.round(d*R.targetSplit.part)+PURSUIT.driveBonus+
          (weapon===weapons.pulse?Math.round(11*armourFactor(ENEMIES[c.enemy].plating,'surge',c.enemyHull>=55)):0)))}:{}),
      hit: firing ? yourHit(c, me, id, weapon, range) : null,
      damage: firing ? yourDamage(c, me, id, weapon, range) : null,
      weapon: firing ? weapon.label : null, usesMissile: firing && guided(weapon), incomingWeapon: incomingWeapon.label,
      projection, masked: Boolean(masked),
      wingShots,
      incoming, incomingDamage, targetHull, targetName:target.view.ship.name,
      breakup: incoming>0 && targetHull-Math.max(1,incomingDamage[1])<=BREAKUP_HULL,
      chance: id === 'hail' ? hailChance(c, me) : id === 'run' ? runChance(projection ? { ...c, range } : c, me) : null,
      ...(c.raid&&id==='run'?{label:'Call off attack',blurb:'Let the convoy continue. Pursuit costs and damage stand.',
        chance:100,wingShots:[],incoming:0,breakup:false}:{} )
    };
  });
  return { ...c, ...(c.raid?{aim:aimEscort(c)?'escort':'transport',screenOrder:escortOrders(c),manifest:raidBrief(s,c),room:Math.floor(holdFree(s)),stopAt:PURSUIT.stop}:{}), me, tactics, battle, wing: Sorties.sortieView(s), enemyInfo: c.ringFrame?{...ENEMIES[c.enemy],blurb:s.rackets.fight.kind==='claim'?'Drive the guard off or force surrender to take the brokerage. Retreat leaves the incumbent in charge.':'The dispatch was traced back to you. Escape or defeat the pursuer to end the hunt.'}:ENEMIES[c.enemy] };
}

// ------------------------------------------------------------ a round

function rollRange(rng, [lo, hi]) { return lo + rng.next() * (hi - lo); }

function hitEnemy(c, damage, tactic, weapon) {
  if(aimEscort(c)){
    const target={...c.escort,enemy:c.enemy,raid:c.raid};
    hitEnemy(target,damage,tactic,weapon);
    for(const key of ['enemyHull','enemyDrive','enemyGuns'])c.escort[key]=target[key];
    return;
  }
  if(c.stopped)return;
  const targeted = tactic === 'guns' || tactic === 'drive';
  c.enemyHull = Math.max(0, c.enemyHull - (targeted ? Math.round(damage * R.targetSplit.hull) : damage));
  if (tactic === 'guns') c.enemyGuns = Math.max(0, Math.round(c.enemyGuns - damage * R.targetSplit.part * 0.5));
  if (tactic === 'drive') c.enemyDrive = Math.max(0, Math.round(c.enemyDrive - damage * R.targetSplit.part) - (c.raid ? PURSUIT.driveBonus : 0));
  if (weapon === weapons.pulse) {
    const interruption = Math.round(11 * armourFactor(ENEMIES[c.enemy].plating, 'surge', c.enemyHull >= 55));
    c.enemyGuns = Math.max(0, c.enemyGuns - interruption);
    c.enemyDrive = Math.max(0, c.enemyDrive - interruption);
  }
}

function formationActions(s, c, plan, wing, lines) {
  if (plan.guard?.id === 'flagship') lines.push(s.ship.name + ' moves to screen ' + plan.intended.view.ship.name + '.');
  for (const row of plan.escorts) {
    const { ship } = row.view;
    const action = row.action;
    if (action === 'hold' || action === 'evade') continue;
    if (action === 'screen') {
      if (plan.guard === row) lines.push(ship.name + ' moves to screen ' + plan.intended.view.ship.name + '.');
      continue;
    }
    const drones = action.startsWith('drone-');
    if (orderBlocker(row, action, row.targetRow) || (c.enemyHull <= R.disabledAt && !row.targetRow)) continue;
    if (drones) {
      spendStore(ship, 'drones');
      const order = c.formation.members.find(({ id }) => id === row.id);
      Object.assign(order, { order: 'hold', target: null });
    }
    if (action === 'drone-screen') {
      lines.push(ship.name + ' launches screening drones for ' + row.targetRow.view.ship.name + '.');
      continue;
    }
    if (action === 'drone-repair') {
      const target = row.targetRow.view.ship;
      const repaired = target.repairCompartments(6, repairTargets(target));
      lines.push(ship.name + ' launches repair drones. ' + target.name + ' recovers ' + repaired + ' system points.');
      continue;
    }
    const track = plan.plot?.ships.find(t => t.id === row.id);
    if (track && !track.bears && !drones) {
      lines.push(ship.name + ' cannot bring its guns to bear.');
      continue;
    }
    const side = mine(row.view, wing, row.id);
    const range = track?.range ?? c.range;
    const weapon = playerWeapon(side, action, range);
    if (track) track.fired = true;
    if (guided(weapon)) spendStore(ship, 'missiles');
    if (s.rng.int(1, 100) <= yourHit(c, side, action, weapon, range)) {
      const damage = Math.max(1, Math.round(rollRange(s.rng, yourDamage(c, side, action, weapon, range)) * 0.57));
      hitEnemy(c, damage, action, weapon);
      lines.push(ship.name + ' hits with ' + weapon.label.toLowerCase() + (action === 'guns' ? ' and suppresses their guns.'
        : action === 'drive' ? ' and damages their drive.' : ' for ' + damage + '.'));
    } else lines.push(ship.name + ' misses with ' + weapon.label.toLowerCase() + '.');
    const gunner = combatCrew(row.view, 'tactical', wing);
    if (gunner) practise(row.view, gunner, 'tactical', 1);
  }
}

function enemyBreaks(c, e, rng, lines) {
  if(c.stopped)return covering(c)?null:'surrendered';
  if(c.raid){
    if(c.enemyHull<=0){lines.push('The transport broke apart.');return 'drawn';}
    if(c.enemyDrive<=PURSUIT.stop){lines.push('Drive disabled. The transport is drifting.');return 'surrendered';}
  }
  // Have they had enough?
  if (c.enemyHull <= R.disabledAt) { lines.push('Their ship is dead in space. They signal surrender.'); return 'surrendered'; }
  if (c.enemyHull < e.breakAt) {
    const nerve = (e.breakAt - c.enemyHull) / 100 + (1 - c.enemyGuns / Math.max(1, c.enemyGunsMax)) * 0.3 - (e.morale - 50) / 200;
    if (rng.next() < nerve) {
      if (c.enemyDrive < 40 && !covering(c)) { lines.push('They try to run on a broken drive, and give up.'); return 'surrendered'; }
      lines.push('They\'ve had enough: they break off and run.');
      return 'won';
    }
  }
  return null;
}

// One transient record per exchange. Never serialize artwork, replay seeds or ship
// references. A result keeps the ship that fought even after command passes.
const exchanges = new WeakMap();
export function lastExchange(contact) {
  return exchanges.get(contact);
}

export function combatRound(s, tactic) {
  const c = s.pendingCombat;
  if (!c || c.over) return { ok: false, message: 'No fight on.' };
  if (!Object.hasOwn(combatActions, tactic)) return { ok: false, message: 'Unknown tactic.' };
  if(c.raid&&tactic==='run')return finish(s,'fled',['You leave the convoy lane.']);
  if(c.boarding)return s.say('Board or withdraw from the transport.',false);
  const wing = Sorties.wingSupport(s);
  let plan = battlePlan(s, wing);
  const view = combatView(s, wing, plan);
  const opt = view.tactics.find((t) => t.id === tactic);
  if (!opt || opt.disabled) return { ok: false, message: opt?.disabled ?? 'This hull has no drone bay.' };
  if(c.raid)openFire(s,c);
  const me = view.me;
  const { rng } = s;
  const lines = [];
  const e = ENEMIES[c.enemy];
  const plot = opt.projection;
  const incomingGuns = c.stopped?0:c.enemyGuns;
  const escortLive=covering(c);
  const exchange = { round:c.round, contact:c, ship:s.ship, enemyBefore:c.enemyHull,escortBefore:c.escort?.enemyHull,
    fired:false, incoming:false, received:0, system:null };
  exchanges.set(c, exchange);
  if (plot) {
    plan = applyProjection(plan, plot);
    commitMotion(c, plot);
    plot.ships[0].fired = opt.hit !== null;
    plot.wing = view.wing.filter(w => w.status === 'out');
    plot.tactic = tactic;
    s.tacticalPlayback = plot;
    const lead = plot.ships[0];
    lines.push(`Separation ${lead.distance} · ${lead.range} range.${opt.masked ? ' Guns outside arc.' : ''}`);
  } else {
    if (tactic === 'close') c.range = 'close';
    if (tactic === 'standoff') c.range = 'long';
  }
  Sorties.spendSortieRound(wing, lines);

  if (Object.hasOwn(droneTasks, tactic)) spendStore(s.ship, 'drones');
  if (opt.usesMissile) spendStore(s.ship, 'missiles');

  // Your move.
  if (tactic === 'decoy') {
    spendStore(s.ship, 'decoys');
    lines.push('A decoy draws guided fire away from the flagship.');
  } else if (tactic === 'drone-screen') {
    lines.push('Screening drones fan out around the hull.');
  } else if (tactic === 'drone-repair') {
    const restored = s.ship.repairCompartments(6, repairTargets(s.ship));
    lines.push('Repair drones patch ' + restored + ' points of system damage.');
  } else if (tactic === 'run') {
    train(s, combatCrew(s, 'navigation', wing), 'navigation', 2);
    if (rng.int(1, 100) <= opt.chance) { lines.push(s.delegatedCombat ? `${me.pilotName} breaks contact with the formation.` : `${me.pilotName} breaks contact. You're clear.`); return finish(s, 'fled', lines); }
    lines.push(`${me.pilotName} tries to break off, but they stay on you.`);
  } else if (tactic === 'hail') {
    if(rng.int(1,100)<=opt.chance){
      if(aimEscort(c)){
        c.escort.yielded=true;
        lines.push('The escort accepts terms and withdraws.');
      }else{
        lines.push(me.commandName+' secures a surrender. Drives cold, guns down.');
        if(!covering(c))return finish(s,'surrendered',lines);
        c.stopped=true;c.aim='escort';
      }
    }else lines.push(me.commandName+' demands they stand down. The answer is a burst of fire.');
  } else if (opt.hit !== null) {
    exchange.fired = true;
    if (rng.int(1, 100) <= opt.hit) {
      const damage = Math.round(rollRange(rng, opt.damage));
      const weapon = playerWeapon(me, tactic, c.range);
      const escortHit=aimEscort(c);
      hitEnemy(c, damage, tactic, weapon);
      if (weapon === weapons.pulse) lines.push('Disruption hit their weapons and drive systems.');
      if(escortHit)lines.push('Escort hit · hull '+c.escort.enemyHull+' · guns '+c.escort.enemyGuns+' · drive '+c.escort.enemyDrive+'%.');
      else if (tactic === 'guns') lines.push(`Hit on their weapons: their guns drop to ${c.enemyGuns}.`);
      else if (tactic === 'drive') lines.push(`Hit on their drive: ${c.enemyDrive}% left.`);
      else if (tactic === 'drone-strike') lines.push(`Strike drones hit for ${damage}. Their hull ${c.enemyHull}%.`);
      else lines.push(`${me.gunnerName} hits: ${damage} damage. Their hull ${c.enemyHull}%.`);
    } else lines.push(tactic === 'drone-strike' ? 'Strike drones miss their pass.' : `${me.gunnerName} misses.`);
    train(s, combatCrew(s, 'tactical', wing), 'tactical', 1);
  }
  formationActions(s, c, plan, wing, lines);
  if (!c.stopped&&c.enemyHull > R.disabledAt) Sorties.wingAttack(s, c, tactic, opt.wingShots, lines);

  if (plot) plot.enemyLoss = exchange.enemyBefore - c.enemyHull;
  if(escortLive&&!covering(c))lines.push('Escort out of action. The approach is clear.');
  if(covering(c)&&!c.stopped&&c.enemyHull>0&&(c.enemyDrive<=PURSUIT.stop||c.enemyHull<=R.disabledAt)){
    c.stopped=true;c.aim='escort';
    lines.push('Transport stopped. The escort is blocking the airlock.');
  }
  const early = !plot && enemyBreaks(c,e,rng,lines);
  if (early) return finish(s, early, lines);
  if(covering(c)){
    escortRound(s,c,plan,me,tactic,lines,exchange);
    if(s.ship.integrity<=R.beatenAt)return finish(s,'beaten',lines);
  }

  // A committed tactical salvo is already in flight when weapons are disabled.
  if (plot ? incomingGuns > 0 : !c.stopped&&c.enemyGuns > 0) {
    if (plot) plot.incoming = true;
    const target = plan.target;
    exchange.incoming = true;
    exchange.ship = target.view.ship;
    if (plan.guard) s.stats.escortScreens = (s.stats.escortScreens ?? 0) + 1;
    const fleetTarget = target.id !== 'flagship';
    const ship = target.view.ship;
    const side = fleetTarget ? mine(target.view, wing, target.id) : me;
    const weapon = enemyWeapon(c, plot ? plot.ships.find(r => r.id === target.id).range : c.range);
    const stance = fleetTarget ? target.action : tactic;
    const hit = opt.incoming;
    if (rng.int(1, 100) <= hit) {
      const damageOdds = fleetTarget && !plot ? theirDamage(s, c, side, tactic, weapon) : opt.incomingDamage;
      const dmg = Math.max(1, Math.round(rollRange(rng, damageOdds)));
      const breach = ship.integrity - dmg <= BREAKUP_HULL;
      const dealt = ship.applyDamage(breach ? ship.integrity : dmg);
      exchange.received += dealt;
      if (plot) plot.friendlyLoss = dealt;
      let where = '';
      if (rng.next() < (weapon === weapons.pulse ? 0.85 : R.compartmentHitChance)) {
        const targets = side.poweredPlates && side.plating === 'reactive' ? [...Object.keys(PART_NAMES)] : ['weaponsBay', 'engines', 'sensors'];
        const key = rng.pick(targets.filter((k) => typeof ship.compartments[k] === 'number'));
        if (key) {
          const isolated = weapon === weapons.pulse && ship.design?.bridge === 'isolated' && ship.compartments.bridge >= 50;
          const multiplier = weapon === weapons.pulse ? 1.6 : 0.6;
          const d = ship.applyCompartmentDamage(key, Math.round(dmg * multiplier * (isolated ? 0.5 : 1)));
          if (d) exchange.system = { name:PART_NAMES[key], loss:d };
          where = ` The ${PART_NAMES[key]} takes ${d}.${isolated ? ' The isolated panels limited the surge.' : ''}`;
        }
      }
      if (dmg > R.injuryOver && rng.next() < R.injuryChance) {
        const who = rng.pick(target.view.activeCrew().filter((x) => !x.isFounder && !wing.away.has(x))) ?? null;
        if (who) {
          const protectedCrew = fleetTarget ? null : shieldCrewMember(s, who);
          if (protectedCrew) where += ` ${protectedCrew}`;
          else {
            const days = s.injureCrew(who, rng.int(2, 5));
            if(days)c.launchStores?.find(row=>row.id===target.id)?.injuries.push(who.name);
            if (days) where += ` ${who.name} is hurt (${days} days).`;
          }
        }
      }
      lines.push(fleetTarget || s.delegatedCombat ? ship.name + ' takes incoming fire: hull −' + dealt + '.' + where : `They hit you: hull -${dealt}.${where}`);
      if (breach) lines.push(ship.name + ' breaks apart. Escape pods away.');
      else if ((fleetTarget || s.delegatedCombat) && ship.integrity <= R.beatenAt) lines.push(ship.name + ' is disabled and drops out of the fight.');
      if (stance === 'evade' && !fleetTarget) train(s, combatCrew(s, 'navigation', wing), 'navigation', 1);
    } else lines.push(fleetTarget ? 'Incoming fire misses ' + ship.name + '.' : stance === 'evade' ? `${me.pilotName} slips everything they throw.` : 'Their fire goes wide.');
  } else lines.push('Their guns are silent.');
  Sorties.wingExposure(s, c, wing, lines);

  if (s.ship.integrity <= R.beatenAt) { if (s.ship.integrity) lines.push('The ship is disabled. You signal surrender.'); return finish(s, 'beaten', lines); }
  const late = plot && enemyBreaks(c,e,rng,lines);
  if (late) return finish(s, late, lines);
  c.round += 1;
  if (c.round > (s.delegatedCombat?.rounds ?? R.maxRounds)) { lines.push('Both sides pull apart, too hurt or too tired to go on.'); return finish(s, 'drawn', lines); }
  c.lines = [...lines];
  return { ok: true, message: lines.join(' '), over: false };
}

// ------------------------------------------------------------ the end

const OUTCOME_TEXT = {
  won: 'They broke and ran.',
  surrendered: 'They surrendered.',
  fled: 'You got away.',
  beaten: 'You lost the fight.',
  drawn: 'Nobody won.'
};

function rewards(s, c, outcome) {
  const e = ENEMIES[c.enemy];
  const pick = outcome === 'won' ? e.win : outcome === 'surrendered' ? e.surrender : outcome === 'fled' ? e.fled : outcome === 'beaten' ? e.lose : null;
  if (!pick) return {};
  const fx = { ...pick };
  if (fx.cash === 'bounty') fx.cash = c.stakes.bounty;
  else if (fx.cash === 'bounty+') fx.cash = Math.round(c.stakes.bounty * 1.4);
  else if (fx.cash === 'plunder') fx.cash = c.stakes.plunder;
  else if (fx.cash === 'plunder+') fx.cash = Math.round(c.stakes.plunder * 1.2);
  if (fx.cashShare) {
    fx.cash = -Math.round(Math.min(fx.cashMax ?? Infinity, Math.max(0, s.company.cash) * fx.cashShare));
    delete fx.cashShare; delete fx.cashMax;
    if (!fx.cash) delete fx.cash;
  }
  return fx;
}

export function convoyQuote(s,team,mode='stun'){
  const c=s.pendingCombat;
  if(!c?.boarding||!raidTarget(s,c))return {blocker:'No transport ready to board.'};
  const record={boarding:disabledCutter(s,c),people:[]};
  const base=boardingQuote(s,record,team??[],mode);
  const q=team==null?boardingQuote(s,record,base.recommended,mode):base;
  if(holdFree(s)<1)q.blocker='No room for the prize.';
  return q;
}

export function boardConvoy(s,team,mode){
  const quote=convoyQuote(s,team??[],mode);
  if(quote.blocker)return s.say(quote.blocker,false);
  const c=s.pendingCombat,lines=[quote.team.map(p=>p.name).join(', ')+' crossed to the transport.'];
  const {saved:secured}=attemptBoarding(s,disabledCutter(s,c),quote,text=>lines.push(text));
  if(secured&&mode==='overcharge'){
    s.changeReputation(-3);
    lines.push('A defender died. Reputation −3.');
  }
  return finish(s,'surrendered',lines,secured);
}

function finish(s, outcome, lines, secured=null) {
  const c = s.pendingCombat;
  Sorties.finishSorties(s, lines);
  if(c.raid&&outcome==='surrendered'&&secured===null){
    c.boarding=true;
    c.control='manual';
    c.lines=lines;
    delete c.plot;
    s.tacticalPlayback=null;
    return {ok:true,over:false,message:'Transport stopped. Choose a boarding party or withdraw.'};
  }
  finishFormation(s, outcome, lines);
  if (s.delegatedCombat) return s.delegatedCombat.settle(c, outcome, lines);
  const street = Street.finish(s,outcome);
  const fx = street&&outcome!=='beaten'?{}:rewards(s, c, outcome);
  // A raider's take on a beaten ship isn't scaled again by difficulty.
  const changes = applyEffects(s, fx, {});
  if(street)changes.push(street);
  if (outcome === 'surrendered' && !c.rescueCase && !c.raid) {
    const wreck = noteDisabledHull(s, c);
    if (wreck) changes.push('Salvage bearing logged for ' + wreck);
  }
  if (c.enemy === 'convoy' && ['won', 'surrendered'].includes(outcome))
    recordRaid(s, s.ship.travelPlan?.to ?? s.ship.location);
  if (c.enemy === 'trade-patrol') {
    const result = resolvePatrol(s, outcome);
    if (result) changes.push(result);
  }
  const hullLost = c.startHull - s.ship.integrity;
  noteJobMoment(s.ship.activeContract, s.day, `Fight with ${c.name}. ${OUTCOME_TEXT[outcome]}${hullLost > 0 ? ` Hull lost ${hullLost} points.` : ''}`, s.company.crew, hullLost >= 7 || outcome === 'beaten' || outcome === 'fled');
  if (hullLost > 0) changes.unshift(`hull -${hullLost} in the fight`);
  s.stats.fights = s.stats.fights ?? { won: 0, surrendered: 0, fled: 0, beaten: 0, drawn: 0 };
  s.stats.fights[outcome] = (s.stats.fights[outcome] ?? 0) + 1;
  onFight(s, c.enemy, outcome);
  const borderResult = s.recordContactBattle?.(c.enemy, outcome);
  if (borderResult) changes.push(borderResult);
  const rescue = c.rescueCase ? s.finishFlagshipCrewRescue(c, outcome) : null;
  if (rescue) changes.push(...rescue.changes);
  const raid=c.raid?resolveRaid(s,c,outcome,secured):null;
  const text = lines.join(' ')+' '+(raid??OUTCOME_TEXT[outcome]);
  if(c.raid&&c.committed)changes.push('Witness drone away. Check Dispatch office before day '+(s.day+1)+'.');
  s.log(`Fight with ${c.name}: ${OUTCOME_TEXT[outcome].toLowerCase()} (${c.round} round${c.round > 1 ? 's' : ''}).`);
  const rounds = `${c.round} round${c.round > 1 ? 's' : ''}`;
  const battleResult = ['won', 'surrendered'].includes(outcome) ? 'success' : outcome === 'fled' || outcome === 'drawn' ? null : 'failure';
  if (c.captainLog?.length) changes.push('Captain · ' + c.captainLog.join(' / '));
  s.lastEventResult = {
    ...(secured&&s.fieldOps.capture?{transport:c.raid}:{}),
    title: c.raid ? 'Convoy raid · '+rounds : rescue ? `Crew rescue · ${rounds}` : `Fight: ${c.name}`,
    ...(rescue?.boarding ? { boardingId: c.rescueCase } : {}),
    choice: c.raid ? (secured?'Cargo secured':outcome==='fled'?'Attack called off':'No prize') : rescue ? (rescue.boarding ? 'Cutter surrendered · boarding available' : 'Rescue failed') : rounds,
    outcome: c.raid ? (secured?'success':outcome==='fled'?null:'failure') : rescue ? null : battleResult,
    text,
    changes
  };
  for(const {view,id,startHull} of battleRoster(s)){
    const {ship}=view,manifest=c.launchStores?.find(r=>r.id===id);
    const usage=['missiles','decoys','drones'].flatMap(k=>{
      const spent=manifest?manifest[k]-stores(ship,k):0;
      return spent>0?[spent+' '+k]:[];
    });
    const injuries=manifest?.injuries??[];
    const condition=ship.integrity<=0?'lost':ship.integrity<=R.beatenAt?'disabled':'hull';
    changes.push(ship.name+' · '+condition+' '+startHull+'% → '+ship.integrity+'%'+
      (usage.length?' · used '+usage.join(', '):'')+(injuries.length?' · injured '+injuries.join(', '):''));
  }
  const from = s.ship.travelPlan?.from ?? s.ship.location;
  const to = s.ship.travelPlan?.to ?? from;
  exchanges.set(s.lastEventResult, exchanges.get(c));
  s.pendingCombat = null;
  const lost = settleBattleLosses(s, ['flagship', ...(c.formation?.members ?? []).map(m => m.id)], from, to);
  changes.push(...lost);
  return { ok: true, message: lost.join(' ') || rescue?.changes[0] || text, over: true, outcome, changes };
}

// Rough worth of starting a fight, for the bot's event choices.
export function estimateFight(s, enemyId, threat) {
  const p = combatParts(s);
  const edge = (p.guns * 0.6 + p.armour * 0.4 + (p.gunner - 50) * 0.5) - threat * 0.75;
  const e = ENEMIES[enemyId];
  const winP = clamp(0.5 + edge / 60, 0.05, 0.95);
  const prize = e.win.cash === 'bounty' ? 800 + threat * 25 : e.win.cash === 'plunder' ? 3000 + s.getCargoCapacity() * 12 : 0;
  const heatCost = (e.win.heat ?? 0) * 150;
  const contract = (e.win.contractAdj ?? 0) * 150;
  const damage = (1 - winP) * 25 + 10;
  const repair = s.getRepairQuote('HULL').costPerPoint ?? 60;
  const cargoAtRisk = (e.lose.goodsShare ?? 0) * holdValueAtCost(s);
  return winP * (prize + contract) - heatCost - damage * repair - (1 - winP) * (1500 + cargoAtRisk);
}

// ----------------------------------------------------------- saves

export function cleanCombat(c) {
  if (!c || !Object.hasOwn(ENEMIES,c.enemy)) return null;
  const raid=c.enemy==='convoy-hauler';
  if(raid&&(typeof c.raid!=='string'||!/^(run|windlass)-\d{1,10}$/.test(c.raid)))return null;
  const num = (v, lo, hi, d) => (Number.isFinite(v) ? clamp(v, lo, hi) : d);
  return {
    ...(raid&&c.escort?{escort:escortState(c.escort),aim:c.aim==='escort'?'escort':'transport',stopped:c.stopped===true}:{}),
    ...(raid?{raid:c.raid,committed:c.committed===true||c.round>1||c.boarding===true,
      boarding:c.boarding===true&&c.enemyHull>0}:{}),
    ...(Array.isArray(c.launchStores)?{launchStores:c.launchStores.filter(r=>typeof r?.id==='string'&&
      /^(flagship|response|FS-\d+)$/.test(r.id)).slice(0,6).map(r=>({id:r.id,
        missiles:Math.floor(num(r.missiles,0,9999,0)),decoys:Math.floor(num(r.decoys,0,9999,0)),
        drones:Math.floor(num(r.drones,0,9999,0)),injuries:Array.isArray(r.injuries)?r.injuries.filter(n=>typeof n==='string'&&n.length<=120).slice(0,8):[]
      }))}:{}),
    enemy: c.enemy,
    name: ENEMIES[c.enemy].name,
    ships: ENEMIES[c.enemy].ships,
    threat: num(c.threat, 0, 100, 50),
    round: Math.round(num(c.round, 1, R.maxRounds, 1)),
    range: c.range === 'close' ? 'close' : 'long',
    enemyHull: round1(num(c.enemyHull, 0, R.enemyHull, R.enemyHull)),
    enemyGuns: Math.round(num(c.enemyGuns, 0, 100, 40)),
    enemyGunsMax: Math.round(num(c.enemyGunsMax, 1, 100, 40)),
    enemyDrive: Math.round(num(c.enemyDrive, 0, 100, 100)),
    startHull: Math.round(num(c.startHull, 0, 100, 100)),
    stakes: { bounty: Math.round(num(c.stakes?.bounty, 0, 1e6, 1500)), plunder: Math.round(num(c.stakes?.plunder, 0, 1e6, 4000)) },
    contractId: c.contractId ?? null,
    ...(c.enemy === 'crew-captors' && Number.isSafeInteger(c.rescueCase) && c.rescueCase > 0 ? { rescueCase: c.rescueCase } : {}),
    lines: (Array.isArray(c.lines) ? c.lines : []).filter((l) => typeof l === 'string').slice(-12),
    over: false,
    ...loadControl(c),
    ...(c.plot ? loadPlot(c.plot, cleanFormation(c.formation)) : {}),
    ...(Array.isArray(c.captainLog) ? { captainLog: c.captainLog.filter(l => typeof l === 'string').slice(-8).map(l => l.slice(0,120)) } : {}),
    ...(c.sorties ? { sorties: Sorties.cleanSorties(c.sorties) } : {}),
    ...(c.formation ? { formation: cleanFormation(c.formation) } : {})
  };
}

export { threatOf };
