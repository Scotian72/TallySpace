import {impoundBlocker} from './DebtRecovery.js';
import {bodies,inspect} from './BodySurveys.js';
import {GATE_RULES} from '../data/regions.js';
import {quote as tradeQuote} from './Trade.js';
import {offices} from './PlanetaryOffice.js';
import {DERELICT_RULES,DERELICT_SALVAGE} from '../data/derelict.js';
import {recallLastJob} from './CrewJobMemory.js';
import {lifeView} from './CrewLife.js';
import {homeLetter,personalLetter} from './PersonalLetter.js';
import {depotNeeds} from './FrontierColony.js';
import {incidentView} from './FrontierIncidents.js';
import {shipRoute} from './FrontierOutpost.js';
import {inboundTender,reliefDays} from './FrontierTenders.js';
import {supplyWatch} from './ColonyWatch.js';
import { weeklyReview } from './CivicLife.js';
import {COMPANY_BY_ID} from '../data/companies.js';
import {RIVAL} from '../data/reach.js';
import {signature,voices} from '../data/wardroom.js';
import {hullTier} from '../data/hullTiers.js';
import {hail, report, now, note, localName} from './Dispatches.js';
import {formatTallies as money,formatSignedTallies as signed} from '../currency.js';
import {operatingView,historyView,majorCost} from './OperatingAccounts.js';
import {accountsView} from './FrontierAccounts.js';
import {recoveryForecast,partyEstimate,sellBlocker,daysLeft} from './Derelict.js';
import {identifyCrew,rememberConversation} from './CrewRelations.js';

const duty=c=>c.isCaptain?'Captain':c.post||c.rolePreference||c.profession?.talent||c.archetype||'Ship crew';
const post=c=>c.injuredDays>0?'mess':c.isCaptain?'bridge':
  /engin|repair|mechan|salvage|quartermaster/i.test(duty(c))?'engine':/security|medic|cook|marine|rescue|negotiator|boarding/i.test(duty(c))?'mess':'bridge';
const label=s=>s.ship.name;
export function companyRooms(s){
  const docked=!s.ship.travelPlan&&!s.comeback.job;
  const here=s.ship.location;
  const roster=[],tours=[],tier=hullTier(s.ship),skiff=tier===1||s.ship.templateId==='skiff';
  const craft=(s.ship.hangar?.craft??[]).filter(item=>item.state==='berthed'&&!item.wing);
  const airborne=new Set((s.ship.hangar?.craft??[]).filter(item=>item.wing).flatMap(item=>Object.values(item.roles)));
  const add=(c,room,role,home,key,staff=false,vessel=null)=>roster.push({person:c,room,role,home,key,staff,vessel});
  if(!s.comeback.ashore&&!s.comeback.job){
    for(const [i,c] of s.company.crew.entries())if(!c.isFounder&&!c.career?.course&&!airborne.has(c.name))
      add(c,skiff?'bridge':post(c),duty(c),label(s),'crew-'+(c.personnelId??'i'+i));
  }
  if(docked&&!s.comeback.ashore&&s.derelict?.status==='adrift'&&here===DERELICT_RULES.station)
    for(const [i,c] of s.derelict.crew.entries())add(c,'party',duty(c),'Kittiwake · Repair party','party-'+i);
  const office=s.companyHq.active,atOffice=docked&&office?.port===here;
  const site=docked?s.outposts.projects[here]:null;
  const council=!!site?.station?.opened;
  if(atOffice)for(const [i,c] of office.crew.entries())add(c,'office',duty(c),localName(here),'desk-'+i);
  if(council)for(const [job,a] of Object.entries(site.cabinet?.staff??{})){
    if(a)add(a.person??a,'council',offices[job]?.title??job,localName(here),'site-'+job,!a.person);
  }
  if(docked)for(const e of s.fleet){
    const c=e.ship.captain;
    if(e.ship.travelPlan||e.ship.location!==here||e.ship.integrity<=0||impoundBlocker(s,e.id,e.ship)||e.ship.laidUp)continue;
    const away=new Set((e.ship.hangar?.craft??[]).filter(item=>item.wing).flatMap(item=>Object.values(item.roles)));
    const watch=e.crew.filter(p=>p!==c&&!p.isFounder&&!p.career?.course&&!away.has(p.name));
    if(watch.length)tours.push({id:e.id,name:e.ship.name,tier:hullTier(e.ship),hull:e.ship.integrity});
    for(const p of watch)add(p,'tour',duty(p),e.ship.name,'watch-'+e.id+'-'+(p.personnelId??'i'+e.crew.indexOf(p)),false,e.id);
    if(!c||c.career?.course||away.has(c.name))continue;
    const g=s.fleetCommand.groups.find(g=>g.commander===e.id);
    add(c,atOffice?'office':council?'council':'visitors',g?'Commander · '+g.name:'Visiting captain',e.ship.name,'guest-'+e.id);
  }
  return {roster,tours,craft,tier,skiff,atOffice,council,docked,here};
}

