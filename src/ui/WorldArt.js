import { systemById } from '../data/systems.js';
import { giant } from '../engine/BodySurveys.js';
// Original pixel scenery. Chart decoration is independent of navigation and of the
// campaign RNG. Only stable geographic keys select the art for a given place.
import { hashString } from '../engine/Appearance.js';

function dice(seed) {
  let state=seed;
  return n=>{ state=(Math.imul(state,1664525)+1013904223)>>>0;return (state>>>8)%n; };
}

const industries = {
  yard: ['Shipworks','#ffbd67','Rigging loft','The Rivet','yard'],
  farm: ['Growing ring','#a4ec83','Seed exchange','The Glasshouse','farm'],
  mine: ['Ore terminal','#ffab76','Assay floor','The Auger','mine'],
  refinery: ['Processing works','#ff9768','Casting hall','The Ladle','mine'],
  clinic: ['Medical port','#88f1dd','Triage hall','The Night Shift','clinic'],
  gate: ['Transit gate','#cbb0ff','Transit gallery','The Turnstile','relay'],
  relay: ['Signal relay','#88c9ff','Antenna walk','The Sideband','relay'],
  survey: ['Survey post','#a1c3ff','Cartography hall','The Transit','relay'],
  ferry: ['Passenger quay','#ffdb92','Arrivals hall','The Last Call','ferry'],
  freeport: ['Free port','#fca2bd','Bonded stores','The Loose Bolt','port'],
  port: ['Trade harbour','#75e7eb','Freight concourse','The Lighter','port']
};
const signature={
  'new-canaan':'port','kejik-gate':'gate','arclight-yard':'yard','hollow-drift':'refinery',
  'vesta-ring':'farm','blackline-expanse':'freeport','lantern-gate':'gate','copperhead':'mine',
  'saltmarsh':'ferry','pale-reef':'mine','wrens-edge':'survey'
};
export function portStyle(p) {
  const key=signature[p.id] ?? (p.service in industries ? p.service :
    p.yard ? 'yard' : p.security<32 ? 'freeport' :
    ({Mining:'mine',Passenger:'ferry',Survey:'survey',Scouting:'relay','Emergency Delivery':'clinic'})[p.contractBias] ?? 'port');
  const [label,accent,floor,bar,shape]=industries[key];
  const seed=hashString(p.id);
  return {key,seed,label,accent,floor,bar,shape};
}

// One SVG path per ink in a layer. The integer grid also works in offline files.
function pixels(){
  const layers=new Map();
  function dot(color,x,y,w=1,h=1){
    if(w<1||h<1)return;
    const bit='M'+Math.round(x)+' '+Math.round(y)+'h'+w+'v'+h+'h-'+w+'Z';
    layers.set(color,(layers.get(color)||'')+bit);
  }
  function flush(){
    const art=Array.from(layers,([fill,d])=>'<path fill="'+fill+'" d="'+d+'"/>').join('');
    layers.clear();
    return art;
  }
  return {dot,flush};
}

const spheres=[
  ['#171b3b','#25345a','#235d8c','#308bb5','#62cfc9','#ffe6ad'],
  ['#241c38','#482443','#984335','#d57442','#ffb568','#fff2ba'],
  ['#191738','#383066','#5e4895','#8b6dc9','#dda3dc','#ffe6c6'],
  ['#13213c','#204157','#276a72','#54a784','#afce83','#f7f8c4'],
  ['#1b1a37','#323553','#546788','#81a6c0','#b5e3e7','#fff5d6'],
  ['#211a32','#48334c','#715369','#ad7771','#edb58e','#ffe0a3']
];
const regionTones={'reach':0,'cinder-belt':1,glasswake:4,'loam-crown':3,'glass-gate':2,'red-verge':1,'winter-span':4};
const toneFor=id=>regionTones[id]??hashString(id)%spheres.length;
function globe(cx,cy,r,seed,kind,colors) {
  const {dot,flush}=pixels(), rng=dice(seed);
  const gas=kind==='giant',moon=kind==='moon';
  const bands=Array.from({length:2*r+5},()=>rng(4));
  const craters=Array.from({length:10},()=>[rng(r*2)-r,rng(r*2)-r,1+rng(Math.max(1,Math.floor(r/4)))]);
  for(let y=-r;y<=r;y++){
    const xmax=Math.floor(Math.sqrt(r*r-y*y));
    let previous, start=-xmax;
    for(let x=-xmax;x<=xmax+1;x++){
      const z=Math.sqrt(Math.max(0,r*r-x*x-y*y));
      const lit=(-.73*x-.49*y+.18*z)/r;
      let tone=lit<-.12?0:lit<.06?1:lit<.28?2:lit<.57?3:4;
      if(gas){
        const band=bands[Math.floor(y+r+3*z/r)];
        if(band===1||band===3 && rng(5)<2)tone--;
        if(band===0&&lit>.25)tone++;
      }else if(moon){
        for(const [a,b,size] of craters){
          if((x-a)**2+(y-b)**2<size*size){tone+=y-b>size*.55?1:-1;break;}
        }
      }else{
        const coast=Math.sin(x*.31+y*.19+seed%16)+Math.cos(y*.66-x*.11)+Math.sin(x*.13-y*.37);
        if(coast>.68 && lit>.02)tone--;
        if(lit>.16 && Math.sin(y*1.1+z*.18)+Math.sin(x*.29+y*.66)>1.44)tone++;
        if(lit<.06&&coast>.8&&rng(24)===0)tone=4;
      }
      if(!moon && z<r*.29&&lit>.08)tone=5;
      const color=colors[Math.min(5,Math.max(0,tone))];
      if((previous && color!==previous)||x>xmax){dot(previous,cx+start,cy+y,x-start);start=x;}
      previous=color;
    }
  }
  return flush();
}

