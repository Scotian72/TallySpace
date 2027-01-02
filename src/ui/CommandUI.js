import { CONTROL, ORDERS } from '../data/commandOrders.js';
import { boardingPlan, commandContext, shipPlan } from '../engine/CombatCommand.js';

function order(s, key) {
  const [label, options] = ORDERS[key];
  return `<label>${label}<select data-action="command-order" data-field="${key}">
    ${Object.entries(options).map(([value,name]) => `<option value="${value}" ${s.commandOrders[key] === value ? 'selected' : ''}>${name}</option>`).join('')}
  </select></label>`;
}

export function standingPanel(s) {
  return `<section class="panel" id="hq-standing" tabindex="-1" aria-label="Combat standing orders">
    <h3>Combat standing orders</h3>
    <p>Flagship · Manual waits for you. Advice suggests a move. Watch gives you time to intervene. Instant commits without a pause.</p>
    <div class="order-grid">${['combat','objective','retreat','air'].map(key => order(s,key)).join('')}</div>
    <p class="subtext">The captain can launch one eligible craft on the opening round. Rescue missions seek surrender unless ordered to withdraw. Escape can fail.</p>
    ${commandContext(s)?.kind === 'boarding' ? '<p class="warning">A cutter is here. Choosing instant boarding can send a team immediately. Set gear and minimum odds first.</p>' : ''}
    <div class="order-grid">${['boarding','approach','minimum'].map(key => order(s,key)).join('')}</div>
    <p class="subtext">Below your minimum, the boarding team waits for you. Decide prisoner custody yourself. Set remote captains’ withdrawal limits in Fleet.</p>
  </section>`;
}

function button(mode, label, id = '', primary = false) {
  return `<button type="button" data-action="contact-control" data-arg="${mode}|${id}" class="${primary ? 'btn-primary' : 'btn-secondary'}">${label}</button>`;
}

export function helm(s, v, esc) {
  const { mode } = commandContext(s);
  const plan = shipPlan(s, v);
  const watch = mode === 'watch';
  const odds = plan.tactic.chance ?? plan.tactic.hit;
  return `<section class="helm-control ${watch ? 'on-watch' : ''}" aria-label="Combat control">
    <strong>${CONTROL[mode]} · Round ${v.round}</strong>
    ${mode === 'manual' ? '' : `<p aria-live="polite">${esc(v.me.commandName)} recommends <b>${esc(plan.tactic.label)}</b>${odds == null ? '' : ' · ' + odds + '%'}${plan.craft ? ' + ' + esc(plan.craft.name) + ' ' + plan.mission : ''}. ${esc(plan.reason)}.</p>`}
    <div class="controls">${watch ? button('manual','Take control','',true) + '<span>Next round in <b data-command-clock>4</b>s</span>'
      : (mode === 'manual' ? button('assist','Ask captain') : button('step','Approve round','',true) + button('manual','Manual'))
        + button('watch','Watch captain')}
      ${button('instant','Resolve fight')}</div>
    <small>Resolve fight skips to the result. ${v.raid?'You choose the convoy boarding team.':'Boarding · '+CONTROL[s.commandOrders.boarding]}</small>
    ${watch ? '' : `<details data-contact-options><summary>Standing orders · ${ORDERS.objective[1][s.commandOrders.objective]} · flee at ${s.commandOrders.retreat}%</summary>
      <div class="order-grid">${['objective','retreat','air','boarding'].map(key => order(s,key)).join('')}</div>
      <small>Changes apply to future fights too. Resolve fight plays all remaining rounds. Boarding follows its own order.</small></details>`}
  </section>`;
}

export function cutterOrders(s, id, esc, preview = false) {
  const ctx = commandContext(s, id);
  if (!ctx) return '';
  const plan = boardingPlan(s,id);
  const advice = plan.team ? `<p>${esc(plan.team.map(p => p.name).join(' · '))}<br>${plan.mode === 'surge' ? 'Surge · 1 cartridge' : 'Stun'} · <b>${plan.chance}% rescue</b> · ${plan.injury}% injury per person on success, ${plan.injury+34}% on failure</p>` : '';
  const actions = plan.blocker ? `<p class="warning">${esc(plan.blocker)}</p>`
    : `<div class="controls">${preview ? '' : button('watch','Watch captain',id)}
      ${button('instant','Send captain’s team now',id)}</div>`;
  return `<section class="helm-control"><strong>Captain’s boarding plan</strong>${preview
    ? button('manual','Take control',id,true) + advice + actions
    : ctx.mode === 'manual' && !plan.blocker ? `<details><summary>Review team and delegate</summary>${advice}${actions}</details>` : advice + actions}</section>`;
}

export function boardingAlert(s, esc) {
  const ctx = commandContext(s);
  if (ctx?.kind !== 'boarding' || ctx.mode !== 'watch') return '';
  const clear = !boardingPlan(s,ctx.id).blocker;
  return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-kicker">Cutter disabled · Rescue</div>
    <h2 id="modal-title">${clear ? 'Boarding in <b data-command-clock>8</b> seconds' : 'Waiting for your decision'}</h2>
    ${cutterOrders(s,ctx.id,esc,true)}
    <p class="subtext">The team can be injured and captives may die. You decide what happens to any prisoners.</p></div>`;
}
