import { cutterOrders } from './CommandUI.js';
import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';
import { systemById } from '../data/systems.js';
import { avatar } from './art.js';
import { BOARDING_ARMOUR, BOARDING_MODES } from '../data/boardingGear.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const short = (port) => systemById[port]?.short ?? 'Uncharted berth';
const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;
const button = (action, arg, label, blocked = false) => `<button type="button" class="btn-secondary" data-action="${action}"
  data-arg="${esc(arg)}" ${blocked ? 'disabled' : ''}>${esc(label)}</button>`;

export function salvageDeskPanel(s) {
  const v = s.getSalvageDesk();
  const order = v.order;
  const hulls = (id) => s.fleet.map(({ id: key, ship }) => `<option value="${esc(key)}" ${id === key ? 'selected' : ''}>${esc(ship.name)} · ${esc(short(ship.location))}</option>`).join('');
  const option = (key, text, value) => `<option value="${esc(key)}" ${key === value ? 'selected' : ''}>${esc(text)}</option>`;
  const region = v.regions.map((r) => option(r.id, r.name, order?.region ?? s.region)).join('');
  return `<details class="panel" id="hq-salvage-desk" ${v.enabled ? 'open' : ''}>
    <summary>Salvage dispatch</summary>
    ${v.lease ? `<p>${v.officer ? esc(v.officer) + ' is on duty.' : 'Post a dispatcher or deputy in Office and dispatch.'}</p>
    <form data-salvage-desk class="controls">
      <label>Sector <select name="region">${region}</select></label>
      <label>Scout <select name="scout" required><option value="">Choose scout</option>${hulls(order?.scout)}</select></label>
      <label>Tug <select name="tug" required><option value="">Choose tug</option>${hulls(order?.tug)}</select></label>
      <label>Escort <select name="escort"><option value="">Hire as needed</option>${hulls(order?.escort)}</select></label>
      <label>Recovery cover <select name="cover">
        ${option('flex', 'Prefer our escort, hire when unavailable', order?.cover ?? 'flex')}
        ${option('own', 'Wait for our escort', order?.cover)}
        ${option('hire', 'Hire every recovery', order?.cover)}</select></label>
      <label>Monthly purchasing cap (GT) <input type="number" name="budget" min="0" max="${v.cap}" required value="${order?.budget ?? 45000}"></label>
      <label>Minimum extra margin (GT) <input type="number" name="minMargin" min="0" max="15000" required value="${order?.minMargin ?? 500}"></label>
      <label><input type="checkbox" name="sideWork" value="yes" ${order?.sideWork ? 'checked' : ''}> Escort may take paid work between recoveries</label>
      <button type="submit" class="btn-primary" ${s.guard() ? 'disabled' : ''}>Authorize salvage dispatch</button>
    </form>` : '<p>Lease an office and appoint a dispatcher to delegate salvage.</p>'}
    ${order ? `<p><strong>${v.enabled ? 'Dispatch authorized' : 'Paused'}</strong> · ${money(v.current.spent)} of ${money(order.budget)} used · resets day ${v.next} · cash reserve ${money(v.reserve)}.</p>
      <p class="subtext">The cap covers approved purchases and yard work. Payroll, berth bills and unexpected emergency expenses are tracked separately. HQ quotes refits against the minimum extra margin.</p>
      <p>${esc(v.status)}</p>
      <p>${count(v.current.scouts, 'scout order')} · ${v.current.recoveries} ${v.current.recoveries === 1 ? 'recovery' : 'recoveries'} · ${count(v.current.sales, 'sale')} · ${count(v.current.hires, 'escort side job')} · ${signed(v.current.sidePaid - v.current.sideCosts)} net on their passages.</p>
      <p class="subtext">Local convoy sponsors have ${money(v.convoyCash)} left for escort fees.</p>
      ${v.side ? `<p>Escort work or return passage to ${esc(short(v.side.home))} in progress.</p>` : ''}
      ${v.enabled ? button('pause-salvage-desk', '', 'Pause salvage dispatch', s.guard()) : ''}` : ''}
    ${v.notes.length ? `<ul class="fleet-reports">${v.notes.slice(0, 6).map((n) => `<li>Day ${n.day} · ${esc(n.text)}</li>`).join('')}</ul>` : ''}
  </details>`;
}

const labels = { pods: 'In escape pod', aboard: 'Aboard the flagship', carrier: 'With a rescue carrier', captive: 'Held for ransom',
  missing: 'Missing', cutter: 'Aboard the surrendered cutter', dead: 'Deceased', released: 'Ashore · see Former crew' };

export function boardingEstimate(quote,convoy=false) {
  return quote.blocker ?? `${quote.chance}% chance to ${convoy?'secure the cargo':'recover the crew'} · ${quote.injury}% injury risk per boarder on success, higher if driven back.`;
}

