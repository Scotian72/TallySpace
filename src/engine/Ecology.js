import { flora,climates,fieldCosts } from '../data/flora.js';
import { OUTPOST_SITES } from '../data/frontierOutpost.js';
import { COLONY_PLOTS as plots,COLONY_RULES } from '../data/frontierColony.js';
import { hashString } from './Appearance.js';
import { area,accessible } from './PlanetWorks.js';
import { reserveBalance } from './CashPlan.js';
import { peers } from './ColonyGrid.js';

const range=(n,hi)=>Number.isSafeInteger(n)&&n>=0&&n<=hi;
const rank=(seed,key)=>hashString(seed+'|'+key);
const terrain=Object.fromEntries(plots.map(p=>[p.id,p.terrain]));

export function habitat(s,port){
  const ground=OUTPOST_SITES[port];
  if(!Object.hasOwn(OUTPOST_SITES,port))return null;
  const seed=hashString(s.rng.seed+'|biosphere|'+port);
  const biome=ground.water>=2?'marsh':ground.water?'brine':ground.metals<=-10?'basalt':'scrub';
  const climate=climates[biome];
  const species=climate.roster.map((pool,i)=>pool[(seed>>>(i*5))%pool.length]);
  return {seed,biome,name:climate.name,days:climate.days,species};
}

export function findings(s,port,skill){
  return habitat(s,port).species.slice(0,skill>=65?4:skill>=40?3:2);
}
function surveyed(s,port){
  const r=s.exploration?.reports[port+'|flora'];
  return r?findings(s,port,r.skill):[];
}
const free=(c,id)=>id!=='A1'&&!c.districts[id]&&!c.grid.tiles[id]?.road;
const capacity=c=>Math.floor(area(c.land)*.48);
const beside=(c,id)=>peers[id].some(k=>c.districts[k]||k==='A1');
const hazard=(c,id,p)=>p.stage===2&&!p.fenced&&beside(c,id)?flora[p.kind].hazard:null;
const blank=(kind,stage)=>({kind,stage,fenced:false});

function seedTract(c,lo,hi){
  const eco=c.ecology;
  const ground=plots.slice(lo,hi).filter(p=>free(c,p.id)&&!eco.plants[p.id]);
  const count=lo===0?6:2;
  for(let i=0;i<count&&ground.length&&Object.keys(eco.plants).length<capacity(c);i++){
    const k=eco.species[(lo/8+i)%4];
    const weight=p=>rank(eco.seed,p.id+k)%100+(p.terrain===flora[k].terrain?120:0);
    ground.sort((a,b)=>weight(b)-weight(a));
    eco.plants[ground.shift().id]=blank(k,i<2?2:i%2);
  }
  eco.area=hi;
}
export function restore(s,c,port,raw){
  if(!c?.opened)return;
  const eco=c.ecology={...habitat(s,port),plants:{},known:[],area:area(c.land),next:s.day+1,spread:0,damage:0,picked:0};
  eco.next=s.day+eco.days;
  if(!raw?.plants||typeof raw.plants!=='object'||Array.isArray(raw.plants)){
    seedTract(c,0,24);
    for(let n=24;n<area(c.land);n+=8)seedTract(c,n,n+8);
    return;
  }
  if(range(raw.next,s.day+eco.days)&&raw.next>s.day)eco.next=raw.next;
  for(const k of ['spread','damage','picked'])if(range(raw[k],1e9))eco[k]=raw[k];
  eco.known=eco.species.filter(k=>Array.isArray(raw.known)&&raw.known.includes(k));
  for(const [id,p] of Object.entries(raw.plants)){
    if(Object.keys(eco.plants).length>=capacity(c))break;
    if(!accessible(c.land,id)||!free(c,id)||!eco.species.includes(p?.kind)||!range(p.stage,2))continue;
    eco.plants[id]={kind:p.kind,stage:p.stage,fenced:p.fenced===true};
  }
}
export function advance(c,today,note,assigned=new Set()){
  const eco=c.ecology;
  if(!eco)return;
  if(eco.area<area(c.land))seedTract(c,eco.area,area(c.land));
  if(today<eco.next)return;
  eco.next=today+eco.days;
  // Snapshot sources so a new shoot cannot cross several plots in one turn.
  const affected=new Set(),newPlots=[];
  for(const [id,p] of Object.entries(eco.plants)){
    if(!free(c,id)){delete eco.plants[id];continue;}
    const air=c.land.air[id]??0;
    if(air>=60){
      if(p.stage>0)p.stage--;
      else delete eco.plants[id];
      continue;
    }
    if(p.stage<2){p.stage++;continue;}
    if(p.fenced)continue;
    const threat=c.population&&hazard(c,id,p);
    if(threat&&!affected.has(threat)){
      affected.add(threat);
      let loss;
      if(threat==='habitat'){
        const repairs=[...assigned].some(id=>c.districts[id]?.type==='workshop');
        if(repairs&&c.stock.metals>2){
          c.stock.metals--;
          loss='Workshop used 1 metal to protect the habitat.';
        }else{
          c.habitat=Math.max(30,c.habitat-2);
          loss='Habitat integrity now '+c.habitat+'%.';
        }
      }else if(c.stock[threat]>0){
        c.stock[threat]--;
        loss='Lost 1 '+threat+'.';
      }else{
        c.health=Math.max(0,c.health-2);
        loss='No '+threat+' left. Health now '+c.health+'%.';
      }
      eco.damage++;
      note('Native growth at '+id+'. '+loss+' Check Flora to harvest, contain or clear it.');
    }
    if(newPlots.length>=2||Object.keys(eco.plants).length>=capacity(c))continue;
    const score=k=>rank(eco.seed,today+'|'+id+k)%100+(terrain[k]===flora[p.kind].terrain?100:0);
    const next=peers[id].filter(k=>accessible(c.land,k)&&!eco.plants[k]&&free(c,k)&&c.land.air[k]<60)
      .sort((a,b)=>score(b)-score(a))[0];
    if(next){
      eco.plants[next]=blank(p.kind,0);
      eco.spread++;
      newPlots.push(next);
    }
  }
  if(newPlots.length)note('Native plants reached '+newPlots.join(', ')+'.');
}
function known(s,project){
  return [...new Set([...project.colony.ecology.known,...surveyed(s,project.port)])];
}
export function view(s,project){
  const c=project.colony,eco=c.ecology;
  if(!eco)return null;
  const identified=known(s,project);
  const cells={};
  for(const [id,p] of Object.entries(eco.plants)){
    cells[id]={...p,identified:identified.includes(p.kind),risk:hazard(c,id,p),near:beside(c,id)};
  }
  return {...eco,known:identified,team:surveyed(s,project.port),plants:cells,limit:capacity(c),port:project.port};
}

