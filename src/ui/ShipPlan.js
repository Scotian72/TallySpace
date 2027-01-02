// Side elevation of the walkable compartments. The markers and the directory
// refer to the same watch, including crew who are off the current page.
const bays=[
  ['engine','Drive',37,39],['mess','Mess',83,54],
  ['quarters','Cabin',104,26],['bridge','Bridge',154,39],['flight','Bay',135,59]
];
const lamps=(x,y,n,dx,dy,col)=>Array.from({length:n},(_,i)=>
  `<rect x="${x+dx*i}" y="${y+dy*i}" width="3" height="2" fill="${col}"/>`).join('');
export function shipPlan(v,u){
  if(v.skiff||!['bridge','mess','engine'].includes(u.room))return '';
  const hangar=v.available.includes('flight');
  const occupied=k=>k==='flight'?v.craft.length:v.roster.filter(p=>p.room===k).length;
  const active=bays.filter(([k])=>v.available.includes(k));
  const colour=k=>k===u.room?'#f9be59':'#75ddce';
  const hull=v.damage?'#be705a':v.tier>4?'#7192b5':'#72969c';
  const big=v.tier>=4;
  return `<div class="ship-plan"><header><strong>Deck guide</strong><small>T${v.tier} · ${v.roster.filter(m=>['bridge','mess','engine'].includes(m.room)).length} on watch</small></header>
    <svg aria-hidden="true" viewBox="0 0 200 80" shape-rendering="crispEdges">
    <path fill="none" stroke="#142e40" d="M0 20H200M0 40H200M0 60H200M20 0V80M60 0V80M100 0V80M140 0V80M180 0V80"/>
    <path fill="#374963" d="M15 20H32V24H57V14H84V10H109V15H130V20H162V24H181V30H190V34H196V44H190V48H177V53H158V61H151V67H68V63H29V60H15Z"/>
    <path fill="${hull}" d="M13 22H35V25H58V16H86V12H110V17H129V22H161V26H180V32H188V36H194V42H188V46H174V50H156V59H149V65H70V61H30V58H13Z"/>
    <path fill="#0d1c2c" d="M22 28H64V20H90V16H110V20H123V26H155V29H174V34H182V43H171V46H153V55H146V61H73V57H28V53H22Z"/>
    <path fill="#304256" d="M54 32H85V21H92V35H126V30H133V39H125V52H102V42H54ZM166 32H176V40H166Z"/>
    <path fill="none" stroke="#42647a" stroke-width="2" d="M38 39H154M83 53V39M104 39V24M134 39V54"/>
    ${big?'<path fill="#7288a1" d="M32 19H46V21H32ZM37 11H39V19H37ZM126 18V12H148V14H140V18ZM151 22V17H176V19H163V22ZM46 59H62V70H46Z"/>':''}
    ${hangar?'<path fill="#142335" stroke="#6997a9" d="M113 50H157V68H113Z"/><path fill="#dfe0c7" d="M117 57H122V55H124V57H128V59H117ZM143 57H147V55H150V57H154V59H143Z"/>':''}
    ${[26,38,50].map(y=>`<path fill="#142539" d="M11 ${y-4}h14v10h-14Z"/><path fill="${v.damage?'#ec733c':'#469cdf'}" d="M4 ${y}H9V${y-2}H15V${y+4}H9V${y+2}H4Z"/><path stroke="#c1f5ff" d="M8 ${y+1}H15"/>`).join('')}
    ${lamps(50,51,5,4,0,'#fcab54')}${lamps(132,25,5,4,0,'#5eb8e7')}${lamps(64,18,6,4,0,'#92deee')}
    ${active.map(([k,,x,y],i)=>`<g transform="translate(${x} ${y})"><rect x="-8" y="-8" width="16" height="16" fill="#071727" stroke="${colour(k)}"/><text x="0" y="4" text-anchor="middle" fill="${colour(k)}" font-family="monospace" font-size="11" font-weight="bold">${i+1}</text></g>`).join('')}
    </svg>
    <div class="room-options">${active.map(([k,label],i)=>`<button type="button" data-action="room-plan" data-arg="${k}" aria-pressed="${k===u.room}">${i+1} · ${label}<small>${k==='quarters'?'Mail':k==='flight'?occupied(k)+' craft':occupied(k)+' crew'}</small></button>`).join('')}</div></div>`;
}
