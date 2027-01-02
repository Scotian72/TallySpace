import { captainArchetypes } from '../data/captainArchetypes.js';
import { peoples } from '../data/peoples.js';
import {founderGallery,highlightGallery} from './ClusterArt.js';
import {bonusText,communities} from '../data/communities.js';
import { species, speciesKeys } from '../data/species.js';
import { DIFFICULTIES, ARCHETYPE_PERKS, COMMAND_STYLES } from '../data/rules.js';
import { ARTICLES } from '../data/partnership.js';
import { ORIGINS, background as foundingStory } from '../data/founding.js';
import { DERELICT_RULES, DERELICT_LORE, FRIEND_SPECIALTIES, PRONOUNS, SKIFF } from '../data/derelict.js';
import { avatar } from './art.js';
import { creationFace } from '../engine/Appearance.js';

function photoBooth(role) {
  return `<details class="photo-booth" data-role="${role}"><summary>Choose a portrait</summary>
    <p class="subtext">A chosen face stays with this person through a name change. Changing species redraws it.</p>
    <div class="contact-sheet" aria-label="${role} portrait alternatives"></div>
    <div class="photo-pages"><button type="button" data-move="-1" aria-label="Previous portraits">←</button>
    <button type="button" data-move="0">Use name again</button>
    <button type="button" data-move="1" aria-label="Next portraits">→</button></div>
    <small aria-live="polite"></small></details>`;
}
import { esc, money } from './UIController.js';

// Seven-row lettering only for the title. Keep the heading as real accessible text.
function lettering() {
  const font = { T:[31,31,4,4,4,4,4], H:[17,17,17,31,17,17,17], E:[31,16,16,30,16,16,31],
    D:[30,17,17,17,17,17,30], R:[30,17,17,30,20,18,17], L:[16,16,16,16,16,16,31],
    I:[31,4,4,4,4,4,31], C:[15,16,16,16,16,16,15] };
  let path = '';
  [...'THE DERELICT'].forEach((letter, i) => font[letter]?.forEach((row,y) => {
    for (let x=0;x<5;x++) if (row & 16>>x) path += 'M'+(6*i+x)+' '+y+'h1v1h-1Z';
  }));
  return `<svg viewBox="0 0 71 8" shape-rendering="crispEdges" aria-hidden="true"><path d="${path}" fill="#ac623e" transform="translate(0 1)"/><path d="${path}" fill="#fff1cd"/></svg>`;
}

export default class NewGameUI {
  constructor({ rootEl, onStart, onImport, notice = '' }) {
    Object.assign(this, { rootEl, onStart, onImport, notice });
  }

