import { systemById } from '../data/systems.js';
import { operatingView } from '../engine/OperatingAccounts.js';
import { CAPS, due } from '../engine/MillDuty.js';
import { REGIONS } from '../data/regions.js';
import { inbound } from '../engine/DispatchBook.js';
import { demandRoom, recipe } from '../engine/Processing.js';
import { regionalCash } from '../engine/BoardFunds.js';
import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';

const modes=[['solo','Independent'],['shared','Shared bids'],['divert','Shared + local jobs']];
const port=id=>systemById[id].short;

export function dispatchPanel(s,esc,disabled){
  const selected=s.processing.divert?'divert':s.processing.coordinated?'shared':'solo';
  const ships=s.fleet.filter(e=>e.mill);
  const markets=new Map(),funds=new Map();
  function reserve(id,good,units,stage){
    const key=id+'/'+good;
    if(!markets.has(key))markets.set(key,{id,good,incoming:0,planned:0});
    markets.get(key)[stage]+=units;
  }
  for(const row of inbound(s))reserve(row.to,row.good,row.units,'incoming');
  const rows=ships.map(e=>{
    const {mill:m,ship,orders:o}=e;
    const region=systemById[m.home].region;
    const account=operatingView(ship,s.day);
    const standby=due(s,e);
    if(!funds.has(region))funds.set(region,0);
    const intent=!o.hold && o.authority!=='approval' && m.batch && m.intent?.day===s.day?m.intent:null;
    const r=m.batch && recipe(m.batch.kind,m.batch.lots);
    if(intent){
      funds.set(region,funds.get(region)+intent.payout);
      reserve(intent.to,r.good,r.output+m.batch.bonus*m.batch.lots,'planned');
    }
    const state=ship.travelPlan?'Underway':o.hold?'Held':o.authority==='approval'?'Approval needed':
      m.away?'Returning':intent?'Planned':m.batch?'Paid batch':'At berth';
    const info=ship.travelPlan?port(ship.travelPlan.from)+' → '+port(ship.travelPlan.to)+' · '+ship.travelPlan.daysRemaining+'d left':
      intent?r.name+' → '+port(intent.to)+' · '+signed(intent.net)+' projected':
      m.away?'Due back at '+port(m.home):m.note;
    return `<li><div><strong>${esc(ship.name)}</strong> · ${state}
      <small>${esc(info)}</small>
      <small>Home · ${esc(port(m.home))} · ${money(standby)}/day idle</small>
      ${account.days?`<small>Ship net · ${account.days}d · <b class="${account.net<0?'bad':'good'}">${signed(account.net)}</b></small>`:''}</div>
      <label>Standby per wait
        <select aria-label="Standby per wait for ${esc(ship.name)}" data-action="fleet-order" data-ship="${esc(e.id)}" data-field="standbyLimit" ${disabled?'disabled':''}>
          <option value="">No cap</option>
          ${CAPS.map(n=>`<option value="${n}" ${o.standbyLimit===n?'selected':''}>${n?money(n):'First check'}</option>`).join('')}
        </select>
      </label>
      <button type="button" class="btn-secondary" data-action="hq-ship-orders" data-arg="${esc(e.id)}">Ship orders</button></li>`;
  });
  const bids=Array.from(markets.values(),({id,good,incoming,planned})=>{
    const room=Math.max(0,demandRoom(s,id,good).room);
    const total=incoming+planned;
    return `<div><strong>${esc(port(id))} · ${good}</strong>
      <meter min="0" max="${Math.max(1,room)}" value="${Math.min(room,total)}" aria-label="Buyer capacity covered"></meter>
      <small>${incoming} inbound + ${planned} planned · ${room} wanted</small>
      ${total>room?'<span class="warning">'+(total-room)+' above current demand</span>':''}</div>`;
  });
  return `<section class="panel mill-desk hq-batches" id="hq-batches" tabindex="-1">
    <div class="panel-head"><h2>Processing dispatch</h2><span class="subtext">${ships.length} assigned · Day ${s.day}</span></div>
    <div class="controls">${modes.map(([mode,label])=>`<button type="button" data-action="processor" data-arg="dispatch|${mode}"
      class="${mode===selected?'btn-primary':'btn-secondary'}" aria-pressed="${mode===selected}" ${disabled?'disabled':''}>${label}</button>`).join('')}</div>
    <p>${selected==='solo'?'Each captain prices batches separately. Multiple ships may chase the same buyer.':'HQ checks incoming cargo, buyer demand and regional funds each watch. Paid batches go first. Plans can change until departure.'}</p>
    ${selected==='divert'?'<p>Empty ships may haul local freight and return when processing cannot meet their minimum. Paid cargo stays assigned.</p>':''}
    ${funds.size?`<div class="dispatch-markets">${[...funds].map(([id,planned])=>`<div><strong>${esc(REGIONS[id].short)} · freight fund</strong><small>${money(regionalCash(s,id))} available · ${money(planned)} planned</small></div>`).join('')}${bids.join('')}</div>`:''}
    ${rows.length?`<ul>${rows.join('')}</ul><small>Targets include your flagship’s incoming processed goods. Only accepted deliveries reserve funds. The cap checks another day of wages and berth after an idle watch. Empty ships can return to ordinary work. Paid loads pause for review and wages continue.</small>`:
      '<p>Open Fleet → Standing orders → Processing and standby to assign an independent ship at a yard or processor.</p>'}
  </section>`;
}
