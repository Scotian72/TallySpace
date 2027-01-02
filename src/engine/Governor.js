import { COLONY_DISTRICTS as models } from '../data/frontierColony.js';
import { payroll } from './CivicLife.js';
import { stationAction } from './FrontierStation.js';
import { incidentAction } from './FrontierIncidents.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { systemById } from '../data/systems.js';
import { reserveBalance } from './CashPlan.js';
import { departureReason } from './CrewDepartures.js';
import { departments, offices, interval, saving, period, term, slate, salaries, entry, restore } from './PlanetaryOffice.js';
import { districtView, districtOrder, capacity } from './ColonyDistricts.js';
import * as Planet from './PlanetWorks.js';
import * as Grid from './ColonyGrid.js';
import { formatTallies as money } from '../currency.js';

const dirty=['mine','foundry','smelter','workshop','toolshop'];

// Needs-based orders never include land purchases or corridors.
function needs(s,c,key,z,melt){
  const has=type=>z.plots.some(x=>x.type===type);
  if(key==='works'){
    if(z.power.available-z.power.demand<3)return 'solar';
    if(capacity(c,s.day)-c.population-(c.landing?.people??0)<6)return 'housing';
  }
  if(key==='services'){
    if(Object.values(c.land.air).some(n=>n>=30))return 'scrubber';
    const daily=Math.ceil(c.population/9);
    if(melt && c.stock.water<5*daily)return 'water';
    if(c.stock.food<5*daily)return 'farm';
    if(c.stock.medicine<2*Math.ceil(c.population/18))return 'clinic';
  }
  if(key==='industry' && Math.max(...Object.values(c.land.air))<60){
    if(c.stock.parts<=12 && c.stock.metals>=14 && !has('toolshop'))return 'toolshop';
    if(c.surfaceOre>=6 && !has('smelter'))return 'smelter';
    if(c.quarry && c.surfaceOre<6 && !z.plots.some(x=>x.type==='mine'&&x.link.remaining))return 'mine';
  }
  return null;
}

// Only use serviced, vacant plots. A corridor is a separate, explicit mandate.
// Stable ordering makes the preview repeatable without advancing the game RNG.
function propose(s,p,key,z,melt) {
  const c=p.colony, b=p.cabinet;
  const plots=z.plots;
  const focus=b.budgets[key].focus;
  const type=focus==='needs'?needs(s,c,key,z,melt):focus;
  if(!type)return {reason:'No current local need'};
  if(focus==='needs' && plots.some(x=>x.type===type&&!x.active))return {reason:'Already building '+models[type].label};
  if(type==='off')return {reason:'No mandate'};
  if(type==='land'){
    const {next,blocker}=Planet.view(s,p);
    if(!next)return {reason:'All tracts open'};
    return {cost:next.cost,label:next.name,reason:blocker,value:String(c.land.open),type};
  }
  const model=models[type];
  const sites=[];
  const byId=Object.fromEntries(plots.map(x=>[x.id,x]));
  for(const plot of plots){
    if(plot.type!=='empty' || plot.link.pending.length)continue;
    const {id,link,terrain}=plot;
    const near=link.peers.map(k=>byId[k]);
    if(type==='lines'){
      const all=plot.lines.find(q=>q.kind==='all');
      if(all.keys.length && !all.blocker)sites.push({...all,score:near.filter(x=>x.link.live.length===3).length,
        type,value:id+':all',label:'Utilities at '+id});
      continue;
    }
    if(link.missing.some(k=>k!=='water'||type!=='solar'))continue;
    if(type==='mine' && !link.remaining)continue;
    if(dirty.includes(type) && (id==='A1'||near.some(x=>x.home||x.id==='A1')))continue;
    if(type==='housing' && (plot.air>=30||near.some(x=>dirty.includes(x.type))))continue;
    const score=type==='mine'?link.remaining:
      type==='scrubber'?plot.air+near.reduce((n,x)=>n+x.air,0):
      type==='housing'?near.filter(x=>['clinic','farm','growbeds'].includes(x.type)).length:
      type==='solar'||type==='farm'?Number(terrain==='sun'):
      type==='water'?Number(terrain==='ice'):Number(terrain==='rock');
    const option=plot.options.find(x=>x.type===type);
    sites.push({score,type,label:model.label+' at '+id,value:id+':'+type,reason:option.blocker,
      cost:model.cost,metals:model.metals,parts:model.parts});
  }
  return sites.sort((a,b)=>b.score-a.score)[0]??{reason:type==='lines'?'No affordable adjacent extension':'Needs a safe, serviced plot'};
}

