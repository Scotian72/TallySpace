import { PLATES as wingArt } from './keels-wing.js';
import { PLATES as wingAlert } from './keels-wing-alert.js';
import { equipmentOf } from '../data/fieldEquipment.js';
import { SPECIALISTS } from '../data/robotics.js';
import { formatTallies } from '../currency.js';
import { weaponKind } from '../engine/FlightEquipment.js';
import { hashString, portraitIdentity } from '../engine/Appearance.js';
export { hashString } from '../engine/Appearance.js';
// Procedural SVG art: icons, crew portraits, the sector map, and the ship
// schematic. Everything is drawn from game state, so there are no image files
// to ship and every crew member and ship looks consistent between sessions.

const attr = (v) => String(v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

// Unique ids for SVG pattern defs, so several drawings can share a page.
let svgUid = 0;
const uid = (prefix) => `${prefix}${(svgUid += 1)}`;

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function conditionColor(value) {
  if (value >= 70) return 'var(--good)';
  if (value >= 40) return 'var(--warn)';
  return 'var(--bad)';
}

// ------------------------------------------------------------------ icons
const ICON_PATHS = {
  day: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cash: '<circle cx="12" cy="12" r="9"/><path d="M8 8h8m-4 0v8"/>',
  loan: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
  rep: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  fuel: '<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M15 9h2.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V8l-3-3M8 7h4"/>',
  hull: '<path d="M12 3l8 3.5v5.5c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6.5z"/>',
  morale: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.3 2.1 2 3.5 2s2.5-.7 3.5-2M9 9.5h.01M15 9.5h.01"/>',
  crew: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.6 3.2-6 6.5-6s6 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.7.3 4.6 2.3 5 5.3"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 6.5-6.5M14.5 6.5L13 5a4 4 0 0 0-5.5 5.5L3 15l3 3 4.5-4.5"/>',
  warning: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  ship: '<path d="M12 2l4 7v9l-4 4-4-4V9z"/><path d="M8 13l-4 3v3l4-1M16 13l4 3v3l-4-1"/>',
  route: '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h6a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h6"/>',
  yard: '<path d="M3 21V9l6 3V9l6 3V5l6 3v13z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
  injury: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 7v10M7 12h10"/>',
  star: '<path d="M12 4l2.2 4.6 5 .6-3.7 3.4 1 5L12 15.2 7.5 17.6l1-5L4.8 9.2l5-.6z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  forward: '<path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/>',
  save: '<path d="M5 3h11l4 4v14H4V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3M8 21v-6h8v6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  radio: '<path d="M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7"/><circle cx="12" cy="12" r="1.5"/>',
  module: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16M4 9h5M4 15h5M14 9h3M14 13h3"/>'
};

export function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name] ?? ''}</svg>`;
}

// ---------------------------------------------------------------- portraits
const SKIN = {
  human: [['#f2c9a0', '#d9a477'], ['#c68a5a', '#a86d42'], ['#8d5a3b', '#6f432a'], ['#f5d6b8', '#dfb38d'], ['#5c3a27', '#432819']],
  mammalian: [['#b08560', '#8c6646'], ['#d1b08a', '#aa8b66'], ['#7d6a5a', '#5f4f42'], ['#e2c9a6', '#bba07d']],
  reptilian: [['#6f9b5a', '#547a43'], ['#4f8a7b', '#3a6a5e'], ['#9aa45a', '#7a8343'], ['#5d7d9b', '#465f78']],
  amphibian: [['#7fc7b5', '#5ea594'], ['#9ad07a', '#78ad5b'], ['#73a9d6', '#5689b4'], ['#c3b26b', '#a19050']],
  avian: [['#e8d9b5', '#c9b88f'], ['#c7cfd9', '#a6aebb'], ['#d9b38c', '#b8916b'], ['#a7c4d6', '#86a3b5']],
  rock: [['#8a8f99', '#6b707a'], ['#9c8f80', '#7c7062'], ['#6f7d86', '#55626a'], ['#a3968a', '#837669']]
};
const HAIR = ['#1f1a17', '#4a2f1f', '#8a5a2b', '#c9a35b', '#b9442f', '#d9d4cc', '#2f3d5c', '#6b3f7a'];
const ROLE_COLOR = { command: '#38bdf8', navigation: '#a78bfa', engineering: '#f59e0b', operations: '#34d399', generalist: '#94a3b8' };

// Pixel portraits retain the saved complexion, hair, insignia, kit and morale.
function watchPortrait({crew,sp,seed,size,age,skin,shade,hair,uniform,trim,suit,kit,specialty}) {
  const ink='#101426', cloud='#e5e9dc', gold='#ffcb66', blue='#76e4ea';
  const mix=(from,to,t)=>'#'+[1,3,5].map(k=>Math.round(parseInt(from.slice(k,k+2),16)*(1-t)+parseInt(to.slice(k,k+2),16)*t).toString(16).padStart(2,'0')).join('');
  if (skin==="#5c3a27" || skin==="#8d5a3b") { skin=mix(skin,"#ee955d",.22); shade=mix(shade,"#c76844",.17); }
  const deep=mix(shade,'#391936',.46), warm=mix(skin,'#ffda9a',.32), dark=mix(hair,ink,.58), light=mix(hair,'#ffde9e',.38);
  const rects=[];
  function box(c,...boxes) {
    rects.push('<path fill="'+c+'" d="'+boxes.map(([x,y,w=1,h=1])=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z').join('')+'"/>');
  }
  const style=(seed>>>19)%6, flip=seed%2;
  const accent=crew.isFounder?gold:uniform;
  box('#101c30',[0,0,32,32]);
  box(mix(uniform,ink,.77),[1,1,30,30]);
  box(mix(uniform,ink,.58),[1,16,30,1],[1,19,30,12]);
  const backdrop=(seed>>>4)%4;
  const frameColor=mix(uniform,ink,.43);
  if(backdrop===0)box(frameColor,[2,6,3,20],[6,2,1,25],[26,2,2,22],[29,10,1,17]);
  if(backdrop===1)for(let i=0;i<5;i++)box(frameColor,[2,7+i*4,28,2]);
  if(backdrop===2){box(frameColor,[1,6,30,2],[3,8,26,2],[5,10,22,2]);box('#22324c',[1,20,30,5]);}
  if(backdrop===3)for(let i=0;i<6;i++)box(frameColor,[1+i*5,1,2,23]);
  box(mix(uniform,cloud,.41),[3,21,1,2],[3,24],[28,17,1,3],[28,22]);
  // Department scenery lives behind the face, including alien crests.
  if(crew.post==='pilot'||crew.post==='navigator'){
    box('#07142a',[2,3,28,16]);
    for(let j=0;j<14;j++)box(j%3?frameColor:cloud,[3+(seed%13+13*j)%26,4+(j*5+seed%11)%14]);
    box('#486882',[3,3,2,17],[27,3,2,17],[5,16,22,2]);
    box(blue,[5,17,3],[24,17,2]);
  }else if(crew.post==='medic'||crew.post==='rescue'){
    box('#32566b',[2,4,28,13]);box(ink,[3,6,26,10]);
    box('#58e3be',[3,12,2],[5,9,1,4],[6,11,1,3],[7,12,20],[27,8,1,5],[28,11,1,4]);
  }else if(crew.post==='engineer'||crew.post==='quartermaster'){
    for(const x of [2,26]){
      box(ink,[x,4,4,18]);box('#526070',[x+1,4,2,17]);
      for(const y of [6,13,20])box('#d9874d',[x,y,4,2]);
    }
  }else if(crew.post==='science'||crew.post==='signals'){
    box('#1a2647',[2,4,28,14]);
    for(const x of [3,26])for(let y=5;y<17;y+=3)box(y%2?'#82dde1':'#988adc',[x,y,1+(seed+y)%4]);
  }
  if(crew.broker){
    box('#1a152d',[1,4,30,14]);
    for(const x of [2,25])for(let y=6;y<=16;y+=4){
      box('#574662',[x,y,5,3]);box(crew.broker==='night'?'#ca89f6':gold,[x+1,y,2]);
    }
  }
  box('#739aae',[2,2,4],[2,3,1,2],[26,2,4],[29,3,1,2]);
  rects.push(flip ? '<g transform="translate(32 0) scale(-1 1)">' : '<g>');
  // Flight jacket, raised collar and harness.
  box(ink,[1,30,30,2],[3,27,26,3],[6,25,20,3],[9,22,15,5]);
  box(uniform,[3,29,8,3],[5,27,5,2],[8,26,16,3],[23,27,4,5],[27,29,2,3]);
  box('#25334b',[8,28,15,4],[10,23,13,6],[23,29,2,3]);
  box(suit?trim:'#5685a1',[5,27,4],[10,24,2,4],[12,28,2,2],[14,30,2,2],[20,28,2,2],[19,30,1,2],[23,26,3],[26,27,1,2]);
  box(deep,[13,20,8,6],[15,26,5,1],[17,27,2]); box(shade,[18,22,3,3],[18,25,2]);
  if (crew.isCaptain) box(gold,[4,29,4],[4,31,4]);
  if (kit && ['slate','meter'].includes(kit.icon)) box(kit.price?blue:'#d4a4ff',[22,29,3,2]);
  if (suit) box(trim,[8,29,1,3],[25,29,1,3],[16,31,3]);
  // Three-quarter face. The near ear sits on the left.
  box(ink,[9,7,15,13],[11,5,11,17],[13,20,9,3],[15,22,6,2],[7,13,4,5],[8,18,4],[23,10,2,7]);
  box(deep,[10,9,13,10],[11,17,11,4],[13,21,8],[15,22,5],[8,14,3,4]);
  box(shade,[12,8,11,10],[13,17,9,3],[15,19,6,3],[9,15,2,2],[23,11,1,5]);
  box(skin,[13,9,10,4],[14,13,9,5],[15,17,7,3],[17,20,4],[16,21,4],[11,11,2,4],[8,14,2]);
  box(warm,[18,9,5,3],[20,12,3],[14,16,3],[18,17,2],[22,16],[18,21,2]);
  box(deep,[12,12,5],[16,13],[20,12,3],[17,17,2],[17,20,2]);
  box(ink,[13,12,3],[21,12,2],[13,14,4],[20,14,3]);
  box(cloud,[13,15,3],[20,15,2]);box(ink,[15,14,2,2],[21,14,2,2]);
  box(shade,[18,14,1,3],[17,16],[21,18]);
  const mood=crew.morale??60;
  box('#422133',[16,19,4],[20,mood<30?20:mood>=60?18:19]);
  if (sp==='human' && (seed>>>9)%5===1) box(dark,[11,17,1,3],[12,19,2,2],[14,20,2,2],[16,21,5,2],[21,20],[16,18,3]);
  if (specialty==='Android') {
    box(ink,[8,7,16,6],[10,4,12,5],[7,12,4,7],[12,18,2,4],[14,21,2,2]);
    box('#57708a',[9,7,14,5],[11,5,10,3],[8,13,3,5],[13,18,2,3],[15,21,2,2]);
    box('#a7bfd0',[11,6,9,2],[18,8,5,3],[19,11,2],[16,21,5]);
    box(blue,[9,13,1,4],[16,8,3],[15,14,2],[21,14,2]);
  } else if (sp==='mammalian') {
    box(ink,[8,4,3,9],[9,6,5,3],[11,8,12,2],[21,4,3,9],[19,6,4,3]);
    box(shade,[9,6,2,6],[10,8,12,3],[21,7,2,5],[22,5]);
    box('#f49786',[10,8,1,3],[22,8,1,3]);box(warm,[15,17,8,2],[17,16,5]);box(ink,[18,16,3],[19,17]);
    box(deep,[10,17,3],[12,19,2],[15,10,2,2],[19,10,2]);
  } else if(sp==='avian'){
    box(ink,[7,5,9,3],[10,3,9,3],[15,2,6,4],[18,4,5,6]);
    box(hair,[9,6,7,2],[12,4,8,3],[16,3,4],[13,7,9,3],[18,5,4]);
    box(light,[12,4,5],[10,6,4],[17,3,3]);
    box(ink,[18,16,5,4],[21,18,4,3]);box(gold,[18,16,4,2],[20,18,4],[23,19]);box('#c77239',[19,18],[20,19,3]);
  } else if(sp==='rock'){
    box(ink,[6,10,5,9],[9,6,15,5],[12,3,7,3],[17,5,5]);box(shade,[7,11,4,7],[10,7,12,5],[13,4,5,4]);
    box(warm,[13,4,4],[17,6,4],[18,7,5,3],[11,7,3],[8,11,2,3],[21,16,2,3]);
    box(deep,[14,6,2,3],[15,9,2],[11,16,2,4],[13,19,2,3]);box(blue,[14,14,2],[21,14,2]);
  } else if(sp==='amphibian'){
    box(ink,[7,8,10,8],[9,6,6,3],[19,7,7,9],[20,6,5]);
    box(skin,[8,9,8,6],[10,7,5,3],[20,8,5,7],[21,7,3],[10,16,14,2]);
    box(gold,[10,10,5,4],[21,10,3,4]);box(ink,[12,10,2,4],[22,10,2,4]);box(cloud,[12,10],[22,10]);
    box(deep,[8,17,4],[9,19,3],[16,16],[19,16]);
  } else if(sp==='reptilian'){
    box(ink,[7,7,17,3],[9,5,12,2],[11,3,4,2],[7,10,4,4],[22,15,5,5]);
    box(shade,[8,8,15,3],[10,6,10,3],[12,4,2,2],[8,10,4,4],[22,16,4,3]);
    box(warm,[13,7,7],[17,8,5],[20,16,5],[11,9,2]);box(gold,[13,14,4,2],[20,14,3,2]);box(ink,[15,14,1,2],[21,14,1,2],[24,17],[20,19,6]);
  } else {
    // A swept fringe, curls, undercut, cropped hair, topknot or long hair.
    if(style===4){box(ink,[6,3,8,6],[7,2,6]);box(dark,[7,4,6,4]);box(hair,[8,3,5,3]);box(light,[8,3,3]);}
    if(style===5){box(ink,[6,9,4,16],[7,24,5]);box(dark,[7,11,2,13],[9,19,2,5]);box(hair,[7,12,1,8]);}
    box(ink,[7,8,5,6],[8,6,16,4],[10,4,12,4],[12,3,8],[23,7,2,3]);
    box(dark,[8,9,4,5],[9,7,14,3],[11,5,10,3],[12,4,8,3],[11,11,1,5]);
    box(hair,[9,8,5,3],[10,6,12,3],[12,5,8],[14,4,4],[8,10,2]);
    box(light,[13,5,5],[11,6,3],[10,7,2],[19,6,2]);
    if(style===0||style===5){box(dark,[12,9,6,2],[12,11,2],[18,9,2]);box(hair,[12,8,6,2],[12,10,3],[17,7,3,2]);box(light,[15,7,3],[13,8,2]);}
    if(style===1){box(ink,[8,4,4,3],[18,3,4,3],[6,8,3,4],[22,5,3,4]);box(hair,[9,5,3,4],[18,4,3,4],[22,6,2,3],[7,9,3,3],[14,8,3,3]);box(light,[9,5,2],[18,4,2],[22,6],[13,8,2]);}
    if(style===2){box(shade,[9,11,2,3],[11,10,2,3]);box(hair,[12,3,10,5],[21,4,3,3]);box(light,[14,3,7],[20,4,3],[12,5,4]);}
  }
  // Brow ridges, antennae, ear shapes and optical hardware distinguish crew
  // even when two people share the same complexion and duty colour.
  const crest=(seed>>>10)%4;
  if(specialty==='Android'){
    const lens=[blue,gold,'#b8fa8b','#ff99ce'][crest];
    const casing=['#627c96','#98614b','#627d71','#81769d'][(seed>>>14)%4];
    box(casing,[10,8,6,4],[12,5,8,2],[19,7,4,2],[13,18,2,3]);
    box(ink,[12,13,12,3],[13,12,4],[20,12,3]);
    box(lens,[14,14,crest===0?9:3],[21,14,2],[9,14,1,3]);
    if(crest===1)box(casing,[6,10,3,6],[7,4,1,6],[23,5,1,6]);
    if(crest===2)box(lens,[15,8,5],[17,7,1,4],[17,19,4]);
    if(crest===3)box(ink,[12,18,11,3],[15,21,6]);
  } else if(sp==='mammalian'){
    if(crest===0)box(hair,[7,2,2,11],[8,3,3,2],[22,2,2,5],[23,3,2,9]);
    if(crest===1)box(shade,[6,5,6,5],[20,5,6,4]);
    if(crest===2)box(warm,[11,18,3,3],[12,20,3,2],[20,20,3,2],[14,21,7,2]);
  } else if(sp==='reptilian'||sp==='amphibian'){
    const frill=[light,shade,warm,deep][crest];
    if(crest===1)box(frill,[6,8,2,8],[4,7,2,4],[5,13,2,5],[24,7,2,4]);
    if(crest===2)box(frill,[10,5,12,2],[11,3,2,2],[15,2,2,4],[20,4,2,2]);
    if(crest===3)box(frill,[6,15,4,2],[4,16,4,3],[8,19,4,2],[10,21,4]);
    box(['#f1ab3d','#9cf2e2','#c6ef88','#fea897'][(seed>>>17)%4],sp==='reptilian'?[13,15,2]:[10,11,2]);
  } else if(sp==='avian'){
    if(crest===1)box(light,[5,3,14,2],[9,2,6],[7,6,5]);
    if(crest===2)box(hair,[9,3,3,4],[13,1,2,4],[17,2,3,5]);
    if(crest===3)box(dark,[9,11,6,2],[19,11,4,2],[8,13,3,4]);
  } else if(sp==='rock'){
    box([light,blue,'#c0bbd5',warm][crest],[10,7,2+crest,3],[13,9,2,1+crest],[9,15,1,3]);
    if(crest===1)box(shade,[8,4,6,4],[11,2,3,6],[18,4,3,3],[20,3,2,4]);
  }
  // Natural cheek and temple markings use independent bits of the saved seed.
  const fleck = [warm,deep,mix(skin,'#e88252',.6),mix(shade,'#6ed4de',.55)][(seed>>>7)%4];
  if (sp!=='human' || seed%5===0) {
    box(fleck,[12,16,1+(seed>>>12)%3],[13,17+(seed>>>16)%2],[21,11,1+(seed>>>14)%2]);
    if (seed&256) box(fleck,[16,9,1+(seed>>>8)%4],[17,10]);
  }
  if(age>=48)box(age>=60?cloud:'#a6a8ad',[9,11,2,2],[10,13],[22,9]);
  // The same saved seed supplies personal details at every scale, including the
  // viewscreen version of an NPC before they have joined a watch.
  const accent2=mix(uniform,cloud,.38);
  const collar=(seed>>>23)%4;
  if(collar===0){
    box(ink,[3,26,5,3],[24,25,4,4]);box(accent2,[4,26,4],[24,25,3]);
    box(uniform,[4,27,3],[24,26,2]);
  }else if(collar===1){
    box(ink,[6,23,6,4],[22,23,5,4]);box(uniform,[7,23,4,2],[23,24,3]);
    box(accent2,[8,25,3],[22,25,3]);
  }else if(collar===2){
    box(ink,[8,24,5,4],[20,24,5,4]);box(uniform,[8,25,4,2],[21,25,4,2]);
    box(accent2,[10,26,2],[21,26,2]);
  }else{
    box(accent2,[6,27,4],[8,28,3],[23,26,3],[24,27,3]);
    box(ink,[4,29,4,3],[26,28,3,4]);
  }
  if(sp==='human' && specialty!=='Android'){
    const detail=(seed>>>25)%8;
    if(detail===0){
      box(ink,[10,12,8],[19,12,6],[10,13,1,4],[17,13,1,4],[19,13,1,4],[24,13,1,4],[11,17,6],[20,17,4],[17,13,3]);
      box(blue,[11,13,3],[20,13,2]);
    }
    if(detail===1){box(deep,[12,10],[13,11],[14,12],[15,16],[16,17]);box(warm,[14,11],[17,17]);}
    if(detail===2){box(deep,[12,16],[15,17],[21,17],[23,16]);box(gold,[8,17,1,2]);}
    if(detail===3){box(dark,[8,10,3,6],[9,16,3,3],[11,18,2,3],[13,20,2,2]);box(hair,[9,15,2,2],[10,18,1,2]);}
    if(detail===4){box(dark,[14,18,4],[19,18,3],[14,19],[21,19]);box(light,[15,18],[20,18]);}
    if(detail===5){box(light,[18,5,2,4],[17,6,2,3],[16,8,2,3],[15,9,2,2]);box(cloud,[18,5,2]);}
    if(detail===6){box(ink,[7,6,18,3],[9,4,15,3],[12,3,9],[21,8,6,2]);box(uniform,[8,6,15,2],[10,5,12],[13,4,7]);box(gold,[19,5,3,2]);}
    if(detail===7)box(gold,[8,16,2],[9,18,1,2],[10,19]);
    if(age>=55)box(age>=65?cloud:'#ac9898',[11,7,1,3],[10,8],[14,5,2],[11,11,1,2]);
    if((crew.fatigue??0)>=70)box(deep,[13,16,4],[20,16,3]);
    if(mood<35)box(ink,[13,11],[14,12,2],[16,13],[22,11],[21,12]);
    if(mood>85)box(cloud,[17,19,3]);
  }
  if(specialty==='Android'){
    box(ink,[12,8,5,3],[9,18,3,2]);
    box(['#ff9286',blue,'#8deabf',gold][crest],[13,9,2,1],[9,18,2],[23,10,1,2]);
  }
  if(crew.post==='medic'||crew.post==='rescue'){
    box(cloud,[5,26,5,5]);box('#c83a41',[6,28,3],[7,27,1,3]);
  }
  if(crew.post==='pilot'||crew.post==='navigator'||crew.post==='negotiator'||crew.post==='signals'){
    box(ink,[6,11,4,7],[8,18,2,2],[10,19,4],[13,18,2,2]);
    box(uniform,[6,12,3,5]);box(blue,[7,13,1,2],[13,18]);
  }
  if(crew.post==='engineer'){box(ink,[3,29,10,2]);box(gold,[4,29,2],[7,29,2],[10,29,2]);}
  if(crew.post==='boarding'||crew.post==='security'){
    box(ink,[3,25,7,5],[23,24,6,5]);box('#646b86',[4,26,5,2],[24,25,4,2]);box(uniform,[4,26,4],[24,25,4]);
  }
  if(crew.post==='science')box('#c9b5ff',[6,27,4],[7,26,2],[7,28,2],[6,29,4]);
  if(crew.post==='executive')box(gold,[5,29,4],[24,28,4]);
  if(crew.post==='quartermaster'||crew.post==='steward')box(uniform,[12,28,9],[14,29,5],[15,30,3]);
  if(crew.post==='pilot'){
    box(ink,[4,26,7,5],[24,25,5,6]);box('#c55f31',[5,27,5,3],[25,26,3,4]);
    box('#ffb25a',[6,27,4],[26,26,2]);box(blue,[6,29],[8,29]);
  }
  if(crew.post==='signals'){
    box(ink,[6,5,1,7],[4,9,2,5]);box(blue,[6,5],[4,9]);
    box(gold,[7,28,1,2],[9,27,1,3],[11,26,1,4]);
  }
  if(crew.isCaptain)box(gold,[4,29,5],[4,31,5],[24,28,4]);
  if(suit){
    if(suit.injury && suit.injury<1){box(ink,[2,28,4,4],[26,27,4,5]);box(trim,[3,28,2,3],[27,27,2,4]);}
    if(suit.fatigue && suit.fatigue<1){box(trim,[9,27,2,3],[11,29,2,3],[22,27,2,3],[20,29,2,3]);}
  }
  if(kit?.icon==='slate'||kit?.icon==='meter'){
    box(ink,[19,27,6,5]);box(trim,[20,28,4,3]);box(ink,[21,29,2,1]);
    box(kit.icon==='slate'?blue:gold,[20,28,3]);
  }
  if (specialty==='Augmented human') box(blue,[10,15,2,1],[11,16,1,2],[12,18]);
  if(kit?.icon==='visor'||kit?.icon==='sight'){
    const start=kit.icon==='visor'?11:19;
    box(ink,[start,13,25-start,4]);box('#2e6480',[start+1,14,23-start,2]);
    box(kit.price?blue:'#efa4ff',[start+1,14,23-start],[start+2,15]);
  }
  if(suit?.icon==='rig'){
    box(ink,[3,25,7,7],[23,24,6,8]);box('#ef863e',[4,26,5,5],[24,25,4,6]);
    box(gold,[4,27,5],[24,26,4]);box(cloud,[4,29,5],[24,28,4]);
  }
  if(kit?.icon==='loupe'){
    box(ink,[18,11,9,7],[25,13,4,3]);box('#397a94',[19,12,7,5]);box(blue,[20,12,4,4]);box(cloud,[20,12,2]);
  }
  if(kit?.icon==='punch'){box(ink,[18,25,6,7]);box(gold,[19,26,4,5]);box('#ca5246',[20,28,2,2]);}
  if(crew.broker){
    box(ink,[3,24,7,5],[23,24,6,5]);box(crew.broker==='night'?'#bc93ff':gold,[4,25,5,3],[24,25,4,3]);
    box(cloud,[4,26,3],[24,26,3]);box(ink,[5,11,3,7],[6,18,4,2]);box(blue,[6,12,1,4]);
  }
  if(crew.injuredDays>0){box(cloud,[16,9,6,2]);box('#d55144',[19,9,1,2]);}
  rects.push('</g>');
  if(crew.isFounder)box(accent,[26,5,5],[28,3,1,5],[27,4,3,3]);
  return '<svg class="avatar" width="'+size+'" height="'+size+'" viewBox="0 0 32 32" shape-rendering="crispEdges" role="img" aria-label="'+attr(crew.name)+'" data-portrait="'+sp+'-'+seed+'">'+rects.join('')+'</svg>';
}

export function avatar(crew, size = 56, age = null) {
  const { seed, species: sp } = portraitIdentity(crew);
  const r = seeded(seed);
  const pick = (list) => list[Math.floor(r() * list.length)];
  const [skin, shade] = pick(SKIN[sp]);
  const hair = pick(HAIR);
  const specialty = crew.specialistId ? SPECIALISTS.find(row=>row.id===crew.specialistId)?.identity : crew.identity;
  const kit = equipmentOf(crew,'kit');
  const suit = equipmentOf(crew,'suit');
  const trim = suit ? (suit.price ? '#e4b564' : '#cba8ff') : '#8be3fb';
  const uniform = crew.broker ? ['#e79356','#8fb2ef','#69bcac','#b999dc','#c27a81'][(seed>>>11)%5] : ({ negotiator:'#9ecc69',rescue:'#f6a358',boarding:'#ce7070',science:'#ae87ed',signals:'#64cad6',executive:'#ffe097',quartermaster:'#ef8958',steward:'#9ed9c2',pilot:'#63a2ed', tactical:'#cf645e', security:'#cf645e', medic:'#3abcb3', engineer:'#e99437', navigator:'#a78bfa' })[crew.post ?? crew.rolePreference] ?? ROLE_COLOR[crew.rolePreference] ?? ROLE_COLOR.generalist;
  return watchPortrait({crew,sp,seed,size,age,skin,shade,hair,uniform,trim,suit,kit,specialty});
}

// ---------------------------------------------------------------- sector map
import { skyChart, symbol } from './WorldArt.js';

export function securityColor(sec) {
  if (sec >= 70) return '#22c55e';
  if (sec >= 45) return '#eab308';
  if (sec >= 30) return '#f97316';
  return '#ef4444';
}

// `canTravelTo` lists systems the player can click to fly to right now.
// `world` (optional) is the living Reach: current security and fuel, closed
// or slow lanes, and condition marks per station.
// `systems` are the stations of one region. `gates` are that region's jump
// gates: { station, to, x, y, label, locked } drawn as a portal at the edge.
// `region` = { name, nebula: [colour, colour] } for the backdrop.
export function sectorMap({ systems, systemById, ship, progress = 0, canTravelTo = [], highlight = null, destinationHint = null, world = null, gates = [], region = null, showOwners = false, route = [], fleetRoute = [], points = [], fleet = [], serviceLane = null, chainLane = null, traffic = [], tenderLanes = [], recovery = [], dispatch = false, lookupLane = null, pins = [] }) {
  const lanes = new Set();
  const visible = new Set(systems.map((x) => x.id));
  let laneSvg = '';
  systems.forEach((a) => a.connectedSystems.forEach((id) => {
    if (!visible.has(id)) return;
    const key = [a.id, id].sort().join('|');
    if (lanes.has(key)) return;
    lanes.add(key);
    const b = systemById[id];
    const active = ship.travelPlan && [ship.travelPlan.from, ship.travelPlan.to].sort().join('|') === key;
    const state = world?.lane(a.id, id);
    laneSvg += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="lane ${serviceLane === key ? 'lane--service' : ''} ${chainLane === key ? 'lane--chain' : ''} ${tenderLanes.includes(key) ? 'lane--tender' : ''} ${active ? 'lane--active' : ''} ${route.includes(key) ? 'lane--route' : ''} ${fleetRoute.includes(key) ? 'lane--fleet-route' : ''} ${state ? `lane--${state}` : ''}"/>`;
    if (lookupLane === key) laneSvg += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="lane-lookup"/>`;
    if (state === 'closed') laneSvg += `<text x="${((a.x + b.x) / 2).toFixed(0)}" y="${((a.y + b.y) / 2 + 4).toFixed(0)}" class="lane-mark">✕</text>`;
  }));

  let nodes = '';
  gates.forEach((g) => {
    const a = systemById[g.station];
    const active = ship.travelPlan && [ship.travelPlan.from, ship.travelPlan.to].sort().join('|') === [g.station, g.to].sort().join('|');
    const state = world?.lane(g.station, g.to);
    const key = [g.station, g.to].sort().join('|');
    laneSvg += `<line x1="${a.x}" y1="${a.y}" x2="${g.x}" y2="${g.y}" class="lane lane--gate ${active ? 'lane--active' : ''} ${route.includes(key) ? 'lane--route' : ''} ${fleetRoute.includes(key) ? 'lane--fleet-route' : ''} ${state === 'closed' || state === 'restricted' ? `lane--${state}` : ''}"/>`;
    if (lookupLane === key) laneSvg += `<line x1="${a.x}" y1="${a.y}" x2="${g.x}" y2="${g.y}" class="lane-lookup"/>`;
    const clickable = canTravelTo.includes(g.to);
    const hl = highlight === g.to;
    nodes += `<g class="node gate-node ${clickable ? 'node--click' : ''} ${g.locked ? 'gate-node--locked' : ''}" ${clickable ? `data-travel="${g.to}" tabindex="0" role="button" aria-label="${attr(g.label)}"` : ''} transform="translate(${g.x} ${g.y})">
      <title>${attr(g.label)}${g.blocker ? ` · ${attr(g.blocker)}` : ''}</title>
      ${hl ? '<circle r="20" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="4 3"/>' : ''}
      <circle r="13" fill="#0b1224" stroke="#a78bfa" stroke-width="2.5"/>
      <circle r="7" fill="none" stroke="#c4b5fd" stroke-width="1.5" stroke-dasharray="3 2" class="gate-spin"/>
      ${g.locked ? '<path d="M-3 1h6v5h-6z M-2 1v-2a2 2 0 0 1 4 0v2" fill="none" stroke="#e2e8f0" stroke-width="1.3"/>' : ''}
      <text y="${g.y < 60 ? 28 : -18}" x="${g.x < 60 ? 6 : 0}" class="node-sub gate-label" style="text-anchor:${g.x < 60 ? 'start' : 'middle'}">${attr(g.label)}</text>
    </g>`;
  });
  systems.forEach((s) => {
    const here = !ship.travelPlan && ship.location === s.id;
    const target = ship.travelPlan?.to === s.id;
    const clickable = canTravelTo.includes(s.id);
    const sec = world ? world.security(s.id) : s.security;
    const color = securityColor(sec);
    const marks = world ? world.marks(s.id) : [];
    const owner = showOwners ? world?.owner?.(s.id) : null;
    const hl = highlight === s.id || destinationHint === s.id;
    nodes += `<g class="node ${clickable ? 'node--click' : ''}" ${clickable ? `data-travel="${s.id}" tabindex="0" role="button" aria-label="${dispatch ? 'Select' : 'Fly to'} ${attr(s.name)}"` : ''} transform="translate(${s.x} ${s.y})">
      <circle r="26" fill="${color}" opacity="0.07"/>
      ${here || target || hl ? `<circle r="20" fill="none" stroke="${here ? '#38bdf8' : '#fde047'}" stroke-width="2" stroke-dasharray="${here ? '0' : '4 3'}" class="${here ? 'pulse' : ''}"/>` : ''}
      <circle r="14" fill="#0b1224" stroke="${color}" stroke-width="3"/>
      ${symbol(s)}
      ${pins.includes(s.id) ? '<path d="m-13 -18 -4 -3 4 -3 4 3z" fill="#fbbf24"><title>Pinned port</title></path>' : ''}
      ${s.yard ? `<g transform="translate(9 -20)"><rect x="0" y="0" width="16" height="13" rx="3" fill="#0b1224" stroke="#f59e0b"/><path d="M3 10V6l3 1.5V6l3 1.5V4l4 2v4z" fill="#f59e0b"/></g>` : ''}
      <text y="33" x="${Math.max(71-s.x,Math.min(0,529-s.x))}" class="node-label">${attr(s.short ?? s.name)}</text>
      <text y="${s.y>330 ? -22 : 47}" x="${Math.max(74-s.x,Math.min(0,526-s.x))}" class="node-sub chart-fuel">SEC ${sec} · FUEL ${formatTallies(world ? world.fuel(s.id) : s.fuelPrice)}</text>
      ${owner ? `<text y="${s.y>318 ? -24 : 61}" class="node-sub" style="fill:${attr(owner.color)}">${attr(owner.label)}</text>` : ''}
      ${marks.length ? `<g transform="translate(-30 4)"><title>${attr(marks.map((m) => m.label).join(', '))}</title><circle r="7" fill="#0b1224" stroke="${marks.some((m) => m.tone === 'bad') ? '#f97316' : '#22c55e'}" stroke-width="2"/><text y="3.5" class="node-mark">!</text></g>` : ''}
    </g>`;
  });

  let shipSvg = '';
  const plan = ship.travelPlan;
  // Off-map ends of a gate jump are drawn at the portal.
  const point = (id, other) => (visible.has(id) ? systemById[id] : gates.find((g) => g.to === id && g.station === other) ?? null);
  const from = point(plan ? plan.from : ship.location, plan?.to);
  const to = plan ? point(plan.to, plan.from) : from;
  const t = plan ? Math.max(0.04, Math.min(0.96, progress)) : 0;
  const x = from && to ? from.x + (to.x - from.x) * t : 0;
  const y = from && to ? from.y + (to.y - from.y) * t : 0;
  const angle = plan && from && to ? (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 90 : -45;
  // Action points along the lane you're flying.
  if (plan && from && to) {
    points.forEach((pt) => {
      const px = from.x + (to.x - from.x) * pt.t;
      const py = from.y + (to.y - from.y) * pt.t;
      laneSvg += `<g class="ap ap--${pt.tone}" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><title>${attr(pt.label)}</title><rect x="-4.5" y="-4.5" width="9" height="9" transform="rotate(45)"/></g>`;
    });
  }
  const offset = plan ? '' : 'translate(-22 -22)';
  if (from && to) shipSvg = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) ${offset} rotate(${angle.toFixed(1)})" class="map-ship">
    <path fill="#ffc96e" stroke="#151d31" stroke-width="1.4" d="M-2 -12h4v4h2v5h3v3h2v7H4V5h-8v2h-5V0h2v-3h3v-5h2Z"/>
    <path fill="#eef8f7" d="M-2 -8h4V3h-4Z"/><path fill="#137791" d="M-2 -5h4v4h-4Z"/>
    ${plan ? '<path d="M-2 6 L0 13 L2 6" fill="#f97316" class="flame"/>' : ''}
  </g>`;

  const berths = new Map();
  const fleetSvg = fleet.map(({ ship: other, assigned, group, selected, duty }) => {
    const flight = other.travelPlan;
    const origin = point(flight?.from ?? other.location, flight?.to);
    const arrival = flight ? point(flight.to, flight.from) : origin;
    if (!origin || !arrival) return '';
    const fraction = flight ? Math.min(0.96, (flight.totalDays - flight.daysRemaining + 0.5) / flight.totalDays) : 0;
    const key = flight ? `${flight.from}>${flight.to}` : other.location;
    const number = berths.get(key) ?? 0;
    berths.set(key, number + 1);
    const x = origin.x + (arrival.x - origin.x) * fraction + (flight ? 10 : origin.x > 480 ? -25 : 22) + number % 4 * 8;
    const y = origin.y + (arrival.y - origin.y) * fraction - 18 - Math.floor(number / 4) * 7;
    const affiliation = duty ?? (assigned ? 'scheduled service ship' : group ?? 'fleet ship');
    return `<g class="map-fleet" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" role="img" aria-label="${attr(other.name)}, ${attr(affiliation)}">
      <title>${attr(other.name)} · ${attr(affiliation)}</title>
      ${selected ? '<circle r="7" fill="#0f172a" stroke="#7dd3fc" stroke-width="1.5"/>' : ''}
      <path d="M0 -6 L5 4 L0 2 L-5 4 Z" fill="${assigned ? '#fcd34d' : group ? '#67e8f9' : '#a5b4fc'}" stroke="#0f172a" stroke-width="1"/>
    </g>`;
  }).join('');

  const recoverySvg = recovery.map(({ name, clue, rescue }) => {
    const port = systemById[clue];
    const label = rescue ? `Crew rescue lead for ${name}` : `Last sighting of ${name}`;
    return `<g transform="translate(${port.x - 18} ${port.y - 18})" role="img" aria-label="${attr(label)}">
      <title>${attr(label)}</title><circle r="7" fill="${rescue ? '#203a49' : '#54272a'}" stroke="${rescue ? '#67e8f9' : '#fb923c'}" stroke-width="1.5"/>
      <text class="node-mark" y="3">${rescue ? '!' : '?'}</text></g>`;
  }).join('');

  const carrierSvg = traffic.map(({ from, to, name, progress: transit }) => {
    const origin = point(from, to);
    const arrival = point(to, from);
    if (!origin || !arrival || (!visible.has(from) && transit < 0.5) || (!visible.has(to) && transit > 0.5)) return '';
    const fraction = visible.has(from) && visible.has(to) ? transit : visible.has(from) ? transit * 2 : (transit - 0.5) * 2;
    const x = origin.x + (arrival.x - origin.x) * fraction;
    const y = origin.y + (arrival.y - origin.y) * fraction;
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" role="img" aria-label="${attr(name)}, in transit">
      <title>${attr(name)}</title><path d="M0 -7 L7 0 L0 7 L-7 0 Z" fill="#99f6e4" stroke="#134e4a" stroke-width="2"/>
    </g>`;
  }).join('');

  const [n1, n2] = region?.nebula ?? ['#7c3aed', '#0ea5e9'];
  return `<svg class="sector-map" viewBox="0 0 600 380" role="img" aria-label="Sector map of ${attr(region?.name ?? 'the Tally Reach')}">
    <defs><radialGradient id="neb1" cx="0.7" cy="0.3" r="0.6"><stop offset="0" stop-color="${n1}" stop-opacity="0.22"/><stop offset="1" stop-color="${n1}" stop-opacity="0"/></radialGradient>
    <radialGradient id="neb2" cx="0.2" cy="0.8" r="0.5"><stop offset="0" stop-color="${n2}" stop-opacity="0.18"/><stop offset="1" stop-color="${n2}" stop-opacity="0"/></radialGradient></defs>
    <rect width="600" height="380" fill="#030712"/>
    <rect width="600" height="380" fill="url(#neb1)"/><rect width="600" height="380" fill="url(#neb2)"/>
    ${skyChart(region?.id ?? 'reach')}
    ${laneSvg}${nodes}${shipSvg}${fleetSvg}${carrierSvg}${recoverySvg}
  </svg>`;
}

// ------------------------------------------------------------ ship schematic
// Rooms are laid out on a 0-100 grid inside each hull silhouette.
const LAYOUTS = {
  'old-freighter': {
    hull: 'M8 38 L20 26 L150 26 L160 20 L250 20 L262 30 L262 70 L250 80 L160 80 L150 74 L20 74 L8 62 Z',
    rooms: {
      bridge: [12, 38, 26, 24], sensors: [40, 30, 22, 18], crewQuarters: [40, 52, 22, 18], medicalBay: [64, 30, 20, 18],
      lifeSupport: [64, 52, 20, 18], cargoBay: [86, 30, 70, 40], weaponsBay: [158, 24, 22, 14], engineeringBay: [158, 40, 32, 30],
      reactor: [192, 26, 30, 48], engines: [224, 24, 34, 52]
    }
  },
  'old-corvette': {
    hull: 'M6 50 L40 24 L120 18 L150 8 L200 10 L240 26 L262 34 L262 66 L240 74 L200 90 L150 92 L120 82 L40 76 Z',
    rooms: {
      bridge: [22, 40, 26, 20], sensors: [50, 30, 22, 18], weaponsBay: [50, 52, 22, 18], crewQuarters: [74, 28, 24, 20],
      medicalBay: [74, 52, 24, 20], lifeSupport: [100, 26, 24, 22], cargoBay: [100, 52, 40, 22], engineeringBay: [142, 20, 30, 28],
      reactor: [174, 28, 30, 44], engines: [206, 30, 50, 40]
    }
  },
  'old-cutter': {
    hull: 'M4 50 L50 32 L150 28 L190 14 L230 20 L262 40 L262 60 L230 80 L190 86 L150 72 L50 68 Z',
    rooms: {
      bridge: [14, 42, 30, 16], sensors: [46, 36, 26, 14], weaponsBay: [46, 52, 26, 12], crewQuarters: [74, 34, 22, 16],
      medicalBay: [74, 52, 22, 14], lifeSupport: [98, 34, 22, 16], cargoBay: [98, 52, 34, 14], engineeringBay: [134, 34, 24, 32],
      reactor: [160, 32, 26, 36], engines: [190, 24, 64, 52]
    }
  }
};
// The derelict start (v3.1): the skiff and the Petrel-class ship.
LAYOUTS.skiff = {
  hull: 'M30 50 L70 34 L150 32 L180 24 L220 28 L240 42 L240 58 L220 72 L180 76 L150 68 L70 66 Z',
  rooms: {
    bridge: [44, 44, 26, 12], sensors: [72, 36, 22, 13], weaponsBay: [72, 51, 22, 12], crewQuarters: [96, 36, 20, 13],
    medicalBay: [96, 51, 20, 12], lifeSupport: [118, 36, 20, 13], cargoBay: [118, 51, 30, 12], engineeringBay: [150, 36, 22, 28],
    reactor: [174, 32, 22, 36], engines: [198, 32, 38, 36]
  }
};
LAYOUTS.petrel = {
  hull: 'M4 50 L30 26 L110 20 L130 10 L210 10 L236 22 L262 30 L262 70 L236 78 L210 90 L130 90 L110 80 L30 74 Z',
  rooms: {
    bridge: [12, 42, 24, 16], sensors: [38, 28, 26, 20], weaponsBay: [38, 52, 26, 20], crewQuarters: [66, 24, 26, 24],
    medicalBay: [66, 52, 26, 22], lifeSupport: [94, 24, 24, 24], cargoBay: [94, 52, 50, 24], engineeringBay: [146, 14, 30, 30],
    reactor: [178, 16, 28, 44], engines: [208, 24, 50, 52]
  }
};
LAYOUTS.bulk = {
  hull: 'M4 34 L18 18 L80 16 L90 10 L230 10 L240 16 L262 22 L262 78 L240 84 L230 90 L90 90 L80 84 L18 82 L4 66 Z',
  rooms: {
    bridge: [8, 36, 22, 28], sensors: [32, 20, 22, 16], crewQuarters: [32, 38, 22, 24], medicalBay: [32, 64, 22, 16],
    lifeSupport: [56, 20, 22, 26], cargoBay: [80, 14, 100, 72], weaponsBay: [182, 14, 22, 16], engineeringBay: [182, 32, 28, 36],
    reactor: [212, 22, 22, 56], engines: [236, 24, 24, 52]
  }
};
const ROOM_LABELS = {
  bridge: 'Bridge', sensors: 'Sensors', crewQuarters: 'Quarters', medicalBay: 'Med', lifeSupport: 'Life Sup.', cargoBay: 'Cargo',
  weaponsBay: 'Weapons', engineeringBay: 'Eng. Bay', reactor: 'Reactor', engines: 'Engines'
};
const ROOM_SHORT = { crewQuarters: 'Qtrs', weaponsBay: 'Wpns', lifeSupport: 'Life', sensors: 'Sens', engineeringBay: 'Eng', medicalBay: 'Med' };
export const COMPARTMENT_LABELS = { ...ROOM_LABELS, lifeSupport: 'Life Support', medicalBay: 'Medical Bay', crewQuarters: 'Crew Quarters', engineeringBay: 'Engineering Bay', hull: 'Hull' };

export function shipSchematic(ship) {
  const layout = LAYOUTS[ship.layout] ?? LAYOUTS[ship.templateId] ?? LAYOUTS['old-corvette'];
  const hullColor = conditionColor(ship.compartments.hull ?? ship.integrity);
  const rooms = Object.entries(layout.rooms).map(([key, [x, y, w, h]]) => {
    const v = ship.compartments[key];
    if (typeof v !== 'number') {
      return `<g class="room room--absent"><title>${attr(COMPARTMENT_LABELS[key] ?? key)}: not fitted</title>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="none" stroke="#334155" stroke-dasharray="2 2"/>
        <text x="${x + w / 2}" y="${y + h / 2 + 2}" class="room-label" fill-opacity="0.5">—</text></g>`;
    }
    const c = conditionColor(v);
    const small = w < 24 || h < 16;
    const label = w < 25 ? ROOM_SHORT[key] ?? ROOM_LABELS[key] : ROOM_LABELS[key];
    return `<g class="room"><title>${attr(COMPARTMENT_LABELS[key] ?? key)}: ${v}%</title>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${(0.12 + (100 - v) / 300).toFixed(2)}" stroke="${c}" stroke-width="1"/>
      <text x="${x + w / 2}" y="${y + h / 2 - (small ? 0 : 2)}" class="room-label">${label}</text>
      ${small ? '' : `<text x="${x + w / 2}" y="${y + h / 2 + 7}" class="room-val">${v}%</text>`}</g>`;
  }).join('');
  const flame = ship.travelPlan ? '<path d="M262 40 L282 50 L262 60" fill="#f97316" opacity="0.8" class="flame"/>' : '';
  const grid = uid('sg');
  return `<svg class="ship-schematic" viewBox="0 0 290 100" role="img" aria-label="Schematic of ${attr(ship.name)}">
    <defs><pattern id="${grid}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M8 0H0V8" fill="none" stroke="#1e3a5f" stroke-width="0.4"/></pattern></defs>
    <rect width="290" height="100" fill="url(#${grid})"/>
    ${flame}
    <path d="${layout.hull}" fill="#0b1224" stroke="${hullColor}" stroke-width="2.5"/>
    ${rooms}
  </svg>`;
}

// ---------------------------------------------------------- side profiles
// A side view drawn from a ship's design: frame length, drive nozzles, hold
// pods or cabin windows, armour plates, sensor dishes and turrets all show.
// `condition` (0-100) tints the outline like the schematic does.
// The profile is the exterior. shipSchematic still draws the compartments.
// Outline coordinates are percentages of length and height from the bow and midline.
const FRAME_LOOK = {
  light: { len: 150, h: 30, trim: '#75c7e4', feature: 'spine', outline: [[0,0],[24,-31],[67,-50],[91,-50],[100,-28],[100,28],[91,50],[60,50],[41,29],[20,29]] },
  medium: { len: 195, h: 38, trim: '#a6b4d1', feature: 'spine', outline: [[0,-13],[16,-42],[48,-42],[58,-50],[91,-50],[100,-35],[100,35],[91,50],[65,50],[58,33],[20,33],[0,15]] },
  heavy: { len: 235, h: 46, trim: '#d5a861', feature: 'cargo', outline: [[0,-19],[15,-35],[30,-35],[34,-50],[80,-50],[86,-40],[100,-31],[100,38],[91,50],[32,50],[27,29],[9,29],[0,9]] },
  ferry: { len: 165, h: 33, trim: '#77cdb9', feature: 'cabins', outline: [[0,-24],[10,-45],[69,-50],[83,-35],[100,-30],[100,26],[85,40],[44,50],[10,38],[0,14]] },
  tender: { len: 200, h: 41, trim: '#b6a1d3', feature: 'tanks', outline: [[0,-16],[21,-48],[43,-48],[56,-24],[73,-24],[78,-50],[97,-50],[100,-30],[100,31],[94,50],[48,50],[35,29],[10,29]] },
  flight: { len: 248, h: 53, trim: '#69bfc8', feature: 'deck', outline: [[0,-10],[12,-30],[24,-30],[29,-47],[76,-47],[83,-33],[100,-31],[100,37],[89,50],[31,50],[24,34],[8,29],[0,12]] },
  carrier: { len: 280, h: 63, trim: '#8dcfd1', feature: 'hangar', outline: [[0,-14],[10,-34],[23,-34],[23,-44],[72,-44],[77,-35],[92,-35],[100,-24],[100,27],[92,48],[25,48],[20,32],[8,32],[0,17]] },
  cruiser: { len: 285, h: 52, trim: '#a3bcac', feature: 'deck', outline: [[0,-7],[14,-27],[27,-27],[34,-46],[75,-46],[82,-35],[95,-35],[100,-19],[100,27],[92,44],[80,44],[75,49],[27,49],[20,31],[7,24],[0,13]] },
  line: { len: 316, h: 57, trim: '#c1a57b', feature: 'spine', outline: [[0,-6],[15,-25],[39,-25],[47,-44],[68,-44],[72,-49],[84,-49],[90,-33],[100,-24],[100,31],[86,47],[49,50],[33,32],[17,26],[0,17]] },
  charter: { len: 307, h: 58, trim: '#9eb9d6', feature: 'tanks', outline: [[0,-14],[10,-32],[20,-32],[29,-48],[66,-48],[73,-40],[94,-40],[100,-24],[100,30],[95,48],[68,48],[63,39],[17,39],[0,16]] },
  bulk: { len: 267, h: 54, trim: '#ca8c5b', feature: 'cargo', outline: [[0,-17],[12,-32],[25,-32],[25,-49],[79,-49],[79,-31],[92,-31],[100,-23],[100,30],[93,44],[82,44],[82,50],[24,50],[24,33],[8,33],[0,15]] },
  packet: { len: 163, h: 34, trim: '#91bf8a', feature: 'cargo', outline: [[0,-14],[21,-40],[50,-40],[72,-50],[93,-45],[100,-25],[100,26],[88,50],[39,50],[32,27],[8,20]] },
  relief: { len: 181, h: 41, trim: '#e2bac1', feature: 'cabins', outline: [[0,-20],[18,-50],[54,-50],[65,-29],[91,-29],[100,-22],[100,35],[85,50],[36,50],[23,30],[6,31],[0,13]] },
  picket: { len: 172, h: 34, trim: '#c0ad78', feature: 'spine', outline: [[0,-20],[27,-26],[44,-47],[80,-50],[98,-44],[100,-21],[100,21],[87,50],[68,50],[48,25],[16,24],[0,9]] },
  tractor: { len: 146, h: 43, trim: '#dfaa69', feature: 'tug', outline: [[0,-35],[24,-50],[45,-50],[58,-19],[73,-19],[82,-44],[100,-45],[100,42],[78,49],[62,25],[41,25],[34,49],[9,45],[0,21]] },
  sprat: { len:132,h:28,trim:'#dc84ff',feature:'spine',outline:[[0,-18],[8,-42],[39,-42],[53,-23],[76,-34],[100,-5],[100,11],[76,32],[49,40],[15,43],[0,12]] },
  lantern: {len:211,h:41,trim:'#60e4b3',feature:'cargo',outline:[[0,-19],[18,-30],[34,-48],[76,-48],[85,-31],[100,-23],[100,21],[81,34],[67,49],[21,46],[5,29],[0,17]]},
  leeguard: { len: 169, h: 37, trim: '#79b8a2', feature: 'spine', outline: [[0,-12],[17,-27],[35,-27],[48,-50],[87,-50],[100,-29],[100,29],[93,49],[47,50],[30,32],[11,26],[0,12]] },
  petrel: { len: 214, h: 46, trim: '#bbb58a', feature: 'deck', outline: [[0,-14],[12,-34],[28,-43],[47,-43],[54,-50],[80,-50],[86,-34],[100,-30],[100,32],[84,50],[42,50],[30,40],[10,34],[0,16]] }
};

// Steel panels share the silhouette and equipment coordinates of the yard
// drawing. Everything snaps to a two-unit grid and uses only cosmetic RNG.
function steelPanels(look, frame, x, cy, rnd) {
  const ink='#0a1020', deep='#242339', shadow='#403e57', gray='#69748a', steel='#9caec0', rim='#ffe1a4';
  const trim = frame==='petrel' ? '#ec853b' : look.trim;
  const panel = [];
  const w = Math.round(look.len/2), h = Math.round(look.h/2);
  const y = Math.floor(h/2);
  function layer(color, ...boxes) {
    panel.push('<path fill="'+color+'" d="'+boxes.map(([x,y,w=1,h=1])=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z').join('')+'"/>');
  }
  layer(deep,[0,0,w,h]);
  layer(shadow,[0,0,w,y+4]);
  layer(gray,[0,0,w,y-1]);
  layer(steel,[0,0,w,4]);
  for(let i=0; i<w; ) {
    const n=6+Math.floor(rnd()*8), cut=1+Math.floor(rnd()*4);
    layer(deep,[i,0,1,h],[i,y-2,n,1]);
    layer(ink,[i+1,y+3,n-1,2],[i+2,h-3,n-3,2]);
    layer(rnd()>.45?'#8699aa':'#768296',[i+1,cut,n-2,y-cut-3]);
    layer(steel,[i+1,cut,n-3],[i+1,y-1,1,3]);
    layer(rim,[i+2,cut,2]);
    layer(shadow,[i+2,h-5,n-2,2],[i+2,cut+2,2]);
    if(rnd()>.3) layer('#92fbff',[i+2,y+3,2]);
    if(rnd()>.6) layer('#ffc969',[i+5,y+3]);
    i+=n;
  }
  for(const u of [Math.floor(w*.22),Math.floor(w*.79)]){
    layer(ink,[u-1,0,7,h]);
    layer(trim,[u,1,5,h-4],[u+7,2,1,y-2]);
    layer(rim,[u,2,5],[u,y-2,4]);
    layer('#4d3543',[u,y+4,5,h-y-6],[u+1,y,2]);
  }
  for(let i=w-13;i<w-2;i+=3){
    layer(ink,[i,3,2,h-6]);
    layer(steel,[i,4,1,4]);
    layer(shadow,[i+1,y,1,y-4]);
  }
  layer('#162339',[5,y-1,Math.floor(w*.13),4]);
  for(let i=7;i<w*.18;i+=3) layer('#74e7f6',[i,y,2]);
  return '<g transform="translate('+Math.round(x)+' '+Math.round(cy-look.h/2)+') scale(2)">'+panel.join('')+'</g>';
}

// Marks accumulate in fixed locations. Repairs remove them in reverse order.
// Disabling and breakup are outcomes of the simulation, never inferred from a
// low hull reading alone (a derelict can still be salvaged).
function scars(value, x, cy, length, height) {
  if(value == null || value>=100) return '';
  const sites=[[.66,-.13],[.34,.12],[.8,.21],[.5,-.24],[.2,.03],[.57,.2]];
  const severity=[100,85,70,55,40,25].filter(n=>value<n).length;
  const marks=sites.slice(0,severity).map(([u,v],i)=>{
    const scale=height/26*(i===0 ? (value<45?1.6:1.15) : .82);
    return `<g transform="translate(${Math.round(x+length*u)} ${Math.round(cy+height*v)}) scale(${scale})">
      <path fill="#402739" d="M-6 -2h4v-3h4v2h4v5H3v3h-6V3h-3Z"/>
      <path fill="#080c19" d="M-8 -6h3v2h2v2h5v-2h2v2H3v2h4v2H2v2h-5V1h-2v-4h-3Z"/>
      <path fill="#ba7d58" d="M-6 2h3v1h-3Zm2 2h2v1h-2ZM3 -4h2v1H3Z"/>
      ${value<60 ? '<path fill="#ef551f" d="M-3 -1h5v2h-5Zm3 -2h2v3H0ZM5 -6h1v1H5Z"/><path fill="#ffe67a" d="M-2 -1h2v1h-2Z"/>' : ''}
      ${value<40 && i%2===0 ? '<path class="vent" fill="#ffae54" d="M-2 -2v-5h-2v-4h2v3h2v5h2v3h-3ZM2 -10v-2h1v2ZM-6 -15h2v2h-2Z"/>' : ''}
    </g>`;
  });
  return '<g class="hull-scars" data-scars="'+severity+'">'+marks.join('')+'</g>';
}

function frameDetail(look, x0, cy, panelTop, panelHeight) {
  const x = (progress) => x0 + look.len * progress;
  const { trim, feature } = look;
  const plate = `<path d="M${x(.22)} ${cy + 12}H${x(.84)}" stroke="${trim}" opacity=".75" stroke-width="1.5"/>`;
  if (feature === 'cargo') return plate + [0.32, 0.45, 0.58, 0.71].map((at) =>
    `<rect x="${x(at)}" y="${panelTop}" width="${look.len * .115}" height="${panelHeight}" rx="2" fill="#2b303b" stroke="${trim}" stroke-width=".8"/><path d="M${x(at + .024)} ${panelTop + 2}v${panelHeight - 4}m5-${panelHeight - 4}v${panelHeight - 4}" stroke="#58606c" stroke-width=".8"/>`).join('');
  if (feature === 'deck') return plate + `<rect x="${x(.39)}" y="${cy - 11}" width="${look.len * .33}" height="22" rx="1" fill="#07121f" stroke="${trim}"/><path d="M${x(.42)} ${cy}H${x(.69)}" stroke="${trim}" stroke-dasharray="5 4"/><path d="M${x(.44)} ${cy - 7}v14m${look.len * .22} -14v14" stroke="#e8c477"/>`;
  if (feature === 'hangar') return plate + [0.25, 0.39, 0.53, 0.67].map((at) =>
    `<rect x="${x(at)}" y="${cy - 11}" width="${look.len * .12}" height="22" rx="1" fill="#07121f" stroke="${trim}"/>
      <path d="M${x(at + .018)} ${cy - 7}h${look.len * .084}m-${look.len * .084} 14h${look.len * .084}" stroke="#e8c477" stroke-dasharray="3 3"/>`).join('');
  if (feature === 'tanks') return plate + `<rect x="${x(.33)}" y="${cy - 10}" width="${look.len * .4}" height="20" rx="9" fill="#22364b" stroke="${trim}"/><path d="M${x(.44)} ${cy - 10}v20m${look.len * .16} -20v20" stroke="${trim}"/>`;
  if (feature === 'cabins') return plate + [0.31, 0.37, 0.43, 0.49, 0.55, 0.61, 0.67].map((at) =>
    `<rect x="${x(at)}" y="${cy - 7}" width="6" height="4" rx="1" fill="${trim}"/>`).join('');
  if (feature === 'tug') return plate + `<path d="M${x(.18)} ${cy - 9}H${x(.51)}l17 9-17 9H${x(.18)}z" fill="#22364b" stroke="${trim}"/><path d="M${x(.25)} ${cy - 7}v14m6-14v14" stroke="${trim}" stroke-width="2"/>`;
  return plate + `<path d="M${x(.32)} ${cy + 5}l10-12H${x(.74)}l-10 12z" fill="#23364b" stroke="${trim}" stroke-width=".75"/>`;
}

export function smallCraftProfile(spec, label = '', integrity = null) {
  const id=(spec?.id??spec?.templateId)==='flint'?'flint':'gull';
  const plates=integrity!=null && integrity<=40?wingAlert:wingArt;
  return `<svg class="compact-profile" shape-rendering="crispEdges" viewBox="0 0 256 132" role="img" aria-label="${attr(label)}">
    <path stroke="#34465a" stroke-dasharray="2 7" d="M0 33h256M0 66h256M0 99h256M64 0v132m64-132v132m64-132v132"/>
    <image width="256" height="132" style="image-rendering:pixelated" href="${plates[id]}"/>
    ${scars(integrity,24,66,144,integrity<45?40:23)}
  </svg>`;
}

// In profile the antenna sits forward, the mission blister aft, and the
// cargo rack hangs below the keel. All dimensions are in ship drawing units.
function profileEquipment(d, x, y, len, h, trim) {
  const g = [];
  const mark = (p, v, color, art) => {
    if (art) g.push(`<g transform="translate(${(x+len*p).toFixed(1)} ${v.toFixed(1)})" stroke="${color}" fill="#142235" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">${art}</g>`);
  };
  const path = shape => '<path d="' + shape + '"/>';
  const rib = (n, x, y, dx, height) => Array.from({length:n},(_,i)=>path('M'+(x+i*dx)+' '+y+'v'+height)).join('');
  const top = y-h/2, bottom = y+h/2;
  // A recessed bridge, caged navigation windows or a command cupola.
  mark(.215,y-3,'#92d9ff',({
    isolated: path('M-7 4v-8h14v8zM-3-4v8M3-4v8'),
    citadel: path('M-10 4l4-10H6l4 10zM-4 0h8'),
    charts: path('M-8 0l4-5h8l4 5-4 5h-8zM-4 0h8M0-4v8'),
    command: path('M-12 4v-7h5v-5H7v5h5v7zM-8 0H8')
  })[d.bridge]);
  const mission = {
    lab: ['#77e1d8',path('M-16 5v-10h5a11 11 0 0 1 22 0h5V5zM-10-6H10M0-16V2M-5-14v8M5-14v8')],
    probes: ['#86cdff',path('M-14 5V-3H14V5zM-10-3v-10l3-4 3 4v10M2-3v-7l3-4 3 4v7')],
    drones: ['#5bdcc0',path('M-18 5v-14h36V5zM-14-2l4-4 4 4-4 4zM-4-2l4-4 4 4-4 4zM6-2l4-4 4 4-4 4z')],
    deck: ['#f2cc74',path('M-20 7V-7h40V7zM-22-10h44M-14 0h6m4 0h6m4 0h5m-1-3 5 3-5 3')],
    infirmary: ['#8dd2fa',path('M-16 5v-10l4-6h24l4 6V5z')+'<path d="M-6-3H6M0-9V3" stroke="#80e8b9" stroke-width="4"/>'],
    jammer: ['#c2b0ff',path('M-4 3l4-18L4 3zM-8-6q-6-5 0-10M8-6q6-5 0-10M-12-3q-10-8 0-16M12-3q10-8 0-16')],
    towWinch: ['#fabb71',path('M-12 4v-10H6v10zM-9-6v10m4 0V-6M6-3h12v-8a4 4 0 1 0-8 0')],
    heavyTow: ['#ffb44e',path('M-18 6V-8h25V6zM7-4h12v-10h-5M7 1h16v-12M-14-4h16')+rib(4,-13,-7,5,12)]
  }[d.mission];
  if (mission) mark(.82,top+1,...mission);
  const scanner = {
    passive:path('M-1 1v-16m-8 5h18m-16-4v8M7-14v8'),
    convoyTrack:path('M-11 0v-10h22V0zM0-10v-7M-5-17h10')+rib(3,-6,-8,6,6),
    relayReceiver:path('M-7 0v-16M7 0v-16M-12-9h24M-7-16h14M0-16v-6'),
    brineArray:path('M0 2v-14M-11-13a11 7 0 1 0 22 0a11 7 0 1 0-22 0M-7-13H7M0-18v10')
  }[d.sensors];
  mark(.36,top,'#68cbe4',scanner);
  const cargo = {
    coldchain:['#85e6fc',path('M-23-6h46V8h-46zM-6 1H6M-4-3l8 8M4-3l-8 8M-16-6V8M16-6V8')],
    reliefCages:['#6cddbe',path('M-25-6h50V9h-50zM-4 1h8M0-3v8')+rib(3,-20,-6,5,15)+rib(3,10,-6,5,15)],
    oreCradles:['#ddae61',[-18,0,18].map(n=>path('M'+(n-8)+'-5h16v7l-4 8h-8l-4-8z')).join('')],
    recoveryBraces:['#ffb279',path('M-24-7V8h8V0h32v8h8V-7h-6V-4h-36v-3z')],
    breakerRacks:['#f98968',path('M-24-3h48V8h-48z')+rib(8,-21,-7,6,18)],
    packetFrames:['#eddd92',path('M-24-4h48V7h-48zM-24 7l12-11L0 7 12-4 24 7')]
  }[d.hold];
  if (cargo) mark(.53,bottom,...cargo);
  const plates = {
    heavy:path('M-21 0h42l-4 5h-34z'), spaced:rib(7,-21,-4,7,8),
    reactive:path('M-21 0l7-4 7 4 7-4 7 4 7-4 7 4-7 4-7-4-7 4-7-4-7 4z'),
    grounded:path('M-24 0H-6L0-5V5L6 0H24'), laminate:path('M-22-4h44M-22 0h44M-22 4h44'),
    ablative:path('M-20-4l6 8m4-8 6 8M0-4l6 8m4-8 6 8')
  }[d.armor];
  mark(.5,bottom-9,trim,plates);
  if (d.quarters==='quietCabins') mark(.31,y+5,'#b8a9fe',path('M-10-3h20v6h-20zM-5-3v6M0-3v6M5-3v6'));
  const plant = {compact:2,auxiliary:4,kiln:6}[d.reactor];
  if (plant) mark(.88,y+3,d.reactor==='kiln'?'#ffa55f':'#98aabd',rib(plant,2-plant*2,-5,4,10));
  const guns = {
    needle:path('M-13 0v-6h23V0zM-13-3h-14'),
    screen:path('M-8 1v-5h13v5zM-4-4l-4-9M0-4l-1-10'),
    hooklightScreen:path('M-9 0v-7H9V0zM-9-2l-15-5m15 1-15-5'),
    missiles:path('M-17 0v-8h34v8z')+rib(4,-12,-7,8,6),
    rackBank:path('M-20 0v-12h40V0zM-20-6h40')+rib(7,-15,-11,5,10),
    pulse:path('M-14 0v-8h28v8zM-6-8l-4-9h6l5 9M5-8l-4-9h6l5 9')
  }[d.hardpoints];
  mark(.56,top-2,'#efa790',guns);
  return g.join('');
}