function cutterPanel(s, row, action) {
  const cutter = row.cutter;
  if (!cutter) return '';
  const plot = () => button('crew-rescue-chart', cutter.port, 'Plot cutter location');
  if (cutter.stage === 'custody') return `<div class="card" data-cutter-id="${row.id}" aria-label="Pirate custody">
    <h4>Pirate custody</h4><p>The survivors are ashore. The team secured ${count(cutter.pirates, 'pirate')} on the cutter near ${esc(short(cutter.port))}.</p>
    <p class="subtext">Clear the pirates to secure the hull for salvage. Each prisoner needs a secure berth and two hold units. A harbor shuttle will release anyone left aboard after day ${cutter.due}.</p>
    <div class="controls">${action('detain-pirates', 'Take pirates prisoner', cutter.prisonerBlocker)}
      ${action('release-pirates', 'Let the pirates go', cutter.choiceBlocker)}${cutter.at ? '' : plot()}</div>
    ${cutter.prisonerBlocker ? `<p class="subtext">${esc(cutter.prisonerBlocker)}</p>` : ''}</div>`;
  return `<div class="card" data-cutter-id="${row.id}" aria-label="Cutter boarding">
    <h4>Board the cutter</h4><p>${esc(short(cutter.port))} · hull ${cutter.hull}% · cross through day ${cutter.due}.</p>
    ${cutter.at ? `${cutterOrders(s, row.id, esc)}<form data-cutter-boarding data-case="${row.id}">
      ${boardingFields(s,cutter)}
      ${action('abandon-cutter', 'Break off')}</form>` : plot()}</div>`;
}

function searchPanel(row, action) {
  const search = row.pursuit;
  const { lead, mission, investigator, hire, fleets, lastPort } = search;
  const contact = row.personal;
  return `<h4>Missing crew</h4>
    <p>${lead ? `Verified sighting near ${esc(short(lead.port))} · usable through day ${lead.until}.`
      : `Last known trail near ${esc(short(lastPort))}.`}
      ${row.due ? ` An independent report is expected after day ${row.due} if no search is active.` : ''}</p>
    ${investigator ? `<p>Investigator due to report on day ${investigator.due}.</p>` : ''}
    ${hire ? `<p>${action('hire-tracer', `Hire investigator · ${money(hire.fee)}`, hire.blocker)}
      <span class="subtext">${esc(hire.blocker ?? `${hire.chance}% chance of a lead · report day ${hire.due}. The fee is paid up front.`)}</span></p>` : ''}
    ${mission ? `<p class="warning">Fleet searching near ${esc(short(mission.port))} · ETA day ${mission.eta} · deadline day ${mission.until}.</p>
      ${action('abort-search', 'Call off fleet search')}` : ''}
    ${fleets.map((fleet) => `<p>${action('send-search', `Send ${fleet.name}`, fleet.blocker, fleet.id)}
      <span class="subtext">${esc(fleet.blocker ?? `${fleet.chance}% recovery chance · ${short(fleet.target)} · ETA day ${fleet.eta} · deadline day ${fleet.until}.`)}</span></p>`).join('')}
    ${!mission && !fleets.length && !search.flown ? '<p class="subtext">Form and crew an auxiliary fleet in the Fleet tab to dispatch a search.</p>' : ''}
    ${search.flown && !mission && !lead && (hire || investigator) ? '<p class="subtext">A further recovery attempt needs a verified sighting.</p>' : ''}
    ${search.flown && !mission && !lead && !hire && !investigator ? '<p class="subtext">The available leads are exhausted. This case remains unresolved.</p>' : ''}
    ${contact?.arrived ? `<div class="card" aria-label="Flagship rescue">
      <h4>Captor contact</h4>
      <p>${contact.talked ? 'The cutter is still within reach. The pirates have closed their channel.' : 'A pirate cutter answers on a private channel. The crew are aboard. You can offer safe passage in exchange for their release.'}</p>
      <div class="controls">${contact.talked ? '' : action('parley-rescue', `Negotiate release · ${contact.chance}%`, contact.blocker)}
        ${action('fight-rescue', 'Engage the pirate cutter', contact.fightBlocker)}</div>
      ${contact.fightBlocker ? `<p class="subtext">${esc(contact.fightBlocker)}</p>` : ''}
      <p class="subtext">Aim for surrender. Heavy damage to the cutter can kill the people held aboard.</p></div>` : contact
      ? `<p>${button('crew-rescue-chart', contact.target, 'Follow lead on the map')} <span class="subtext">${esc(contact.blocker)}</span></p>`
      : button('plot-supply-port', mission?.port ?? lastPort, 'Show search area on map')}`;
}

