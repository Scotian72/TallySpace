// Original 24px equipment miniatures. These are live layers, not decals on a flat ship.
import { COMPONENTS } from '../data/shipyard.js';
const voidBlue='#0b1424', shadow='#23314b', slate='#425877',steel='#829ab0', silver='#c7dae0',bone='#fff1ce';
const cyan='#57deff',amber='#ffbc53',rust='#bb5836',red='#f46646',mint='#75e1a6',violet='#caa2fc';
const sections={bridge:cyan,reactor:amber,drive:cyan,hold:amber,armor:silver,sensors:mint,hardpoints:red,mission:violet,quarters:mint};
function sprite(slot,id) {
  const m=Array(24*24).fill(null);
  const group=Object.keys(COMPONENTS[slot].options);
  const n=group.indexOf(id);
  const color=sections[slot];
  function rect(x,y,w,h,c) {
    for(let j=Math.max(0,y);j<Math.min(y+h,24);j++)for(let i=Math.max(0,x);i<Math.min(x+w,24);i++)m[j*24+i]=c;
  }
  function tile(x,y,w,h,c=slate) {
    rect(x,y,w,h,voidBlue);rect(x+1,y+1,w-2,h-2,shadow);
    rect(x+1,y+1,w-3,h-3,c);
    rect(x+2,y+1,w-4,1,silver);rect(x+1,y+2,1,h-4,steel);
  }
  function ring(x,y,r,c) {
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=r*(r+1))rect(x+i,y+j,1,1,c);
  }
  function port(x,y,r,c){
    ring(x,y,r,voidBlue);ring(x-1,y-1,r-1,steel);ring(x,y,r-1,slate);
    ring(x,y,r-2,voidBlue);ring(x,y,r-3,c);rect(x-1,y-1,2,2,bone);
  }
  function cross(x,y,c){
    rect(x-1,y-4,3,9,c);rect(x-4,y-1,9,3,c);
  }
  function fin(x,y,h,c){rect(x,y,2,h,shadow);rect(x,y,1,h-1,c);}
  const banks=(n,y,c)=>{for(let i=0;i<n;i++)rect(12-n*2+i*4,y,3,2,c);};
  const diagonal=(x,y,len,c,dir=1)=>{for(let i=0;i<len;i++)rect(x+i,y+i*dir,2,1,c);};
  tile(2,4,20,16);
  tile(5,2,14,20,shadow);
  if(slot==='bridge'){
    tile(4,5,16,14,[steel,amber,slate,mint,silver][n]);
    tile(7,6,11,12);
    rect(9,8,7,7,voidBlue);
    if(n===2){
      tile(9,4,11,16,steel);rect(15,7,2,9,shadow);rect(16,9,1,6,cyan);
      for(const y of [7,11,15])rect(6,y,6,2,slate);
    }else if(n===3){
      ring(11,11,5,voidBlue);ring(11,11,4,'#275469');
      diagonal(9,12,5,mint,-1);rect(12,10,1,1,bone);rect(9,13,2,1,amber);
    }else{
      for(let i=0;i<3;i++)rect(14,8+i*3,3,2,cyan);
      if(n===1){for(const x of [4,18])fin(x,6,12,amber);rect(10,9,2,4,bone);}
      if(n===4){for(let i=0;i<3;i++)rect(3,7+i*4,8-i*2,2,amber);rect(1,11,6,1,silver);}
    }
  } else if(slot==='reactor'){
    for(let j=4;j<=18;j+=4)rect(2,j,20,2,steel);
    if(id==='auxiliary'){
      port(7,11,6,amber);port(16,12,6,cyan);
    }else{
      port(12,12,[6,9,6,10][n],n===0?mint:n===3?red:amber);
      if(n!==0){ring(12,12,4,rust);ring(12,12,3,amber);ring(12,12,1,bone);}
      if(n===3){for(let y=3;y<=18;y+=4){rect(2,y,2,3,red);rect(20,y,2,3,red);}}
    }
  } else if(slot==='drive'){
    const nozzle=(y,h,c,t)=>{
      tile(t,y,22-t,h,slate);rect(t,y+1,4,h-2,shadow);
      rect(t,y+1,2,h-2,c);rect(t-2,y+2,3,h-4,bone);
      for(let k=6;k<13;k+=2)fin(k,y+1,h-2,steel);
      rect(14,y+1,3,h-2,c);
    };
    if(n===0)nozzle(6,12,mint,3);
    if(n===1||n===4){nozzle(3,9,n===1?cyan:violet,3);nozzle(12,9,n===1?cyan:violet,3);}
    if(n===2){for(const k of [3,9,15])nozzle(k,6,amber,k===9?2:4);}
    if(n===3){nozzle(3,7,red,4);nozzle(9,12,amber,3);}
    if(n===5){nozzle(3,18,cyan,5);nozzle(7,10,mint,2);}
  } else if(slot==='hold'){
    const cargo=[silver,amber,cyan,mint,'#fb8bab','#6684ee','#a6c955',rust,'#b18a6c',amber,cyan,mint][n];
    if(id==='bonded'){
      tile(3,3,18,18,steel);tile(6,6,12,12,slate);
      port(12,12,5,amber);rect(3,5,2,5,mint);rect(3,14,2,5,mint);
      rect(16,14,5,7,voidBlue);rect(17,15,3,4,amber);
    }else if(id==='baffled'){
      for(let j=0;j<3;j++){tile(2,2+7*j,20,6,slate);rect(4,4+7*j,12,2,voidBlue);rect(16,4+7*j,3,2,violet);}
      diagonal(6,5,6,violet);diagonal(6,18,6,violet,-1);
    }else if(n===4||n===6||n===8){
      for(let j=0;j<3;j++){
        tile(3,j*6+3,18,6,steel);rect(5,j*6+5,13,2,voidBlue);
        if(n===6)banks(3,5+6*j,amber);
      }
      if(n===4){diagonal(4,5,14,rust);diagonal(4,18,14,amber,-1);}
      if(n===8){fin(6,3,19,mint);fin(16,3,19,mint);}
    }else if(n===5){
      for(let x=5;x<=19;x+=7)for(let y=7;y<=17;y+=9)port(x,y,4,cargo);
    }else{
      const cols=n===1?3:2;
      for(let i=0;i<cols;i++)for(let j=0;j<2;j++){
        const w=18/cols,x=3+i*w,y=3+j*9;
        tile(x,y,w,9,cargo);fin(x+3,y+2,5,slate);
      }
      if(n===2||n===7){tile(6,6,13,13,n===2?silver:shadow);cross(12,12,n===2?red:cyan);}
      if(n===3){banks(4,6,cyan);banks(4,15,cyan);}
    }
  } else if(slot==='armor'){
    const plate=[steel,silver,'#637990',steel,'#5a8ba8',rust,'#7c889e','#d79561'][n];
    for(let y=3;y<20;y+=n===0?12:6)tile(3,y,18,7,plate);
    if(n===2){tile(6,3,12,18,slate);rect(8,6,7,12,steel);}
    if(n===3){for(const j of [4,10,16])rect(3,j,18,2,voidBlue);}
    if(n===4){for(const t of [0,6,12])diagonal(9,5+t,5,cyan,-1);rect(10,7,5,1,cyan);rect(10,13,5,1,cyan);}
    if(n===5){fin(6,2,21,amber);fin(17,2,21,amber);rect(9,11,6,2,bone);}
    if(n===6){for(let y=4;y<=16;y+=4)for(let x=4;x<=14;x+=5)rect(x,y,4,3,(x+y)%2?steel:silver);}
    if(n===7){for(let i=3;i<=15;i+=5)diagonal(i,7,5,shadow,-1);rect(4,13,15,2,rust);}
  } else if(slot==='sensors'){
    const dish=(x,y,r,c)=>{
      ring(x,y,r,voidBlue);ring(x,y,r-1,silver);ring(x+1,y,r-2,steel);
      ring(x+2,y,r-3,shadow);rect(x-1,y-1,r+4,2,c);rect(x+r,y-2,2,4,bone);
    };
    if(n===0){port(10,12,6,mint);rect(13,11,10,2,steel);}
    if(n===1) dish(10,12,9,cyan);
    if(n===2)for(let k=0;k<4;k++){rect(3+k*2,4+4*k,14,2,silver);rect(17+k*2,4+4*k,1,2,mint);}
    if(n===3){dish(9,6,6,mint);dish(13,17,6,cyan);}
    if(n===4){for(let y=5;y<20;y+=6)port(y,y,5,amber);}
    if(n===5){for(const x of [5,10,15]){fin(x,2,20,steel);rect(x,3,3,3,mint);rect(x,17,3,3,amber);}}
    if(n===6){dish(10,12,9,amber);cross(9,12,red);}
  } else if(slot==='hardpoints'){
    if(n===0){tile(3,4,18,16,shadow);for(let j=4;j<=17;j+=3)fin(j,6,12,slate);}
    else if(n===4||n===6||n===8){
      const count=n===6?3:2;
      for(let j=0;j<count;j++)for(let i=0;i<3;i++)port(6+i*6,(count===3?6:9)+j*6,3,n===8?violet:red);
      if(n===8)banks(4,4,cyan);
    } else {
      const rails=n===3||n===5;
      port(9,12,n===1||n===5?7:9,red);
      const list=n===1||n===5?[11]:n===7?[6,10,14,18]:[8,14];
      for(const y of list){
        const x=rails?6:10;
        rect(x,y-1,24-x,5,voidBlue);rect(x,y,23-x,3,steel);
        rect(x,y,23-x,1,silver);rect(20,y,2,3,rails?cyan:n===9?amber:slate);
        if(rails)rect(x+2,y+1,12,1,cyan);
      }
      if(n===9)fin(5,5,15,amber);
    }
  } else if(slot==='mission'){
    if(n===0){tile(4,4,16,16,shadow);diagonal(6,6,12,slate);diagonal(6,17,12,steel,-1);}
    if(n===1)for(const j of [4,10,16]){tile(4,j,14,5);rect(6,j+2,9,1,mint);rect(17,j+1,3,3,silver);}
    if(n===2){for(const x of [5,10,15]){tile(x,4,5,15);rect(x+1,8,3,9,x===10?violet:cyan);}}
    if(n===3)for(const j of [6,16]){diagonal(6,j-3,7,silver);diagonal(6,j+3,7,silver,-1);rect(11,j-1,8,3,mint);}
    if(n===4||n===5){
      if(n===5){port(8,7,6,amber);port(8,17,6,amber);}else port(10,12,8,amber);
      rect(13,11,10,2,bone);rect(20,9,3,6,rust);
    }
    if(n===6){port(7,12,5,violet);for(let i=0;i<3;i++){diagonal(8+3*i,9-i*2,4+i*2,violet);diagonal(8+3*i,15+i*2,4+i*2,violet,-1);}}
    if(n===7){tile(3,4,18,16,silver);cross(12,12,red);}
    if(n===8){tile(1,5,22,14,shadow);for(const y of [7,16])rect(3,y,17,1,amber);banks(4,11,bone);}
  } else {
    tile(2,3,20,18,n===3?steel:slate);
    for(let y=5;y<18;y+=n===0?4:6) banks(n===2?2:4,y,n===2?amber:mint);
    if(n===3)for(let x=6;x<=16;x+=5)fin(x,4,16,violet);
  }
  return pixels(m);
}