// 96 by 36 • The starter workboat. Keep engineering schematics in Ship.
export function skiffSprite(ship) {
  const hull=ship.integrity;
  const warning = conditionColor(hull);
  const grey='#516079', gold='#f5ad39', pale='#ffe18b', rust='#b05427', shadow='#3b3044', steel='#9ba7ad';
  const sprite=[];
  function paint(color,...rects){
    sprite.push('<path fill="'+color+'" d="'+rects.map(([x,y,w=1,h=1])=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z').join('')+'"/>');
  }
  paint('#7890ad',[4,9],[19,5],[6,30],[58,3],[89,8],[84,25],[70,32],[35,31]);
  paint('#090f21',[26,12,47,13],[34,10,21,2],[55,8,15,2],[69,9,3,2],[71,11,3,2],[73,13,3,10],[76,15,2,7],[78,17,2,4],[30,24,40,3],[35,27,31,3],[39,7,6,3],[23,13,3,11]);
  paint(shadow,[30,14,41,9],[36,24,30,3],[32,23,5,3],[42,10,9,2],[70,16,7,5]);
  paint(rust,[32,13,22,5],[37,11,15,3],[55,10,15,7],[69,12,3,6],[72,14,2,5],[74,16,3,4],[32,19,14,2],[67,18,9,4]);
  paint(gold,[32,13,22,3],[37,11,16,2],[55,10,15,5],[69,12,3,4],[72,15,2,2],[67,17,10,3],[36,18,13],[54,16,9,2]);
  paint(pale,[31,12,6],[37,11,16],[55,9,14],[69,10,2],[71,12,2],[73,14,2],[75,16,2],[67,17,8],[39,13,4],[49,13,2],[37,18,8]);
  // Cabin panes and a blunt nose.
  paint('#122039',[56,11,4,4],[61,10,4,5],[66,10,3,5],[69,12,2,3],[71,14,2],[68,21,6],[76,18,2,2]);
  paint('#397c96',[57,11,3],[62,10,3],[67,10,2],[68,11,2],[69,12,2],[70,13,2]);
  paint('#90e5ea',[57,11],[62,10],[67,10],[69,12],[77,18,2],[75,21,1]);
  paint(shadow,[36,12,1,5],[46,12,1,5],[53,12,1,5],[51,16,1,3],[65,16,1,6],[60,16,1,4]);
  paint(steel,[38,19,11],[54,19,4],[62,19,2],[33,22,2],[38,8,9],[41,4,1,4],[43,6,1,2]);
  paint(gold,[38,8,6],[40,7,4],[41,4,1,4],[38,10,3],[45,10,4]);
  paint('#ff6553',[41,3],[52,20]);
  for(const y of [12,20]){
    paint('#090e1d',[19,y,14,6],[27,y-1,6,8]);
    paint(grey,[20,y+1,9,4],[26,y,4,6],[31,y,1,5]);
    paint(steel,[21,y+1,5],[26,y,3],[28,y+1,1,3]);
    paint(shadow,[22,y+3,4,2],[26,y+4,3]);
    paint(rust,[29,y,2,6]);paint(gold,[29,y,2,3]);
    paint('#145e8b',[6,y+2,14,3],[12,y+1,8],[14,y+5,6]);
    paint('#38c8da',[10,y+2,10,2],[15,y+1,5],[16,y+4,4]);
    paint('#d9fff7',[14,y+2,6],[17,y+3,3]);
  }
  for(let x=37;x<64;x+=7){
    paint('#101725',[x,22,6,8]);paint(grey,[x+1,22,4,7]);paint(steel,[x+1,22,4],[x+1,23,1,3]);
    paint(shadow,[x+2,25,3,3]);paint(gold,[x+2,24,3],[x+3,25]);
  }
  paint(warning,[71,23,3],[34,15]);
  sprite.push(scars(hull,26,18,50,15));
  return '<svg class="ship-profile skiff-sprite" viewBox="0 0 96 36" shape-rendering="crispEdges" role="img" aria-label="'+attr(ship.name)+' • '+Math.round(hull)+'% hull">'+sprite.join('')+'</svg>';
}

export function shipProfile(design, { condition = null, label = '', seed = 'ship' } = {}) {
  if (design===STARTER_LOOKS.skiff) return skiffSprite({name:label,integrity:condition ?? 100});
  const d = design ?? {};
  const look = Object.hasOwn(FRAME_LOOK, d.frame) ? FRAME_LOOK[d.frame] : FRAME_LOOK.medium;
  // Keep the bow and the longest drive plume inside the drawing on capital hulls.
  const W = look.len + 58;
  const H = Math.max(96,look.h + 68);
  const cy = Math.floor(H/2);
  const x0 = (W - look.len - 34) / 2;
  const x1 = x0 + look.len;
  const top = cy - look.h / 2;
  const bot = cy + look.h / 2;
  const nose = Math.min(46, look.len * 0.22);
  const stroke = condition == null ? '#7dd3fc' : conditionColor(condition);
  const rnd = seeded(hashString(`${seed}:${d.frame}`));
  const parts = [];

  const hull = look.outline.map(([x, y], index) => `${index ? 'L' : 'M'}${(x0 + x * look.len / 100).toFixed(1)} ${(cy + y * look.h / 100).toFixed(1)}`).join(' ') + ' Z';
  const stencil = uid('hull');
  parts.push(`<defs><clipPath id="${stencil}"><path d="${hull}"/></clipPath></defs><path d="${hull}" fill="#16263b" stroke="${stroke}" stroke-width="2"/>`);
  parts.push(`<g clip-path="url(#${stencil})">`, steelPanels(look,d.frame,x0,cy,rnd),
    frameDetail(look,x0,cy,cy-10,20), '</g>');
  // Recessed bridge, with a warm armoured brow.
  const bridgeX=Math.round(x0+nose*.68);
  parts.push(`<g transform="translate(${bridgeX} ${Math.round(cy-7)})">
    <path fill="#101627" d="M-6 3h6V0h24v10H-6Z"/><path fill="#ffd594" d="M0 0h22v2H0Z"/>
    <path fill="#79d9e2" d="M-3 5h5v3h-5ZM4 4h5v4H4Zm7 0h5v4h-5Zm7 0h4v4h-4Z"/></g>`);

  // Armour: extra plates along the belly and spine.
  if (['heavy', 'spaced', 'reactive'].includes(d.armor)) {
    parts.push(`<path d="M${x0 + nose + 8} ${top - 4} H${x1 - 22} L${x1 - 14} ${top} H${x0 + nose + 4} Z" fill="#475569"/>`);
    parts.push(`<path d="M${x0 + nose + 8} ${bot + 4} H${x1 - 22} L${x1 - 14} ${bot} H${x0 + nose + 4} Z" fill="#475569"/>`);
  } else if (d.armor === 'light') {
    parts.push(`<path d="M${x0 + nose + 10} ${top + 3} H${x1 - 24}" stroke="#334155" stroke-dasharray="3 3"/>`);
  }

  // Hold: cargo pods slung underneath, or a row of cabin windows.
  if (d.hold === 'expanded') {
    const pods = d.frame === 'bulk' ? 5 : d.frame === 'heavy' ? 4 : 3;
    const podW = (look.len * 0.5) / pods;
    for (let i = 0; i < pods; i += 1) {
      const px = x0 + look.len * 0.3 + i * (podW + 3);
      parts.push(`<rect x="${px.toFixed(1)}" y="${bot + (d.armor === 'heavy' ? 5 : 1)}" width="${podW.toFixed(1)}" height="${Math.round(look.h * 0.32)}" rx="3" fill="#1e293b" stroke="#f59e0b" stroke-width="1"/>`);
    }
  } else if (d.hold === 'cabins') {
    for (let px = x0 + nose + 22; px < x1 - 30; px += 9) parts.push(`<rect x="${px}" y="${cy - 3}" width="5" height="4" rx="1" fill="#fde68a" fill-opacity="0.85"/>`);
  } else {
    parts.push(`<rect x="${(x0 + look.len * 0.35).toFixed(1)}" y="${cy - look.h * 0.22}" width="${(look.len * 0.3).toFixed(1)}" height="${(look.h * 0.44).toFixed(1)}" rx="2" fill="none" stroke="#334155"/>`);
  }
  // Comfort quarters: a lit window band near the bow.
  if (d.quarters === 'comfort') for (let i = 0; i < 4; i += 1) parts.push(`<rect x="${x0 + nose + 18 + i * 7}" y="${top + 7}" width="4" height="3" rx="1" fill="#a5f3fc"/>`);
  if (d.quarters === 'bunks') parts.push(`<path d="M${x0 + nose + 18} ${top + 9} h24" stroke="#64748b" stroke-width="2" stroke-dasharray="2 2"/>`);

  // Sensors: a small dish or a full survey mast.
  if (d.sensors === 'array') {
    const mx = x0 + nose + 30;
    parts.push(`<path d="M${mx} ${top} V${top - 18}" stroke="#94a3b8" stroke-width="1.5"/><path d="M${mx - 10} ${top - 22} Q${mx} ${top - 10} ${mx + 10} ${top - 22}" fill="none" stroke="#34d399" stroke-width="2"/><circle cx="${mx}" cy="${top - 18}" r="1.8" fill="#34d399"/>`);
  } else if (d.sensors === 'nav') {
    const mx = x0 + nose + 26;
    parts.push(`<path d="M${mx} ${top} V${top - 8}" stroke="#94a3b8" stroke-width="1.2"/><circle cx="${mx}" cy="${top - 9}" r="3" fill="none" stroke="#38bdf8" stroke-width="1.4"/>`);
  }

  // Hardpoints: one or two turrets on the spine.
  const turretKind = weaponKind(d.hardpoints);
  const turrets = d.hardpoints === 'heavy' ? 2 : d.hardpoints === 'light' ? 1 : 0;
  for (let i = 0; i < turrets; i += 1) {
    const tx = x0 + look.len * (0.55 + i * 0.14);
    const ty = (d.armor === 'heavy' ? top - 4 : top);
    parts.push(`<rect x="${tx - 6}" y="${ty - 6}" width="12" height="6" rx="2" fill="#334155" stroke="#f87171"/><path d="M${tx} ${ty - 4} L${tx - 16} ${ty - 9}" stroke="#f87171" stroke-width="2" stroke-linecap="round"/>`);
  }

  if (turretKind === 'rail' && d.hardpoints !== 'needle') {
    const x = x0 + look.len * 0.60;
    parts.push(`<rect x="${x - 34}" y="${top - 9}" width="47" height="5" rx="1" fill="#8491a2" stroke="#cbd5e1"/>`);
  }
  if (turretKind === 'missile' || d.mission === 'drones') {
    const x = x0 + look.len * (turretKind === 'missile' ? 0.62 : 0.72);
    parts.push(`<path d="M${x} ${top + 6} h24 v${look.h - 12} h-24 z" fill="#26374a" stroke="#8295a3" stroke-dasharray="3 2"/>`);
  }

  parts.push(profileEquipment(d, x0, cy, look.len, look.h, look.trim));
  // Drive: nozzles and exhaust.
  const nozzles = ({sprint:3, economy:1, shuntCruise:4, bridgeCruise:1, tideCruise:3})[d.drive] ?? 2;
  const plume = ({shuntCruise:'#e8cb83', bridgeCruise:'#76caff', tideCruise:'#69dac6'})[d.drive] ?? '#f97316';
  const span = look.h - 14;
  for (let i = 0; i < nozzles; i += 1) {
    const ny = nozzles === 1 ? cy : top + 7 + (span / (nozzles - 1)) * i;
    const nh = nozzles === 1 ? look.h * 0.45 : Math.max(8, span / nozzles);
    parts.push(`<path d="M${x1} ${(ny - nh / 2).toFixed(1)} L${x1 + 12} ${(ny - nh / 2 - 2).toFixed(1)} L${x1 + 12} ${(ny + nh / 2 + 2).toFixed(1)} L${x1} ${(ny + nh / 2).toFixed(1)} Z" fill="#334155" stroke="#94a3b8" stroke-width="1"/>`);
    const flame = d.drive === 'sprint' ? 22 : d.drive === 'economy' ? 10 : 15;
    parts.push(`<path d="M${x1 + 12} ${(ny - nh / 3).toFixed(1)} L${x1 + 12 + flame} ${ny.toFixed(1)} L${x1 + 12} ${(ny + nh / 3).toFixed(1)}" fill="${plume}" fill-opacity="0.75" class="flame"/>`);
  }

  // A few running lights so no two hulls look identical.
  for (let i = 0; i < 3; i += 1) parts.push(`<circle cx="${(x0 + nose + 10 + rnd() * (look.len - nose - 30)).toFixed(1)}" cy="${(bot - 3).toFixed(1)}" r="1.2" fill="${i === 0 ? '#f87171' : '#4ade80'}"/>`);

  // Six framed bays on the general-arrangement drawing show the actual hull allocation.
  const allocation = d.pattern?.hull?.allocation;
  if (allocation) {
    const cells = [
      ['cargo', '#f5b44d', '<path d="M-7 -4H7V4H-7Z M-3 -4V4 M3 -4V4"/>'],
      ['tanks', '#46d7db', '<rect x="-7" y="-4" width="14" height="8" rx="4"/><path d="M-3 -4V4 M3 -4V4"/>'],
      ['grid', '#afadff', '<path d="M-7 -3H0L-2 3H7 M2 -5L-2 5"/><circle cx="-7" cy="-3" r="1.4"/><circle cx="7" cy="3" r="1.4"/>'],
      ['mounts', '#fe876d', '<path d="M-7 4V-1L0 -5L7 -1V4Z M0 -2V4 M-4 2H4"/>']
    ];
    const pitch = Math.min(23,look.len/8);
    let i = 0;
    for (const [key,colour,symbol] of cells) {
      const units = Number.isInteger(allocation[key]) ? Math.min(4,allocation[key]) : 0;
      for (let n=0;n<units && i<6;n++,i++) {
        const x = (x0 + look.len*.55 + (i-2.5)*pitch).toFixed(1);
        parts.push(`<g transform="translate(${x} ${cy}) scale(${(pitch/23).toFixed(2)})" stroke="${colour}" fill="none" stroke-width="1.2"><title>${key}</title><rect x="-10" y="-7" width="20" height="14" rx="2" fill="#081629"/>${symbol}</g>`);
      }
    }
  }
  const grid = uid('pg');
  return `<svg class="ship-profile" shape-rendering="crispEdges" viewBox="0 0 ${W} ${H}" role="img" aria-label="${attr(label || 'Ship profile')}">
    <defs><pattern id="${grid}" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#13233f" stroke-width="0.5"/></pattern></defs>
    <rect width="${W}" height="${H}" fill="url(#${grid})"/>
    <g transform="translate(${W} 0) scale(-1 1)">${parts.join('')}${scars(condition,x0,cy,look.len,look.h)}</g>
  </svg>`;
}

// What the original three hulls look like in profile.
export const STARTER_LOOKS = {
  'old-freighter': { frame: 'heavy', drive: 'economy', hold: 'expanded', armor: 'standard', sensors: 'basic', hardpoints: 'light', quarters: 'bunks' },
  'old-corvette': { frame: 'medium', drive: 'standard', hold: 'standard', armor: 'heavy', sensors: 'nav', hardpoints: 'heavy', quarters: 'standard' },
  'old-cutter': { frame: 'light', drive: 'sprint', hold: 'standard', armor: 'light', sensors: 'array', hardpoints: 'light', quarters: 'standard' },
  skiff: { frame: 'light', drive: 'economy', hold: 'standard', armor: 'light', sensors: 'basic', hardpoints: 'none', quarters: 'bunks' },
  petrel: { frame: 'petrel', drive: 'standard', hold: 'standard', armor: 'heavy', sensors: 'array', hardpoints: 'heavy', quarters: 'standard' }
};
export function wreckProfile() {
  const profile = shipProfile({ frame:'petrel', sensors:'nav', hardpoints:'light', mission:'empty',
    bridge:'standard', drive:'standard', armor:'standard', reactor:'standard', hold:'standard', quarters:'standard'
  }, { condition:28, label:'Petrel in decaying orbit', seed:'Kittiwake' });
  return `<div class="orbit-art">${profile}<span>K_TT_WAKE &nbsp; / &nbsp; PETREL &nbsp; · &nbsp; T3</span></div>`;
}

export function shipLook(ship) { return ship.design ?? STARTER_LOOKS[ship.templateId] ?? STARTER_LOOKS['old-corvette']; }

// Mini contract-type badges.
const TYPE_COLORS = { Freight: '#38bdf8', Passenger: '#a78bfa', Survey: '#34d399', Escort: '#f87171', 'Salvage Lead': '#f59e0b', 'Emergency Delivery': '#f472b6',
  'Bounty Hunt': '#ef4444', Scouting: '#2dd4bf', Prospecting: '#a3e635', Mining: '#eab308', Scrapping: '#fb923c', Smuggling: '#c084fc', Piracy: '#dc2626' };
export function typeBadge(type) {
  return `<span class="type-badge" style="--type:${TYPE_COLORS[type] ?? '#94a3b8'}">${attr(type)}</span>`;
}
