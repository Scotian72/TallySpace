import { COMBAT_RULES } from '../data/combat.js';
import { FIELD } from '../engine/TacticalPlot.js';
import { commandContext, shipPlan } from '../engine/CombatCommand.js';

const teal = '#53ead8', orange = '#ff8668', ice = '#9cbfff', gold = '#ffdb87';
const xy = p => p.x + ' ' + p.y;
const color = (r,p) => r.disabled ? '#838e9b' : r.id === p.selected ? teal : r.role === 'cargo' ? gold : ice;
const fleetNo = (p,r) => String(p.ships.indexOf(r)+1).padStart(2,'0');
const track = (p, id) => p.ships.find(r => r.id === id);
const stars = Array.from({length:140},(_,i) => `<circle cx="${(i*3271+i*i*29)%799}" cy="${(i*i*113+i*61)%399}" r="${i%7 ? .75 : 1.4}" opacity="${.13+(i%5)*.11}"/>`).join('');

function sky() {
  return `<defs>
    <pattern id="tpGrid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#224363" stroke-width="1.3"/><path d="M1 5V1H5" fill="none" stroke="#457691"/></pattern>
    <radialGradient id="tpLight" cx="34%" cy="54%" r="76%"><stop stop-color="#112f46"/><stop offset="1" stop-color="#050d1d"/></radialGradient>
    <linearGradient id="tpBurn"><stop stop-color="#54dafa" stop-opacity="0"/><stop offset="1" stop-color="#d9fcff"/></linearGradient>
  </defs>
  <rect width="800" height="400" fill="url(#tpLight)"/><g fill="#dbf4ff">${stars}</g>
  <rect width="800" height="400" fill="url(#tpGrid)"/>
  <g stroke="#5d8bb1" stroke-opacity=".32" fill="none"><path d="M0 200H800M400 0V400" stroke-dasharray="3 6"/>
  <circle cx="400" cy="200" r="145"/><circle cx="400" cy="200" r="275" stroke-dasharray="8 6"/></g>`;
}

// Original top-down silhouettes, with a central spine, engine bells and inset deck markings.
function hull(kind, ink, integrity=100) {
  const body = kind === 'cargo' ? 'M-21 -9H13L24 -4V4L13 9H-21Z'
    : kind === 'hostile' ? 'M-25 -13L-6 -11L17 -5L27 0L17 5L-6 11L-25 13L-14 0Z'
    : kind === 'flagship' ? 'M-24 -8H-12L-7 -13H4L7 -7L22 -4L29 0L22 4L7 7L4 13H-7L-12 8H-24L-19 0Z'
    : 'M-17 -8L-4 -6L3 -9L21 0L3 9L-4 6L-17 8L-11 0Z';
  return `<g shape-rendering="crispEdges">
    ${integrity>COMBAT_RULES.beatenAt?'<path d="M-37 -6h20v4h-15v-2h-5ZM-37 6h20v-4h-15v2h-5Z" fill="url(#tpBurn)"/>':''}
    <path d="${body}" stroke="${ink}" stroke-width="2" fill="#0d2035"/>
    <path d="M-14 -4H8v2h8v4H8v2h-22Z" fill="${ink}"/>
    <path d="M-16 -7h9v3h-9Zm0 11h9v3h-9ZM2 -4h5v8H2Z" fill="#8293a4"/>
    <path d="M-9 -5h3v10h-3ZM7 -2h6v2H7Z" fill="#fff1bb"/>
    ${kind === 'cargo' ? '<path d="M-15 -8V8M-7 -8V8M1 -8V8M9 -8V8" stroke="#faca71" stroke-width="4"/>' : '<path d="M-7 0H6" stroke="#304868" stroke-width="2"/>'}
    ${integrity<70?'<path d="M-12 -4h7v8h-9v-5h2Z" fill="#151021"/><path d="M-13 -3h4v4h-4Z" fill="#ff7744"/>':''}
    ${integrity<40?'<path d="M-10 -4v-8h3v5h3v4ZM4 4h6v4H4Z" fill="#ffd072"/>':''}</g>`;
}

