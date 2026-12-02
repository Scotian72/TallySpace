import { captainArchetypes } from '../data/captainArchetypes.js';
import { starterShips } from '../data/starterShips.js';
import { species } from '../data/species.js';
import { esc } from './UIController.js';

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
  }

  mount() {
    this.rootEl.innerHTML = `<section class="panel">
      <h2>New Game Setup</h2>
      <p class="subtext">You've scraped together enough to buy an old ship and register a shipping company. Choose who you are, who flies with you, and what you fly.</p>
      <div class="step"><h3>1. Create Your Captain</h3>
        <input id="captain-name" placeholder="Captain name" maxlength="40" />
        <div id="arch-cards" class="setup-grid"></div>
        <label>Command style <select id="command-style"><option>Measured</option><option>Aggressive</option><option>Defensive</option><option>Pragmatic</option></select></label>
        <p id="arch-preview" class="subtext"></p>
      </div>
      <div class="step"><h3>2. Choose Two Companions</h3><p id="companion-warning" class="warning"></p><div id="companion-cards" class="setup-grid"></div></div>
      <div class="step"><h3>3. Choose a Starter Ship</h3><div id="ship-cards" class="setup-grid"></div></div>
      <div class="controls">
        <button id="start-company" type="button" class="btn-primary">Start Company</button>
        ${this.onImport ? '<button id="setup-import" type="button" class="btn-secondary">Import Save File</button>' : ''}
      </div>
      <p id="setup-warning" class="warning"></p>
    </section>`;
    this.bind();
    this.render();
  }

  bind() {
    this.rootEl.querySelector('#command-style').addEventListener('change', (e) => { this.commandStyle = e.target.value; });
    this.rootEl.querySelector('#setup-import')?.addEventListener('click', () => this.onImport());
    this.rootEl.querySelector('#start-company').addEventListener('click', () => {
      const captainName = this.rootEl.querySelector('#captain-name').value.trim();
      if (!captainName || !this.selectedArchetypeId || this.selectedCompanions.length !== 2 || !this.selectedShipId) {
        this.rootEl.querySelector('#setup-warning').textContent = 'Complete all choices: name, archetype, two companions, and one ship.';
        return;
      }
      this.onStart({ captainName, captainArchetypeId: this.selectedArchetypeId, commandStyle: this.commandStyle, selectedCompanionIds: this.selectedCompanions, selectedStarterShipId: this.selectedShipId });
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
    const arch = this.rootEl.querySelector('#arch-cards');
    arch.innerHTML = '';
    captainArchetypes.forEach((a) => {
      arch.appendChild(this.card(`setup-card ${this.selectedArchetypeId === a.id ? 'selected' : ''}`,
        `<strong>${esc(a.name)}</strong><p>${esc(a.description)}</p><p class="subtext">Traits: ${esc(a.traits.join(', '))}</p>`,
        () => {
          this.selectedArchetypeId = a.id;
          const mods = Object.entries(a.attributeModifiers).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ');
          this.rootEl.querySelector('#arch-preview').textContent = `${a.background} (${mods})`;
          this.render();
        }));
    });

    const cc = this.rootEl.querySelector('#companion-cards');
    cc.innerHTML = '';
    this.candidates.forEach((c) => {
      const active = this.selectedCompanions.includes(c.id);
      const disabled = !active && this.selectedCompanions.length >= 2;
      cc.appendChild(this.card(`setup-card ${active ? 'selected' : ''}`,
        `<strong>${esc(c.name)}</strong><p>${esc(species[c.species]?.name ?? c.species)} • ${esc(c.archetype)}</p><p>${esc(c.rolePreference)} • $${c.wage}/day</p><p class="subtext">Cmd ${c.attributes.command} • Nav ${c.attributes.navigation} • Eng ${c.attributes.engineering}</p><p class="subtext">${esc(c.backstory)}</p>`,
        () => {
          this.selectedCompanions = active ? this.selectedCompanions.filter((id) => id !== c.id) : [...this.selectedCompanions, c.id];
          this.render();
        }, disabled));
    });
    this.rootEl.querySelector('#companion-warning').textContent = `Selected ${this.selectedCompanions.length}/2`;

    const sc = this.rootEl.querySelector('#ship-cards');
    sc.innerHTML = '';
    starterShips.forEach((s) => {
      const damaged = Object.entries(s.compartments).filter(([, v]) => v.status !== 'Operational').map(([k, v]) => `${k} ${v.status}`);
      sc.appendChild(this.card(`setup-card ${this.selectedShipId === s.id ? 'selected' : ''}`,
        `<strong>${esc(s.name)}</strong><p>${esc(s.hullClass)} — ${esc(s.role)}</p><p>Crew ${s.minCrew}/${s.optimalCrew}/${s.maxCrew} (min/optimal/max) • Fuel ${s.startingFuel}/${s.fuelCapacity} • Cargo ${s.cargoCapacity}</p><p>Quirks: ${esc(s.quirks.join(', '))}</p><p class="subtext">Wear: ${esc(damaged.join(', '))}</p><p class="subtext">Best fit: ${esc(s.bestCareerFit)}</p>`,
        () => { this.selectedShipId = s.id; this.render(); }));
    });
  }
}
