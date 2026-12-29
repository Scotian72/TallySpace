import { systemById } from '../data/systems.js';
import { FLOORS, CAPS, due } from '../engine/MillDuty.js';
import { pairing } from '../engine/Apprentice.js';
import { practiceProgress } from '../engine/Growth.js';
import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';

export function trainingNote(e,esc){
  const p=pairing(e);
  if(!p)return '';
  const {student,teacher,subject,issue}=p;
  return `<p class="subtext">${esc(student.name)} · ${subject} ${student.attributes[subject]} · ${Math.floor(100*practiceProgress(student,subject))}% to next point.
    ${issue || 'Learning from '+esc(teacher.name)+' on matching jobs. Full results give six practice points, partial results three.'}
    Engineering also counts on processed deliveries and completed mining shifts.</p>`;
}

export function millControls(s,e,select,esc) {
  const {orders:o,mill:m,totals:t}=e;
  const competitors=s.fleet.filter(x=>x!==e && x.mill?.home===(m?.home??e.ship.location));
  const options=[['','Off'],['best','Best margin per day'],['ore','Ore → repair kits'],['metals','Metals → repair kits'],['food','Food → provisions']];
  const spent=m?t.costs-m.costs:0, earned=m?t.income-m.income:0;
  const button=(value,label)=>`<button type="button" class="btn-secondary" data-action="fleet-order" data-arg="${esc(e.id)}|mill|${value}" ${s.isOver?'disabled':''}>${label}</button>`;
  return `<details class="mill-desk" id="mill-duty-${esc(e.id)}" ${m||s.getMiningAssignment(e.id)?'open':''}>
    <summary>Processing and standby · ${m?systemById[m.home].short:'Off'}${o.hold && m?' · Held':''}</summary>
    ${m?`<p>HQ · ${s.processing.divert?'Shared bids and local jobs':s.processing.coordinated?'Shared bids':'Independent bids'}</p>`:''}
    ${competitors.length?`<p class="warning">Shared buyers and stock with ${competitors.map(x=>esc(x.ship.name)).join(', ')}. Another delivery can fill the order while you wait.</p>`:''}
    <div class="fleet-orders">
      ${m?'':`<label>Start at current port${select('mill',options,'')}</label>`}
      <label>Minimum net back empty${select('millFloor',FLOORS.map(n=>[n,money(n)]),o.millFloor??1000)}</label>
      <label>Standby per wait${select('standbyLimit',[['','No cap'],...CAPS.map(n=>[n,n?money(n):'Release at first check'])],o.standbyLimit??'')}</label>
    </div>
    ${m?`<p><strong>${options.find(([v])=>v===m.kind)?.[1]}</strong> · ${esc(m.note)}</p>
      <p>Current run · ${money(earned)} in · ${money(spent)} spent · ${signed(earned-spent)} so far</p>
      ${m.stop?'Stopping at home.':m.batch?`<details><summary>Give up paid materials</summary>${button('discard','Forfeit batch and hold')}</details>`:button('off',m.away?'Stop after return':'Stop and hold')}`:
      '<p>Choose a free ship at a yard, refinery or food producer. Allow freight and independent or sector work with three fit crew. The captain buys and processes local stock, delivers it and returns here.</p>'}
    ${t.millCosts!=null?`<p>Closed runs · ${money(t.millIncome)} paid · ${money(t.millCosts)} spent · <strong>${signed(t.millIncome-t.millCosts)} net</strong></p>`:''}
    ${e.idleBill?.day===s.day?`<p class="warning">This wait · ${money(e.idleBill.cost)} · ${esc(m?.note??'Review mining orders.')}</p>`:''}
    <small>Return loads follow the freight setting below. Estimates assume no paying return. The daily cap covers inputs, processing and departure. Actuals include ship payroll and purchases, including return loads, before financing.</small>
    <small>Idle wages and berth · ${money(due(s,e))}/day. After a missed watch, release an empty solo miner or uncommitted processor to ordinary orders before another day exceeds the cap. Paid batches and return trips pause for review. Wages continue.</small>
  </details>`;
}