function silhouette(r, p, replay) {
  const ink = color(r,p), id = r.id, a = r.start, b = r.end;
  const kind = id === 'flagship' ? id : r.role;
  const ship = hull(kind,ink,r.hull);
  const num = fleetNo(p,r);
  const halo = id === p.selected && !replay ? `<circle r="28" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="29 15"/>` : '';
  return `<g transform="translate(${xy(a)})" ${replay ? '' : `data-action="tp-select" data-arg="${id}" class="tp-ship"`}>
    ${replay ? move(a,b) : ''}<circle r="27" fill="transparent"/>${halo}
    <g transform="rotate(${replay ? b.angle : a.angle})">${ship}</g>
    <text x="-27" y="${a.y>350?-18:30}" fill="${ink}">${num}</text></g>`;
}

function move(a,b) {
  return `<animateTransform attributeName="transform" type="translate" from="${xy(a)}" to="${xy(b)}" dur=".86s" fill="freeze"/>`;
}

function wingMarks(wing, p, replay) {
  return wing.filter(w=>w.status==='out').map((craft,i)=>{
    const host = track(p,craft.carrier);
    if (!host) return '';
    const tip = craft.mission === 'intercept' ? 0.64 : 0.13;
    const end = {x:host.end.x+(p.enemy.x-host.end.x)*tip,y:host.end.y+(p.enemy.y-host.end.y)*tip+(i%2?-21:21)};
    const path = `<path d="M${xy(host.end)}L${xy(end)}" stroke="#b6daff" stroke-dasharray="2 6" fill="none"/>`;
    return `${replay ? '' : path}<g transform="translate(${xy(end)})">${replay?move(host.start,end):''}<path d="M-11 -8L13 0L-11 8L-6 0Z" fill="#d6edff" stroke="#60a5fa" stroke-width="2" transform="rotate(${host.end.angle})"/></g>`;
  }).join('');
}

function cone(at, width, distance, ink) {
  const x=distance*Math.cos(width*Math.PI/180), y=distance*Math.sin(width*Math.PI/180);
  return `<path transform="translate(${xy(at)}) rotate(${at.angle})" d="M0 0L${x} ${-y}A${distance} ${distance} 0 ${width>90?1:0} 1 ${x} ${y}Z"
    fill="${ink}" fill-opacity=".09" stroke="${ink}" stroke-opacity=".48" stroke-dasharray="8 5"/>`;
}

function course(a,b,ink) {
  return `<path d="M${xy(a)}L${xy(b)}" stroke="${ink}" stroke-width="2.4" stroke-dasharray="6 5"/>
    <g transform="translate(${xy(b)}) rotate(${b.angle})"><path d="M-12 -10L16 0L-12 10L-6 0Z" fill="${ink}" fill-opacity=".22" stroke="${ink}" stroke-width="2"/></g>`;
}

