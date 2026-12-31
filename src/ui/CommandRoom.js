import {safetyView} from '../engine/CrewSafety.js';
import {shipPlan} from './ShipPlan.js';
import {SMALL_CRAFT} from '../data/smallCraft.js';
import {stationDirectory} from './StationDeck.js';
import {recoveryForecast,daysLeft} from '../engine/Derelict.js';
import {formatTallies as gt} from '../currency.js';
import {avatar} from './art.js';
import {deliveryTiming,priorityLetter,enquiries,rooms,topics,CATEGORIES} from '../data/wardroom.js';
import {companyRooms,talk,fieldLead,foundingPlan} from '../engine/Wardroom.js';
import {crewRelationships} from '../engine/CrewRelations.js';
import {stamp,link,localName} from '../engine/Dispatches.js';
import {walkable,deckPath} from './DeckArt.js';
import {point,layout,paintRoom} from './CommandArt.js';

const btn=(op,arg,line,selected=false,disabled=false)=>`<button type="button" data-action="room-${op}" data-arg="${arg}" ${selected?'aria-pressed="true"':''} ${disabled?'disabled':''}>${line}</button>`;
const start=()=>({room:'bridge',pos:{x:7,y:4},topic:'watch',key:null,page:0,filter:'All',limit:6,opened:null});
const unread=s=>s.cabin.letters.filter(m=>!m.read).length;
const disabled=s=>Boolean(s.guard());
const contactKey=m=>m.face?.personnelId?'crew-'+m.face.personnelId:
  JSON.stringify([m.sender,m.source??null,m.face?.appearance?.seed??null]);
