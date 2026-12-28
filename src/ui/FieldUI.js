import { EQUIPMENT, DISCIPLINES, focusBonus } from '../data/fieldEquipment.js';
import { equipmentBlocker, storeQuote } from '../engine/FieldEquipment.js';
import { careerExperience, xpToNextLevel, MAX_LEVEL } from '../engine/CrewMember.js';
import { skillCeiling } from '../engine/Growth.js';
import { formatTallies as money } from '../currency.js';
import { systemById } from '../data/systems.js';
import { avatar } from './art.js';

const glyphs = {
  slate: '<path d="M6 3h13v18H6zM9 6h7M9 10h3m2 0h2M9 14h7M9 18h4"/>',
  sight: '<circle cx="12" cy="12" r="8"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6m-9-4-1 5-5 3 3-6z"/>',
  meter: '<path d="M4 5h16v14H4zM6 13h2l2-5 3 8 2-5 1 2h2M8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3"/>',
  visor: '<path d="M2 9l3-4h14l3 4-2 9h-5l-3-3-3 3H4zM6 10h12m-4 3h4"/>',
  suit: '<path d="M8 3l1 4h6l1-4 5 3-3 6v9H6v-9L3 6zM6 12h12m-6-5v14M7 16h10"/>'
};
const badge = item => `<svg aria-hidden="true" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">${glyphs[item.icon]}</svg>`;
const effect = item => item.skill ? DISCIPLINES[item.skill] + ' +' + item.bonus + (item.penalty ? ' · ' + DISCIPLINES[item.penalty] + ' −4' : '')
  : [['injury','injury days'],['fatigue','fatigue gain']].filter(([key])=>item[key])
    .map(([key,name])=>(item[key] > 1 ? '+' : '−') + Math.round(Math.abs(1-item[key])*100) + '% ' + name).join(' · ');
