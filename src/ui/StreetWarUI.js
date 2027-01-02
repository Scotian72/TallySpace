import { warnings } from './DiplomacyUI.js';
import { view, bosses } from '../engine/StreetWar.js';
import { rings } from '../engine/Underworld.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';
import { badge } from './UnderworldUI.js';
import { topView } from './Drydock.js';

const port=id=>systemById[id].short;
const side=k=>k==='player'?'Your outfit':rings[k].name;
const plot=id=>'<button type="button" data-action="company-port" data-arg="'+id+'">'+port(id)+' ↗</button>';
function leader(key){
  const b=bosses[key];
  return avatar({name:b.name,post:b.role,broker:'night',morale:67},72,{splice:46,tide:38,kiln:51}[key]);
}
export function streetNotice(s,esc){
  const r=s.rackets;
  if(!r)return '';
  const j=r.job,h=r.hunt;
  const lines=[
    ...warnings(s),
    j&&bosses[j.k].job+' → '+port(j.to)+' · hand over by day '+j.due,
    h&&bosses[h.k].hulls[h.ship][0]+' is hunting you through day '+h.until,
    ...Object.values(r.orders).filter(o=>o.against==='player').map(o=>'Attack at '+port(o.target)+' on day '+o.due)
  ].filter(Boolean);
  if(!lines.length)return '';
  return '<div class="bond-contact bond-strip"><div>'+lines.map(x=>'<b>'+esc(x)+'</b>').join('<br>')+'</div><button class="btn-secondary" data-action="goto-tab" data-arg="market">Networks</button></div>';
}
export function streetPanel(s,open,esc){
  const v=view(s);
  if(!v)return '';
  const {r,k,p,local,offer:q,other,holdings,targets,defender}=v;
  const j=r.job,h=r.hunt;
  const breach=id=>r.diplomacy?.pacts[id]?'<p class="warning">Breaks your '+r.diplomacy.pacts[id].kind+' · an extra −2 trust and +6 heat.</p>':'';
  const button=(op,id,label,why=null)=>'<button type="button" data-action="street-order" data-arg="'+op+'|'+esc(id)+'" '+(s.guard()||why?'disabled':'')+'>'+esc(label)+'</button>';
  const headline=j?bosses[j.k].job:local?'Work for '+bosses[k].name:holdings.length+(holdings.length===1?' brokerage held':' brokerages held');
  const profile=key=>`<div class="bond-contact">${leader(key)}<div><b>${bosses[key].name}</b><small>${rings[key].name} · ${bosses[key].motive}</small></div></div>`;
  const here=j&&p===j.to&&!s.ship.travelPlan;
  const work=j?`${profile(j.k)}
    <p>${bosses[j.k].job} · ${money(j.fee)} reserved through day ${j.due}. ${plot(j.to)}</p>
    ${here?`<div class="street-choices">
      ${button('deliver','', 'Honour deal · '+money(j.fee))}
      <small>+2 trust with ${side(j.k)} · +4 heat</small>
      ${other?breach(j.k):''}
      ${other?button('leak','', 'Sell to '+bosses[other].name+' · '+money(j.fee+1700),!v.canLeak):''}
      ${other?`<small>${v.canLeak?'−5 trust with '+side(j.k)+' · +2 with '+side(other)+' · +12 heat. May trigger pursuit. '+(r.orders[j.k]?'Stops the attack at '+port(r.orders[j.k].target)+'.':''):'A buyer needs enough cash and no active pursuit.'}</small>`:''}
    </div>`:'<small>Choose who gets the dispatch in Market after docking. Checkpoints and customs can seize it.</small>'}
    ${!s.ship.travelPlan?'<details><summary>Abandon dispatch</summary>'+button('drop','','Destroy it · lose two trust')+'</details>':''}`:local?`
    ${profile(k)}
    ${q?`<h3>${bosses[k].job}</h3>
     <p>One case · due day ${q.due}</p>${plot(q.to)}
     <p>Fee ${money(q.fee)} · ${money(q.net)} after estimated outbound costs. ${q.risk}% arrival seizure risk.</p>
     <small>Needs one free unit. Fee rises with trust. If seized, lose the fee and pay 1,300 GT. Expiry costs two trust. A rival may bid for the contents at delivery.</small>
     ${button('accept',q.to,'Take dispatch',q.blocker)}${q.blocker?'<small>'+esc(q.blocker)+'</small>':''}`:'No open courier lane.'}`:
     k==='player'?'<small>You control the local desk. Rival jobs are available at their own ports.</small>':'<small>Dock at a network port to meet its leader and take work.</small>';
  const raid=local?`<details><summary>Challenge ${side(k)} at ${port(p)}</summary>
    <p>${defender?'Face '+defender.name+' in ship combat. Win or force surrender to take the desk.':'No defending ship is on station. You can seize the desk without a battle.'}</p>
    <small>Costs 3,500 GT even if you withdraw. +16 heat, −5 trust, −6 local standing and a raid record. Control covers the brokerage. The station keeps its government.</small>
    ${breach(k)}
    ${v.block?'<p>'+esc(v.block)+'</p>':button('claim',p,'Challenge for 3,500 GT')}
    ${(!s.outlawPost||s.outlawPost.closed)?'<button data-action="outlaw-post" data-arg="build" '+(s.guard()||s.company.cash<18500?'disabled':'')+'>Open outlaw post · 18,500 GT</button><small>Six days to open · 280 GT daily rent</small>':''}
  </details>`:'';
  const controlled=holdings.length?`<h3>Your network · ${money(r.received-r.spent)} net</h3>
    <p>Received ${money(r.received)} · spent ${money(r.spent)}. Outlaw post balance ${money(s.outlawPost?.balance??0)}.</p>
    <small>Brokerage receipts less attacks, diplomacy and weekly wages. Post rent and ship costs are separate. Each desk needs 1,050 GT weekly and an open outlaw post. Full collection adds 2 heat. Quiet pays 60% with no added heat. Hiring guards adds 1,000 GT to weekly wages and 35 defence after payment. Dock crewed ships to reinforce it.</small>
    ${holdings.map(a=>`<details><summary>${port(a.id)} · ${a.guards.length} ${a.guards.length===1?'ship':'ships'} · ${r.policy[a.id]}</summary>
      <p>${esc(a.guards.join(', ')||'No guard ships.')}</p><small>Next wages · day ${1+7*Math.ceil((Math.max(s.day+1,r.claims[a.id]+7)-1)/7)} · ${money(r.policy[a.id]==='guard'?2050:1050)}</small>${plot(a.id)}<div class="street-choices">${['collect','quiet','guard'].map(mode=>button(mode,a.id,({collect:'Full collection',quiet:'Quiet collection',guard:'Hire guards'})[mode],r.policy[a.id]===mode)).join('')}</div><details><summary>Abandon control</summary>${button('yield',a.id,'Surrender desk')}</details></details>`).join('')}`:'';
  const plans=targets.map(o=>`<p class="bond-note">${bosses[o.k].hulls[o.ship][0]} → ${plot(o.target)} · day ${o.due}
    <small>${side(o.k)} against ${side(o.against)} · ${o.chance}% current takeover chance.${o.ifBought?' If the captain takes the money · '+o.ifBought+'%.':''} On guard · ${esc(o.defenders.map(d=>d.name).join(', ')||'none')}</small></p>`).join('');
  const profiles=v.fleet.map(f=>{
    const b=bosses[f.key],order=r.orders[f.key];
    return `<details class="street-profile"><summary>${side(f.key)} · ${f.ports.length?f.ports.length+(f.ports.length===1?' port · ':' ports · ')+money(f.cash):'Displaced'}</summary>
      ${profile(f.key)}<div class="bond-contact">${badge(f.key)}<div>Trust ${f.trust} · rival of ${side(b.rival)}<small>${f.ports.map(port).join(' · ')||'No operating ports'}</small></div></div>
      ${f.ports.length?`<div class="ring-grid">${f.ships.map((ship,i)=>{
        const [name,frame,strength]=b.hulls[i];
        const pact=r.diplomacy?.pacts[f.key];
        const state=pact?.ship===i?'Assigned to you at '+port(pact.port)+' through day '+(pact.until-1):!ship.hp?'Disabled':ship.ready>s.day?'Unavailable to day '+ship.ready:order?.ship===i?'Closing on '+port(order.target):h?.k===f.key&&h.ship===i?'Hunting your flagship':'Guarding '+port(ship.port);
        return `<article>${topView({frame},{light:ship.hp<40?'alarm':'flight'})}<b>${name}</b><small>${state} · ${ship.hp}% hull · strength ${strength}</small></article>`;
      }).join('')}</div>`:''}
    </details>`;
  }).join('');
  return `<details class="panel bond-desk ring-desk street-war" id="street-desk" ${open||j||h||targets.some(t=>t.against==='player')?'open':''}>
    <summary>Criminal networks · ${headline}</summary>
    ${h?`<p class="warning">${bosses[h.k].hulls[h.ship][0]} is watching ${side(h.k)} ports through day ${h.until}. Fly elsewhere to evade pursuit.</p>`:''}
    ${r.news[0]?'<p class="bond-note">'+esc(r.news[0])+'</p>':''}
    ${work}${raid}${controlled}
    ${plans?'<h3>Incoming challenges</h3>'+plans:''}
    <h3>Leaders and ships</h3><small>Deals honoured · ${r.jobs} · leaks sold · ${r.leaks}. Broker funds cover fees, ship upkeep, repairs and attacks.</small>${profiles}
    ${r.news.length>1?'<details><summary>Recent reports</summary>'+r.news.slice(1).map(line=>'<p>'+esc(line)+'</p>').join('')+'</details>':''}
  </details>`;
}