function correspondence(s,u,esc){
  const contacts=new Map();
  for(const m of s.cabin.letters){
    const key=contactKey(m);
    if(!contacts.has(key))contacts.set(key,{last:m,letters:[]});
    contacts.get(key).letters.push(m);
  }
  const active=contacts.get(u.sender);
  const directory=contacts.size?`<details class="room-contacts"><summary>Correspondents · ${contacts.size}</summary>
   <small>People and desks in your delivered mail. The newest signature identifies each conversation.</small>
   ${[...contacts.values()].map(({last,letters})=>`<button class="room-sender" type="button" data-action="room-thread" data-arg="${last.id}">
     ${last.face?avatar(last.face,40):''}<span>${esc(last.sender)}<small>${letters.length} received · ${letters.filter(m=>!m.read).length} unread</small></span></button>`).join('')}
   </details>`:'';
  if(!active)return {directory,heading:'',messages:null};
  const m=active.last;
  const person=companyRooms(s).roster.find(x=>m.face?.personnelId&&x.person.personnelId===m.face.personnelId);
  const port=stationDirectory(s).find(x=>x.name===m.sender&&s.ship.location===m.source);
  const visit=person?btn('find',esc(person.key),'Meet '+esc(person.person.name)+' ↗'):port?btn('visit',esc(port.id),'Visit on the station ↗'):'';
  const heading=`<div class="room-brief"><strong>${esc(m.sender)}</strong><small>Last received ${stamp(m.received)}${m.source?' · from '+esc(localName(m.source)):''}</small>
  <div class="room-options">${visit}${btn('filter','All','Back to all mail')}</div></div>`;
  return {directory,heading,messages:active.letters};
}
function mailbox(s,u,esc){
  const {directory,heading,messages}=correspondence(s,u,esc);
  const active=s.cabin.letters.filter(m=>priorityLetter(m,s.day));
  const letters=messages??s.cabin.letters.filter(m=>u.filter==='Priority'?active.includes(m)||m.id===u.opened:u.filter==='All'||m.kind===u.filter||u.filter==='Unread'&&(!m.read||m.id===u.opened));
  const radio=s.comms.packets.some(p=>!p.cancelled&&p.mode==='radio'&&
    (p.target==='flagship'||p.kind==='order')&&p.due<(s.day+1)*1440);
  return `<div class="room-inbox">
    <div class="room-bar"><strong>Personal terminal · ${unread(s)} unread</strong>${btn('all','','Mark all read',false,disabled(s)||!unread(s))}</div>
    <p>${stamp(s.day*1440+s.comms.minute)} · ${esc(s.ship.travelPlan?'Under way':localName(s.ship.location))}. Only received dispatches appear. Figures reflect the time sent.</p>
    <div class="room-options">
    ${radio?btn('radio','','Receive next signal',false,disabled(s)):''}
    <button type="button" data-action="dispatch-open">Dispatch office ↗</button>
    </div>
    ${s.comms.enabled&&s.fleet.some(e=>e.ship.captain)?`<details class="room-hail"><summary>Hail a captain</summary>
      <p>Allow time both ways. The captain checks the ship when your question arrives. A change of command can leave it unanswered.</p>
      ${s.fleet.filter(e=>e.ship.captain).map(e=>`<div class="hail-recipient"><strong>${esc(e.ship.name)}</strong>
       <small>${esc(e.ship.captain.name)} · ${esc(link(s,e.ship))}</small>
       <div class="room-options">${Object.entries(enquiries).map(([k,title])=>{
         const pending=s.comms.packets.some(p=>!p.cancelled&&p.target===e.id&&p.action==='hail'&&p.args[1]===k);
         return btn('hail',e.id+'|'+k,title+(pending?' · queued':''),false,disabled(s)||pending);
       }).join('')}</div></div>`).join('')}</details>`:''}
    ${directory}
    <details><summary>How does mail reach me?</summary><p>Radio takes minutes within a system. Across systems a mail ship, passing hull or jump drone carries the report. While you’re moving it follows your next stop. A broken bridge can delay reception. Ordinary packets expire after 21 days. On a longer route, signed letters get the journey plus seven days to catch up, up to 90 days total. Work deadlines still apply. The terminal stores 80 deliveries. It reserves up to eight places for unread priority mail.</p></details>
    <div class="room-options">${['All','Unread',...(active.length||u.filter==='Priority'?['Priority']:[]),...CATEGORIES.filter(k=>s.cabin.letters.some(m=>m.kind===k))].map(k=>btn('filter',k,k,!messages&&k===u.filter)).join('')}</div>
    ${heading}
    ${letters.slice(0,u.limit).map(m=>{
      const expired=m.expires&&s.day>m.expires;
      const timing=deliveryTiming(m,s.day);
      const job=m.offer&&!expired&&m.source===s.ship.location&&!s.ship.travelPlan&&s.findPostedContract(m.offer);
      const ship=m.vessel&&s.getFleetShip(m.vessel);
      const debrief=ship&&m.kind==='Crew'&&m.urgent&&!expired&&ship.crew.some(c=>safetyView(s,c,ship)?.jobs.length);
      const tab=m.vessel&&m.kind==='Contract'?'headquarters':({Company:'headquarters',Fleet:'fleet',Crew:'crew',Rival:'reach',Contract:'contracts',Colony:'headquarters'})[m.kind];
      return `<article class="room-letter">
        ${btn('letter',m.id,(priorityLetter(m,s.day)?'⚠ ':m.read?'':'● ')+esc(m.sender)+' · '+esc(m.kind)+'<small>Received '+stamp(m.received)+'</small>',u.opened===m.id)}
        ${u.opened===m.id?`<div class="signed-mail">${m.face?avatar(m.face,48):''}<p>${esc(m.message)}</p></div>
          <small>Sent ${stamp(m.sent)} · ${esc(m.via)}${timing?' · '+esc(timing):''}</small>
          ${m.kind==='Crew'&&m.source&&m.face?.personnelId&&s.shoreLeave.some(x=>x.person.personnelId===m.face.personnelId)?`<button type="button" data-action="hq-personnel" data-arg="crew-requests">Check pickups ↗</button>`:debrief?`<button type="button" data-action="hq-jump" data-arg="hq-crew-${esc(m.vessel)}">Answer the crew ↗</button>`:m.kind==='Colony'&&s.outposts.projects[m.source]?.colony?.opened?`<button type="button" data-action="hq-jump" data-arg="residents-${esc(m.source)}">Review residents ↗</button>`:m.vessel&&m.kind==='Contract'&&!expired&&s.getShipJobOffers(m.vessel).length?`<button type="button" data-action="hq-jump" data-arg="hq-jobs-${esc(m.vessel)}">Compare captain’s offers ↗</button>`:job?btn('offer',m.offer,'Review live offer') : tab?`<button type="button" data-action="goto-tab" data-arg="${tab}">${expired?'Check current '+tab:'Open '+tab} ↗</button>`:''}`:''}</article>`;
    }).join('')||'<p>No deliveries here yet.</p>'}
    ${letters.length>u.limit?btn('more','','Show earlier mail'):''}
  </div>`;
}
// Use the person on the desk today. A recruit or an incumbent can leave.
function referral(s,m,esc){
  const contacts=stationDirectory(s);
  if(!contacts.length)return '';
  const skill=m.role.toLowerCase();
  const options=[
    s.company.crew.some(c=>c.injuredDays>0)&&['clinic','We have someone hurt. I’d go straight to'],
    s.ship.integrity<60&&['teo','For a hull like ours I’d ask'],
    s.ship.fuel<s.getFuelCapacity()*.25&&['dock','Before we run dry I’d look for'],
    /command|negotiator|captain/.test(skill)&&['office','If you want a direct introduction, start with'],
    /command|negotiator|captain/.test(skill)&&['directory','For company work, I’d speak to'],
    /medic|rescue/.test(skill)&&['clinic','For someone who knows the local crews I’d try'],
    /engine|repair/.test(skill)&&['teo','To talk shop I’d ask'],
    /engine|quarter|pilot/.test(skill)&&['dock','For the latest at the docks I’d ask'],
    /science|navigat/.test(skill)&&['training','For training I’d ask'],
    /security|marine|boarding/.test(skill)&&['bar','If you’re looking for company, try'],
    ['contracts','If you need work here, ask'],['bar','You could stop in and see']
  ];
  for(const [id,line] of options.filter(Boolean)){
    const who=contacts.find(p=>p.id===id);
    if(who)return `<p class="room-referral">“${line} ${esc(who.name)}.”</p>${btn('visit',esc(id),'Meet '+esc(who.name)+' · '+esc(who.room)+' ↗')}`;
  }
  return '';
}
function conversation(ui,s,u,m,esc){
  const c=m.person,reply=talk(s,m,u.topic),personal=u.topic==='personal'&&!m.staff;
  const wait=Math.max(s.cabin.lastTalk===s.day?1:0,(s.cabin.visits[c.personnelId]?.day??-14)+14-s.day);
  const relationship=m.staff?null:crewRelationships(s,c).find(r=>r.name===s.founder?.name);
  const entry=m.vessel?s.getFleetShip(m.vessel):s.fleet.find(e=>e.crew.includes(c));
  const review=!m.staff&&(entry||s.company.crew.includes(c))&&ui.crewSafetyPanel?.(s,c,entry);
  const choices={...topics};
  if(!m.staff&&(c.life?.home||s.legacy.children.some(k=>k.parent===c.personnelId)))choices.home='News from home';
  if(c.crewJobs?.length)choices.recall=review?'Last job · review':'Last job';
  const go=reply.family?'hq-personnel':reply.body?'open-body':reply.offer?'inspect-job':reply.tab==='bridge'?'room-chart':'goto-tab';
  return `<div class="room-voice" aria-live="polite">
    <div class="room-bio">${avatar(c,56)}<div><strong>${esc(c.name)}</strong><small>${esc(m.role)} · ${esc(m.home)}</small>
    <small>${c.isPartner?'Co-founder · ':''}${esc(relationship?.label??c.traits?.slice(0,2).join(' · ')??'On duty')}</small></div></div>
    <div class="room-options">${Object.entries(choices).map(([k,t])=>btn('talk',k,t,k===u.topic)).join('')}</div>
    <p>“${esc(reply.text)}”</p>
    ${!m.staff&&u.topic==='lead'?referral(s,m,esc):''}
    ${c.isPartner&&u.topic==='work'?openingAdvice(s,esc):''}
    ${u.topic==='recall'&&review?review:''}
    ${personal?(wait>0?`<small>Private talk available again on day ${s.day+wait}.</small>`:`<div class="room-options">${btn('answer','listen','Stay and listen',false,disabled(s))}${btn('answer','rush','Cut it short',false,disabled(s))}</div>`):''}
    <button type="button" data-action="${go}" data-arg="${esc(reply.family?'family-register':reply.body?s.ship.location+'|'+reply.body:reply.offer??(reply.tab==='bridge'?m.room:reply.tab))}">${esc(reply.action)} ↗</button>
    ${btn('back','','End talk')}
  </div>`;
}