function pixels(m) {
  const byColor = new Map();
  for(let y=0;y<24;y++)for(let x=0;x<24;){
    const key=m[y*24+x];let w=1;
    while(x+w<24 && m[y*24+x+w]===key)w++;
    if(key)byColor.set(key,(byColor.get(key)??'')+'M'+x+' '+y+'h'+w+'v1h-'+w+'Z');
    x+=w;
  }
  return [...byColor].map(([fill,d])=>'<path fill="'+fill+'" d="'+d+'"/>').join('');
}
// Retrofit modules share the socket language of the fitted systems. These
// specialist tools have their own housings, independent of the base part.
export function specialistIcon(id){
  const m=Array(576).fill(null);
  const box=(x,y,w,h,c)=>{
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)m[j*24+i]=c;
  };
  const rack=(x,y,w,h,c)=>{
    box(x,y,w,h,voidBlue);box(x+1,y+1,w-2,h-2,slate);box(x+2,y+2,w-4,h-4,c);
    box(x+1,y+2,1,h-4,steel);box(x+2,y+1,w-4,1,silver);
  };
  const cross=(x,y,c)=>{box(x+2,y,2,6,c);box(x,y+2,6,2,c);};
  if(id==='extended-tanks'){
    for(const x of [2,12]){
      rack(x,3,10,18,slate);box(x+2,6,6,12,steel);box(x+3,6,2,12,silver);
      for(const y of [7,15])box(x+1,y,8,2,amber);
      box(x+3,2,4,2,shadow);box(x+4,2,2,1,steel);
    }
  }else if(id==='tidewatch-aid-locker'){
    rack(3,2,18,20,shadow);rack(5,4,14,10,silver);cross(9,6,red);
    for(const x of [6,10,14]){box(x,15,3,4,mint);box(x,15,3,1,silver);}
  }else if(id==='tidewatch-relief-suite'){
    rack(1,3,22,18,shadow);
    for(const x of [3,16]){rack(x,5,5,14,cyan);box(x+1,14,3,3,steel);}
    cross(9,6,mint);box(9,14,6,3,silver);box(10,15,3,1,red);
  }else if(id==='truce-medical-rack'){
    rack(2,3,20,18,shadow);
    for(const y of [6,13]){
      box(5,y,14,5,silver);box(6,y+1,3,3,steel);box(11,y,2,5,red);
    }
  }else if(id==='mining-rig'){
    rack(1,5,12,14,slate);
    for(const x of [4,7,10])box(x,6,1,12,amber);
    for(let x=13;x<23;x++){
      const n=Math.ceil((23-x)/2);
      box(x,12-n,1,n*2,x%3===0?slate:silver);
    }
  }else if(id==='keel-salvage-clamps'){
    rack(2,7,8,10,steel);
    for(const y of [4,16]){
      rack(6,y,15,5,amber);box(17,y+1,5,3,amber);
    }
    box(19,7,3,3,rust);box(19,14,3,3,rust);
  }else if(id==='far-bridge-service-spares'||id==='vane-pressure-spares'){
    const gas=id.startsWith('vane');
    rack(2,4,20,16,shadow);
    for(const x of [5,10,15]){
      rack(x,6,5,12,gas?cyan:amber);
      box(x+1,gas?14:9,3,2,steel);
    }
  }else if(['mixed-habitat','silkSeal','dewTrap','tideScope','microJaw','latchFrame'].includes(id)){
    const n=['mixed-habitat','silkSeal','dewTrap','tideScope','microJaw','latchFrame'].indexOf(id);
    const c=[cyan,red,mint,violet,amber,rust][n];
    rack(2,4,20,17,slate);rack(5,6,14,12,shadow);
    for(let i=0;i<3;i++){const h=4+(n+i)%4;box(7+i*4,16-h,2,h,c);box(7+i*4,15-h,2,1,silver)}
    box(4,3,16,2,c);box(15,19,4,1,bone);
  }else return '';
  return '<svg class="fit-icon" aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges">'+pixels(m)+'</svg>';
}

const parts=new Map();
export function partPixel(slot,id) {
  if (!Object.hasOwn(COMPONENTS,slot) || !Object.hasOwn(COMPONENTS[slot].options,id)) return '';
  const key=slot+'/'+id;
  if(!parts.has(key))parts.set(key,sprite(slot,id));
  return parts.get(key);
}
export function partIcon(slot,id) {
  return '<svg class="fit-icon" aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges">'+partPixel(slot,id)+'</svg>';
}