function rock(x,y,r,seed){
  const {dot,flush}=pixels(),rng=dice(seed);
  for(let i=-r;i<=r;i++){
    const s=Math.round(Math.sqrt(r*r-i*i)*1.3)+rng(2);
    dot(i<0?'#887384':'#43384f',x-s,y+i,s*2+1);
    dot(i<0?'#e0b28c':'#9a7980',x-s,y+i,Math.max(1,s-rng(Math.max(1,s))));
    if(s>1)dot('#282338',x+Math.floor(s*.5),y+i,rng(s)+1);
  }
  return flush();
}

function trail(x,y,length,hot=false){
  const {dot,flush}=pixels(),rng=dice(x*159+y);
  const ice=hot?['#7f3740','#f37d4a','#ffdaa1']:['#2b4678','#51acca','#9deaf4'];
  for(let i=length;i>=0;i--){
    const Y=y-Math.floor(i*.37);
    dot(ice[i<length*.3?1:0],x+i,Y);
    if(!hot)dot('#34477d',x+i,Y+Math.floor(i*.17)+rng(2));
    if(rng(4)===0)dot(ice[0],x+i,Y-rng(4));
  }
  dot(ice[2],x-1,y-1,4,2);dot('#fff8d6',x-1,y,2);
  return flush();
}

function stars(seed,w,h){
  const {dot,flush}=pixels(),rng=dice(seed);
  for(let i=0;i<w*h/170;i++){
    const x=rng(w),y=rng(h);
    dot(i%7===0?'#b6dded':'#596287',x,y);
    if(i%43===0){dot('#8f91bc',x-1,y,3);dot('#8f91bc',x,y-1,1,3);dot('#fff6cf',x,y);}
  }
  return flush();
}

function ring(cx,cy,r,front){
  const {dot,flush}=pixels();
  for(let x=-r;x<=r;x++){
    const y=cy+Math.floor((front?1:-1)*.18*Math.sqrt(r*r-x*x)-x*.24);
    dot('#7b577b',cx+x,y-2);dot('#c59492',cx+x,y,1,2);dot('#f4d399',cx+x,y+2);
  }
  return flush();
}

// Port exteriors. Keep gantries, inhabited windows, and dark radiator panels
// on the same grid so the skyline reads as a functioning orbital installation.
function skyline(port) {
  const {accent,seed,shape}=portStyle(port);
  const rng=dice(seed),{dot,flush}=pixels();
  const ink='#0b1020',deep='#202137',metal='#484966',steel='#8288a1',lit='#e5c59d',sun='#ffcf69';
  let scene='';
  function block(x,y,w,h,color){
    dot(ink,x-1,y-1,w+2,h+2);dot(color,x,y,w,h);
    dot(deep,x,y+h-2,w,2);dot(steel,x,y,2,h-2);dot(lit,x,y,w,1);
    for(let i=4;i<w-2;i+=4)dot(ink,x+i,y+2,1,h-5);
    scene+=flush();
  }
  function windows(x,y,w){
    for(let i=0;i<w-2;i+=3) dot(rng(3)===0?sun:accent,x+i,y,2);
  }
  const cx=212+rng(29);
  for(let i=0;i<13;i++){
    const x=cx-67+i*10,h=6+rng(17);
    dot(deep,x,40-h,8,h+8);dot(metal,x,40-h,2,h+6);
    dot(steel,x+4,34-h,1,9);dot('#ffa486',x+4,34-h);
    windows(x+2,44-h,6);
  }
  scene+=flush();
  if(shape==='relay'||shape==='ferry'){
    for(const radius of [26,22]){
      for(let a=0;a<228;a++){
        const x=Math.round(Math.sin(a*.028)*radius*.76),y=Math.round(Math.cos(a*.028)*radius);
        dot(metal,cx+x-1,30+y,4,3);dot(a%6?steel:accent,cx+x,30+y,2);
      }
      scene+=flush();
    }
  } else if(shape==='yard'||shape==='mine'){
    for(let i=0;i<3;i++){
      const x=cx-52+i*43,h=9+rng(10);
      block(x,h,5,36-h,accent);block(x,h,31,4,metal);
      for(let j=0;j<8;j++)dot(sun,x+4+j,h+11-j);
      dot(lit,x+26,h+2,1,10);dot(sun,x+24,h+12,4,2);
    }
  } else if(shape==='farm'||shape==='clinic'){
    for(const offset of [-32,0,33]){
      const r=offset?13:18;
      for(let y=0;y<r;y++){
        const d=Math.floor(Math.sqrt(r*r-y*y));
        dot('#236273',cx+offset-d,34-y,d*2);
        dot(accent,cx+offset-d,34-y,2);
        dot('#78a8a7',cx+offset-Math.floor(d*.55),34-y);
        dot(ink,cx+offset,34-y);
      }
      scene+=flush();
    }
  } else {
    block(cx-9,9,18,34,metal);block(cx-16,14,33,10,metal);
    windows(cx-14,17,29);dot(accent,cx-6,13,12);dot(lit,cx-3,2,1,13);
  }
  scene+=flush();
  block(cx-79,37,156,8,metal);
  for(let i=0;i<8;i++){
    const x=cx-63+i*16;
    const h=10+rng(13);
    block(x,33+rng(5),14,h,i%3?metal:accent);
    dot(ink,x+2,40,11,4);windows(x+3,41,10);dot(steel,x+4,47,7);
    if(i%2)dot(metal,x+5,46,3,12);
    scene+=flush();
  }
  block(cx-19,32,39,22,metal);
  dot(ink,cx-16,38,30,12);dot(accent,cx-15,39,28);dot(steel,cx-14,48,27);
  for(let i=0;i<7;i++)dot(sun,cx-14+i*4,46,2);
  dot(deep,cx-13,53,22,3);dot(accent,cx-11,55,18);
  if(shape==='clinic'){dot('#fff5ce',cx-3,43,8,2);dot('#fff5ce',cx,41,2,6);}
  return scene+flush();
}

