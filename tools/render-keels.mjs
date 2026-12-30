// TallySpace ship miniature workshop. No third-party assets, packages or GPU needed.
// Node tools/render-keels.mjs [output.mjs] [samples] builds the offline sprite bank.
// Coordinates are native art pixels. Shadows, reflected light and engine spill are baked.
import { deflateSync } from 'node:zlib';
import fs from 'node:fs';
import { KEELS, mountPoints } from '../src/data/drydock.js';
const W=256,H=132,N=W*H;
const profiles = {
  // x/half-beam pairs running from the engines to the bow. Extra bodies sit on a separate keel.
  light:   [19,12,29,21,48,21,56,32,82,32,104,18,116,15,122,29,144,29,156,18,197,15,221,9,237,1],
  medium:  [15,17,31,26,57,23,67,33,94,33,110,19,128,19,138,30,163,30,183,21,211,19,231,9,231,4],
  heavy:   [14,21,33,31,48,31,53,24,64,24,64,35,170,35,182,26,211,26,230,19,230,10],
  ferry:   [23,13,34,19,51,17,66,25,79,32,145,32,176,27,199,21,219,15,226,7],
  tender:  [13,18,34,21,57,20,61,33,94,33,105,11,126,11,140,33,164,33,178,17,219,17,236,10],
  flight:  [14,19,30,29,56,26,66,36,87,36,94,22,144,22,152,36,179,36,190,21,213,18,238,6],
  petrel:  [13,15,24,21,50,21,69,32,101,32,116,23,130,24,143,34,168,34,188,20,213,20,234,10,240,4],
  cruiser: [12,20,21,26,48,29,61,33,87,33,108,24,140,22,158,32,182,32,201,22,224,19,243,7],
  line:    [10,25,20,30,54,31,61,36,104,36,113,28,133,28,151,36,186,36,194,27,214,27,243,21,246,10],
  charter: [14,23,27,31,75,31,82,38,111,38,136,26,146,34,174,34,194,28,226,18,242,8],
  carrier: [11,17,24,23,33,23,58,35,92,35,98,26,133,26,141,36,174,36,190,23,218,23,243,12],
  bulk:    [12,22,25,30,40,30,40,36,173,36,184,23,225,23,234,19,234,10],
  packet:  [24,15,35,26,60,27,73,32,138,32,158,19,187,19,224,10,228,4],
  relief:  [15,16,27,22,66,22,82,31,167,31,180,22,213,22,230,15,235,7],
  picket:  [16,10,19,23,44,23,60,32,90,32,104,16,125,31,151,31,158,15,199,13,219,9,237,2],
  tractor: [30,18,46,27,67,27,77,34,100,34,105,19,134,19,140,35,170,35,180,20,203,20,211,13],
  sprat: [16,11,24,22,48,22,61,30,89,30,106,14,117,14,129,30,155,30,162,18,205,13,231,3],
  lantern:[12,14,28,28,55,28,70,36,96,36,110,17,137,17,150,33,178,33,197,21,218,20,232,12,232,6],
  leeguard:[16,14,23,25,60,32,84,32,101,26,111,19,132,19,147,31,169,31,190,24,216,17,234,9]
};
const ink='101825',jet='68d6fc',glass='8ce2ee',dark='303e51',mid='60758a',metal='8ca2ad',white='ced9d7',copper='bd7245';
function image(frame) {
  const z=new Float32Array(N), mat=new Uint32Array(N), glow=new Uint8Array(N);
  const [a,b,offset,d,r,h,c,s,paint]=KEELS[frame]??[0,0,0,0,0,0,0,0,frame==='flint'?'ff5e36':'ffba42'];
  let seed=8713+Object.keys(KEELS).indexOf(frame)*98073;
  function dice(n) { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296); }
  function point(x,y,v,col,lamp=0){
    if (x<0||x>=W||y<0||y>=H) return;
    const p=y*W+x;
    z[p]=v;mat[p]=parseInt(col,16);glow[p]=lamp;
  }
  function box(x,y,w,t,v,col,lamp=0){
    for(let i=x;i<x+w;i++) for(let j=y;j<y+t;j++) point(i,j,v,col,lamp);
  }
  function bars(x,y,n,v,color){
    box(x-1,y-1,3*n+1,4,v,ink);
    for(let i=0;i<n;i++)box(x+i*3,y,2,1,v+1,color,2);
  }
  function hatch(x,y,w,t,v,col,corner=2,bevel=1) {
    for(let j=0;j<t;j++)for(let i=0;i<w;i++){
      const u=Math.min(i,w-1-i),k=Math.min(j,t-1-j);
      const dist=Math.min(u,k,u+k-corner);
      if(dist<0)continue;
      point(x+i,y+j,v+Math.min(dist,bevel)*.8,dist===0?dark:col);
    }
  }
  function spine(points,v,col,depth){
    for(let i=0;i<points.length-2;i+=2){
      const x1=points[i],x2=points[i+2];
      for(let x=x1;x<x2;x++){
        const t=(x-x1)/(x2-x1), span=Math.round(points[i+1]*(1-t)+points[i+3]*t);
        for(let j=-span;j<=span;j++){
          const edge=span-Math.abs(j);
          const k=Math.min(depth,edge/1.6)+Math.min(1,x-points[0],points.at(-2)-x);
          point(x,66+j,v+k,edge<2?dark:edge===2?paint:edge<6?metal:col);
        }
      }
    }
  }
  // Riveted skin. Interrupt long panels with vents, maintenance markings and access rails.
  function skin(base){
    for(let pass=0;pass<420;pass++){
      const x=12+dice(218),y=12+dice(103),w=4+dice(17),t=3+dice(6);
      if (Math.abs(y-66)>27||z[x+y*W]<base || z[(x+w)+(y+t)*W]<base)continue;
      const color=[mid,metal,'65798d','65798d','96a7af','758796','495d70','58697d',paint][dice(9)];
      const k=1+dice(3)/2;
      for(let j=y;j<y+t;j++)for(let i=x;i<x+w;i++){
        const p=j*W+i;
        if(z[p]<base)continue;
        point(i,j,Math.min(12,z[p]+(i===x||j===y?-.6:k)),i===x||j===y?dark:color);
      }
      if(w>9&&dice(6)===0)for(let j=x+2;j<x+w-1;j+=2)box(j,y+1,1,t-2,9,dark);
    }
  }
  function both(y,fn){ for(const sign of [-1,1]) fn(66+y*sign,sign); }
  function engine(x,y,width,span){
    hatch(x+3,y-span,width,span*2+1,8,dark,4,3);
    for(let i=0;i<width-9;i+=4) box(x+6+i,y-span+2,2,span*2-3,10,mid);
    hatch(x+Math.floor(width/2),y-span,Math.ceil(width/2)+3,2*span+1,11,metal,3,3);
    box(x+width-6,y-span+1,3,2*span-1,14,paint);
    box(x+width-1,y-span+2,1,2*span-3,14,white);
    box(x,y-span+1,5,2*span-1,8,ink);
    box(x+2,y-span+1,2,2*span-1,9,metal);
    box(x-1,y-span+2,2,2*span-3,8,jet,3);
    box(x,y-2,2,5,9,'d4fcff',4);
    for(let i=0;i<3;i++)box(x+7+4*i,y-span+2,2,2,11,copper);
  }
  function pod(x,y,w,t,kind){
    const top=y-t;
    hatch(x,top,w,2*t+1,6,dark,5,2);
    hatch(x+2,top+1,w-4,2*t-1,8,kind==='rail'?mid:white,4,3);
    if(kind==='bay'){
      hatch(x+3,top+3,w-8,2*t-5,8,ink,2,0);
      box(x+5,y-1,w-12,3,9,dark);
      for(let k=x+7;k<x+w-6;k+=9){
        box(k,y,5,1,9,white);box(k,top+3,3,1,9,glass,2);box(k,y+t-3,3,1,9,glass,2);
      }
      for(let k=0;k<3;k++)box(x+w-10-k*4,y-3,2,7,10,paint);
    } else if(kind==='rail'){
      box(x+8,y-3,w-17,7,9,ink);
      box(x+12,y-2,w-12,2,12,metal);
      box(x+12,y+2,w-12,1,12,copper);
      box(x+18,y-1,w-24,1,11,jet,1);
    } else if(kind==='tank'){
      for(const i of [10,15,w-14,w-9])box(x+i,top+1,3,2*t-1,12,i===10?paint:mid);
      box(x+18,y-2,w-36,2,12,paint);
    } else if(kind==='cargo'){
      for(let i=4;i<w-13;i+=14){
        hatch(x+i,top+1,13,2*t-1,10,[paint,'8c6653','788ea6','b58257'][dice(4)],1);
        for(let j=2;j<=10;j+=3)box(x+i+j,top+3,1,2*t-5,12,'534b4a');
      }
    } else {
      box(x+6,y-1,w-15,3,12,paint);
      bars(x+10,y-1,Math.floor((w-28)/3),13,glass);
    }
    box(x+w-5,y-2,2,5,10,'f96339',2);
  }
  // Carrier craft have no interstellar drive. Show one cockpit and the
  // actual number of seats, recovery hardware and externally mounted gear.
  if(frame==='flint'||frame==='gull') {
    const single=frame==='flint';
    const canopy=(x,y,w,t)=>{
      hatch(x-2,y-2,w+4,t+4,13,dark,7,3);
      hatch(x,y,w,t,14,'1a445a',6,4);
      hatch(x+3,y+3,w-7,t-6,15,'126981',4,2);
      box(x+6,y+2,w-12,2,17,glass,1);
      box(x+9,y+4,Math.floor(w/3),2,18,white);
      hatch(x+6,y+5,11,t-9,17,ink,2,1);
      box(x+7,y+6,3,t-11,18,mid);
      box(x+w-8,y+4,2,t-8,17,ink);
      bars(x+w-7,y+6,2,17,jet);
    };
    if(single){
      // Cranked wings with twin outboard autocannons and two engine rails.
      spine([19,9,38,16,55,21,79,27,94,32,127,25,156,15,193,11,207,5,238,2],3,mid,3);
      for(let v=0;v<41;v++)both(v+14,(y)=>{
        const x=61-Math.floor(v*.44),w=104-Math.floor(v*2.22);
        for(let i=0;i<w;i++){
          const col=i<2||i>w-3||v>38?dark:i<5||i>w-6?metal:v>35||i>w-13?paint:i<9||i>w-18?white:
            i===15||v===25||v===23?mid:'a9bac3';
          point(x+i,y,4+Math.min(i,w-i,41-v,6)/2,col);
        }
      });
      skin(6);
      both(46,(y,sign)=>{
        hatch(32,y-3,62,7,6,white,3);box(37,y-1,40,3,9,paint);
        box(72,y-1,33,2,8,metal); box(102,y-2,8,4,9,dark);
        box(41,y+sign*4,5,1,8,sign<0?'fa5142':'66fcb3',4);
      });
      both(22,(y,sign)=>{
        hatch(24,y-9,101,19,7,metal,7,4);engine(15,y,54,10);
        hatch(72,y-8,57,17,9,white,7,4);
        ribs(76,y-5,12,4,mid);
        box(94,y-7,4,15,13,paint);
        hatch(100,y-3,53,7,11,dark,3);
        box(106,y-2,49,4,13,mid);box(127,y-1,42,2,14,metal);
        box(165,y-2,8,4,15,dark);box(169,y-2,2,4,16,copper);
        bars(103,y+sign*5,3,13,glass);
      });
      spine([31,8,54,13,103,15,128,14,169,14,184,11,203,8,233,3,244,1],9,white,5);
      hatch(34,58,97,17,13,mid,5,3);ribs(51,60,17,5,mid);
      hatch(72,60,54,13,15,white,4,2);box(76,64,49,5,18,paint);
      box(103,62,4,9,19,dark);box(111,62,3,9,19,dark);
      canopy(136,56,40,21);
      box(186,65,47,3,14,paint);
      both(6,y=>box(184,y,14,1,14,mid));
    } else {
      spine([24,18,32,24,57,26,74,32,133,31,158,25,188,23,210,17,219,9],4,white,5);
      skin(7);
      both(31,(y,sign)=>{
        hatch(37,y-8,125,17,6,mid,6,2);
        hatch(62,y-14,27,29,8,metal,4,3);hatch(128,y-14,24,29,8,metal,4,3);
        engine(25,y,44,11);
        hatch(72,y-11,94,23,11,white,6,4);
        hatch(78,y-9,36,19,13,paint,4,2);
        for(let k=0;k<4;k++) box(82+8*k,y-7,2,15,16,copper);
        hatch(119,y-8,30,17,14,'c2c6c4',3);
        box(125,y-1,12,3,17,'eb5036');box(129,y-5,4,11,17,'eb5036');
        box(154,y-6,3,13,15,paint);bars(156,y,3,16,glass);
        hatch(87,y+14*sign-3,47,7,8,mid,2);
        box(94,y+14*sign-1,34,3,11,paint);
        box(112,y+14*sign-1,5,3,12,white);
      });
      engine(19,66,54,13);
      hatch(64,47,91,39,10,'cfddda',8,4);
      hatch(68,50,63,33,12,mid,6,4);
      for(let i=0;i<4;i++){
        hatch(71+i*14,52,14,29,14,i===0?paint:metal,3,2);
        box(75+i*14,59,6,15,16,dark);box(76+i*14,61,4,11,17,mid);
      }
      drum(141,66,14,paint);
      hatch(154,46,57,41,11,paint,12,4);
      both(9,y=>canopy(164,y-8,37,17));
      box(160,65,54,3,18,metal);hatch(211,59,15,15,12,dark,4);
      drum(220,66,5,glass);
      box(224,65,17,2,14,metal); box(237,64,5,4,15,glass,2);
    }
    return {z,mat,glow};
  }
  // Distinct outlines, with actual gaps between outer booms and central hull.
  const equipment={
    light:[34,39,38,6,'rail'], medium:[42,38,69,7,'tank'],heavy:[55,43,136,11,'cargo'],
    ferry:[73,38,94,8,'cabin'], tender:[47,44,126,10,'tank'],flight:[51,46,142,11,'bay'],
    petrel:[49,42,78,9,'bay'],cruiser:[59,44,101,9,'bay'],line:[42,43,168,10,'rail'],
    charter:[48,47,113,9,'cabin'],carrier:[20,49,206,12,'bay'],bulk:[36,48,162,12,'cargo'],
    packet:[53,36,83,8,'cargo'],relief:[68,41,113,10,'cabin'],picket:[49,39,55,6,'rail'],
    sprat:[24,39,93,6,'tank'],lantern:[42,45,139,10,'cargo'],
    tractor:[82,45,129,7,'rail'],leeguard:[103,39,82,8,'rail']
  };
  const [x,y,len,t,kind]=equipment[frame];
  const fat=['line','charter','cruiser','carrier','bulk'].includes(frame);
  both(y,(cy,sig)=>{
    for(const l of [x+11,x+len-26]){
      hatch(l,Math.min(cy,66),15,y+1,3,dark,2);
      box(l+4,Math.min(cy,66)+1,4,y-1,5,metal);
      box(l+10,Math.min(cy,66)+1,1,y-1,5,copper);
    }
    if(frame==='tractor') {hatch(193,cy-9,32,19,6,paint,4,2);box(213,cy-4,14,9,7,ink);box(219,cy-7,6,2,9,white);}
    if(frame==='petrel') {pod(141,cy-4*sig,43,6,'rail');box(172,cy-6*sig,34,2,5,mid);}
    if(frame==='line'||frame==='picket') {box(x+len-6,cy-3,33,6,4,dark);box(x+len-3,cy-1,37,2,6,metal);}
    if(frame==='light'||frame==='picket') {
      for(let k=0;k<16;k++)box(x+k,cy+sig*(t+Math.floor((16-k)/2))-2,11,4,6,paint);
    }
    pod(x,cy,len,t,kind);
  });
  spine(profiles[frame],4,'697d8b',4);
  skin(8.5);
  const rear=profiles[frame][0];
  if(fat)both(20,(cy)=>engine(rear-2,cy,38,8));
  else both(14,(cy)=>engine(rear-3,cy,33,7));
  engine(rear-5,66,27,8);
  both(16,(cy,sig)=>{
    hatch(c-18,cy-3,41,7,12,paint,2);
    bars(c+8,cy-1,4,13,glass);
    if(frame==='relief') {box(182,cy-1,9,3,16,'cf4231');box(185,cy-4,3,9,16,'cf4231');}
    if(frame==='carrier') engine(14,66+sig*45,25,7);
    if(frame==='line')engine(17,66+sig*41,38,9);
    if(frame==='flight'||frame==='charter')engine(28,66+sig*y,29,6);
  });
  // Hull-specific landmarks survive at thumbnail scale. A few deliberately
  // asymmetric fixtures keep a wreck identifiable even with the lights off.
  function ribs(x,y,w,n,col) {
    hatch(x-2,y-2,w+4,3*n+3,9,ink,2);
    for(let i=0;i<n;i++){box(x,y+3*i,w,2,11,col);box(x+1,y+3*i,w-2,1,12,metal);}
  }
  function drum(x,y,n,col) {
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
      const m=Math.hypot(i,j);
      if(m>n+.4)continue;
      const ring=m<n-2;
      point(x+i,y+j,10+.4*(n-m)+(ring?2:0),ring?m<n-4?dark:col:ink);
    }
    box(x-2,y-1,5,3,15,metal);box(x,y,2,1,16,glass,2);
  }
  function outrigger(u,y,w,h,col) {
    hatch(u,y-h,w,2*h+1,9,mid,4,2);
    hatch(u+2,y-h+2,w-4,2*h-3,11,col,3,2);
    box(u+6,y-h+2,2,2*h-3,13,white);
    box(u+11,y-h+2,1,2*h-3,13,dark);
    bars(u+w-11,y-1,2,13,glass);
  }
  both(1,(_,sign)=>{
    const at=dy=>66+sign*dy;
    switch(frame) {
      case 'sprat':
        engine(13,at(39),33,7);
        for(let i=0;i<4;i++)hatch(50+i*10,at(39)-4,6,9,12,'a465bd',1);
        outrigger(129,at(33),42,5,'833597');
        box(161,at(33)-1,32,2,9,metal);
        break;
      case 'lantern':
        for(let k=0;k<3;k++){
          drum(72+39*k,at(45),11,white);
          drum(72+39*k,at(45),7,paint);
          box(68+39*k,at(45)-1,9,3,18,ink);
        }
        hatch(172,at(37)-4,35,9,7,white,4,2);
        box(187,at(37)-3,3,7,11,'ef4b56');box(185,at(37)-1,7,3,11,'ef4b56');break;
      case 'carrier':
        for(let k=0;k<4;k++){
          const ux=52+k*39;
          hatch(ux,at(38)-5,31,11,8,dark,2);
          box(ux+3,at(38)-2,20,5,9,metal);
          for(let j=0;j<3;j++)box(ux+5+j*5,at(38)-1,3,3,11,mid);
          box(ux+25,at(38)-2,3,4,10,paint);
          box(ux+2,at(59)-1,25,3,10,metal);
          bars(ux+10,at(59)-1,4,11,'f9bb4e');
        }
        outrigger(188,at(31),37,6,white);
        break;
      case 'petrel':
        // Split foreplanes and a runner for the original skiff.
        for(let k=0;k<28;k++){
          const dy=at(41+Math.floor(k/4));
          box(27+k,dy-3,1,8,8,k<7?paint:metal);
        }
        outrigger(46,at(33),28,5,paint);
        hatch(118,at(28)-6,19,13,10,metal,4);
        drum(127,at(28),6,copper);
        outrigger(168,at(25),42,6,white);
        box(178,at(25)-2,9,5,13,paint);
        break;
      case 'line':
        for(let k=0;k<5;k++)drum(67+k*29,at(43),8,metal);
        hatch(203,at(24)-7,40,15,10,dark,2,3);
        for(let j=0;j<3;j++)box(216,at(24)-5+j*4,32,3,12,metal);
        box(229,at(24)-5,3,11,14,paint);
        break;
      case 'flight':
        ribs(101,at(28)-5,22,4,mid);
        outrigger(168,at(32),34,6,paint); break;
      case 'tender':
        for(let j=0;j<3;j++)drum(72+36*j,at(44),8,paint);
        hatch(41,at(28)-6,14,13,7,white,4,3);break;
      case 'medium':
        drum(62,at(38),6,paint);outrigger(149,at(30),42,6,metal);break;
      case 'picket':
        box(163,at(20)-2,64,5,7,dark);box(179,at(20),48,1,9,metal);
        outrigger(152,at(20),41,5,paint);break;
      case 'leeguard':
        ribs(31,at(29)-8,26,6,dark);outrigger(55,at(31),49,5,metal);
        drum(117,at(39),8,paint);break;
      case 'bulk':
        for(let j=0;j<5;j++)outrigger(43+j*29,at(31),26,6,j%2?paint:'8a6155');
        ribs(184,at(17)-5,27,4,mid);break;
      case 'heavy':
        hatch(202,at(28)-7,19,15,9,paint,3,2);box(215,at(28)-3,20,6,7,mid);
        drum(208,at(28),6,white);break;
      case 'relief':
        box(144,at(41)-6,18,13,13,white);box(148,at(41)-1,11,3,14,'c94131');box(152,at(41)-5,3,11,14,'c94131');
        drum(68,at(24),7,paint);break;
      case 'ferry':
        outrigger(58,at(26),31,5,white);bars(177,at(21),9,12,'ffe682');break;
      case 'packet':outrigger(37,at(29),32,6,paint);break;
      case 'tractor':
        drum(172,at(45),9,paint);drum(94,at(45),9,paint);
        box(204,at(45)-8,32,4,8,paint);box(226,at(45)-7,6,11,9,paint);
        box(205,at(45)-8,8,4,9,ink);break;
      case 'charter':
        drum(131,at(43),13,paint);drum(77,at(42),10,paint);
        outrigger(163,at(32),40,6,white);break;
      case 'cruiser':
        outrigger(159,at(39),32,7,metal);drum(49,at(30),7,paint);
        for(let k=0;k<14;k++)box(185+k*2,at(34-k)-2,3,6,8,k%4?metal:paint);
        break;
    }
  });
  if(frame==='carrier'||frame==='flight'){
    const y=frame==='carrier'?28:33;
    outrigger(91,y,56,7,white);hatch(106,y-5,26,11,14,mid,3);
    bars(111,y-1,5,15,glass);box(117,y-17,2,16,15,metal);point(117,y-17,15,'e84531',2);
  }
  if(frame==='charter'||frame==='cruiser')drum(120,44,9,metal);
  if(frame==='petrel'){box(105,19,1,16,6,white);box(103,19,5,2,8,paint);}
  if(frame==='light'||frame==='packet')bars(179,55,5,13,'ffeac2');
  hatch(d+1,55,s-d+1,23,12,dark,4,2);
  for(let j of [55,76]){box(d+6,j,s-d-8,2,14,metal);box(d+10,j,s-d-16,1,15,paint);}
  for(let k=d+9;k<s-8;k+=7) {box(k,60,3,13,13,mid);box(k+1,61,1,10,14,ink);}
  bars(c+14,62,4,15,glass);
  const tip=profiles[frame].at(-2);
  box(tip-7,65,Math.min(14,W-tip+5),2,6,white);
  for (const [key,[u,v]] of Object.entries(mountPoints(frame))) {
    hatch(u-10,v-10,21,21,14,metal,4);
    hatch(u-9,v-9,19,19,14,ink,3);
    box(u-5,v-9,5,1,16,paint);
    for(const dx of [-8,8])for(const dy of [-6,6]) point(u+dx,v+dy,16,white);
    if(key==='drive')box(u-10,v-4,2,9,15,jet,2);
  }
  return {z,mat,glow};
}

