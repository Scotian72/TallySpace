// Local, two-dimensional engagement coordinates. One tick is one combat exchange.
import { COMBAT_RULES } from '../data/combat.js';
import { holdUsed } from './Trade.js';
import { battleRoster } from './BattleFormation.js';
import { weaponKind, stores } from './FlightEquipment.js';

export const FIELD = { width: 800, height: 400, close: 250 };
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const rad = Math.PI / 180;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const bearing = (a,b) => Math.atan2(b.y - a.y, b.x - a.x) / rad;
const wrap = a => (a % 360 + 540) % 360 - 180;
const bound = (x,y) => ({ x: clamp(Math.round(x), 32, 768), y: clamp(Math.round(y), 30, 370) });
const finite = n => Number.isFinite(n) && Math.abs(n) < 1e5;
const point = p => p && finite(p.x) && finite(p.y) ? bound(p.x,p.y) : null;
const state = (p, angle) => ({ ...p, vx: 0, vy: 0, angle });
const own = id => id === 'flagship' || /^FS-[1-9]\d{0,6}$/.test(id);
const orders = ['close','standoff','guns','drive','evade','run','hail','hold','decoy','drone-strike','drone-screen','drone-repair'];

function cleanTrack(t) {
  const pos = point(t);
  if (!pos) return null;
  const speed = n => finite(n) ? clamp(Math.round(n), -125, 125) : 0;
  return { ...pos, vx: speed(t.vx), vy: speed(t.vy), angle: finite(t.angle) ? wrap(t.angle) : 0,
    ...(point(t.goal) ? { goal: point(t.goal) } : {}), ...(t.bow === true ? { bow: true } : {}) };
}

export function loadPlot(raw, formation) {
  const enemy = cleanTrack(raw?.enemy);
  if (!enemy || !raw.ships || !cleanTrack(raw.ships.flagship)) return {};
  const ids = ['flagship', ...(formation?.members ?? []).map(m => m.id).filter(own)];
  const ships = {};
  for (const id of ids) {
    const track = cleanTrack(raw.ships[id]);
    if (track) ships[id] = track;
  }
  return { plot: { ships, enemy, selected: ids.includes(raw.selected) ? raw.selected : 'flagship',
    tactic: orders.includes(raw.tactic) ? raw.tactic : 'guns' } };
}

function station(index, role) {
  const y = [200,112,286,56,345][index];
  if (y == null) return state({ x: index < 10 ? 301 : 55, y: 48 + ((index-5)%5)*75 },0);
  return state({ x: index === 0 ? 164 : role === 'cargo' ? 95 : 211, y },0);
}

export function plotOrder(s, action, value, x, y) {
  const c = s.pendingCombat;
  if (!c || s.isOver || c.over || c.boarding || s.delegatedCombat) return { ok:false, message:'No flagship contact.' };
  const roster = battleRoster(s);
  const fail = { ok:false, message:'Choose a valid ship, tactic or course.' };
  if (action === 'open' && !c.plot) {
    const ships = {};
    roster.forEach((r,i) => { ships[r.id] = station(i,r.role); });
    c.plot = { ships, selected: 'flagship', enemy: state({ x: c.range === 'close' ? 396 : 641, y: 169 },180), tactic: 'guns' };
  } else {
    const plot = c.plot;
    if (!plot) return fail;
    roster.forEach((r,i) => { plot.ships[r.id] ??= station(i,r.role); });
    const row = roster.find(r => r.id === value);
    if (action === 'tactic') {
      if (!s.getCombatView().tactics.some(t => t.id === value && !t.disabled)) return fail;
      plot.tactic = value;
    } else if (action === 'select' && row) plot.selected = value;
    else if (action === 'reset') {
      for (const t of Object.values(plot.ships)) { delete t.goal; delete t.bow; }
    } else {
      if (!row || !plot.ships[value] || row.view.ship.integrity <= COMBAT_RULES.beatenAt) return fail;
      const t = plot.ships[value];
      if (action === 'point' && point({x,y})) t.goal = bound(x,y);
      else if (action === 'brake') t.goal = bound(t.x,t.y);
      else if (action === 'auto') { delete t.goal; delete t.bow; }
      else if (action === 'bow') { if (t.bow) delete t.bow; else t.bow = true; }
      else if (action === 'group' && point({x,y})) {
        for (const r of roster) {
          const other = plot.ships[r.id];
          if (other && r.view.ship.integrity > COMBAT_RULES.beatenAt)
            other.goal = bound(other.x + x - t.x, other.y + y - t.y);
        }
      } else return fail;
    }
  }
  c.control = 'manual';
  return { ok:true, message:'Course preview · no time has passed.' };
}

function motion(start, goal, thrust) {
  // Coast on the last velocity. Acceleration, braking and transverse burns share one budget.
  const coast = { x:start.x + start.vx, y:start.y + start.vy };
  const fraction = Math.min(1, thrust / Math.max(1,dist(coast,goal)));
  const vx = start.vx + (goal.x - coast.x)*fraction;
  const vy = start.vy + (goal.y - coast.y)*fraction;
  const limit = Math.min(1, 125 / Math.max(1,Math.hypot(vx,vy)));
  const end = bound(start.x + vx*limit,start.y + vy*limit);
  return { ...end, vx:end.x-start.x, vy:end.y-start.y, angle:start.angle };
}

