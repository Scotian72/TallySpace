import { captainArchetypes } from '../data/captainArchetypes.js';
import { starterShips } from '../data/starterShips.js';
import { species } from '../data/species.js';
import { DIFFICULTIES, ARCHETYPE_PERKS, COMMAND_STYLES, QUIRK_EFFECTS } from '../data/rules.js';
import { loanPrincipalFor } from '../engine/GameFactory.js';
import { STARTING_PORTS } from '../data/startingPorts.js';
import { SPECIALIST_CAREERS } from '../data/specialistWork.js';
import { GATE_RULES } from '../data/regions.js';
import { amortizedWeeklyPayment } from '../engine/Loan.js';
import { formatEffect } from '../engine/Modifiers.js';
import { esc, money } from './UIController.js';
import { avatar, shipLook, shipProfile, shipSchematic } from './art.js';
import { DERELICT_RULES, DERELICT_LORE, FRIEND_SPECIALTIES, PRONOUNS, SKIFF } from '../data/derelict.js';

export default class NewGameUI {
  constructor({ rootEl, candidates, onStart, onImport, notice = '' }) {
    this.rootEl = rootEl;
    this.candidates = candidates;
    this.onStart = onStart;
    this.onImport = onImport;
    this.notice = notice;
    this.selectedCompanions = [];
    this.selectedShipId = null;
    this.selectedArchetypeId = null;
    this.commandStyle = 'Measured';
    this.difficulty = 'normal';
    this.scenario = 'derelict';
    this.startPort = 'new-canaan';
    this.specialty = '';
    this.friendSpecialty = 'engineer';
  }

