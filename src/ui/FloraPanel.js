import { flora,fieldCosts } from '../data/flora.js';
import { habitat,findings } from '../engine/Ecology.js';
import { formatTallies as gt } from '../currency.js';
import { COLONY_RULES } from '../data/frontierColony.js';

// Pixel clusters are drawn at the district tile's original 48 x 34 resolution.
const crowns={
  amber:'M-4 -11h3v-3h3v3h4v5h-3v3h-4v-3h-3z',
  lantern:'M-5 -10h2v-3h5v2h3v6h-2v2h-6v-2h-2z',
  deepvine:'M-6 -5v-6h4v-4h5v3h-4v5h-3v2h6v-4h4v4h-2v3h-8v-3z',
  snowcap:'M-7 -6v-3h2v-3h3v-2h5v2h3v3h2v3z',
  glassleaf:'M-7 -12h2v3h3v3h1v-9h3v8h2v-4h3v5h-3v3h-7v-2h-3z',
  ironroot:'M-7 -8h2v-3h3v-2h5v2h3v3h2v4h-5v2h-6v-2h-4z',
  copperlace:'M-7 -8v-5h2v4h3v-6h2v8h2v-4h2v-3h2v5h-2v4h-3v2h-4v-5z',
  saltgrass:'M-7 -9h2v4h2v-8h2v8h2v-10h2v10h2v-6h2v7h-3v2h-8v-2h-3z'
};
export function sprite(p){
  const [dark,mid,light]=flora[p.kind].colors;
  const tuft=(x,y,scale)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+
    '<path fill="#102435" d="M-9 0h18v2H-9zM-2 -8h5v9h-5z"/>'+
    '<path fill="#49734a" d="M-8 -4h4v2h8v-2h5v3H5v2H-5v-2h-3z"/>'+
    '<path fill="#b2d979" d="M0 -8h2v8H0zM-7 -4h3v1h-3z"/>'+
    '<path stroke="#0d2131" stroke-width="2" fill="'+dark+'" d="'+crowns[p.kind]+'"/>'+
    '<path fill="'+mid+'" d="'+crowns[p.kind]+'"/>'+
    '<path fill="'+dark+'" d="M1 -9h2v3H1zM-3 -6h6v2h-6z"/>'+
    '<path fill="'+light+'" d="M-2 -11h3v2h-3zM-4 -9h2v2h-2zM-1 -6h2v1h-2z"/></g>';
  return '<svg class="native-flora" aria-hidden="true" viewBox="0 0 48 34" shape-rendering="crispEdges">'+
    '<path fill="#102135" opacity=".6" d="M6 20h35v6H6z"/>'+
    (p.stage===2?tuft(32,19,1)+tuft(11,23,.82):'')+
    (p.stage===1?tuft(32,19,.64):'')+tuft(22,25,[.55,.95,1.34][p.stage])+
    (p.fenced?'<path fill="none" stroke="#70f5de" d="M4 13v13h39V12M6 22h36"/>':'')+'</svg>';
}
const riskText={water:'drains 1 water',parts:'costs 1 part',medicine:'uses 1 medicine',food:'spoils 1 food',habitat:'damages habitat by 2 unless a staffed workshop can spare 1 metal above reserve'};
const benefit=(k,team=[])=>(flora[k].units+(team.includes(k)?1:0))+' '+flora[k].good;
const effect=k=>riskText[flora[k].hazard]??'no hazard';
const description=(k,team)=>'<b>'+flora[k].name+'</b> · '+benefit(k,team)+' · '+effect(k);
export function catalogue(list,team=list){
  return '<div class="botany-list">'+list.map(k=>'<div>'+sprite({kind:k,stage:2})+
    '<div>'+description(k,team)+'<small>'+flora[k].habit+'</small></div></div>').join('')+'</div>';
}
export function siteReport(s,port,r,esc){
  const w=habitat(s,port);
  return '<section class="deep-orders flora-site"><strong>'+w.name+' · botanical survey</strong>'+
    '<p>'+esc(r.lead)+' · '+esc(r.ship)+' · day '+r.day+' · '+gt(r.fees+r.wages+r.fuel+r.other+r.adjustment)+' spent</p>'+
    catalogue(findings(s,port,r.skill))+'<small>Surveyed plants yield 1 extra unit per harvest, included above. Growth cycle · '+w.days+' days. Uncontained mature plants threaten adjacent buildings. Survey data stays with the site.</small></section>';
}
export function floraPanel(c,plot,layer,control){
  const eco=c.ecology;
  if(!eco)return '';
  const p=eco.plants[plot.id],cells=Object.values(eco.plants);
  const threats=Object.keys(eco.plants).filter(k=>eco.plants[k].risk);
  const top='<div class="flora-summary"><b>'+eco.name+'</b> · '+cells.length+' of '+eco.limit+' stands · next growth day '+eco.next+
    (threats.length?'<p class="warning">At risk · '+threats.join(', ')+' · use Flora to respond</p>':'')+'</div>';
  if(layer!=='flora')return top;
  const button=(op,k,title,why)=>control('colony-flora|'+plot.id+':'+op+':'+k,title,why);
  const missing=!c.stock.parts?'Bring a part for fencing.':null;
  let html='<strong>Plot '+plot.id+' · '+(p?(p.identified?flora[p.kind].name:'Unidentified plant'):'No native stand')+'</strong>';
  if(p){
    const m=flora[p.kind];
    const amount=Math.min(m.units+(eco.team.includes(p.kind)?1:0),COLONY_RULES.surface[m.good]-c.stock[m.good]);
    html+='<div class="plant-profile">'+sprite(p)+'<div>'+['Shoot','Growing','Mature'][p.stage]+
      (p.fenced?' · contained':p.risk?' · exposed building':' · wild')+
      (p.identified?'<p>'+m.habit+' Harvest up to '+benefit(p.kind,eco.team)+'.</p>':'<p>Identify locally or send a survey ship to this site.</p>')+'</div></div>';
    if(p.risk)html+='<p class="warning">Next growth · '+effect(p.kind)+'. Harvest, contain or clear before day '+eco.next+'.</p>';
    html+='<div class="controls">'+(!p.identified?button('identify',p.kind,'Identify · '+gt(fieldCosts.identify)):
      p.stage===2?button('harvest',p.kind,amount?'Harvest '+amount+' '+m.good:'Storage full',!amount):'')+
      (p.fenced?'':button('contain',p.kind,'Contain · '+gt(fieldCosts.contain)+' + 1 part',missing))+
      button('clear',p.kind,'Clear plants · '+gt(fieldCosts.clear))+'</div>'+
      '<small>Harvest resets growth. A fence stops spread and damage. Roads and buildings remove plants.</small>';
  }else if(plot.label||plot.link.installed.includes('road')||plot.air>=60||cells.length>=eco.limit){
    html+='<p>Plant on a vacant plot without roads, below 60 pollution and under the stand limit.</p>';
  }else if(eco.known.length){
    html+='<p>Plant a contained crop · '+gt(fieldCosts.plant)+' and 1 part</p><div class="controls">'+
      eco.known.map(k=>button('plant',k,flora[k].name+' · '+benefit(k,eco.team),missing)).join('')+'</div>';
  }
  return top+'<section class="flora-actions">'+html+(missing?'<p>'+missing+'</p>':'')+
    '<details><summary>Field guide · '+eco.known.length+'/4 identified · '+eco.picked+' units harvested</summary>'+
    catalogue(eco.known,eco.team)+'<p>Survey teams add 1 unit per harvest for the plants they identify. Wild plants spread into neighbouring open plots every '+eco.days+' days. Roads block them. Toxic air kills growth. Each hazard strikes once per cycle. Missing supplies cost 2 health instead.</p></details>'+
    '<button data-action="open-body" data-arg="'+eco.port+'|planet">View botanical survey orders</button></section>';
}