const scenes=new Map();
export function portPanorama(p){
  if(scenes.has(p.id))return scenes.get(p.id);
  const {seed,shape}=portStyle(p),rng=dice(seed);
  const gas=shape==='mine'||shape==='relay'||seed%4===0;
  const tone=p.id==='hollow-drift'?1:shape==='farm'?3:toneFor(p.region);
  const cx=47+rng(42),cy=39+rng(21),r=26+rng(19);
  let svg=stars(seed,320,66);
  if(gas)svg+=ring(cx,cy,r+22,false);
  svg+=globe(cx,cy,r,seed,gas?'giant':'ocean',spheres[tone]);
  if(gas)svg+=ring(cx,cy,r+22,true);
  svg+=globe(cx+r-3,cy-22,9,seed+1,'moon',spheres[4]);
  svg+=trail(117,23,37);
  if(!gas)svg+=trail(cx-21,cy-6,16,true);
  if(shape==='mine'||p.security<40)for(let i=0;i<23;i++)svg+=rock(rng(157),52+rng(16),1+rng(4),seed+i);
  svg+=skyline(p);
  const scene='<svg class="port-vista" role="img" aria-label="Orbital approach" viewBox="0 0 320 66" shape-rendering="crispEdges">'+svg+'</svg>';
  scenes.set(p.id,scene);
  return scene;
}

export function skyChart(id){
  const k='chart:'+id;
  if(scenes.has(k))return scenes.get(k);
  const seed=hashString(id),rng=dice(seed),tone=toneFor(id);
  const gas=id==='cinder-belt'||seed%2===1;
  const x=rng(2)?19:279,y=gas?44:153,r=31+rng(13);
  let svg=dust(seed,300,190,['#101733','#142143','#1a2c50','#23375e','#2a4367','#365174'])+stars(seed,300,190);
  if(gas)svg+=ring(x,y,r+25,false);
  svg+=globe(x,y,r,seed,gas?'giant':'ocean',spheres[tone]);
  if(gas)svg+=ring(x,y,r+25,true);
  svg+=globe(x<100?54:246,y+28,10,seed+1,'moon',spheres[4]);
  if(!gas)svg+=trail(x<100?14:266,y-12,27,true);
  svg+=trail(172+rng(34),24,52);
  for(let i=0;i<36;i++){
    const ax=148+rng(160);
    svg+=rock(ax,Math.floor(226-ax*.29+rng(16)),rng(6)===1?3:1,seed+i);
  }
  const chart='<g class="sky-chart" pointer-events="none" aria-hidden="true" shape-rendering="crispEdges" transform="scale(2)">'+svg+'</g>';
  scenes.set(k,chart);
  return chart;
}

// Small chart symbols have the same silhouette at phone and desktop widths.
export function symbol(p){
  const {shape,accent}=portStyle(p);
  const icons={
    port:'M-8 -2h16v4H-8ZM-3 -6h6V6h-6Z',
    farm:'M-8 4V0h2v-3h3v-2h6v2h3v3h2v4ZM-8 5H8v2H-8Z',
    mine:'M-7 -6h4V6h-4ZM-2 -3h4v9h-4ZM3 -7h4V6H3Z',
    relay:'M-7 -6h2v3h2v2h6v-2h2v-3h2v5H5v2H2v5h-4V1h-3v-2h-2Z',
    yard:'M-8 -5h4v7h8v-7h4V5H-8ZM-2 -8h4v7h-4Z',
    ferry:'M-8 -3H5v2h3v3H5v2H-8ZM-6 -6h3v12h-3Z',
    clinic:'M-7 -2h5v-5h4v5h5v4H2v5h-4V2h-5Z'
  };
  if(p.wild)return '<g transform="translate(0 0)">'+rock(0,0,6,hashString(p.id))+'</g>';
  return '<path shape-rendering="crispEdges" d="'+icons[shape]+'" fill="'+accent+'"/><path d="M-4 0h2m2 0h2m2 0h2" stroke="#23334b" stroke-width="2"/>';
}

// Labels use a separate layout from the game data. Several of the original
// coordinates were closer than one button width, especially surveyed regions.
const columns=[
  ['latchkey','reach','pinion'],['silkfen','rainvault','shoals','tidelens'],['pilgrim-chain','cinder-belt','glasswake','vane-chain'],
  ['loam-crown','charter-marches','cinder-veil','basalt-reaches','quiet-meridian','mirror-basin','rime-expanse'],
  ['ashfall-verge','juniper-sound','anchor-fens','iron-choir','signal-reach','gloam-tract'],
  ['brine-march','winter-span','longward','breakwater','tessaran-roads','foundry-shadow'],
  ['hush-deep','red-verge','vesper-static','blue-terminus','mercury-sound']
];
const positions=Object.fromEntries(columns.flatMap((list,i)=>list.map((id,j)=>[id,[8+i*14, list.length===1?49:7+j*86/(list.length-1)]])));
export const chartPosition=region=>positions[region.id]??region.atlas;