  mount() {
    this.rootEl.innerHTML = `<section class="setup">
      <header class="setup-hero">
        <svg viewBox="0 0 24 24" class="brand-mark brand-mark--big" aria-hidden="true"><path d="M12 2l4 7v9l-4 4-4-4V9z" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.2"/><path d="M8 13l-4 3v3l4-1M16 13l4 3v3l-4-1" fill="none" stroke="#38bdf8" stroke-width="1.2"/></svg>
        <div>
          <h1>TallySpace</h1>
          <p class="lead">A small ship, a smaller crew, and no money. Take whatever work the Tally Reach offers, keep your people alive and paid, and build a company however you have to.</p>
        </div>
      </header>
      ${this.notice ? `<p class="warning" role="status">${esc(this.notice)}</p>` : ''}
      <div class="step panel"><h2><span class="step-num">1</span> How does it start?</h2><div id="scenario-cards" class="setup-grid setup-grid--2"></div></div>
      <div class="step panel" id="starting-port-panel" hidden><h2>Choose your opening work</h2>
        <div class="setup-row"><label>Starting career <select id="starting-specialty">
          <option value="">Independent operator</option>${Object.entries(SPECIALIST_CAREERS).map(([id, career]) => `<option value="${id}">${esc(career.title)}</option>`).join('')}
        </select></label><label>Home port <select id="starting-port">${Object.entries(STARTING_PORTS).map(([id, port]) =>
          `<option value="${id}">${esc(port.name)} · ${esc(port.career)}</option>`).join('')}</select></label></div>
        <p id="starting-specialty-preview" class="subtext"></p>
        <p id="starting-port-preview" class="subtext"></p></div>
      <div class="step panel"><h2><span class="step-num">2</span> Choose your terms</h2><div id="difficulty-cards" class="setup-grid setup-grid--3"></div></div>
      <div class="step panel"><h2><span class="step-num">3</span> Who are you?</h2>
        <div class="setup-row">
          <label>Captain name <input id="captain-name" placeholder="e.g. Rowan Tally" maxlength="40" autocomplete="off" aria-required="true" /></label>
          <label>Species <select id="captain-species">${Object.values(species).map((sp) => `<option value="${sp.key}">${esc(sp.name)}</option>`).join('')}</select></label>
          <label>Command style <select id="command-style">${Object.keys(COMMAND_STYLES).map((k) => `<option ${k === this.commandStyle ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        </div>
        <p id="style-preview" class="subtext"></p>
        <h3>Background</h3>
        <div id="arch-cards" class="setup-grid"></div>
      </div>
      <div class="step panel" id="step-friend"><h2><span class="step-num">4</span> Your best friend</h2>
        <p class="subtext">You put every Galactic Tally you had into the skiff together. Your friend is a partner, not an employee: they take no wage and won't quit on you.</p>
        <div class="setup-row">
          <label>Name <input id="friend-name" placeholder="e.g. Juniper Vale" maxlength="40" autocomplete="off" aria-required="true" /></label>
          <label>Pronouns <select id="friend-pronouns">${Object.values(PRONOUNS).map((p) => `<option value="${p.id}">${esc(p.label)}</option>`).join('')}</select></label>
          <label>Your skiff's name <input id="skiff-name" placeholder="${esc(SKIFF.defaultName)}" maxlength="30" autocomplete="off" /></label>
        </div>
        <h3>What they're good at</h3>
        <div id="friend-cards" class="setup-grid setup-grid--3"></div>
        <div class="derelict-teaser">${shipSchematic({ name: 'the derelict Petrel', templateId: 'petrel', compartments: { bridge: 30, reactor: 5, engines: 10, lifeSupport: 15, cargoBay: 60, crewQuarters: 55, engineeringBay: 40, sensors: 70, weaponsBay: 65, medicalBay: 45, hull: 35 }, integrity: 35 })}
          <p><strong>What you find.</strong> ${esc(DERELICT_LORE.summary)} ${esc(DERELICT_LORE.classBlurb)}</p></div>
      </div>
      <div class="step panel" id="step-companions"><h2><span class="step-num">4</span> Choose two companions <span id="companion-count" class="tag"></span></h2><div id="companion-cards" class="setup-grid"></div></div>
      <div class="step panel" id="step-ship"><h2><span class="step-num">5</span> Choose your ship</h2><div id="ship-cards" class="setup-grid setup-grid--3"></div></div>
      <div class="setup-go panel">
        <p id="setup-summary" class="setup-summary"></p>
        <div class="controls">
          <button id="start-company" type="button" class="btn-primary btn-big" aria-describedby="setup-warning">Sign the loan &amp; start</button>
          ${this.onImport ? '<button id="setup-import" type="button" class="btn-ghost">Import a save file</button>' : ''}
        </div>
        <p id="setup-warning" class="warning" role="status"></p>
      </div>
    </section>`;
    this.bind();
    this.render();
  }

  bind() {
    const q = (sel) => this.rootEl.querySelector(sel);
    q('#command-style').addEventListener('change', (e) => { this.commandStyle = e.target.value; this.render(); });
    q('#starting-port').addEventListener('change', (e) => { this.startPort = e.target.value; this.render(); });
    q('#starting-specialty').addEventListener('change', (event) => {
      this.specialty = event.target.value;
      const career = SPECIALIST_CAREERS[this.specialty];
      if (career) {
        this.startPort = career.port;
        this.selectedShipId = career.hull;
        this.selectedArchetypeId = career.background;
        if (!this.selectedCompanions.length) {
          const skill = { hunter: 'tactical', salvager: 'engineering', surveyor: 'navigation' }[this.specialty];
          this.selectedCompanions = [...this.candidates].sort((a, b) => b.attributes[skill] - a.attributes[skill])
            .slice(0, 2).map(({ id }) => id);
        }
      }
      this.render();
    });
    q('#captain-name').addEventListener('input', () => this.renderSummary());
    q('#friend-name').addEventListener('input', () => this.renderSummary());
    q('#skiff-name').addEventListener('input', () => this.renderSummary());
    q('#setup-import')?.addEventListener('click', () => this.onImport());
    q('#start-company').addEventListener('click', () => {
      const [missing] = this.missingChoices();
      if (missing) { q(missing.selector).focus(); return; }
      const captainName = q('#captain-name').value.trim();
      const captainSpecies = q('#captain-species').value;
      if (this.scenario === 'derelict') {
        const friendName = q('#friend-name').value.trim();
        this.onStart({
          scenario: 'derelict', captainName, captainSpecies, captainArchetypeId: this.selectedArchetypeId, commandStyle: this.commandStyle, difficulty: this.difficulty,
          skiffName: q('#skiff-name').value.trim(), friend: { name: friendName, pronouns: q('#friend-pronouns').value, specialty: this.friendSpecialty }
        });
        return;
      }
      this.onStart({
        captainSpecies,
        captainName, captainArchetypeId: this.selectedArchetypeId, commandStyle: this.commandStyle,
        selectedCompanionIds: this.selectedCompanions, selectedStarterShipId: this.selectedShipId, difficulty: this.difficulty,
        startPort: this.startPort, specialty: this.specialty
      });
    });
  }

  missingChoices() {
    const q = (sel) => this.rootEl.querySelector(sel);
    const missing = [];
    if (!q('#captain-name').value.trim()) missing.push({ label: 'captain name', selector: '#captain-name' });
    if (!this.selectedArchetypeId) missing.push({ label: 'background', selector: '#arch-cards button' });
    if (this.scenario === 'derelict') {
      if (!q('#friend-name').value.trim()) missing.push({ label: "your friend's name", selector: '#friend-name' });
    } else {
      const remaining = 2 - this.selectedCompanions.length;
      if (remaining) missing.push({ label: remaining === 1 ? 'one more companion' : 'two companions', selector: '#companion-cards button:not(.selected)' });
      if (!this.selectedShipId) missing.push({ label: 'ship', selector: '#ship-cards button' });
    }
    return missing;
  }

  card(className, html, onClick, disabled = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.setAttribute('aria-pressed', String(b.classList.contains('selected')));
    b.disabled = disabled;
    b.innerHTML = html;
    b.onclick = onClick;
    return b;
  }

  render() {
    const q = (sel) => this.rootEl.querySelector(sel);
    const derelict = this.scenario === 'derelict';

    const scen = q('#scenario-cards');
    scen.innerHTML = '';
    [
      { id: 'derelict', title: 'The Derelict', tag: 'Story start', text: `You and your best friend sank everything into a five-berth skiff that barely flies. Out past Hollow Drift you find a ship from ${DERELICT_LORE.war}, two hundred years adrift, her orbit decaying. Get her flying before she falls and she's yours.` },
      { id: 'classic', title: 'Canaan Mutual', tag: 'Classic', text: 'An old ship on a two-year bank loan, two companions and a few deckhands. Pay off the loan before the bank takes the ship back.' }
    ].forEach((o) => {
      scen.appendChild(this.card(`setup-card ${this.scenario === o.id ? 'selected' : ''}`,
        `<strong>${esc(o.title)}</strong> <span class="tag">${esc(o.tag)}</span><p>${esc(o.text)}</p>`,
        () => { this.scenario = o.id; this.render(); }));
    });
    q('#step-friend').hidden = !derelict;
    q('#step-companions').hidden = derelict;
    q('#step-ship').hidden = derelict;
    q('#starting-port-panel').hidden = derelict;
    q('#starting-port').value = this.startPort;
    q('#starting-specialty-preview').textContent = SPECIALIST_CAREERS[this.specialty]?.description ?? '';
    q('#starting-port-preview').textContent = STARTING_PORTS[this.startPort].description + (this.startPort === 'new-canaan' ? ''
      : ` The initial loan includes a ${money(GATE_RULES.licencePrice)} company transit licence.`);
    q('#start-company').textContent = derelict ? 'Head out to the derelict' : 'Sign the loan & start';

    const dc = q('#difficulty-cards');
    dc.innerHTML = '';
    Object.values(DIFFICULTIES).forEach((d) => {
      const text = derelict
        ? `${DERELICT_RULES.timer[d.id]} days before her orbit decays. You start with ${money(DERELICT_RULES.startCash[d.id])}. No loan. ${d.id === 'easy' ? 'Gentler events.' : d.id === 'hard' ? 'Harsher events and a tighter overdraft.' : ''}`
        : d.description;
      dc.appendChild(this.card(`setup-card ${this.difficulty === d.id ? 'selected' : ''}`,
        `<strong>${esc(d.label)}</strong> <span class="tag">${esc(derelict ? { easy: 'More time', normal: 'Tight', hard: 'Desperate' }[d.id] : d.tagline)}</span><p>${esc(text)}</p>`,
        () => { this.difficulty = d.id; this.render(); }));
    });

    const fc = q('#friend-cards');
    fc.innerHTML = '';
    Object.entries(FRIEND_SPECIALTIES).forEach(([id, sp]) => {
      fc.appendChild(this.card(`setup-card ${this.friendSpecialty === id ? 'selected' : ''}`,
        `<strong>${esc(sp.label)}</strong><p>${esc(sp.blurb)}</p><p class="skills"><span>CMD <b>${sp.attributes.command}</b></span><span>NAV <b>${sp.attributes.navigation}</b></span><span>ENG <b>${sp.attributes.engineering}</b></span><span>TAC <b>${sp.attributes.tactical}</b></span></p>`,
        () => { this.friendSpecialty = id; this.render(); }));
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
      const principal = loanPrincipalFor(s, this.difficulty, this.startPort);
      const weekly = amortizedWeeklyPayment(principal, d.apr);
      const preview = { ...s, templateId: s.id, compartments: Object.fromEntries(Object.entries(s.compartments).map(([k, v]) => [k, v.condition])), integrity: s.compartments.hull.condition };
      const quirks = s.quirks.map((qk) => `${qk} (${Object.entries(QUIRK_EFFECTS[qk] ?? {}).map(([k, v]) => formatEffect(k, v)).join(', ')})`);
      sc.appendChild(this.card(`setup-card setup-card--ship ${this.selectedShipId === s.id ? 'selected' : ''}`,
        `${shipProfile(shipLook(preview), { label: s.hullClass, condition: preview.integrity, seed: s.id })}<strong>${esc(s.name)}</strong><p>${esc(s.hullClass)}: ${esc(s.description)}</p>
        <div class="ship-terms"><span>Loan <b>${money(principal)}</b></span><span>Weekly <b>${money(weekly)}</b></span><span>Job size <b>×${s.contractScale}</b></span></div>
        <p>Crew ${s.minCrew}–${s.maxCrew} · fuel ${s.fuelCapacity} · ${s.dailyFuel}/day · ${s.utilitySlots} upgrade slots</p>
        <p class="subtext">${esc(quirks.join('; '))}</p>`,
        () => { this.selectedShipId = s.id; this.render(); }));
    });
    this.renderSummary();
  }

