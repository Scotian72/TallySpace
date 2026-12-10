// Renders a GameSession into the page. Buttons carry data-action attributes;
// one delegated listener hands them to main.js, which calls the engine,
// autosaves and re-renders. Nothing here changes game state directly.
import { systems, systemById } from '../data/systems.js';
import { species } from '../data/species.js';
import { CONTRACT_TYPES, MODULES, TRAIT_EFFECTS, DIFFICULTIES } from '../data/rules.js';
import { describeModifierSources, formatEffect } from '../engine/Modifiers.js';
import { REPAIR_LABELS } from '../engine/GameSession.js';
import { avatar, icon, sectorMap, shipSchematic, typeBadge, conditionColor, securityColor, COMPARTMENT_LABELS } from './art.js';

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
export const money = (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString()}`;
const signed = (n) => `${n >= 0 ? '+' : '-'}$${Math.abs(Math.round(n)).toLocaleString()}`;
const pct = (n) => `${Math.round(n)}%`;
const SKILL_SHORT = { command: 'Cmd', navigation: 'Nav', engineering: 'Eng' };
const titleCase = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

function bar(value, { max = 100, color = null, cls = '' } = {}) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  return `<span class="bar ${cls}"><span style="width:${w.toFixed(1)}%;${color ? `background:${color}` : ''}"></span></span>`;
}

function riskTag(risk) {
  const level = risk >= 60 ? 'high' : risk >= 35 ? 'moderate' : 'low';
  return `<span class="tag risk-${level}">Risk ${risk}</span>`;
}

function chanceClass(chance) {
  return chance >= 75 ? 'good' : chance >= 55 ? 'warn' : 'bad';
}

export default class UIController {
  constructor() {
    this.el = (id) => document.getElementById(id);
    this.activeTab = 'bridge';
    this.mapSelection = null;
    this.onAction = () => {};
    this.endModalClosed = false;
    this.modalHtml = '';
  }

  setTitle(text) { this.el('game-title').textContent = text; document.title = `${text} · TallySpace`; }
  setBuild(version) { this.el('build-status').textContent = `TallySpace ${version}`; }
  setStatus(message) { if (message) this.el('status-message').textContent = message; }

  // ------------------------------------------------------------ bindings

  bind(onAction) {
    this.onAction = onAction;
    document.getElementById('tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (btn) this.showTab(btn.dataset.tab);
    });
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target || target.disabled) return;
      if (target.tagName === 'SELECT' || target.tagName === 'INPUT') return;
      e.preventDefault();
      this.dispatch(target.dataset.action, target.dataset.arg, target);
    });
    document.addEventListener('change', (e) => {
      const target = e.target.closest('select[data-action]');
      if (target) this.dispatch(target.dataset.action, target.value, target);
    });
    document.addEventListener('keydown', (e) => {
      const node = e.target.closest?.('[data-travel]');
      if (node && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.selectMapNode(node.dataset.travel); }
      const typing = e.target.closest?.('input,select,textarea');
      const inGame = !document.getElementById('game-shell').hidden;
      const modalOpen = !document.getElementById('modal-root').hidden;
      if (e.key === 'n' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !typing && inGame && !modalOpen) {
        this.dispatch('advance-1');
      }
      // Escape closes result screens (never a decision that needs an answer).
      if (e.key === 'Escape' && inGame && modalOpen) {
        const close = document.querySelector('#modal-root [data-action="dismiss-result"], #modal-root [data-action="dismiss-report"], #modal-root [data-action="close-modal"]');
        if (close) { e.preventDefault(); close.click(); }
      }
      // Keep keyboard focus inside an open dialog.
      if (e.key === 'Tab' && inGame && modalOpen) {
        const focusable = [...document.querySelectorAll('#modal-root button:not([disabled])')];
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!e.target.closest('#modal-root')) { e.preventDefault(); first.focus(); } else if (e.shiftKey && e.target === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
      }
    });
    document.addEventListener('click', (e) => {
      const node = e.target.closest('[data-travel]');
      if (node) this.selectMapNode(node.dataset.travel);
    });
  }

  dispatch(action, arg, target) {
    if (action === 'goto-tab') { this.showTab(arg); return; }
    if (action === 'map-clear') { this.mapSelection = null; this.onAction('render'); return; }
    if (action === 'pay-custom') {
      const input = document.getElementById('pay-extra-amount');
      const raw = (input?.value ?? '').trim();
      this.onAction('pay-loan', raw === '' ? 0 : Number(raw));
      return;
    }
    this.onAction(action, arg, target);
  }

  selectMapNode(id) {
    this.mapSelection = id;
    this.onAction('render');
  }

  showTab(name) {
    this.activeTab = name;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === name);
      b.setAttribute('aria-selected', String(b.dataset.tab === name));
    });
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === name));
  }

  // ------------------------------------------------------------- render

  render(s) {
    const m = s.getMetrics();
    this.renderHud(s, m);
    this.renderAlerts(m.alerts);
    this.el('contracts-badge').textContent = s.ship.travelPlan ? '–' : String(s.contractBoard.contracts.length);
    this.el('crew-badge').textContent = `${s.activeCrew().length}/${s.company.crew.length}`;
    const blocked = !s.canAdvance();
    this.el('advance-1-day').disabled = blocked;
    this.el('advance-10-days').disabled = blocked;
    this.renderBridge(s, m);
    this.renderContracts(s);
    this.renderShip(s, m);
    this.renderCrew(s, m);
    this.renderFinances(s, m);
    this.renderLog(s);
    this.renderModal(s);
  }

  renderHud(s, m) {
    const { company, ship, loan } = s;
    const dueIn = loan.nextDueDay - s.day;
    const strikes = Array.from({ length: m.strikeLimit }, (_, i) => `<i class="pip ${i < loan.strikes ? 'pip--on' : ''}"></i>`).join('');
    const fuelPct = (ship.fuel / m.fuelCapacity) * 100;
    const avgMorale = Math.round(s.averageMorale());
    const loanCell = loan.balance > 0
      ? `<span class="hud-value">${money(loan.balance)}</span><span class="hud-sub">${money(Math.min(loan.weeklyPayment, loan.balance))} due ${dueIn <= 0 ? 'today' : `in ${dueIn}d`} <span class="pips" title="Missed payments">${strikes}</span></span>`
      : '<span class="hud-value good">PAID OFF</span><span class="hud-sub">The ship is yours</span>';
    this.el('hud').innerHTML = `
      <div class="hud-cell">${icon('day')}<div><span class="hud-label">Day</span><span class="hud-value">${s.day}</span><span class="hud-sub">${esc(DIFFICULTIES[s.difficulty].label)}</span></div></div>
      <div class="hud-cell ${company.cash < 0 ? 'hud-cell--bad' : ''}">${icon('cash')}<div><span class="hud-label">Cash</span><span class="hud-value">${money(company.cash)}</span><span class="hud-sub">${money(-m.dailyBurn)}/day fixed</span></div></div>
      <div class="hud-cell ${loan.strikes ? 'hud-cell--warn' : ''}">${icon('loan')}<div><span class="hud-label">Ship loan</span>${loanCell}</div></div>
      <div class="hud-cell">${icon('rep')}<div><span class="hud-label">Reputation</span><span class="hud-value">${esc(m.reputationTier)}</span>${bar(s.reputation, { color: '#a78bfa' })}</div></div>
      <div class="hud-cell ${fuelPct < 25 ? 'hud-cell--warn' : ''}">${icon('fuel')}<div><span class="hud-label">Fuel</span><span class="hud-value">${ship.fuel}<small>/${m.fuelCapacity}</small></span>${bar(fuelPct, { color: '#38bdf8' })}</div></div>
      <div class="hud-cell ${ship.integrity < 35 ? 'hud-cell--bad' : ''}">${icon('hull')}<div><span class="hud-label">Hull</span><span class="hud-value">${ship.integrity}%</span>${bar(ship.integrity, { color: conditionColor(ship.integrity) })}</div></div>
      <div class="hud-cell">${icon('crew')}<div><span class="hud-label">Crew</span><span class="hud-value">${s.activeCrew().length}<small>/${company.crew.length} fit</small></span>${bar(avgMorale, { color: conditionColor(avgMorale) })}</div></div>`;
  }

  renderAlerts(alerts) {
    this.el('alert-banners').innerHTML = alerts.map((a) => `<div class="alert alert--${a.level}">${icon(a.level === 'info' ? 'injury' : 'warning')}<span>${esc(a.message)}</span></div>`).join('');
  }

  // ------------------------------------------------------------- bridge

  renderBridge(s, m) {
    const { ship } = s;
    const docked = !ship.travelPlan;
    const here = s.currentSystem;
    const canTravelTo = docked && !s.isOver && !s.pendingEvent ? here.connectedSystems : [];
    if (this.mapSelection && !canTravelTo.includes(this.mapSelection)) this.mapSelection = null;
    const progress = ship.travelPlan ? (ship.travelPlan.totalDays - ship.travelPlan.daysRemaining + 0.5) / ship.travelPlan.totalDays : 0;
    const map = sectorMap({ systems, systemById, ship, progress, canTravelTo, highlight: this.mapSelection });

    let travelPanel = '';
    if (this.mapSelection) {
      const to = systemById[this.mapSelection];
      const days = s.getVoyageDays(s.laneDays(here, to));
      const fuel = s.getVoyageFuel(days);
      const blocker = ship.activeContract ? 'On a contract.' : s.getLaunchBlocker(fuel);
      travelPanel = `<div class="map-travel">
        <div><strong>${esc(to.name)}</strong> <span class="subtext">security ${to.security} · fuel $${to.fuelPrice} · dock $${to.dockFee}/day${to.yard ? ' · shipyard' : ''}</span>
        <p class="map-travel__desc">${esc(to.description)}</p>
        <p>Empty run: ${days} day(s), about ${fuel} fuel, ${money(s.dailyWages * days)} in wages. No pay.</p></div>
        <div class="map-travel__btns"><button type="button" class="btn-primary" data-action="travel" data-arg="${to.id}" ${blocker ? 'disabled' : ''}>Fly to ${esc(to.short)}</button>
        <button type="button" class="btn-ghost" data-action="map-clear">Cancel</button>${blocker ? `<p class="warning">${esc(blocker)}</p>` : ''}</div>
      </div>`;
    }

    let voyage;
    if (ship.travelPlan) {
      const plan = ship.travelPlan;
      const c = ship.activeContract;
      const chance = c ? s.getSuccessChance(c) : null;
      voyage = `<div class="card voyage">
        <div class="voyage-head">${icon('route')}<div><h3>${esc(m.headline)}</h3><p class="subtext">${esc(m.eta)} · burning ${m.dailyFuelBurn} fuel/day · ${esc(ship.operationMode)} mode</p></div></div>
        <div class="progress"><span style="width:${m.progressPercent.toFixed(0)}%"></span></div>
        <p class="voyage-days">Day ${plan.totalDays - plan.daysRemaining} of ${plan.totalDays}</p>
        ${c ? `<div class="voyage-contract">${typeBadge(c.type)} <span>${esc(c.description)}</span>
          <div class="kv"><span>Pays on arrival</span><strong>${money(s.getContractPayout(c) - (c.advance ?? 0))}</strong></div>
          <div class="kv"><span>Current odds</span><strong class="${chanceClass(chance)}">${chance}%</strong></div></div>` : '<p class="subtext">No contract: an empty run.</p>'}
      </div>`;
    } else {
      const jobs = s.contractBoard.contracts.length;
      voyage = `<div class="card voyage">
        <div class="voyage-head">${icon('ship')}<div><h3>Docked at ${esc(here.name)}</h3><p class="subtext">Security ${here.security} · fuel $${here.fuelPrice}/unit · dock fee $${here.dockFee}/day${here.yard ? ' · shipyard' : ''}</p></div></div>
        <p>${esc(here.description)}</p>
        <div class="quick">
          <button type="button" class="btn-primary" data-action="goto-tab" data-arg="contracts">${jobs} contract${jobs === 1 ? '' : 's'} posted ▸</button>
          <button type="button" data-action="refuel" ${ship.fuel >= m.fuelCapacity || s.isOver ? 'disabled' : ''}>Refuel (${money((m.fuelCapacity - ship.fuel) * here.fuelPrice)})</button>
          <button type="button" data-action="repair" data-arg="HULL" ${m.repairQuotes.HULL.damage === 0 || s.isOver ? 'disabled' : ''}>Patch hull (${money(m.repairQuotes.HULL.fullCost)})</button>
          <button type="button" data-action="rest" ${s.isOver || s.lastRestDay === s.day ? 'disabled' : ''} title="${s.lastRestDay === s.day ? 'Already had shore leave today' : 'Once a day'}">Shore leave (${money(m.restCost)})</button>
        </div>
        <p class="subtext">Click a connected system on the map to fly there without a contract.</p>
      </div>`;
    }

    const recent = s.company.eventLog.slice(0, 8).map((line) => `<li>${esc(line)}</li>`).join('');
    this.el('panel-bridge').innerHTML = `
      <div class="bridge">
        <div class="bridge-map panel">
          ${map}
          ${travelPanel}
          <div class="map-legend"><span><i style="background:${securityColor(90)}"></i>safe</span><span><i style="background:${securityColor(50)}"></i>contested</span><span><i style="background:${securityColor(35)}"></i>risky</span><span><i style="background:${securityColor(10)}"></i>lawless</span><span><i class="legend-yard"></i>shipyard</span></div>
        </div>
        <div class="bridge-side">
          ${voyage}
          <div class="card ship-mini">
            <div class="ship-mini__head"><strong>${esc(ship.name)}</strong><span class="subtext">${esc(ship.hullClass ?? '')}</span></div>
            ${shipSchematic(ship)}
            <button type="button" class="btn-ghost" data-action="goto-tab" data-arg="ship">Ship details ▸</button>
          </div>
          <div class="card recent"><h3>Recent log</h3><ul class="log-mini">${recent}</ul></div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------- contracts

  renderContracts(s) {
    const { ship } = s;
    if (ship.travelPlan) {
      this.el('panel-contracts').innerHTML = `<div class="panel"><h2>Contract Board</h2><p class="subtext">You're in transit. The board for ${esc(systemById[ship.travelPlan.to].name)} opens when you dock.</p></div>`;
      return;
    }
    const quotes = s.contractBoard.contracts.map((c) => ({ c, q: s.getContractQuote(c) }));
    const cards = quotes.map(({ c, q }) => {
      const rules = CONTRACT_TYPES[c.type];
      const net = q.expected - q.wages - q.fuelCost;
      const reqs = Object.entries(c.requires ?? {}).map(([k, v]) => {
        const ok = (ship.compartments[k] ?? 100) >= v;
        return `<span class="tag ${ok ? '' : 'tag--bad'}">${esc(COMPARTMENT_LABELS[k] ?? k)} ${v}+ (${ship.compartments[k]})</span>`;
      }).join('');
      return `<li class="contract ${q.blocker ? 'contract--blocked' : ''}">
        <div class="contract-head">${typeBadge(c.type)}${c.premium ? '<span class="tag tag--gold">Premium</span>' : ''}${riskTag(c.risk)}<span class="contract-dest">${icon('route')} ${esc(systemById[c.destination].short)}</span></div>
        <p class="contract-desc">${esc(c.description)} <span class="subtext">${esc(rules.blurb)}</span></p>
        <div class="contract-stats">
          <div><span>Pay</span><strong>${money(q.payout)}</strong><small>${money(q.advance)} up front</small></div>
          <div><span>Voyage</span><strong>${q.days} day${q.days === 1 ? '' : 's'}</strong><small>${q.fuel} fuel</small></div>
          <div><span>Odds</span><strong class="${chanceClass(q.chance)}">${q.chance}%</strong><small>${esc(SKILL_SHORT[q.skill] ?? q.skill)}: ${esc(q.actor.split(' ')[0])}</small></div>
          <div><span>Exp. net</span><strong class="${net >= 0 ? 'good' : 'bad'}">${signed(net)}</strong><small>costs ${money(q.wages + q.fuelCost)}</small></div>
        </div>
        ${reqs ? `<div class="contract-reqs">${reqs}</div>` : ''}
        <div class="contract-foot"><span class="subtext">Expires day ${c.expiryDay} · needs ${c.requiredCrewMinimum} fit crew</span>
          <button type="button" class="btn-primary" data-action="accept" data-arg="${esc(c.id)}" ${q.blocker || s.isOver ? 'disabled' : ''}>Accept &amp; launch</button></div>
        ${q.blocker ? `<p class="warning">${esc(q.blocker)}</p>` : ''}
      </li>`;
    }).join('');
    this.el('panel-contracts').innerHTML = `<div class="panel">
      <div class="panel-head"><h2>Contract Board: ${esc(s.currentSystem.name)}</h2><span class="subtext">Mode: ${esc(ship.operationMode)} · reputation ${s.reputation} (${esc(s.getMetrics().reputationTier)})</span></div>
      <p class="subtext">Jobs posted at this station. New ones appear every few days; higher reputation brings more and better-paid work. <em>Expected net</em> weighs the odds against wages and fuel for the trip.</p>
      ${cards ? `<ul class="contracts">${cards}</ul>` : '<p>No jobs posted right now. Wait a day or two, or fly somewhere else.</p>'}
    </div>`;
  }

  // ---------------------------------------------------------------- ship

  renderShip(s, m) {
    const { ship } = s;
    const docked = !ship.travelPlan;
    const here = s.currentSystem;
    const compartments = Object.entries(ship.compartments).sort(([a], [b]) => (a === 'hull' ? -1 : b === 'hull' ? 1 : 0)).map(([k, v]) => `
      <div class="comp-row"><span>${esc(COMPARTMENT_LABELS[k] ?? k)}${['hull', 'engines', 'lifeSupport', 'reactor'].includes(k) ? ' <b title="Critical system">★</b>' : ''}</span>${bar(v, { color: conditionColor(v) })}<span class="comp-val">${v}%</span></div>`).join('');

    const repairBtns = ['HULL', 'CRITICAL', 'ALL'].map((scope) => {
      const q = m.repairQuotes[scope];
      const affordable = Math.min(q.fullCost, q.points * q.costPerPoint);
      const disabled = !docked || q.damage === 0 || q.points === 0 || s.isOver;
      return `<button type="button" data-action="repair" data-arg="${scope}" ${disabled ? 'disabled' : ''} class="${scope === 'ALL' ? 'btn-secondary' : ''}">${REPAIR_LABELS[scope]}<small>${q.damage === 0 ? 'nothing to fix' : `${money(affordable)}${affordable < q.fullCost ? ` of ${money(q.fullCost)}` : ''}`}</small></button>`;
    }).join('');

    const slotsUsed = (ship.modules ?? []).length;
    const modules = Object.entries(MODULES).map(([id, mod]) => {
      const owned = s.hasModule(id);
      const blocker = owned ? null : s.getModuleBlocker(id);
      return `<div class="module ${owned ? 'module--owned' : ''}">
        <div class="module-head">${icon('module')}<strong>${esc(mod.name)}</strong>${owned ? '<span class="tag tag--good">Installed</span>' : `<span class="module-price">${money(mod.price)}</span>`}</div>
        <p>${esc(mod.blurb)}</p>
        ${owned ? '' : `<button type="button" data-action="buy-module" data-arg="${id}" ${blocker || s.isOver ? 'disabled' : ''}>Install</button>${blocker ? `<p class="subtext">${esc(blocker)}</p>` : ''}`}
      </div>`;
    }).join('');

    const sources = describeModifierSources(s).map((row) => `<li><strong>${esc(row.source)}</strong>: ${Object.entries(row.effects).map(([k, v]) => esc(formatEffect(k, v))).join(', ')}</li>`).join('');
    const modeInfo = { LOW: 'Slower, uses 30% less fuel, crew tire less, fewer incidents, 5% less pay.', NORMAL: 'Standard speed, fuel and risk.', HIGH: '20% faster, 10% more pay, but 50% more fuel, 60% more fatigue and more incidents.' };

    this.el('panel-ship').innerHTML = `
      <div class="ship-grid">
        <div class="panel">
          <div class="panel-head"><h2>${esc(ship.name)}</h2><span class="subtext">${esc(ship.registry ?? '')} · ${esc(ship.hullClass ?? '')}</span></div>
          ${shipSchematic(ship)}
          <div class="ship-facts">
            <div><span>Fuel</span><strong>${ship.fuel}/${m.fuelCapacity}</strong></div>
            <div><span>Burn</span><strong>${m.jumpFuelCost} launch + ${m.dailyFuelBurn}/day</strong></div>
            <div><span>Speed</span><strong>×${s.getSpeed().toFixed(2)}</strong></div>
            <div><span>Cargo</span><strong>${s.getCargoCapacity()}</strong></div>
            <div><span>Crew</span><strong>${s.company.crew.length} (min ${ship.minCrew}, max ${ship.maxCrew})</strong></div>
            <div><span>Upgrades</span><strong>${slotsUsed}/${ship.utilitySlots} slots</strong></div>
          </div>
          <label class="mode-select">Operation mode
            <select data-action="set-mode" ${ship.travelPlan ? 'disabled title="Locked in until you dock"' : ''}>${['LOW', 'NORMAL', 'HIGH'].map((mode) => `<option value="${mode}" ${ship.operationMode === mode ? 'selected' : ''}>${mode}</option>`).join('')}</select>
          </label>
          <p class="subtext">${esc(modeInfo[ship.operationMode])}</p>
          <h3>Quirks</h3>
          <div class="tags">${(ship.quirks ?? []).map((q) => `<span class="tag">${esc(q)}</span>`).join('')}</div>
        </div>
        <div class="panel">
          <h2>Systems</h2>
          <div class="comp-list">${compartments}</div>
          <h3>Dockyard ${docked ? `at ${esc(here.short)}` : '<span class="subtext">(dock to use)</span>'}</h3>
          <p class="subtext">Repair rate here: ${money(m.repairQuotes.HULL.costPerPoint)} per point${m.repairQuotes.HULL.engineer ? `, with ${esc(m.repairQuotes.HULL.engineer.name)} supervising` : ''}.</p>
          <div class="controls">
            <button type="button" data-action="refuel" ${!docked || ship.fuel >= m.fuelCapacity || s.isOver ? 'disabled' : ''}>Refuel<small>${money((m.fuelCapacity - ship.fuel) * here.fuelPrice)} at $${here.fuelPrice}/unit</small></button>
            ${repairBtns}
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Shipyard upgrades</h2><span class="subtext">${here.yard && docked ? `${esc(here.short)} has a shipyard.` : 'Sold at New Canaan and Arclight Yard.'} ${slotsUsed}/${ship.utilitySlots} slots used.</span></div>
        <div class="modules">${modules}</div>
      </div>
      <div class="panel">
        <h2>Where your bonuses come from</h2>
        <ul class="sources">${sources || '<li class="subtext">No modifiers yet.</li>'}</ul>
      </div>`;
  }

  // ---------------------------------------------------------------- crew

  crewCard(s, c, index) {
    const sp = species[c.species]?.name ?? 'Human';
    const traitTags = c.traits.map((t) => {
      const fx = TRAIT_EFFECTS[t];
      const desc = fx ? Object.entries({ ...fx.ship, ...fx.captain, ...fx.self }).map(([k, v]) => formatEffect(k, v)).join(', ') + (fx.captain ? ' (as captain)' : '') : 'Flavor only';
      return `<span class="tag ${fx ? 'tag--trait' : ''}" title="${esc(desc)}">${esc(t)}</span>`;
    }).join('');
    const status = c.injuredDays > 0 ? `<span class="tag tag--bad">${icon('injury')} Injured ${c.injuredDays}d</span>` : c.fatigue >= 80 ? '<span class="tag tag--warn">Exhausted</span>' : c.morale <= 20 && !c.isFounder ? '<span class="tag tag--bad">Might quit</span>' : '';
    const docked = !s.ship.travelPlan;
    return `<li class="crew-card ${c.isCaptain ? 'crew-card--captain' : ''}">
      <div class="crew-portrait">${avatar(c, 72)}</div>
      <div class="crew-body">
        <div class="crew-name"><strong>${esc(c.name)}</strong>${c.isFounder ? '<span class="tag tag--gold">Founder</span>' : ''}${c.isCaptain ? '<span class="tag tag--captain">Captain</span>' : ''}${status}</div>
        <p class="subtext">${esc(sp)} · ${esc(c.archetype)} · ${esc(c.rolePreference)} · Lv ${c.level} · ${c.wage ? `${money(c.wage)}/day` : 'no wage (owner)'}</p>
        <div class="skills"><span>CMD <b>${c.attributes.command}</b></span><span>NAV <b>${c.attributes.navigation}</b></span><span>ENG <b>${c.attributes.engineering}</b></span></div>
        <div class="crew-bars">
          <label>Morale ${c.morale}</label>${bar(c.morale, { color: conditionColor(c.morale) })}
          <label>Fatigue ${c.fatigue}</label>${bar(c.fatigue, { color: c.fatigue >= 70 ? 'var(--bad)' : c.fatigue >= 45 ? 'var(--warn)' : 'var(--good)' })}
          <label>Loyalty ${c.loyalty}</label>${bar(c.loyalty, { color: '#60a5fa' })}
        </div>
        <div class="tags">${traitTags}</div>
        ${c.personalHistory ? `<p class="crew-history">${esc(c.personalHistory)}</p>` : ''}
        <div class="crew-actions">
          ${c.isCaptain ? '' : `<button type="button" data-action="captain" data-arg="${index}" ${s.isOver || !c.isFit ? 'disabled' : ''}>Make captain</button>`}
          ${c.isFounder ? '' : `<button type="button" class="btn-ghost btn-ghost--danger" data-action="dismiss" data-arg="${index}" ${s.isOver || !docked ? 'disabled' : ''} title="${docked ? `Severance: ${money(c.wage * 3)}` : 'Dock first'}">Let go</button>`}
        </div>
      </div>
    </li>`;
  }

  renderCrew(s, m) {
    const { company, ship } = s;
    const docked = !ship.travelPlan;
    const crew = company.crew.map((c, i) => this.crewCard(s, c, i)).join('');
    const full = company.crew.length >= ship.maxCrew;
    const recruits = company.availableCrew.map((c, i) => `<li class="recruit">
      ${avatar(c, 56)}
      <div class="crew-body">
        <div class="crew-name"><strong>${esc(c.name)}</strong></div>
        <p class="subtext">${esc(species[c.species]?.name ?? 'Human')} · ${esc(c.archetype)} · ${esc(c.rolePreference)}</p>
        <div class="skills"><span>CMD <b>${c.attributes.command}</b></span><span>NAV <b>${c.attributes.navigation}</b></span><span>ENG <b>${c.attributes.engineering}</b></span></div>
        <div class="tags">${c.traits.map((t) => `<span class="tag ${TRAIT_EFFECTS[t] ? 'tag--trait' : ''}">${esc(t)}</span>`).join('')}</div>
      </div>
      <button type="button" data-action="hire" data-arg="${i}" ${full || !docked || s.isOver || company.cash < c.wage ? 'disabled' : ''}>Hire<small>${money(c.wage)}/day</small></button>
    </li>`).join('');
    this.el('panel-crew').innerHTML = `
      <div class="panel">
        <div class="panel-head"><h2>Crew</h2>
          <div class="controls"><span class="subtext">Payroll ${money(s.dailyWages)}/day · avg fatigue ${Math.round(s.averageFatigue())}</span>
          <button type="button" data-action="rest" ${!docked || s.isOver || s.lastRestDay === s.day ? 'disabled' : ''}>Shore leave<small>${money(m.restCost)}</small></button></div></div>
        <ul class="crew-list">${crew}</ul>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Recruits at ${esc(systemById[s.recruitSystem ?? ship.location]?.short ?? s.currentSystem.short)}</h2><span class="subtext">${docked ? `Bunks ${company.crew.length}/${ship.maxCrew} · signing bonus is one day's wage · new faces every 5 days` : 'In transit: dock to hire. The next station has its own recruits.'}</span></div>
        <ul class="recruits">${recruits || '<li class="subtext">Nobody looking for work right now.</li>'}</ul>
      </div>`;
  }

  // ------------------------------------------------------------ finances

  renderFinances(s, m) {
    const { loan, company } = s;
    const paidPct = ((loan.principal - loan.balance) / loan.principal) * 100;
    const dueIn = loan.nextDueDay - s.day;
    // Keep two loan payments and a week of wages back before paying extra.
    const reserve = loan.weeklyPayment * 2 + s.dailyWages * 7;
    const spare = Math.max(0, Math.floor((company.cash - reserve) / 1000) * 1000);
    const canPay = loan.balance > 0 && company.cash > 0 && !s.isOver;
    const rows = [];
    for (let d = s.day; d > Math.max(0, s.day - 10); d -= 1) {
      const r = s.ledger[d];
      if (!r) continue;
      const spend = r.wages + r.fuel + r.repair + r.loan + r.fees + r.otherExpense;
      rows.push(`<tr><td>${d}</td><td class="good">${r.income ? money(r.income) : '-'}</td><td>${money(r.wages)}</td><td>${r.fuel ? money(r.fuel) : '-'}</td><td>${r.repair ? money(r.repair) : '-'}</td><td>${r.loan ? money(r.loan) : '-'}</td><td>${money(r.fees + r.otherExpense)}</td><td class="${r.income - spend >= 0 ? 'good' : 'bad'}">${signed(r.income - spend)}</td></tr>`);
    }
    const career = s.getCareer();
    const st = s.stats;
    this.el('panel-finances').innerHTML = `
      <div class="fin-grid">
        <div class="panel loan-card">
          <div class="panel-head"><h2>${icon('loan')} Ship loan: ${esc(loan.lender)}</h2><span class="subtext">${(loan.apr * 100).toFixed(0)}% APR · 2-year term</span></div>
          <div class="loan-progress">${bar(paidPct, { color: 'var(--good)', cls: 'bar--big' })}<span>${pct(paidPct)} paid</span></div>
          <div class="kv-grid">
            <div class="kv"><span>Balance</span><strong>${money(loan.balance)}</strong></div>
            <div class="kv"><span>Borrowed</span><strong>${money(loan.principal)}</strong></div>
            <div class="kv"><span>Weekly payment</span><strong>${money(loan.weeklyPayment)}</strong></div>
            <div class="kv"><span>Next due</span><strong>${loan.balance > 0 ? `day ${loan.nextDueDay} (${dueIn <= 0 ? 'today' : `in ${dueIn}d`})` : '-'}</strong></div>
            <div class="kv"><span>Missed payments</span><strong class="${loan.strikes ? 'bad' : ''}">${loan.strikes}/${m.strikeLimit} strikes</strong></div>
            <div class="kv"><span>On-time streak</span><strong>${loan.onTimeStreak}${loan.strikes ? ' (6 clears a strike)' : ''}</strong></div>
            <div class="kv"><span>Weeks left at this rate</span><strong>${Number.isFinite(m.loanWeeksLeft) ? m.loanWeeksLeft : '∞'}</strong></div>
            <div class="kv"><span>Interest paid</span><strong>${money(loan.interestTotal)}</strong></div>
          </div>
          <h3>Pay extra</h3>
          <p class="subtext">Extra payments go straight to the balance and cut future interest. Keep enough for the next payments and payroll.</p>
          <div class="controls">
            ${[5000, 10000, 25000].map((a) => `<button type="button" data-action="pay-loan" data-arg="${a}" ${!canPay || company.cash < a ? 'disabled' : ''}>Pay ${money(a)}</button>`).join('')}
            <button type="button" class="btn-secondary" data-action="pay-loan" data-arg="${spare}" ${!canPay || spare <= 0 ? 'disabled' : ''} title="Everything above two loan payments and a week of wages">Pay ${money(spare)} (spare cash)</button>
            ${loan.balance > 0 && company.cash >= loan.balance ? `<button type="button" class="btn-primary" data-action="pay-loan" data-arg="${Math.ceil(loan.balance)}">Pay it off!</button>` : ''}
          </div>
          <div class="controls"><input id="pay-extra-amount" type="number" min="0" step="1000" placeholder="Custom amount" /><button type="button" data-action="pay-custom" ${!canPay ? 'disabled' : ''}>Pay</button></div>
        </div>
        <div class="panel">
          <h2>Running costs</h2>
          <div class="kv-grid">
            <div class="kv"><span>Crew wages</span><strong>${money(m.dailyWages)}/day</strong></div>
            <div class="kv"><span>Dock fee</span><strong>${s.ship.travelPlan ? 'in transit' : `${money(m.dockFee)}/day`}</strong></div>
            <div class="kv"><span>Loan (per day)</span><strong>${money(m.loanDaily)}/day</strong></div>
            <div class="kv"><span>Fuel in flight</span><strong>${m.dailyFuelBurn} units/day</strong></div>
            <div class="kv"><span>Fixed burn</span><strong class="bad">${money(m.dailyBurn)}/day</strong></div>
            <div class="kv"><span>Overdraft limit</span><strong>${money(-m.creditLimit)}</strong></div>
          </div>
          <h3>Last 10 days</h3>
          <div class="kv-grid">
            <div class="kv"><span>Income</span><strong class="good">${money(m.income10)}</strong></div>
            <div class="kv"><span>Spending</span><strong>${money(m.spend10)}</strong></div>
            <div class="kv"><span>Net</span><strong class="${m.net10 >= 0 ? 'good' : 'bad'}">${signed(m.net10)}</strong></div>
          </div>
          <div class="table-wrap"><table class="ledger"><thead><tr><th>Day</th><th>Income</th><th>Wages</th><th>Fuel</th><th>Repair</th><th>Loan</th><th>Other</th><th>Net</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
        </div>
      </div>
      <div class="fin-grid">
        <div class="panel">
          <h2>Career so far</h2>
          ${st.payoffCareer ? `<p class="subtext">Graded when the loan was paid off (day ${st.payoffCareer.day}): <strong>${esc(st.payoffCareer.grade)} · ${esc(st.payoffCareer.title)}</strong> (${st.payoffCareer.score}). Free-play earnings keep adding to the running total below.</p>` : ''}
          ${this.careerHtml(career)}
        </div>
        <div class="panel">
          <h2>Record</h2>
          <div class="kv-grid">
            <div class="kv"><span>Contracts</span><strong>${st.missionsSucceeded} ✓ · ${st.missionsPartial} ½ · ${st.missionsFailed} ✗</strong></div>
            <div class="kv"><span>Events handled</span><strong>${st.eventsResolved}</strong></div>
            <div class="kv"><span>Jumps flown</span><strong>${st.jumps}</strong></div>
            <div class="kv"><span>Injuries</span><strong>${st.injuries}</strong></div>
            <div class="kv"><span>Crew who quit</span><strong>${st.crewQuit}</strong></div>
            <div class="kv"><span>Peak cash</span><strong>${money(st.peakCash)}</strong></div>
            <div class="kv"><span>Lifetime income</span><strong>${money(st.lifetime.income ?? 0)}</strong></div>
            <div class="kv"><span>Days in the red</span><strong>${st.daysInDebt}</strong></div>
          </div>
          <div class="controls"><button type="button" class="btn-secondary" data-action="export-report">Export game report</button></div>
        </div>
      </div>`;
  }

  careerHtml(career) {
    return `<div class="career">
      <div class="grade grade--${career.grade}"><span>${career.grade}</span><small>${esc(career.title)}</small></div>
      <div class="career-lines">
        ${career.lines.map((l) => `<div class="kv"><span>${esc(l.label)}</span><strong class="${l.value < 0 ? 'bad' : ''}">${l.value >= 0 ? '+' : ''}${l.value}</strong></div>`).join('')}
        ${career.weight !== 1 ? `<div class="kv"><span>Difficulty ×${career.weight}</span><strong></strong></div>` : ''}
        <div class="kv kv--total"><span>Score</span><strong>${career.score}</strong></div>
      </div>
    </div>`;
  }

  // ----------------------------------------------------------------- log

  renderLog(s) {
    const byDay = new Map();
    s.company.eventLog.slice(0, 300).forEach((line) => {
      const match = line.match(/^Day (\d+): (.*)$/);
      const day = match ? match[1] : '?';
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day).push(match ? match[2] : line);
    });
    const html = [...byDay.entries()].map(([day, lines]) => `<li class="log-day"><strong>Day ${esc(day)}</strong><ul>${lines.map((l) => `<li class="${/MISSED|failed|quit|repossessed|closed|bounced|injured/i.test(l) ? 'bad' : /complete|PAID|paid in full|back on duty|Loan payment/i.test(l) ? 'good' : ''}">${esc(l)}</li>`).join('')}</ul></li>`).join('');
    this.el('panel-log').innerHTML = `<div class="panel"><h2>Captain's Log</h2><ul class="log">${html}</ul></div>`;
  }

  // -------------------------------------------------------------- modals

  renderModal(s) {
    const root = this.el('modal-root');
    let html = '';
    if (s.status === 'lost') html = this.endModalClosed ? '' : this.gameOverModal(s);
    else if (s.status === 'won') html = this.victoryModal(s);
    else if (s.pendingEvent) html = this.eventModal(s);
    else if (s.lastEventResult) html = this.resultModal(s.lastEventResult);
    else if (s.pendingReport) html = this.reportModal(s.pendingReport);
    root.hidden = !html;
    // Compare with what we last rendered (not root.innerHTML, which the
    // browser re-serializes) so an open dialog isn't rebuilt on every render.
    if (this.modalHtml !== html) {
      this.modalHtml = html;
      root.innerHTML = html;
      root.querySelector('button:not([disabled])')?.focus({ preventScroll: true });
    }
  }

  eventModal(s) {
    const e = s.pendingEvent;
    const options = e.options.map((o, i) => `<button type="button" class="event-option" data-action="event-choice" data-arg="${i}" ${o.disabledReason ? 'disabled' : ''}>
      <span class="event-option__label">${esc(o.label)}</span>
      ${o.hint && !(o.check && /check$/i.test(o.hint)) ? `<span class="event-option__hint">${esc(o.hint)}</span>` : ''}
      ${o.check ? `<span class="event-option__check">${icon('dice')} ${esc(titleCase(o.check.skill))} check · ${esc(o.check.who)} · <b class="${chanceClass(o.check.chance)}">${o.check.chance}%</b></span>` : ''}
      ${o.disabledReason ? `<span class="event-option__why">${esc(o.disabledReason)}</span>` : ''}
    </button>`).join('');
    return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon(s.ship.travelPlan ? 'route' : 'ship')} Day ${e.day} · ${s.ship.travelPlan ? `en route to ${esc(systemById[s.ship.travelPlan.to].short)}` : `docked at ${esc(s.currentSystem.short)}`}</div>
      <h2 id="modal-title">${esc(e.title)}</h2>
      <p class="modal-text">${esc(e.text)}</p>
      <div class="event-options">${options}</div>
    </div>`;
  }

  resultModal(r) {
    const outcome = r.outcome ? `<span class="outcome outcome--${r.outcome}">${r.outcome === 'success' ? icon('check') : icon('x')} ${r.outcome === 'success' ? 'Success' : 'Failed'}</span>` : '';
    return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${esc(r.title)}</div>
      <h2 id="modal-title">${esc(r.choice)} ${outcome}</h2>
      <p class="modal-text">${esc(r.text)}</p>
      ${r.changes.length ? `<div class="changes">${r.changes.map((c) => `<span class="change ${/^-|-\d| -|injured|delay|grounded/.test(c) ? 'change--bad' : 'change--good'}">${esc(c)}</span>`).join('')}</div>` : ''}
      <div class="modal-actions"><button type="button" class="btn-primary" data-action="dismiss-result">Continue</button></div>
    </div>`;
  }

  reportModal(r) {
    const net = r.income - r.expenses;
    const rows = Object.entries(r.breakdown).filter(([, v]) => v).map(([k, v]) => `<div class="kv"><span>${esc(k === 'otherExpense' ? 'Other (hiring, upgrades, events)' : k === 'fees' ? 'Dock fees' : titleCase(k))}</span><strong>${money(v)}</strong></div>`).join('');
    return `<div class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">Days ${r.fromDay}–${r.toDay}</div>
      <h2 id="modal-title">Quarter ${r.quarter} report</h2>
      <div class="report-grid">
        <div><h3>Money</h3>
          <div class="kv"><span>Income</span><strong class="good">${money(r.income)}</strong></div>
          ${rows}
          <div class="kv kv--total"><span>Net for the quarter</span><strong class="${net >= 0 ? 'good' : 'bad'}">${signed(net)}</strong></div>
          <div class="kv"><span>Cash</span><strong>${money(r.cash.from)} → ${money(r.cash.to)}</strong></div>
          <div class="kv"><span>Loan balance</span><strong>${money(r.loan.from)} → ${money(r.loan.to)}</strong></div></div>
        <div><h3>Operations</h3>
          <div class="kv"><span>Contracts</span><strong>${r.missions.succeeded} ✓ · ${r.missions.partial} ½ · ${r.missions.failed} ✗</strong></div>
          <div class="kv"><span>Reputation</span><strong>${r.reputation.from} → ${r.reputation.to}</strong></div>
          ${r.joined.length ? `<div class="kv"><span>Joined</span><strong>${esc(r.joined.join(', '))}</strong></div>` : ''}
          ${r.left.length ? `<div class="kv"><span>Left</span><strong class="bad">${esc(r.left.join(', '))}</strong></div>` : ''}
        </div>
      </div>
      <div class="modal-actions"><button type="button" class="btn-primary" data-action="dismiss-report">Back to work</button></div>
    </div>`;
  }

  victoryModal(s) {
    return `<div class="modal modal--wide modal--win" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon('star')} Day ${s.loan.paidOffDay}</div>
      <h2 id="modal-title">The ${esc(s.ship.name)} is yours</h2>
      <p class="modal-text">The last payment clears. Somewhere on the New Canaan concourse a loan officer stamps a file closed, and for the first time the ship, every dented plate of it, belongs to ${esc(s.company.name)}.</p>
      ${this.careerHtml(s.getCareer())}
      <div class="modal-actions"><button type="button" class="btn-primary" data-action="free-play">Keep flying</button><button type="button" class="btn-secondary" data-action="new-game">New career</button></div>
    </div>`;
  }

  gameOverModal(s) {
    const headline = s.endReason === 'repossessed' ? 'The bank took the ship' : 'The company is closed';
    return `<div class="modal modal--wide modal--lose" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon('warning')} Day ${s.day}</div>
      <h2 id="modal-title">${headline}</h2>
      <p class="modal-text">${esc(s.lastMessage || s.company.eventLog[0] || '')}</p>
      ${this.careerHtml(s.getCareer())}
      <div class="modal-actions"><button type="button" class="btn-primary" data-action="new-game">Start a new career</button><button type="button" class="btn-secondary" data-action="close-modal">Look around</button><button type="button" class="btn-secondary" data-action="download">Download save</button></div>
    </div>`;
  }

  // -------------------------------------------------- start-up screens

  renderContinueScreen(rootEl, info, { onContinue, onNewGame, onDownload }) {
    const saved = info.savedAt ? new Date(info.savedAt).toLocaleString() : 'unknown time';
    const status = info.status === 'lost' ? ' · company closed' : info.status === 'won' || info.status === 'freeplay' ? ' · ship paid off' : '';
    rootEl.innerHTML = `<section class="panel continue-panel">
      <h2>Welcome back, Captain</h2>
      <div class="save-card">
        <p class="save-card__ship">${esc(info.companyName)}: ${esc(info.shipName)}</p>
        <p>Captain ${esc(info.captainName)} · Day ${esc(info.day)} · ${money(info.cash)}${info.loanBalance != null ? ` · loan ${money(info.loanBalance)}` : ''}${status}</p>
        <p class="subtext">${esc(DIFFICULTIES[info.difficulty]?.label ?? '')} · last saved ${esc(saved)}</p>
      </div>
      <div class="controls">
        <button id="continue-session" type="button" class="btn-primary">Continue</button>
        <button id="download-old-save" type="button" class="btn-secondary">Download save</button>
        <button id="reset-session" type="button" class="btn-ghost btn-ghost--danger">New game</button>
      </div>
    </section>`;
    rootEl.querySelector('#continue-session').addEventListener('click', onContinue);
    rootEl.querySelector('#download-old-save').addEventListener('click', onDownload);
    rootEl.querySelector('#reset-session').addEventListener('click', onNewGame);
  }

  renderLoadError(rootEl, message, { onNewGame, onImport }) {
    rootEl.innerHTML = `<section class="panel continue-panel">
      <h2>Couldn't load your saved game</h2>
      <p class="warning">${esc(message)}</p>
      <p>Your save is still in browser storage until you start a new game. You can also import a save file.</p>
      <div class="controls"><button id="error-import" type="button" class="btn-secondary">Import save file</button><button id="error-new" type="button" class="btn-ghost btn-ghost--danger">Start new game</button></div>
    </section>`;
    rootEl.querySelector('#error-import').addEventListener('click', onImport);
    rootEl.querySelector('#error-new').addEventListener('click', onNewGame);
  }

  renderNotice(rootEl, title, message, buttonLabel, onClick) {
    rootEl.innerHTML = `<section class="panel continue-panel">
      <h2>${esc(title)}</h2>
      <p class="warning">${esc(message)}</p>
      <div class="controls"><button id="notice-action" type="button" class="btn-primary">${esc(buttonLabel)}</button></div>
    </section>`;
    rootEl.querySelector('#notice-action').addEventListener('click', onClick);
  }

  setBotReport(report) {
    const el = this.el('bot-summary');
    el.innerHTML = `
      <div class="kv-grid">
        <div class="kv"><span>Result</span><strong>${esc(report.stopReason)}</strong></div>
        <div class="kv"><span>Days simulated</span><strong>${report.daysCompleted}/${report.daysRequested}</strong></div>
        <div class="kv"><span>Cash</span><strong>${money(report.startCash)} → ${money(report.finalCash)} (low ${money(report.lowestCash)})</strong></div>
        <div class="kv"><span>Loan</span><strong>${money(report.loanBalance)}${report.paidOffDay ? ` (paid off day ${report.paidOffDay})` : ''}</strong></div>
        <div class="kv"><span>Contracts</span><strong>${report.missionsSucceeded} ✓ · ${report.missionsPartial} ½ · ${report.missionsFailed} ✗</strong></div>
        <div class="kv"><span>Events</span><strong>${report.eventsResolved}</strong></div>
        <div class="kv"><span>Upkeep</span><strong>${report.refuelsPerformed} refuels · ${report.repairsPerformed} repairs · ${report.restsPerformed} rests · ${report.modulesBought} upgrades</strong></div>
        <div class="kv"><span>Career</span><strong>${esc(report.grade)} (${report.score})</strong></div>
        <div class="kv"><span>Rule failures</span><strong class="${report.invariantFailures.length ? 'bad' : 'good'}">${esc(report.invariantFailures[0]?.reasons.join(' | ') || 'none')}</strong></div>
      </div>`;
  }
}
