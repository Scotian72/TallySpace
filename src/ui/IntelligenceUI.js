import { peoples, localPeople } from '../data/peoples.js';
import { COMPANY_BY_ID, COMPANIES, COMPANY_TIERS } from '../data/companies.js';
import { GATES, REGIONS } from '../data/regions.js';
import { CARRIER_RULES, DEMAND_ROUTES } from '../data/demand.js';
import { RIVAL } from '../data/reach.js';
import { systemById, systemsIn } from '../data/systems.js';
import { carrierBranches, carrierOperation } from '../engine/CompanyMarket.js';
import { chartKnown } from '../engine/Contacts.js';
import { MARROW_INQUIRY as Q } from '../engine/Intelligence.js';
import { gateOnChart } from '../engine/Regions.js';
import { formatTallies as money } from '../currency.js';
import { avatar, icon } from './art.js';

const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const port = (id) => systemById[id]?.short ?? id;
const chart = (id, label = `Show ${port(id)} on chart`) =>
  `<button type="button" class="link-btn" data-action="company-port" data-arg="${esc(id)}">${esc(label)}</button>`;
export const profileLink = (kind, id, label) =>
  `<button type="button" class="link-btn" data-action="intel-profile" data-arg="${esc(kind)}|${esc(id)}">${esc(label)}</button>`;

export function informedBid(rights, blocked = false) {
  const quote = rights.intelligence;
  if (!quote) return '';
  const why = quote.blocker ?? quote.fundingBlocker ?? quote.reason;
  return `<div class="route-bid">
    <p>Vesta register from day ${quote.evidence.day} · Marrow rate ${money(quote.incumbent)} per load.
      ${quote.evidence.early ? 'The recorded miss lets you request an early review.' : ''}</p>
    <button type="button" class="btn-secondary" data-action="demand-bid" data-arg="vesta|intelligence" ${blocked || why ? 'disabled' : ''}>Bid with the Vesta register · ${money(quote.fee)}</button>
    ${why ? `<p class="subtext">${esc(why)}</p>` : ''}</div>`;
}

function evidence(view) {
  const items = [];
  if (view.opened) items.push(`<li><strong>Lead · Unverified</strong><small>Day ${view.opened} · ${esc(Q.contact)}, Arclight</small><p>A clerk says a Marrow Line parts shipment failed to reach Vesta.</p></li>`);
  if (view.dispatch) items.push(`<li><strong>Dispatch tally · Recorded</strong><small>Day ${view.dispatch.day} · New Canaan waybills</small><p>Marrow Line logged ${view.dispatch.delivered} full and ${view.dispatch.missed} missed or short Vesta shipments.</p></li>`);
  if (view.report) items.push(`<li><strong>Buyer’s register · ${view.stale ? 'Out of date' : 'Corroborated'}</strong><small>Day ${view.report.day} · ${view.report.via === 'clerk' ? 'Relay copy supplied by the dispatch clerk' : 'Vesta cooperative shipping desk'}</small>
    <p>${view.report.holder ? `${esc(view.report.holder)} held first call and had ${view.report.missed} consecutive misses on its current term.` : 'The lane was open at the time of the report.'}</p>
    <p>Next scheduled bid review in that register was day ${view.report.bidDay}. The cooperative can reopen a carrier’s lane after ${CARRIER_RULES.maximumMisses} consecutive misses.</p></li>`);
  return items.length ? `<ul class="intel-evidence">${items.join('')}</ul>` : '';
}

