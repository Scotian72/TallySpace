import { familyOrigin } from '../data/founding.js';
import { AMBITIONS, LIFE_RULES as rules } from '../data/crewLife.js';
import { COMPANY_BY_ID } from '../data/companies.js';
import { systemById } from '../data/systems.js';
import { species } from '../data/species.js';
import { POSTS } from '../data/officers.js';
import { WATCH, profession } from './Professions.js';
import { hashString } from './Appearance.js';
import { dutyGoal, recordPosting } from './CrewCareer.js';
import { identifyCrew } from './CrewRelations.js';
import { formatTallies as money } from '../currency.js';
import { givenNames, peoples } from '../data/peoples.js';
import { FIRST_NAMES, LAST_NAMES } from '../data/names.js';
import RNG from './RNG.js';
import CrewGenerator from './CrewGenerator.js';

const validPort=id=>typeof id==='string'&&Object.hasOwn(systemById,id)&&!systemById[id].wild;
const date=(d,day)=>Number.isSafeInteger(d)&&d>0&&d<=day;
const canIntroduce=c=>!c.isFounder&&!c.characterId&&!c.specialistId&&!c.robot&&Object.hasOwn(species,c.species);
const families=['sibling','cousin'];
const roll=(c,key)=>hashString(c.appearance.seed+'|'+key);
const localName=id=>systemById[id]?.short??'Unknown port';

export function restoreLife(c,day){
  const p=c.life;
  delete c.life;
  if(!p||!validPort(p.home)||typeof p.aim!=='string'||!Object.hasOwn(AMBITIONS,p.aim))return;
  const life=c.life={home:p.home,aim:p.aim};
  for(const key of ['visit','worked','review'])if(date(p[key],day))life[key]=p[key];
  if(canIntroduce(c)&&families.includes(p.relation)){
    life.relation=p.relation;
    if(Number.isSafeInteger(p.seed)&&p.seed>=0&&p.seed<=0xffffffff)life.seed=p.seed;
    if(typeof p.name==='string'&&p.name.trim())life.name=p.name.slice(0,48);
    if(Number.isSafeInteger(p.kin)&&p.kin>0)life.kin=p.kin;
  }
}

function initial(c,port,seed=0){
  const home=validPort(c.recruitmentPort)?c.recruitmentPort:validPort(port)?port:'new-canaan';
  const goals=['craft','study','home','vocation',c.traits?.includes('Natural Leader')?'command':'craft',
    c.discipline>=60?'mentor':'vocation','command'];
  const aim=goals[roll(c,c.isPartner?'calling|'+seed:'calling')%goals.length];
  const life={home,aim};
  if(canIntroduce(c)&&(c.isPartner||roll(c,'family')%4!==0)){
    if(c.isPartner)life.seed=roll(c,'household|'+seed);
    life.relation=families[(life.seed??roll(c,'relation'))%2];
    // Keep the relative's identity independent of later captain/crew renames.
    const draw=life.seed??siblingSeed(c);
    const first=givenNames(c.species,FIRST_NAMES).filter(n=>n!==c.name.split(' ')[0]);
    const pool=peoples[c.species]?.last??LAST_NAMES;
    const last=life.relation==='sibling'&&c.name.includes(' ')?c.name.split(' ').at(-1):pool[draw%pool.length];
    life.name=(first[draw%first.length]+' '+last).slice(0,48);
  }
  return life;
}
const siblingSeed=c=>roll(c,'relative');

export function startLife(s,c,port){
  if(!c.life)c.life=initial(c,port,s.rng.seed);
  if(port===c.life.home)c.life.visit=s.day;
}

// Read-only fallbacks for older campaigns and staff created outside recruitment.
export const lifeOf=(c,ship)=>c.life??initial(c,ship?.location);