// Bake light transport against the height field. No light tracing happens while playing.
function render(frame, samples, variant='yard'){
  const {z,mat,glow}=image(frame), rgba=Buffer.alloc(N*4), out=new Uint32Array(rgba.buffer,rgba.byteOffset,N);
  const rd=new Float32Array(N), gn=new Float32Array(N), bl=new Float32Array(N);
  // Pixel art has a limited value ramp. Accumulate linear radiance before mapping to the ramp.
  const R=new Float32Array(N), G=new Float32Array(N), B=new Float32Array(N);
  const nx=new Float32Array(N),ny=new Float32Array(N),nz=new Float32Array(N);
  const night=variant==='alarm', flight=variant==='flight', amber=variant==='sunset';
  for(let p=0;p<N;p++){
    if(!z[p])continue;
    rd[p]=((mat[p]>>16)&255)/255;gn[p]=((mat[p]>>8)&255)/255;bl[p]=(mat[p]&255)/255;
    const dx=Math.max(-2,Math.min(2,z[p-1]-z[p+1]))*.56;
    const dy=Math.max(-2,Math.min(2,z[p-W]-z[p+W]))*.56;
    const f=1/Math.hypot(dx,dy,1);
    nx[p]=dx*f;ny[p]=dy*f;nz[p]=f;
  }
  // Sample the visible hemisphere, including soft light from the two gantry strips.
  let state=681132;
  function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;}
  function trace(count) {
    for(let p=0;p<N;p++) {
      if(!z[p]||glow[p])continue;
      const px=p%W,py=p/W|0;
      let rs=0,gs=0,bs=0;
      for(let k=0;k<count;k++){
        let x=px+random(),y=py+random(),v=z[p],i=p,ar=1,ag=1,ab=1;
        for(let bounce=0;bounce<4;bounce++){
          const r=random(),w=random()*6.283185307,rad=Math.sqrt(1-r*r);
          let a=rad*Math.cos(w),b=rad*Math.sin(w),c=r;
          let cosine=a*nx[i]+b*ny[i]+c*nz[i];
          if(cosine<=0)break;
          const inv=1/Math.max(.1,Math.abs(a),Math.abs(b));
          a*=inv;b*=inv;c*=inv;
          let hit=0;
          for(let step=0;step<48;step++){
            x+=a;y+=b;v+=c;
            if(v>17||x<0||y<0||x>=W||y>=H)break;
            const cell=(x|0)+W*(y|0);
            if(z[cell]>=v){hit=cell;break;}
          }
          if(!hit){
            const key=Math.max(0,(flight?.58*a-.77*b+.21*c:amber?-.85*a-.22*b+.35*c:-.42*a-.72*b+.55*c)/inv);
            const rim=Math.max(0,(flight?-.95*a+.24*b+.15*c:amber?.6*a+.74*b+.28*c:.79*a+.57*b+.15*c)/inv);
            const l=key**8*5.5;
            const m=rim**12*6;
            rs+=ar*cosine*((flight?.23:.55)+l*(night?.72:amber?1.4:flight?.62:1)+(night?m*3.2:m*.4));
            gs+=ag*cosine*((night?.22:flight?.43:.65)+l*(night?.42:amber?.77:.98)+(night?m*.48:m*.75));
            bs+=ab*cosine*((night?.32:.82)+l*(night?.6:flight?1.55:amber?.31:.84)+(night?m*.24:m*1.3));
            break;
          }
          const emission=glow[hit]*cosine*2.7;
          if(emission) {
            rs+=ar*emission*rd[hit];gs+=ag*emission*gn[hit];bs+=ab*emission*bl[hit];break;
          }
          ar*=rd[hit]*cosine*.64;ag*=gn[hit]*cosine*.64;ab*=bl[hit]*cosine*.64;
          v=z[hit];i=hit;
        }
      }
      R[p]+=rs;G[p]+=gs;B[p]+=bs;
    }
  }
  const quant=v=>Math.round(Math.max(0,Math.min(1,v))*31)*255/31|0;
  function result(total){
    for(let p=0;p<N;p++){
      if(!z[p])continue;
      const f=1/total;
      let red=rd[p]*(.27+R[p]*f*1.35),green=gn[p]*(.28+G[p]*f*1.22),blue=bl[p]*(.34+B[p]*f*.98);
      if(glow[p]) {red=rd[p]+.1;green=gn[p]+.1;blue=bl[p]+.1;}
      out[p]=(255<<24)|(quant(blue)<<16)|(quant(green)<<8)|quant(red);
    }
    return rgba;
  }
  trace(samples);
  return result(samples);
}
function bytes(n){const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b;}
function chunk(type,data){
  const buf=Buffer.concat([Buffer.from(type),data]);
  let crc=-1;
  for(const code of buf){
    crc^=code;
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return Buffer.concat([bytes(data.length),buf,bytes(~crc)]);
}
function png(buf,w=W,h=H){
  const lines=Buffer.alloc((4*w+1)*h);
  for(let y=0;y<h;y++)buf.copy(lines,y*(4*w+1)+1,4*w*y,4*w*(y+1));
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([bytes(w),bytes(h),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(lines,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
const [output,spp='128',subset='all',variant='yard']=process.argv.slice(2);
if(!output||!Number.isSafeInteger(+spp)||+spp<1)throw Error('Supply a target filename and optional sample count.');
const bank={};
const frames=subset==='all'?Object.keys(KEELS):subset.split(',');
for(const frame of frames){
  const t=performance.now();
  const raw=render(frame,+spp,variant);
  if(output.endsWith('.png')) {
    const scale=3,w=W*scale,h=H*scale, sheet=Buffer.alloc(4*w*h);
    for(let i=0;i<w*h;i++){
      const source=((i%w/scale|0)+W*Math.floor(i/w/scale))*4;
      sheet.writeUInt32LE(raw.readUInt32LE(source),i*4);
    }
    fs.writeFileSync(output.replace('.png','-'+frame+'.png'),png(sheet,w,h));
  } else {
    bank[frame]='data:image/png;base64,'+png(raw).toString('base64');
    fs.writeFileSync(output,'// Generated by tools/render-keels.mjs · '+spp+' samples · '+variant+'\nexport const PLATES = '+JSON.stringify(bank,null,2)+';\n');
  }
  console.log(frame,spp,((performance.now()-t)/1000).toFixed(3),'s');
}
