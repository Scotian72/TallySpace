export const TILE = 16;

const PLAN = [
  '########################',
  '#.....#...#...#........#',
  '#.ccc.#...#...#..mmmm..#',
  '#.....#...#............#',
  '#.....#................#',
  '#................c.....#',
  '####..#####...#####..###',
  '#......................#',
  '#......................#',
  '###..######...#####..###',
  '#.........#...#........#',
  '#..cccc...#...#...ccc..#',
  '#.........#...#........#',
  '#.........#............#',
  '########################'
];

export const COLUMNS = PLAN[0].length;
export const ROWS = PLAN.length;
export const AIRLOCK = { x: 12, y: 13 };

export const STOPS = [
  { id: 'office', room: 'Vesta Company Office', x: 8, y: 4, color: '#a8c272', hair: '#695042' },
  { id: 'dessa', room: 'Dispatch', x: 4, y: 4, color: '#d89a47', hair: '#3b2639' },
  { id: 'teo', room: 'Repair Bay', x: 19, y: 4, color: '#588edf', hair: '#b9a499' },
  { id: 'bar', room: 'The Coil Bar', x: 5, y: 12, color: '#e67c61', hair: '#533253' },
  { id: 'clinic', room: 'Clinic', x: 18, y: 12, color: '#8fcb9b', hair: '#674543' },
  { id: 'dock', room: 'Dock Office', x: 9, y: 8, color: '#d5c07d', hair: '#354d68' },
  { id: 'contracts', room: 'Public Contract Centre', x: 2, y: 8, color: '#9c9cde', hair: '#392f45' },
  { id: 'market', room: 'Chandlery', x: 21, y: 8, color: '#91b89b', hair: '#705354' }
];

export const ARCLIGHT_DECK = {
  name: 'Arclight Yard', deckName: 'Public deck', plan: PLAN, airlock: AIRLOCK, stops: STOPS,
  welcome: 'Cross the concourse for public contracts, fuel and supplies. Dispatch and the repair bay are north of it. The bar and clinic are on your way back to the airlock.'
};

const STEPS = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const beside = (a, b) => distance(a, b) === 1;
export const stopAt = (x, y, deck = ARCLIGHT_DECK) => deck.stops.find((stop) => stop.x === x && stop.y === y);

export function walkable(x, y, deck = ARCLIGHT_DECK) {
  return deck.plan[y]?.[x] === '.' && !stopAt(x, y, deck);
}

