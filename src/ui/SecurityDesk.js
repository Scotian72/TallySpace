import { SECURITY as R } from '../data/signalRaids.js';
import { COMPANY_BY_ID } from '../data/companies.js';
import { view } from '../engine/SignalRaids.js';
import { localName } from '../engine/Dispatches.js';
import { formatTallies as money } from '../currency.js';

export function securityAlert(s,esc){
  const t=s.watch.threats[0];
  if(!t)return '';
  return `<div class="alert alert--danger"><span><b>Dispatch copied</b> · ${esc(t.label)} · ${t.load?'before docking':'before day '+t.due}</span>
    <button type="button" class="btn-secondary btn-small" data-action="dispatch-open" data-arg="security-watch">Review threat</button></div>`;
}

export function securityDesk(s,esc,button){
  const b=s.watch,v=view(s),l=v.lead,row=l?.row,a=b.stats;
  const low=price=>s.company.cash<price;
  const guard=t=>`<div class="post-strip breach"><span><b>${esc(COMPANY_BY_ID[t.id].name)}</b> copied ${esc(t.source)}.
    <br>${esc(t.label)} · ${t.load?(t.load.startsWith('ore|')?'interception risk at midpoint':'risk of cargo loss at arrival'):'up to '+money(Math.min(t.limit,v.vault))+' at risk on day '+t.due}</span>
    ${t.guarded?'<strong>Guard lost contact · normal defences only</strong>':button('intel-guard','Send guards · '+money(R.guardPrice)+' · '+R.guardChance+'%',t.serial,low(R.guardPrice))}</div>`;
  const targets=v.available.map(r=>`<div class="post-strip"><span><b>${esc(r.firm)}</b><br><small>${r.escort?'Escorted':'Unescorted'} · clears D${r.due}</small></span>
    ${button('intel-scan','Copy · '+r.chance+'%',esc(r.key),!v.canScan)}</div>`).join('');
  const blocked=!v.atPort||s.comms.witness||low(R.raidCost);
  return `<section id="security-watch" tabindex="-1" aria-labelledby="watch-heading">
    <div class="post-strip"><h3 id="watch-heading">◈ Counterintelligence</h3>
      <strong>${v.secure?'Sealed through day '+b.secureUntil:'Standard dispatches'}</strong></div>
    ${b.threats.map(guard).join('')}
    <div class="post-grid">
    <article>
      <h3>Company vault · ${esc(localName(b.port))}</h3>
      <p><strong>${money(v.vault)} exposed</strong> · ${R.share}% of available cash, up to ${money(R.vaultCap)}. Staying here improves the defence.</p>
      <p>Orders and reports can expose the address. A copied freight waybill can expose a shipment. Drones and escorts reduce the risk.</p>
      ${v.secure?'':button('intel-seal','Seal dispatches · '+money(R.sealPrice),'',low(R.sealPrice))}
      <p class="subtext">Sealing cuts the chance of new leaks by about 80% for ${R.sealDays} days. Existing copies stay valid.</p>
      ${s.ship.location===b.port?'<small>Dock at another port to move the vault.</small>':
      button('intel-move','Move vault here · '+money(R.relocatePrice),'',!v.atPort||low(R.relocatePrice))}
      <p>${a.copies} copied · ${a.blocked} leaks prevented · ${a.stops} raids stopped</p>
      <small>Vault losses ${money(a.losses)} · cargo hits ${a.lostLoads}<br>Sponsor buybacks ${money(a.buybacks)}<br>Security and raid expenses ${money(a.spent)}</small>
    </article>
    <article>
      <h3>${l?'Copied dispatch · '+esc(l.firm):'Intercept local traffic'}</h3>
      <p>Illegal · ${money(R.raidCost)} per attempt. Copying and raiding each launch a witness drone. Stop it or face identification.</p>
      ${l?`<p class="good">One raid through day ${l.until}. The firm will reinforce security for 21 days.</p>
        ${row?`<p>${esc(row.cargo)} · ${esc(localName(row.from))} → ${esc(localName(row.to))}<br>${row.escort?'Escorted':'Unescorted'} · dock at destination before day ${row.due}.</p>
        ${button('intel-shipment','Ambush · '+row.chance+'%','',blocked||s.ship.location!==row.to)}`:'<p>Shipment cleared. Only the vault lead remains.</p>'}
        <p>Vault · ${esc(localName(l.vault))} · up to ${money(l.balance)}</p>
        ${button('intel-vault','Raid vault · '+l.vaultOdds+'%','',blocked||!l.balance||s.ship.location!==l.vault)}
        ${button('intel-discard','Discard lead')}`:
      `<p class="subtext">One intercept a week, shared with warrants. Choose the shipment or the company vault after copying.</p>
      ${!v.atPort?'<p>Dock to look for dispatches.</p>':targets||'<p>No live dispatches here. Branch couriers clear on day 6 of each week. Watch live freight departures too.</p>'}
      ${v.atPort&&!v.canScan?'<p class="subtext">Check available cash, the weekly intercept limit and any witness in flight.</p>':''}`}
      <p><strong>${money(a.stolen)} taken · ${a.goods} cargo units</strong></p>
    </article></div>
    ${b.log.length?`<details><summary>Incident log · ${b.log.length}</summary><ol>${b.log.map(r=>`<li>D${r.day} · ${esc(r.text)}</li>`).join('')}</ol></details>`:''}
  </section>`;
}