// Surface construction uses the same integer palette renderer as the orbital view.
export function colonyHorizon(name, colony) {
  const seed=hashString(name), rng=dice(seed), {dot:d,flush}=pixels();
  const colors=spheres[seed%4];
  for(let i=0;i<5;i++)d(colors[i],0,i*8,256,8);
  let art=flush()+stars(seed,256,28)+globe(195,23,21,seed,'moon',spheres[4]);
  for(let i=0;i<2;i++){
    let height=24;
    for(let x=0;x<256;x+=2){
      height=Math.max(13,Math.min(29,height+rng(5)-2));
      const y=height+8*i;
      d(i?'#30334c':'#635273',x,y,2,48-y);
      d(i?'#504457':'#9b7582',x,y,2,1+rng(3));
    }
    art+=flush();
  }
  d('#9c6756',0,38,256,12);
  for(let i=0;i<80;i++)d(i%3?'#bc8664':'#5b4958',rng(256),38+rng(12),1+rng(6));
  art+=flush();
  const occupied=colony.opened;
  const blocks=occupied?3+Math.min(5,Math.floor(colony.population/12)):colony.built?3:colony.programme?Math.floor(3*colony.programme.days/colony.programme.duration):0;
  for(let i=0;i<blocks;i++){
    const x=69+(i%4)*26+(i>3?14:0), y=i>3?35:30;
    d('#2d2338',x,y+3,25,9);
    d('#73869a',x+1,y,21,9);
    d('#dee7df',x+3,y-2,17,4);
    d('#384161',x+2,y+3,19,4);
    for(let u=3;u<20;u+=4)d(occupied?'#ffdb7b':'#49658a',x+u,y+4,2,2);
    art+=flush();
  }
  for(const x of [36,179,202]){
    d('#352b3c',x+6,33,2,11);
    d('#7395bf',x,34,18,6);
    for(let u=1;u<18;u+=4)d('#293966',x+u,35,3,5);
  }
  d('#e8c494',58,18,2,24);
  d('#fcb651',60,19,15,2);
  d('#261d35',56,42,7,2);
  d('#fa735c',58,16,2,2);
  if(occupied)for(let i=0;i<4;i++){
    const x=77+rng(86);
    d('#19192c',x,43,3,5);
    d('#f5d8a7',x,43,3,2);
    d(i%2?'#f29538':'#99dede',x,45,3,2);
  }
  return '<svg class="colony-horizon" viewBox="0 0 256 50" shape-rendering="crispEdges" aria-hidden="true">'+art+flush()+'</svg>';
}