function view(s,u){
  const area=companyRooms(s);
  const craft=area.craft.find(item=>item.id===u.craft)??area.craft[0];
  const visitor=area.tours.find(t=>t.id===u.tour)??area.tours[0];
  const kind=u.room==='tour'&&visitor?(visitor.tier<3?'skiff':'bridge'):area.tier===1?'solo':area.skiff?'skiff':'bridge';
  const shipboard=!s.comeback.ashore&&!s.comeback.job;
  const available=Object.keys(rooms).filter(k=>k==='quarters'||k==='office'&&area.atOffice||k==='council'&&area.council||
    ['party','visitors','tour'].includes(k)&&area.roster.some(m=>m.room===k)||shipboard&&(k==='flight'&&area.craft.length>0||k==='bridge'||!area.skiff&&['engine','mess'].includes(k)));
  if(!available.includes(u.room))Object.assign(u,start(),{room:available[0]});
  const list=area.roster.filter(m=>m.room===u.room&&(!m.vessel||m.vessel===visitor?.id));
  const visual=u.room==='party'?'engine':u.room==='tour'?'bridge':u.room;
  const size=kind!=='bridge'&&visual==='bridge'?4:6;
  if(u.page*size>=list.length)u.page=0;
  const people=list.slice(u.page*size,(u.page+1)*size);
  const deck=layout(visual,kind,people);
  if(!walkable(u.pos.x,u.pos.y,deck))u.pos={x:7,y:4};
  return {...area,player:s.founder,visitor,craftFocus:craft,available,people,deck,list,size,kind,pos:u.pos,active:u.key,room:visual,place:s.ship.location,damage:(u.room==='tour'?visitor.hull:s.ship.integrity)<45};
}
function cockpit(v,esc){
  const c=v.craftFocus,spec=SMALL_CRAFT[c.templateId];
  if(!spec)return '';
  const manifest=Object.entries(c.roles).map(([role,name])=>{
    const p=v.roster.find(m=>m.person.name===name);
    return p?btn('find',p.key,esc(role)+' · '+esc(name)):'<small>'+esc(role)+' · vacant</small>';
  }).join('');
  return `<div class="room-brief"><strong>${esc(c.name)} · ${spec.seats} seat${spec.seats===1?'':'s'}</strong>
  <small>${esc(spec.role)}</small><p>Hull ${c.stored?.compartments.hull??'—'}% · fuel ${c.stored?.fuel??0}/${spec.fuelCapacity}</p>
  <div class="room-options">${manifest}</div>
  ${btn('deck','','Ready flight deck ↗')}</div>`;
}
function openingAdvice(s,esc){
  const plan=foundingPlan(s);if(!plan)return '';
  const {hand,short,disposals,gap}=plan;
  const line=after=>after===null?'':(after<0?gt(-after)+' short':gt(after)+' left')+' after repairs';
  return `<details class="repair-advice"><summary>Compare ways to save her</summary>
  <small>${gap?gt(gap)+' short for parts alone.':'Parts are covered.'} Compare one change at a time.</small>
  ${disposals.map(item=>`<p><strong>Sell ${esc(item.name.toLowerCase())} · ${gt(item.value)}</strong><small>${esc(line(item.after))} · ${esc(item.keep)}</small></p>`).join('')}
  ${hand?`<p><strong>Hire ${esc(hand.person.name)} · ${gt(hand.quote.wage)}/day</strong><small>One day’s pay to sign. About ${hand.quote.days} days of repairs, ${esc(line(hand.quote.cash))}. Still need ${Math.max(0,plan.q.missing-1)} more hands.</small></p>`:''}
  ${short?`<p><strong>${esc(short.j.type)} · ${esc(localName(short.j.destination))} · ${short.away}d round trip</strong>
    <small>${short.cost.chance}% success. Expect ${gt(short.trip.expected)} cash after an empty return and seven days of bills, before repairs. Failure leaves ${gt(short.trip.failed)}.</small>
    ${short.spare!==null?`<small class="${short.spare<=0?'warning':''}">${short.spare<=0?'Could lose the wreck.':short.spare+' days to spare.'} Assumes no progress while away.</small>`:''}
    <button data-action="inspect-job" data-arg="${esc(short.j.id)}">Review this job ↗</button></p>`:'<p>No profitable short public run ready.</p>'}
   </details>`;
}
function briefing(s,v,u,esc){
  const people=v.docked?stationDirectory(s):[];
  const nearby=people.length?`<details><summary>Station directory · ${esc(localName(v.here))}</summary>
    <div class="room-options">${people.map(p=>btn('visit',esc(p.id),esc(p.name)+'<small>'+esc(p.room)+'</small>')).join('')}</div></details>`:'';
  let brief='';
  if(s.derelict?.status==='adrift'){
    const q=recoveryForecast(s),days=daysLeft(s);
    const room=q.days==null?'No repair watch':q.days>=days?'Repair watch too slow':days-q.days+' spare days at current pace';
    const cash=q.cash==null?'Price the repairs at Hollow Drift.':(q.cash<0?gt(-q.cash)+' short':gt(q.cash)+' left')+' after parts and current overhead. New hires and travel extra.';
    brief=`<div class="room-brief"><strong>Kittiwake · ${days} days left</strong>
      <small>${room} · ${q.missing?q.missing+' more hands':'Crew ready'}</small>
      <small>${cash}</small>${openingAdvice(s,esc)}<button type="button" data-action="goto-tab" data-arg="derelict">Check repairs ↗</button></div>`;
  }else if(s.ship.activeContract){
    const j=s.ship.activeContract;
    brief=`<div class="room-brief"><strong>${esc(j.type)} · ${esc(localName(j.destination))}</strong><small>${gt(j.payout)} gross · ${s.ship.fuel} fuel aboard</small></div>`;
  }else{
    const letter=s.cabin.letters.find(m=>priorityLetter(m,s.day))??s.cabin.letters.find(m=>!m.read);
    if(letter)brief=`<div class="room-brief"><small>${letter.urgent?'Priority':'Latest'} · ${stamp(letter.received)}</small>${btn('open',letter.id,esc(letter.sender)+' · '+esc(letter.kind)+' ↗')}</div>`;
  }
  const lead=s.cabin.survey?.port===s.ship.location&&s.day-s.cabin.survey.day<14?fieldLead(s):null;
  const urgent=s.cabin.letters.find(m=>priorityLetter(m,s.day));
  if(urgent&&(s.derelict?.status==='adrift'||s.ship.activeContract)){
    brief=btn('open',urgent.id,'Priority · '+esc(urgent.sender)+' ↗')+brief;
  }
  if(lead?.active)brief=`<div class="room-brief"><strong>${esc(lead.title)}</strong><small>${esc(s.cabin.survey.by)} · ${esc(lead.text)}</small>
    <button data-action="open-body" data-arg="${esc(lead.port)}|${lead.body}">Review survey ↗</button></div>`+brief;
  return brief+nearby;
}

