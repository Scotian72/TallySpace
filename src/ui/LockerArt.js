// 20-pixel inventory tiles. Bright bevels face the same work light as the
// ship fittings. Salvaged instruments have a brass case and violet emitters.
const ink='#080e20',shade='#273451',edge='#546786',steel='#94aec2',silver='#d6e7e6',white='#fff8d5',
  orange='#ffac42',gold='#ffdb77',brown='#985336',cyan='#54e2ed',blue='#197798',pink='#d2a3ff',purple='#7951ae',
  mint='#77f2ac',red='#ff604f',wine='#943449';
const cache=new Map();

function plate(id){
  const paths=new Map();
  const dot=(color,x,y,w=1,h=1)=>paths.set(color,(paths.get(color)??'')+'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z');
  // Paint in order, including details that share the surrounding colour.
  const layers=[];
  const paint=(c,...rects)=>{
    paths.clear();
    for(const r of rects)dot(c,...r);
    layers.push('<path fill="'+c+'" d="'+paths.get(c)+'"/>');
  };
  const bevel=(x,y,w,h,top,face,side)=>{
    paint(ink,[x,y,w,h]);
    paint(side,[x+1,y+1,w-2,h-2]);
    paint(face,[x+1,y+1,w-3,h-3]);
    paint(top,[x+1,y+1,w-3],[x+1,y+1,1,h-3]);
  };
  const pair=(c,x,y,w=1,h=1)=>paint(c,[x,y,w,h],[20-w-x,y,w,h]);
  const rare=['finder','relay','iris','kestrel','rescue','frame'].includes(id);
  const rim=rare?gold:silver, body=rare?orange:steel, dark=rare?brown:edge;
  const led=rare?pink:cyan, glass=rare?purple:blue;
  paint(ink,[4,17,13,2]);
  if(id==='seals'){
    bevel(2,13,16,5,silver,steel,edge);bevel(3,4,5,11,silver,edge,shade);
    bevel(4,3,13,5,gold,orange,brown);bevel(10,7,5,5,steel,silver,edge);
    paint(red,[9,11,7,2]);paint(white,[8,14,8]);paint(mint,[5,9,1,3]);
  }else if(id==='glass'){
    bevel(2,12,9,6,steel,edge,shade);bevel(5,4,12,12,silver,edge,ink);
    bevel(7,2,8,16,silver,steel,edge);bevel(3,6,16,8,steel,edge,ink);
    bevel(6,5,10,10,blue,ink,shade);paint(cyan,[8,7,6,5],[9,12,4]);paint(white,[9,7,3],[8,8,2,2]);
  }else if(id==='rig'){
    bevel(4,1,12,15,silver,edge,ink);bevel(7,1,6,6,orange,ink,brown);
    for(const x of [2,13]){bevel(x,4,5,14,gold,brown,ink);paint(orange,[x+1,6,3,4]);}
    paint(steel,[4,12,12,2]);paint(cyan,[8,11,4,3]);paint(ink,[9,12,2]);
  }else if(id==='luxuries'){
    bevel(1,7,18,11,gold,brown,ink);
    for(const x of [3,8,13]){bevel(x,4,5,10,silver,purple,shade);paint(gold,[x+1,2,3,3],[x+1,9,3,2]);}
    paint(orange,[2,13,16,2]);
  }else if(id==='arms'){
    bevel(1,5,18,12,steel,shade,ink);paint(red,[3,6,2,9],[15,6,2,9]);paint(gold,[10,6,3,2],[8,8,3,2],[7,10,6,2],[9,12,2,2],[8,14,2]);
  }else if(id==='ore'||id==='salvage'){
    if(id==='ore'){for(const [x,y] of [[2,9],[7,3],[11,10]]){bevel(x,y,7,8,orange,edge,shade);paint(brown,[x+2,y+2,2,3]);}}
    else {bevel(2,3,16,14,silver,edge,shade);for(const x of [4,8,12])bevel(x,5,4,9,mint,blue,ink);}
  }else if(id==='slate'||id==='relay'){
    if(rare){
      paint(steel,[13,1,1,6],[16,3,1,6]);paint(pink,[13,1],[16,3]);
      bevel(12,6,7,10,rim,body,dark);
    }
    bevel(3,2,13,16,rim,body,dark);
    paint(ink,[5,4,9,10]);paint(glass,[6,5,7,4]);
    paint(led,[6,5,5],[6,6,2],[6,10,4],[11,10,2],[6,12,5]);
    paint(white,[7,6],[6,15,2]);paint(shade,[10,15,3]);
    if(rare){paint(pink,[12,7,2,2],[11,6],[10,5],[9,4]);paint(white,[12,7]);}
  }else if(id==='sextant'||id==='finder'){
    bevel(8,12,5,7,rim,body,dark);
    paint(body,[2,6,2,7],[16,6,2,7],[4,12,2,3],[14,12,2,3],[6,14,8,2]);
    paint(rim,[2,7,1,5],[4,12,1,2],[6,14,4],[16,7,1,5]);
    paint(dark,[5,5,2,3],[13,5,2,3],[6,8,2,2],[12,8,2,2],[8,10,4,3]);
    bevel(3,3,14,5,rim,body,dark);
    bevel(12,2,5,7,led,glass,shade);
    paint(led,[2,4,2,2],[9,10,2,2]);
    if(rare){paint(pink,[9,1,2,8],[6,4,8,2]);paint(white,[9,4,2,2]);}
  }else if(id==='meter'||id==='iris'){
    paint(red,[14,5,4,2],[17,7,1,7],[14,13,4,2]);
    paint(steel,[5,1,1,4],[11,1,1,4]);paint(rim,[4,2,3,2],[10,2,3,2]);
    bevel(2,4,14,14,rim,body,dark);
    paint(shade,[4,6,10,6]);paint(ink,[5,7,8,4]);
    paint(led,[5,9,2],[7,8,1,2],[8,7,1,2],[9,8,1,3],[10,9,3]);
    paint(ink,[5,13,4,3],[11,13,2,2]);paint(white,[6,13,2]);paint(mint,[11,13]);
    if(rare){bevel(8,5,10,10,steel,shade,ink);paint(purple,[10,7,6,6]);paint(pink,[11,8,4,4]);paint(ink,[12,8,2,4]);paint(white,[11,8]);}
  }else if(id==='sight'||id==='kestrel'){
    paint(ink,[1,6,18,7],[4,4,12,10]);
    pair(dark,2,7,2,5);pair(rim,3,6,2,3);
    bevel(3,4,14,10,rim,body,dark);
    paint(shade,[4,6,12,6]);paint(glass,[5,7,10,4]);
    paint(led,[5,7,4],[5,8,2],[11,7,3],[6,10,2]);paint(ink,[9,10,2,4],[8,12,4,2]);
    pair(body,4,13,3,2);pair(steel,5,15,2,1);
    if(rare){bevel(12,7,6,6,silver,red,wine);paint(white,[14,9,2,2]);paint(red,[9,6,1,3],[8,7,3]);}
  }else if(['webbing','padded','rescue','frame'].includes(id)){
    const shell=id==='rescue'?orange:id==='frame'?steel:id==='webbing'?brown:blue;
    paint(ink,[4,4,12,14],[2,4,16,5],[5,2,10,2]);
    pair(shade,5,3,4,14);pair(shell,5,4,4,12);pair(body,3,4,3,4);
    pair(rim,4,4,3,1);pair(rim,6,3,1,6);
    paint(shade,[7,3,6,2],[8,5,4,2]);paint(ink,[8,3,4,2]);
    if(id!=='webbing')for(let y=7;y<15;y+=3){paint(edge,[7,y,6,3]);paint(shell,[7,y,6,2]);paint(rim,[7,y,4]);}
    if(id==='frame'){pair(ink,1,5,4,12);pair(steel,2,6,2,10);pair(silver,2,7,1,4);pair(pink,2,12,2,2);}
    if(id==='rescue'){paint(white,[8,7,5,5]);paint(red,[10,7,1,5],[8,9,5]);pair(orange,2,5,3,4);}
    if(id==='webbing'){pair(steel,6,7,1,6);pair(orange,5,9,3,3);pair(gold,5,9,3,1);}
    paint(ink,[5,14,10,2]);paint(steel,[8,14,4,2]);paint(led,[9,14,2]);
  }else if(['food','medicine','metals','parts','water','fuel'].includes(id)){
    if(id==='water'||id==='fuel'){
      const liquid=id==='water'?cyan:orange;
      bevel(4,4,12,14,silver,steel,edge);bevel(6,1,8,5,silver,edge,shade);
      paint(ink,[8,3,4],[6,7,8,8]);paint(id==='water'?blue:brown,[7,8,6,6]);
      paint(liquid,[7,10,6,4],[8,9,3]);paint(white,[7,9,1,4],[8,8]);
      if(id==='fuel')paint(ink,[11,8,2,2],[10,10,2,2],[9,12,2,2]);
    }else if(id==='metals'){
      for(const [x,y] of [[1,11],[10,11],[5,6],[9,2]]){
        bevel(x,y,9,6,silver,steel,edge);paint(white,[x+2,y+1,2]);paint(shade,[x+5,y+2,2,2]);
      }
    }else{
      const c=id==='food'?mint:id==='medicine'?red:orange;
      bevel(2,5,16,13,silver,steel,edge);bevel(1,3,18,5,silver,edge,shade);
      paint(c,[4,4,2,12],[14,4,2,12]);paint(ink,[6,7,8,8]);
      if(id==='food'){paint(mint,[7,8,2,3],[9,10,2,4],[11,8,2,4]);paint(white,[7,8,2],[12,8]);}
      else if(id==='medicine'){paint(white,[7,8,6,6]);paint(red,[9,8,2,6],[7,10,6,2]);}
      else {paint(orange,[8,8,4,6],[7,9,6,4]);paint(ink,[9,10,2,2]);paint(gold,[8,8,3]);}
    }
  }else return '';
  return '<svg class="locker-art" aria-hidden="true" width="40" height="40" viewBox="0 0 20 20" shape-rendering="crispEdges">'+layers.join('')+'</svg>';
}
export function lockerIcon(id){
  if(!cache.has(id))cache.set(id,plate(id));
  return cache.get(id);
}