export function network(s){
  const posts=[{ship:s.ship,crew:s.company.crew,id:'flagship'},...s.fleet];
  const office=s.officeRoster();
  if(office)posts.push({...office,id:'office'});
  const map=new Map();
  for(const p of posts)for(const c of p.crew)map.set(c,{id:p.id,where:p.ship.name,ship:p.ship});
  for(const c of s.planetaryStaff?.()??[])map.set(c,{id:'planet',where:'Planetary service'});
  for(const c of s.derelict?.crew??[])map.set(c,{id:'derelict',where:'Recovery detail'});
  for(const l of s.shoreLeave??[])map.set(l.person,{where:'Family leave · '+localName(l.port)});
  for(const record of s.crewDepartures.cases){
    if(!record.person)continue;
    const employer=record.outcome==='placed'?record.employer:null;
    const venture=s.forge?.firms.find(f=>!f.closed&&(f.id===record.id||f.spin?.workers.includes(record.id)));
    map.set(record.person,{record,employer,where:venture?.name??COMPANY_BY_ID[employer]?.name??
      (record.outcome==='retired'?'Retired':'Between berths')});
  }
  return map;
}

export function connection(s,c,other){
  if(!c.personnelId||!other.personnelId||c===other)return null;
  const [a,b]=[c.personnelId,other.personnelId].sort((a,b)=>a-b);
  const affinity=s.crewRelations.pairs[a+':'+b]?.affinity??0;
  const book=s.legacy;
  const direct=book?.children.find(k=>k.id===other.personnelId&&k.parent===c.personnelId||k.id===c.personnelId&&k.parent===other.personnelId);
  const foundingPair=book?.partner&&book.founder&&familyOrigin(book.origin)&&
    a===Math.min(book.partner,book.founder)&&b===Math.max(book.partner,book.founder);
  const siblings=book?.children.find(k=>k.id===a);
  const related=direct?(direct.id===c.personnelId?'parent':'child'):foundingPair?'family':
    siblings&&book.children.some(k=>k.id===b&&k.parent===siblings.parent)?'sibling':null;
  const family=!!related||c.life?.kin===other.personnelId&&other.life?.kin===c.personnelId;
  if(!family&&Math.abs(affinity)<6)return null;
  const label=family?related??c.life.relation:affinity<0?'rival':'friend';
  return {label,family,affinity,close:family?affinity>-6:affinity>=6};
}

function ambition(s,c,posting){
  const ship=posting?.ship;
  const p=lifeOf(c,ship);
  const work=dutyGoal(c)?.work??'Freight';
  const post=Object.keys(WATCH).find(key=>WATCH[key].includes(c.profession.talent))??'executive';
  const recent=(day,days)=>day!=null&&s.day-day<=days;
  const visiting=ship&&!ship.travelPlan&&ship.location===p.home;
  const aims={
    command:[ship?.captain===c||c.post==='executive','Serve as captain or first officer.'],
    craft:[c.post===post,'Serve as '+POSTS[post].name+'.'],
    study:[c.study||c.career?.course||c.education?.some(x=>x.gain&&recent(x.day,rules.recentStudy)),
      'Study or pass an elective in the last '+rules.recentStudy+' days.'],
    home:[visiting||recent(p.visit,rules.homeVisit),'Visit '+localName(p.home)+' at least every '+rules.homeVisit+' days.'],
    mentor:[c.apprentice||posting?.id==='office'&&s.companyHq.active?.instructor===c.name,
      'Teach an apprentice or become the office instructor.'],
    vocation:[recent(p.worked,rules.recentWork),'Complete '+work+' work every '+rules.recentWork+' days.']
  };
  const [met,action]=aims[p.aim];
  return {aim:p.aim,title:AMBITIONS[p.aim],home:p.home,action,met:Boolean(met),work};
}

