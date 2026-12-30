import { blocker, scan } from '../engine/Expansion.js';
import { operatingView } from '../engine/OperatingAccounts.js';
import { systemById } from '../data/systems.js';
import { REGIONS } from '../data/regions.js';
import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';

const port=id=>systemById[id].short;
function receipt(s,e,esc){
  const m=e.mill,t=m?.move;
  if(!t)return '';
  const net=e.totals.income-t.income-(e.totals.costs-t.costs);
  const adjusted=net+(e.ship.fuel-t.fuel)*t.price;
  return `<li><strong>${esc(e.ship.name)} · ${port(t.from)} → ${port(m.home)}</strong>
    <small>${t.arrived?'Arrived day '+t.arrived+' · transfer cash net '+signed(-t.paid):esc(m.note)}
    <br>Since order · ${signed(net)} cash in ${s.day-t.start}d including transfer<br>${signed(adjusted)} after valuing tank changes at departure prices · original scenario ${signed(t.expected)} over ${t.days}d</small></li>`;
}

function results(s,e,esc){
  const {options,pick,stay,idle,reason,baseline}=scan(s,e);
  if(reason)return '<p>'+esc(reason)+'</p>';
  const hold=stay? signed(stay.total)+' over '+stay.elapsed+'d · '+stay.product+' to '+port(stay.buyer):
    'No open batch. Waiting costs '+money(idle)+'/day.';
  const advisory=pick?'Try '+port(pick.home):options[0]?.edge>0?'Smaller loss at '+port(options[0].home):baseline<0?'Check other work before buying':'Keep this ship here';
  const cards=options.map(r=>{
    const place=systemById[r.home];
    return `<article>
      <small>${esc(REGIONS[place.region].name)} · ${r.moveDays}d to move</small>
      <h3>${port(r.home)} → ${port(r.buyer)}</h3>
      <p>${r.product} · ${r.units} units<br>${r.room} wanted after ${r.incoming} inbound or planned · ${money(r.free)} regional funds left</p>
      <small>Move −${money(r.cost)} · first round trip ${signed(r.net)}<br>After moving and first trip ${signed(r.first)}</small>
      <strong class="${r.balance>0?'good':'warning'}">${signed(r.balance)} · 90-day scenario</strong>
      <small>${r.balance<0 && r.edge>0?'Still a loss · ':''}${signed(r.edge)} vs staying · ${r.peers} other regional processors<br>Current bids · ${signed(r.total)} over ${r.elapsed}d (${r.count} batch${r.count===1?'':'es'})</small>
      <details><summary>Review move</summary>
        <p>${[e.ship.location,...r.path].map(port).join(' → ')}</p>
        <p>Resume work and base ${esc(e.ship.name)} at ${port(r.home)} for ${e.mill?.kind && e.mill.kind!=='best'?esc(e.mill.kind):'any'} processing. This replaces local orders and sets the work region. Stop from Fleet orders.</p>
        <button type="button" class="btn-secondary" data-action="fleet-order" data-arg="${esc(e.id)}|relocate|${r.home}">Move to ${port(r.home)}</button>
      </details></article>`;
  });
  const more=cards.length>3?`<details><summary>Show ${cards.length-3} more markets</summary><div class="market-cards">${cards.slice(3).join('')}</div></details>`:'';
  return `<div class="market-call"><strong>${esc(e.ship.name)} · ${advisory}</strong>
    <p>${s.fleet.filter(x=>x!==e && x.mill?.home===e.ship.location).length} other processors here<br>Stay at ${port(e.ship.location)} · ${hold}</p><small>90 days here · ${signed(baseline)} if ${stay?'work repeats':'left idle'}. ${pick?'':'No move projects a positive net above that result.'}</small></div>
    ${options.length?'<div class="market-cards">'+cards.slice(0,3).join('')+'</div>'+more:'<p>No reachable processor clears the crew, spending, risk and margin limits.</p>'}
    <small>Current bids cover up to three batches at today’s stock and prices. The 90-day scenario assumes repeat demand, 85% working time and equal shares of regional funding. It charges for idle days. Includes materials, processing, crew, berth, fuel, stores, tolls and empty returns. No bids reserved. Delays, repairs and changing demand can erase the margin. Cash results count actual purchases and paid cargo.</small>`;
}

export function expansionPanel(s,scope,selection,esc){
  if(!s.fleet.length)return '';
  const rows=s.fleet.filter(e=>!blocker(s,e)).map(e=>({e,ledger:operatingView(e.ship,s.day),
    peers:s.fleet.filter(x=>x!==e && x.mill?.home===e.ship.location).length}));
  rows.sort((a,b)=>(b.e.idleBill?.cost??0)-(a.e.idleBill?.cost??0)||b.peers-a.peers||a.ledger.net-b.ledger.net);
  const id=scope+'-markets';
  const selected=rows.find(({e})=>selection===id+'|'+e.id)?.e;
  const receipts=s.fleet.map(e=>receipt(s,e,esc)).join('');
  return `<section class="panel market-scan" tabindex="-1" id="${id}">
    <div class="panel-head"><h2>Underserved markets</h2><span class="subtext">Before you buy</span></div>
    ${receipts?'<ul>'+receipts+'</ul>':''}
    ${rows.length?`<p>Check a spare ship for parts and provisions work. Highest idle bills first.</p>
    <label>Ship · recent operating net
    <select data-action="market-scan" aria-label="Scan processing markets for a ship">
    <option value="${id}|">Choose a ship</option>
    ${rows.map(({e,ledger})=>`<option value="${id}|${esc(e.id)}" ${e===selected?'selected':''}>${esc(e.ship.name)} · ${signed(ledger.net)} / ${ledger.days}d</option>`).join('')}</select></label>
    ${selected?results(s,selected,esc):`<button class="btn-secondary" type="button" data-action="market-scan" data-arg="${id}|${esc(rows[0].e.id)}">Scan for ${esc(rows[0].e.ship.name)}</button>`}`:
    '<p>No spare processing ship. Free a docked freighter with three fit crew, space for materials and independent or sector freight authority.</p>'}
  </section>`;
}
