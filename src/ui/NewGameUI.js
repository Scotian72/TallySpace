import { captainArchetypes } from '../data/captainArchetypes.js';
import { species } from '../data/species.js';
import { DIFFICULTIES, ARCHETYPE_PERKS, COMMAND_STYLES } from '../data/rules.js';
import { DERELICT_RULES, DERELICT_LORE, FRIEND_SPECIALTIES, PRONOUNS, SKIFF } from '../data/derelict.js';
import { avatar, wreckProfile } from './art.js';
import { esc, money } from './UIController.js';

export default class NewGameUI {
  constructor({ rootEl, onStart, onImport, notice = '' }) {
    Object.assign(this, { rootEl, onStart, onImport, notice });
  }

  mount() {
    const speciesOptions = Object.values(species).map(({ key, name }) =>
      `<option value="${esc(key)}" ${key === 'human' ? 'selected' : ''}>${esc(name)}</option>`).join('');
    const pronounOptions = Object.values(PRONOUNS).map(({ id, label }) =>
      `<option value="${id}" ${id === 'they' ? 'selected' : ''}>${esc(label)}</option>`).join('');
    this.rootEl.innerHTML = `<section class="setup">
      <header class="setup-hero"><div>
        <h1>The Derelict</h1>
        <p class="lead">You and your best friend put your savings into a five-berth skiff. Near Hollow Drift, you find a Petrel-class ship from ${esc(DERELICT_LORE.war)} falling out of orbit. Get her flying and the ship is yours.</p>
      </div>${wreckProfile()}</header>
      ${this.notice ? `<p class="warning" role="status">${esc(this.notice)}</p>` : ''}
      <form class="setup" id="derelict-setup">
        <section class="step panel">
          <h2 class="founder-preview">Your captain<span id="captain-face"></span></h2>
          <div class="setup-row">
            <label>Captain name <input name="captainName" maxlength="40" autocomplete="off" required></label>
            <label>Species <select name="captainSpecies">${speciesOptions}</select></label>
            <label>Pronouns <select name="captainPronouns">${pronounOptions}</select></label>
            <label>Background <select name="captainArchetypeId">${captainArchetypes.map(({ id, name }) =>
              `<option value="${id}" ${id === 'dockside-engineer' ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>
            <label>Command style <select name="commandStyle">${Object.keys(COMMAND_STYLES).map((key) =>
              `<option ${key === 'Measured' ? 'selected' : ''}>${esc(key)}</option>`).join('')}</select></label>
          </div>
          <p id="captain-perks" class="subtext"></p>
        </section>
        <section class="step panel">
          <h2 class="founder-preview">Your best friend<span id="friend-face"></span></h2>
          <p class="subtext">They own half the skiff and start on the ship’s roster in the role you choose.</p>
          <div class="setup-row">
            <label>Friend name <input name="friendName" maxlength="40" autocomplete="off" required></label>
            <label>Species <select name="friendSpecies">${speciesOptions}</select></label>
            <label>Pronouns <select name="friendPronouns">${pronounOptions}</select></label>
            <label>Specialty <select name="specialty">${Object.entries(FRIEND_SPECIALTIES).map(([id, { label }]) =>
              `<option value="${id}" ${id === 'engineer' ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>
          </div>
          <p id="friend-perks" class="subtext"></p>
        </section>
        <section class="step panel">
          <h2>The skiff</h2>
          <div class="setup-row">
            <label>Skiff name <input name="skiffName" placeholder="${esc(SKIFF.defaultName)}" maxlength="28" autocomplete="off"></label>
            <label>Difficulty <select name="difficulty">${Object.values(DIFFICULTIES).map(({ id, label }) =>
              `<option value="${id}" ${id === 'normal' ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>
          </div>
          <p id="setup-summary" class="setup-summary"></p>
          <div class="controls">
            <button type="submit" class="btn-primary btn-big">Head out to the derelict</button>
            ${this.onImport ? '<button id="setup-import" type="button" class="btn-ghost">Import a save file</button>' : ''}
          </div>
        </section>
      </form>
    </section>`;
    const form = this.rootEl.querySelector('form');
    const summary = () => {
      const choices = Object.fromEntries(new FormData(form));
      for (const role of ['captain', 'friend']) {
        const name = choices[role + 'Name'].trim() || role;
        this.rootEl.querySelector('#' + role + '-face').innerHTML = avatar({ name, species: choices[role + 'Species'] }, 64);
      }
      const background = captainArchetypes.find(({ id }) => id === choices.captainArchetypeId);
      this.rootEl.querySelector('#captain-perks').textContent =
        [background.description, ARCHETYPE_PERKS[background.id]?.summary, COMMAND_STYLES[choices.commandStyle].summary].filter(Boolean).join(' ');
      this.rootEl.querySelector('#friend-perks').textContent = FRIEND_SPECIALTIES[choices.specialty].blurb;
      this.rootEl.querySelector('#setup-summary').textContent = `${money(DERELICT_RULES.startCash[choices.difficulty])} in the account and ${DERELICT_RULES.timer[choices.difficulty]} days to get the Petrel flying. The skiff takes small jobs near port.`;
    };
    form.addEventListener('change', summary);
    const friend = form.elements.namedItem('friendName');
    form.addEventListener('input', () => { friend.setCustomValidity(''); summary(); });
    this.rootEl.querySelector('#setup-import')?.addEventListener('click', this.onImport);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      for (const name of ['captainName', 'friendName']) {
        const field = form.elements.namedItem(name);
        field.value = field.value.trim();
        if (!field.reportValidity()) return;
      }
      if (friend.value.toLowerCase() === form.elements.namedItem('captainName').value.toLowerCase()) {
        friend.setCustomValidity('Give the captain and their friend distinct names.');
        friend.reportValidity();
        return;
      }
      const { friendName, friendSpecies, friendPronouns, specialty, ...captain } = Object.fromEntries(new FormData(form));
      this.onStart({ ...captain, scenario: 'derelict', tiered: true, friend: { name: friendName, species: friendSpecies, pronouns: friendPronouns, specialty } });
    });
    summary();
  }
}