export function districtTile(site, melt) {
  const {dot:d,flush}=pixels(), rng=dice(hashString(site.id));
  const ice=site.terrain==='ice' && melt, sun=site.terrain==='sun';
  const steel='#869ab0', light='#e1e6d4', shadow='#212640';
  d(ice?'#47658a':sun?'#ab6953':'#765668',0,0,48,34);
  for(let i=0;i<35;i++)d(i%3?'#34243944':'#ffedb638',rng(46),rng(34),1+rng(4),1+rng(2));
  let art=flush();
  if(ice)for(let x=0;x<48;x+=2)d('#99d4e4',x,Math.floor(8+x*.37)+rng(3),2,2+rng(3));
  if(sun) {
    d('#ffe395',37,4,5,5);
    d('#ffcf79',39,2,1,9);
    d('#ffcf79',35,6,9);
  }
  if(!ice&&!sun)for(let i=0;i<7;i++)d('#483d55',rng(41),5+rng(24),4,2);
  art+=flush();
  function module(x,y,w,h,color){
    d(shadow,x-1,y+2,w+3,h+1);
    d(steel,x,y,w,h);
    d(light,x+1,y-2,w-2,4);
    d(shadow,x+1,y+3,w-2,4);
    for(let u=2;u<w-2;u+=4)d(color,x+u,y+4,2,2);
    art+=flush();
  }
  const kind=site.type;
  if(!site.eta){
    for(const x of [7,37])for(const y of [10,25]){
      d(shadow,x,y,3,4);
      d('#d9c6a4',x,y,3);
    }
  }else if(!site.active){
    d(shadow,8,24,30,4);
    for(const x of [11,17,23,29,35])d(steel,x,15,2,10);
    d('#f6b45d',8,4,2,22);
    d('#ffe098',6,5,28,2);
    d(shadow,27,7,1,6);
    d(light,25,12,5,2);
  }else if(kind==='farm'||kind==='growbeds'){
    const rows=kind==='farm'?2:3;
    for(let j=0;j<rows;j++){
      const y=24-(rows-1-j)*7;
      d(shadow,8,y-1,32,6);
      d('#6dc2bc',9,y-3,30,5);
      d('#adf5cd',11,y-4,26,2);
      for(let x=10;x<38;x+=5){
        d('#295756',x,y,4,4);
        d('#aae36b',x,y,3,2);
      }
      art+=flush();
    }
  }else if(['water','recycler','cistern','yeast'].includes(kind)){
    const count={water:2,recycler:1,cistern:3,yeast:4}[kind];
    const color=kind==='yeast'?'#f5b855':'#83edfa';
    if(count===1)module(19,16,20,10,color);
    for(let i=0;i<count;i++){
      const x=7+i*Math.floor(32/count), y=kind==='cistern'?14:9;
      const w=count===4?7:11;
      d(shadow,x,y,w,28-y);
      d(steel,x+1,y,w-2,26-y);
      d(color,x+1,y+4,w-2,3);
      d(light,x+2,y-1,w-4,3);
      d('#c5dce5',x+2,y,1,24-y);
    }
    d(color,7,24,33,2);
  }else if(kind==='clinic'||kind==='infirmary'){
    if(kind==='infirmary') module(5,16,38,10,'#7af3db');
    module(13,10,22,16,'#7af3db');
    d(light,18,11,12,12);
    d('#be3750',22,12,4,10);
    d('#be3750',19,15,10,4);
  }else if(kind==='scrubber'){
    module(8,17,32,9,'#64ffd2');
    for(const x of [17,31]){
      d(shadow,x-7,6,14,14);
      d(light,x-6,7,12,11);
      d('#39748a',x-5,8,10,9);
      for(const k of [-1,1]){
        d('#75ffe1',x-1,12+k*3,3,3);
        d('#75ffe1',x-1+k*3,12,3,2);
      }
      d(shadow,x-1,11,3,3);
      d('#93fbeb',x-3,3,6); d('#93fbeb',x-1,1,2);
    }
  }else if(kind==='smelter'){
    module(6,16,35,10,'#ffa353');
    for(const x of [10,18]){
      d(shadow,x,4,6,16); d(steel,x+1,5,3,12);
      d('#ef5746',x,6,6,2); d('#ffe294',x,9,6,2);
      d('#efab79',x+1,2,4,2);
    }
    d(shadow,25,10,14,17); d('#b84a41',26,11,12,15);
    d('#ff7b36',27,16,10,9); d('#ffe67d',29,18,6,8);
    d('#ff9d42',25,26,13,2);
  }else if(kind==='toolshop'){
    module(6,15,36,11,'#ffa657');
    for(const x of [7,18,29]){
      for(let i=0;i<4;i++)d('#d87d45',x+2*i,8+i,3,7-i);
      d('#ffd883',x,8,2,7);
      d('#435372',x+1,10,2,4);
    }
    d(shadow,25,17,12,10);
    for(let i=0;i<3;i++)d(steel,26,18+i*2,10);
    d('#efaf50',9,2,2,9); d('#ffdf94',9,2,20,2);
    d(shadow,25,4,1,3); d('#ed763c',24,6,3,2);
  }else if(kind==='solar'){
    for(const x of [6,25])for(const y of [6,18]){
      d(shadow,x,y+2,17,10);
      d('#b5d6e8',x,y,16,9);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++){
        d('#234998',x+1+5*i,y+1+4*j,4,3);
        d('#69cfe2',x+1+5*i,y+1+4*j,3);
      }
    }
  }else if(kind==='mine'){
    for(let i=0;i<4;i++)d(['#472f38','#925444','#362b3e','#130f24'][i],4+i*3,12+i*2,39-i*6,18-i*4);
    art+=flush();
    for(let j=0;j<18;j++){
      d('#fdac54',15-Math.floor(j/5),5+j,2);
      d('#ffd78e',23+Math.floor(j/5),5+j,2);
      if(j%4===0)d('#d67a4a',15,5+j,10);
    }
    d(shadow,12,3,26,4);
    d('#ffe572',13,3,24,2);
    d(light,33,6,1,10);
    d('#ffa942',30,15,7,4);
    module(29,23,13,6,'#ffbf6a');
  }else if(kind==='housing'){
    if(site.home?.rank>=1) module(23,5,17,16,'#ffefa6');
    if(site.home?.rank===2){
      module(5,4,14,22,'#90ffde');
      module(5,12,14,13,'#ffee8d');
    }else module(8,9,25,10,'#ffc76c');
    module(15,17,25,10,'#ffe785');
  }else{
    for(const x of kind==='foundry'?[11,18,25]:[11]){
      d(shadow,x,6,5,15);
      d('#d07c5d',x,6,4,15);
      d(light,x,8,4,2);
    }
    module(8,17,30,10,'#ffa254');
  }
  if(site.fault || (site.active && !site.staffed)){
    art+=flush();
    d(shadow,37,0,11,12);
    d(site.fault?'#ff8269':'#ffd777',41,2,3,5);
    d('#fff5de',41,8,3,2);
  }
  return '<svg aria-hidden="true" viewBox="0 0 48 34" shape-rendering="crispEdges">'+art+flush()+'</svg>';
}

export function atlasWorld(id){
  const key='atlas:'+id;
  if(!scenes.has(key)){
    const seed=hashString(id);
    const planet=globe(13,13,10,seed,seed%2?'giant':'ocean',spheres[toneFor(id)]);
    scenes.set(key,'<svg class="atlas-world" aria-hidden="true" viewBox="0 0 26 26" shape-rendering="crispEdges">'+
      planet+ (seed%2?ring(13,13,13,true):'')+'</svg>');
  }
  return scenes.get(key);
}

