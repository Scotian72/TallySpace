// Side views show the ship under fire and the hostile contact's lead hull.
// The tactical plot remains the source of truth for positions, arcs and courses.
import { badge as shipBadge } from './ShipColours.js';
import { shipLook, shipProfile, hashString } from './art.js';
import { COMBAT_RULES } from '../data/combat.js';
import { lastExchange } from '../engine/Combat.js';

const contacts = {
  raiders: ['light','light','sprint'], 'crew-captors':['picket','light','standard'],
  'convoy-hauler':['heavy','light','standard'], convoy:['leeguard','heavy','standard'], bounty:['medium','heavy','sprint'],
  'orthean-picket':['picket','pulse','sprint'], 'trade-patrol':['cruiser','heavy','standard'],
  'trade-frigate':['line','heavy','standard']
};

// Stepped limb, patches of city light and a stable star field for each port.
export function skyStrip(location) {
  let n=hashString(String(location));
  const rand=limit=>{ n=(Math.imul(n,1664525)+1013904223)>>>0; return (n>>>8)%limit; };
  const [rim,air,land]=[
    ['#96eced','#387ba2','#213956'],['#ffd493','#b46952','#4a3043'],
    ['#c4bdff','#7263a4','#363461'],['#adf8d1','#388b82','#173c51']
  ][rand(4)];
  const paths=new Map();
  function dot(c,x,y,w=1,h=1){
    paths.set(c,(paths.get(c)||'')+'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z');
  }
  for(let i=0;i<110;i++)dot(i%9?'#54627e':'#e8ddda',rand(240),rand(88));
  const center=rand(210);
  for(let x=0;x<240;x+=4){
    const y=67+Math.floor((x-center)**2/900);
    if(y>89) continue;
    dot(air,x,y-2,4,3);dot(rim,x,y,4,1);dot(land,x,y+1,4,22);
    dot(air,x,y+1,4,rand(3)+1);
    dot('#101933',x,y+4+rand(6),4+rand(6),1+rand(4));
    if(!rand(4))dot('#ffcb76',x,y+6+rand(8),2);
  }
  return '<svg class="sky-strip" aria-hidden="true" viewBox="0 0 240 90" preserveAspectRatio="none" shape-rendering="crispEdges">'+
    [...paths].map(([fill,d])=>'<path fill="'+fill+'" d="'+d+'"/>').join('')+'</svg>';
}

export function bridgeShip(ship,port) {
  return `<div class="hull-window">${skyStrip(port)}${shipBadge(ship)}${shipProfile(shipLook(ship),{
    label:ship.name,seed:ship.registry??ship.name,condition:ship.integrity
  })}<span class="hull-readout ${ship.integrity<=40?'danger':''}">HULL ${Math.round(ship.integrity)}%</span></div>`;
}

function panel(name, drawing, hull, damage, hostile, esc) {
  const hit=damage>0, lost=hull<=0 && !hostile;
  const note=lost?'Hull lost':hull<=(hostile?COMBAT_RULES.disabledAt:COMBAT_RULES.beatenAt)?'Disabled':hull<=40?'Critical':'Hull';
  const state=lost?'lost':hull<=40?'critical':hull<70?'damaged':'sound';
  const burst=hit ? `<svg aria-hidden="true" class="salvo-burst" viewBox="0 0 64 64" shape-rendering="crispEdges">
    <path fill="#df4425" d="M10 16h9v6h9V5h6v12h5v7h14v7h-5v10h-9v12h-7v-6H17v-7H8V28h8v-6h-6Z"/>
    <path fill="#ffb235" d="M19 24h8v-5h7v7h8v7h-3v8h-8v-4H20v-4h-5v-5h4Z"/>
    <path fill="#fff9c3" d="M28 23h5v6h6v4h-6v6h-5v-6h-7v-4h7Z"/>
    <path fill="#fed172" d="M3 9h3v4H3ZM50 10h5v3h-5ZM55 49h3v4h-3ZM14 53h4v3h-4Z"/></svg>`:'';
  return `<div class="salvo-side ${hostile?'hostile':'allied'} ${state}" data-hull="${hull}" data-loss="${damage}">
    <b>${esc(name)}</b>
    <div class="salvo-ship">${drawing}${burst}</div>
    <div class="salvo-hp"><span>${note} ${Math.round(hull)}%</span>${hit?'<strong>−'+damage+'</strong>':''}</div>
    <div class="salvo-gauge"><i style="width:${Math.max(0,Math.min(hull,100))}%"></i></div>
  </div>`;
}

export function battleScene(s,esc,result=null) {
  const exchange=lastExchange(result??s.pendingCombat);
  const c=exchange?.contact??s.pendingCombat;
  if(!c || (result && !exchange)) return '';
  const ship=exchange?.ship??s.ship;
  const [frame,hardpoints,drive]=contacts[c.enemy]??contacts.raiders;
  const enemyDamage=exchange?Math.max(0,Math.round((exchange.enemyBefore-c.enemyHull)*10)/10):0;
  const friendlyDamage=exchange?.received??0;
  const friendly=shipProfile(shipLook(ship),{condition:ship.integrity,label:ship.name,seed:ship.registry??ship.name});
  const hostile=shipProfile({frame:c.ringFrame??frame,hardpoints,drive,armor:'light',sensors:'nav'},
    {condition:c.enemyHull,label:c.name,seed:c.enemy});
  const notes=[];
  if(exchange){
    if(ship!==s.ship && !result)notes.push(esc(ship.name)+' under fire');
    if(exchange.system)notes.push(esc(exchange.system.name)+' −'+exchange.system.loss);
    if(!friendlyDamage && exchange.incoming)notes.push('Incoming fire missed');
    const escortLoss=(exchange.escortBefore??0)-(c.escort?.enemyHull??0);
    if(escortLoss>0)notes.push('Escort hull −'+escortLoss);
    if(!enemyDamage && !escortLoss && exchange.fired)notes.push('No enemy hull loss');
    if(!notes.length)notes.push(friendlyDamage||enemyDamage?'Hull damage confirmed':'No hull damage');
  }
  return `<section class="salvo" aria-label="Hull damage">
    <div class="salvo-stage">${skyStrip(c.enemy)}
      ${panel(ship.name,friendly,ship.integrity,friendlyDamage,false,esc)}
      ${panel(c.name,hostile,c.enemyHull,enemyDamage,true,esc)}
      ${enemyDamage?'<i aria-hidden="true" class="salvo-shot outbound"></i>':''}
      ${friendlyDamage?'<i aria-hidden="true" class="salvo-shot inbound"></i>':''}
    </div>
    ${exchange?`<div class="salvo-report" role="status">Round ${exchange.round} · ${notes.join(' · ')}</div>`:''}
  </section>`;
}
