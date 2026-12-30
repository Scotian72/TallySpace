import { personnel, watch } from '../engine/Breakaways.js';
import { SUBJECTS } from '../engine/Professions.js';
import { view, ambition, prospect } from '../engine/Forge.js';
import { FORGE } from '../data/forge.js';
import { SHIP_CLASSES } from '../data/shipyard.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';

const port=id=>systemById[id]?.short??'Unknown port';
const badge='<span class="forge-mark" aria-hidden="true">◆</span>';
export function savings(c,ship,esc){
  if(c.isFounder||c.isPartner||c.robot)return '';
  const a=c.forgeAccount;
  const p=prospect(c);
  const goal=ambition(c,ship)?'Interested in ownership · needs '+money(p.capital-p.stake)+' with your backing or '+money(p.capital)+' alone.':'No current plans to leave and start a firm.';
  return `<section class="file-summary"><h4>${badge} The Forge · savings</h4>
    <strong>${money(a?.saved??0)}</strong> · ${a?.days??0} paid days
    <p>Saved 25% of ${money(a?.paid??0)} received. ${a?.used?'Put '+money(a.used)+' into a business and received '+money(a.draws??0)+' in owner payments.':esc(goal)}</p>
    <button type="button" class="link-btn" data-action="hq-personnel" data-arg="forge-desk">Visit the Forge</button></section>`;
}

function proposal(s,a,esc,button){
  return `<article class="ask-card">
    <div class="life-person"><div>${avatar(a.c,48)}</div><div><strong>${esc(a.c.name)}</strong>
    <br>${esc(a.r.ship.name)} · ${money(a.saved)} saved</div></div>
    <h4>${esc(SHIP_CLASSES[a.hull].name)} · ${money(a.price)}</h4>
    <p>“I’ve found a used hull. Help me put down the deposit and I’ll give you a quarter of the business.”</p>
    <p>${a.age} years old · ${a.condition}% condition · ${a.hands} paid ${a.hands===1?'hand':'hands'} plus the owner</p>
    <p>Deposit ${money(a.down)} + ${money(FORGE.reserve)} operating cash. The Forge lends ${money(a.debt)} at 8% APR · ${money(a.weekly)}/week.</p>
    <p>With you · founder pays ${money(a.need)}. Alone · ${money(a.capital)}. Both options remove this employee from your payroll and open their post.</p>
    <p class="subtext">May leave independently from day ${a.due} when funded and free of commitments. A signed term postpones departure.</p>
    ${a.blocker?'<p class="warn">'+esc(a.blocker)+'</p>':''}
    <div class="controls">${button('back',a.key,'Invest '+money(a.stake)+' · 25%',a.blocker||a.saved<a.need||s.company.cash<a.stake)}
    ${button('release',a.key,'Launch without my money',a.blocker||a.saved<a.capital)}
    <button type="button" class="link-btn" data-action="open-pay" data-arg="${esc(a.c.name)}">Discuss retention</button></div></article>`;
}

function tenderCard(s,item,esc,button){
  const {f,bid,blocked,odds}=item;
  const q=item.b.offer,key=f.id+'|'+q.id;
  const reason=blocked||s.getContractBlocker(bid);
  return `<div class="forge-job"><h4>${esc(q.type)} · ${esc(q.cargo)} → ${esc(port(q.destination))}</h4>
    <p>${q.durationDays} ${q.durationDays===1?'day':'days'} out · ${odds}% carrier odds · closes day ${q.expiryDay}</p>
    <p>Client pays ${money(q.payout)} on delivery. Hire ${esc(f.name)} for ${money(q.fee)} now.</p>
    <p><strong class="good">Success +${money(q.payout-q.fee)}</strong> · <strong class="bad">Loss −${money(q.fee)}</strong></p>
    <p>Your expected net ${money(Math.round(q.payout*odds/100)-q.fee)}. The fee is at risk even if you own shares.</p>
    ${reason?'<p class="subtext">'+(blocked?'':'Your ship · ')+esc(reason)+'</p>':'<p>Bid 6% less to fly it yourself · '+s.getSuccessChance(bid)+'% odds on your ship. Your own costs still apply.</p>'}
    <div class="controls">
    ${button('hire',key,'Hire · '+money(q.fee),blocked||s.company.cash<q.fee||f.cash+q.fee<q.cost)}
    ${button('bid',key,'Underbid & launch'+(bid?' · '+money(bid.payout):''),reason)}
    ${button('pass',key,'Let them take it',blocked||f.cash<q.cost)}</div>
    <p class="subtext">If you wait, the carrier will try to claim it directly.</p></div>`;
}

