import {crewPalette} from './art.js';
// Original 320 x 180 art. Integer pixel coordinates, no network assets.
export const point=(x,y)=>[20+20*x,76+18*y];
export const seatPlan={
  bridge:[[4,1],[10,1],[2,3],[12,3],[5,4],[9,4]],
  engine:[[3,1],[11,1],[3,4],[11,4],[5,3],[9,3]],
  flight:[],quarters:[],mess:[[4,1],[10,1],[4,4],[10,4],[2,2],[12,2]],
  office:[[2,1],[12,1],[5,2],[9,2],[4,4],[10,4]],
  visitors:[[2,1],[12,1],[4,2],[10,2],[5,4],[9,4]],
  council:[[4,1],[10,1],[3,3],[11,3],[5,4],[9,4]]
};
export const deskAt=room=>room==='quarters'?[7,1]:[7,0];
const seatsAt=(room,kind)=>kind==='solo'&&room==='bridge'?[[9,1],[5,1],[2,3],[12,3]]:kind==='skiff'&&room==='bridge'?[[9,1],[5,1],[2,3],[12,3]]:seatPlan[room];
export function layout(room,kind,people){
  const spots=seatsAt(room,kind);
  const plan=Array.from({length:6},()=>Array(15).fill('.'));
  for(const y of [1,2,3])for(const x of [0,1,2,3,11,12,13,14]){
    if(room==='quarters'||room==='bridge'&&y===2||room==='mess'&&y===2&&x!==2&&x!==12)plan[y][x]='#';
  }
  return {spots:spots.slice(0,people.length),terminal:deskAt(room),plan:plan.map(row=>row.join('')),
    stops:[deskAt(room),...spots.slice(0,people.length)].map(([x,y])=>({x,y}))};
}
function hash(t){let n=1234;for(const c of t)n=(n*31+c.charCodeAt(0))>>>0;return n;}
export function paintRoom(canvas,state){
  const {room,kind,people,pos,active,deck,place,damage}=state;
  const ctx=canvas.getContext('2d');
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))};
  const line=(x,y,u,v,c)=>{const steps=Math.max(1,Math.abs(u-x),Math.abs(v-y));for(let i=0;i<=steps;i++)rect(x+(u-x)*i/steps,y+(v-y)*i/steps,1,1,c)};
  const dark='#060d1e',shadow='#121e34',steel='#435e76',rim='#8099a1',gold='#ffb452',mint='#63edd8',blue='#58b4ec';
  const trim=room==='engine'?'#c57c46':room==='mess'?'#b47a5d':room==='council'?'#719e73':room==='quarters'?'#8578a1':room==='office'?'#438384':'#417098';
  let seed=hash(place);const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
  function panel(x,y,w,h,c=steel){
    rect(x,y,w,h,dark);rect(x+1,y+1,w-2,h-3,c);rect(x+2,y+1,w-4,1,rim);
    rect(x+2,y+h-4,w-4,2,shadow);
  }
  function monitor(x,y,w,h,t=mint){
    rect(x,y,w,h,dark);rect(x+1,y+1,w-2,h-2,'#123149');
    for(let j=2;j<h-1;j+=2)rect(x+2,y+j,1+rand(w-4),1,j===2?t:'#317188');
    rect(x+w-3,y+2,1,h-4,t);
  }
  function consoleAt(x,y,w,t=mint){
    rect(x-1,y+5,w+3,14,'#101928');panel(x,y,w,17);
    monitor(x+2,y+2,w-4,9,t);rect(x+2,y+12,w-4,1,'#adb7b6');
    for(let i=3;i<w-2;i+=4)rect(x+i,y+13,2,1,i%3?t:gold);
    rect(x+2,y+15,2,1,gold);
  }
  rect(0,0,320,180,dark);
  // Raised bulkheads, square plates and recessed guide strips.
  for(let j=0;j<7;j++)for(let i=0;i<16;i++){
    const x=i*20,y=j*18+61;
    rect(x,y,19,17,(i+j)%2?'#283f56':'#263a51');
    rect(x+1,y,17,1,'#476077');rect(x+1,y+2,1,12,'#344d63');
    rect(x+16,y+14,2,1,'#17283c');rect(x+3,y+14,1,1,'#52677d');
  }
  for(const x of [11,302,131,183]){
    rect(x,60,6,120,shadow);rect(x+2,60,1,120,trim);
    for(let y=66;y<181;y+=13)rect(x+2,y,2,5,damage&&y%2?'#f8764c':gold);
  }
  for(let i=0;i<6;i++){
    rect(140,65+18*i,40,15,'#334c64');rect(141,65+18*i,38,1,'#57748b');
    for(let x=143;x<180;x+=4)rect(x,69+18*i,1,7,'#23384e');
  }
  const cabin=room==='quarters',reactor=room==='engine',small=room==='bridge'&&(kind==='solo'||kind==='skiff');
  const windowWidth=reactor?0:cabin?108:small?202:278;
  for(let x=0;x<320;x+=32){
    panel(x,0,32,63,trim);rect(x+3,4,26,49,shadow);
    for(let i=0;i<4;i++)rect(x+5,38+i*3,21,1,steel);
    rect(x+8,6,14,2,damage?'#ff7047':mint);
  }
  if(windowWidth){
    const left=(320-windowWidth)/2;
    ctx.save();ctx.beginPath();ctx.rect(left,4,windowWidth,48);ctx.clip();
    for(let j=4;j<54;j+=5)rect(left,j,windowWidth,5,['#080f24','#0b132c','#101a37','#142041','#182349','#212c56','#22365a','#294061','#344968','#3a536d'][(j-4)/5]);
    for(let i=0;i<190;i++){
      const x=rand(320),y=rand(49)+3;
      rect(x,y,1,1,i%4?'#91b2dc':'#effeff');
      if(!(i%40)){rect(x-1,y,3,1,mint);rect(x,y-1,1,3,'#effaff')}
    }
    const cx=158+rand(69)-34,cy=102,r=74;
    const sea=[['#245491','#4188be','#8bcac6'],['#693f66','#bd6658','#f6b779'],['#16516b','#21878b','#7cccc0']][hash(place)%3];
    for(let j=-r;j<-48;j++){
      const hw=Math.floor(Math.sqrt(r*r-j*j));
      rect(cx-hw-3,cy+j-2,hw*2+6,2,'#467ba6');
      rect(cx-hw-1,cy+j-1,hw*2+3,1,'#aef7ee');
    }
    for(let j=-r;j<-48;j++){
      const hw=Math.floor(Math.sqrt(r*r-j*j));
      rect(cx-hw,cy+j,hw*2,1,sea[j<-70?2:j<-64?1:0]);
      for(let k=0;k<4;k++)rect(cx-hw+rand(hw+1),cy+j,rand(hw/2+1),1,sea[1+rand(2)]);
      rect(cx+Math.floor(hw*.58),cy+j,Math.ceil(hw*.42),1,'#183055');
    }
    // A freighter in the distant anchorage.
    const sx=cx-48,sy=17;
    rect(sx,sy,22,4,shadow);rect(sx+1,sy-2,14,5,steel);rect(sx,sy-2,14,1,rim);
    rect(sx+14,sy-1,5,3,trim);rect(sx+16,sy-1,3,1,mint);
    for(let i=1;i<12;i+=4)rect(sx+i,sy,3,3,gold);
    rect(sx-4,sy,4,2,blue);rect(sx-2,sy,2,1,mint);
    for(const x of [left,left+windowWidth]){
      const dx=x===left?1:-1;
      for(let k=0;k<4;k++)line(x,4,x+dx*25+k,51,dark);
    }
    if(!cabin)for(const x of [left+42,320-left-42]){
      const d=x<160?-1:1;
      for(let z=-2;z<=2;z++)line(x+z,4,x+z+12*d,52,z===-2?rim:dark);
    }
    ctx.restore();
  }
  panel(0,52,320,11);rect(7,54,306,3,dark);
  for(let i=12;i<310;i+=12)rect(i,55,6,1,i%36?blue:gold);
  if(reactor){
    for(let x=29;x<304;x+=40){
      panel(x,5,23,50);rect(x+4,8,14,42,'#122739');
      for(let y=11;y<50;y+=6)rect(x+5,y,12,4,damage?'#f37244':mint);
    }
    for(const x of [2,247])for(const y of [16,27]){rect(x,y,71,6,'#9f5a3a');rect(x,y+1,71,2,gold)}
  }
  if(room==='mess'||cabin){
    for(const x of [22,235]){
      panel(x,27,62,27,'#955c47');rect(x+4,30,54,12,shadow);rect(x+5,42,52,3,gold);
      for(let i=0;i<8;i++)rect(x+7+i*6,36-rand(3),4,6,[mint,steel,gold,'#c56b55'][i%4]);
    }
  }
  for(const x of [0,306]){
    panel(x,64,14,116,steel);
    for(let y=68;y<172;y+=26){rect(x+3,y,8,19,dark);rect(x+5,y+2,4,14,trim);rect(x+5,y+3,4,4,mint)}
  }
  for(const x of [20,225]){
    if(cabin){
      panel(x,95,74,45);rect(x+5,99,64,33,'#7789a4');rect(x+7,101,14,27,'#dfe1db');
      rect(x+24,100,44,29,trim);rect(x+26,100,3,29,'#c6a6bf');
      if(x>100){rect(x+3,98,68,34,'#844d3f');monitor(x+20,103,35,20);rect(x+8,118,6,7,'#ebdebc')}
    }else if(!small){
      panel(x,66,75,9,trim);for(let j=4;j<70;j+=8)rect(x+j,69,5,2,j%3?mint:gold);
    }else{
      consoleAt(x,82,75,blue);consoleAt(x,105,42,gold);
    }
  }
  if(!small&&!cabin&&room==='bridge'){
    for(const x of [51,204]){rect(x,102,65,18,shadow);rect(x+2,103,61,3,trim);monitor(x+5,103,54,9,blue)}
  }
  if(room==='mess'||room==='council'){
    for(const x of [79,239]){
      panel(x-22,104,44,16,room==='mess'?'#956442':'#42746b');
      if(room==='mess')for(const k of [-14,1,12]){
        rect(x+k,107,6,6,shadow);rect(x+k,107,5,4,'#f8dfaf');rect(x+k+1,108,3,2,gold);
      }else{
        for(let d=-9;d<=9;d++){
          const w=Math.floor(Math.sqrt(81-d*d));
          rect(x-w,99+d,w*2,1,d%3?'#1599a1':mint);
        }
        line(x-15,103,x+15,96,'#e9db97');
      }
    }
  }
  if(room==='office'||room==='council'||room==='visitors'){
    for(const x of [27,292]){
      panel(x-6,145,12,10,'#b27754');
      for(let j=0;j<9;j++){
        const dx=rand(19)-9;
        line(x,144,x+dx,130+rand(11),'#47917c');
        rect(x+dx-2,131+rand(9),4,5,j%3?'#318266':'#76d993');
      }
    }
  }
  const [tx,ty]=point(...deck.terminal);
  consoleAt(tx-18,ty-19,36,room==='quarters'?mint:blue);
  for(let i=0;i<deck.spots.length;i++){
    const [x,y]=point(...deck.spots[i]);
    consoleAt(x-15,y-21,30,i%2?gold:mint);
  }
  function person(x,y,c,player=false){
    const {seed:key,skin,shade,uniform,hair,sp,specialty,suit}=crewPalette(c||{name:'Captain'});
    const coat=player?'#e6aa45':uniform;
    const style=(key>>>19)%6;
    rect(x-8,y-1,17,4,shadow);rect(x-5,y-12,10,13,dark);
    rect(x-6,y-10,12,7,dark);rect(x-4,y-11,8,7,coat);rect(x-5,y-9,10,3,coat);
    rect(x-3,y-11,6,1,'#e2e7d4');rect(x+1,y-10,1,5,shadow);
    rect(x-3,y-9,2,1,gold);rect(x-5,y-5,2,2,skin);rect(x+4,y-5,2,2,skin);
    rect(x-3,y-3,2,2,steel);rect(x+2,y-3,2,2,steel);
    rect(x-5,y-19,10,8,dark);rect(x-4,y-20,8,10,dark);
    rect(x-4,y-17,8,5,skin);rect(x-3,y-12,6,1,skin);
    rect(x-4,y-19,8,3,hair);rect(x-4,y-16,1,2,hair);rect(x-3,y-19,4,1,'#dfb089');
    rect(x-2,y-15,1,2,dark);rect(x+2,y-15,1,2,dark);
    if(suit){rect(x-5,y-10,2,3,rim);rect(x+3,y-10,2,3,rim)}
    rect(x-4,y-16,1,4,shade);
    if(specialty==='Android'){
      rect(x-5,y-19,10,6,'#57708a');rect(x-3,y-18,6,2,'#afccdb');
      rect(x-4,y-16,8,3,dark);rect(x-3,y-15,6,1,mint);rect(x-4,y-12,8,2,steel);
    }else if(sp==='mubb'){
      rect(x-6,y-20,12,9,dark);rect(x-5,y-19,10,3,steel);rect(x-4,y-15,8,1,gold);
      rect(x-2,y-13,4,2,steel);rect(x-7,y-11,4,4,steel);rect(x+3,y-11,4,4,steel);
    }else if(sp==='proti'){
      rect(x-3,y-17,6,6,'#b37655');rect(x-6,y-20,12,4,skin);rect(x-4,y-22,8,2,shade);
      for(const dx of [-2,1])rect(x+dx,y-15,1,2,mint);
    }else if(sp==='tendu'){
      rect(x-5,y-20,10,5,shade);rect(x-1,y-21,2,10,skin);
      for(const dx of [-4,2]){rect(x+dx,y-18,3,4,dark);rect(x+dx+1,y-17,1,2,gold)}
    }else if(sp==='insectoid'){
      rect(x-4,y-19,8,6,shade);rect(x-1,y-19,2,6,skin);
      for(const d of [-1,1]){
        rect(x+2*d,y-22,1,4,skin);rect(x+3*d,y-23,1,2,gold);
        rect(x+3*d-1,y-17,3,3,dark);rect(x+3*d,y-16,1,2,mint);
      }
    }else if(sp==='mammalian'){
      for(const dx of [-5,2]){rect(x+dx,y-21,3,4,shade);rect(x+dx+1,y-20,1,3,skin)}
      rect(x-2,y-13,5,2,'#ebc589');rect(x,y-13,1,1,dark);
    }else if(sp==='avian'){
      rect(x-1,y-14,4,2,gold);rect(x+1,y-12,1,1,gold);rect(x-3,y-21,3,4,shade);
    }else if(sp==='rock'){
      rect(x-5,y-19,10,3,shade);rect(x-3,y-20,6,3,skin);rect(x-2,y-16,3,1,shade);
    }else if(sp==='amphibian'||sp==='reptilian'){
      rect(x-5,y-18,10,3,skin);rect(x-2,y-15,1,2,dark);rect(x+2,y-15,1,2,dark);
      for(const dx of [-5,3])rect(x+dx,y-19,2,3,shade);
    }else{
      if(style===1){rect(x-5,y-19,10,3,hair);rect(x-3,y-20,4,1,hair)}
      if(style===4)rect(x-2,y-22,4,4,hair);
      if(style===5){rect(x-5,y-17,2,7,hair);rect(x+4,y-17,1,7,hair)}
      if((key>>>9)%5===1)rect(x-3,y-12,6,2,hair);
    }
    if(player){rect(x-5,y-20,10,3,shadow);rect(x-5,y-18,10,1,gold)}
  }
  for(const [i,spot] of deck.spots.entries()){
    const [x,y]=point(...spot);person(x,y,people[i].person);
    if(people[i].key===active){rect(x-9,y+2,18,2,mint);rect(x-10,y-4,2,6,mint);rect(x+9,y-4,2,6,mint)}
  }
  if(room==='flight'){
    // The pilot looks through the canopy into the rack, facing the launch rails.
    const item=state.craftFocus,twin=item.templateId==='gull',t=twin?mint:gold;
    rect(0,54,320,126,dark);
    for(let j=0;j<53;j++){
      const w=82+j;
      rect(160-w,53+j,w*2,1,j%13===0?steel:shadow);
      for(const dx of [-1,1]){
        rect(160+dx*(19+j),53+j,4,1,steel);
        rect(160+dx*(25+j),53+j,2,1,j%7<4?t:trim);
        rect(160+dx*(w-9),53+j,6,1,trim);
      }
    }
    for(const dx of [-1,1])for(let x=0;x<6;x++){
      line(160+dx*(94+x),0,160+dx*(32+x),105,x===5?rim:dark);
      line(160+dx*(128+x),0,160+dx*(159+x),102,x===5?rim:dark);
    }
    for(const x of twin?[87,233]:[160]){
      rect(x-14,39,28,1,t);rect(x,34,1,11,t);rect(x-19,36,1,7,t);rect(x+19,36,1,7,t);
      for(let y=0;y<4;y++){rect(x-24,46+4*y,6+y,1,t);rect(x+18-y,46+4*y,6+y,1,t)}
      for(let i=0;i<12;i++)rect(x-52+i*9,84-Math.floor(8*Math.sin(i/11*Math.PI)),10,8,steel);
      panel(x-65,88,130,76,trim);monitor(x-62,93,29,39,blue);monitor(x+33,93,29,39,gold);
      panel(x-31,91,62,44,shadow);
      for(let i=0;i<3;i++)for(let n=0;n<120;n++){
        const a=n*Math.PI/60;
        rect(x+Math.cos(a)*(i+1)*8,112+Math.sin(a)*(i+1)*6,1,1,i===2?t:trim);
      }
      line(x,112,x+15,99,t);rect(x-9,115,3,2,'#f68156');
      for(let i=0;i<10;i++)for(let j=0;j<3;j++)rect(x-58+i*12,136+j*6,8,4,rand(6)?shadow:t);
      rect(x-9,139,18,41,dark);rect(x-6,139,12,41,steel);panel(x-15,135,30,18);rect(x-10,139,6,4,'#ee7149');
      rect(x+5,139,6,4,t);
    }
    if(!twin)for(const x of [0,240]){panel(x,100,80,80);monitor(x+6,105,65,41,t);consoleAt(x+5,150,66)}
    return;
  }
  if(kind!=='solo'||room!=='bridge')person(...point(pos.x,pos.y),state.player,true);
  if(kind==='solo'&&room==='bridge'){consoleAt(78,121,164);monitor(110,111,100,22);for(const x of [104,206]){rect(x,137,8,20,dark);rect(x-1,138,10,5,gold)}}
  for(const x of [16,203]){panel(x,170,101,10,trim);rect(x+6,173,88,2,shadow)}
}
