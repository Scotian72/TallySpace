import { ARTICLES, TERMS, ISSUES } from '../data/partnership.js';
import { formatTallies as money } from '../currency.js';
import { allegiance, keyOf, appraisal, leaders, staff, payout } from '../engine/Equity.js';
import { current } from '../engine/Partnership.js';
import { dealTerms, titleBlock } from '../engine/Division.js';
import { tradeInValue } from '../engine/ShipBuilder.js';
import { avatar } from './art.js';

export function boardNotice(s,esc){
  const b=s.board;
  if(!b)return '';
  const t=b.threats[0];
  const message=t?(s.getFleetShip(t.ship)?.ship.name??'A captain')+' may defect on day '+t.until+'.':
    b.petition?ISSUES[b.petition.kind]+' · Respond to the board by day '+b.petition.deadline+'.':
    b.note?.missed?'Buyout overdue. Next payment day '+b.note.next+'.':
    b.veto>s.day?'Fleet expansion frozen through day '+(b.veto-1)+'.':'';
  return message?'<div class="alert alert--warn"><span>'+esc(message)+'</span><button class="link-btn" data-action="hq-personnel" data-arg="board-room">Ownership</button></div>':'';
}

export function boardDesk(s,esc,opened){
  const b=s.board;
  if(!b)return '';
  const a=appraisal(s),heads=leaders(s),[you,p]=heads,terms=ARTICLES[b.pact],q=current(s);
  const btn=(op,key,label,blocked=false)=>`<button type="button" class="btn-ghost" data-action="board" data-arg="${esc(op+'|'+key)}" ${blocked?'disabled':''}>${esc(label)}</button>`;
  const stat=(k,v)=>`<span>${k}<strong>${esc(String(v))}</strong></span>`;
  const total=payout(s);
  const active=b.stake&&p?.isPartner;
  const team=staff(s).flatMap(row=>row.crew.filter(c=>!c.isFounder&&!c.isPartner&&!c.robot).map(c=>({row,c})));
  const personnel=team.map(({row,c})=>{
    const x=allegiance(s,c,row,heads),id=keyOf(c);
    const t=q?.people.find(item=>item.c===c);
    const choice={stay:'Stays aboard',transfer:'Transfers to flagship',resign:'Resigns',follow:'Joins the new firm'};
    const heir=b.heir&&b.heir===c.personnelId;
    return `<article class="kin-card"><div class="kin-line">${avatar(c,44)}<div><strong>${esc(c.name)}</strong>
      · ${esc(row.ship.name)}${row.ship.captain===c?' · Captain':''}
      <br>${t?choice[t.choice]+(t.cascade?' · influenced by captain':''):heir?'Designated successor':x.signed?'Under contract':'On payroll'}</div></div>
      <div class="board-stats">${stat('You',x.management)}${stat('Partner',x.partner)}${stat('Company',x.company)}${stat('Captain',x.command)}${stat('Ship',x.attachment)}</div>
      <div class="controls">${active||b.threats.length?x.retained?'Retention through day '+b.retained[id]:btn('retain',id,'Retain 90 days · '+money(x.price),a.cash<x.price):''}
      ${row.id==='flagship'?heir?`<details><summary>Retire and hand over</summary><p>This permanently transfers your shares, savings and command to ${esc(c.name)}. Your current character retires.</p>${btn('handover',id,'Confirm retirement',s.day<366)}</details>`:btn('will',id,'Name successor'):''}</div></article>`;
  }).join('');
  const companies=s.forge.firms.filter(f=>!f.closed).map(f=>{
    const offer=(mode,label)=>{
      const t=dealTerms(s,f,mode);
      return `<p>${btn('company',t.key,label+' · '+money(t.price),!!t.problem)} ${esc(t.problem??'')}</p>`;
    };
    return `<details><summary>${esc(f.name)} · ${f.share}% owned</summary>
      <p>${esc(f.owner)} · ${esc(f.spin?.hulls.map(e=>e.ship.name).join(', ')??f.ship)} · Cash ${money(f.cash)} · Debt ${money(f.debt)} · ${f.won} deliveries · ${f.lost} losses</p>
      <p>Shared pilots add five points to delivery odds for 90 days. A subsidiary pays 60% of distributions. A merger closes the business and brings its cash and uncrewed ships home. We pay off the debt. Staff decide where to work next.</p>
      ${offer('alliance','Ally')}${f.share<60?offer('control','Buy up to 60%'):''}
      <details><summary>Absorb the firm</summary>${offer('merge','Confirm merger')}</details>
      </details>`;
  }).join('');
  return `<details class="panel legacy" id="board-room" ${opened?'open':''}>
    <summary>Ownership &amp; succession <small>You own ${100-b.stake}% · ${money(a.net)} net assets</small></summary>
    ${b.threats.map(t=>`<article class="kin-card"><strong>${esc(s.getFleetShip(t.ship)?.ship.name??t.ship)} · Defection risk on day ${t.until}</strong>
    <p>Replace the captain, retain enough crew or lock the title before departure.</p>${btn('secure',t.ship,'Secure title · 2,500 GT',a.cash<2500)}</article>`).join('')}
    ${b.paid?'<p>Settlements paid in cash and hulls · '+money(b.paid)+'</p>':''}
    ${b.note?`<p>Settlement · ${money(b.note.balance)} left · ${money(Math.min(b.note.balance,b.note.weekly))} due day ${b.note.next}. After three consecutive misses the Forge adds 15% and secures the balance against your ships.</p>`:''}
    <div class="board-stats">${stat('Cash',money(a.cash))}${stat('Ships & fittings',money(a.hulls))}${stat('Cargo',money(a.inventory))}${stat('Property',money(a.property))}${stat('Investments',money(a.investments))}${stat('Liabilities',money(a.obligations))}</div>
    ${you?.forgeAccount?.saved?btn('reinvest',you.forgeAccount.saved,'Return personal savings · '+money(you.forgeAccount.saved)):''}
    ${active?`<article class="kin-card">
      <div class="kin-line">${avatar(p,52)}<div><strong>${esc(p.name)} · ${b.stake}% · ${money(a.claim)}</strong><br>${esc(terms.label)}${b.silent?' · Silent investor':''} · Tension ${b.pressure}/100</div></div>
      <p>${b.issues.map(i=>ISSUES[i]).join(' · ')||'No outstanding objections at last review.'} ${b.petition?'Vote by day '+b.petition.deadline+'. Ignoring it counts as a refusal. '+(b.stake>=50?'Expansion can freeze for 28 days. ':'')+(b.stake>50?'The majority holder can take command and declare a dividend.':''):''}
      ${b.veto>s.day?'Expansion frozen until day '+b.veto+'.':''} ${b.filing?'Hearing due day '+(b.filing+14):b.settled?'Compulsory purchase authorized.':''}</p>
      <div class="controls">${b.salaryDue?btn('wages','','Pay salary · '+money(b.salaryDue)):''}
      ${b.pressure||b.veto>s.day?btn('meet','','Mediate · 1,500 GT',!!b.filing):''}
      ${b.petition?btn('refuse','','Overrule partner',!!b.filing):''}
      ${btn('dividend','','Distribute · '+money(total),!total)}</div>
      <p class="subtext">Every 28 days, share up to a quarter of recent surplus after reserves. Distributed so far · ${money(b.draws)}.</p>
    </article>
    <details ${q?'open':''}><summary>Negotiate ownership</summary>
      <p>Settle at a staffed port with your partner aboard and off command, or include their ship in the division. Minimum claim 5,000 GT. A friendly cash exit adds 3,500 GT. Forced removal damages family ties and can trigger defections.</p>
      <div class="controls"><label>Terms <select id="board-mode">${Object.entries(TERMS).map(([k,v])=>`<option value="${k}" ${q?.mode===k?'selected':''}>${v}</option>`).join('')}</select></label>
      <label>Ask for a discount <select id="board-discount">${[0,5,15].map(n=>`<option ${q?.discount===n?'selected':''} value="${n}">${n}%</option>`).join('')}</select></label></div>
      <p>For a division, select one or more ships. To leave with the flagship, transfer all other ships and the company name. The new operator needs 11,000 GT in cash.</p>
      ${s.fleet.map(e=>`<label class="board-hull"><input type="checkbox" name="board-hull" value="${esc(e.id)}" ${q?.ids.includes(e.id)?'checked':''}> ${esc(e.ship.name)} · ${money(tradeInValue(e.ship,s.day))} ${esc(titleBlock(s,e,false,p)??'')}</label>`).join('')}
      <button type="button" data-action="board-preview">Preview settlement</button>
      ${!b.settled&&!b.filing?btn('arbitrate','','14-day arbitration · 4,500 GT',a.cash<4500):''}
      ${q?`<article class="kin-card" id="settlement"><strong>${TERMS[q.mode]} · ${q.mode==='silent'?'Shares unchanged':money(q.price)}</strong>
        <div class="board-stats">${stat('Pay now',money(q.cash))}${stat('Hull credit',money(q.assets))}${stat('Cash left',money(a.cash-q.cash))}${q.weekly?stat('Financed',money(q.deferred))+stat(q.mode==='bank'?'Total loan / wk':'Note / wk',money(q.weekly)):''}</div>
        <p>${q.mode==='note'?'Includes 8% interest over 26 weeks. ':''}${q.mode==='silent'?'They keep their post and dividends and waive future votes.':q.mode==='partial'?'Both owners stay. You gain ten percentage points.':esc(p.name)+' leaves. Flagship crew · '+q.left+' (minimum '+s.ship.minCrew+').'+(q.ships.length?' Joining the new firm · '+q.going+'.':'')}</p>
        <p>Estimated crew wages · ${money(q.payroll)}/day excluding bulk watches and shore staff.</p>
        ${q.pay?`<p>New operator · ${q.appointments} outside captain hires · ${q.relief} relief hands · ${money(q.pay)}/day including overhead. Cash covers ${Math.max(0,Math.floor(q.cash/q.pay))} days before fuel, repairs or earnings.</p>`:''}
        ${q.short.length?`<p class="bad">${esc(q.short.join(' · '))}</p>`:''}
        <p>${esc(q.blocker??'Offer valid today. Your partner may counter.')}</p>
        ${btn('sign',q.token,q.mode==='force'?'Enforce settlement':'Submit binding offer',!!q.blocker)}</article>`:''}
    </details>`:''}
    <details ${q?.people.length?'open':''}><summary>Crew loyalties &amp; succession · ${team.length}</summary>
      <p>Scores out of 100 reflect command, friendships, service and family. A retention bonus covers a split for 90 days. After a year you may retire at port with a willing successor and a spare hand aboard.</p>
      <div class="board-roster">${personnel||'Hire crew to build a succession plan.'}</div></details>
    ${companies?`<details><summary>Alliances &amp; acquisitions</summary>${companies}</details>`:''}
    ${b.events.length?`<details><summary>Board minutes · day ${b.events[0].day}</summary>${b.events.map(e=>'<p>Day '+e.day+' · '+esc(e.text)+'</p>').join('')}</details>`:''}
  </details>`;
}
