import {watchPanel} from './AccordDutyUI.js';
import {notices,terms,negotiation,operatorName} from '../engine/Accords.js';
import {SUPPLY_LINES,ACCORDS,pickupThrough} from '../data/accords.js';
import {COMPANY_BY_ID as firms} from '../data/companies.js';
import {systemById} from '../data/systems.js';
import {FACTIONS} from '../data/factions.js';
import {GOODS} from '../data/trade.js';
import {formatTallies as gt} from '../currency.js';
import {chartKnown} from '../engine/Contacts.js';
import {coverBids} from '../engine/PowerIndustry.js';

const port=id=>systemById[id].short;
const plot=id=>'<button type="button" data-action="company-port" data-arg="'+id+'">'+port(id)+' ↗</button>';
const name=id=>firms[id].name;

// The two cargo stacks show the input and finished product colours.
const tint={water:'#66c6ff',ore:'#e49764',medicine:'#71e3ac',salvage:'#c59fff',parts:'#ffbc54',metals:'#acbdda',food:'#b7d56a'};
function mill(l){
  const stack=(x,y,c)=>`<g transform="translate(${x} ${y})">
    <path fill="#07192a" d="M0 0h16v13H0z"/><path fill="${c}" d="M1 1h14v10H1z"/>
    <path fill="#fff" opacity=".6" d="M1 1h14v1H1zM2 2h1v8H2z"/>
    <path fill="#13243c" opacity=".55" d="M4 3h1v6H4zM7 3h1v6H7zM10 3h1v6h-1zM13 2h2v9H1v-1h12z"/></g>`;
  return `<svg viewBox="0 0 144 40" class="accord-mill" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#0a192a" d="M0 0h144v40H0z"/><path fill="#193550" d="M0 31h144v4H0zM20 5h1v1h-1zM118 8h1v1h-1zM40 8h1v1h-1z"/>
    <path fill="#304865" d="M0 33h144v2H0zM54 32V16h5V6h8v11h4v-6h8v4h8v17z"/>
    <path fill="#83a1ba" d="M53 16h20v2H53zM59 6h8v2h-8zM73 11h7v2h-7zM79 15h9v2h-9zM56 18h2v13h-2z"/>
    <path fill="#ed9065" d="M59 5h8v1h-8zM61 2h2v1h-2zM81 21h4v8h-4z"/>
    <path fill="#081827" d="M61 22h16v10H61zM60 9h6v3h-6z"/>
    <path fill="#80e6d9" d="M62 24h14v1H62zM62 26h14v1H62zM73 14h5v2h-5z"/>
    <path stroke="#80e6d9" fill="none" d="M39 23h10l-4-4m0 8 4-4M93 23h12l-4-4m0 8 4-4"/>
    ${stack(3,19,tint[l.good])}${stack(19,19,tint[l.good])}${stack(11,6,tint[l.good])}
    ${stack(111,19,tint[l.output])}${stack(127,19,tint[l.output])}</svg>`;
}
export function accordNotice(s,esc){
  const lines=notices(s);
  return lines.length?'<div class="bond-contact bond-strip"><div>'+lines.map(t=>'<b>'+esc(t)+'</b>').join('<br>')+
    '</div><button data-action="goto-tab" data-arg="market">Commercial relations</button></div>':'';
}
export function accordsPanel(s,opened,esc,mark,chip){
  if(!s.accords||s.isFleetView)return '';
  const a=s.accords,d=a.deal,o=a.order,r=a.rival,b=a.defence,here=s.ship.location;
  const frozen=s.guard()||s.ship.travelPlan||s.currentSystem.wild;
  const button=(op,id,text,blocked=false)=>'<button type="button" data-action="accord" data-arg="'+op+'|'+id+'" '+(frozen||blocked?'disabled':'')+'>'+esc(text)+'</button>';
  const details=(id,text,body,force=false)=>'<details id="accord-'+id+'" '+(opened('accord-'+id)||force?'open':'')+'><summary>'+text+'</summary>'+body+'</details>';
  function bargaining(id){
    const n=negotiation(s),p=n.current;
    const current='<small>Current rate · '+gt(n.pay)+' per lot'+(p.rate?' · +'+p.rate+'%':'')+
      (p.fuel?' · includes '+gt(n.fuel)+' fuel today':'')+' · '+p.window+' days to collect</small>';
    if(n.blocker||!n.options.length)return current+'<small>'+esc(n.blocker||'All concessions secured.')+'</small>';
    const other=name(ACCORDS[id].rival)+(n.competition&&terms(s,id).challenge?' or a qualified breakaway':'');
    const offers=n.options.map(x=>{
      const title=[x.rate>p.rate?'Rate +'+x.rate+'%':'',x.fuel&&!p.fuel?'Fuel surcharge':'',x.window>p.window?'11 days':''].filter(Boolean).join(' · ');
      const odds='<small><span>'+x.accept+'% accept</span> · '+(100-x.accept-x.lose)+'% keep terms · <strong>'+x.lose+'% lose</strong></small>';
      return '<div class="accord-offer"><b>'+title+'</b><div>'+gt(x.pay)+' · '+(x.extra?'+'+gt(x.extra):'same rate')+'</div><div>Cash covers '+x.funded+'/'+n.left+' lots</div>'+odds+
        (x.short?'<small>Would breach buyer reserve.</small>':x.thin?'<small>Buyer has little cash to spare.</small>':'')+
        button('ask',id+'|'+x.key+'|'+d.open,'Propose '+title)+'</div>';
    }).join('');
    return current+details('terms','Renegotiate supply terms',
      '<p>One proposal per pickup</p><small>Buyer cash covers '+n.funded+'/'+n.left+' remaining lots today. This excludes future sales and expenses. New terms last through day '+(d.until-1)+'. A refusal can leave your terms intact'+
      (n.competition?' or give '+other+' every remaining pickup.':' · '+other+' cannot cover this lane today.')+'</small>'+
      '<small>'+esc(n.speaker?.name??'No negotiator')+' · +'+(2*n.bonus)+' points to acceptance. Trust and standing help. Strikes hurt.</small>'+
      '<div class="accord-bids">'+offers+'</div>'+
      '<small>Rates replace earlier raises. Fuel pays two units per lane day at pickup prices ('+gt(n.index)+' per unit today), capped at 200 GT per unit and 12% of the original rate. Pickup dates stay 14 days apart. Close to keep your terms.</small>');
  }
  function card({id}){
    const q=terms(s,id),{l,f}=q,firm=firms[id],to=firm.home;
    const held=s.market.hold[l.good]?.qty??0;
    const title=`<div class="bond-contact">${mark(firm)}<div><b>${firm.name}</b><small>${chip(f)} · ${q.status} standing · ${q.influence} influence</small></div></div>`;
    const goods=`${mill(l)}<div class="accord-flow"><span>${l.qty} ${GOODS[l.good].short}</span><span>${q.output} ${GOODS[l.output].short}</span></div>
      <div class="accord-flow">${plot(l.from)}${plot(to)}</div>`;
    const ledger=`<small>${gt(q.balance)} buyer cash · ${q.b.won} delivered · ${q.b.missed} missed · ${q.b.trust}/8 trust</small>`;
    const deal=q.bonus?`<div class="bond-note"><b>Exclusive through day ${d.until-1}</b>
      <small>Next pickup ${d.open>=d.until?'none this term':'day '+d.open+'–'+pickupThrough(d)} · ${d.strikes}/2 strikes. Two missed pickups or failed orders end the agreement.</small>
      ${bargaining(id)}
      ${details('quit-'+id,'End agreement',button('exit',id,'Leave · −1 trust, −2 standing'))}</div>`:
      !q.b.award&&!a.watch&&!a.deal&&!a.order?`<small>Exclusive rate · ${gt(q.premium)}. Six pickups over 84 days. Seven days to collect each lot. Two strikes end the deal. You can still take ordinary jobs.</small>
      ${q.offer?'<small>'+esc(q.offer)+'</small>':button('sign',id,'Sign exclusive agreement')}`:'';
    const heldUp=q.active&&o.delay>s.day;
    const job=q.b.award?'<small>Reopens day '+q.b.award+'.</small>':a.watch&&!a.watch.recovery&&!q.active?'<small>'+esc(a.watch.cover?.name??a.watch.ship)+' handles collections and deliveries. Release the ship to resume manual work.</small>':q.active?`<div class="bond-note"><b>${gt(o.pay)} reserved · due day ${o.due}</b>
      <small>${o.carrier?l.qty:held}/${l.qty} aboard · paid ${gt(o.cost)} at loading. ${o.carrier?esc(a.watch.cover?.name??a.watch.ship)+' is responsible for delivery.':'Replace sold or lost units before delivery.'}</small>
      ${heldUp?`<strong>Disputed manifest</strong><small>${name(l.rival)} challenged the paperwork. Wait until day ${o.delay}, pay for inspection or appeal.</small>
      ${button('appeal',id,'Appeal · 1 influence',q.influence<1)}${button('inspect',id,'Expedite · 1,200 GT',s.company.cash<1200)}`:o.carrier?'':button('deliver',id,'Deliver at '+port(to),here!==to||held<l.qty)}
      ${o.carrier?'':details('drop-'+id,'Release order','<small>Lose two trust and faction standing. You keep the goods. Counts as a strike under exclusivity.</small>'+button('drop',id,'Refund the buyer'))}</div>`:
      q.local?`<div class="accord-total">
        <span>Buyer pays <b>${gt(q.pay)}</b></span><span>Stock <b>−${gt(q.cost)}</b></span>
        <span>Cargo margin <b>${gt(q.pay-q.cost)}</b></span>
        <span>${q.fuel} fuel at origin price <b>−${gt(q.fuelValue)}</b></span>
        <span>Other costs · ${q.leg.days} days <b>${gt(q.fuelValue-q.leg.running-q.leg.patrol)}</b></span>
        <span>One day at berth <b>−${gt(s.getDockFee(to))}</b></span>
        <span>Estimated margin <b>${gt(q.projected)}</b></span></div>
        <small>One way. Includes fuel already aboard. Budget separately for the return, delays and debt. ${q.bonus?q.risk+'% chance of a paperwork challenge.':''}</small>
        ${q.block?'<small>'+esc(q.block)+'</small>':button('load',id,'Buy & load · '+gt(q.cost))}
        ${!q.b.award&&!r&&!o&&q.available<=s.day&&(!d||q.bonus)&&!q.rivalBlock?button('pass',id,'Pass to '+name(l.rival)+(q.bonus?' · strike':'')):''}`:
      '<small>Load at '+port(l.from)+' for '+gt(q.pay)+'.</small>';
    const bid=q.challenge;
    const review=bid?`<div class="bond-note">
      <strong>${esc(bid.f.name)} · ${gt(bid.pay)} per lot</strong>
      <small>${esc(bid.ship)} could bid at expiry on day ${d.until}. Their score ${bid.score} · yours ${bid.target}. ${bid.wins?'At risk for the next 84 days.':'You keep priority on a tie.'}</small>
      <small>Successful deliveries build trust. Strikes, higher rates and fuel allowances weaken your position. Bids depend on available ships, stock and cash.</small></div>`:'';
    const rival=q.bonus?details('rival-'+id,'Competition · '+name(l.rival),`
       <small>${gt(q.rivalCash)} cash · ${q.rivalBlock||'Can compete for missed orders and challenge your manifests.'}</small>
       <p>Trade hearing</p><small>Needs 50 standing. Blocks new board jobs and competing shipments for 28 days and cuts their weekly sales by 45%. Lose four standing with ${FACTIONS[s.factionOf(firms[l.rival].home)]?.label??'the local authority'}.</small>
       ${button('embargo',id,'Request embargo · 3 influence',q.influence<3||q.status<50||a.sanction)}
       <p>Covert interference</p><small>Force a shutdown until the rival can pay for repairs. 35% risk of exposure · −8 standing, −2 influence and +12 heat. ${a.sabotage>s.day?'Available day '+a.sabotage+'.':''}</small>
       ${button('sabotage',id,'Sabotage · 1,800 GT',q.rivalBlock||a.sabotage>s.day||s.company.cash<1800)}`):'';
    return `<article>${title}${goods}${job}${ledger}${deal}${review}${rival}</article>`;
  }
  const known=SUPPLY_LINES.filter(l=>chartKnown(s,systemById[l.from].region)&&chartKnown(s,systemById[firms[l.id].home].region));
  const visible=known.filter(l=>l.id===o?.id||l.id===d?.id||(!d&&!o&&(here===l.from||here===firms[l.id].home)));
  const partner=s.powers.pact?.id;
  const treaty=b?`
     <b>${FACTIONS[b.id].label} · through day ${b.until-1}</b>
     <p>Automatic relief · ${gt(b.spent)} spent of ${gt(b.cap)} authorized for this term.</p>
     <div class="bond-buttons">${[['manual','Manual only',0],['single','2,600 GT',2600],['double','5,200 GT',5200]].map(([op,t,n])=>button(op,b.id,t,b.cap===n)).join('')}</div>
     <small>Checks daily. Requires a nearby allied settlement, spare ship, supplies, travel time and safe cash reserves. Manual bookings stay separate.</small>
     ${Object.values(s.outposts.projects).filter(p=>p.station?.threat).map(p=>{
       const guard=p.station.threat.support,bid=coverBids(s,p).find(x=>x.id===b.id);
       return '<p>'+port(p.port)+' · '+(guard?FACTIONS[guard.id].label+' ETA day '+guard.eta:bid?bid.blocker||'Ready for dispatch':'No local guard available.')+'</p>';
     }).join('')}
     ${b.due?'<p>Fund allied patrols by day '+b.due+' or lose this treaty and six standing.</p>'+button('aid',b.id,'Contribute 1,500 GT · +1 influence',s.company.cash<1500):
       b.next<b.until?'<small>Next patrol call · day '+b.next+'</small>':''}
     ${details('end','Leave defence treaty',button('leave',b.id,'Withdraw · −'+(b.due?6:1)+' standing'))}`:
     `<small>An 84-day treaty can automatically book allied guards for station raids. Your partner calls for 1,500 GT on days 28 and 56. Automatic spending starts at zero.</small>
     ${partner?button('defend',partner,'Sign with '+FACTIONS[partner].label+' · 55 standing needed',s.factions.standing[partner]<55||!s.powers.accounts[partner].ships):'<p>First sign an industrial alliance under Factions at 65 standing.</p><button data-action="goto-tab" data-arg="reach">Regional intelligence</button>'}`;
  return `<details class="panel bond-desk" id="accord-desk" ${opened('accord-desk')||a.watch||o||b?.due||d&&s.day>=d.open?'open':''}>
    <summary>Commercial relations · ${o?'Delivery due day '+o.due:d?'Exclusive supplier':visible.length+' nearby buyers'}</summary>
    ${a.reports.length?'<p class="bond-note">'+esc(a.reports[0])+'</p>':''}
    ${frozen?'<small>Dock and clear pending decisions to negotiate.</small>':''}
    ${r?'<p>'+name(ACCORDS[r.id].rival)+' is hauling for '+name(r.id)+' · ETA day '+r.due+'.</p>':''}
    ${a.sanction?'<p>Embargo on '+name(a.sanction.target)+' through day '+(a.sanction.until-1)+'.</p>':''}
    ${SUPPLY_LINES.filter(l=>a.lines[l.id]?.award).map(l=>{
      const line=a.lines[l.id];
      return '<div class="bond-note"><b>'+name(l.id)+' chose '+esc(operatorName(s,l))+'</b><small>Exclusive through day '+(line.award-1)+
        (line.next<line.award?' · next pickup from day '+line.next:' · no further pickups')+'. You can serve another buyer.</small></div>';
    }).join('')}
    ${watchPanel(s,esc,details)}
    <div class="ring-grid accord-grid">${visible.map(card).join('')}</div>
    ${details('list','Supply directory · '+known.length+' known lanes',known.map(l=>'<div class="accord-route">'+plot(l.from)+'<div>'+name(l.id)+'<small>'+l.qty+' '+GOODS[l.good].short+' → '+port(firms[l.id].home)+'</small></div></div>').join(''))}
    ${details('defence','Mutual defence'+(b?' · '+FACTIONS[b.id].label:''),treaty,!!b?.due)}
    ${details('books','Order ledger','<p>Proposals · '+a.accepted+' accepted · '+a.refused+' refused · '+a.lost+' lost to rivals. Extra pay received '+gt(a.supplements)+'.</p><p>Received '+gt(a.receipts)+' · purchased '+gt(a.cost)+' · fees and aid '+gt(a.fees)+'. Travel, automatic guards and open cargo value are separate.</p>'+a.reports.map(t=>'<small>'+esc(t)+'</small>').join(''))}
  </details>`;
}