  mount() {
    const speciesOptions = speciesKeys.map(k=>species[k]).map(({ key, name }) =>
      `<option value="${esc(key)}" ${key === 'human' ? 'selected' : ''}>${esc(name)}</option>`).join('');
    const pronounOptions = Object.values(PRONOUNS).map(({ id, label }) =>
      `<option value="${id}" ${id === 'they' ? 'selected' : ''}>${esc(label)}</option>`).join('');
    this.rootEl.innerHTML = `<section class="setup">
      <header class="setup-hero"><div>
        <div class="sector-line">TallySpace <i></i> Hollow Drift</div>
        <h1><span>The Derelict</span>${lettering()}</h1>
        <p class="lead">You and your co-founder pooled your savings for a five-berth skiff. Above Tessel, a Whalom hull is falling out of orbit. The Free Fleet refitted her as a Petrel before ${esc(DERELICT_LORE.war)} ended. Get her flying and she’s yours.</p>
      </div><img alt="A tiny yellow skiff approaches the scarred Kittiwake above Tessel at sunrise." src="assets/Tessel.png"></header>
      ${this.notice ? `<p class="warning" role="status">${esc(this.notice)}</p>` : ''}
      <form class="setup" id="derelict-setup">
        <section class="step panel">
          <h2 class="founder-preview">Your captain<span id="captain-face"></span></h2>
          ${founderGallery('captain')}
          ${photoBooth('captain')}
          <div class="setup-row">
            <label>Captain name <input name="captainName" maxlength="40" autocomplete="off" required></label>
            <label>Species <select name="captainSpecies">${speciesOptions}</select></label>
            <small id="captain-aptitude" class="subtext"></small>
            <label>Pronouns <select name="captainPronouns">${pronounOptions}</select></label>
            <label>Background <select name="captainArchetypeId">${captainArchetypes.map(({ id, name }) =>
              `<option value="${id}" ${id === 'dockside-engineer' ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>
            <label>Command style <select name="commandStyle">${Object.keys(COMMAND_STYLES).map((key) =>
              `<option ${key === 'Measured' ? 'selected' : ''}>${esc(key)}</option>`).join('')}</select></label>
          </div>
          <p id="captain-perks" class="subtext"></p>
        </section>
        <section class="step panel">
          <h2 class="founder-preview">Your co-founder<span id="friend-face"></span></h2>
          <label>How did you get here? <select name="origin">${Object.entries(ORIGINS).map(([key,[label]])=>`<option value="${key}">${esc(label)}</option>`).join('')}</select></label>
          <p id="founding-story" class="founding-story" aria-live="polite"></p>
          ${founderGallery('friend')}
          ${photoBooth('friend')}
          <div class="setup-row">
            <label>Co-founder name <input name="friendName" maxlength="40" autocomplete="off" required></label>
            <label>Species <select name="friendSpecies">${speciesOptions}</select></label>
            <small id="friend-aptitude" class="subtext"></small>
            <label>Pronouns <select name="friendPronouns">${pronounOptions}</select></label>
            <label>Specialty <select name="specialty">${Object.entries(FRIEND_SPECIALTIES).map(([id, { label }]) =>
              `<option value="${id}" ${id === 'engineer' ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>
          </div>
          <label>Founding agreement <select name="articles">${Object.entries(ARTICLES).map(([key,a])=>`<option value="${key}">${a.label} · you ${100-a.stake}%</option>`).join('')}</select></label>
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
    const selected={captain:0,friend:0};
    const page={captain:0,friend:0};
    const summary = () => {
      const choices = Object.fromEntries(new FormData(form));
      for (const role of ['captain', 'friend']) {
        const name = choices[role + 'Name'].trim() || role;
        const species=choices[role+'Species'];
        highlightGallery(form,role,species);
        this.rootEl.querySelector('#'+role+'-aptitude').textContent=peoples[species].work+' '+bonusText(communities[species].bonus)+' · 20% total';
        const booth=form.querySelector('.photo-booth[data-role="'+role+'"]');
        const portrait=(n,size)=>avatar({name,species,morale:80,rolePreference:role==='captain'?'command':choices.specialty,
          appearance:creationFace(name,species,role,n)},size);
        this.rootEl.querySelector('#'+role+'-face').innerHTML=portrait(selected[role],80);
        if(!booth.open)continue;
        const key=[page[role],species,choices.specialty].join('/');
        if(booth.dataset.sheet!==key){
          booth.dataset.sheet=key;
          booth.querySelector('.contact-sheet').innerHTML=Array.from({length:8},(_,i)=>{
            const n=page[role]*8+i+1;
            return `<button type="button" data-photo="${n}" aria-label="Portrait ${n}">${portrait(n,64)}</button>`;
          }).join('');
        }
        for(const option of booth.querySelectorAll('[data-photo]'))
          option.setAttribute('aria-pressed',String(selected[role]===Number(option.dataset.photo)));
        booth.querySelector('small').textContent='Sheet '+(page[role]+1)+' / 12 · '+(selected[role]?'Portrait '+selected[role]:'Based on name');
      }
      const background = captainArchetypes.find(({ id }) => id === choices.captainArchetypeId);
      this.rootEl.querySelector('#captain-perks').textContent =
        [background.description, ARCHETYPE_PERKS[background.id]?.summary, COMMAND_STYLES[choices.commandStyle].summary].filter(Boolean).map(line=>/[.!?]$/.test(line)?line:line+'.').join(' ');
      const past=foundingStory(choices.origin);
      this.rootEl.querySelector('#founding-story').textContent=past.story+' Age '+past.age+' · loyalty '+past.loyalty+' · command review on day '+(past.review+1)+'. '+Object.entries(past.stats).map(([skill,n])=>skill+' '+(n>0?'+':'')+n).join(' · ');
      this.rootEl.querySelector('#friend-perks').textContent = ARTICLES[choices.articles].text + ' ' + FRIEND_SPECIALTIES[choices.specialty].blurb;
      this.rootEl.querySelector('#setup-summary').textContent = `${money(DERELICT_RULES.startCash[choices.difficulty]+ARTICLES[choices.articles].cash)} in the account and ${DERELICT_RULES.timer[choices.difficulty]} days to get the Petrel flying. The skiff takes small jobs near port.`;
    };
    for(const booth of form.querySelectorAll('.photo-booth')){
      booth.addEventListener('toggle',summary);
      booth.addEventListener('click',event=>{
        const button=event.target.closest('button');
        if(!button)return;
        const role=booth.dataset.role;
        const step=Number(button.dataset.move);
        if(step) page[role]=(page[role]+step+12)%12;
        else selected[role]=Number(button.dataset.photo??0);
        summary();
      });
    }
    form.addEventListener('click',event=>{
      const b=event.target.closest('[data-people]');
      if(!b)return;
      const role=b.closest('[data-founder]').dataset.founder;
      form.elements.namedItem(role+'Species').value=b.dataset.people;
      summary();
    });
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
        friend.setCustomValidity('Give the captain and their co-founder distinct names.');
        friend.reportValidity();
        return;
      }
      const { friendName, friendSpecies, friendPronouns, specialty, origin, articles, ...captain } = Object.fromEntries(new FormData(form));
      this.onStart({ ...captain, captainFace:selected.captain, scenario: 'derelict', tiered: true, friend: { origin, articles, face:selected.friend, name: friendName, species: friendSpecies, pronouns: friendPronouns, specialty } });
    });
    summary();
  }
}
