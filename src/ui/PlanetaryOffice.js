import { formatTallies as money } from '../currency.js';
import { COLONY_DISTRICTS as models } from '../data/frontierColony.js';
import { avatar } from './art.js';
import { limits, continuityLimits, supplyLimits, repairLimits, floors, interval, saving } from '../engine/PlanetaryOffice.js';

const names={needs:'Local needs',off:'Stop',land:'Develop land',lines:'Extend utilities'};
const short=n=>n?n/1000+'k':'0';
const benefit=(key,rating)=>key==='governor'?'One start every '+interval(rating)+' days':saving(rating)+'% off department builds';

function appointment(slot,control,esc,details) {
  const {key,staff,applicants,skill,blocker}=slot;
  const card=a=>`<div class="council-person">${avatar(a.person??a,52)}<div><strong>${esc(a.name)}</strong>
    <small>${a.person?'Crew · Lv '+a.person.level:'Local'} · ${skill==='engineering'?'Engineering':'Leadership'} ${a.rating}</small>
    <small>${benefit(key,a.rating)} · ${money(a.daily)}/day</small></div></div>`;
  if(staff)return `${card(staff)}
    <small>In office since day ${staff.since}</small>
    ${details(key+'-return','Change appointment',`
      <p>${staff.person?'Returns to the flagship with their experience and equipment.':'Ends this local appointment. Signing fees are spent.'}
      ${key==='governor'?'Delegated repairs, construction and new freight awards stop.':'Future orders lose this discount.'}</p>
      ${control('release:'+key,staff.person?'Recall to flagship':'Release official',blocker)}
      ${blocker?`<small>${esc(blocker)}</small>`:''}`)}`;
  const list=applicants.map(a=>`<article>${card(a)}
    ${control(a.person?'promote:'+key+':'+a.index:'hire:'+key+':'+a.local,a.person?'Promote from flagship':'Hire · '+money(a.fee),a.blocker)}
    ${a.blocker?`<small>${esc(a.blocker)}</small>`:''}</article>`).join('');
  return details(key+'-hire','Hire or promote',`
    <p>Local candidates charge a signing fee. Promoted crew leave the flagship and switch to the salary shown. Recall them while docked with an empty bunk.</p>
    ${list}${applicants.length===2?'<small>No eligible non-owner crew aboard.</small>':''}`);
}