function plans(s,p,zoning,melt) {
  const c=p.colony,b=p.cabinet;
  if(!departments.some(k=>b.budgets[k].focus!=='off'))return {};
  const z=zoning??districtView(s,c,melt, p.incidents?.local?.kind==='pump');
  const floor=Math.max(b.floor,reserveBalance(s));
  const pending=z.plots.filter(x=>x.eta && !x.active);
  const labor=pending.reduce((n,x)=>n+(x.model.workers||0),0);
  const draw=pending.reduce((n,x)=>n+x.link.draw,0);
  const plans={};
  for(const key of departments){
    const budget=b.budgets[key];
    const q=plans[key]=propose(s,p,key,z,melt);
    if(!q.cost)continue;
    const discount=b.staff[key]?saving(b.staff[key].rating):0;
    q.price=Math.ceil(q.cost*(100-discount)/100);
    const m=models[q.type];
    if(q.price+budget.used>budget.limit)q.reason='Department limit';
    else if(s.company.cash-q.price<floor)q.reason='Protect cash floor';
    else if(q.metals>c.stock.metals-2 || q.parts>c.stock.parts-2)q.reason='Keep two metals and two parts';
    else if(m && z.used+labor+(m.workers||0)>z.available)q.reason='Needs spare workers';
    else if(m && q.type!=='solar' && z.power.demand+draw+Grid.loadFor(q.type)>z.power.available)q.reason='Add generation first';
  }
  return plans;
}

function hold(p){
  const c=p.colony,b=p.cabinet;
  if(!b.staff.governor)return 'Appoint a governor';
  if(!b.auto)return 'Manual control';
  if(!p.online || p.arrears || p.station.integrity<STATION_RULES.minimumIntegrity)return 'Restore station operations and clear arrears';
  if(!c.population || c.habitat<65 || c.shortages.length)return 'Stabilize the colony first';
  if(c.land.active)return 'Finish current groundworks';
  return '';
}

function next(b,choices) {
  for(let i=0;i<departments.length;i++){
    const key=departments[(b.cursor+i)%departments.length];
    if(choices[key]?.price && !choices[key].reason)return key;
  }
}

export function desk(s,p,zoning,melt){
  const b=p.cabinet;
  const choices=plans(s,p,zoning,melt);
  return {...b,choices,hold:hold(p),next:next(b,choices),slate:slate(s,p),reset:b.start+term,daily:salaries(p)};
}

// Emergency orders are independent of new construction, and may run during
// an outage. Never commit relief to a third party on a governor's authority.
function maintenance(s,p,note,pay) {
  const {repairs,staff,floor}=p.cabinet;
  if (!staff.governor || !repairs.limit) return;
  const actor=Object.create(s);
  actor.say=(message,ok=true)=>({message,ok});
  const report=line=>entry(p,s.day,staff.governor.name+' · '+line,note);
  const results=[];
  if (p.incidents?.local) {
    const local=incidentAction(actor,p,'local',report);
    results.push(local.ok?'Surface breakdown resolved':local.message);
  }
  const cost=STATION_RULES.repair.cash;
  if (p.station.integrity<=100-STATION_RULES.repair.points) {
    if (repairs.spent+cost>repairs.limit) results.push('Repair limit reached');
    else if (s.company.cash-cost<Math.max(floor,reserveBalance(s)) || p.arrears) results.push('Holding cash for operations');
    else {
      const answer=stationAction(actor,p,'station-repair',report,(price,field)=>{
        if(price!==cost)throw Error('Station repair quote changed');
        pay(price,field);
        repairs.spent+=price;
      });
      results.push(answer.message);
    }
  }
  repairs.status=results.join(' · ') || 'Watching for damage';
}

