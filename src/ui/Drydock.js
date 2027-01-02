import { PLATES as yard } from './keels-yard.js';
import { PLATES as alarm } from './keels-alarm.js';
import { PLATES as flight } from './keels-flight.js';
import { PLATES as sunset } from './keels-sunset.js';
import { KEELS,BAYS,mountPoints } from '../data/drydock.js';
import { FRAMES,COMPONENTS,SHIPYARD_RULES } from '../data/shipyard.js';
import { DERELICT_SYSTEMS, SYSTEM_ORDER } from '../data/derelict.js';
import { systemDone,currentJob,partsPrice } from '../engine/Derelict.js';
import { COMPLEMENTS,MESS,WATCHES } from '../data/shipCompanies.js';
import { MODULES } from '../data/rules.js';
import { componentFit,HULL_LAYOUTS } from '../data/hullTiers.js';
import { designStats,normalizeDesign } from '../engine/ShipBuilder.js';
import { designFitBlocker,designYardBlocker } from '../engine/Shipyard.js';
import { formatTallies as money } from '../currency.js';
import { partIcon,specialistIcon } from './PartArt.js';

const maps={yard,alarm,flight,sunset};
const rooms={drive:'engines',reactor:'reactor',bridge:'bridge',mission:'engineeringBay',quarters:'crewQuarters',hold:'cargoBay',hardpoints:'weaponsBay',sensors:'sensors',armor:'hull'};
const action=(key,arg,text,options='')=>`<button type="button" data-action="${key}" data-arg="${arg}" ${options}>${text}</button>`;
const escape=text=>String(text).replace(/[&<>"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const bayName=(d,k)=>d.pattern?.[k]?.name??COMPONENTS[k].options[d[k]].name;
const num=x=>(x>0?'+':'')+x;
const artist=(frame,light)=>maps[light]?.[frame]??yard[frame];
const modes={yard:'Dry dock',flight:'Deep space',sunset:'Low sun',alarm:'Red alert'};
export function topView(design,{ship,active,job,light='yard',name}={}) {
  const d=normalizeDesign(design),frame=d.frame;
  const spots=mountPoints(frame);
  const lighting=ship && ship.integrity<=40?'alarm':ship?.travelPlan?'flight':light;
  const overlay=BAYS.map(k=>{
    const [x,y]=spots[k];
    const room=rooms[k];
    const condition=ship ? Math.round(room==='hull'?ship.integrity:ship.compartments?.[room]??100) : null;
    const heat=condition===null?'':condition<35?'bay-burn':condition<70?'bay-worn':'';
    const title=COMPONENTS[k].label+' · '+bayName(d,k)+(condition===null?'':' · '+condition+'%');
    const attrs=`class="deck-bay ${heat}" style="left:${100*x/256}%;top:${100*y/132}%" title="${escape(title)}"`;
    const content=partIcon(k,d[k]);
    return job?action(job,k,content,attrs+' aria-label="'+escape(title)+'" aria-pressed="'+(active===k)+'"'):`<span ${attrs}>${content}</span>`;
  }).join('');
  return `<div class="keel-view keel-${lighting}" data-frame="${frame}" style="--paint:#${KEELS[frame][8]}">
    <img width="256" height="132" alt="${escape(name??FRAMES[frame].name)} overhead" src="${artist(frame,lighting)}">
    ${overlay}
  </div>`;
}

// The Petrel's cold compartments use the same sockets the player will later
// use at the yard. Only the five recoverable systems are actionable here.
export function rescueBoard(s){
  const d=s.derelict;
  const job=currentJob(s);
  const mounts=mountPoints('petrel');
  const slots={drive:'drive',reactor:'reactor',lifeSupport:'quarters',hullSeals:'armor',computer:'bridge'};
  const plan=normalizeDesign({frame:'petrel',bridge:'standard',reactor:'standard',drive:'standard',hold:'standard',armor:'standard',
    sensors:d.salvage.surveySuite==='sold'?'basic':'nav',hardpoints:'light',mission:'empty',quarters:'standard'});
  const left=SYSTEM_ORDER.filter(k=>DERELICT_SYSTEMS[k].required&&!systemDone(s,k));
  const mode=left.length>2?'alarm':left.length?'sunset':'yard';
  const rows=SYSTEM_ORDER.map((key,i)=>{
    const part=DERELICT_SYSTEMS[key], st=d.systems[key], slot=slots[key];
    const [x,y]=mounts[slot];
    const done=systemDone(s,key);
    const status=done?'Working':job===key?'In repair':st.parts?'Parts ready':part.required?'Required':'Optional';
    const tone=done?'ok':job===key?'live':st.parts?'ready':part.required?'cold':'extra';
    const text=part.name+' · '+status;
    const arg='repair-'+key;
    const pct=Math.min(100,Math.floor(100*st.work/part.work));
    const quote=st.parts?pct+'%':money(partsPrice(s,key));
    const marker=action('hq-jump',arg,partIcon(slot,plan[slot])+'<b>'+(i+1)+'</b>',
      'class="deck-bay salvage-pin '+tone+'" style="left:'+x*100/256+'%;top:'+y*100/132+'%" aria-label="'+escape(text)+'"');
    const summary=action('hq-jump',arg,`<b>${i+1}</b><span>${part.name}<small>${status}</small></span><strong>${quote}</strong>`,'class="salvage-row '+tone+'"');
    return {marker,summary};
  });
  const fixed=BAYS.filter(k=>!Object.values(slots).includes(k)).map(k=>{
    const [x,y]=mounts[k];
    return `<span class="deck-bay" style="left:${x*100/256}%;top:${y*100/132}%">${partIcon(k,plan[k])}</span>`;
  }).join('');
  return `<section class="salvage-plot" aria-label="Petrel recovery">
    <div><div class="keel-view keel-${mode}"><img width="256" height="132" alt="Petrel in decaying orbit" src="${artist('petrel',mode)}">${fixed}${rows.map(row=>row.marker).join('')}</div>
    <p>Petrel · T3 · ${left.length?left.length+' required repairs left':'Flight systems restored'} · ${d.salvage.surveySuite==='sold'?'Survey suite sold':'Survey suite aboard'}</p></div>
    <div class="salvage-parts">${rows.map(row=>row.summary).join('')}</div>
  </section>`;
}

const utilities={
  'mixed-habitat':'quarters/standard',dewTrap:'hold/dewBaskets',tideScope:'hold/hermetic',
  silkSeal:'hold/coldchain',microJaw:'hold/pinRack',latchFrame:'hold/pinRack',
  'cargo-pods':'hold/expanded','extended-tanks':'reactor/auxiliary','engine-tune':'drive/sprint','armor-plating':'armor/heavy',
  'med-bay':'mission/infirmary','sensor-suite':'sensors/array','crew-refit':'quarters/standard','turret-hardpoint':'hardpoints/light',
  'reed-trauma-kit':'hold/coldchain','longward-baffles':'armor/spaced','mining-rig':'hold/oreCradles','graft-cold-lock':'hold/reliefCages',
  'anvil-debris-baffles':'armor/ablative','facet-ice-calibrator':'sensors/passive','fender-sightline':'sensors/convoyTrack',
  'breadboard-emergency-relay':'sensors/relayReceiver','blanket-rescue-restraints':'hold/recoveryBraces','sawmill-quiet-scrubber':'quarters/quietCabins',
  'keel-salvage-clamps':'mission/towWinch','black-eye-assay-tray':'mission/lab','far-bridge-service-spares':'hold/packetFrames',
  'tidewatch-aid-locker':'hold/coldchain','listening-bearing-recorder':'sensors/nav','vane-pressure-spares':'hold/breakerRacks',
  'flag-gun-director':'hardpoints/screen','crown-assay-locker':'mission/probes','truce-medical-rack':'mission/infirmary',
  'tideglass-receiver':'sensors/brineArray','halvorsen-recovery-rig':'mission/heavyTow','exchange-closed-cycle':'reactor/compact',
  'tidewatch-relief-suite':'hold/reliefCages','lantern-survey-computer':'bridge/charts'
};
export function utilityIcon(id){
  if(!Object.hasOwn(utilities,id))return '';
  const [k,part]=utilities[id].split('/');
  const local=MODULES[id].yard;
  return `<span class="utility-sprite ${local?'utility-local':''}">${specialistIcon(id)||partIcon(k,part)}</span>`;
}

export function installedView(ship,{job=null,active=null}={}) {
  if(!ship.design)return '';
  const d=normalizeDesign(ship.design);
  const list=BAYS.map(k=>`<li>${partIcon(k,d[k])}<span><small>${COMPONENTS[k].label}</small>${escape(bayName(d,k))}</span></li>`).join('');
  const utility=(ship.modules??[]).filter(id=>Object.hasOwn(MODULES,id)).map(id=>`<li>${utilityIcon(id)}${escape(MODULES[id].name)}</li>`).join('');
  return `<div class="fit-inventory">${topView(d,{ship,active,job,name:ship.name,light:'sunset'})}
    <details><summary>Fitted systems · ${BAYS.length} bays · ${ship.modules?.length??0}/${ship.utilitySlots} utilities</summary>
    <ul>${list}${utility}</ul></details></div>`;
}
function delta(before,after){
  const stats=[
    ['Power margin',before.power.margin,after.power.margin],['Fit free',before.fit.capacity-before.fit.used,after.fit.capacity-after.fit.used],
    ['Hold',before.cargoTotal,after.cargoTotal],['Bunks',before.maxCrew,after.maxCrew],
    ['Fuel',before.fuelCapacity,after.fuelCapacity],['Probes',before.probeCapacity,after.probeCapacity],
    ['Missiles',before.missileCapacity,after.missileCapacity],['Drones',before.droneCapacity,after.droneCapacity],
    ['Minimum crew',before.minCrew,after.minCrew],['Full watch',before.optimalCrew,after.optimalCrew],
    ['Utility slots',before.utilitySlots,after.utilitySlots],['Build days',before.buildDays,after.buildDays],
    ['Racks',before.fit.racks,after.fit.racks],['Speed %',before.speed*100,after.speed*100],
    ['Fuel use %',before.fuelUse*100,after.fuelUse*100],['Damage taken %',before.damage*100,after.damage*100]
  ];
  const list=stats.filter(([,a,b])=>Math.round(a)!==Math.round(b)).map(([k,a,b])=>k+' '+num(Math.round(b-a)));
  if(before.hasWeapons!==after.hasWeapons)list.push(after.hasWeapons?'Armed':'Unarmed');
  return list.join(' · ');
}
export function metrics(stats) {
  const { power,fit }=stats;
  const fields=[
    ['Power',power.demand+' / '+power.capacity,power.margin<0],['Fittings',fit.used+' / '+fit.capacity,fit.used>fit.capacity],
    ['Cargo',stats.cargoTotal,stats.cargoTotal<0],['Bunks',stats.maxCrew],['Speed',Math.round(stats.speed*100)+'%'],['Build',money(stats.price)]
  ];
  return fields.map(([label,value,bad])=>`<div ${bad?'class="over"':''}>${label}<b>${value}</b></div>`).join('');
}
function partPower(stats,slot){
  return slot==='frame'?stats.power.capacity+' output':(stats.power.draw[slot]??0)+' power';
}
export function swapPart(d,slot,id){
  const next=normalizeDesign({...d,[slot]:id});
  if(next.pattern && slot!=='frame')delete next.pattern[slot];
  return next;
}

// A failed fit can be salvaged without changing the selected frame. Prefer
// solutions the current yard can sell. Always let the player choose the trade.
export function fitAlternatives(s,d) {
  const start=designStats(d);
  if(!designFitBlocker(d))return [];
  const choices=[];
  for(const slot of BAYS){
    const fixes=[];
    for(const [id,item] of Object.entries(COMPONENTS[slot].options)){
      if(id===d[slot] && !d.pattern?.[slot])continue;
      const next=swapPart(d,slot,id);
      if(designFitBlocker(next))continue;
      const stats=designStats(next);
      const blocked=designYardBlocker(next,s.ship.location,s);
      fixes.push({id,slot,label:item.name,blocked,cost:stats.price-start.price,diff:delta(start,stats)});
    }
    if(fixes.length)choices.push(fixes.sort((a,b)=>Number(!!a.blocked)-Number(!!b.blocked)||Math.abs(a.cost)-Math.abs(b.cost))[0]);
  }
  return choices.sort((a,b)=>Number(!!a.blocked)-Number(!!b.blocked)||a.cost-b.cost).slice(0,3);
}

function remedies(s,d) {
  if(!designFitBlocker(d))return '';
  const choices=fitAlternatives(s,d);
  if(!choices.length)return '<p class="dock-hint">No single component swap fixes this fit. Try a larger frame or remove more than one load.</p>';
  return '<div class="fit-fixes"><strong>One change to fit this hull</strong>'+choices.map(x=>
    action('mount-fit',x.id,escape(x.label)+' · '+(x.cost<0?'−':'+')+money(Math.abs(x.cost))+
      '<small>'+escape(x.diff)+'</small>'+(x.blocked?'<small class="dock-warning">'+escape(x.blocked)+'</small>':''),
      'data-slot="'+x.slot+'" class="dock-choice"')).join('')+'</div>';
}

function drafts(ui,s,d,stats){
  const designs=s.dockDrafts??[];
  const same=designs.some(item=>JSON.stringify(item.design)===JSON.stringify(d));
  const deposit=Math.round(stats.price*SHIPYARD_RULES.orderDeposit);
  const cash=s.company.cash-deposit;
  const crew=COMPLEMENTS[d.frame];
  const regular=crew && ((crew.service+crew.deck)*WATCHES.regular.pay+crew.deck*3);
  const lots=crew && Math.ceil((crew.service+crew.deck)/MESS.perLot);
  const quote=s.yardSupply(stats);
  return `<div class="dock-summary">
    <span>Named crew · ${stats.minCrew} minimum · ${stats.optimalCrew} ideal · ${stats.fit.racks} racks</span>
    ${crew?`<span>Plus ${crew.service} hands and ${crew.deck} on deck · ${money(regular)}/day for a regular watch · ${lots} food and ${lots} water daily</span>`:''}
    <span>${quote.days} days · ${money(deposit)} deposit · ${cash>=0?money(cash)+' cash left':money(-cash)+' short'}</span>
    <div class="dock-tools">${action('draft-keep','','Keep draft · '+designs.length+'/3',same||designs.length>=3?'disabled':'')}
    ${action('yard-pin-build','','Compare on jobs',s.hasShipyard(s.ship.location)&&!s.ship.travelPlan?'':'disabled')}</div>
    ${designs.length?'<small>Drafts travel with this company save. Changes below are relative to the current build.</small>':''}
    ${designs.map(({design,name},i)=>{
      const later=designStats(design);
      const lock=designYardBlocker(design,s.ship.location,s);
      const match=JSON.stringify(design)===JSON.stringify(d);
      const changes=BAYS.filter(k=>design[k]!==d[k]).map(k=>bayName(design,k));
      return `<div class="kept-draft"><b>${escape(name)} · ${money(later.price)}</b>
        ${match?'<small>Current layout</small>':`<small>${escape(delta(stats,later)||'Same capacities')}</small>
        ${changes.length?'<small>'+escape(changes.join(' · '))+'</small>':''}`}
        ${lock&&!match?'<small class="dock-warning">'+escape(lock)+'</small>':''}
        <div class="dock-tools">${action('draft-open',i,'Load draft',match?'disabled':'')}
        ${action('draft-pin',i,'Compare',s.hasShipyard(s.ship.location)&&!s.ship.travelPlan?'':'disabled')}
        ${action('draft-forget',i,'Remove')}</div></div>`;
    }).join('')}
  </div>`;
}

function selector(slot,d,s,refit){
  const options=slot==='frame'?FRAMES:COMPONENTS[slot].options;
  const before=designStats(d);
  const currentBlock=refit?null:designYardBlocker(d,s.ship.location,s);
  return Object.entries(options).map(([id,row])=>{
    const chosen=slot==='frame'?d.frame===id:id===d[slot]&&!d.pattern?.[slot];
    const q=refit&&!chosen?s.quoteYardRefit(slot,id):null;
    const next=chosen?d:swapPart(d,slot,id);
    const stats=designStats(next);
    const diff=stats.price-before.price;
    const power=slot==='reactor'?num(row.output)+' output':partPower(stats,slot);
    const cost=chosen?(refit?'Installed':'Selected'):refit?(q.price?money(q.price)+' · '+q.days+' d':'Unavailable'):(diff>0?'+':diff<0?'−':'')+money(Math.abs(diff));
    const part=slot==='frame'?null:componentFit(slot,id);
    const issue=chosen?null:refit?q.blocker:designYardBlocker(next,s.ship.location,s);
    const blocker=issue===currentBlock && slot!=='frame'?null:issue;
    const status=part?'T'+part.tier+' · '+part.points+' pt':'T'+HULL_LAYOUTS[id].tier+' · '+row.length+' m';
    const art=part?partIcon(slot,id):`<img src="${yard[id]}" alt="" width="256" height="132">`;
    const text=`<span class="dock-choice-head">${art}<span>${escape(row.name)}<small>${status}${power?' · '+power:''} · ${cost}</small></span></span>
      <span class="dock-hint">${escape(row.blurb)}</span>
      ${chosen?'':'<span class="dock-change">'+delta(before,stats)+'</span>'}
      ${blocker?'<span class="dock-warning">'+escape(blocker)+'</span>':''}`;
    return action(refit?'mount-refit':'mount-fit',id,text,`class="dock-choice" data-slot="${slot}" aria-pressed="${chosen}" ${row.salvageOnly||chosen?'disabled':''}`);
  }).join('');
}
export function workshop(ui,s,d,refit=false) {
  const slot=(refit?ui.serviceBay:ui.dockBay)??(refit?'drive':'frame');
  const job=refit?'inspect-refit':'inspect-bay';
  const title=slot==='frame'?'Hull frames':COMPONENTS[slot].label;
  const light=ui.dockLight??'yard', stats=designStats(d);
  const blocker=designFitBlocker(d)??(refit?null:designYardBlocker(d,s.ship.location,s));
  const nav=(refit?BAYS:['frame',...BAYS]).map(k=>action(job,k,k==='frame'?'Frame':COMPONENTS[k].label,'aria-pressed="'+(slot===k)+'"')).join('');
  const selected=slot==='frame'?FRAMES[d.frame].name:bayName(d,slot);
  const refitKey=refit&&ui.refitSelection?.startsWith(slot+'|')?ui.refitSelection:null;
  const offer=refitKey && s.quoteYardRefit(...refitKey.split('|'));
  const cmp=offer?.stats ? delta(stats,offer.stats) : '';
  const preview=offer?.stats?swapPart(d,slot,refitKey.split('|')[1]):d;
  const focusId=refit?'refit-bench':'dry-dock';
  return `<section class="dock" id="${focusId}" tabindex="-1">
    <div class="dock-preview">
      <div class="dock-title"><b>${refit?escape(s.ship.name):escape(FRAMES[d.frame].name)}</b> T${stats.fit.tier} · ${FRAMES[d.frame].length} m</div>
      ${topView(preview,{active:slot,job,light})}
      <div class="dock-palette">${Object.entries(modes).map(([id,label])=>action('dock-light',id,label,'aria-pressed="'+(id===light)+'"')).join('')}</div>
      <div class="dock-stats" aria-live="polite">${metrics(offer?.stats??stats)}</div>
      <div class="dock-tabs">${nav}</div>
      ${refit?'':`<div class="dock-tools">${action('dock-undo','','Undo',ui.dockUndo?.length?'':'disabled')}
       ${action('dock-redo','','Redo',ui.dockRedo?.length?'':'disabled')}
       ${action('hq-jump','dock-order','Review order ↓')}</div>`}
      ${blocker?'<p class="dock-warning">'+escape(blocker)+'</p>':''}
      ${refit?'':remedies(s,d)+drafts(ui,s,d,stats)}
    </div>
    <div class="dock-catalog">
      <div class="dock-title"><strong>${title}</strong><small>${escape(selected)}</small></div>
      ${offer?`<div class="dock-bid"><b>Preview · ${escape(COMPONENTS[slot].options[refitKey.split('|')[1]].name)}</b>
        <p>${cmp} · ${money(offer.price)} · ${offer.days} days</p>
        ${offer.blocker?'<p class="dock-warning">'+escape(offer.blocker)+'</p>':action('yard-refit',refitKey,'Book refit · '+money(offer.price),'class="btn-primary"')}</div>`:''}
      <div class="dock-choices">${selector(slot,d,s,refit)}</div>
    </div>
  </section>`;
}

// The two benches share the drawing language. Only a quote button issues a
// real refit. Trying mount combinations never edits a ship or pays a deposit.
export function dockCommand(ui,action,arg,target) {
  const refit=target?.closest?.('#refit-bench');
  const k=target?.dataset.slot;
  const undo=ui.dockUndo??=[],redo=ui.dockRedo??=[];
  const remember=()=>{undo.push(ui.design);if(undo.length>80)undo.shift();redo.length=0;};
  const id=refit?'refit-bench':'dry-dock';
  let jump=false;
  const listDrafts=[...(ui.renderedSession?.dockDrafts??[])];
  if(action==='draft-keep'){
    const design=normalizeDesign(ui.design);
    if(listDrafts.length>=3||listDrafts.some(item=>JSON.stringify(item.design)===JSON.stringify(design)))return false;
    listDrafts.push({design,name:ui.designName.trim()||FRAMES[design.frame].name});
  }else if(action==='draft-open'&&listDrafts[arg]){
    remember();ui.design=normalizeDesign(listDrafts[arg].design);jump=true;
  }else if(action==='draft-forget'&&listDrafts[arg])listDrafts.splice(Number(arg),1);
  else if(action==='draft-pin'&&listDrafts[arg]){
    ui.yardPinned={...listDrafts[arg],name:'Draft · '+listDrafts[arg].name};
    ui.yardCompareTo='pinned';
    ui.onAction('render');
    ui.el('yard-compare-build')?.focus();
    return true;
  }else if(action==='inspect-bay') ui.dockBay=arg;
  else if(action==='inspect-refit'){ ui.serviceBay=arg; ui.refitSelection=null; }
  else if(action==='dock-light')ui.dockLight=arg;
  else if(action==='mount-fit'||action==='design-part'){
    remember();ui.dockBay=k;ui.design=swapPart(ui.design,k,arg);jump=action==='mount-fit';
  }else if(action==='mount-refit'){
    ui.refitSelection=k+'|'+arg;jump=true;
  }else if(action==='dock-undo'&&undo.length){redo.push(ui.design);ui.design=undo.pop();}
  else if(action==='dock-redo'&&redo.length){undo.push(ui.design);ui.design=redo.pop();}
  else return false;
  const old=ui.el(id)?.getBoundingClientRect().top;
  const wasList=target?.closest?.('.dock-choices')?.scrollTop??0;
  if(action==='draft-keep'||action==='draft-forget')ui.onAction('dock-drafts',listDrafts);
  else ui.onAction('render');
  const bench=ui.el(id);
  if(!bench)return true;
  const list=bench.querySelector('.dock-choices');
  if(wasList)list.scrollTop=wasList;
  const focus=action==='design-part'?ui.el('panel-shipyard').querySelector('select[data-slot="'+k+'"]'):
    bench.querySelector('[data-action="'+action+'"][data-arg="'+arg+'"]:not(:disabled)')??bench;
  focus?.focus({preventScroll:true});
  if(action==='design-part')return true;
  if(window.innerWidth<780 && (action==='inspect-bay'||action==='inspect-refit')) {
    bench.querySelector('.dock-catalog')?.scrollIntoView({block:'start'});
  } else if(jump && (window.innerWidth<780||old< -100))bench.scrollIntoView({block:'start'});
  else if(Number.isFinite(old)) window.scrollBy(0,bench.getBoundingClientRect().top-old);
  return true;
}