// Recommend a real flight, never the unseen yield. Local flight costs already include return.
export function fieldLead(s){
  const port=s.ship.location;
  if(s.ship.travelPlan||s.comeback.ashore||s.comeback.job||s.ship.activeContract||!s.activeCrew().length)return null;
  const recent=s.cabin.survey;
  const tips=bodies.map(body=>inspect(s,port,body)).filter(v=>v&&v.lead&&(!v.report||v.remaining>0||v.site&&!v.certified&&!v.race?.claimed));
  const goal=v=>v.report?(v.site&&!v.certified&&!v.certify?'certify':'collect'):v.crew&&!v.probe?'probe':'crew';
  const score=v=>(v[goal(v)]?0:10)+(v.report?2:0)+(v.site?3:0)+(v.body==='belt'?1:0);
  const v=tips.sort((a,b)=>score(b)-score(a))[0];
  if(!v)return null;
  const op=goal(v),fuel=op==='crew'?v.g.fuel:op==='certify'?2:1;
  const item=v.report&&op==='collect'?tradeQuote(s,port,v.g.good,v.amount,'sell').total:0;
  const note=op==='certify'?'File the site survey.':op==='collect'?'Recover up to '+v.amount+' '+v.g.good+'. '+(item?'Local price today · '+money(item)+' gross before buyer limits.':'Check for a buyer before lifting.'):
    'Send '+(op==='probe'?'a probe':v.lead.c.name)+' for a first reading. Yield unknown.';
  return {port,body:v.body,title:v.g.name,active:recent?.port===port&&s.day-recent.day<14,
    text:note+' '+(v[op]||('One day · '+fuel+' fuel including return'+(op==='probe'?' · 1 probe':'')+'.'))};
}
// Conservative departure margin. We do not count any work by the repair
// party while away, because they may finish the parts already aboard.
export function repairMargin(s,away){
  if(s.derelict?.status!=='adrift'||s.ship.location!==DERELICT_RULES.station||s.ship.travelPlan)return null;
  const {days}=recoveryForecast(s);
  return days===null?null:daysLeft(s)-days-away;
}
export function foundingPlan(s){
  if(s.derelict?.status!=='adrift'||s.ship.location!==DERELICT_RULES.station||s.ship.travelPlan||s.comeback.job||s.comeback.ashore)return null;
  const q=recoveryForecast(s);
  const disposals=Object.entries(DERELICT_SALVAGE).filter(([k])=>!sellBlocker(s,k))
    .map(([key,item])=>({key,...item,after:q.cash===null?null:q.cash+item.value}));
  const hand=s.company.availableCrew.map(person=>({person,quote:partyEstimate(s,person)}))
    .filter(row=>row.quote&&row.quote.wage<=s.company.cash)
    .sort((a,b)=>b.quote.cash-a.quote.cash||a.quote.days-b.quote.days)[0];
  const short=s.ship.activeContract?null:s.contractBoard.contracts.filter(j=>j.origin===s.ship.location&&j.expiryDay>=s.day)
    .map(j=>({j,cost:s.getContractQuote(j)})).filter(x=>!x.cost.blocker&&!x.cost.illegal&&x.cost.margin>0)
    .map(({j,cost})=>{
      const trip=s.roundTripCash(j,cost),away=cost.days+trip.back;
      return {j,trip,away,cost,spare:repairMargin(s,away)};
    }).sort((a,b)=>Number(b.trip.beforeSettlement>=0)-Number(a.trip.beforeSettlement>=0)||a.away-b.away||b.trip.expected-a.trip.expected)[0];
  return {q,disposals,hand,short,gap:Math.max(0,q.parts-s.company.cash)};
}
function bestSkill(c){
  return Object.keys(voices).sort((a,b)=>(c.attributes?.[b]??0)-(c.attributes?.[a]??0))[0];
}
// The governor and a delivered letter should tell the same story if read on
// the same day. Avoid sending the same shortage all over again every watch.
export function governorBrief(p){
  const {station:st,colony:c,cabinet:b}=p;
  const inbound=good=>Object.values(p.orders).reduce((sum,o)=>sum+(o.manifest?.[good]??0),inboundTender(p,good));
  const texts=[],flags=[];
  const add=(key,line)=>{flags.push(key);texts.push(line)};
  if(st.threat)add('raid-'+st.threat.due,st.threat.rival+' approaching. Defence needed by day '+st.threat.due+'.');
  if(p.arrears)add('arrears','Clear '+money(p.arrears)+' in overdue upkeep to restore service.');
  const missing=Object.entries(depotNeeds(p)).filter(([good,n])=>p.stores[good]<n).map(([good])=>good);
  if(missing.length)add('depot-'+missing.join('-'),'Next orbital shift needs '+missing.join(' and ')+'.');
  for(const i of incidentView(p)?.active??[])add(i.slot+'-'+i.due,i.label+' · due day '+i.due+'.');
  if(st.staff<36||st.morale<=30)add('staff',st.staff+' crew on station. '+(st.morale<=30?'Restore supplies and ease shifts before recruiting.':'Hire a station watch to restart production.'));
  const lead=b?.supplies.limit?reliefDays(p,shipRoute(p.port)):6;
  const urgent=supplyWatch(p,inbound,lead).find(row=>row.rank<=1&&row.units>0);
  if(urgent){
    const {good,stock,local,incoming,units}=urgent;
    add('supply-'+good,good+' · '+local+' on the ground, '+stock+' in orbit, '+incoming+' inbound. Seek another '+units+' for reserves.');
  }
  if((missing.length||urgent)&&!p.protectStores)texts.push('Protect reserves to allow relief lifts from the surface.');
  if(b?.supplies.limit&&b.supplies.status)texts.push('Freight desk · '+lead+' days of cover targeted. '+b.supplies.status+'.');
  if(c.shortages.length)add('ground-'+c.shortages.join('-'),'Surface shortage · '+c.shortages.join(', ')+'.');
  if(c.population<=1||c.approval<=30)flags.push('population');
  if(!p.online)flags.push('offline');
  return {alert:flags.length>0,code:flags.join('-').slice(0,120)||'clear',text:texts.join(' ').slice(0,750)};
}
export function talk(s,member,topic){
  const c=member.person,skill=bestSkill(c);
  const personal=c.isPartner||c.personnelId===s.legacy?.partner;
  const answer=(text,tab='crew',action='Open Crew')=>({text,tab,action});
  if(topic==='home'&&!member.staff)return {...answer(homeLetter(s,c),'crew','Family register'),family:true};
  if(topic==='recall'&&c.crewJobs?.length){
    const job=c.crewJobs[0],detail=job.moments?.at(-1)?.text;
    return answer(recallLastJob(c).slice(1,-1)+(detail?' My log reads “'+detail+'”.':'')+
      (job.responsibility==='captain'?' I had command that day.':job.responsibility==='lead'?' I was leading the operation.':''));
  }
  if(member.key.startsWith('site-')&&(member.staff||['watch','lead','work'].includes(topic))){
    const site=s.outposts.projects[s.ship.location],b=site.cabinet,c=site.colony;
    const dept=member.key.slice(5),office=b.budgets[dept];
    const brief=governorBrief(site);
    const review=c.reviews?.[0],residents=c.population+' resident'+(c.population===1?'':'s');
    const reply=text=>answer(text,'bridge','Review settlement');
    if(topic==='work'){
      const net=accountsView(site,s.day).net;
      return reply('The site is at '+signed(net)+' for the reporting period. '+money(Math.max(0,b.supplies.limit-b.supplies.committed))+' of our freight authority remains. '+(b.auto?'I have standing orders.':'We’re waiting on your orders.'));
    }
    if(topic==='lead'){
      const daily=Math.max(1,Math.ceil(c.population/9));
      const food=Math.floor(c.stock.food/daily),water=Math.floor(c.stock.water/daily);
      return reply((brief.text?brief.text+' ':'')+'We can feed '+residents+' for '+food+' days and supply water for '+water+' days from stores alone. '+(c.shortages.length?'Send '+c.shortages.join(' and ')+'.':site.online?'Watch the next resupply flight.':'Sort out the orbital depot first.'));
    }
    if(topic==='future')return reply(office?'My brief is '+office.focus+'. I have '+money(office.limit-office.used)+' left to spend.':'I want a full week without service interruptions. Our cash floor is '+money(b.floor)+'.');
    if(topic==='personal')return reply('I took this job on day '+b.staff[dept].since+'. '+(review?.left?'It was hard saying goodbye to the people who left last week.':'I’d like to see more families stay.'));
    return reply('We have '+residents+' at '+c.approval+'% approval. '+(review?weeklyReview(review):'The first resident review is on day '+(c.opened+7)+'.'));
  }
  if(topic==='future'){
    if(member.staff)return answer('My concern is the people below. Keep the station supplied before promising new arrivals a berth.','bridge','Review settlement');
    if(personal&&s.legacy?.due&&!s.legacy.decision)
      return answer('We agreed to talk about command by day '+s.legacy.due+'. Tell me where I fit before then.');
    if(!c.life)return answer('I want to find out where I fit on this crew. Let’s talk about my next assignment.');
    const goal=lifeView(s,c),tie=goal.ties.find(t=>t.together&&!t.close)??goal.ties.find(t=>t.close);
    const link=tie?tie.together?(tie.close?' I’d like to keep working with ':' I need a little distance from ')+tie.other.name+'.':' I miss working with '+tie.other.name+'.':'';
    return answer('My goal is “'+goal.title+'”. '+(goal.met?'This posting is working for me.':goal.action)+link);
  }
  if(topic==='personal'){
    if(member.staff)return answer('I can brief you on staffing and the next works budget. The department ledger is here.','bridge','Review settlement');
    return answer(personalLetter(s,c,duty(c)));
  }
  if(topic==='work'){
    if(s.ship.activeContract)return answer('We signed for '+s.ship.activeContract.type+' to '+localName(s.ship.activeContract.destination)+'. Let’s finish this leg before we take another.','contracts','Contract desk');
    if(s.ship.travelPlan||s.comeback.ashore||s.comeback.job)return answer('Let’s compare offers once we’re back at the port desk.','finances','Review cash');
    const jobs=s.contractBoard.contracts.filter(j=>j.origin===s.ship.location&&j.expiryDay>=s.day)
      .map(j=>({j,q:s.getContractQuote(j)})).filter(x=>!x.q.blocker&&!x.q.illegal);
    const score=({q})=>q.margin/Math.max(q.days,1)*(skill==='tactical'?1:q.chance/100);
    const top=jobs.sort((a,b)=>score(b)-score(a))[0];
    if(!top||top.q.margin<=0)return answer('I can’t find a ready public job with a positive margin. Try the specialist desks.','contracts','Compare work');
    const {j,q}=top;
    const trip=s.roundTripCash(j,q);
    const window=repairMargin(s,q.days+trip.back);
    const warning=window!==null&&window<=0?' This could cost us the Kittiwake.':'';
    return {...answer('I’d look at '+j.type+' to '+localName(j.destination)+'. '+q.chance+'% success, '+signed(q.margin)+' estimated outbound. '+money(trip.expected)+' cash after an empty return and seven days of bills. '+(trip.beforeSettlement<0?'We may run out of cash before payday.':trip.failed<0?'A failed job could leave us short.':'')+warning,'contracts','Review offer'),offer:j.id};
  }
  if(topic==='lead'){
    const v=fieldLead(s);
    if(v&&(v.active||skill==='navigation'||c.post==='navigator'))return {...answer(v.title+' · '+v.text,'bridge','Inspect body'),body:v.body};
    const contact=s.contractBoard.contracts.find(j=>j.companyId&&COMPANY_BY_ID[j.companyId]&&j.origin===s.ship.location&&j.expiryDay>=s.day);
    if(!s.ship.travelPlan&&contact)return {...answer(COMPANY_BY_ID[contact.companyId].name+' posted '+contact.type+' for '+localName(contact.destination)+'. Check the requirements before day '+contact.expiryDay+'.','contracts','See posting'),offer:contact.id};
    if(!s.hasGateLicence())return answer('A maintained gate licence costs '+money(GATE_RULES.licencePrice)+' and requires reputation '+GATE_RULES.licenceMinRep+'. Visit a gate office such as Kejik.','reach','Region intelligence');
    return answer('Check the system chart. Moons and belts have separate surveys. Keep enough fuel for the return.','bridge','System chart');
  }
  if(member.room==='tour'){
    const ship=s.getFleetShip(member.vessel).ship;
    return answer('Our '+duty(c)+' watch is aboard '+ship.name+'. We have '+Math.floor(ship.integrity)+'% hull and '+ship.fuel+' fuel. '+(ship.captain?'We report to '+ship.captain.name+'.':'We need a captain.'),'fleet','Inspect fleet');
  }
  if(member.room==='office'&&!member.key.startsWith('guest-')){
    const h=s.companyHq.active;
    return answer('Our next rent is '+money(h.weeklyRent)+' on day '+h.nextRent+'. '+(h.arrears?'We owe another '+money(h.arrears)+'.':'The lease is current.'),'headquarters','Review office');
  }
  if(!member.key.startsWith('guest-')&&member.room==='council'&&s.outposts.projects[s.ship.location]?.colony?.opened)return answer('We have '+s.outposts.projects[s.ship.location].colony.population+' residents. Check the next resident review before you open immigration.','bridge','Review settlement');
  if(member.key.startsWith('guest-')){
    const e=s.getFleetShip(member.key.slice(6)),v=operatingView(e.ship,s.day);
    const top=majorCost(e.ship,s.day);
    const books=v.days?' Our books show '+signed(v.net)+' over '+v.days+' recorded days.':' There are no operating entries yet.';
    return answer(e.ship.name+' has '+e.crew.length+(e.crew.length===1?' hand.':' hands.')+books+(top?' Our largest cost was '+top.label.toLowerCase()+' at '+money(top.value)+'.':''),'headquarters','Review orders');
  }
  if(s.derelict?.status==='adrift'){
    const v=recoveryForecast(s);
    return answer('We need '+money(v.parts)+' in parts. '+(v.missing?'We’re short '+v.missing+(v.missing===1?' hand. ':' hands. '):'We have a flight crew. ')+(v.days===null?'We need a repair watch.':v.days+' days of work at this rate. Save time for getting back.'),'derelict','Repair checklist');
  }
  const watch={engineering:'Hull at '+Math.round(s.ship.integrity)+'%. Check damage before shipping out.',
    navigation:'We have '+s.ship.fuel+' fuel. Plot the return leg as well as the outward one.',
    command:'The flagship and fleet cost '+money(s.dailyWages+s.fleetWages)+' a day in wages.',
    tactical:'Local security at '+localName(s.ship.location)+' is '+s.securityOf(s.ship.location)+'/100. Check our standing orders.'};
  return answer(voices[skill][(s.day+(c.personnelId??0))%2]+' '+watch[skill],skill==='navigation'?'bridge':skill==='engineering'?'ship':'headquarters',skill==='navigation'?'System chart':skill==='engineering'?'Ship systems':'Review HQ');
}