export function order(s,project,value,note,pay){
  const c=project.colony,eco=c.ecology;
  const [id,op,kind,...extra]=typeof value==='string'?value.split(':'):[];
  const fail=message=>s.say(message,false);
  if(!eco||!c.population||!accessible(c.land,id)||!free(c,id)||extra.length)return fail('Select open land with a staffed colony.');
  const plant=eco.plants[id],identified=known(s,project);
  if(op==='plant'){
    if(plant||!identified.includes(kind)||Object.keys(eco.plants).length>=capacity(c)||c.land.air[id]>=60)return fail('Choose an identified species and a free, clean plot below the growth limit.');
  }else if(!plant||kind!==plant.kind)return fail('Select the current stand on this plot.');
  const model=flora[kind];
  if(op==='harvest'){
    if(plant.stage!==2||!identified.includes(kind))return fail('Identify the plant and wait for maturity.');
    const bonus=surveyed(s,project.port).includes(kind)?1:0;
    const units=Math.min(model.units+bonus,COLONY_RULES.surface[model.good]-c.stock[model.good]);
    if(units<=0)return fail('Make room in the surface stores.');
    plant.stage=0;
    c.stock[model.good]+=units;
    c.localYield[model.good]+=units;
    eco.picked+=units;
    const msg=model.name+' harvest at '+id+' added '+units+' '+model.good+' to surface stores.';
    note(msg);
    return s.say(msg);
  }
  if(!Object.hasOwn(fieldCosts,op))return fail('Unknown field order.');
  if(op==='identify'&&identified.includes(kind))return fail('Already identified.');
  if(op==='contain'&&plant.fenced)return fail('Already contained.');
  const cost=fieldCosts[op];
  if(s.company.cash-cost<reserveBalance(s))return fail('Insufficient funds above the operating reserve.');
  if((op==='plant'||op==='contain')&&!c.stock.parts)return fail('Bring one part for containment.');
  pay(cost);
  if(op==='contain'||op==='plant')c.stock.parts--;
  if(op==='plant')eco.plants[id]={kind,stage:0,fenced:true};
  if(op==='identify')eco.known.push(kind);
  if(op==='contain')plant.fenced=true;
  if(op==='clear')delete eco.plants[id];
  const msg=({plant:'Planted a contained crop',identify:'Identified '+model.name,contain:'Contained native growth',clear:'Cleared native growth'})[op]+' at '+id+'.';
  note(msg);
  return s.say(msg);
}
export function valid(c,day){
  const e=c.ecology;
  if(!c.opened)return !e;
  return !!e&&e.area===area(c.land)&&e.next>day&&e.next<=day+e.days&&
    Object.keys(e.plants).length<=capacity(c)&&Object.entries(e.plants).every(([id,p])=>
      accessible(c.land,id)&&free(c,id)&&e.species.includes(p.kind)&&range(p.stage,2));
}
