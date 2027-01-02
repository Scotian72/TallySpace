// All marks share a 32 unit die. Negative space cuts letters, beaks and hulls.
// Flags use simple fields. The badge must still read when a map hides the flag.
const marks=[
 'M1 25 16 3 31 25 22 25 16 15 10 25Z M11 27H21L16 31Z', // Ark / A / keel
 'M2 5 16 12 30 5V13L16 20 2 13Z M5 18 16 23 27 18V23L16 29 5 23Z',
 'M4 3H11V29H4Z M14 14 23 3H31L21 16 31 29H22L14 19Z',
 'M29 4 23 11H6L12 4Z M3 28 9 21H26L20 28Z M5 13H22L27 19H10Z',
 'M2 5 11 12 16 3 21 12 30 5 26 23 16 29 6 23Z M10 17 16 24 22 17 16 20Z',
 'M1 5 10 9 16 20 22 9 31 5 20 26 16 30 12 26Z M12 6 16 2 20 6 16 14Z',
 'M0 8H12L16 13 20 8H32L24 16H19L26 18 20 23H17L16 28 15 23H12L6 18 13 16H8Z',
 'M29 4V12H14L10 15H25L20 20H9L12 22H26L21 28H6L1 17 9 4Z',
 'M3 2 16 11 29 2 25 17 18 20 16 31 14 20 7 17Z M8 10 11 15 15 16Z M24 10 21 15 17 16Z',
 'M0 27 9 6 16 14 23 6 32 27H24L21 18 16 25 11 18 8 27Z',
 'M16 0 20 12 31 16 20 20 16 32 12 20 1 16 12 12Z M12 16 16 20 20 16 16 12Z',
 'M14 24Q0 23 2 7Q16 8 14 24 M17 22Q13 5 30 3Q32 17 17 22 M14 29V24H18V29Z',
 'M13 3H19V12H28V19H20Q20 28 10 30Q14 25 13 19H4V12H13Z',
 'M16 1 31 16 16 31 1 16Z M16 7 7 16 16 25 25 16Z M16 11 21 16 16 21 11 16Z',
 'M4 7H9V15H11V4H16V15H18V5H23V15H25V8H30V18L24 25H10L3 18Z M10 27H24V30H10Z'
];
// Fleets use a second set of dies. Row order follows the six industries.
const fleet=[
 'M0 26 8 5 16 14 24 5 32 26H24L21 17 16 23 11 17 8 26Z M12 26 16 30 20 26Z',
 'M0 5H7L11 16 16 8 21 16 25 5H32L22 28 16 20 10 28Z',
 'M4 29V4H21Q34 11 23 19L30 29H21L11 15H20V11H11V29Z',
 'M2 16Q16 -4 30 16Q16 36 2 16 M8 16Q16 28 24 16Q16 4 8 16 M12 16 16 12 20 16 16 20Z',
 'M1 24H31L25 30H7Z M14 2V21H3Z M17 5 29 21H17Z',
 'M2 5H10V13H22V5H30V27H22V19H10V27H2Z',
 'M17 1Q12 14 25 8Q38 30 15 30Q-8 24 17 1 M14 17Q8 29 21 24Z',
 'M4 3H20L29 10 23 15 30 21 21 29H4Z M11 8V13H19V8Z M11 19V24H20V19Z',
 'M23 2A14 14 0 1 0 30 22A14 14 0 0 1 23 2 M23 9 26 12 23 15 20 12Z',
 'M1 13 16 3 31 13 16 23Z M8 13 16 18 24 13 16 8Z M4 19 16 26 28 19V24L16 31 4 24Z',
 'M2 20A14 14 0 0 1 30 20Z M4 23H28V26H4Z',
 'M2 4H30L16 29Z M11 10 16 19 21 10Z',
 'M8 2 29 14 8 30 14 16Z M2 7 10 16 2 25Z',
 'M1 16A15 15 0 1 0 31 16A15 15 0 1 0 1 16 M7 16A9 9 0 1 0 25 16A9 9 0 1 0 7 16 M12 16 16 9 20 16 16 23Z',
 'M1 24 16 2 31 24H24L16 12 8 24Z M4 27H28V31H4Z',
 'M3 4H29V17Q26 26 16 31Q6 26 3 17Z M9 10V15Q10 22 16 24L23 10Z',
 'M1 3H9L14 23H19L23 3H31L24 29H9Z M14 6H19V18H14Z',
 'M2 8H27L31 14H23V25H15V14H7Z M2 18H12V22H2Z',
 'M8 29 15 20Q0 20 3 8Q7 -1 21 3Q36 8 16 29Z M10 11A5 5 0 1 0 20 11A5 5 0 1 0 10 11',
 'M3 7H28V14H21V25H12V14H3Z M6 26H26V30H6Z',
 'M2 26V15A14 14 0 0 1 30 15V26H23V15A7 7 0 0 0 9 15V26Z M13 17H19V26H13Z',
 'M1 9H8V22H1Z M12 3H20V29H12Z M24 9H31V22H24Z',
 'M2 4H30L16 28Z M9 8H23L16 13Z M13 16H19L16 21Z',
 'M3 3H11V19H28L20 28H3Z M14 5 25 16H14Z',
 'M2 14H12L16 2 20 14H30L20 19 16 30 12 19Z',
 'M2 28 7 15 28 2 17 21Z M8 25 22 11 14 23Z',
 'M1 7 11 14 16 6 21 14 31 7 26 21H6Z M7 24H25V28H7Z',
 'M3 3 16 12 29 3 21 16 29 29 16 20 3 29 11 16Z',
 'M2 26V15A14 14 0 0 1 30 15V29L23 24 17 29 10 24Z M6 13 14 16 12 20H8Z M26 13 18 16 20 20H24Z',
 'M17 1 6 20H15L12 31 28 12H19Z'
];
// One ink per house. Related hues identify its industry at fleet scale.
const cargo=[
 '#b1d6ff','#7fbcff','#8addee','#93aaff','#d1e6fa',
 '#ffbe71','#ff8d57','#edcc99','#f78d69','#ffd393',
 '#8ae1da','#7ee6b1','#6bcee7','#8ad3bc','#b8f0be',
 '#ff8980','#ff6c64','#eda49a','#fc8d9b','#ffd1b6',
 '#f1df96','#ffc94e','#d9c45b','#feebb2','#fae368',
 '#e19be8','#baabed','#e3a8b7','#cb8aff','#d3c3ff'
];
export function insignia(g,flag=false){
  const w=flag?54:36,offset=flag?11:2;
  const stripe=flag?['M0 31H54V36H0Z','M0 0H6V36H0Z M48 0H54V36H48Z','','M0 0H7V36H0Z','M0 0 9 18 0 36Z M54 0 45 18 54 36Z'][g.index%5]:'';
  return `<svg aria-hidden="true" class="seal" viewBox="0 0 ${w} 36" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${g.field}"/><path fill="${g.trim}" d="${stripe}"/><path transform="translate(${offset} ${flag&&g.index%5===0?0:2})" fill="${g.ink}" fill-rule="evenodd" d="${marks[g.index]}"/></svg>`;
}
export const livery=m=>`<svg aria-hidden="true" class="seal" viewBox="0 0 36 36" shape-rendering="crispEdges"><rect width="36" height="36" fill="#0b192b"/><path fill-rule="evenodd" fill="${cargo[m.index]}" transform="translate(2 2)" d="${fleet[m.index]}"/></svg>`;
export const portrait=g=>`<div role="img" aria-label="${g.leader}" class="council-face" style="background-position:${g.index%5*25}% ${Math.floor(g.index/5)*50}%"></div>`;

export function orbital(g){
 const i=['human','reptilian','insectoid','avian','rock','proti','tendu','mubb'].indexOf(g.species);
 return '<span class="pier-art" role="img" aria-label="'+g.name+' station design" style="background-position:'+((i%4)*100/3)+'% '+(i<4?0:100)+'%"></span>';
}

const types=['Container freighter','Auger miner','Survey cutter','Rail escort','Salvage tug','Raider'];
export function recognition(m){
 const i=Math.floor(m.index/5),type=types[i];
 return '<figure class="ship-id"><span role="img" aria-label="'+type+'" style="background-position:'+(i%3*50)+'% '+(i<3?0:100)+'%"></span><figcaption>'+type+' · role guide</figcaption></figure>';
}
