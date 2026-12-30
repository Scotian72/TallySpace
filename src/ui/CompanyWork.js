import { formatTallies as money } from '../currency.js';
import { systemById } from '../data/systems.js';
import { avatar } from './art.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const port = (id) => systemById[id].short;

export function companyOffer(s, work, { inOffice = false } = {}) {
  if (!work) return '';
  const { contract, quote, callDay, broker, pickup, destination, urgent, trusted, blocker, receipt } = work;
  const inactive = Boolean(s.guard());
  let body;
  if (blocker) {
    body = `<p>${esc(blocker)}</p>`;
  } else if (quote) {
    const protection = work.protectedBooking;
    body = `<p>Agreed fee ${money(quote.fee)} · ${Math.round(quote.depositRate * 100)}% on departure</p>
      <div class="deck-actions">${work.atPickup
        ? `<button type="button" data-action="direct-depart" data-arg="${esc(contract.id)}" ${inactive || work.bookingBlocker ? 'disabled' : ''}>Sign and launch</button>
          ${protection ? `<button type="button" data-action="direct-depart" data-arg="${esc(contract.id)}|hired" ${inactive || protection.blocker ? 'disabled' : ''}>Hire escort (${money(protection.cost)}) and launch</button>` : ''}`
        : `<button type="button" data-action="direct-pickup" data-arg="${esc(pickup)}" ${inactive ? 'disabled' : ''}>Show pickup on chart</button>`}</div>
      ${work.atPickup && (protection?.blocker ?? work.bookingBlocker) ? `<p class="subtext">${esc(protection?.blocker ?? work.bookingBlocker)}</p>` : ''}
      <p class="subtext">Terms expire when the tender closes. Your company signs and receives the advance on departure.</p>`;
  } else {
    const opened = work.opened;
    body = `<p>${money(contract.payout)} at the listed rate. ${esc(work.speaker??'Company desk')} negotiates. Choose a 35% advance or ask for ${8+work.bonus}% more at the standard advance.</p>
      <div class="deck-actions">
        <button type="button" data-action="direct-negotiate" data-arg="${esc(work.id)}|${opened}|listed" ${inactive ? 'disabled' : ''}>Agree to 35% up front</button>
        <button type="button" class="btn-secondary" data-action="direct-negotiate" data-arg="${esc(work.id)}|${opened}|counter" ${inactive ? 'disabled' : ''}>Counter at ${money(Math.round(contract.payout * work.rate))}</button>
      </div>
      ${work.counterBlocker ? `<p class="subtext">${esc(work.counterBlocker)}</p>` : ''}`;
  }
  const cover = !blocker && contract ? `<div class="deck-actions"><button type="button" class="btn-ghost" data-action="direct-pass" data-arg="${esc(work.id)}|${work.opened}" ${inactive ? 'disabled' : ''}>Tell the broker to book cover</button></div>` : '';
  return `<section class="company-offer ${inOffice ? '' : 'card'}" ${inOffice ? '' : 'id="company-call" tabindex="-1"'}>
    ${inOffice ? '' : `<div class="intel-person">${work.contact ? avatar({ name: work.contact }, 56) : ''}<div><h3>${esc(broker)}</h3><p class="subtext">${callDay ? `Incoming call · Day ${callDay} · ` : ''}${esc(work.contact)}</p></div></div>`}
    ${contract ? `<p><strong>${urgent ? 'Urgent cover' : trusted ? 'Preferred carrier offer' : 'Open shipment'}</strong> · ${esc(port(pickup))} → ${esc(port(destination))}</p>
      <p>${esc(contract.description)} Load by day ${contract.expiryDay}.</p>` : ''}
    ${body}${cover}
    ${receipt && !contract ? `<p class="subtext">Last shipment · Day ${receipt.day} · ${esc(receipt.carrier || 'No carrier')} · ${esc(receipt.result)}</p>` : ''}
  </section>`;
}