export function investigationPanel(s, { inOffice = false, archive = false } = {}) {
  const v = s.investigationView();
  if (v.phase === 'unseen' || (!archive && v.phase === 'closed') || (v.phase === 'offered' && !v.atOffice && !archive)) return '';
  const action = (id, text, ready = true, primary = false) => `<button type="button" class="${primary ? 'btn-primary' : 'btn-secondary'}" data-action="intelligence-action" data-arg="${id}" ${ready && v.legal ? '' : 'disabled'}>${esc(text)}</button>`;
  let body;
  if (v.phase === 'offered') {
    body = `<p>Leena wants to know if Marrow Line still has first call on Vesta parts. Start at the New Canaan dispatch desk, then check the buyer’s register at Vesta Ring.</p>
      <p class="subtext">${money(Q.fee)} for a verified report. Accept by day ${v.due}. You get ${Q.deadlineDays} days to file after accepting.</p>
      ${!v.funded ? '<p class="warning">The buyer needs more cash before it can reserve your fee.</p>' : ''}
      <div class="controls">${action('accept', 'Accept confidential brief', v.atOffice && v.funded, true)}${action('pass', 'Pass on the brief', v.atOffice)}</div>`;
  } else if (v.phase === 'active') {
    const plan = !v.dispatch ? `Check the dispatch record at ${chart(Q.dispatch, 'New Canaan')}.`
      : !v.report || v.stale ? `Check the carrier register at ${chart(Q.receiving, 'Vesta Ring')}.`
        : `File with Leena at ${chart(Q.office, 'Arclight')} or from the desk at ${chart(Q.receiving, 'Vesta Ring')}.`;
    body = `<p><strong>Due day ${v.due}</strong> · ${money(Q.fee)} reserved by the buyer</p><p>${plan}</p>${archive ? evidence(v) : ''}
      <div class="controls">${!v.dispatch && v.atDispatch ? action('read', 'Check New Canaan dispatch record', true, true) : ''}
      ${v.dispatch && v.atReceiving && (!v.report || v.stale) ? action('verify', 'Verify at the Vesta shipping desk', true, true) : ''}
      ${v.dispatch && v.atDispatch && !v.report ? action('pressure', `Press the clerk for a relay copy · ${v.shortcut}%`, true) : ''}
      ${v.canFile && v.report && !v.stale ? action('file', 'File the verified report', true, true) : ''}
      ${v.atOffice && !v.report ? action('tip', `Submit the unverified tip · up to ${money(Q.tipFee)}`) : ''}
      ${action('withdraw', 'Withdraw from the brief')}</div>
      ${v.dispatch && v.atDispatch && !v.report ? '<p class="subtext">The shortcut can expose your company to Marrow Line and end the brief without pay.</p>' : ''}
      ${v.atOffice && !v.report ? '<p class="subtext">Vesta checks the tip against its latest record. A wrong claim costs local standing.</p>' : ''}`;
  } else {
    body = `<p><strong>Closed on day ${v.closed}</strong> · ${esc(v.summary)}</p>${evidence(v)}`;
    if (v.result === 'verified') body += `
      ${v.refresh ? action('refresh', 'Request a current carrier register') : ''}
      ${v.review ? `<p class="subtext">Latest copy · day ${v.review.day} · review day ${v.review.bidDay} · ${v.review.missed} consecutive misses.</p>` : ''}
      ${informedBid(s.getVestaBidView(), s.guard()) || `<p>${chart(Q.receiving, 'Find the Vesta shipping desk')}</p>`}`;
    if (v.warning) body += `<p>Dessa Marrow challenged your access on day ${v.warning}. ${s.day < v.scrutinyUntil ? `Vesta requires local standing 64 until day ${v.scrutinyUntil}.` : 'Vesta’s extra standing requirement has ended.'}</p>`;
    if (v.lostRoute) {
      const rights = s.getVestaBidView();
      body += `<p>Marrow lost first call on day ${v.lostRoute} and announced a rematch.
        ${rights.challenge ? `${esc(rights.challenge.name)} has offered ${money(rights.challenge.fee)} per load for your next term.` : ''}</p>`;
    }
  }
  return `<section class="intel-brief ${inOffice ? 'company-offer' : 'panel'}" aria-label="${esc(Q.title)}">
    <div class="intel-person">${inOffice ? '' : avatar({ name: Q.contact }, 56)}<div><h3>${esc(Q.title)}</h3><p class="subtext">Espionage contract · ${esc(Q.contact)} · ${esc(Q.buyer)}</p></div></div>
    ${body}${archive ? '' : profileLink('company', 'marrow', 'Open the Marrow Line dossier')}</section>`;
}

const list = (heading, entries) => entries.length ? `<section><h4>${heading}</h4><ul>${entries.map((item) => `<li>${item}</li>`).join('')}</ul></section>` : '';

export function populationLink(region){
  const id=localPeople(region);
  return id?profileLink('species',id,peoples[id].name+' · local recruitment'):'';
}