export function lifeView(s,c,net=network(s)){
  const here=net.get(c);
  const goal=ambition(s,c,here);
  const ties=[];
  if(c.personnelId)for(const [other,there] of net){
    const link=connection(s,c,other);
    if(!link)continue;
    ties.push({...link,other,where:there.where,employer:there.employer,active:!!there.id,
      together:!!here?.id&&here.id===there.id});
  }
  // A big watch cannot stack dozens of friendships into an unlimited pay discount.
  const friendly=ties.filter(t=>t.close&&t.active);
  const anchor=Math.max(0,...friendly.map(t=>t.together?(t.family?12:8):t.family?6:3));
  const tension=ties.some(t=>t.together&&!t.close)?6:0;
  const fit=(goal.met?6:-3)+anchor-tension;
  return {...goal,ties,anchor,tension,fit};
}

export function reviewLife(s,people){
  const net=s.day%rules.review===0?network(s):null;
  for(const {c,ship} of people){
    if(!c.life)startLife(s,c,ship.travelPlan?null:ship.location);
    const p=c.life;
    if(!ship.travelPlan&&ship.location===p.home)p.visit=s.day;
    if(!net||p.review===s.day||s.day-(c.joinedDay??1)<90)continue;
    p.review=s.day;
    const {fit}=lifeView(s,c,net);
    const delta=fit>=6?1:fit<0?-1:0;
    c.morale=Math.max(0,Math.min(100,c.morale+delta));
  }
}

export function familyCandidate(s,c,ship){
  const p=lifeOf(c,ship);
  if(!p.relation||p.kin||!p.name)return null;
  const seed=p.seed??siblingSeed(c);
  const gen=new CrewGenerator({rng:new RNG(seed),archetypes:s.crewGenerator.archetypes,traits:s.crewGenerator.traits});
  const person=gen.generateCandidate(null,p.home);
  person.name=p.name;
  const taken=new Set([...s.reservedCrewNames(),...s.company.availableCrew.map(x=>x.name),...network(s).keys()].map(x=>
    (typeof x==='string'?x:x.name).normalize('NFC').toLowerCase()));
  let i=2;
  while(taken.has(person.name.normalize('NFC').toLowerCase()))person.name=p.name.slice(0,41)+' '+i++;
  person.species=c.species;
  person.speciesModifiers={...species[c.species].modifiers};
  person.appearance={...person.appearance,species:c.species};
  person.profession=profession(person);
  person.personalHistory='Introduced by '+c.name+' at '+localName(p.home)+'.';
  const targets=[{id:'flagship',crew:s.company.crew,ship:s.ship},...s.fleet].filter(h=>
    h.ship.location===p.home&&!h.ship.travelPlan&&!h.ship.salvageDisabled&&
    (h.id==='flagship'?s.hasOpenBunk():h.crew.length<h.ship.maxCrew));
  const pay=Math.max(person.wage,s.payScales?.crew??0);
  return {person,targets,pay,fee:pay*rules.familySigningDays,home:p.home,relation:p.relation,seed};
}

export function hireRelative(s,{id,index,seed,target},hire){
  const source=id==='flagship'?{ship:s.ship,crew:s.company.crew}:id==='office'?s.officeRoster():s.getFleetShip(id);
  const c=Number.isInteger(index)&&index>=0?source?.crew[index]:null;
  const q=c&&familyCandidate(s,c,source.ship);
  if(!q||q.seed!==seed)return s.say('That introduction is no longer available.',false);
  const berth=q.targets.find(x=>x.id===target);
  if(!berth)return s.say('Dock with a free berth at '+localName(q.home)+'.',false);
  const other=q.person;
  const result=hire(other,target==='flagship'?null:berth,q.fee);
  if(!result.ok)return result;
  c.life??=initial(c,source.ship.location);
  Object.assign(c.life,{kin:identifyCrew(s,other),name:other.name});
  Object.assign(other.life,{home:q.home,relation:q.relation,name:c.name,kin:identifyCrew(s,c)});
  recordPosting(s,other,berth.ship,'Referred by '+c.name+' · '+q.relation);
  return s.say(other.name+' joined '+berth.ship.name+' through '+c.name+' · '+money(q.fee)+' signing payment.');
}
