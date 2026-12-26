import { formatTallies as money, formatSignedTallies as net } from '../currency.js';
import { systemById } from '../data/systems.js';
import { accountCost } from '../engine/SalvageCompany.js';
import { towCapacity } from '../engine/TugOperations.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const short = (port) => systemById[port]?.short ?? 'Unavailable';
const button = (action, arg, label, blocked = false) => `<button type="button" class="btn-secondary" data-action="${action}"
  data-arg="${escape(arg)}" ${blocked ? 'disabled' : ''}>${escape(label)}</button>`;

function hullPanel(p, confirmed, blocked) {
  const { id, ship, account, quote, yard, refit, wages, crew, buyers } = p;
  const forecast = refit.projected - accountCost(account) - refit.cost - (yard.berth + wages) * refit.days;
  return `<li><strong>${escape(ship.name)} · ${escape(short(ship.location))}</strong>
    <p>Survey ${money(account.survey)} · tow ${money(account.tow)} · title ${money(account.title)} · yard work ${money(account.repair)} · upkeep ${money(account.upkeep)}.</p>
    <p>Yard offer ${money(quote.value)} · to lender ${money(quote.toLender)} · cash to company ${money(quote.cash)}.
      Project margin if sold now ${net(quote.value - accountCost(account) - quote.severancePaid)} before debt repayment.</p>
    ${yard.work ? `<p>Yard work finishes on day ${yard.work.readyDay}.</p>` : refit.points ? `
      <p>Salvage refit · ${money(refit.cost)} · ${refit.days} days · projected yard offer ${money(refit.projected)} and margin ${net(forecast)} before liens.</p>
      ${button('hull-service', id + '|salvage-refit', 'Order salvage refit', blocked || yard.blocker || yard.laidUp)}
    ` : ''}
    <p class="subtext">Yard buyer has ${money(buyers)} available.${quote.blocker ? ' ' + escape(quote.blocker) : ''}</p>
    ${crew ? button('goto-tab', 'hq', 'Review crew and sale at HQ') : confirmed
      ? button('salvage-sell', id, 'Confirm sale · ' + money(quote.value) + ' yard price', blocked || quote.blocker)
      : button('salvage-sale-review', id, 'Review hull sale', blocked || quote.blocker)}
    </li>`;
}

function supportPanel(s) {
  const rows = s.fleet.map((entry) => ({ entry, gear: s.getTowSupport(entry.id),
    needsYard: entry.ship.integrity < 70 || (entry.ship.compartments.engines ?? 100) < 55 }))
    .filter(({ entry, gear, needsYard }) => gear && (gear.disabled || gear.cost
      || needsYard && (gear.guns || towCapacity(entry.ship.design)) || s.getTugAssignment(entry.id) && gear.guns));
  if (!rows.length) return '';
  return `<details ${rows.some(({ gear }) => gear.disabled) ? 'open' : ''}><summary>Escort stores and disabled ships</summary><ul class="intel-evidence">
    ${rows.map(({ entry: { ship, id }, gear, needsYard }) => {
      const yard = needsYard && !gear.disabled ? s.getHullService(id) : null;
      return `<li><strong>${escape(ship.name)}</strong>
      <p>Hull ${ship.integrity}% · drive ${ship.compartments.engines ?? 0}% · gun loads ${gear.loaded}/${gear.guns} · missiles ${gear.missiles} · drones ${gear.drones}.</p>
      ${gear.disabled ? `<p class="warning">Disabled near ${escape(short(gear.disabled.to))}.
        ${gear.disabled.due ? `Tug due at ${escape(short(gear.disabled.berth))} on day ${gear.disabled.due}.` : ''}</p>
        ${!gear.disabled.due ? button('tow-support', 'emergency|' + id, `Emergency tow · ${money(gear.disabled.fee ?? 0)}`, s.guard() || gear.disabled.blocker) : ''}
        ${gear.disabled.blocker && !gear.disabled.due ? `<p>${escape(gear.disabled.blocker)}</p>` : ''}
      ` : gear.cost ? button('tow-support', 'rearm|' + id, `Rearm escort · ${money(gear.cost)}`, s.guard() || gear.blocker) : ''}
      ${!gear.disabled && gear.blocker && gear.cost ? `<p class="subtext">${escape(gear.blocker)}</p>` : ''}
      ${yard?.work ? `<p>Yard work finishes on day ${yard.work.readyDay}.</p>` : yard && !yard.blocker && !yard.laidUp
        ? button('hull-service', id + '|overhaul', 'Overhaul · ' + money(yard.overhaul), s.guard()) : ''}
      </li>`;
    }).join('')}</ul></details>`;
}

