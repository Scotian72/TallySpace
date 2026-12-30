// Twelve hand-drawn 144×52 deck vignettes. Integer grid at all zoom levels.
// Each scene is compiled once, including its light and shadow passes.
const scenes=new Map();
const copper=['#ffdf94','#fba653','#ae4e37','#552d34'];
const ice=['#bce6ff','#7ab6db','#426a97','#203558'];
const mint=['#b7f9de','#62d9c0','#228688','#144155'];
const steel=['#cbdce1','#879bb0','#475a73','#24324d'];
const coral=['#ffc89a','#f47d69','#ae4151','#4c2540'];
const lilac=['#e2d0ff','#b192f6','#715299','#372e61'];
const black='#07101f',dark='#101932',white='#ffedae';
export const stations={
  market:['Quayside',copper,'cargo goods buy sell store smuggling agreements trade'],
  contracts:['Dispatch office',mint,'jobs work missions board employer contract centre'],
  crew:['Mess deck',mint,'team roster hire hiring training pay request academy people recruit'],
  finances:['The Forge',copper,'debt loan credit default wage bank cash finance'],
  fleet:['Flight control',ice,'orders group command ships assign recovery rescue'],
  headquarters:['Operations',lilac,'hq staff dispatch colony outpost station governor industry'],
  log:['Signal archive',mint,'history record diary events transmissions messages'],
  reach:['Chart room',ice,'regions faction company atlas territory politics diplomacy'],
  ship:['Engineering',coral,'repair refit module armour fuel system hangar supply'],
  shipyard:['Construction bay',copper,'build design buy sell hull carrier tug yards'],
  freight:['Freight office',coral,'hauling routes circuits supply shipping lane'],
  assets:['Registry',lilac,'profile vessels list property equipment']
};
export function deckScene(id){
  if(!Object.hasOwn(stations,id))return '';
  if(scenes.has(id))return scenes.get(id);
  const [,t]=stations[id];
  const layers=[];
  const rect=(x,y,w,h,c)=>layers.push(`<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`);
  const dot=(x,y,c)=>rect(x,y,1,1,c);
  function round(x,y,r,c){
    for(let j=-r;j<=r;j++){
      const w=Math.floor(Math.sqrt(r*r-j*j));
      rect(x-w,y+j,w*2+1,1,c);
    }
  }
  function panel(x,y,w,h,p=steel){
    rect(x-1,y-1,w+2,h+2,black);rect(x,y,w,h,p[3]);
    rect(x,y,w-1,h-2,p[2]);rect(x,y,w-2,1,p[1]);
    rect(x,y,1,h-2,p[1]);rect(x+1,y+1,Math.max(1,w-4),1,p[2]);
  }
  function lights(x,y,n){
    for(let k=0;k<n;k++)rect(x+3*k,y,2,1,[copper[0],mint[1],ice[3],coral[1]][k%4]);
  }
  function planet(x,y,r,p){
    round(x,y,r,p[3]);
    for(let j=1-r;j<r;j++){
      const span=Math.floor(Math.sqrt(r*r-j*j));
      const w=Math.floor(span*1.6);
      rect(x-span,y,w,1,p[(j+r)%6<2?1:2]);
      rect(x-span,y,Math.max(1,w>>3),1,p[0]);
      if(w>8&&(j+r)%5===0)rect(x-span+3,y,w-6,1,p[0]);
    }
  }
  function crate(x,y,p){
    panel(x,y,19,12,p);rect(x+2,y+2,14,7,p[3]);
    for(let k=0;k<5;k++)rect(x+2+3*k,y+3,2,6,p[2]);
    rect(x+2,y+3,5,3,steel[0]);rect(x+3,y+4,3,1,steel[2]);rect(x+12,y+8,4,1,p[0]);
  }
  function display(x,y,w,h,p=t){
    panel(x,y,w,h);
    rect(x+2,y+2,w-5,h-5,black);
    rect(x+3,y+3,w-7,h-7,p[3]);
    for(let j=4;j<h-4;j+=3)rect(x+4,y+j,Math.min(w-9,3+j*7%(w-8)),1,p[j%3]);
    lights(x+3,y+h-2,3);
  }
  function crew(x,y,p,flip=1,skin=copper){
    const block=(dx,dy,w,h,c)=>rect(x+(flip===1?dx:10-dx-w),y+dy,w,h,c);
    block(2,0,7,10,black);block(1,1,9,6,black);block(2,1,7,6,skin[2]);
    block(4,2,5,5,skin[1]);block(5,6,3,2,skin[1]);block(9,4,1,2,skin[0]);
    block(7,4,1,1,black);block(3,0,5,2,p[3]);block(1,2,5,2,p[3]);block(3,0,5,1,p[1]);
    block(2,3,2,3,steel[2]);block(2,3,1,2,steel[0]);block(3,6,4,1,steel[3]);
    block(1,8,8,8,black);block(0,10,11,9,black);block(1,10,9,7,p[2]);
    block(2,9,6,4,p[1]);block(4,9,4,1,p[0]);block(6,10,2,7,p[3]);
    block(1,11,4,6,p[2]);block(1,11,4,1,p[0]);block(2,13,2,1,p[1]);
    block(4,15,7,2,p[1]);block(10,15,2,2,skin[1]);block(1,18,8,5,steel[3]);
  }
  function ship(x,y,p,large=false){
    rect(x-8,y+2,10,6,ice[3]);rect(x-6,y+3,10,4,ice[1]);rect(x-3,y+4,6,2,mint[0]);
    rect(x,y+1,6,8,black);rect(x+1,y+1,4,7,steel[2]);rect(x+2,y,3,1,steel[0]);
    rect(x+4,y-1,15,11,black);rect(x+3,y+2,27,6,black);rect(x+28,y+3,4,3,black);
    rect(x+5,y,12,8,p[2]);rect(x+5,y,10,1,p[0]);
    rect(x+4,y+2,23,4,p[1]);rect(x+5,y+2,16,1,p[0]);rect(x+5,y+6,23,1,p[3]);
    rect(x+24,y+3,7,2,steel[1]);rect(x+19,y+3,5,2,black);rect(x+21,y+3,3,1,mint[0]);
    for(let i=0;i<3;i++)rect(x+6+i*4,y+1,2,7,steel[3]);dot(x+5,y+8,coral[1]);
    if(large){rect(x+8,y-4,10,3,steel[2]);rect(x+10,y-6,4,3,steel[0]);rect(x+11,y-10,1,4,steel[1]);dot(x+11,y-11,coral[0]);}
  }
  function consoleRow(x,y,w){
    panel(x,y,w,10);rect(x+2,y+2,w-4,5,dark);
    lights(x+4,y+3,Math.floor((w-10)/3));rect(x+4,y+5,w-10,1,steel[3]);
  }
  function beam(x){
    rect(x,0,7,52,black);rect(x+1,0,4,52,steel[3]);rect(x+1,0,1,50,steel[2]);
    for(let j=0;j<52;j+=12){rect(x,j,6,3,steel[2]);dot(x+1,j,steel[0]);rect(x+4,j+5,1,4,t[1]);}
  }
  rect(0,0,144,52,black);
  for(let i=0;i<4;i++)rect(0,12*i,144,12,['#0b1328','#0f1a32','#14233d','#1c3550'][i]);
  for(let j=0;j<74;j++)dot((73*j+j*j*11)%143,(17*j+j*j*5)%41,[ice[2],steel[1],ice[0]][j%3]);
  rect(0,42,144,10,black);rect(0,42,144,1,steel[2]);
  switch(id){
    case 'market':
      planet(107,34,20,ice);rect(0,4,144,3,steel[2]);rect(0,6,144,1,black);
      panel(43,2,28,8,copper);rect(48,8,1,11,steel[0]);rect(64,8,1,11,steel[0]);
      crate(47,19,copper);rect(45,17,23,2,steel[1]);
      for(let i=0;i<3;i++)crate(9+21*i,32,[ice,steel,mint][i]);
      crate(13,18,coral);crate(114,33,lilac);crew(82,24,copper);consoleRow(94,40,20);break;
    case 'contracts':
      planet(116,28,17,lilac);ship(85,12,copper);
      display(10,6,42,29);display(54,6,21,20,ice);
      crew(66,23,copper);consoleRow(8,37,85);
      rect(25,35,18,8,steel[0]);rect(28,37,12,1,steel[2]);rect(28,39,7,1,steel[2]);
      crew(108,32,mint,-1);break;
    case 'crew':
      planet(74,28,15,ice);panel(8,5,29,39);panel(108,5,28,39);
      for(const x of [11,24,111,124]){panel(x,8,9,30,ice);lights(x+1,11,2);rect(x+4,18,2,6,steel[3]);}
      crew(43,20,mint);crew(90,21,coral,-1);panel(54,37,36,5,copper);
      rect(59,42,3,8,steel[2]);rect(83,42,3,8,steel[2]);
      for(const x of [58,79]){rect(x,32,5,5,steel[0]);rect(x+1,31,3,1,copper[3]);dot(x+2,29,steel[1]);}
      crew(18,32,ice);break;
    case 'finances':
      panel(10,3,57,44);round(38,25,20,black);round(38,25,18,steel[1]);round(38,25,16,steel[3]);round(38,25,14,steel[2]);
      for(let x of [20,48])for(let y of [14,30])panel(x,y,7,5);
      round(38,25,10,copper[2]);round(38,25,8,copper[1]);rect(33,20,11,3,white);rect(37,21,3,10,white);
      display(75,6,49,23,mint);
      for(let k=0;k<4;k++)for(let i=0;i<[4,7,3,5][k];i++){rect(73+k*14,42-2*i,12,2,copper[2]);rect(74+k*14,42-2*i,10,1,copper[0]);}break;
    case 'fleet':
      planet(19,39,23,coral);ship(49,6,ice);ship(51,33,ice);ship(89,20,copper,true);
      for(let i=0;i<4;i++){rect(83+i*3,8+i*2,2,1,mint[1]);rect(83+i*3,37-i*2,2,1,mint[1]);}break;
    case 'headquarters':
      for(const x of [11,106])display(x,5,25,17,ice);
      planet(73,18,13,lilac);
      for(let j=1;j<5;j++){rect(71-j*4,27+2*j,8*j,1,lilac[2]);}
      crew(36,20,ice);crew(96,21,copper,-1);consoleRow(47,37,49);crew(66,34,steel);break;
    case 'log':
      display(36,4,66,33);
      rect(40,8,58,24,black);
      for(let j=0;j<55;j++){
        const h=Math.floor(Math.abs(Math.sin(j*.97)*Math.cos(j*.13))*10);
        rect(41+j,20-h,1,1+2*h,mint[h>5?0:1]);
      }
      for(const x of [11,106]){panel(x,9,21,35);for(const y of [12,18,24,30,36]){rect(x+2,y,16,4,black);lights(x+3,y+1,4);}}
      consoleRow(35,39,68);break;
    case 'reach':
      planet(31,27,18,ice);planet(112,14,11,copper);planet(87,38,8,mint);
      for(let j=0;j<17;j++)rect(46+j*3,20-Math.floor(j/4),2,1,white);
      for(let j=0;j<9;j++)rect(93+j*2,33-j*2,1,1,white);
      ship(55,14,steel);break;
    case 'ship':
      for(let i=0;i<4;i++){
        const y=7+i*9;
        rect(0,y,144,6,black);rect(0,y+1,144,4,steel[2]);rect(0,y+1,144,1,steel[0]);
        for(let x=11;x<144;x+=21)rect(x,y,4,6,copper[2]);
      }
      for(const r of [21,18,15,12,9,7,5,3])round(72,25,r,({21:black,18:steel[1],15:steel[3],12:coral[2],9:coral[1],7:copper[1],5:copper[0],3:white})[r]);
      display(10,14,26,20);crew(97,24,copper,-1);consoleRow(110,37,24);break;
    case 'shipyard':
      planet(113,26,17,mint);
      for(const x of [21,76]){rect(x,4,6,37,steel[2]);rect(x,5,2,35,steel[1]);rect(x-3,19,12,4,copper[2]);}
      panel(10,3,91,5,copper);panel(10,37,91,5);
      ship(39,20,steel,true);rect(46,8,2,8,steel[0]);rect(59,27,1,10,steel[0]);
      for(let j=0;j<18;j++)dot(69+j*7%11,25+j*5%10,copper[j%2]);
      crew(94,27,coral,-1);crate(110,36,copper);break;
    case 'freight':
      planet(53,15,13,ice);ship(91,25,copper,true);
      rect(11,31,95,8,steel[2]);rect(11,31,95,2,steel[1]);
      for(let i=0;i<4;i++)crate(12+20*i,20,[coral,copper,steel,ice][i]);
      lights(14,36,24);rect(10,35,3,2,mint[1]);break;
    case 'assets':
      planet(57,37,18,lilac);ship(75,9,ice);
      display(11,8,23,35);display(81,25,47,21,mint);crew(52,24,copper);
      consoleRow(13,41,60);crate(104,35,steel);break;
  }
  beam(0);beam(137);
  rect(0,0,144,2,black);rect(0,49,144,3,black);
  for(const x of [15,118])rect(x,2,10,1,t[1]);
  const svg='<svg class="deck-scene" viewBox="0 0 144 52" shape-rendering="crispEdges" aria-hidden="true">'+layers.join('')+'</svg>';
  scenes.set(id,svg);
  return svg;
}

