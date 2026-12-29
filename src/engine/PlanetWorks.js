import { COLONY_PLOTS as plots } from '../data/frontierColony.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { reserveBalance } from './CashPlan.js';

// The whole world belongs to the claimant. Money pays for surveying, access
// and groundworks on the next eight plots, never for transfer of ownership.
export const tracts = [
  { name:'Copper Terrace', rows:'G–H', cost:16500, days:6 },
  { name:'Meltwater Flats', rows:'I–J', cost:28500, days:9 },
  { name:'South Escarpment', rows:'K–L', cost:44000, days:12 }
];
const bound = (n,max) => Number.isSafeInteger(n) ? Math.max(0,Math.min(n,max)) : 0;
const positions = new Map(plots.map(({id},i)=>[id,i]));
export const area = land => 24+land.open*8;
export const accessible = (land,id) => positions.get(id)<area(land);
export const pollution = { mine:14, workshop:6, foundry:18, smelter:16, toolshop:5 };
export const haze = value => value>=60?'Toxic':value>=30?'Hazy':'Clear';

export function restore(raw,day) {
  const open=bound(raw?.open,tracts.length);
  const project=tracts[open];
  const active=!!project && raw?.active===true;
  const land={open,active,paused:active && raw.paused===true,done:active?bound(raw.done,project.days-1):0,
    resume:active?bound(raw.resume,day+3):0,air:{}};
  for (const {id} of plots) if (accessible(land,id)) land.air[id]=bound(raw?.air?.[id],100);
  return land;
}

export function delay(colony,day) {
  if(!colony?.land?.active) return '';
  colony.land.resume=day+3;
  return ' Groundworks suspended until day '+(day+3)+'.';
}

function stop(project,day) {
  const c=project.colony,l=c.land;
  if (l.paused) return 'Paused by HQ.';
  if (l.resume>day) return 'Repairing the landing strip until day '+l.resume+'.';
  if (project.station.integrity<STATION_RULES.minimumIntegrity) return 'Repair station integrity to '+STATION_RULES.minimumIntegrity+'%.';
  if (!project.online) return project.arrears?'Clear overdue station upkeep.':'Restock orbital food, water, medicine and parts.';
  if (!c.population || c.habitat<65 || c.shortages.length) return 'Resolve shortages and repair the habitat.';
  if (c.stock.metals<5 || c.stock.parts<3) return 'Supply the surface. Crews leave two metals and two parts in reserve.';
  return '';
}

export function view(s,p) {
  const land=p.colony.land;
  const next=tracts[land.open];
  const peak=Math.max(...Object.values(land.air));
  return {next,count:area(land),peak,delay:land.active?stop(p,s.day):'',
    blocker:next && !land.active && s.company.cash-next.cost<reserveBalance(s)?'Keep the operating reserve intact.':null};
}

export function order(s,p,value,note,pay) {
  const land=p.colony.land;
  const {next,blocker}=view(s,p);
  if (!next) return s.say('All surveyed ground is open.',false);
  if (land.active && value==='pause') {
    land.paused=!land.paused;
    return s.say(land.paused?'Groundworks paused.':'Groundworks resumed.');
  }
  if (land.active || value!==String(land.open)) return s.say('Review the current land plan.',false);
  if (blocker) return s.say(blocker,false);
  pay(next.cost);
  land.active=true;
  note(next.name+' funded. Supply the surface with metals and parts.');
  return s.say('Groundworks approved for '+next.name+'.');
}

export function advance(p,day,note) {
  const c=p.colony, l=c.land;
  if (!l.active || stop(p,day)) return;
  const next=tracts[l.open];
  c.stock.metals-=3;
  c.stock.parts--;
  if (++l.done<next.days) return;
  l.open++;
  l.active=false;
  l.done=l.resume=0;
  for(const {id} of plots.slice(area(l)-8,area(l))) l.air[id]=0;
  note(next.name+' is ready. Connect roads, pipes and power to rows '+next.rows+'.');
}

// Emissions only follow real output. Neighbours share the plume, not the
// entire planet. Closing a plant never deletes contamination.
export function airDay(c,network,assigned,releases,note) {
  const air=c.land.air;
  const before=Math.max(...Object.values(air));
  for (const id in air) air[id]=Math.max(0,air[id]-1);
  for(const [id,amount] of releases) {
    air[id]+=amount;
    for(const near of network.links[id].peers) if(Object.hasOwn(air,near)) air[near]+=Math.ceil(amount/2);
  }
  for(const id of assigned) {
    const d=c.districts[id];
    if(d.type!=='scrubber' || c.habitat<50 || c.stock.water<=Math.ceil(c.population/9)) continue;
    const zone=[id,...network.links[id].peers].filter(key=>Object.hasOwn(air,key));
    if(!zone.some(key=>air[key]>0)) continue;
    c.stock.water--;
    d.runs++;
    for(const key of zone) air[key]=Math.max(0,air[key]-8);
  }
  let exposed=false;
  for(const id in air) {
    air[id]=Math.min(100,air[id]);
    if(air[id]>=60 && (id==='A1' || (assigned.has(id) && c.districts[id].type==='housing'))) exposed=true;
  }
  const peak=Math.max(...Object.values(air));
  if(before<30 && peak>=30) note('Industrial haze detected. Check the Air map and site a scrubber beside the source.');
  if(before<60 && peak>=60) note('Toxic air detected. Protect housing and the landing hub.');
  return exposed;
}

export function valid(c,day) {
  const l=c.land;
  return l && Number.isInteger(l.open) && l.open>=0 && l.open<=tracts.length &&
    (!l.active || (l.open<tracts.length && l.done>=0 && l.done<tracts[l.open].days && l.resume<=day+3)) &&
    Object.keys(c.districts).every(id=>accessible(l,id)) &&
    plots.every(({id})=>accessible(l,id) ? Number.isInteger(l.air[id]) && l.air[id]>=0 && l.air[id]<=100 :
      !Object.keys(c.grid.tiles[id]).length && !c.grid.mined[id]);
}