import {communities,seats} from '../data/communities.js';
import {provisions} from '../data/provisions.js';
const serviceNotes={
  human:'15% more course effort outside a personal talent.',
  proti:'Medicine +20%, surgery +12%. Fatigue builds 10% faster.',
  tendu:'Research +20% and signals +10%. Armoured shell, slower recovery.',
  mubb:'Engineering +35%, fabrication +20%. A fit Mubb can cut robot service costs by up to 20%.',
  reptilian:'Negotiation +15% and steady morale. Greater consistency under strain.',
  insectoid:'Tactics +10%, boarding +8% and 20% faster recovery. Damaged hulls strain morale.',
  avian:'Navigation +20% and piloting +16%. Fatigue builds 20% faster.',
  rock:'Geology +35%. Read mineral seams for higher ore yields. Fatigue builds 25% slower.',
  robot:'Android specialists gain 15% less fatigue. Task robots use model ratings.'
};
let comparison;
function fieldGuide(){
  if(!comparison)comparison=`<div class="watch-guide">
    <div class="watch-title">TALLYSPACE <span> / </span> CREW FIELD GUIDE</div>
    ${Object.entries(serviceNotes).map(([key,note])=>{
      const p=peoples[key];
      const draw=(name,rolePreference)=>avatar({name,species:key,showPilot:key==='mubb'&&rolePreference!=='command',rolePreference,morale:80,identity:key==='robot'?'Android':undefined},96);
      return `<div class="watch-species">
        <div>${draw(p.example,'command')}${draw(key==='mubb'?p.example:key==='robot'?'Sable Renn':key==='human'?'Theo Park':p.first[5]+' '+p.last[2],'engineering')}</div>
        <div><strong>${key==='robot'?'Androids':p.name}</strong><small>${p.form}</small><p>${note}</p></div></div>`;
    }).join('')}</div>`;
  return comparison;
}

function peopleProfile(s,p){
  const spec=provisions[p.id],bio=communities[p.id];
  const worlds=p.regions.reduce((n,id)=>n+seats[id].length-1,0);
  const living=p.regions.length>0;
  const places=p.regions.filter(id=>chartKnown(s,id));
  const portrait=p.id==='whalom'?icon('star'):avatar({name:p.example,species:p.id,
    identity:p.id==='robot'?'Android':undefined,rolePreference:'command',morale:80},96);
  return `<article class="people-record">
    <div class="people-id">${portrait}<div><small>${p.form}</small><h3>${p.name}</h3>
    <span>${p.id==='whalom'?'Archive':p.id==='robot'?'Contact':'Example name'} · ${p.example}</span></div></div>
    ${bio?`<p class="tags"><span class="tag">${bio.native?'Native':'Newcomer'}</span><span class="tag">${bio.life} years</span><span class="tag">${worlds} worlds</span></p>
    <p><strong>${bio.trade}</strong> · ${bio.temper}. Individual histories vary.</p>`:''}
    ${p.id==='mubb'?`<details><summary>Open the frame · meet Pimi Rook</summary>
      <div class="people-id">${avatar({name:p.example,species:'mubb',showPilot:true},144)}
        <p>Actual height 6 inches. The harness, shell and service headset travel between frames.</p></div></details>`:''}
    <p>${p.history}</p>
    ${spec?`<h4>${spec.council}</h4>
      <p>${spec.food} · ${spec.kit} (+6% in ${spec.role}). Buy personal supplies in a flagship crew profile.</p>
      ${living?`<p>Local outfitters give their own crews 30% off and ${peoples[spec.ally].name} crews 15% under a supply agreement. Other imports require 60 standing for equipment.</p>`:''}`:''}
    <h4>${p.id==='whalom'?'Status':'Aboard ship'}</h4><p>${serviceNotes[p.id]??p.work}</p>
    ${living?`<h4>Recruitment · ${places.length} of ${p.regions.length} regions charted</h4>
      <p class="subtext">Local applicants are more common here. Port authorities and employers vary.</p>
      <div class="controls">${places.map(id=>profileLink('region',id,REGIONS[id].name)).join('')}</div>`:''}
  </article>`;
}