  renderSummary() {
    const q = (sel) => this.rootEl.querySelector(sel);
    const missing = this.missingChoices();
    const warning = q('#setup-warning');
    const message = missing.length ? `Still needed · ${missing.map(({ label }) => label).join(', ')}` : '';
    if (message !== warning.textContent) warning.textContent = message;
    const d = DIFFICULTIES[this.difficulty];
    if (this.scenario === 'derelict') {
      const you = q('#captain-name').value.trim() || 'You';
      const friend = q('#friend-name').value.trim() || 'your best friend';
      const skiff = q('#skiff-name').value.trim() || SKIFF.defaultName;
      q('#setup-summary').innerHTML = `<strong>${esc(you)}</strong> and <strong>${esc(friend)}</strong> fly the <strong>${esc(skiff)}</strong> out to Hollow Drift with ${money(DERELICT_RULES.startCash[this.difficulty])} between you. No loan. ${DERELICT_RULES.timer[this.difficulty]} days to make the derelict fly.`;
      return;
    }
    const ship = starterShips.find((s) => s.id === this.selectedShipId);
    const name = q('#captain-name').value.trim() || 'You';
    if (!ship) { q('#setup-summary').textContent = `${d.label}: start with ${money(d.startCash)}. Pick a ship to see your loan.`; return; }
    const principal = loanPrincipalFor(ship, this.difficulty, this.startPort);
    q('#setup-summary').innerHTML = `<strong>${esc(name)}</strong> borrows <strong>${money(principal)}</strong> from Canaan Mutual at ${(d.apr * 100).toFixed(0)}% for the <strong>${esc(ship.name)}</strong>: ${money(amortizedWeeklyPayment(principal, d.apr))} a week for two years, first payment due in 14 days. You start with ${money(d.startCash)}.`;
  }
}
