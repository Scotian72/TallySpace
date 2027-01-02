import { concern, queue, leaveView } from '../engine/CrewRequests.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';

export function requestBanner(s,esc){
  if(!s||s.isOver)return '';
  const list=queue(s);
  const next=list[0];
  const waiting=s.shoreLeave.find(l=>s.day>=(l.prizeDue??l.start+7));
  if(!next&&!waiting)return '';
  const label=next?next.c.name+' · '+next.q.title+' · '+(next.q.due-s.day)+'d left':waiting.person.name+' · check return from leave or duty';
  return `<div class="alert alert--warning"><span>${esc(label)}</span>
    <button type="button" class="link-btn" data-action="hq-personnel" data-arg="crew-requests">Crew requests${list.length>1?' ('+list.length+')':''}</button></div>`;
}

export function riskNote(s,job,esc){
  const issue=concern(s,{ship:s.ship,id:'flagship',crew:s.company.crew},job);
  return issue?`<p class="warn">${esc(issue.c.name)} objects. Selecting this job opens a crew review before you commit.</p>`:'';
}

export function requestDesk(s,esc){
  const pending=queue(s), leave=leaveView(s);
  const guard=s.guard()||s.isOver;
  const cards=pending.map(({q,c,r,key,bonus,firm,blocker,dest})=>{
    const button=(choice,label,locked=false)=>`<button type="button" class="btn-secondary" data-action="crew-request" data-arg="${esc(key)}" data-choice="${choice}" ${guard||locked?'disabled':''}>${label}</button>`;
    const away=q.kind==='leave'||dest;
    const warn=away&&r.id!=='office'&&r.crew.filter(m=>m.isFit).length<=r.ship.minCrew;
    const danger=q.kind==='danger';
    return `<article class="ask-card ${danger?'ask-danger':''}">
      <div class="life-person"><div>${avatar(c,48)}</div><div><strong>${esc(c.name)}</strong> · ${esc(r.ship.name)}
        <br>Reply before day ${q.due} · ${q.due-s.day}d left</div></div>
      <button class="link-btn" type="button" data-action="open-life" data-arg="${esc(c.name)}">Life &amp; past decisions</button>
      <h4>${esc(q.title)}</h4><p>“${esc(q.reason)}”</p>
      ${danger?`<p>Safer duty or no reply rules out hazardous jobs for this watch for seven days. Hazard pay or orders cover comparable or lower risk here for seven days. Retry the job if it’s still open.</p>
        ${firm?'<p class="bad">You overruled this person in the last 60 days. They won’t take that order again yet.</p>':''}
        <div class="controls">${button('standDown','Safer duty · +6')}${button('bonus','Hazard pay · '+money(bonus)+' · +2',s.company.cash<bonus)}${firm?'':button('insist','Insist · −8')}</div>`:
        `${q.kind==='leave'?'<p>Seven days off watch · '+money(s.crewDailyPay(c,r))+'/day. Pay continues until pickup. The post opens up.</p>':''}
        ${dest?'<p>Current duties end on transfer.'+(dest.id!=='office'&&!dest.ship.captain?' They will take command.':'')+'</p>':''}
        ${warn?'<p class="bad">This would leave the ship short of fit crew.</p>':''}
        ${blocker?'<p class="warn">'+esc(blocker)+'</p>':''}
        ${q.kind==='leave'?`<p class="subtext">One week costs ${money(7*s.crewDailyPay(c,r))}. Choose first berth to allow automatic pickup by another company ship here. A full ship leaves them on payroll ashore.</p>`:''}
        <div class="controls">${button('grant',q.kind==='leave'?'Original ship · +5':'Approve · +5',blocker)}${q.kind==='leave'?button('first-berth','First berth · +5',blocker):''}${q.delayed?'':button('later','Wait 14 more days')}${button('decline','Decline · −3')}</div>`}
      </article>`;
  });
  for(const {person,place,until,ships,pay,prizeDue,firstBerth} of leave){
    const waited=Math.max(0,s.day-until);
    cards.push(`<article class="ask-card"><div class="life-person">${avatar(person,44)}<strong>${esc(person.name)} · ${esc(place)}</strong></div>
      <p>${s.day<until?(prizeDue?'Prize duty until day ':'Paid leave until day ')+until:'Ready for pickup'} · ${money(pay)}/day. ${firstBerth?'First free berth on any company ship at this port.':'Automatic return to the original ship here. You can also choose another available ship.'}</p>
      ${waited?`<p class="warning">${waited} days waiting · ${money(waited*pay)} in scheduled pay since their return date.</p>`:''}
      <div class="controls">${ships.map(r=>`<button type="button" class="btn-secondary" data-action="leave-pickup" data-arg="${person.personnelId}" data-choice="${esc(r.id)}" ${guard?'disabled':''}>Join ${esc(r.ship.name)}</button>`).join('')}</div></article>`);
  }
  return `<section id="crew-requests" class="panel" tabindex="-1"><h3>Crew requests · ${pending.length}</h3>
    ${cards.length?'<p class="subtext">Numbers show loyalty and morale changes. No reply costs 5 of each. See past decisions in the crew file under Life.</p><div class="ask-grid">'+cards.join('')+'</div>':
      '<p class="subtext">No requests waiting. Check Life in each crew file for past decisions.</p>'}</section>`;
}
