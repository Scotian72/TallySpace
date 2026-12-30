import {shipProfile} from './art.js';
import {PRIZE,SCREEN} from '../data/fieldOps.js';
import {formatTallies as money} from '../currency.js';
import {localName} from '../engine/Dispatches.js';

export function screenPanel(v,esc){
  const e=v.escort;
  if(!e)return '';
  const clear=v.screenOrder==='clear';
  const status={clear:'Out of action',screen:'Screening · −13 to hit transport',attack:'Attack run',counterattack:'Holding the airlock',withdraw:'Breaking away'};
  const target=(id,title)=>`<button type="button" class="btn-secondary" data-action="aim-contact" data-arg="${id}"
    aria-pressed="${v.aim===id}" ${v.aim===id||v.stopped?'disabled':''}>${title}</button>`;
  return `<section class="escort-track">
    <div class="escort-sprite" aria-hidden="true">${shipProfile({frame:'picket',hardpoints:'light',drive:'sprint',armor:'light',sensors:'nav'},
      {condition:100*e.enemyHull/SCREEN.hull,label:'Escort cutter',seed:'escort-cutter'})}</div>
    <strong>◆ Escort cutter · ${status[v.screenOrder]}</strong>
    <div>Hull ${e.enemyHull}/${SCREEN.hull} · Drive ${e.enemyDrive}% · Guns ${e.enemyGuns} · Missiles ${e.shots}</div>
    ${clear?'':`<small>${v.stopped?'Transport stopped. ':''}Clear the cutter by disabling its drive (≤${SCREEN.stop}%), silencing its guns or forcing withdrawal. It fires separately.</small>
    <div class="controls">${target('transport','Target hauler')}${target('escort','Target escort')}</div>`}
  </section>`;
}

export function recoveryPanel(s,esc,modal=false){
  const v=s.transportView(),p=s.salvageRegistry.prize;
  if(!v){
    if(modal||p?.kind!=='transport')return '';
    return `<section class="transport-panel"><strong>${esc(p.name)} · ${esc(localName(p.port))}</strong>
      <p>${p.due?(p.delivery?.mode==='fly'?'Flying':'Under tow')+' · ETA day '+p.due:'Berthed · Bridge → Wrecks and prizes'}</p>
      ${s.shoreLeave.filter(l=>l.prizeDue&&l.port===p.port).map(l=>esc(l.person.name)+' · '+(l.prizeDue>s.day?'on watch':'awaiting pickup')).join(' · ')}
    </section>`;
  }
  return `<form class="transport-panel" data-transport>
    <h3>Commandeered transport · hull ${v.hull}% · drive ${v.drive}%</h3>
    <p>Recover it today or let the crew keep it. Cargo already in your hold is yours. The remaining load goes to the destination locker if you take the ship.</p>
    <label>Delivery berth <select name="berth">${v.ports.map(p=>`<option value="${esc(p.port)}">${esc(p.name)}${p.hq?' · HQ':''}${p.broker?' · off-book':' · storage'}</option>`).join('')}</select></label>
    <p>Off-book title · ${money(11600+v.hull*40)} at a shadow port. Meet the hull there. Commissioning brings a warrant on the new ship.</p>
    <fieldset><legend>Prize crew · up to ${v.maximum}</legend>
    ${v.crew.map(c=>`<label class="boarding-candidate"><input name="crew" value="${c.index}" type="checkbox">
      <span>${esc(c.name)}<small>Navigation ${c.pilot} · Engineering ${c.repair}</small></span></label>`).join('')||'No spare crew. A tug can provide its own watch.'}
    </fieldset>
    <p>Flight requires ${PRIZE.flightHull}% hull and Navigation ${PRIZE.pilot}${v.patch?' plus Engineering '+PRIZE.engineer+' to patch the drive':''}. A tow can run without your crew. Your people stay on payroll and await pickup at the berth.</p>
    <div data-transport-orders>${recoveryOrders(s,v,v.ports[0],[])}</div>
    <button type="submit" name="mode" value="release" class="link-btn">Leave the hull · keep cargo</button>
  </form>`;
}
function recoveryOrders(s,v,p,team){
  if(!p)return '<p>No open berth.</p>';
  const short=s.activeCrew().length-team.length<s.ship.minCrew;
  const issue=team.length>v.maximum?'Leave one fit person aboard.':null;
  const fly=issue??(v.hull<PRIZE.flightHull?'Hull too weak to fly.':!team.some(c=>c.pilot>=PRIZE.pilot)?'Choose a pilot to fly.':
    v.patch&&!team.some(c=>c.repair>=PRIZE.engineer)?'Choose an engineer for drive repairs.':null);
  const button=(id,title,blocked)=>`<button type="submit" class="btn-secondary" name="mode" value="${id}" ${blocked||s.company.cash<p[id].fee?'disabled':''}>
      ${title} · ${money(p[id].fee)} · ETA D${s.day+p[id].days}</button>`;
  return `<div class="controls">${button('fly','Fly home',fly)}${button('tow','Hire tow',issue)}</div>
    ${short?'<p class="warning">Below minimum crew. The flagship needs '+s.ship.minCrew+' fit hands to fly. Hire locally or arrange pickup.</p>':''}
    <small>${fly??'Crew ready.'} Cash available · ${money(s.company.cash)}</small>`;
}
export function refreshRecovery(s,form){
  const v=s.transportView();
  if(!v)return;
  const data=new FormData(form);
  const team=v.crew.filter(c=>data.getAll('crew').includes(String(c.index)));
  form.querySelector('[data-transport-orders]').innerHTML=recoveryOrders(s,v,v.ports.find(p=>p.port===data.get('berth')),team);
}