// Supply lighter approaching the terraced landing strip.
export function landingStrip(open,active,peak) {
  const {dot:d,flush}=pixels(), rng=dice(512+open);
  const ink='#151c36', haze=peak>=30;
  const sky=haze?['#553554','#a1545d','#ed965d','#ffcf80']:['#182552','#364a86','#7c75ac','#f5ab8a'];
  sky.forEach((color,i)=>d(color,0,i*7,192,7));
  for(let i=0;i<28;i++)d('#ffffef',rng(192),rng(12));
  for(let i=-9;i<=9;i++){
    const w=Math.round(Math.sqrt(86-i*i));
    d('#ffe39c',142-w,15+i,2*w);
  }
  let art=flush();
  for(let j=0;j<3;j++){
    let height=16;
    for(let x=0;x<192;x+=2){
      height=Math.min(20,Math.max(6,height+rng(5)-2));
      const y=height+4*j;
      d(['#835275','#483458','#2a2647'][j],x,y,2,38-y);
      if(!j)d('#ffcc97',x,y,2,1+rng(2));
    }
    art+=flush();
  }
  d(ink,0,31,192,8);
  for(let i=0;i<60;i++)d('#885879',rng(190),32+rng(6),2+rng(3));
  for(let x=4;x<192;x+=12)d('#ffc888',x,30,4);
  for(let i=0;i<4;i++){
    const x=5+i*18;
    d(ink,x,21,16,9); d(i<=open?'#e7864f':'#525575',x+1,22,14,7);
    d('#ffe8a8',x+1,22,14); d(ink,x+4,25,6,4);
    if(i<=open)d('#62ffed',x+11,25,3,2);
    if(i===open+1&&active){d('#ffa344',x+4,9,2,14);d('#ffe297',x+1,9,23,2);d(ink,x+20,11,1,6);}
  }
  for(const x of [85,165,183]){
    d(ink,x,17,3,14); d('#ff7061',x,16,3,2);
    d('#ffd887',x+1,20,1,9);
  }
  art+=flush();
  d(ink,94,6,24,13);d(ink,90,9,35,8);d(ink,125,12,4,5);
  d('#9faec3',95,7,22,9);d('#fff0d1',96,7,21,2);
  d('#647997',115,10,9,6);d('#68fff4',118,11,5,2);
  d('#f4944b',100,10,12,6);d('#89405a',105,10,2,6);
  for(const x of [93,114]){
    d(ink,x,13,6,7); d('#ff8b4a',x,14,6,2);
    d('#52cce8',x+1,20,4,4);d('#b2fff6',x+2,20,2,7);
    d('#dbaba1',x-4,28,13,2);
  }
  return '<svg viewBox="0 0 192 38" aria-hidden="true" shape-rendering="crispEdges">'+art+flush()+'</svg>';
}

// Discrete colour bands keep the dust filaments crisp at every zoom.
// Geography alone seeds the field. Opening a chart never advances game time.
function dust(seed,w,h,inks){
  const rng=dice(seed),{dot,flush}=pixels();
  const noise=Array.from({length:4096},()=>rng(100)/100);
  function field(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    const n=(i,j)=>noise[(i&63)+((j&63)<<6)];
    return (1-v)*((1-u)*n(a,b)+u*n(a+1,b))+v*((1-u)*n(a,b+1)+u*n(a+1,b+1));
  }
  for(let y=0;y<h;y++){
    let start=0,last=0;
    for(let x=0;x<=w;x++){
      const ribbon=y/h-.86+.69*x/w+.16*Math.sin(x/36+seed%7);
      const cloud=field(x/28,y/21)*.55+field(x/10,y/8)*.26+field(x/4,y/4)*.14+field(x,y)*.05;
      const tone=x===w?0:Math.max(0,Math.min(inks.length,Math.floor(12*(cloud-.26-Math.abs(ribbon)*.72))));
      if(last!==tone){
        if(last)dot(inks[last-1],start,y,x-start);
        last=tone;start=x;
      }
    }
  }
  return flush();
}
export function atlasSky(){
  if(!scenes.has('atlas-sky')){
    const haze=dust(8293,330,190,['#101935','#182247','#222955','#2a3665','#354172','#3c5980','#57769b']);
    scenes.set('atlas-sky','<svg class="starfield" viewBox="0 0 330 190" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">'+haze+stars(174,330,190)+'</svg>');
  }
  return scenes.get('atlas-sky');
}

function sun(seed){
  const {dot,flush}=pixels(),rng=dice(seed);
  const ink=['#a93438','#e34923','#ff772a','#ffb03b','#ffdf6b','#fff1a1','#fffad7'];
  for(let i=0;i<560;i++){
    const a=rng(628)/100,r=33+rng(9);
    dot(ink[rng(3)],r*Math.cos(a),r*Math.sin(a),1+rng(3));
  }
  for(let y=-35;y<=35;y++){
    const w=Math.floor(Math.sqrt(35*35-y*y));
    for(let x=-w;x<=w;x++){
      const heat=Math.sqrt(x*x+y*y)/35;
      const wave=Math.sin(x*.4+y*.18)+Math.sin(x*.28-y*.61)+Math.sin(x*.83-y*.34);
      const k=Math.round(6-heat*2.8+wave*.64+rng(3)*.3);
      dot(ink[heat>.97?6:Math.max(1,Math.min(6,k))],x,y);
    }
  }
  return '<g transform="translate(-7 70)"><circle r="102" fill="url(#solar-flare)"/>'+flush()+'</g>';
}

