import {teamOrders,plantOrders} from './DeepSurveyPanel.js';
import {bodies,inspect,journal,groundAt} from '../engine/BodySurveys.js';
import {OUTPOST_RULES} from '../data/frontierOutpost.js';
import {GOODS} from '../data/trade.js';
import {systemById} from '../data/systems.js';
import {formatTallies} from '../currency.js';
import {fieldScene} from './WorldArt.js';

const names={planet:'Planet',moon:'Moon',belt:'Asteroid belt'};
function order(action,arg,label,why){
  return '<button data-action="'+action+'" data-arg="'+arg+'" '+(why?'disabled':'')+'>'+label+'</button>';
}
function candidate(s,v,esc,flight){
  const {site,p,race,certified,owned,g}=v;
  if(!site)return '<p class="subtext">'+(groundAt(p.id)?'Survey the '+names[groundAt(p.id)].toLowerCase()+' here for a potential outpost.':'No building rights here. Follow Survey leads on the Bridge for frontier sites.')+'</p>';
  const project=s.outposts.projects[p.id];
  const status=owned?'Your '+(project.colony?.opened?'colony':project.station?.opened?'station':'outpost project'):
    race?.claimed?'Held by '+esc(race.rival):race?esc(race.rival)+' can claim on day '+race.due:'Frontier candidate';
  let html='<section class="landfall"><strong>'+esc(site.name)+' · '+status+'</strong>';
  if(!v.report&&!certified)return html+'<p>Survey to assess water, construction and approach hazards.</p></section>';
  const {water,drinking=1,metals}=g.ground;
  html+='<p><b>Water</b> '+esc(site.water)+' · <b>Materials</b> '+esc(site.material)+'</p><p>'+esc(site.approach)+'</p>'+
    '<p>Staffed outpost · produces '+water+' water/day · uses '+drinking+'/day · needs '+(OUTPOST_RULES.build.metals+metals)+' metals to build</p>';
  if(!owned&&!race?.claimed){
    const quote=certified?s.getOutpostView().sites.find(x=>x.port===p.id):null;
    const reason=certified?quote?.blocker||s.guard():v.certify;
    html+='<p>Outpost → orbital station → colony</p><div class="orbit-links">'+
      (certified?order('frontier-outpost','file|'+p.id,'File claim · '+formatTallies(OUTPOST_RULES.filing),reason):
      flight('certify','Place instruments · 2 fuel + 1 part'))+'</div>'+
      (reason?'<p class="subtext">'+esc(typeof reason==='string'?reason:'Clear the pending decision first.')+'</p>':'');
  }else if(owned)html+='<button data-action="yard-frontier">Manage frontier outposts</button>';
  return html+'</section>';
}
export function fieldPanel(s,p,body,esc){
  const v=inspect(s,p.id,body);
  if(!v)return '';
  const {g,report,lead,remaining,amount,expedition}=v;
  const flight=(op,text)=>order('body-flight',[op,p.id,body].join('|'),text,v[op]);
  const remote=p.id!==s.ship.location||s.ship.travelPlan;
  const why=remote?v.crew:report?v.collect:[...new Set([v.crew,v.probe].filter(Boolean))].join(' ');
  const goods=GOODS[g.good].short.toLowerCase();
  const data=report?'<strong>'+remaining+' '+goods+' left</strong> · '+report.taken+' collected'+
    '<p>Day '+report.day+' · '+esc(report.lead)+' · '+(report.method==='probe'?'Probe':'Crew')+' survey</p>':
    '<strong>Unsurveyed</strong>'+(lead?' · '+esc(lead.c.name)+' · survey skill '+lead.skill:'')+
    '<p>Research and navigation improve yield. A probe uncovers 3 extra units.</p>';
  const market=report&&!remote&&!p.wild?s.getMarketView().goods.find(x=>x.id===g.good):null;
  const price=market?.sell?'<small>Local bid · '+formatTallies(market.sell)+' per unit today</small>':'';
  const actions=report?(remaining?flight('collect','Collect '+(amount||'')+' '+goods+' · 1 fuel'):''):
    flight('crew','Crew survey · '+g.fuel+' fuel')+flight('probe','Launch probe · 1 fuel');
  return '<div class="field-panel"><div class="field-photo">'+fieldScene(g)+
    '<b>'+names[body]+' · '+g.terrain+'</b></div><div class="field-data">'+data+price+(report?'<button data-action="atlas" data-arg="research|">Survey exchange</button>':'')+
    (!remote&&actions?'<small>1 day round trip · '+s.ship.fuel+' fuel · '+v.probes+' probes aboard'+
      (expedition?.home?' · '+expedition.home.fuel+' fuel home':'')+'</small><div class="orbit-links">'+actions+'</div>':'')+
    (why?'<p class="subtext">'+esc(why)+'</p>':'')+'</div></div>'+candidate(s,v,esc,flight)+plantOrders(s,p,body,esc)+teamOrders(s,p,body,esc);
}
export function logPanel(s,p,esc){
  const local=bodies.filter(key=>s.bodySurveys[p.id+'|'+key]).length;
  const entries=journal(s);
  return '<div class="field-log"><span>'+local+'/3 surveyed here</span>'+
    (entries.length?'<details><summary>Survey log · '+entries.length+'</summary><div>'+
      entries.map(r=>order('open-body',r.port+'|'+r.body,esc(systemById[r.port].name)+' · '+names[r.body]+
        '<small>'+r.left+' '+GOODS[r.good].short+(r.site?(r.held?' · Your claim':r.claimed?' · Rival claim':' · Outpost site'):'')+'</small>')).join('')+
      '</div></details>':'<span>Choose a planet, moon or belt</span>')+'</div>';
}
