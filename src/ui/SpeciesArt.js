// Original 48-pixel portraits. Paint integer spans into a small buffer so
// the same steps appear in a crew chip and a large field-guide portrait.
import {frameOf} from '../data/communities.js';
const cache=new Map();
export function plate({sp,seed,skin,shade,uniform,crew,kit,suit,age}){
  const bare=crew.showPilot,frame=frameOf(crew);
  const key=[sp,seed,skin,uniform,bare,frame?.name,crew.isFounder,crew.injuredDays>0,kit?.icon,suit?.price,age>55].join('/');
  if(cache.has(key))return cache.get(key);
  const px=Array(48*48).fill('#102035');
  const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  const k='#090f20',w='#fff3ce',a='#ffc458',red='#fc6452',ice='#7af5eb',iron='#43516b',steel='#92abc1',navy='#1f2e4b';
  const s=skin,d=shade,h=mix(s,w,.55),u=uniform,b=mix(s,k,.64),v=mix(u,k,.56);
  const r=(c,x,y,l=1,t=1)=>{for(let j=Math.max(0,y);j<Math.min(48,y+t);j++)px.fill(c,j*48+Math.max(0,x),j*48+Math.min(48,x+l))};
  const disc=(c,x,y,l,t=l)=>{for(let j=-t;j<=t;j++){
    const n=Math.floor(l*Math.sqrt(1-j*j/((t+.35)*(t+.35))));
    r(c,x-n,y+j,n*2+1);
  }};
  const p=(c,...points)=>{
    const ys=points.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const cut=[];
      for(let i=0;i<points.length;i+=2){
        const j=(i+2)%points.length,X=points[i],Y=points[i+1],Y2=points[j+1];
        if((Y>y)!==(Y2>y))cut.push(Math.round(X+(points[j]-X)*(y+.5-Y)/(Y2-Y)));
      }
      cut.sort((x,y)=>x-y);
      for(let j=0;j<cut.length;j+=2)r(c,cut[j],y,cut[j+1]-cut[j]);
    }
  };
  const mir=(fn)=>{fn(x=>x,1);fn(x=>47-x,-1)};
  const twin=(c,x,y,l=1,t=1)=>{r(c,x,y,l,t);r(c,48-x-l,y,l,t)};
  const variation=(seed>>>10)%4;
  const eye=(x,y,color=a)=>{
    disc(k,x,y,4,5);disc(color,x,y,3,4);disc(k,x,y-1,2,3);
    r(w,x-2,y-3,2,2);r(w,x+1,y+1);
  };
  for(let i=0;i<48;i+=2)r(mix(navy,u,.1+i/240),0,i,48,1);
  twin(v,1,2,1,43);twin(u,2,2,6);twin(u,1,3,1,5);twin(v,3,27,2,16);
  for(let y=16;y<26;y+=3)twin(steel,2,y,2);
  if(sp!=='mubb'){
    disc(k,24,49,23,15);disc(v,24,49,21,13);
    twin(u,6,39,9,4);twin(steel,7,39,6);twin(k,9,44,4,4);
    p(k,9,36,12,30,36,30,39,36,32,44,29,49,18,49,15,44);
    p(iron,10,36,12,32,36,32,38,36,29,44,27,48,20,48,18,44);
    twin(steel,13,36,4,2);twin(u,16,39,3,3);r(k,22,43,4,5);r(ice,23,44,2,2);
  }
  if(sp==='mubb'&&bare){
    // A six-inch pilot with a courier harness, tortoise shell and round toes.
    disc(k,24,44,18,2);
    disc(k,29,29,13,12);disc('#96502e',29,29,12,11);disc(a,29,27,11,10);
    disc('#a45c35',30,27,9,8);r('#693534',36,27,3,2);r(a,32,32,4);
    for(const x of [15,25]){
      disc(k,x,39,5);disc(d,x,39,4);disc(k,x-1,42,5,2);disc(s,x-1,41,4,2);r(h,x-4,41,2);
    }
    disc(k,22,30,11,10);disc(d,22,30,10,9);disc('#d69048',21,31,8,8);disc('#ffe391',20,30,7,7);
    r('#d9964d',14,32,12);r('#d9964d',20,28,1,9);
    disc(k,32,31,4,6);disc(s,32,31,3,5);r(h,30,32,2,2);
    p(k,11,28,14,25,31,33,29,37,13,31);p(v,12,28,15,27,30,34,28,35);
    r(k,21,30,5,5);r(a,22,31,3,3);
    disc(k,9,28,4,5);disc(s,9,28,3,4);r(s,7,22,2,5);r(h,7,22,2,2);
    disc(k,21,16,15,12);disc(d,21,16,14,11);disc(s,20,15,13,10);
    disc(h,17,10,6,3);disc(s,18,11,6,3);
    disc('#f5d992',20,21,11,5);
    for(const x of [13,27]){
      disc(k,x,16,3,4);r('#3d4d59',x-1,18,3);r(w,x-2,13,2,2);r(w,x+1,16);r('#f2966a',x-2,21,4);
      r(d,x-1,9,3);
    }
    r(b,18,19);r(b,21,19);r(k,17,22,6);r(k,16,21);r(k,23,21);
    r(d,19,7,2);r(d,22,9,2);
    r(k,34,12,3,8);r(v,33,13,3,6);r(ice,34,14,1,3);
    r(k,35,6,1,8);r(a,34,5,3,2);
  }else if(sp==='mubb'){
    const enamel=frame?.tint??steel,light=mix(enamel,w,.46),dim=mix(enamel,k,.55);
    // Heavy pressure frame with recessed visor and exposed double rams.
    twin(k,5,9,6,27);twin(iron,6,10,4,16);twin(steel,6,11,1,10);
    twin(k,7,5,2,7);twin(enamel,7,6,1,4);
    if(variation%2){twin(k,9,2,1,12);twin(red,9,3)}
    p(k,0,48,0,28,7,23,41,23,48,28,48,48);
    twin(dim,1,29,12,16);twin(enamel,1,28,10,7);twin(light,3,27,7,2);
    for(const x of [3,6,9]){twin(k,x,31,2,3);twin(steel,x,31)}
    twin(iron,2,37,9,10);twin(steel,3,38,7,2);
    p(k,9,15,15,5,32,5,39,15,39,27,32,36,15,36,9,28);
    p(iron,11,13,16,6,31,6,37,13,37,27,31,34,16,34,11,27);
    p(enamel,11,15,17,7,30,7,37,15);r(light,17,7,13);r(light,15,10,8);
    r(dim,21,6,6,7);r(steel,22,7,3,5);r(w,22,7,3);
    r(k,10,15,28,10);r(navy,13,16,22,7);
    const slit=variation===2?ice:'#ff7136';
    r(mix(slit,k,.5),13,18,22,4);r(slit,13,19,22,2);r(w,18,19,10);
    r(k,21,17,6,1);r(w,22,18,4,3);
    twin(dim,11,23,5,6);twin(enamel,12,23,3,4);
    r(k,17,24,14,8);r(steel,18,24,12,2);
    for(let x=19;x<30;x+=3)r(iron,x,27,2,4);
    twin(k,13,30,4,8);twin(steel,14,31,2,6);twin(w,14,31,1,4);
    p(dim,10,35,23,39,37,35,34,48,13,48);
    twin(enamel,12,37,7,4);twin(light,12,37,5);
    twin(k,13,43,6,3);twin(steel,14,44,4);
    r(k,20,39,8,9);r(u,21,40,6,3);r(w,22,40,3);
    for(let i=0;i<=variation;i++)twin(a,2+i*2,41,1,3);
    // Frame silhouettes remain legible when the roster is reduced to 48px.
    switch(frame?.name){
      case 'Engineering': // articulated inspection lamp
        r(k,32,4,9,7);r(steel,33,5,7,5);r(a,34,6,5,3);r(w,35,6,3,2);
        twin(k,2,32,8,2);for(const x of [2,6])twin(a,x,32,2,2);
        break;
      case 'Security':
        twin(k,0,21,10,14);twin(dim,0,22,9,11);twin(enamel,1,23,6,7);
        twin(light,1,23,6,1);r(k,10,12,28,6);r(enamel,11,13,26,3);r(light,12,13,24);
        twin(red,12,21,2,2);break;
      case 'Expedition':
        r(k,3,3,10,9);r(iron,4,4,8,7);disc(k,8,7,4);disc(ice,8,7,2);r(w,7,6);
        twin(steel,17,16,1,6);r(k,40,3,2,10);r(red,40,3,2,2);break;
      case 'Industrial':
        twin(k,1,10,10,20);twin(steel,2,11,8,17);twin(dim,3,12,6,16);
        for(let y=13;y<26;y+=4)twin(a,3,y,6,2);
        r(k,11,17,26,6);twin(a,13,19,9,2);break;
      case 'Command':
        twin(k,9,4,4,18);twin(steel,10,5,2,16);twin(ice,10,5,2,3);
        for(let y=29;y<35;y+=2)twin(w,3,y,6);r(ice,13,19,22,2);r(w,20,19,8);break;
      case 'Ceremonial':
        twin(a,10,6,2,10);twin(w,11,6,1,3);twin(a,12,10,4,2);
        p(a,19,8,24,3,29,8,24,14);disc(w,24,8,2);
        twin(a,4,33,4,3);twin(w,5,34,2,2);break;
    }
  }else if(sp==='proti'){
    p(k,10,38,16,32,14,19,34,19,30,32,36,39,25,46);
    p('#895352',13,38,19,28,16,19,32,19,28,32,34,39,25,43);
    for(let i=0;i<5;i++)p(i%2?'#925954':'#e7ad75',16+i*3,22,19+i*3,22,16+i*4,38,12+i*4,38);
    disc(k,24,26,11,9);disc('#754551',24,26,10,8);disc('#b56b55',23,25,8,8);
    for(const x of [19,28]){
      r(k,x-2,23,5,6);r(ice,x-1,24,3,4);r(w,x,24,1,2);r(a,x-2,30);r(a,x,31);
    }
    r('#673f45',23,28,2,5);
    disc(k,24,19,21,6);disc('#7c3646',24,19,20,5);
    for(let x=6;x<=42;x+=3)p('#ffa77c',x,18,x+2,18,24+(x-24)*.67,23);
    p(k,2,19,7,11,17,5,30,4,40,10,46,18,43,20,27,18,7,21);
    p(d,4,18,9,11,17,6,29,5,40,12,44,18,24,16);
    p(s,5,17,12,9,20,6,27,6,39,13,23,14);
    for(const [x,y,n] of [[11,14,2],[18,9,3],[28,11,2],[34,14,2],[23,12,1],[39,16,1]]){
      disc(h,x+variation%2,y,n,1);r(w,x,y);
    }
    for(let i=0;i<2+variation;i++){const x=10+i*6; r(ice,x,19,1,3+i%2);r(w,x,22+i%2)}
    twin('#398989',10,33,3,4);twin(ice,11,33,1,2);
  }else if(sp==='tendu'){
    mir((X,dir)=>{
      for(let i=0;i<11;i++){r(k,X(4+i),5+Math.floor(i*.92),2,3);r(a,X(4+i),6+Math.floor(i*.92))}
      disc(k,X(9),25,5,8);disc(d,X(9),25,4,7);disc(s,X(8),24,3,5);
      for(let i=0;i<3;i++)r(b,X(5),22+3*i,dir===1?5:3);
      disc(k,X(6),36,5,6);disc(s,X(6),36,4,5);disc(d,X(7),37,3,4);
      r(k,X(6),29,1,7);r(h,X(3),33,1,4);
    });
    disc(k,24,21,15,15);disc(d,24,21,14,14);disc(s,23,19,13,12);
    twin(b,11,17,10,10);
    for(const x of [15,32])eye(x,21,ice);
    p(b,18,9,30,9,26,29,22,29);p(h,20,8,26,8,23,23);r(s,24,9,2,15);
    if(variation%2){r(k,22,2,4,8);r(h,23,3,1,7)}
    for(let j=0;j<3;j++){twin(h,10+j,13-j,4,1);twin(k,11+2*j,27+3*j,6,2)}
    p(k,12,28,18,29,23,37,18,39,14,36);p(h,14,29,18,30,21,37,17,36);
    p(k,36,28,30,29,25,37,30,39,34,36);p(h,34,29,30,30,27,37,31,36);
    r(k,21,27,6,7);r(d,22,28,4,2);r(d,22,31,4,1);
  }else if(sp==='avian'){
    twin(k,8,5,5,15);twin(d,9,6,3,12);
    disc(k,24,22,17,17);disc(d,24,22,16,16);disc(s,23,21,15,15);
    for(const x of [16,31]){
      disc(b,x,22,9,11);disc(h,x,23,8,10);disc(w,x,22,7,8);
      disc(k,x,21,6);disc(variation===1?ice:a,x,21,5);disc(k,x,21,3,4);r(w,x-2,18,2,2);r(w,x+1,23);
      r(d,x-1,29,2,2);
    }
    p(b,6,6,19,12,24,19,20,18,10,13);p(b,42,6,29,12,24,19,28,18,38,13);
    p(k,19,25,24,20,29,25,24,34);p('#c27538',20,25,24,22,28,25,24,32);p(a,20,25,24,22,25,28);r(w,23,23,2);
    for(let i=0;i<5;i++)p(i%2?s:h,14+4*i,32,18+4*i,32,17+4*i,35+(i%2)*3);
    for(let i=0;i<2+variation;i++)r(h,18+i*3,8+i%2,2,2);
  }else if(sp==='rock'){
    p(k,5,28,9,12,17,4,32,5,41,14,43,28,31,39,19,40);
    p(b,7,27,10,12,18,5,31,6,40,15,41,28,30,38,20,39);
    p(s,9,20,11,12,18,6,29,6,34,13,25,17,18,16);
    p(h,11,14,18,6,29,6,20,9);p(d,24,18,35,11,39,17,33,20);
    p(s,7,27,10,21,18,25,20,36,13,32);p(d,26,28,39,22,39,27,32,34);
    p(k,10,20,21,18,26,21,39,18,34,25,24,27,16,24);
    twin(variation===3?a:ice,14,22,6,2);twin(w,16,22,3);r(b,20,22,8,9);
    p(d,18,28,23,19,27,29);p(h,20,27,23,20,23,26);
    p(s,18,32,30,31,28,37,21,38);r(k,20,32,9);
    for(const x of [12,30,34]){const y=6+((seed>>>x%21)%5);p(d,x-3,15,x,y-2,x+5,13);r(h,x,y,1,5)}
    r(ice,35,26,1,3);r(ice,33,29,2,1);
  }else if(sp==='reptilian'){
    disc(k,24,23,17,15);disc(d,24,23,16,14);disc(s,23,22,15,13);
    for(const x of [11,36]){
      disc(k,x,17,8,9);disc(d,x,17,7,8);disc(s,x,16,6,7);
      disc(h,x,16,6,5);eye(x,17,variation===1?ice:a);
    }
    disc(b,24,29,15,8);disc(h,24,29,14,7);
    disc(s,24,24,16,6);r(k,12,29,24);twin(k,10,28,2);
    twin(b,19,23,2,2);twin(h,18,23);twin(d,16,33,1,2);
    for(let i=0;i<5;i++)disc(i===variation?h:d,19+i*2,13+i%2*3,1);
    twin(h,8,11,4);r(w,19,31,9);r(d,18,37,12);
  }else if(sp==='insectoid'){
    mir((X,dir)=>{
      for(let j=0;j<14;j++)r(k,X(5+j),3+Math.floor(j*.9),2,3);
      for(let j=0;j<12;j++)r(s,X(5+j),4+Math.floor(j*.9));
      r(h,X(4),2,2,2);
    });
    disc(k,24,21,15,15);disc(d,24,20,14,13);disc(s,23,20,13,12);
    for(const x of [15,32]){
      disc(k,x,20,7,10);disc(b,x,20,6,9);disc(variation===3?a:ice,x,19,5,8);
      for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++)r(b,x+i*3+(j%2),19+j*3,2,2);
      r(w,x-2,13,3,2);
    }
    p(h,21,10,27,10,25,26,23,26);p(k,16,31,24,24,32,31,24,38);
    p(s,12,28,18,28,22,38,14,34);p(s,36,28,30,28,26,38,34,34);
    r(a,22,29,4,2);twin(h,17,32,2,3);
  }
  if(crew.isFounder){r(a,40,2,6,2);r(w,42,0,2,6)}
  if(crew.injuredDays>0){r(red,1,39,8,3);r(red,4,36,2,9)}
  if(kit||suit){r(k,36,41,10,6);r(suit?a:ice,37,42,8,2);r(steel,37,45,5)}
  if(age>55){r(steel,1,1,1,9);r(w,1,1,7)}
  const groups=new Map();
  for(let i=0;i<px.length;){
    let j=i+1;
    while(j%48&&px[j]===px[i])j++;
    groups.set(px[i],(groups.get(px[i])??'')+'M'+i%48+' '+Math.floor(i/48)+'h'+(j-i)+'v1h-'+(j-i)+'Z');
    i=j;
  }
  let svg='';
  for(const [color,path] of groups)svg+='<path fill="'+color+'" d="'+path+'"/>';
  if(cache.size>=200)cache.delete(cache.keys().next().value);
  cache.set(key,svg);
  return svg;
}