export function commandRoom(ui,s,esc){
  const u=ui.watchRoom??=start();
  const v=view(s,u);
  const guest=v.people.find(m=>m.key===u.key);
  const label=k=>k==='bridge'&&v.skiff?'Cockpit':k==='quarters'?(v.skiff?'Console':'Quarters')+(unread(s)?' · '+unread(s):''):rooms[k];
  const pin=(xy,id,name)=>{const [x,y]=point(...xy);
    return `<button type="button" class="room-pin" style="left:${x/3.2}%;top:${(y-11)/1.8}%" data-action="room-approach" data-arg="${id}" title="${esc(name)}" aria-label="${esc(name)}"><span>${id==='desk'?'✉':Number(id)+1}</span></button>`};
  return `<section id="command-room" class="room" aria-label="Command deck">
  <header><strong>${esc(u.room==='tour'?v.visitor.name:u.room==='party'?'Kittiwake':s.comeback.ashore?'Port lodgings':s.ship.name)}</strong><small>${esc(label(u.room))} / ${esc(s.ship.travelPlan?'To '+localName(s.ship.travelPlan.to):localName(s.ship.location))}</small></header>
  <nav class="room-options" aria-label="Rooms">${v.available.map(k=>btn('switch',k,esc(label(k)),k===u.room)).join('')}</nav>
  ${u.room==='tour'?`<div class="room-options">${v.tours.map(t=>btn('tour',esc(t.id),esc(t.name),t===v.visitor)).join('')}</div>`:''}
  <div class="room-grid"><div>
   <div class="room-stage"><canvas width="320" height="180" aria-label="${esc(label(u.room))} · tap the floor or use arrow keys to walk" tabindex="0"></canvas>
   ${v.deck.spots.map((xy,i)=>pin(xy,i,v.people[i].person.name)).join('')}
   ${!['quarters','flight'].includes(u.room)?pin(v.deck.terminal,'desk','Personal terminal'):''}</div>
   <div class="room-names">${u.room==='flight'?v.craft.map(item=>btn('craft',esc(item.id),esc(item.name),item===v.craftFocus)).join(''):''}${v.people.map((m,i)=>btn('approach',i,`${i+1} · ${esc(m.person.name)}<small>${esc(m.role)}</small>`,m===guest)).join('')}
   ${v.list.length>v.size?btn('page','','Next watch · '+(u.page+1)+'/'+Math.ceil(v.list.length/v.size)):''}</div>
   ${u.room==='flight'?'<small>Parked craft only. Select a pilot to find them aboard ship.</small>':u.room!=='quarters'?'<small>Tap a person to speak. Tap the floor to walk. Arrow keys and Enter work on the deck.</small>':''}
   </div><div class="room-side">
   ${u.room==='flight'?cockpit(v,esc):u.room==='quarters'?mailbox(s,u,esc):guest?conversation(ui,s,u,guest,esc):
     `<div class="room-bar"><strong>${v.list.length?v.list.length+' on this deck':'Quiet watch'}</strong>${btn('switch','quarters','✉ Mail · '+unread(s))}</div>
     ${briefing(s,v,u,esc)}
     <details class="room-finder"><summary>Find someone · ${v.roster.length} nearby</summary><div class="room-options">${v.roster.map(m=>btn('find',m.key,esc(m.person.name)+' · '+esc(m.vessel?m.home:label(m.room)))).join('')||'No visitors at present.'}</div></details>
     ${shipPlan(v,u)}
     <small>${v.docked?'Captains can visit when their ships dock here.':'Visitors can join you once both ships dock.'}</small>`}
   </div></div></section>`;
}

