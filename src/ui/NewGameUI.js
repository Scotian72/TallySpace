import { captainArchetypes } from '../data/captainArchetypes.js';
import { starterShips } from '../data/starterShips.js';
import { species } from '../data/species.js';
import { DIFFICULTIES, ARCHETYPE_PERKS, COMMAND_STYLES, QUIRK_EFFECTS } from '../data/rules.js';
import { loanPrincipalFor } from '../engine/GameFactory.js';
import { amortizedWeeklyPayment } from '../engine/Loan.js';
import { formatEffect } from '../engine/Modifiers.js';
import { esc, money } from './UIController.js';
import { avatar, shipSchematic } from './art.js';

export default class NewGameUI {
  constructor({ rootEl, candidates, onStart, onImport }) {
    this.rootEl = rootEl;
    this.candidates = candidates;
    this.onStart = onStart;
    this.onImport = onImport;
    this.selectedCompanions = [];
    this.selectedShipId = null;
    this.selectedArchetypeId = null;
    this.commandStyle = 'Measured';
    this.difficulty = 'normal';
  }

  mount() {
    this.rootEl.innerHTML = `<section class="setup">
      <header class="setup-hero">
        <svg viewBox="0 0 24 24" class="brand-mark brand-mark--big" aria-hidden="true"><path d="M12 2l4 7v9l-4 4-4-4V9z" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.2"/><path d="M8 13l-4 3v3l4-1M16 13l4 3v3l-4-1" fill="none" stroke="#38bdf8" stroke-width="1.2"/></svg>
        <div>
          <h1>TallySpace</h1>
          <p class="lead">An old ship, a small crew, and a loan you can't afford. Haul cargo across the Tally Reach, keep your people alive and paid, and own the ship before the bank takes it back.</p>
        </div>
      </header>
      <div class="step panel"><h2><span class="step-num">1</span> Choose your terms</h2><div id="difficulty-cards" class="setup-grid setup-grid--3"></div></div>
      <div class="step panel"><h2><span class="step-num">2</span> Who are you?</h2>
        <div class="setup-row">
          <label>Captain name <input id="captain-name" placeholder="e.g. Rowan Tally" maxlength="40" autocomplete="off" /></label>
          <label>Command style <select id="command-style">${Object.keys(COMMAND_STYLES).map((k) => `<option ${k === this.commandStyle ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        </div>
        <p id="style-preview" class="subtext"></p>
        <h3>Background</h3>
        <div id="arch-cards" class="setup-grid"></div>
      </div>
      <div class="step panel"><h2><span class="step-num">3</span> Choose two companions <span id="companion-count" class="tag"></span></h2><div id="companion-cards" class="setup-grid"></div></div>
      <div class="step panel"><h2><span class="step-num">4</span> Choose your ship</h2><div id="ship-cards" class="setup-grid setup-grid--3"></div></div>
      <div class="setup-go panel">
        <p id="setup-summary" class="setup-summary"></p>
        <div class="controls">
          <button id="start-company" type="button" class="btn-primary btn-big">Sign the loan &amp; start</button>
          ${this.onImport ? '<button id="setup-import" type="button" class="btn-ghost">Import a save file</button>' : ''}
        </div>
        <p id="setup-warning" class="warning"></p>
      </div>
    </section>`;
    this.bind();
    this.render();
  }

  bind() {
    const q = (sel) => this.rootEl.querySelector(sel);
    q('#command-style').addEventListener('change', (e) => { this.commandStyle = e.target.value; this.render(); });
    q('#captain-name').addEventListener('input', () => this.renderSummary());
    q('#setup-import')?.addEventListener('click', () => this.onImport());
    q('#start-company').addEventListener('click', () => {
      const captainName = q('#captain-name').value.trim();
      const missing = [];
      if (!captainName) missing.push('a name');
      if (!this.selectedArchetypeId) missing.push('a background');
      if (this.selectedCompanions.length !== 2) missing.push('two companions');
      if (!this.selectedShipId) missing.push('a ship');
      if (missing.length) {
        q('#setup-warning').textContent = `Still need: ${missing.join(', ')}.`;
        return;
      }
      this.onStart({
        captainName, captainArchetypeId: this.selectedArchetypeId, commandStyle: this.commandStyle,
        selectedCompanionIds: this.selectedCompanions, selectedStarterShipId: this.selectedShipId, difficulty: this.difficulty
      });
    });
  }

  card(className, html, onClick, disabled = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.disabled = disabled;
    b.innerHTML = html;
    b.onclick = onClick;
    return b;
  }

  render() {
    const q = (sel) => this.rootEl.querySelector(sel);

    const dc = q('#difficulty-cards');
    dc.innerHTML = '';
    Object.values(DIFFICULTIES).forEach((d) => {
      dc.appendChild(this.card(`setup-card ${this.difficulty === d.id ? 'selected' : ''}`,
        `<strong>${esc(d.label)}</strong> <span class="tag">${esc(d.tagline)}</span><p>${esc(d.description)}</p>`,
        () => { this.difficulty = d.id; this.render(); }));
    });

    q('#style-preview').textContent = COMMAND_STYLES[this.commandStyle].summary;

    const arch = q('#arch-cards');
    arch.innerHTML = '';
    captainArchetypes.forEach((a) => {
      const perk = ARCHETYPE_PERKS[a.id];
      arch.appendChild(this.card(`setup-card ${this.selectedArchetypeId === a.id ? 'selected' : ''}`,
        `<strong>${esc(a.name)}</strong><p>${esc(a.description)}</p><p class="perk">${esc(perk?.summary ?? '')}</p><p class="subtext">Traits: ${esc(a.traits.join(', '))}</p>`,
        () => { this.selectedArchetypeId = a.id; this.render(); }));
    });

    const cc = q('#companion-cards');
    cc.innerHTML = '';
    this.candidates.forEach((c) => {
      const active = this.selectedCompanions.includes(c.id);
      const disabled = !active && this.selectedCompanions.length >= 2;
      cc.appendChild(this.card(`setup-card setup-card--crew ${active ? 'selected' : ''}`,
        `<div class="setup-crew">${avatar({ ...c, isCaptain: false }, 64)}<div><strong>${esc(c.name)}</strong><p>${esc(species[c.species]?.name ?? c.species)} · ${esc(c.archetype)}</p></div></div>
        <p>${esc(c.rolePreference)} · ${money(c.wage)}/day</p><p class="skills"><span>CMD <b>${c.attributes.command}</b></span><span>NAV <b>${c.attributes.navigation}</b></span><span>ENG <b>${c.attributes.engineering}</b></span></p>
        <p class="subtext">${esc(c.traits.join(', '))}. ${esc(c.backstory)}</p>`,
        () => {
          this.selectedCompanions = active ? this.selectedCompanions.filter((id) => id !== c.id) : [...this.selectedCompanions, c.id];
          this.render();
        }, disabled));
    });
    q('#companion-count').textContent = `${this.selectedCompanions.length}/2`;

    const sc = q('#ship-cards');
    sc.innerHTML = '';
    const d = DIFFICULTIES[this.difficulty];
    starterShips.forEach((s) => {
      const principal = loanPrincipalFor(s, this.difficulty);
      const weekly = amortizedWeeklyPayment(principal, d.apr);
      const preview = { ...s, templateId: s.id, compartments: Object.fromEntries(Object.entries(s.compartments).map(([k, v]) => [k, v.condition])), integrity: s.compartments.hull.condition };
      const quirks = s.quirks.map((qk) => `${qk} (${Object.entries(QUIRK_EFFECTS[qk] ?? {}).map(([k, v]) => formatEffect(k, v)).join(', ')})`);
      sc.appendChild(this.card(`setup-card setup-card--ship ${this.selectedShipId === s.id ? 'selected' : ''}`,
        `${shipSchematic(preview)}<strong>${esc(s.name)}</strong><p>${esc(s.hullClass)}: ${esc(s.description)}</p>
        <div class="ship-terms"><span>Loan <b>${money(principal)}</b></span><span>Weekly <b>${money(weekly)}</b></span><span>Job size <b>×${s.contractScale}</b></span></div>
        <p>Crew ${s.minCrew}–${s.maxCrew} · fuel ${s.fuelCapacity} · ${s.dailyFuel}/day · ${s.utilitySlots} upgrade slots</p>
        <p class="subtext">${esc(quirks.join('; '))}</p>`,
        () => { this.selectedShipId = s.id; this.render(); }));
    });
    this.renderSummary();
  }

  renderSummary() {
    const q = (sel) => this.rootEl.querySelector(sel);
    const d = DIFFICULTIES[this.difficulty];
    const ship = starterShips.find((s) => s.id === this.selectedShipId);
    const name = q('#captain-name').value.trim() || 'You';
    if (!ship) { q('#setup-summary').textContent = `${d.label}: start with ${money(d.startCash)}. Pick a ship to see your loan.`; return; }
    const principal = loanPrincipalFor(ship, this.difficulty);
    q('#setup-summary').innerHTML = `<strong>${esc(name)}</strong> borrows <strong>${money(principal)}</strong> from Canaan Mutual at ${(d.apr * 100).toFixed(0)}% for the <strong>${esc(ship.name)}</strong>: ${money(amortizedWeeklyPayment(principal, d.apr))} a week for two years, first payment due in 14 days. You start with ${money(d.startCash)}.`;
  }
}