function line(a,b,d) {
  const scale = d / Math.max(1,dist(a,b));
  return bound(a.x + (b.x-a.x)*scale, a.y + (b.y-a.y)*scale);
}

export function frame(c, plan) {
  const ships = plan.roster.map((row, i) => {
    const { ship } = row.view;
    const start = c.plot.ships[row.id] ?? station(i,row.role);
    const disabled = ship.integrity <= COMBAT_RULES.beatenAt;
    const load = row.id === 'flagship' ? Math.min(1,holdUsed(row.view)/Math.max(1,row.view.getCargoCapacity())) : row.role === 'cargo' ? 0.75 : 0;
    const drive = clamp((ship.compartments.engines ?? 70)/100,0,1);
    const thrust = disabled ? 0 : Math.round(clamp(95*row.view.getSpeed(),55,115)*drive*(1-0.32*load));
    const mount = weaponKind(ship.design?.hardpoints);
    return { id:row.id, role:row.role, name:ship.name, hull:ship.integrity, start, thrust, disabled, mount, missiles: stores(ship, 'missiles'),
      target:row.target, action:row.action, issue:row.issue };
  });
  const focus = ships.find(r => r.id === plan.intended.id);
  const hostile = c.plot.enemy;
  const pursuit = c.enemyHull < 32 ? -180 : dist(hostile,focus.start) > 215 ? 65 : -22;
  const aim = line(hostile,focus.start,pursuit);
  const enemy = motion(hostile,bound(aim.x,aim.y + (c.round % 4 < 2 ? 32 : -32)),c.enemyDrive*0.61);
  return { ships, focus, hostile, enemy, round:c.round, selected:c.plot.selected };
}

function automatic(r, target, tactic, round) {
  const p = r.start;
  if (r.disabled) return p;
  if (r.id === 'flagship') {
    if (tactic === 'close') return line(p,target,Math.min(108,dist(p,target)-102));
    if (tactic === 'run') return line(p,target,-125);
    if (tactic === 'standoff') return line(p,target,clamp(dist(p,target)-395,-105,65));
  }
  if (r.action === 'evade' || (r.id === 'flagship' && tactic === 'evade'))
    return bound(p.x-12, p.y+(round % 4 < 2 ? 45 : -45));
  return p;
}

function intercept(p, asset, enemy) {
  const dx = enemy.x-asset.x, dy = enemy.y-asset.y, d = Math.max(1,dist(asset,enemy));
  const ahead = ((p.x-asset.x)*dx+(p.y-asset.y)*dy)/d;
  const off = Math.abs((p.x-asset.x)*dy-(p.y-asset.y)*dx)/d;
  return ahead >= 8 && ahead <= Math.min(d-5,175) && off <= 62;
}

export function project(f, tactic) {
  const { hostile } = f;
  const enemy = { ...f.enemy };
  const ships = f.ships.map(r => {
    const goal = r.start.goal ?? automatic(r,enemy,tactic,f.round);
    return { ...r, goal, end:motion(r.start,goal,r.thrust) };
  });
  const get = id => ships.find(r => r.id === id);
  const asset = get(f.focus.id);
  for (const r of ships) {
    const cover = r.action === 'screen' && get(r.target);
    if (cover && !r.start.goal) {
      r.goal = line(cover.end,enemy,Math.min(91,dist(cover.end,enemy)*0.52));
      r.end = motion(r.start,r.goal,r.thrust);
    }
    const { start, end } = r;
    const facing = start.bow && dist(start,end) > 1 ? bearing(start,end) : bearing(end,enemy);
    const turn = 12 + r.thrust*0.9;
    end.angle = wrap(start.angle + clamp(wrap(facing-start.angle),-turn,turn));
    r.distance = Math.round(dist(end,enemy));
    r.range = r.distance <= FIELD.close ? 'close' : 'long';
    r.arc = r.mount === 'rail' ? 34 : ['missile','pulse'].includes(r.mount) && r.missiles && r.range === 'long' ? 110 : 58;
    r.offset = Math.round(Math.abs(wrap(bearing(end,enemy)-end.angle)));
    r.bears = r.offset <= r.arc;
    const transverse = Math.abs(end.vx*(enemy.y-end.y)-end.vy*(enemy.x-end.x))/Math.max(1,r.distance);
    r.dodge = Math.min(14,Math.round(transverse/7));
  }
  const guards = ships.filter(r => r.action === 'screen' && r.target === asset.id && intercept(r.end,asset.end,enemy));
  const guard = guards.sort((a,b) => b.hull-a.hull)[0];
  const target = guard ?? asset;
  enemy.angle = bearing(enemy,target.end);
  return { ships, hostile, enemy, intended:asset.id, guard:guard?.id, target:target.id,
    selected: get(f.selected)?.id ?? 'flagship', round:f.round };
}

export function applyProjection(plan, plot) {
  const guard = plan.roster.find(r => r.id === plot.guard) ?? null;
  const target = guard ?? plan.intended;
  const screens = plan.escorts.filter(r => r.action === 'drone-screen' && [target.id,plan.intended.id].includes(r.target));
  return { ...plan, guard, target, screens, plot };
}

export function commitMotion(c, plot) {
  for (const r of plot.ships) c.plot.ships[r.id] = r.end;
  c.plot.enemy = plot.enemy;
  c.range = plot.ships[0].range;
}