function shipCard(s,f,item,esc,button){
  const {b}=item;
  const h=f.spin.hulls.find(e=>e.id===b.id).ship;
  const team=personnel(s,b);
  const [captain]=team;
  const q=b.run??b.offer;
  const net=b.revenue-b.expenses;
  const last=b.last;
  const status=b.charter?'Exclusive freight · '+money(b.charter.pay)+' due day '+b.charter.due:
    b.back?'Returning with '+b.back.cargoUnits+' '+b.back.good+' · '+money(b.back.payout)+' due day '+b.back.arrival:
    b.run?(q.hire?'Your subcontract':'Direct contract')+' · '+q.type+' to '+port(q.destination)+' · due day '+q.arrival:
    b.offer?'Competing for '+q.type:b.reason+(b.next>s.day?' · day '+b.next:'');
  const marks=Object.entries(watch(s,b).marks).sort((a,b)=>b[1]-a[1]);
  return `<section class="forge-ship">
    <div class="life-person">${avatar(captain,44)}<div><strong>${esc(h.name)} · ${b.condition}%</strong>
      <br>Capt. ${esc(captain.name)}</div></div>
    <p>${esc(status)}</p>
    ${b.sell?'<strong>Bound for the breakers</strong>':b.losses?'<p class="bad">Lost money at the last review · another loss puts an auxiliary at risk.</p>':''}
    ${b.lastReturn?'<p>Day '+b.lastReturn.day+' · return load · '+b.lastReturn.units+' '+esc(b.lastReturn.good)+' · '+(b.lastReturn.paid?money(b.lastReturn.paid):'lost')+'</p>':''}
    <p class="${net<0?'bad':'good'}">${money(net)} net · ${money(b.pay)}/day overhead</p>
    <div class="subtext">${b.won} delivered · ${b.lost} failed · ${b.beaten} won by you</div>
    ${q?.skill?`<p>${esc(SUBJECTS[q.skill]??q.skill)} ${q.mark}/100 · Carrier forecast ${money(q.margin)}/day on a direct run</p>`:''}
    ${last?`<p>Day ${last.day} · ${esc(last.type)} at ${esc(port(last.to))} · ${last.success?'completed':'failed'} · ${money(last.paid)} received</p>`:''}
    <details><summary>Watch &amp; accounts</summary>
      <p>${esc(team.map(c=>c.name).join(' · '))} · ${Math.max(0,h.minCrew-b.team.length)} relief hands</p>
      <p>Best work · ${esc(marks.slice(0,3).map(([name,n])=>name+' '+n).join(' · '))}</p>
      <p>Receipts ${money(b.revenue)} · expenses ${money(b.expenses)} including repairs ${money(b.repairs)}</p>
      <p>${esc(Object.entries(b.jobs).map(([type,n])=>type+' × '+n).join(' · '))}</p>
    </details>
    ${b.offer?tenderCard(s,{f,...item},esc,button):''}
  </section>`;
}

function operator(s,item,esc,button){
  const {f,person,price,daily}=item;
  const run=f.run;
  const net=f.revenue-f.expenses-f.financing;
  const status=f.closed?'Closed day '+f.closed+' · '+f.reason:
    run?(run.hire?'Your subcontract':'Direct freight')+' · '+run.cargo+' to '+port(run.destination)+' · due day '+run.arrival:
    f.next>s.day?'Next booking from day '+f.next:f.offer?'Taking bids':'Waiting for work or repairs';
  return `<article class="ask-card">
    <div class="life-person"><div>${person?avatar(person,48):badge}</div><div><strong>${esc(f.name)}</strong><br>${esc(f.owner)} · ${esc(port(f.home))}</div></div>
    ${f.spin?`<h4>${f.spin.hulls.length} ${f.spin.hulls.length===1?'ship':'ships'} · ${f.spin.growth??0} purchased</h4>
    <p>${f.spin.returns??0} paid returns · ${money(f.spin.returnIncome??0)} included in revenue · ${f.spin.failedReturns??0} lost</p>
    <p>${f.spin.awards??0} exclusive awards · ${f.spin.supplied??0} lots delivered</p>
    ${f.spin.sold?'<p>'+f.spin.sold+' hulls sold · '+money(f.spin.sales)+' outside operating net. Last sale · '+esc(f.spin.lastSale.ship)+' for '+money(f.spin.lastSale.paid)+' on day '+f.spin.lastSale.day+' · '+f.spin.lastSale.workers+' crew released.</p>':''}
    <p>Hull purchases ${money(f.spin.capex??0)} · ${f.closed?esc(status):'Next review day '+f.spin.review}</p>
    ${f.spin.hold&&!f.closed?'<p>'+esc(f.spin.hold)+'</p>':''}`:`<h4>${esc(f.ship)} · ${f.condition}%</h4><p>${esc(SHIP_CLASSES[f.hull].name)} · ${esc(status)}</p>`}
    <p>Cash ${money(f.cash)} · net after debt payments ${money(net)}</p>
    ${!f.closed?`<p>Debt ${money(f.debt)} · ${money(f.debt?f.weekly:0)}/week · ${money(daily)}/day payroll and berth</p>
      ${f.missed?'<p class="bad">Missed payments · '+f.missed+' of 3</p>':''}`:''}
    <p>${f.won} delivered · ${f.lost} lost · ${f.beaten} won by you</p>
    <p>${f.brokered} subcontracted · your net ${money(f.brokerNet)}</p>
    ${f.share?`<p>Stake ${f.share}% · invested ${money(f.invested)} · received ${money(f.dividends)} · cash return ${money(f.dividends-f.invested)}</p>`:''}
    <details><summary>Company accounts</summary><p>Receipts ${money(f.revenue)} · operating expenses ${money(f.expenses)} · loan payments ${money(f.financing)} · profit distributed ${money(f.distributions)}</p>
      ${person?.forgeAccount?'<p>Owner savings '+money(person.forgeAccount.saved)+' · received '+money(person.forgeAccount.draws??0)+' from ownership</p>':''}
      ${!f.closed&&price?'<p>New shares put cash into this business. Dividends depend on realised profits. You can lose the full investment.</p>'+button('invest',f.id+'|'+price,'Buy 25% · '+money(price),price>s.company.cash):''}
    </details>
    ${f.spin&&!f.closed?item.ships.map(x=>shipCard(s,f,x,esc,button)).join(''):f.offer?tenderCard(s,item,esc,button):''}</article>`;
}