function regionProfile(s, region, companies, factions) {
  const stops = systemsIn(region.id);
  const powers = [...new Set(stops.map(({ id }) => s.factionOf(id)))].map((id) => factions.find((f) => f.id === id)).filter(Boolean);
  const gates = GATES.filter((gate) => gateOnChart(s, gate) && [gate.a, gate.b].some((id) => systemById[id].region === region.id));
  return `<h3>${icon('star')} ${esc(region.name)}</h3><p>${esc(region.description)}</p>${populationLink(region.id)}
    <p class="subtext">${stops.filter(({ wild }) => !wild).length} ports · ${stops.filter(({ yard }) => yard).length} shipyards · Threat and port services from the chart</p>
    <button type="button" class="link-btn" data-action="map-region" data-arg="${esc(region.id)}">Open sector chart</button>
    ${seats[region.id]?`<h4>${seats[region.id][0]} · inhabited worlds</h4>
      <div class="controls">${stops.filter(p=>p.settledWorld).map(p=>chart(p.id,p.settledWorld+' · '+p.short)).join('')}</div>`:''}
    <div class="intel-columns">
      ${list('Ports and surveys', stops.map((stop) => `${chart(stop.id, stop.name)} <small>${stop.wild ? 'Survey site' : stop.yard ? 'Shipyard' : 'Port'} · Security ${s.securityOf(stop.id)}</small>`))}
      <div>${list('Known jumps', gates.map(({ a, b }) => `${chart(a, port(a))} to ${chart(b, port(b))}`))}
        ${list('Powers', powers.map((f) => profileLink('faction', f.id, f.name)))}
        ${list('Companies based here', companies.filter((c) => systemById[c.home].region === region.id).map((c) => profileLink('company', c.id, c.name)))}</div>
    </div>`;
}

function factionProfile(s, f, companies) {
  const regions = [...new Set(f.stations.map((id) => systemById[id].region))];
  const conflicts = s.getCrisisView().filter((c) => c.status !== 'waiting' && c.sides.includes(f.id));
  return `<h3>${icon('hull')} ${esc(f.name)}</h3><p>${esc(f.blurb)}</p>
    <p><strong>Standing ${Math.round(f.standing)}</strong> · ${esc(f.label)} · ${f.hostile ? 'Hostile ports' : f.ally ? 'Allied ports' : 'Ordinary port access'}</p>
    <div class="intel-columns">${list('Ports under their flag', f.stations.map((id) => chart(id, port(id))))}
      <div>${list('Regions', regions.map((id) => profileLink('region', id, REGIONS[id].name)))}
      ${list('Conflict record', conflicts.map((c) => `${esc(c.title)} · ${c.status === 'open' ? `${c.daysLeft} days left` : 'Settled'}`))}
      ${list('Companies based at their ports', companies.filter((c) => f.stations.includes(c.home)).map((c) => profileLink('company', c.id, c.name)))}</div></div>`;
}

function companyLedger(s, id, operation) {
  const b = s.getCompanyAccounts(id);
  if (!b || operation?.model === 'closed') return '';
  const service = b.suspended ? 'New work suspended' : b.due ? 'Service due' : 'In service';
  return `<section class="works firm-ledger">
    <h4>Operating account · ${money(b.cash)} available</h4>
    <dl>
      <div><dt>${operation ? 'Ships' : 'Operating units'}</dt><dd>${b.units} active · ${money(b.invested)} invested</dd>
      <dd>${esc(b.decision)}${b.ready ? ' · ready day ' + b.ready : ''}</dd></div>
      <div><dt class="${b.due ? 'bad' : ''}">${service}</dt><dd>${b.wear}% wear · ${b.service} services</dd>
      <dd>${money(b.spent)} spent · ${b.kits} local kits</dd></div>
    </dl>
    <p class="subtext">Reviewed weekly · Service due at 70% wear. At 95% new postings stop until repairs clear.</p>
    <details><summary>Trading history</summary>
      ${!operation ? `<p>Local sales ${money(b.sales)} · Operating bills paid ${money(b.overhead)} · Equipment sold ${b.sold}</p>
      <p>Ore premiums ${money(b.ore)} · Salvage purchases ${money(b.recovered)} · Raiding losses ${money(b.raided)}</p>` : ''}
      <p>Contract Centre payouts ${money(b.fees)} · Accepted fees are reserved before departure.</p>
    </details>
  </section>`;
}