// A paid orbital shift can reclaim grey water and tend emergency grow trays.
// Use free bin space after inbound reservations. No shuttle or blockade bypass.
function continuity(s,p,room,note,pay){
  const {continuity:b,staff,floor}=p.cabinet;
  if(!staff.governor || !b.limit)return;
  const st=p.station, stock=p.stores;
  if(p.arrears || st.integrity<STATION_RULES.minimumIntegrity){
    b.status='Restore station upkeep and docking first';return;
  }
  const results=[];
  function fund(price,field){
    if(b.spent+price>b.limit){results.push('Shift limit reached');return false;}
    if(s.company.cash-price<Math.max(floor,reserveBalance(s))){
      results.push('Cash floor protected');return false;
    }
    pay(price,field);
    b.spent+=price;
    return true;
  }
  const {vacancies,signing}=payroll(p);
  if(vacancies && p.online && st.morale>30 && fund(signing,'station')){
    st.staff+=vacancies;
    entry(p,s.day,staff.governor.name+' filled '+vacancies+' vacancies for '+money(signing),note);
  }
  if(st.staff>=12){
    const water=Math.min(2,room('water'),12-stock.water);
    if(water>0 && fund(24*water,'supplies')){
      stock.water+=water;
      results.push('Reclaimed '+water+' water');
    }
    if(stock.food<=10 && stock.water>4 && room('food')>=2 && fund(84,'supplies')){
      stock.water--;
      stock.food+=2;
      results.push('Grew 2 food for 1 water');
    }
  }else results.push('Need 12 orbital staff');
  b.status=[...new Set(results)].join(' · ')||'Watch ready';
}

export function advance(s,p,melt,note,pay,room){
  if(!p.colony?.opened)return;
  const b=p.cabinet??=restore(p,s.day);
  if(s.day>=b.start+term){
    b.start=period(p.colony,s.day);
    b.continuity.spent=0;
    b.supplies.committed=0;
    b.repairs.spent=0;
    for(const key of departments)b.budgets[key].used=0;
  }
  for(const [key,a] of Object.entries(b.staff)){
    if(!a.person)continue;
    const reason=departureReason(a.person,s.day);
    if(reason){
      delete b.staff[key];
      if(key==='governor'){b.auto=false;b.continuity.limit=0;b.supplies.limit=0;b.repairs.limit=0;}
      s.recordCrewDeparture(a.person,{name:systemById[p.port].short,location:p.port},reason);
      entry(p,s.day,a.name+' left '+offices[key].title+' · '+reason,note);
    }
  }
  maintenance(s,p,note,pay);
  if(room)continuity(s,p,room,note,pay);
  if(hold(p)||b.review>s.day)return;
  const choices=plans(s,p,null,melt);
  const key=next(b,choices);
  if(!key)return;
  const q=choices[key], c=p.colony;
  // Go through the same construction orders as a player. Do not change the
  // selected world or replace the player's current action message.
  const actor=Object.create(s);
  actor.say=(message,ok=true)=>({message,ok});
  const charge=cost=>{
    if(cost!==q.cost)throw Error('Construction quote changed during authorization');
    pay(q.price);
    b.budgets[key].used+=q.price;
  };
  const silent=()=>{};
  const result=q.type==='land'?Planet.order(actor,p,q.value,silent,charge):
    q.type==='lines'?Grid.order(actor,c,q.value,silent,charge):
    districtOrder(actor,c,'colony-district',q.value,melt,silent,charge);
  if(!result.ok)return;
  if(b.budgets[key].once)b.budgets[key].focus='off';
  b.cursor=(departments.indexOf(key)+1)%departments.length;
  b.review=s.day+interval(b.staff.governor.rating);
  entry(p,s.day,b.staff.governor.name+' approved '+q.label+' · '+money(q.price)+' · '+offices[key].title,note);
  for(const role of ['governor',key]){
    const a=b.staff[role];
    if(!a?.person)continue;
    const skill=offices[role].skill;
    s.grantXp(a.person,12,skill,'Planetary construction',{shore:true});
    a.rating=a.person.attributes[skill];
  }
}
