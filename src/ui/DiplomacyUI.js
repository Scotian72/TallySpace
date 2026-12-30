import { view } from '../engine/Diplomacy.js';
import { bosses } from '../engine/NetworkRoster.js';
import { rings } from '../engine/Underworld.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';
import { badge } from './UnderworldUI.js';
import { topView } from './Drydock.js';

const port=id=>systemById[id].short;
const title={truce:'Truce',cover:'Protection',alliance:'Alliance'};
const day=n=>'day '+n;
const face=(name,post)=>avatar({name,post,broker:'night',morale:67},68,43);

export function warnings(s){
  if(!s.rackets?.diplomacy||s.isFleetView)return [];
  const d=s.rackets.diplomacy;
  const lines=[];
  for(const k of Object.keys(bosses)){
    if(!d.offers[k]&&d.pacts[k]?.kind!=='alliance')continue;
    const v=view(s,k);
    if(!v)continue;
    if(v.offer)lines.push(v.offer.captain+' offered '+money(v.offer.reward)+' to stand down · decide before '+day(v.offer.due));
    for(const call of v.calls)if(!call.paid)lines.push(rings[k].name+' needs help at '+port(call.target)+' before '+day(call.due));
  }
  return lines;
}
export function diplomacyPanel(s,opened,esc){
  if(!s.rackets?.diplomacy||s.isFleetView)return '';
  const rows=Object.keys(bosses).map(k=>view(s,k)).filter(Boolean);
  if(!rows.length)return '';
  const disabled=s.guard()||s.ship.travelPlan||s.currentSystem.wild;
  const urgent=v=>v.offer||v.calls.some(x=>!x.paid);
  function card(v){
    const {k,offer:b,pact:a,contact:c}=v;
    const boss=bosses[k],id='pact-'+k;
    const button=(op,label,cost=0,arg='',locked=false)=>'<button type="button" data-action="diplomacy" data-arg="'+op+'|'+k+(arg?'|'+arg:'')+'" '+
      (disabled||locked||cost>s.company.cash?'disabled':'')+'>'+esc(label)+(cost?' · '+money(cost):'')+'</button>';
    const offer=b?`<article class="diplomacy-risk">
      <b>Inside offer · ${port(b.target)}</b>
      <div class="bond-contact">${avatar(s.getFleetShip(b.entry).ship.captain,70,42)}
        <div><b>${esc(b.captain)}</b><small>${esc(b.ship)} · decide before ${day(b.due)}</small></div></div>
      <p>${boss.name} offered ${money(b.reward)} to sit out the defence.</p>
      <strong>${b.risk}% chance of betrayal${b.arrears?' · wages overdue':''}</strong>
      <meter min="0" max="100" value="${b.risk}" aria-label="Betrayal risk"></meter>
      <small>Greed, morale, loyalty, trust and unpaid wages matter. Leave it to the captain, match the bid or move the ship off watch. A bonus goes to personal savings, separate from back pay.</small>
      ${button('match','Match offer',b.reward)}
    </article>`:'';
    const calls=v.calls.map(x=>`<article class="diplomacy-risk"><b>${port(x.target)} · ${day(x.due)}</b>
      <p>${rings[x.enemy].name} is closing in.</p>${x.paid?'Reinforcements paid · +35 defence':
        '<small>Ignore this call and lose the alliance and two trust. Helping earns one trust when the attack reaches port.</small>'+button('aid','Send reinforcements',1200,x.enemy)}</article>`).join('');
    function guard(i,p){
      const [name,frame,strength]=boss.hulls[i],ship=s.rackets.ships[k][i];
      return `<div class="pact-hull">${topView({frame},{light:ship.hp<40?'alarm':'flight'})}<div><b>${name}</b><small>${ship.hp}% hull · ${Math.round(strength*ship.hp/100)} defence<br>${p?port(p)+(ship.ready>s.day?' from '+day(ship.ready):' · on watch'):'Two days to deploy'}</small></div></div>`;
    }
    const deal=a?`<article><b>${title[a.kind]} through ${day(a.until-1)}</b>
      ${a.port?guard(a.ship,a.port):''}
      <small>${a.kind==='cover'?'The network spares this desk only.':'All your brokerages are safe from this network. No pursuit.'} ${a.kind==='alliance'?'Answer calls for 1,200 GT each to keep the alliance.':''}</small>
      <details><summary>Withdraw from agreement</summary>${button('end','End pact · −1 trust, no refund')}</details></article>`:
      `<article><b>Truce · 21 days</b>
        <small>Recall this network’s attacks on your desks and end its pursuit. Other networks and patrols remain active.${v.premium?' Includes '+money(v.premium)+' for recalling a raid.':''}</small>
        ${button('truce','Sign truce',v.price)}
        ${v.retry>s.day?'<small>Counteroffer refused. Try again on '+day(v.retry)+'.</small>':
          button('counter','Offer less · '+v.chance+'% odds',v.discount)+'<small>Refusal costs nothing. Wait seven days to haggle again.</small>'}
      </article>
      <article><b>Protection &amp; alliance</b>
        ${!v.ports.length?'<small>Take a brokerage in Criminal networks to station a guard here. One outside guard per desk.</small>':v.ship<0?'<small>No fit ship available.</small>':
          guard(v.ship)+`<small>Protection lasts 28 days. This network spares the chosen desk. Its guard can take damage or be disabled.</small>
          <small>Alliance adds a network-wide truce for the full 42 days. Answer calls for 1,200 GT each or lose the pact and two trust.</small>
          ${v.blocked?'<small>'+v.blocked+'</small>':''}
          ${v.ports.map(p=>'<b>'+port(p)+'</b>'+button('cover','Hire guard',v.cover,p)+button('alliance','Ally',v.alliance,p,v.blocked)).join('')}`}
      </article>`;
    const source=`<article><b>Inside source · changes ${day(v.refresh)}</b>
      ${v.used&&!c?'<small>Contact closed. Wait for a new source.</small>':`
        <div class="bond-contact">${face(v.alias,'signals')}<div><b>${v.alias}</b><small>${!c?'Available':!c.checked?'Identity unverified':v.exposed?'Undercover officer':'Verified source'}</small></div></div>
        <small>One use. Send a false order to turn back a raid or pursuit. Costs one trust. One in four sources works for the authorities. Using one leaves the attack intact and costs 1,800 GT, 14 heat and three local standing.</small>
        ${!c?button('hire','Recruit source',850)+'<small>Optional check · '+money(v.vet)+' with current signals crew.</small>':
          (!c.checked?button('check','Check identity',v.vet):'')+
          (v.target?button('divert','Divert raid at '+port(v.target),0,'',v.exposed):'')+
          (v.hunt?button('escape','Call off pursuit',0,'',v.exposed):'')+
          (!v.hunt&&!v.target?'<small>No orders to intercept.</small>':'')+button('dismiss','Cut contact')}
      `}</article>`;
    return `<details id="${id}" class="pact-card" ${opened(id)||urgent(v)?'open':''}>
      <summary>${rings[k].name} · ${urgent(v)?'Decision due':a?title[a.kind]+' to '+day(a.until-1):'Trust '+v.trust}${c?' · source':''}</summary>
      <div class="bond-contact">${badge(k)}<div><b>${boss.name}</b><small>Trust ${v.trust} · ${v.hunt?'hunting you':v.target?'moving on '+port(v.target):'no active raid'}</small></div></div>
      <div class="pact-terms">${offer}${calls}${deal}${source}</div>
    </details>`;
  }
  const n=rows.filter(v=>v.pact).length;
  return `<details class="panel bond-desk ring-desk" id="diplomacy-desk" ${opened('diplomacy-desk')||rows.some(urgent)?'open':''}>
    <summary>Criminal diplomacy · ${n} active ${n===1?'pact':'pacts'}</summary>
    <small>${disabled?'Dock and settle pending decisions to negotiate. ':''}One pact per network. Leaking its dispatch or attacking its desk breaks the pact. Payments count against brokerage net.</small>
    ${s.rackets.news.length?'<p class="bond-note">'+esc(s.rackets.news[0])+'</p>':''}
    ${rows.map(card).join('')}
  </details>`;
}