export function rivalNotice(s,esc){
  if(s.ship.travelPlan||s.ship.activeContract)return '';
  const bids=s.forge.firms.filter(f=>!f.closed&&f.spin&&f.home===s.ship.location)
    .flatMap(f=>f.spin.boats.filter(b=>b.offer).map(b=>({name:f.name,q:b.offer})));
  if(!bids.length)return '';
  const {name,q}=bids.sort((a,b)=>a.q.expiryDay-b.q.expiryDay)[0];
  return `<div class="alert alert--info"><span>${esc(name)} is bidding on ${esc(q.type)} to ${esc(port(q.destination))}. Closes day ${q.expiryDay}.</span><button type="button" class="link-btn" data-action="hq-personnel" data-arg="forge-desk">See rival bids · ${bids.length}</button></div>`;
}

export function forgeDesk(s,esc){
  const d=view(s);
  const button=(choice,key,label,disabled)=>`<button type="button" class="btn-secondary" data-action="forge" data-arg="${esc(key)}" data-choice="${choice}" ${disabled||s.guard()?'disabled':''}>${esc(label)}</button>`;
  const staff=[...s.company.crew,...s.fleet.flatMap(e=>e.crew),...(s.officeRoster()?.crew??[]),...s.shoreLeave.map(l=>l.person)]
    .filter(c=>!c.isFounder&&!c.isPartner&&!c.robot).sort((a,b)=>(b.forgeAccount?.saved??0)-(a.forgeAccount?.saved??0));
  const open=d.firms.filter(x=>!x.f.closed);
  return `<details class="panel forge-desk" id="forge-desk" tabindex="-1" ${d.applications.length||open.length?'open':''}>
    <summary>${badge} The Forge · Galactic Bank · ${d.applications.length} ${d.applications.length===1?'proposal':'proposals'} · ${open.length} ${open.length===1?'operator':'operators'}</summary>
    <p>Company cash <strong>${money(s.company.cash)}</strong> · loan ${money(Math.ceil(s.loan.balance))}<br>Forge startup lending available · ${money(d.capital)}</p>
    <details><summary>Crew savings · ${staff.length} ${staff.length===1?'account':'accounts'}</summary>
      <p>Employees put away 25% of paid wages. After 180 paid days, aspiring owners can apply every 91 days. They need enough for their share of the deposit and working cash.</p>
      ${staff.map(c=>'<p><strong>'+esc(c.name)+'</strong> · '+money(c.forgeAccount?.saved??0)+' · '+(c.forgeAccount?.days??0)+' days paid</p>').join('')}</details>
    ${d.applications.length?'<h3>Startup proposals</h3><div class="ask-grid">'+d.applications.map(a=>proposal(s,a,esc,button)).join('')+'</div>':''}
    ${open.length?'<h3>Independent carriers</h3><p class="subtext">Every 28 days operators distribute 70% of surplus. Breakaways with fewer than five ships distribute 4% and retain cash for growth. Three missed payments can cost them the ship.</p><div class="ask-grid">'+open.map(i=>operator(s,i,esc,button)).join('')+'</div>':''}
    ${d.events.length?'<h3>Bank notices</h3><ul class="fleet-reports">'+d.events.map(e=>'<li>Day '+e.day+' · '+esc(e.message)+'</li>').join('')+'</ul>':''}
    ${d.firms.length>open.length?'<details><summary>Closed companies</summary>'+d.firms.filter(i=>i.f.closed).map(i=>operator(s,i,esc,button)).join('')+'</details>':''}
    </details>`;
}