function incident(s, row) {
  const action = (name, label, blocked = false, id = '') => button('crew-emergency', `${name}|${row.id}|${id}`, label, blocked || s.guard());
  const notes = row.notes.slice(0, 5).map((n) => `<li>Day ${n.day} · ${esc(n.text)}</li>`).join('');
  return `<details ${row.phase !== 'closed' ? 'open' : ''}>
    <summary>${esc(row.name)} lost · day ${row.day} · ${esc(short(row.from))} → ${esc(short(row.to))}</summary>
    ${row.people.length ? `<ul class="intel-evidence">${row.people.map((person) => `<li class="intel-person">${avatar(person, 40)}
      <div><strong>${esc(person.name)}</strong><br><small>${labels[person.fate]}</small></div></li>`).join('')}</ul>` : ''}
    ${row.phase === 'pods' ? `<p class="warning">Pod air through day ${row.due}.${row.sightDay ? ` Other ships may reach them on day ${row.sightDay}.` : ''}</p>
      ${action('rescue', row.from === row.to ? `Recover local pods · ${s.getDailyFuelBurn()} fuel` : 'Recover pods with the flagship', row.rescueBlocker)}
      ${row.rescueBlocker ? `<p class="subtext">${esc(row.rescueBlocker)}</p>` : ''}
      ${row.responders.map((responder) => `<p>${action('send', `Send ${responder.name} · ETA day ${responder.due}`, responder.blocker, responder.id)}
        ${esc(responder.blocker ?? '')}</p>`).join('')}
      ${button('plot-supply-port', row.from, 'Show pickup lane')}
    ` : row.phase === 'carrier' || row.phase === 'ransom' ? `<p class="warning">${row.phase === 'ransom' ? 'Pirates demand ransom' : 'A carrier requests a rescue fee'}
      · ${money(row.fee)} · respond through day ${row.due}.</p>
      <p>${row.phase === 'ransom' ? 'Declining or letting the deadline pass breaks contact. You can then hire an investigator or send a fleet after the crew.'
        : 'The survivors will go ashore if you decline the charge. It costs standing at the landing port.'}</p>
      ${action('pay', (row.phase === 'ransom' ? 'Pay ransom · ' : 'Pay rescue fee · ') + money(row.fee), !row.pay)}
      ${action('decline', row.phase === 'ransom' ? 'Decline ransom' : 'Decline the carrier fee')}
    ` : row.cutter ? cutterPanel(s, row, action) : row.pursuit ? searchPanel(row, action) : ''}
    ${notes ? `<ul class="fleet-reports">${notes}</ul>` : ''}</details>`;
}

export function crewEmergenciesPanel(s, sectionId) {
  const list = s.getCrewDisasters();
  if (!list.length) return '';
  return `<section class="contact-dispatch" id="${sectionId}" aria-label="Crew emergencies">
    <h3>Crew emergencies</h3>
    <p class="subtext">${count(s.stats.destroyedShips ?? 0, 'ship')} destroyed · ${count(s.stats.crewDeaths ?? 0, 'confirmed crew death')}.</p>
    ${list.filter((row, i) => i < 10 || row.phase === 'boarding').map((row) => incident(s, row)).join('')}
  </section>`;
}

function boardingFields(s,cutter,convoy=false){
  return `<fieldset><legend>Boarding team</legend><p class="subtext">Send up to three fit crew and leave at least one aboard the flagship.</p>
      <div class="controls">${cutter.candidates.map((crew) => `<label class="boarding-candidate">
        <input type="checkbox" name="boarder" value="${crew.index}" ${cutter.recommended.includes(crew.index) ? 'checked' : ''} ${crew.fit ? '' : 'disabled'}>
        <span>${esc(crew.name)}<small>${crew.fit ? `Boarding team rating ${crew.tactical} · Engineering ${crew.engineering}${crew.marine ? ' · Marine' : ''}` : 'Off duty'}</small></span></label>`).join('')}
      </div></fieldset>
      <label>Boarding weapons <select name="boardingMode">${Object.entries(BOARDING_MODES).map(([id, mode]) =>
        `<option value="${id}">${esc(mode.label)}</option>`).join('')}</select></label>
      <p class="subtext">${esc(BOARDING_ARMOUR[cutter.gear.armour].label)} · ${cutter.gear.cells} surge cartridges aboard</p>
      <p class="subtext" data-boarding-mode-note>${esc(BOARDING_MODES.stun.description)}</p>
      <p><output aria-live="polite">${esc(boardingEstimate(cutter,convoy))}</output></p>
      <button type="submit" class="btn-primary" ${cutter.blocker || (!convoy&&s.guard()) ? 'disabled' : ''}>Board with selected crew</button>`;
}

export function convoyBoardingModal(s,v,scene){
  const q=s.convoyBoardingQuote();
  return `<div class="modal modal--wide modal--combat" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-kicker">Convoy raid · round ${v.round}</div>
    <h2 id="modal-title">${v.enemyDrive<=v.stopAt?'Drive disabled':'Transport stopped'}</h2>
    <strong>${esc(v.manifest)}</strong>
    ${scene}
    <div class="raid-contact">
      <strong>Hull ${Math.round(v.enemyHull)}% · Drive ${v.enemyDrive}% · Guns ${v.enemyGuns}</strong>
      <p>${esc(v.lines.join(' '))}</p>
      <p>One attempt · ${v.room} free hold units. Damaged decks and guns raise injury risk. Overcharge kills a defender on success (−3 reputation).</p>
      <button type="button" class="btn-secondary" data-action="combat" data-arg="run">Call off attack</button>
    </div>
    <form data-cutter-boarding data-convoy>${q.candidates?boardingFields(s,q,true):esc(q.blocker)}</form>
  </div>`;
}