export function cabinAction(s,choice,key){
  const b=s.cabin;
  if(choice==='hail')return hail(s,...String(key).split('|'));
  if(choice==='read'){
    const letter=b.letters.find(m=>String(m.id)===String(key));
    if(!letter)return s.say('That dispatch has left the archive.',false);
    letter.read=true;
    return {ok:true,message:'Dispatch opened.'};
  }
  if(choice==='read-all'){
    for(const m of b.letters)m.read=true;
    return {ok:true,message:'Current mail marked read.'};
  }
  const member=companyRooms(s).roster.find(r=>r.key===key);
  if(!member||member.staff||!['listen','rush'].includes(choice))return s.say('Meet a crew member in person first.',false);
  const person=member.person,id=identifyCrew(s,person);
  if(!s.founder||person===s.founder||s.day===b.lastTalk||s.day-(b.visits[id]?.day??-14)<14)
    return s.say('Give this conversation some time. One private talk per day and fourteen days between talks with the same person.',false);
  const listen=choice==='listen';
  b.lastTalk=s.day;b.conversations++;b.visits[id]={day:s.day,answer:choice};
  const oldest=Object.keys(b.visits).sort((a,z)=>b.visits[a].day-b.visits[z].day);
  if(oldest.length>128)delete b.visits[oldest[0]];
  rememberConversation(s,person,listen);
  person.morale=Math.max(0,Math.min(100,person.morale+(listen?1:-1)));
  const line=listen?'Thanks for hearing me out.':'Understood. Back to work.';
  note(s,line,now(s),'In person',{kind:'Crew',sender:person.name,...signature(person)});
  b.letters[0].read=true; // You heard the reply in person.
  return {ok:true,message:person.name+' · '+line};
}