export function salvageCompanyPanel(s, region, confirmed) {
  const view = s.getSalvageCompany(region ?? s.region);
  const prize = s.getPrizeRecovery().prize;
  const blocked = Boolean(s.guard());
  const viable = view.scouts.some((row) => !row.blocker);
  return `<section class="contact-dispatch" id="salvage-company" aria-label="Salvage company">
    <h3>Salvage company</h3>
    <details ${view.searches.length ? 'open' : ''}><summary>Survey for wrecks</summary>
      <p class="subtext">A scout can sweep a charted lane for abandoned hulls. Filed bearings go to Tug dispatch and expire after 24 days.</p>
      ${view.searches.length ? `<ul class="intel-evidence">${view.searches.map((order) => `<li>
        <strong>${escape(order.name)}</strong> · ${escape(short(order.from))} → ${escape(short(order.to))} · planned day ${order.eta}
        <p>${escape(order.paused ?? (order.launched ? 'Sweeping the lane.' : 'Heading to the sweep.'))}</p>
        ${button('salvage-survey-recall', order.ship, 'Recall scout', blocked || order.recall)}
      </li>`).join('')}</ul>` : ''}
      ${viable ? `<ul class="intel-evidence">${view.scouts.filter((row) => !row.blocker).map((row) => `<li>
        <strong>${escape(row.name)}</strong> · ${escape(short(row.from))} → ${escape(short(row.to))} · about ${row.days + 1} days · ${row.chance}% discovery
        ${button('salvage-survey', row.id + '|' + (region ?? s.region), 'Send ' + row.name + ' to sweep', blocked)}
      </li>`).join('')}</ul>` : '<p class="subtext">Bring an available scout with survey sensors or probes and a fit observer into this region.</p>'}
      ${view.attempts.length ? `<h4>Survey reports</h4><ul>${view.attempts.slice(0, 5).map((row) =>
        `<li>Day ${row.day} · ${escape(row.name)} · ${escape(row.result)} · survey cost ${money(row.cost)}</li>`).join('')}</ul>` : ''}
    </details>
    ${prize?.licensed && prize.recovery && !prize.yard ? `<div class="card"><strong>${escape(prize.name)} · ${escape(short(prize.port))}</strong>
      <p>Survey ${money(prize.recovery.survey)} · recovery ${money(prize.recovery.tow)} · title ${money(prize.fee)}.</p>
      ${button('prize-action', 'claim-company|' + prize.id, 'Register with the yard · ' + money(prize.fee), blocked || prize.titleBlocker)}
      ${prize.titleBlocker ? `<p class="subtext">${escape(prize.titleBlocker)}</p>` : ''}</div>` : ''}
    ${view.projects.length ? `<h4>Hull stock</h4><ul class="intel-evidence">${view.projects.map((row) => hullPanel(row, confirmed === row.id, blocked)).join('')}</ul>` : ''}
    ${view.sales.length ? `<details open><summary>Salvage sales</summary><ul class="intel-evidence">${view.sales.slice(0, 6).map((row) => `<li>
      <strong>${escape(row.name)} · ${net(row.net)} operating margin</strong>
      <p>Day ${row.day} · yard paid ${money(row.value)} · total project cost ${money(accountCost(row) + row.saleCosts)}.</p>
      <p>Survey ${money(row.survey)} · tow ${money(row.tow)} · title ${money(row.title)} · repair ${money(row.repair)} · upkeep ${money(row.upkeep)}.</p>
      <p>To lender ${money(row.toLender)} · cash received ${money(row.cash)} · net cash after costs ${net(row.cashNet)}.</p>
    </li>`).join('')}</ul></details>` : ''}
    ${supportPanel(s)}
  </section>`;
}