export function mountCommand(ui,s){
  const canvas=ui.el('command-room')?.querySelector?.('canvas');
  if(!canvas?.getContext)return;
  const u=ui.watchRoom,v=view(s,u);
  paintRoom(canvas,v);ui.currentRoom=v;
  if(v.room==='flight')return;
  canvas.onclick=e=>{
    const b=canvas.getBoundingClientRect();
    const x=Math.round(((e.clientX-b.left)*320/b.width-20)/20);
    const y=Math.round(((e.clientY-b.top)*180/b.height-76)/18);
    if(walkable(x,y,v.deck))walk(ui,{x,y});
  };
  canvas.onkeydown=e=>{
    const step={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if(step){e.preventDefault();const x=u.pos.x+step[0],y=u.pos.y+step[1];
      if(walkable(x,y,v.deck))walk(ui,{x,y});}
    if(e.key==='Enter'){
      e.preventDefault();
      const i=v.deck.stops.findIndex(p=>Math.abs(p.x-u.pos.x)+Math.abs(p.y-u.pos.y)===1);
      if(i>=0)roomAction(ui,'approach',i===0?'desk':String(i-1));
    }
  };
}
function walk(ui,to,after){
  clearInterval(ui.roomTimer);
  const v=ui.currentRoom,u=ui.watchRoom,canvas=ui.el('command-room').querySelector('canvas');
  const path=deckPath(u.pos,to,Boolean(after),v.deck);
  const tick=()=>{
    if(ui.currentRoom!==v||!canvas.isConnected||ui.activeTab!=='bridge'){clearInterval(ui.roomTimer);return;}
    if(path.length){Object.assign(u.pos,path.shift());paintRoom(canvas,v)}
    if(!path.length){clearInterval(ui.roomTimer);after?.()}
  };
  ui.roomTimer=setInterval(tick,60);tick();
}

export function roomAction(ui,key,arg){
  const s=ui.renderedSession,u=ui.watchRoom??=start();
  const render=()=>ui.refreshRoom();
  const reset=room=>Object.assign(u,{room,key:null,page:0,pos:{x:7,y:4},topic:'watch'});
  const inspect=()=>{const side=ui.el('command-room')?.querySelector('.room-side');
    if(side&&side.getBoundingClientRect().top>window.innerHeight-160)side.scrollIntoView({block:'center'})};
  if(key==='deck'){ui.showTab('ship');ui.el('panel-ship').querySelector('.flight-deck')?.scrollIntoView({block:'center'});return;}
  if(key==='craft'){u.craft=arg}
  if(key==='tour'){reset('tour');u.tour=arg}
  if(key==='visit'){
    if(stationDirectory(s).some(p=>p.id===arg)){ui.showTab('deck');if(ui.activeTab==='deck')ui.stationDeck.visitStop(arg)}
    return;
  }
  if(key==='open'){
    reset('quarters');u.sender=null;u.filter='All';u.limit=Math.max(6,s.cabin.letters.findIndex(m=>String(m.id)===arg)+1);
    u.opened=null;key='letter';
  }
  if(key==='approach'){
    const next=arg==='desk'?null:ui.currentRoom.people[Number(arg)];
    const xy=next?ui.currentRoom.deck.spots[Number(arg)]:ui.currentRoom.deck.terminal;
    walk(ui,{x:xy[0],y:xy[1]},()=>{
      if(next){u.key=next.key;u.topic='watch'}else reset('quarters');
      render();inspect();
    });return;
  }
  if(key==='find'){
    const m=companyRooms(s).roster.find(r=>r.key===arg);if(!m)return;
    reset(m.room);if(m.vessel)u.tour=m.vessel;if(ui.activeTab!=='bridge')ui.showTab('bridge');const v=view(s,u),i=v.list.indexOf(v.list.find(x=>x.key===arg));
    u.page=Math.floor(i/v.size);render();roomAction(ui,'approach',String(i%v.size));return;
  }
  if(key==='switch'||key==='plan'){reset(arg);if(ui.activeTab!=='bridge')ui.showTab('bridge')}
  if(key==='page'){u.page++;u.key=null;u.pos={x:7,y:4}}
  if(key==='talk')u.topic=arg;
  if(key==='back')u.key=null;
  if(key==='thread'){
    const m=s.cabin.letters.find(l=>l.id===Number(arg));if(!m)return;
    u.sender=contactKey(m);u.opened=null;u.limit=6;
    ui.el('command-room').querySelector('.room-contacts').open=false;
  }
  if(key==='filter'){u.sender=null;u.filter=arg;u.opened=null;u.limit=6}
  if(key==='more')u.limit+=6;
  if(key==='chart'){
    if(arg==='council')ui.dispatch('hq-jump','residents-'+s.ship.location);
    else {ui.dispatch('hq-jump','bridge-navigation');ui.dispatch('map-inspect',s.ship.location)}
    return;
  }
  if(key==='letter'){
    if(u.opened!==Number(arg)){u.opened=Number(arg);ui.onAction('cabin-action',{choice:'read',key:arg});return;}
    u.opened=null;
  }
  if(key==='offer'){ui.dispatch('inspect-job',arg);return;}
  if(key==='hail'){u.sender=null;u.filter='All';u.opened=null;ui.onAction('cabin-action',{choice:'hail',key:arg});return;}
  if(key==='radio'){ui.onAction('dispatch-choice',{choice:'listen'});return;}
  if(key==='all'){ui.onAction('cabin-action',{choice:'read-all'});return;}
  if(key==='answer'){
    const person=companyRooms(s).roster.find(m=>m.key===u.key)?.person;
    ui.onAction('cabin-action',{choice:arg,key:u.key});
    if(person&&person.personnelId){
      const member=companyRooms(s).roster.find(m=>m.person===person);
      if(member&&u.key!==member.key){u.key=member.key;render()}
    }
    return;
  }
  render();
}