// Modular orbital platforms. Trusses, hangars, radiators and habitat drums
// change with the port's actual work. Paint each layer back to front.
function platform(p){
  const {key,accent,seed}=portStyle(p),rng=dice(seed),{dot,flush}=pixels();
  const shadow='#0a1025',dark='#28314b',mid='#525b78',light='#9ca9bb',rim='#ffe6b4';
  let svg='';
  function panel(x,y,w,h){
    dot(shadow,x-1,y-1,w+2,h+2);dot(mid,x,y,w,h);
    for(let i=1;i<w-2;i+=4)for(let j=1;j<h-2;j+=4){
      dot('#192754',x+i,y+j,3,3);dot('#42629e',x+i,y+j,3);
    }
  }
  for(const side of [-1,1]){
    const x=side<0?-53:27;
    dot(mid,x,-1,26,3);
    for(let i=0;i<3;i++){
      const a=x+i*9;
      dot(light,a,-14,1,30);
      panel(a-3,-18,8,16);panel(a-3,3,8,12);
    }
  }
  svg+=flush();
  if(['port','farm','ferry','clinic'].includes(key)){
    for(let i=0;i<380;i++){
      const a=i*.016;
      dot(dark,Math.cos(a)*37-2,Math.sin(a)*24,5,4);
      dot(light,Math.cos(a)*37-2,Math.sin(a)*24-1,4);
    }
    svg+=flush();
    for(let i=0;i<34;i++)dot(i%3?accent:rim,Math.cos(i*.185)*37,Math.sin(i*.185)*24+1,2);
  }
  for(let i=0;i<7;i++){
    const x=-17+rng(35),y=-14-rng(17);
    dot(light,x,y,1,-y);dot('#ff685f',x,y,2,2);
    dot(mid,x-2,y+6,5,2);
  }
  svg+=flush();
  function block(x,y,w,h){
    dot(shadow,x-1,y-1,w+2,h+3);dot(mid,x,y,w,h);
    svg+=flush();
    dot(dark,x+1,y+Math.floor(h*.45),w-1,Math.ceil(h*.55));
    dot(light,x,y,w,2);dot(rim,x,y,Math.floor(w*.67));dot(light,x,y,1,h-2);
    for(let i=x+2;i<x+w-2;i+=4){
      dot(rng(2)?accent:rim,i,y+Math.floor(h*.53),2);
      if(h>9)dot(shadow,i,y+h-3,2,2);
    }
    svg+=flush();
  }
  block(-31,-4,62,10);block(-11,-14,21,30);
  block(-7,-19,13,8);block(-14,-5,28,13);
  if(key==='yard'||key==='mine'||key==='refinery'){
    for(const x of [-32,-22,17,27]){
      block(x,-14,6,31);dot(accent,x,12,6,2);
    }
    block(-10,3,20,10);dot(shadow,-8,6,16,7);dot('#6bf4fc',-7,6,14);
  }else{
    block(-24,-8,9,18);block(15,-8,9,18);
    if(key==='relay'||key==='gate'||key==='survey')block(-16,-20,32,4);
  }
  dot('#fcffdc',-6,-3,12,2);dot(accent,-6,1,12,2);
  return '<g transform="translate(168 113)">'+svg+flush()+'</g>';
}

function orbitTone(p,{key,seed}){
  return p.id==='new-canaan'?0:key==='farm'?3:key==='yard'?1:(toneFor(p.region)+seed%5)%6;
}
export function orbitalScene(p){
  const cache='orbit:'+p.id;
  if(scenes.has(cache))return scenes.get(cache);
  const {seed,key}=portStyle(p),rng=dice(seed);
  const gas=giant(p);
  const r=45+rng(11),x=286,y=76;
  const tone=orbitTone(p,{key,seed});
  let art='<defs><radialGradient id="solar-flare"><stop stop-color="#fff3bd"/><stop offset=".32" stop-color="#ff8c34"/><stop offset=".55" stop-color="#ff582b" stop-opacity=".3"/><stop offset="1" stop-color="#ff582b" stop-opacity="0"/></radialGradient></defs>';
  art+='<rect width="360" height="196" fill="#070d21"/>';
  art+=dust(seed,360,196,['#0d1935','#142647','#1e335d','#294571','#365781','#4c6a93','#7189a7'])+stars(seed,360,196);
  art+='<g fill="none" stroke="#688eb2" stroke-width=".6" opacity=".72">'+
    [76,116,174,233,310].map(rx=>'<ellipse cx="-7" cy="70" rx="'+rx+'" ry="'+Math.round(rx*.26)+'" transform="rotate(-9 0 70)"/>').join('')+'</g>';
  art+=sun(seed)+globe(84,42,12,seed+7,'moon',spheres[5])+globe(118,72,6,seed+4,'ocean',spheres[2]);
  if(gas)art+=ring(x,y,83,false);
  art+=globe(x,y,r,seed,gas?'giant':'ocean',spheres[tone]);
  if(gas)art+=ring(x,y,83,true);
  art+=globe(x-54,y+35,13,seed+86,'moon',spheres[4]);
  art+=trail(204,18,38);
  for(let i=0;i<92;i++){
    const ax=rng(370);
    art+=rock(ax,Math.floor(158+Math.sin(ax*.011)*31-ax*.11+rng(17)),i%9===0?3:1,seed+i);
  }
  if(!p.wild)art+=platform(p);
  else art+=rock(168,113,14,seed);
  const scene='<svg viewBox="0 0 360 196" aria-hidden="true" shape-rendering="crispEdges">'+art+'</svg>';
  // Avoid hanging on to a large illustration for every port ever inspected.
  const recent=[...scenes.keys()].filter(k=>k.startsWith('orbit:'));
  if(recent.length>=4)scenes.delete(recent[0]);
  scenes.set(cache,scene);
  return scene;
}