// Resolve destinations against the current DOM, never a stale saved selector.
// A heading in a closed disclosure must open its parents before focusing it.
const destinations=new WeakMap();
export function jumpSection(control){
  const target=destinations.get(control)?.[Number(control.value)];
  if(control.value===''||!target?.isConnected)return;
  control.value='';
  for(let e=target;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;
  const anchor=target.tagName==='DETAILS'?target.querySelector('summary'):target;
  if(!anchor)return;
  if(!anchor.hasAttribute('tabindex'))anchor.tabIndex=-1;
  anchor.focus({preventScroll:true});
  anchor.scrollIntoView({block:'start'});
}
export function mountDeck(root,id,s){
  if(!root?.querySelectorAll||!Object.hasOwn(stations,id)||typeof document==='undefined'||typeof document.createElement!=='function')return;
  root.querySelector('.deck-mast')?.remove();
  const [label,t]=stations[id];
  const line=document.createElement('div');
  line.className='deck-mast';
  line.style.setProperty('--deck-tint',t[0]);
  line.innerHTML=deckScene(id)+'<div><strong></strong><span></span></div>';
  line.querySelector('strong').textContent=label;
  line.querySelector('span').textContent=s.ship.name+' · Day '+s.day;
  const targets=[],names=new Set(),control=document.createElement('select');
  control.setAttribute('aria-label','Jump to a section');
  control.dataset.action='section-jump';
  const option=(label,value)=>{
    const opt=document.createElement('option');
    opt.textContent=label;opt.value=value;control.append(opt);
  };
  option('Jump to…','');
  for(const item of root.querySelectorAll('h2,h3,details:not(details details)>summary')){
    if(item.closest('.former-file,[hidden],dialog,[aria-hidden="true"]'))continue;
    const name=item.textContent.trim().replace(/\s+/g,' ').replace(/^[▸▾◆]+\s*/,'');
    if(!name||names.has(name)||name.length>160)continue;
    names.add(name);
    option(name.length>66?name.slice(0,65)+'…':name,String(targets.length));
    targets.push(item.tagName==='SUMMARY'?item.parentElement:item);
  }
  if(targets.length>=2){
    destinations.set(control,targets);
    line.lastElementChild.append(control);
  }
  root.prepend(line);
}