// Orders, radio, sealed mail and personal letters all share the same transport.
// Snapshot the sender and figures on issue, even if the ship changes hands later.
export function sendBriefings(s){
  if(!s.comms.enabled||s.isOver)return;
  const book=s.cabin.news;
  function due(key,interval){
    if(book[key]&&s.day-book[key]<interval)return false;
    if(!Object.hasOwn(book,key)&&Object.keys(book).length>=128)delete book[Object.keys(book).sort((a,b)=>book[a]-book[b])[0]];
    book[key]=s.day;return true;
  }
  for(const e of s.fleet){
    const ship=e.ship,c=ship.captain;
    if(!c||ship.travelPlan||ship.compartments.bridge<25||!due('ship-'+e.id,28))continue;
    const v=operatingView(ship,s.day),history=historyView(ship,s.day);
    report(s,ship.location,ship.name+' at '+localName(ship.location)+' · '+e.crew.length+(e.crew.length===1?' hand · ':' hands · ')+Math.round(ship.integrity)+'% hull. '+(v.days?signed(v.net)+' over '+v.days+(v.days===1?' day. ':' days. '):'New ledger. ')+(history?.days>28?'Longer view · '+signed(history.net)+' over '+history.days+' days. ':'')+(v.net<0?'I’d like a review of standby costs.':'Standing by for orders.'),null,false,{sender:c.name,kind:'Fleet',vessel:e.id,...signature(c)});
  }
  for(const p of Object.values(s.outposts.projects)){
    const c=p.colony;if(!c?.opened)continue;
    const brief=governorBrief(p),danger=brief.alert;
    const review=c.reviews?.[0],change=s.cabin.alerts[p.port]!==brief.code;
    if(!due('site-'+p.port,change||review?.day===s.day&&(review.left||review.joined)?1:danger?7:28))continue;
    s.cabin.alerts[p.port]=brief.code;
    const net=accountsView(p,s.day).net;
    report(s,p.port,localName(p.port)+' · '+c.population+(c.population===1?' resident · ':' residents · ')+c.approval+'% approval. '+(p.online?'Station online. ':'Orbital service lost. ')+(brief.text?brief.text+' ':'')+'Site operating result '+signed(net)+'. '+(review?weeklyReview(review):''),null,false,{kind:'Colony',source:p.port,urgent:Boolean(danger),alert:Boolean(danger||net<0),...signature(p.cabinet?.staff?.governor?.person??p.cabinet?.staff?.governor),sender:p.cabinet?.staff?.governor?.person?.name||p.cabinet?.staff?.governor?.name||'Settlement office'});
  }
  if(s.day%14===2&&s.reach.rival?.status==='active'&&due('rival-review',56)){
    const r=s.reach.rival;
    report(s,RIVAL.home,'Dispatch circular from '+localName(RIVAL.home)+' · '+r.ships+' hulls in service. '+(r.relation<0?'We intend to defend our regular lanes.':'Independent carriers may still bid on the public board.'),null,false,{kind:'Rival',sender:'Marrow Line'});
  }
  if(s.ship.travelPlan||s.comeback.job||s.ship.compartments.bridge<25)return;
  const j=s.contractBoard.contracts.find(j=>j.origin===s.ship.location&&j.expiryDay>s.day&&j.companyId&&COMPANY_BY_ID[j.companyId]);
  if(j&&due('deal-local',14))report(s,j.origin,j.type+' from '+localName(j.origin)+' to '+localName(j.destination)+' · '+money(s.getContractPayout(j))+' gross on success. Check availability at the public desk.',null,false,{kind:'Contract',sender:COMPANY_BY_ID[j.companyId].name,expires:j.expiryDay,offer:j.id,source:j.origin});
  const h=s.companyHq.active;
  if(h&&due('crew-office',28))report(s,h.port,localName(h.port)+' office · '+h.crew.length+' on staff. Rent '+money(h.weeklyRent)+' per week. '+money(h.arrears||0)+' outstanding.',null,false,{kind:'Company',sender:'Company secretary'});
}
