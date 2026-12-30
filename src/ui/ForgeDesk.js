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
  const q=f.offer,key=f.id+'|'+q.id;
  const reason=blocked||s.getContractBlocker(bid);
  return `<div class="forge-job"><h4>${esc(q.cargo)} → ${esc(port(q.destination))}</h4>
    <p>${q.durationDays} days out · ${odds}% carrier odds · closes day ${q.expiryDay}</p>
    <p>Client pays ${money(q.payout)} on delivery. Hire ${esc(f.name)} for ${money(q.fee)} now.</p>
    <p><strong class="good">Success +${money(q.payout-q.fee)}</strong> · <strong class="bad">Loss −${money(q.fee)}</strong></p>
    <p>Expected net ${money(Math.round(q.payout*odds/100)-q.fee)}. The fee is at risk even if you own shares.</p>
    ${reason?'<p class="subtext">'+(blocked?'':'Your ship · ')+esc(reason)+'</p>':'<p>Bid 6% less to fly it yourself · '+s.getSuccessChance(bid)+'% odds on your ship. Your own costs still apply.</p>'}
    <div class="controls">
    ${button('hire',key,'Hire · '+money(q.fee),blocked||s.company.cash<q.fee||f.cash+q.fee<q.cost)}
    ${button('bid',key,'Underbid & launch'+(bid?' · '+money(bid.payout):''),reason)}
    ${button('pass',key,'Let them take it',blocked||f.cash<q.cost)}</div>
    <p class="subtext">If you wait, the carrier will try to claim it directly.</p></div>`;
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
    <h4>${esc(f.ship)} · ${f.condition}%</h4><p>${esc(f.spin?f.spin.hulls.map(e=>e.ship.name).join(' + '):SHIP_CLASSES[f.hull].name)}  · ${esc(status)}</p>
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
    ${f.offer?tenderCard(s,item,esc,button):''}</article>`;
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
    ${open.length?'<h3>Independent carriers</h3><p class="subtext">Profitable operators distribute 70% of surplus every 28 days. Three missed payments can cost them the ship.</p><div class="ask-grid">'+open.map(i=>operator(s,i,esc,button)).join('')+'</div>':''}
    ${d.events.length?'<h3>Bank notices</h3><ul class="fleet-reports">'+d.events.map(e=>'<li>Day '+e.day+' · '+esc(e.message)+'</li>').join('')+'</ul>':''}
    ${d.firms.length>open.length?'<details><summary>Closed companies</summary>'+d.firms.filter(i=>i.f.closed).map(i=>operator(s,i,esc,button)).join('')+'</details>':''}
    </details>`;
}