export function planetaryOffice(p,button,esc){
  const b=p.council;
  if(!b)return '';
  const opened=new Set(Array.from(globalThis.document?.querySelectorAll?.('details[data-council][open]')??[],el=>el.dataset.council));
  const details=(key,title,content)=>{
    const id=p.port+'-'+key;
    return `<details data-council="${esc(id)}" ${opened.has(id)?'open':''}><summary>${title}</summary>${content}</details>`;
  };
  const control=(value,label,reason)=>button('council|'+value,label,reason);
  const choices=(values,current,arg,label)=>`<div class="council-options">${values.map(v=>
    control(arg+v,label(v)).replace('<button ','<button aria-pressed="'+(current===v)+'" ')).join('')}</div>`;
  const chief=b.staff.governor;
  const next=b.choices[b.next];
  const waiting=Object.keys(b.budgets).filter(k=>b.budgets[k].focus!=='off').map(k=>b.choices[k]?.reason).filter(Boolean);
  const summary=b.hold||(next?'Proposed · '+next.label+' · '+money(next.price):waiting[0]??'Choose a department order');
  const latest=b.log.find(x=>x.includes(' approved '));
  const rows=b.slate.map(slot=>{
    const key=slot.key,dept=b.budgets[key],q=b.choices[key];
    const left=dept?Math.max(0,dept.limit-dept.used):0;
    const head=`<b>${slot.title}</b> · ${esc(slot.staff?.name??'Vacant')}`;
    const appointmentRow=appointment(slot,control,esc,details);
    if(!dept)return `<div class="council-chair"><h4>${head}</h4>${appointmentRow}
      ${control('run:'+(b.auto?'off':'on'),b.auto?'Pause construction':'Delegate construction',chief?null:'Appoint a governor first')}
      <p>${esc(summary)}${b.auto&&next?' · Earliest day '+Math.max(p.accounts.today+1,b.review):''}</p>
      <small>Cash floor in GT · HQ reserves also apply</small>
      ${choices(floors,b.floor,'floor:',short)}</div>`;
    const mandate=names[dept.focus]??models[dept.focus].label;
    return details(key,head+`<small>${mandate}${dept.once&&dept.focus!=='off'?' once':''} · ${money(left)} left</small>`,`
      <label>28-day limit · ${money(dept.used)} spent</label>
      ${choices(limits,dept.limit,'limit:'+key+':',short)}
      ${choices(['once','repeat'],dept.once?'once':'repeat','mode:'+key+':',v=>v==='once'?'One start':'Repeat')}
      <small>Only authorize this work</small>
      ${choices(['off',...slot.options],dept.focus,'focus:'+key+':',k=>names[k]??models[k].label)}
      <p class="council-quote">${q?.label?esc(q.label)+' · '+money(q.price):''}${q?.reason?(q.label?'<br>':'')+esc(q.reason):''}${!q?'Choose a mandate':''}</p>
      ${appointmentRow}`);
  }).join('');
  return `<section class="planet-office" aria-label="Planetary government">${details('office',
    `<b>Planetary office</b> · ${b.auto?'Construction delegated':'Manual construction'}${b.supplies.limit?' · Supply orders on':''}<small>${esc(summary)}</small>`,`
    <p>Officials · ${money(b.daily)}/day · ${money(7*b.daily)}/week</p>
    <small>Salaries and signing fees go to colony expenses. Limits cover new governor orders only and renew on day ${b.reset}.</small>
    ${latest?`<p class="council-log">${esc(latest)}</p>`:''}
    <div class="council-grid">${rows}</div>
    ${details('supplies','Supply contracts · '+(b.supplies.limit?money(Math.max(0,b.supplies.limit-b.supplies.committed))+' left':'Manual'),
      '<p>Allow the governor to post one order a day for missing depot stock and accept the lowest escrow bid. Your own postings stay manual. Urgent supplies come first. Orders cover orbital reserves, a crossing plus four days of surface use (10–21 days total) and requested building materials.</p>'+
      '<p>Uses local freight cash first, then company cash above your floor and HQ reserve. Each award counts its full escrow against this 28-day limit. Unused funds return to the freight account.</p>'+
      '<strong>'+money(b.supplies.committed)+' committed · resets day '+b.reset+'</strong>'+
      (chief?choices(supplyLimits,b.supplies.limit,'supplies:',n=>n?short(n):'Stop'):'<p>Appoint a governor to authorize freight.</p>')+
      (chief&&b.supplies.limit?'<p>'+esc(b.supplies.status??'Reviewing bids tomorrow')+'</p>':'')+
      '<small>Stopping new awards leaves previous bookings in place.</small>')}
    ${details('continuity','Emergency shifts · '+money(b.continuity.spent)+' of '+money(b.continuity.limit),`
      <p>When orbital supplies run low, 12 staff can reclaim up to two water at 24 GT each and grow two food for one water and 84 GT per day. The governor also fills vacancies at 28 GT a head when online with morale above 30%.</p>
      <small>Separate 28-day limit. Protects both cash floors. Hiring raises future upkeep. Resets day ${b.reset}.</small>
      ${chief?choices(continuityLimits,b.continuity.limit,'continuity:',n=>n?money(n):'Off'):'<p>Appoint a governor to authorize shifts.</p>'}
      ${chief&&b.continuity.limit?'<p>'+esc(b.continuity.status??'Reviewing tomorrow')+'</p>':''}`)}
    ${details('repairs','Maintenance · '+money(b.repairs.spent)+' of '+money(b.repairs.limit),`
      <p>Repair the station at 76% integrity or below. Each 24 points costs 900 GT and 5 parts. The company cash floor applies.</p>
      <p>While authorized, crews also use local supplies to fix pumps and habitats. Construction and outside relief stay separate.</p>
      ${chief ? choices(repairLimits,b.repairs.limit,'repairs:',v=>v?money(v):'Manual') : '<p>Appoint a governor to delegate repairs.</p>'}
      <small>${b.repairs.limit?esc(b.repairs.status??'Checking tomorrow'):'Manual repairs'} · Resets day ${b.reset}</small>`)}
    ${details('rules','How orders work',`<p>Choose a limit and one instruction per department. One start stops the order after approval. Repeat keeps it in force across budget periods. Directors lower the price of their own orders. A governor can work without them. Funded departments take turns. Blocked orders wait.</p>
      <p>Local needs checks power and beds in Public works, production gaps in Industry and air, water, food and medicine in Public services. The governor waits if the chosen department has no need.</p>
      <p>Buildings require vacant, serviced plots. Extend utilities adds one neighbouring corridor. Develop land opens one tract at a time. No demolition. Stopping future starts leaves work in progress intact.</p>
      <p>Two metals and two parts stay in reserve for local needs. Industry avoids homes and the landing hub. Check air and protect your station.</p>`)}
    ${b.log.length?`<h4>Decisions</h4>${b.log.map(x=>`<p class="council-log">${esc(x)}</p>`).join('')}`:''}`)}</section>`;
}
