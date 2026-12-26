import { formatTallies as money, formatSignedTallies } from '../currency.js';
import { systemById } from '../data/systems.js';

const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const short = (port) => systemById[port]?.short ?? 'Unavailable';
const modeName = { paid: 'Paid tow', tow: 'Recover intact', strip: 'Strip for materials' };

function towForm(s, view, job, draft) {
  const selected = draft?.job === job.key ? draft : null;
  const options = view.tugs.map((unit) => `<option value="${esc(unit.id)}" ${unit.blocker ? 'disabled' : ''} ${selected?.tug === unit.id ? 'selected' : ''}>${esc(unit.name)} · ${esc(unit.port)} · rating ${unit.rating}${unit.blocker ? ' · ' + esc(unit.blocker) : ''}</option>`).join('');
  const ready = view.tugs.some((unit) => !unit.blocker);
  const escortOptions = view.escorts.map((unit) => `<option value="${esc(unit.id)}" ${selected?.cover === unit.id ? 'selected' : ''}>${esc(unit.name)} · ${esc(unit.port)}</option>`).join('');
  const quote = selected && s.getTowQuote(job.key, selected.tug, selected.cover);
  const blocked = Boolean(s.guard());
  return `<details class="tug-order" ${selected ? 'open' : ''}>
    <summary>${modeName[job.mode]} · ${esc(job.name)} · ${job.fee ? money(job.fee) : 'Company salvage'}</summary>
    <p>${esc(short(job.pickup))} → ${esc(short(job.to))} · tow rating ${job.mass} · collect by day ${job.expires}</p>
    ${job.blocker ? `<p class="subtext">${esc(job.blocker)}</p>` : `<form data-tug-quote class="controls">
      <input type="hidden" name="job" value="${esc(job.key)}">
      <label>Tug <select name="tug" required ${ready ? '' : 'disabled'}><option value="">Choose a tug</option>${options}</select></label>
      <label>Escort <select name="cover">
        <option value="hire" ${selected?.cover === 'hire' ? 'selected' : ''}>Hire cover</option>
        <option value="none" ${selected?.cover === 'none' ? 'selected' : ''}>Sail unescorted</option>
        ${escortOptions}</select></label>
      <button type="submit" class="btn-secondary" ${ready ? '' : 'disabled'}>Quote recovery</button>
    </form>`}
    ${!ready && !job.blocker ? '<p class="subtext">Fit a recovery rig in the mission bay and staff an available auxiliary ship.</p>' : ''}
    ${quote?.blocker ? `<p class="warning">${esc(quote.blocker)}</p>` : quote ? `<div class="card tug-quote">
      <p><strong>${esc(quote.tugName)}</strong> · ${esc(quote.escortName ?? (quote.protection === 'hire' ? 'Hired escort' : 'Unescorted'))} · about ${quote.days} days
        · up to ${quote.risk}% interception risk per loaded leg. If attacked, about ${quote.holdOdds}% to keep the tow on the riskiest leg.</p>
      <p>Fuel ${money(quote.estimate.fuel)} · wages ${money(quote.estimate.wages)} · berth and cover ${money(quote.estimate.fees)}
        ${quote.hireFee ? `(${money(quote.hireFee)} escort up front)` : ''}.</p>
      <p>${quote.fee ? 'Estimated net' : 'Estimated recovery cost'} <strong>${quote.fee ? formatSignedTallies(quote.estimate.net) : money(-quote.estimate.net)}</strong>
        · before provisions, damage and title fees.</p>
      <button type="button" class="btn-primary" data-action="tug-dispatch" data-arg="${esc(quote.tug + ';' + selected.cover + ';' + job.key)}"
        ${blocked ? 'disabled' : ''}>Dispatch ${esc(quote.tugName)}</button></div>` : ''}
  </details>`;
}

export function tugPanel(s, region, draft) {
  const view = s.getTugView(region);
  return `<section class="contact-dispatch" id="tug-operations" aria-label="Tug dispatch">
    <h3>Tug dispatch</h3>
    <p class="subtext">Fit a recovery winch or heavy rig in the mission bay. Escorts travel with the tug, and a raider can break the tow.</p>
    ${view.jobs.length ? `<h4>Active recoveries</h4><ul class="intel-evidence">${view.jobs.map((job) => `<li>
      <strong>${esc(job.tugName)} · ${esc(job.name)}</strong>
      <p>${job.phase === 'pickup' ? 'Heading for pickup' : job.mode === 'strip' ? 'Salvage aboard' : 'Casualty in tow'} · ${job.carrierScreen && job.protection === 'none' ? 'Carrier screen' : esc(job.coverName)} · ${esc(job.home)} · planned delivery day ${job.eta}</p>
      ${job.carrierScreen && job.protection !== 'none' ? '<p>Carrier screen assisted the escort.</p>' : ''}
      ${job.failure || job.paused ? `<p class="warning">${esc(job.failure ?? job.paused)}</p>` : ''}
      ${job.attacks || job.deterred ? `<p>${job.attacks} pirate interceptions · ${job.repelled} fought off or evaded · ${job.deterred} deterred.</p>` : ''}
      <button type="button" class="btn-secondary" data-action="tug-action" data-arg="recall;${job.id}" ${job.failure || s.guard() ? 'disabled' : ''}>Recall recovery</button>
      </li>`).join('')}</ul>` : ''}
    ${view.paid.length ? `<h4>Paid tow jobs</h4>${view.paid.map((job) => towForm(s, view, job, draft)).join('')}` : ''}
    ${view.wrecks.length ? `<h4>Recorded wrecks</h4>${view.wrecks.map((job) => towForm(s, view, job, draft)).join('')}` : ''}
    ${view.bins.length ? `<h4>Salvage at berth</h4><ul>${view.bins.map((bin) => `<li>${esc(short(bin.port))} · ${bin.parts} parts · ${bin.metals} metals
      <button type="button" class="btn-secondary" data-action="tug-action" data-arg="collect;${esc(bin.port)}" ${!bin.here || s.guard() ? 'disabled' : ''}>Collect aboard flagship</button>
    </li>`).join('')}</ul>` : ''}
    ${view.receipts.length ? `<h4>Recovery ledger</h4><ul class="intel-evidence">${view.receipts.slice(0, 6).map((job) => `<li>
      <strong>${esc(job.tugName)} · ${modeName[job.mode]} · ${formatSignedTallies(job.net)} net</strong>
      <p>Day ${job.ended} · ${job.carrierScreen ? (job.protection === 'none' ? 'Carrier screen' : esc(job.coverName) + ' with carrier support') : esc(job.coverName)} · ${esc(job.result)}</p>
      <p>Paid ${money(job.paid)} · fuel used ${money(job.fuelUsed)} · wages ${money(job.costs.wages)} · fees and cover ${money(job.costs.fees)}
        · provisions ${money(job.costs.stores)} · munitions used ${money(job.ammo)} · repairs and damage allowance ${money(job.costs.repair + job.damage)}.</p>
    </li>`).join('')}</ul>` : ''}
  </section>`;
}
