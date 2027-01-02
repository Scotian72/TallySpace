// Initial aptitudes use personal history, never the simulation RNG. Save
// the actual scores so renaming, transferring or promoting a person is safe.
export const DEPARTMENTS={
  Command:{command:'Leadership'},
  Military:{tactical:'Tactics',gunnery:'Gunnery',boarding:'Boarding'},
  Science:{research:'Research',geology:'Geology'},
  Engineering:{engineering:'Engineering',salvage:'Salvage',fabrication:'Fabrication'},
  Medical:{medicine:'Medicine',surgery:'Surgery'},
  Navigation:{navigation:'Navigation',piloting:'Piloting'},
  Logistics:{logistics:'Logistics'},
  Commercial:{negotiation:'Negotiation'},
  Intelligence:{signals:'Signals'},
  Government:{diplomacy:'Diplomacy',administration:'Administration'},
  Civilian:{rescue:'Rescue',hospitality:'Hospitality'}
};
export const SUBJECTS=Object.assign({},...Object.values(DEPARTMENTS));
const fields={
  medicine:['engineering',/medic|doctor|clinic|nurse|surgeon/i],
  surgery:['engineering',/medic|trauma|surgeon/i],
  research:['navigation',/survey|scientist|research|analyst/i],
  geology:['engineering',/miner|prospect|survey|geolog/i],
  gunnery:['tactical',/navy|gunner|military|marine/i],
  boarding:['tactical',/marine|board|pirate|security/i],
  rescue:['command',/rescue|medic|lifeboat/i],
  logistics:['engineering',/freight|cargo|quartermaster|dock|trader/i],
  negotiation:['command',/merchant|broker|trader|corporate/i],
  signals:['navigation',/signal|intel|radio|scout|smuggl/i],
  salvage:['engineering',/salvage|scrap|wreck|mechanic/i],
  fabrication:['engineering',/engineer|mechanic|yard|welder/i],
  piloting:['navigation',/pilot|helm|flyer/i],
  diplomacy:['command',/diplomat|liaison|ambassador|merchant/i],
  administration:['command',/clerk|corporate|officer|administrator/i],
  hospitality:['command',/steward|passenger|cook|hotel/i]
};
const clamp=x=>Math.max(0,Math.min(100,Math.round(x)));
const valid=(n,max=100)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function hash(text){
  let n=2176136261;
  for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);
  return n>>>0;
}
export function profession(person,raw){
  const id=person.name+'|'+person.archetype+'|'+person.species;
  const marks={},practice={};
  // A past posting can hide a second trade. Keep the draw independent
  // of the world stream and preserve learned marks on reload.
  const track=hash(id+'field')%10;
  const lab=person.archetype==='Gate Technician' && track<5;
  const assay=person.archetype==='Salvage Rat' && track<3;
  const intercept=person.archetype==='Black Market Runner' && track<4 ||
    person.archetype==='Ex-Navy Officer' && track<2;
  const field=lab?'Gate survey lab':assay?'Ore assay team':intercept?'Signal interception':null;
  for(const [k,[core,match]] of Object.entries(fields)){
    const trained=match.test(person.archetype+' '+(person.personalHistory??''));
    const foundation=person.attributes?.[core]??45;
    const offset=lab && k==='research'||assay && k==='geology'||intercept && k==='signals'?36:
      lab && k==='geology'||assay && k==='research'?24:0;
    marks[k]=valid(raw?.marks?.[k])?raw.marks[k]:clamp(foundation*.55+hash(id+k)%26+Math.max(offset,trained?28:0));
    if(Number.isFinite(raw?.practice?.[k]) && raw.practice[k]>=0 && raw.practice[k]<100)practice[k]=raw.practice[k];
  }
  const talent=Object.hasOwn(fields,raw?.talent)?raw.talent:Object.keys(marks).sort((a,b)=>marks[b]-marks[a])[0];
  const intellect=valid(raw?.intellect)?raw.intellect:35+hash(id+'study')%56;
  const background=raw && Object.hasOwn(raw,'field')
    ? (['Gate survey lab','Ore assay team','Signal interception'].includes(raw.field)?raw.field:null):field;
  return {marks,practice,talent,intellect,field:background};
}
export const score=(c,k)=>c.profession?.marks[k]??c.attributes?.[k]??0;
export function effective(c,k){
  return Object.hasOwn(fields,k)?clamp(score(c,k)*(c.getEffectivenessMultiplier?.(k)??1)):c.effectiveSkill(k);
}
export function strengths(c){
  return Object.entries(DEPARTMENTS).map(([name,subjects])=>{
    const skill=Object.keys(subjects).sort((a,b)=>score(c,b)-score(c,a))[0];
    return {name,skill,value:score(c,skill)};
  }).sort((a,b)=>b.value-a.value);
}
export const WATCH={
  pilot:['navigation','piloting'],navigator:['navigation'],engineer:['engineering','salvage','fabrication'],
  security:['tactical','gunnery'],executive:['command','administration'],
  medic:['medicine','surgery'],science:['research','geology'],quartermaster:['logistics'],
  negotiator:['negotiation','diplomacy'],rescue:['rescue','medicine'],boarding:['boarding','tactical'],
  signals:['signals'],steward:['hospitality','administration']
};
export function suitability(c,post){
  const keys=WATCH[post];
  if(!keys)return 0;
  const a=effective(c,keys[0]);
  // Navigation sets the safety floor and ceiling. Between them a
  // practiced helm makes a bigger difference on difficult approaches.
  if(post==='pilot'){
    const room=Math.max(0,Math.min(a-45,85-a));
    return Math.round(a+room*(effective(c,'piloting')-50)/100);
  }
  return keys.length===1?a:Math.round(a*.7+keys.slice(1).reduce((n,k)=>n+effective(c,k),0)*.3/(keys.length-1));
}
export function practice(c,k,n){
  const p=c.profession;
  if(!p||!Object.hasOwn(fields,k)||p.marks[k]>=100)return;
  const units=(p.practice[k]??0)+n*(p.talent===k?2:1);
  p.practice[k]=units%100;
  p.marks[k]=clamp(p.marks[k]+Math.floor(units/100));
}
// A watch lead executes the job. The captain prepares one distinct part
// of the voyage, even when another crew member leads the work.
const preparation={
  Freight:['logistics','Cargo plan'], Passenger:['diplomacy','Passenger liaison'],
  'Emergency Delivery':['medicine','Triage'], Escort:['piloting','Formation flying'],
  Survey:['research','Field study'], Scouting:['signals','Passive scan'],
  Prospecting:['geology','Ore assay'], Mining:['geology','Site grading'],
  'Salvage Lead':['rescue','Wreck safety'], Scrapping:['fabrication','Parts grading'],
  'Bounty Hunt':['boarding','Capture plan'], Smuggling:['negotiation','Port contacts'],
  Piracy:['piloting','Intercept course']
};
export function captainPlan(s,type,ship=s.ship){
  const captain=ship.captain;
  if(!s.setupChoices?.tiered||!captain||!Object.hasOwn(preparation,type))return null;
  const [key,label]=preparation[type];
  const rating=captain.isFit?effective(captain,key):0;
  return {captain:captain.name,key,label,rating,points:(rating-50)/10};
}

export function bargain(crew,captain){
  const speaker=crew.find(c=>c.isFit && c.post==='negotiator')??(captain?.isFit?captain:null);
  if(!speaker)return {speaker:null,bonus:0};
  const points=suitability(speaker,'negotiator')+Math.min(0,(speaker.morale-50)/2);
  return {speaker,bonus:Math.max(0,Math.min(5,Math.floor((points-50)/8)))};
}