export function deckPath(start, target, approach = false, deck = ARCLIGHT_DECK) {
  const keyOf = ({ x, y }) => y * deck.plan[0].length + x;
  const queue = [start];
  const parents = new Map([[keyOf(start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const point = queue[i];
    if (distance(point, target) === (approach ? 1 : 0)) {
      const path = [];
      for (let at = point; parents.get(keyOf(at)); at = parents.get(keyOf(at))) path.push(at);
      return path.reverse();
    }
    for (const step of STEPS) {
      const next = { x: point.x + step.x, y: point.y + step.y };
      const key = keyOf(next);
      if (walkable(next.x, next.y, deck) && !parents.has(key)) {
        parents.set(key, point);
        queue.push(next);
      }
    }
  }
  return [];
}

const COLORS = {
  dispatch: ['#41626c', '#354d5c', '#59828a', '#8cd5cc'],
  office: ['#4b5548', '#394439', '#61715d', '#cbdb9a'],
  repair: ['#3b474f', '#303943', '#566572', '#e7af66'],
  bar: ['#59424e', '#483745', '#77566a', '#ed9b78'],
  clinic: ['#375d5e', '#2a4d51', '#4c7776', '#b0e2bd'],
  hall: ['#394b65', '#2f3d56', '#516582', '#79cfec'],
  rust: ['#574643', '#443635', '#775750', '#eab787'],
  navy: ['#3d4767', '#303855', '#5d678e', '#b0bff3'],
  ferry: ['#3d5261', '#304553', '#5c7986', '#a1d8d5']
};

function palette(x, y, deck) {
  if (deck.rooms) {
    const room = deck.rooms.find(({ area: [left, top, right, bottom] }) => x >= left && x <= right && y >= top && y <= bottom);
    return COLORS[room?.tone ?? deck.floor];
  }
  if (x < 10 && y < 6) return x > 6 ? COLORS.office : COLORS.dispatch;
  if (x > 14 && y < 6) return COLORS.repair;
  if (x < 10 && y > 9) return COLORS.bar;
  if (x > 14 && y > 9) return COLORS.clinic;
  return COLORS.hall;
}

const fill = (ctx, color, x, y, width, height) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
};

import { portraitIdentity } from '../engine/Appearance.js';

function tile(ctx, type, col, row, deck) {
  const x = col * TILE;
  const y = row * TILE;
  const [base, shade, seam, lamp] = palette(col, row, deck);
  const n = (col * 13 + row * 7 + (deck.style?.seed ?? 0)) % 11;
  const glow = deck.style?.accent ?? lamp;
  const put = (c,u,v,w=1,h=1) => fill(ctx,c,x+u,y+v,w,h);
  if (type === '#') {
    fill(ctx, '#101725', x, y, TILE, TILE);
    fill(ctx, '#657e94', x, y + 1, TILE, 2);
    fill(ctx, '#405570', x, y + 3, TILE, 7);
    fill(ctx, '#2b3953', x, y + 10, TILE, 3);
    fill(ctx, '#26364d', x + 1, y + 4, 1, 4);
    fill(ctx, n < 4 ? lamp : '#8298a7', x + 4, y + 6, n < 4 ? 5 : 2, 1);
    put('#91a7bc',0,1,15);
    put('#253448',0,9,16);
    put('#121c33',1,10,15,3);
    put('#456079',1,10,12);
    if(n<4) {
      put('#101825',2,3,12,6);
      put('#254768',3,4,10,3);
      put(glow,3,4,10);
      put('#eefcfd',4,4,6);
      put('#a1dee3',10,7,2);
    } else if(n<8) {
      for(let u=4;u<14;u+=3) put('#182438',u,4,2,4);
      put(glow,1,12,3);
    } else {
      put('#26344b',4,1,8,13);
      put('#7992a2',5,1,6,10);
      put(glow,5,7,6,2);
    }
    return;
  }
  fill(ctx, n < 4 ? shade : base, x, y, TILE, TILE);
  fill(ctx, shade, x, y + 15, TILE, 1);
  fill(ctx, shade, x + 15, y, 1, 15);
  fill(ctx, seam, x + 2, y + 2, 2, 1);
  if (n < 4) fill(ctx, seam, x + 9, y + 11, 3, 1);
  if (deck === ARCLIGHT_DECK && (row === 7 || row === 8) && col > 1 && col < 22) {
    fill(ctx, '#a4b1b6', x + 1, y + (row === 7 ? 2 : 13), 7, 1);
  }
  if(deck.plan[row-1]?.[col]==='#') {
    put('#060b2266',0,0,16,3);
    put('#08132a50',0,3,16);
  }
  if(row===deck.airlock.y && type==='.') {
    put('#19253c',0,13,16,2);
    put(glow,0,13,n%3===0?5:13);
  }
  if (type === 'c') {
    fill(ctx, '#171d2b', x, y + 5, TILE, 10);
    fill(ctx, seam, x, y + 2, TILE, 7);
    fill(ctx, shade, x, y + 9, TILE, 4);
    fill(ctx, '#b1aead', x + 1, y + 2, 14, 1);
    fill(ctx, lamp, x + 4, y + 5, 6, 2);
    fill(ctx, '#171d2b', x + 3, y + 10, 2, 3);
    fill(ctx, '#171d2b', x + 12, y + 10, 2, 3);
  }
  if (type === 't') {
    fill(ctx, '#251f2f', x + 1, y + 7, 14, 8);
    fill(ctx, seam, x + 1, y + 3, 14, 8);
    fill(ctx, lamp, x + 5, y + 5, 2, 4);
    fill(ctx, '#b0a6a1', x + 9, y + 5, 3, 2);
  }
  if (type === 'b') {
    fill(ctx, '#223544', x + 1, y + 4, 14, 11);
    fill(ctx, '#d6e5d2', x + 2, y + 4, 12, 8);
    fill(ctx, '#94baad', x + 6, y + 4, 8, 8);
    fill(ctx, '#546c75', x + 2, y + 13, 12, 1);
  }
  if (type === 'r') {
    fill(ctx, '#202538', x, y, 15, 14);
    fill(ctx, seam, x + 1, y + 1, 13, 10);
    fill(ctx, '#181c2d', x + 7, y + 1, 1, 11);
    fill(ctx, lamp, x + 5, y + 4, 1, 2);
    fill(ctx, lamp, x + 9, y + 4, 1, 2);
  }
  if (type === 'm') {
    fill(ctx, '#171d2b', x + 1, y + 1, 14, 14);
    fill(ctx, '#798592', x + 2, y + 1, 12, 8);
    fill(ctx, '#252d3b', x + 4, y + 3, 8, 4);
    fill(ctx, lamp, x + 5, y + 4, 3, 1);
    fill(ctx, '#63657a', x + 3, y + 10, 10, 2);
  }
  if(type==='k'){
    put('#131a31',1,3,14,12);
    put('#895445',2,2,12,10);
    put('#d7935e',2,1,12,7);
    put('#fdd990',3,1,10);
    for(const u of [4,10]) put('#473740',u,1,2,12);
    put('#ffdb9d',7,10,2);
  }
  if(type==='p'){
    put('#162c35',1,8,14,7);
    put('#828b94',1,9,14,3);
    put('#abf1da',2,10,10);
    for(const u of [3,7,11]){
      put('#234840',u,3,2,6);
      put('#5daa65',u-2,3,3,3);
      put('#9ce075',u+1,1+(u%3),3,3);
    }
  }
  if(type==='m'||type==='c') {
    put('#14203a',2,0,11,8);
    put('#839aae',2,0,11);
    put('#214350',3,1,9,5);
    put(glow,4,2,n%4+2);
    put('#b4e9f2',4,4,3);
    put('#ffb760',10,3,1,3);
    put('#2d394d',5,8,5,2);
    put('#91aabd',4,10,7);
    put('#e6e497',13,11);
  }
  if(type==='t') {
    put('#17192a',1,11,14);
    put('#a07051',1,4,14,6);
    put('#edd697',1,3,14);
    put('#92dfc0',4,2,2,6);
    put('#254a50',4,5,2);
    put('#efe3c5',9,4,3,4);
    put('#703d43',9,4,3);
  }
  if(type==='b') {
    put('#bc5353',7,6,5,2);
    put('#bc5353',9,5,1,4);
  }
  if(type==='r') {
    put('#162039',2,7,11,3);
    put(glow,3,8,2);
    put('#b7d7e5',8,8,4);
  }
}

function furnishings(ctx) {
  // Windows set into the outer wall. The concourse remains pressurised.
  for (const col of [1, 8, 12, 15, 22]) {
    const x = col * TILE + 1;
    fill(ctx, '#101f32', x, 4, 14, 8);
    fill(ctx, '#254e69', x + 1, 5, 12, 4);
    fill(ctx, '#71a7bd', x + 1, 5, 12, 1);
    fill(ctx, '#e1ebdc', x + 9, 7, 1, 1);
  }
  // The repair rig, viewed from above. The work plate occupies the machine tiles.
  const rx = 17 * TILE;
  const ry = 2 * TILE;
  fill(ctx, '#202838', rx, ry + 8, 4 * TILE, 6);
  fill(ctx, '#7d9a9e', rx + 8, ry + 6, 47, 3);
  fill(ctx, '#dba057', rx + 9, ry + 6, 9, 3);
  fill(ctx, '#b2c1ac', rx + 31, ry + 7, 15, 1);
  // The bartender's service counter.
  const bx = 3 * TILE;
  const by = 11 * TILE;
  fill(ctx, '#251f2f', bx, by + 7, 4 * TILE, 8);
  fill(ctx, '#805866', bx, by + 4, 4 * TILE, 7);
  fill(ctx, '#b5898b', bx, by + 4, 4 * TILE, 1);
  for (const offset of [7, 14, 31, 52]) {
    fill(ctx, '#e4a76c', bx + offset, by + 5, 3, 4);
    fill(ctx, '#f1d08f', bx + offset, by + 5, 2, 1);
  }
  // Fold-out clinic cots.
  for (const col of [18, 19, 20]) {
    const x = col * TILE;
    const y = 11 * TILE;
    fill(ctx, '#223c4b', x + 2, y + 3, 12, 11);
    fill(ctx, '#b3cfd3', x + 3, y + 3, 10, 8);
    fill(ctx, '#e3e5c7', x + 4, y + 4, 4, 6);
    fill(ctx, '#6b9e9a', x + 9, y + 4, 3, 6);
  }
}

// Compact bitmap lettering keeps the shop names sharp at native resolution.
const glyphs = {
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[15,16,16,19,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31]
};
function sign(ctx, label, col, row, color) {
  const width = label.length*6+9;
  const x = Math.min(col*TILE,ctx.canvas.width-width);
  const y = row*TILE+2;
  fill(ctx,'#0d1427',x,y,width,13);
  fill(ctx,color,x,y,width,1);
  [...label].forEach((letter,i) => glyphs[letter]?.forEach((bits,j) => {
    for(let k=0;k<5;k++) if(bits & (16>>k)) fill(ctx,color,x+5+i*6+k,y+3+j,1,1);
  }));
}

function threshold(ctx, col, row, length) {
  const x = col * TILE;
  const y = row * TILE;
  fill(ctx, '#161d2c', x, y, length * TILE, 4);
  for (let offset = 1; offset < length * TILE - 2; offset += 5) {
    fill(ctx, '#d4a25e', x + offset, y + 1, 2, 2);
  }
}

function airlock(ctx, position) {
  const x = position.x * TILE - 11;
  const y = (position.y + 1) * TILE;
  fill(ctx, '#101725', x, y - 1, 38, 17);
  fill(ctx, '#778c9e', x + 2, y + 1, 34, 15);
  fill(ctx, '#4b6077', x + 5, y + 4, 28, 12);
  fill(ctx, '#171f33', x + 17, y + 4, 3, 12);
  fill(ctx, '#a1f3cb', x + 9, y + 7, 4, 1);
  fill(ctx, '#a1f3cb', x + 24, y + 7, 4, 1);
}

function sprite(ctx, point, { color, hair, facing = 'down', step = 0 }) {
  const { seed, species } = portraitIdentity(point.portrait ?? point);
  const skin = ({ proti:'#ef996d',tendu:'#db7567',mubb:'#7898ae',insectoid:'#71d6bc', mammalian:'#c88662', reptilian:'#a1c981', avian:'#ffe292', amphibian:'#76c4be', rock:'#b4a5b9' })[species]
    ?? ['#ffd09a','#ab6548','#ffc2a2','#8e5845','#e09a64'][seed%5];
  const ink = '#0b1023';
  const head = hair ?? ['#57394a','#ead7ad','#553c39','#1a2330','#b15a3a'][(seed>>>6)%5];
  const x = point.x*TILE, y = point.y*TILE;
  const put = (c,u,v,w=1,h=1) => fill(ctx,c,x+u,y+v,w,h);
  put('#222339',1,13,14,3);
  put(ink,3,7,10,7);
  put(ink,2,8,12,4);
  put(ink,4,13,3,step===1?1:3);
  put(ink,9,13,3,step===2?1:3);
  put(color,3,8,10,3);
  put(color,5,10,6,3);
  put('#faf3da',5,9,6);
  put('#384462',7,9,2,4);
  put(skin,3,11,2);
  put(skin,11,11,2);
  put(ink,3,0,10,8);
  put(ink,2,2,12,5);
  put(ink,5,-1,6,10);
  put(skin,4,3,8,4);
  put(skin,6,7,4);
  put(head,4,0,8,3);
  put(head,3,2,10,2);
  put(head,3,4,2,2);
  put(head,11,4,2,2);
  put('#fff2c84d',5,1,5);
  put(head,seed%2?5:8,4,2);
  if(facing==='up') put(head,4,3,8,4);
  else {
    const dir = facing==='left'?-1:facing==='right'?1:0;
    put(ink,5+dir,5,1,2);
    put(ink,10+dir,5,1,2);
  }
  if(species==='mubb'){
    put(ink,2,0,12,8);put('#8da8bc',3,0,10,3);put('#586781',5,6,6,2);
    if(facing!=='up')put('#ffb855',4,4,8);
  }else if(species==='proti'){
    put(ink,1,0,14,4);put(skin,2,0,12,3);put(skin,4,-2,8,3);put('#ffeeac',5,0,2);
  }else if(species==='tendu'||species==='insectoid'){
    put(skin,7,0,2,8);put(skin,3,-2,1,4);put(skin,12,-2,1,4);
    if(facing!=='up'){put(ink,3,2,3,5);put(ink,10,2,3,5);put('#8ffff0',4,3,1,3);put('#8ffff0',11,3,1,3)}
  }else if(species==='avian'&&facing!=='up')put('#ffad2e',7,5,2,3);
  if(point.player || point.recruit) {
    const mark=point.player?'#ffcb56':'#81ffce';
    put(ink,3,-8,10,4);
    put(ink,5,-4,6,2);
    put(mark,4,-7,8,2);
    put(mark,6,-5,4,2);
    put('#fffde9',6,-7,4);
  }
}

function paintArclightFixtures(ctx) {
  furnishings(ctx);
  sign(ctx, 'DISPATCH', 2, 0, '#9ee3dd');
  sign(ctx, 'VESTA', 7, 0, '#cbdb9a');
  sign(ctx, 'REPAIR BAY', 17, 0, '#f4c789');
  sign(ctx, 'THE COIL', 1, 9, '#f6ae94');
  sign(ctx, 'CLINIC', 19, 9, '#ade3bd');
  sign(ctx, 'CONTRACTS', 0, 6, '#c6c0ee');
  sign(ctx, 'DOCK OFFICE', 7, 6, '#d7dca2');
  sign(ctx, 'SUPPLIES', 20, 6, '#b1dccb');
  threshold(ctx, 4, 6, 2);
  threshold(ctx, 19, 6, 2);
  threshold(ctx, 3, 9, 2);
  threshold(ctx, 19, 9, 2);
  threshold(ctx, 11, 13, 3);
}

export function paintDeck(ctx, player, people, nearby, deck = ARCLIGHT_DECK) {
  deck.plan.forEach((row, y) => [...row].forEach((type, x) => tile(ctx, type, x, y, deck)));
  if (deck === ARCLIGHT_DECK) paintArclightFixtures(ctx);
  else {
    for (const [label, col, row, tone] of deck.signs) sign(ctx, label, col, row, COLORS[tone][3]);
    for (const door of deck.doors) threshold(ctx, ...door);
  }
  if (deck.plan[deck.airlock.y + 1]?.[deck.airlock.x] === '#') airlock(ctx, deck.airlock);
  else threshold(ctx, deck.airlock.x - 1, deck.airlock.y, 3);
  const walkers = [...people.map((person) => ({ point: person, look: person })), { point: player, look: player }];
  walkers.sort((a, b) => a.point.y - b.point.y);
  walkers.forEach(({ point, look }) => sprite(ctx, point, look));
  if (nearby) {
    const x = nearby.x * TILE;
    const y = nearby.y * TILE;
    fill(ctx, '#171d2b', x + 4, y - 8, 8, 6);
    fill(ctx, '#ffe3a0', x + 5, y - 7, 6, 3);
    fill(ctx, '#ffe3a0', x + 7, y - 4, 2, 1);
  }
}