function scene(p,wing,enemyHull) {
  const selected = track(p,p.selected), foe = p.enemy, target = track(p,p.target), asset = track(p,p.intended);
  const a = selected.start;
  const axis = Math.atan2(foe.y-asset.end.y,foe.x-asset.end.x)*180/Math.PI;
  return `<svg class="tp-map" viewBox="0 0 800 400" aria-label="Battle plot. Select a ship, then set a waypoint." data-action="tp-point" data-arg="${p.selected}">
    ${sky()}
    <circle cx="${a.x+a.vx}" cy="${a.y+a.vy}" r="${selected.thrust}" stroke="${teal}" fill="${teal}" fill-opacity=".07" stroke-dasharray="3 4" stroke-width="2"/>
    ${a.vx || a.vy ? `<path d="M${xy(a)}l${a.vx} ${a.vy}" stroke="#95f4f0" stroke-opacity=".7" stroke-dasharray="2 4" stroke-width="3"/><circle cx="${a.x+a.vx}" cy="${a.y+a.vy}" r="5" stroke="#95f4f0" fill="#132032"/>`:''}
    ${cone(selected.end,selected.arc,Math.min(770,selected.distance+34),teal)}
    ${cone(foe,22,Math.min(760,target.distance),orange)}
    ${p.ships.length>1 ? `<rect transform="translate(${xy(asset.end)}) rotate(${axis})" x="8" y="-62" width="${Math.max(0,Math.min(asset.distance-5,175)-8)}" height="124" rx="5" fill="${gold}" fill-opacity=".06" stroke="${gold}" stroke-dasharray="3 6"/>` : ''}
    <path d="M${xy(foe)}L${xy(target.end)}" stroke="${orange}" stroke-width="2.4" stroke-dasharray="4 7"/>
    ${p.guard ? `<path d="M${xy(target.end)}L${xy(asset.end)}" stroke="${gold}" stroke-width="3"/>` : ''}
    ${p.ships.map(r=>course(r.start,r.end,color(r,p))).join('')}${course(p.hostile,foe,orange)}
    ${p.ships.filter(r=>r.start.goal).map(r=>`<g transform="translate(${xy(r.start.goal)})" fill="none" stroke="${color(r,p)}" stroke-width="2"><circle r="10"/><path d="M-15 0H15M0 -15V15"/></g>`).join('')}
    <g transform="translate(${xy(p.hostile)})"><g transform="rotate(${p.hostile.angle})">${hull('hostile',orange,enemyHull)}</g>
      <text text-anchor="middle" y="${p.hostile.y<50?35:-23}" fill="${orange}">H–1</text></g>
    ${wingMarks(wing,p,false)}
    ${p.ships.filter(r=>r!==selected).concat(selected).map(r=>silhouette(r,p,false)).join('')}
  </svg>`;
}

function tracer(from,to,ink) {
  return `<path d="M${xy(from)}L${xy(to)}" pathLength="1" stroke="${ink}" stroke-width="4" stroke-dasharray=".14 1" opacity="0">
    <animate attributeName="opacity" values="0;1;1;0" dur=".46s" begin=".82s"/>
    <animate attributeName="stroke-dashoffset" from=".14" to="-1" dur=".46s" begin=".82s"/></path>`;
}

function impact(at,loss){
  if(!loss) return '';
  return `<g opacity="0" transform="translate(${xy(at)})" shape-rendering="crispEdges">
    <animate attributeName="opacity" values="0;1;1;0" begin="1.17s" dur=".37s"/>
    <path fill="#f96337" d="M-18 -6h12v-13h8v11h12v10h-6v12h-9v-7h-17Z"/>
    <path fill="#ffdc77" d="M-9 -2h6v-10h5v9h8v6h-8v6h-5v-6h-6Z"/>
    <text y="-20" text-anchor="middle" fill="#fff2bc">−${Math.round(loss)}</text></g>`;
}