const action = (arg, text, disabled = false) =>
  `<button type="button" class="btn-secondary btn-small" data-action="field-kit" data-arg="${arg}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const slots = ['kit', 'suit'];

function founderCard(s, esc) {
  const p = s.founder;
  if (!p) return '';
  const focus = p.disciplineFocus, current = focus ?? 'auto';
  const wait = p.focusDay ? Math.max(0,p.focusDay + 14 - s.day) : 0;
  const unavailable = equipmentBlocker(s) || s.guard() || !p.isFit || wait;
  const next = p.level >= MAX_LEVEL ? 'Maximum level' : (xpToNextLevel(p.level)-p.experience) + ' XP to level ' + (p.level + 1);
  return `<section class="founder-log">
    ${avatar(p,64,s.getCrewAge(p).age)}
    <div><span class="field-label">Founder · Level ${p.level}</span><h3>${esc(p.name)}</h3>
    <span>${careerExperience(p).toLocaleString('en-US')} XP earned · ${next}</span></div>
    <div class="founder-stats">${Object.entries(DISCIPLINES).map(([key,name]) =>
      `<div class="${focus === key ? 'focus-skill' : ''}"><small>${name}</small><b>${p.effectiveSkill(key)}</b> <small>base ${p.attributes[key]}</small></div>`).join('')}</div>
    <details id="founder-study" data-field-open><summary>Training · ${DISCIPLINES[focus] ?? 'Follow duties'}${focus ? (focusBonus(p) ? ' · +' + focusBonus(p) + ' on duty' : ' · bonus at level 3') : ''}</summary>
    <p>Choose the skill to train at your next level. Practice still follows your work. ${s.campaignPace === 'long' ? 'After level 3, routine watches teach less. The first five successes in a duty and high-risk work teach more. ' : ''} Your base skill ceiling is ${skillCeiling(p)}. A chosen focus also adds 2 on duty at level 3, 4 at level 5 and 6 at level 8.</p>
    <div class="controls">${Object.entries({auto:'Follow duties',...DISCIPLINES}).map(([id,label])=>action('focus|'+id,(id===current?'✓ ':'') + label, unavailable || id===current)).join('')}</div>
    <small>${wait ? 'Change on day '+(p.focusDay+14)+'.' : 'Change at berth. Each choice lasts at least 14 days.'}</small></details>
  </section>`;
}

export function fieldPanel(s, esc) {
  const {locker,depots,history} = s.fieldStores;
  const port = s.ship.location;
  const blocked = Boolean(s.guard() || equipmentBlocker(s));
  const count = Object.values(locker).reduce((a,b)=>a+b,0);
  const depotStock = Object.entries(depots).map(([at,stock]) =>
    `<p>${esc(systemById[at].short)} · ${Object.entries(stock).map(([key,n])=>EQUIPMENT[key].name+' ×'+n).join(', ')}
    ${at===port ? action('collect|all','Collect at berth',blocked) : ' · Dock here to collect'}</p>`).join('');
  const items = Object.entries(EQUIPMENT).filter(([id,item])=>item.price || locker[id]).map(([id,item])=>{
    const q = storeQuote(s,id);
    return `<article class="field-item ${item.price ? '' : 'field-rare'}">${badge(item)}
      <div><b>${item.name}</b><small>${item.price ? item.slot : 'Rare '+item.slot} · ${locker[id] ?? 0} in stock</small></div>
      <span>${effect(item)}</span><div class="controls">
      ${item.price ? action('buy|'+id,'Buy · '+money(item.price), blocked || q.buy) : ''}
      ${locker[id] ? action('sell|'+id,'Sell · '+money(item.sale),blocked || q.sell) : ''}</div>
      ${q.sell && locker[id] ? '<small>'+esc(q.sell)+'</small>' : item.price && q.buy && (s.hasShipyard() || port === 'hollow-drift') ? '<small>'+esc(q.buy)+'</small>' : ''}</article>`;
  }).join('');
  return `<div class="panel field-panel">${founderCard(s,esc)}
    <details id="field-locker" data-field-open><summary>Company locker · ${count} available${depotStock ? ' · Equipment waiting at port' : ''}</summary>
    <p>Buy at Hollow Drift or a shipyard. Sell at shipyards. Open <b>Equipment</b> on a Crew or Fleet card at the same berth. One kit and one suit per person. Return items before releasing someone or they keep them.</p>
    ${depotStock}<div class="field-catalog">${items}</div>
    <p>Recovered tools can be sold to a yard or issued to a specialist. Bonuses apply before fatigue and level modifiers. Base skills still determine command eligibility.</p>
    ${history.length ? '<h4>Recent finds</h4>'+history.map(h=>'<p>Day '+h.day+' · '+esc(h.source)+' · '+EQUIPMENT[h.id].name+'</p>').join('') : ''}
    </details></div>`;
}

export function personalEquipment(s,p,index,entry,esc) {
  const roster = entry?.id ?? 'flagship';
  const held = slots.map(slot=>p.equipment?.[slot]).filter(Boolean);
  const issue = equipmentBlocker(s,entry) ?? s.guard()?.message;
  const actions = [...held, ...Object.keys(s.fieldStores.locker).filter(id=>!held.includes(id))].map(id=>{
    const item = EQUIPMENT[id], worn = held.includes(id);
    const loadout = Object.create(p);
    loadout.equipment = {...p.equipment, [item.slot]: worn ? undefined : id};
    const changes = Object.entries(DISCIPLINES).flatMap(([key,name])=>{
      const before=p.effectiveSkill(key), after=p.projectedSkill(key,loadout);
      return before === after ? [] : [name+' '+before+' → '+after];
    });
    const verb = worn ? 'Return' : p.equipment?.[item.slot] ? 'Swap' : 'Equip';
    return `<div class="field-choice"><b>${item.name}</b><small>${effect(item)}</small>
    ${changes.length ? '<small>After '+verb.toLowerCase()+' · '+changes.join(' · ')+'</small>' : ''}
    ${action([worn?'return':'issue',id,roster,index].join('|'),verb+' '+item.slot,issue)}</div>`;
  }).join('');
  return `<details id="kit-${roster}-${index}" class="crew-record equipment-card" data-field-open><summary>Equipment · ${held.map(id=>EQUIPMENT[id].name).join(' / ') || 'Unissued'}</summary>
    ${issue ? '<p>'+esc(issue)+'</p>' : ''}${actions || '<p>Buy equipment in Crew → Company locker or search a wreck.</p>'}</details>`;
}