function companyProfile(s, company, factions) {
  const operation = carrierOperation(s, company.id);
  const route = DEMAND_ROUTES.find(({ id }) => operation?.route === id);
  const knownRoute = route && [route.from, route.to].every((id) => chartKnown(s, systemById[id].region));
  const branches = carrierBranches(s, company.id).filter((id) => chartKnown(s, systemById[id].region));
  const named = company.id === 'marrow' ? RIVAL.owner : company.id === 'vesta-farm' ? Q.contact : null;
  const faction = factions.find(({ id }) => id === s.factionOf(company.home));
  const update = knownRoute ? s.demand[route.id].competition.update : null;
  const services = company.types.length ? company.types.join(', ') : 'See the local contract board';
  return `<div class="intel-person">${named ? avatar({ name: named }, 70) : icon('yard')}<div><h3>${esc(company.name)}</h3><p class="subtext">${esc(company.industry)} · ${esc(COMPANY_TIERS[operation?.tier ?? company.tier].label)}${named ? ` · ${esc(named)}` : ''}</p></div></div>
    ${company.id === 'marrow' ? `<p>${esc(RIVAL.founded)}</p>` : ''}
    <p>Registered in ${chart(company.home, port(company.home))}, ${profileLink('region', systemById[company.home].region, REGIONS[systemById[company.home].region].name)}.
    ${faction ? `Port authority ${profileLink('faction', faction.id, faction.name)}.` : ''}</p>
    <p class="subtext">Public registry · ${esc(services)}</p>
    ${companyLedger(s,company.id,operation)}
    ${knownRoute ? `<p><strong>Registered lane</strong> · ${chart(route.from, port(route.from))} to ${chart(route.to, port(route.to))} · ${operation.model === 'closed' ? 'Closed' : operation.holdsRoute ? 'Holds first call' : operation.model === 'escort' ? 'Escort service' : 'Freight carrier'}</p>` : ''}
    ${list('Branch offices', branches.map((id) => chart(id, port(id))))}
    ${update ? `<p class="subtext">Lane bulletin · Day ${update.day} · ${esc(update.text)}</p>` : ''}
    ${company.id === 'marrow' ? `<p>${profileLink('company', 'vesta-farm', 'Open buyer profile')}</p>${investigationPanel(s, {archive:true})}` : ''}
    ${company.id === 'vesta-farm' ? `<p>Office at ${chart(Q.office, 'Arclight Yard')}. ${profileLink('company', 'marrow', 'Open Marrow Line profile')}</p>` : ''}`;
}

export function profilesPanel(s, selection) {
  const factions = s.getFactionView();
  const regions = Object.values(REGIONS).filter(({ id }) => chartKnown(s, id));
  const companies = COMPANIES.filter(({ home }) => chartKnown(s, systemById[home].region));
  const groups = [['species','Species',Object.entries(peoples).map(([id,p])=>({id,...p}))],['region', 'Regions', regions], ['faction', 'Factions', factions], ['company', 'Companies', companies]];
  const [kind, id] = String(selection ?? '').split('|');
  const group = groups.find(([key]) => key === kind);
  const selected = group?.[2].find((row) => row.id === id) ?? REGIONS[s.region];
  const type = selected.id === id && group?.[2].includes(selected) ? kind : 'region';
  const options = groups.map(([key, label, rows]) => `<optgroup label="${label}">${[...rows].sort((a, b) => a.name.localeCompare(b.name)).map((row) =>
    `<option value="${key}|${esc(row.id)}" ${key === type && row.id === selected.id ? 'selected' : ''}>${esc(row.name)}</option>`).join('')}</optgroup>`).join('');
  return `<section class="panel intel-profiles" id="intel-profiles" aria-labelledby="intel-heading" tabindex="-1">
    <div class="panel-head"><h2 id="intel-heading">Intelligence profiles</h2><label>Profile <select data-action="intel-profile-select">${options}</select></label></div>
    <nav class="controls people-index" aria-label="Species records">${Object.entries(peoples).map(([key,p])=>profileLink('species',key,p.name)).join('')}</nav>
    <details><summary>Compare crew portraits and abilities</summary>${fieldGuide()}</details>
    ${type==='species'?peopleProfile(s,selected):type === 'company' ? companyProfile(s, COMPANY_BY_ID[selected.id], factions)
      : type === 'faction' ? factionProfile(s, selected, companies) : regionProfile(s, selected, companies, factions)}
  </section>`;
}