// Replay the already resolved movement, including fire on the final exchange.
// Animation never owns or advances the game clock.
export function playTurn(root, p) {
  if (!p || typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelector('.tp-replay,.tp-final')?.remove();
  const box = root.querySelector('.tp-space');
  const result = root.querySelector('.changes');
  if (!box && !result) return;
  const el = document.createElement('div');
  el.className = box ? 'tp-replay' : 'tp-final';
  el.setAttribute('aria-hidden','true');
  el.innerHTML = `<svg viewBox="0 0 800 400">${sky()}
    <g>${move(p.hostile,p.enemy)}<g transform="rotate(${p.enemy.angle})">${hull('hostile',orange)}</g></g>
    ${p.ships.map(r=>silhouette(r,p,true)).join('')}${wingMarks(p.wing,p,true)}
    ${p.ships.filter(r=>r.fired).map(r=>tracer(r.end,p.enemy,teal)).join('')}
    ${p.incoming?tracer(p.enemy,track(p,p.target).end,orange):''}
    ${impact(p.enemy,p.enemyLoss)}${impact(track(p,p.target).end,p.friendlyLoss)}
    <text x="20" y="30" fill="#d7eaff">ROUND ${p.round} / EXECUTION</text></svg>`;
  if (box) { box.append(el); setTimeout(()=>el.remove(),1550); }
  else result.before(el);
}

const btn = (action, id, label, cls='') => `<button type="button" class="${cls}" data-action="tp-${action}" data-arg="${id}">${label}</button>`;
function memberOrder(v,r,esc) {
  const ship=v.battle?.ships.find(s=>s.id===r.id);
  if (!ship || r.id==='flagship') return '';
  const options = ship.options.flatMap(o=>o.targeted ? o.targets.filter(t=>o.id!=='screen'||t.id!==ship.id)
    .map(t=>({id:o.id+'|'+t.id, label:o.label+' · '+t.name, issue:o.blocker||t.issue}))
    : [{id:o.id,label:o.label,issue:o.blocker}]);
  const current=ship.order+(ship.target?'|'+ship.target:'');
  return `<label>Ship order<select data-action="battle-order" data-ship="${r.id}" ${r.disabled?'disabled':''}>
    ${options.map(o=>`<option value="${o.id}" ${o.id===current?'selected':''} ${o.issue?'disabled':''}>${esc(o.label)}${o.issue?' · '+esc(o.issue):''}</option>`).join('')}</select></label>`;
}

export function plotConsole(s,v,sorties,esc,previous) {
  const watching = commandContext(s).mode === 'watch';
  const opt = watching ? shipPlan(s,v).tactic : v.tactics.find(t=>t.id===v.plot.tactic && !t.disabled) ?? v.tactics.find(t=>t.id==='hold');
  const p=opt.projection, r=track(p,p.selected), lead=p.ships[0], intended=track(p,p.intended), target=track(p,p.target);
  const hit = opt.id==='run' && opt.incoming ? Math.min(COMBAT_RULES.enemyHit.max,opt.incoming+10) : opt.incoming;
  const stat = (name,value) => `<div><small>${name}</small><b>${value}</b></div>`;
  return `<section class="tp-layout" aria-label="Tactical plot">
    <div class="tp-nav">
      <div class="tp-head"><strong>${esc(lead.name)} · ${Math.round(lead.hull)}%</strong><span>${lead.distance} u · ${lead.range}</span>
        ${previous && !watching ? `<button type="button" data-action="tp-replay" class="link-btn">↻ Replay ${previous.round}</button>`:''}
        <b>H–1 · ${Math.round(v.enemyHull)}% hull</b></div>
      <div class="tp-space">${scene(p,v.wing,v.enemyHull)}</div>
      <div class="tp-key"><span>◯ Thrust</span><span>▷ Next position</span><span>▧ Screen zone</span><span>┄ Incoming</span></div>
      <div class="tp-roster">${p.ships.map(t=>`<button type="button" data-action="tp-select" data-arg="${t.id}" aria-pressed="${t===r}">
        <span>${fleetNo(p,t)} · ${t.id==='flagship'?'Lead':esc(t.role)}</span><b>${esc(t.name)}</b>
        <small>${Math.round(t.hull)}% · ${t.disabled?'Disabled':t.id==='flagship'?esc(opt.label):esc(t.action)}</small></button>`).join('')}</div>
      <p class="tp-contact" aria-live="polite">${p.guard?`<b>${esc(target.name)} intercepts</b> for ${esc(intended.name)}`:`<b>${esc(target.name)}</b> exposed`} · ${opt.incomingWeapon} · ${hit}% hit${opt.chance!==null?' if unsuccessful':''}${opt.incoming?' · '+opt.incomingDamage.join('–')+' damage':''}</p>
      ${sorties ? `<section class="combat-flight-deck" aria-label="Flight deck"><h3>Flight deck</h3><ul>${sorties}</ul></section>` : ''}
    </div>
    <div class="tp-orders">
      <div class="tp-head"><strong>${fleetNo(p,r)} / ${esc(r.name)}</strong>${btn('reset','','Reset courses')}</div>
      <div class="tp-stats">${stat('Thrust',r.thrust)}${stat('Separation',r.distance)}${stat('Arc',r.bears?'Clear':'Blocked')}${stat('Evasion',(r.dodge?'−':'')+r.dodge+'%')}</div>
      ${r.disabled ? '<p>Disabled. Drifting on last velocity.</p>' : `<p>Tap the map to plot one turn. Follow the arrow to see where you’ll end up.</p>
      ${p.ships.length>1?`<label class="tp-group"><input type="checkbox" data-plot-group> Move whole formation</label>`:''}
      <div class="tp-waypoint"><label>X<input type="number" min="32" max="768" name="plot-x" value="${r.goal.x}"></label>
      <label>Y<input type="number" min="30" max="370" name="plot-y" value="${r.goal.y}"></label>${btn('coords',r.id,'Set course')}</div>
      <div class="tp-buttons">${btn('brake',r.id,'Brake')}${btn('auto',r.id,'Auto helm')}${btn('bow',r.id,r.start.bow?'Face target':'Face course')}</div>
      <small>${r.start.goal?'Manual course':'Auto helm'} · ${r.start.bow?'Bow along course':'Tracking target'} · ±${r.arc}° arc</small>
      ${memberOrder(v,r,esc)}`}
      ${r.issue?`<p class="warning">${esc(r.issue)}</p>`:''}
      ${r.action==='screen' && r.target===p.intended && !p.guard?'<p class="warning">Outside the screen zone. The protected ship may take fire.</p>':''}
      <label>Flagship tactic<select data-action="tp-tactic">${v.tactics.map(t=>`<option value="${t.id}" ${opt.id===t.id?'selected':''} ${t.disabled?'disabled':''}>${esc(t.label)}${t.disabled?' · '+esc(t.disabled):''}</option>`).join('')}</select></label>
      <p class="tp-fire">${opt.masked?'Outside arc · move without firing':opt.hit!==null?`${esc(opt.weapon)} · ${opt.hit}% hit · ${opt.damage.join('–')} power`:opt.chance!==null?`${opt.chance}% chance`:esc(opt.blurb)}
      ${opt.wingShots.length?' + '+opt.wingShots.length+(opt.wingShots.length===1?' fighter pass':' fighter passes'):''}</p>
      ${watching?'<button type="button" class="btn-primary" data-action="contact-control" data-arg="manual|">Take control</button>':`<button class="btn-primary" type="button" data-action="combat" data-arg="${opt.id}">Execute round ${v.round} &nbsp; ▸</button>`}
    </div></section>
    <div class="cm-log">${v.lines.map(line=>`<p>${esc(line)}</p>`).join('')}</div>
    <details><summary>How to plot a turn</summary><p>Map units are relative. Ships coast on their last velocity. The circle shows thrust from that coasting position. A waypoint outside it commands maximum thrust. Brake spends thrust to slow down. Drives and cargo affect acceleration. Close range begins at ${FIELD.close} units.</p>
    <p>The teal sector shows your selected ship’s firing arc. Facing the course can take guns off target. An assigned screen must reach the marked zone between the asset and hostile group. An escort on auto helm heads there itself. Both sides fire on the same exchange. Even disabling the enemy cannot recall a volley already fired.</p>
    <p>Waypoints override the flagship tactic’s movement for one round. Handing off keeps those waypoints. The captain then plots automatically. Press Reset courses to clear all waypoints and restore tracking.</p></details>`;
}

export function plotInput(ui, action, value, element, event) {
  const panel = element.closest('.tp-layout');
  if (action==='coords' || action==='point') {
    let x,y;
    if (action==='point') {
      const pt = new DOMPoint(event.clientX,event.clientY).matrixTransform(element.getScreenCTM().inverse());
      x=pt.x; y=pt.y;
    } else {
      x=panel.querySelector('[name="plot-x"]').valueAsNumber;
      y=panel.querySelector('[name="plot-y"]').valueAsNumber;
    }
    ui.onAction('plot-order',[panel.querySelector('[data-plot-group]')?.checked?'group':'point',value,x,y]);
  } else ui.onAction('plot-order',[action,value]);
}