// Field camera. Use a separate geographic seed so panning never rolls encounters.
const fieldFrames=new Map();
export function fieldScene(g){
  if(fieldFrames.has(g.seed))return fieldFrames.get(g.seed);
  const {seed,kind}=g, rand=dice(seed),{dot,flush}=pixels();
  const ice=g.good==='water',space=kind==='belt'||kind==='gas';
  const palette=ice?['#0a1634','#1b3057','#244c83','#3a8cae','#83e3e9','#efffff']:
    kind==='crater'?['#0c1129','#262140','#564468','#9b7895','#e3b09a','#ffebc6']:
    ['#170f28','#391d3b','#772e42','#c04a39','#ff9851','#fff2ae'];
  const cx=kind==='gas'?274:208+rand(63),cy=28+rand(10);
  let art='<svg class="field-scene" viewBox="0 0 320 94" aria-hidden="true" shape-rendering="crispEdges">';
  dot('#060d21',0,0,320,94);
  art+=flush();
  if(space){
    art+=dust(seed,320,94,['#0e1531','#1a2349','#272c5b','#493568','#874761','#d07b69','#ffbb8b']);
  }else{
    for(let i=0;i<5;i++){
      const y=[0,16,32,43,52][i];
      dot(palette[i],0,y,320,94-y);
      for(let j=0;j<28;j++)dot(palette[i],rand(320),y-rand(5),6+rand(42));
    }
    art+=flush();
  }
  art+=stars(seed,320,space?94:38);
  const r=kind==='gas'?86:space?26:16+rand(11);
  const p=systemById[g.port],rings=space?giant(p):seed%3===1;
  if(rings)art+=ring(cx,cy,r+24,false);
  art+=globe(cx,cy,r,seed,rings?'giant':space?'ocean':'moon',spheres[space?orbitTone(p,portStyle(p)):ice?1:0]);
  if(rings)art+=ring(cx,cy,r+24,true);
  if(kind==='gas'){
    for(let i=0;i<110;i++){
      const x=rand(320),y=85-x*.135+rand(10);
      dot(palette[2+rand(4)],x,y,1+rand(6));
    }
    art+=flush();
    for(let i=0;i<15;i++){
      const x=rand(320),y=85-Math.floor(x*.135)+rand(9),h=2+rand(6);
      for(let k=-h;k<=h;k++){
        const w=Math.floor((h-Math.abs(k))*.8)+2;
        dot(palette[k<0?4:2],x-w,y+k,w*2);
        dot(palette[k<0?5:3],x-w,y+k,w);
      }
    }
  }else if(space){
    // A receding stream of ice boulders or broken ore-bearing rock.
    for(let i=0;i<111;i++){
      const x=rand(320),y=55+(x-150)*.18+rand(24)-12;
      dot(palette[2+rand(4)],x,y,1+rand(3),1+rand(2));
    }
    art+=flush();
    for(let i=0;i<22;i++){
      const x=rand(320),y=Math.round(55+(x-150)*.18)+rand(24)-12;
      art+=rock(x,y,2+rand(6),seed+i);
    }
    art+=rock(20,78,31,seed)+rock(295,92,27,seed+1)+rock(168,72,15,seed+4);
    for(let i=0;i<23;i++)dot(palette[4+rand(2)],151+rand(16),63+rand(9),1+rand(4),2);
  }else{
    // Layered horizon with lit faces, broken ledges and foreground scree.
    for(let layer=0;layer<3;layer++){
      const phase=rand(90),step=layer===2?2:1;
      let noise=0;
      for(let x=0;x<320;x+=step){
        const u=x+phase;
        noise=noise*.87+rand(5)-2;
        const h=layer===2?7:21;
        const y=Math.round(54+layer*14+noise*.65-h*Math.abs(Math.cos(u/29))*(.75+.24*Math.sin(u/8))+
          5*Math.sin(u/15)+3*Math.cos(u/6));
        const face=Math.sin(u/4)+Math.sin(u/14)>.4;
        dot(palette[2-layer],x,y,step,95-y);
        dot(palette[3-layer],x,y,step,face?5+rand(11):rand(4));
        dot(palette[face?5:4],x,y,step,face?1+rand(3):rand(2));
      }
      art+=flush();
      if(layer===1){
        dot(palette[2],0,67,320,27);
        for(let j=0;j<153;j++)dot(palette[1+rand(4)],rand(320),67+rand(19),3+rand(21));
        art+=flush();
      }
    }
    for(let j=0;j<34;j++){
      const x=rand(320),y=89+rand(6),h=2+rand(7);
      dot(palette[1],x,y-h,4,h);
      dot(palette[3],x,y-h,2,h-1);
      dot(palette[4],x,y-h,3);
    }
  }
  art+=flush();
  // Twin-boom survey launch and a scanning beam.
  art+='<path fill="#64fffa" opacity=".25" d="M90 39L155 68H181Z"/>'+
    '<g transform="translate(85 34)"><path fill="#090f25" d="M-21 -10h15v3H9v3h7v4h6v6H9v4h-20v-3h-10z"/>'+
    '<path fill="#9daed0" d="M-19 -8h11v5h-11zM-18 2h24v6h-17v-3h-7zM-7 -5H8v3h6v4H-7z"/>'+
    '<path fill="#fef7d2" d="M-18 -8h9v2h-9zM-6 -5H7v2H-6zM-15 2H6v2h-21z"/>'+
    '<path fill="#fe833b" d="M-20 -6h5v3h-5zM-14 4h6v3h-6zM2 -3h3v5H2z"/>'+
    '<path fill="#65ffff" d="M-32 -6h11v2h-11zM-26 3h7v2h-7zM7 -2h6v3H7zM15 2h5v2h-5z"/></g></svg>';
  if(fieldFrames.size>=15)fieldFrames.delete(fieldFrames.keys().next().value);
  fieldFrames.set(seed,art);
  return art;
}
